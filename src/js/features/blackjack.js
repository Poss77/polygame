// ============================================================
// POLYGAME: CYBER BLACKJACK (SERVER-AUTHORITATIVE)
// Rules: Natural Blackjack 2.2x (6:5) | Win 2.0x | Dealer Wins 17 Ties
//        Push 1.0x (18–21) | Dealer Hits Soft 17 | 6-Deck Shoe | Double & Split
// ============================================================

import { appState } from '../core/state.js';
import { sfx } from '../core/audio.js';
import { triggerToast } from '../core/ui.js';
import { recordGameMetrics, logBetWin } from '../core/db-sync.js';
import { triggerConfetti } from '../utils/confetti.js';
import { executeAuthenticatedRpc } from '../core/auth-web3.js';

let bjSessionId = null;
let bjIsPlaying = false;
let bjIsBusy = false;
let bjActiveState = null;
let bjResumeChecked = false;
let bjHistory = [];
let bjBaseBet = 50;
let bjPendingAction = null;
let bjLastTouchTime = 0;

function getBjPerfNow() {
  return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
}

function flashBjBtn(btn) {
  if (!btn) return;
  btn.classList.add('is-pressed');
  if (btn._bjPressTimer) clearTimeout(btn._bjPressTimer);
  btn._bjPressTimer = setTimeout(function() {
    btn.classList.remove('is-pressed');
    btn._bjPressTimer = null;
  }, 85);
}

function handleBjButton(btn) {
  if (!btn || btn.disabled) return;
  const act = btn.dataset ? btn.dataset.bjAction : '';
  const wager = btn.dataset ? btn.dataset.bjWager : '';
  if (act === 'deal') {
    startBlackjackHand();
  } else if (act) {
    blackjackAction(act);
  } else if (wager) {
    setBlackjackWager(wager);
  }
}

function attachBlackjackControls() {
  const panel = document.getElementById('panel-game-blackjack');
  if (!panel || panel.dataset.bjControlsBound === '1') return;
  panel.dataset.bjControlsBound = '1';

  panel.addEventListener('touchstart', function(e) {
    const rawTarget = e.target;
    const btn = (rawTarget && rawTarget.closest) ? rawTarget.closest('.bj-fast-btn') : null;
    if (!btn) return;
    if (e.cancelable) e.preventDefault();
    bjLastTouchTime = getBjPerfNow();
    flashBjBtn(btn);
    handleBjButton(btn);
  }, { passive: false });

  panel.addEventListener('pointerdown', function(e) {
    if (e.pointerType === 'touch') return;
    if (e.button !== undefined && e.button !== 0) return;
    if (getBjPerfNow() - bjLastTouchTime < 700) return;
    const btn = (e.target && e.target.closest) ? e.target.closest('.bj-fast-btn') : null;
    if (!btn) return;
    if (e.cancelable) e.preventDefault();
    flashBjBtn(btn);
    handleBjButton(btn);
  });

  panel.addEventListener('click', function(e) {
    if (e.detail !== 0 || getBjPerfNow() - bjLastTouchTime < 700) return;
    const btn = (e.target && e.target.closest) ? e.target.closest('.bj-fast-btn') : null;
    if (!btn) return;
    handleBjButton(btn);
  });
}

const SUIT_SYMBOLS = {
  S: '♠',
  H: '♥',
  D: '♦',
  C: '♣'
};

function sleep(ms) {
  return new Promise(function(resolve) {
    setTimeout(resolve, ms);
  });
}

function getCanonicalWallet() {
  return ((appState && typeof appState.getPlayerId === 'function' ? appState.getPlayerId() : '') ||
    (appState && appState.state && (appState.state.linkedWalletAddress || appState.state.walletAddress)) ||
    '').toLowerCase();
}

function evalCardsLocal(cards) {
  let total = 0;
  let aces = 0;
  for (let i = 0; i < (cards || []).length; i++) {
    const r = cards[i] ? String(cards[i].r || '') : '';
    if (r === 'A') {
      total += 11;
      aces += 1;
    } else if (r === '10' || r === 'J' || r === 'Q' || r === 'K') {
      total += 10;
    } else {
      total += parseInt(r, 10) || 0;
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return { total: total, isSoft: aces > 0 };
}

function renderCardHtml(card, extraClass = '') {
  if (!card) {
    return `<div class="bj-card face-down ${extraClass}" aria-label="Hidden card"></div>`;
  }
  const rank = String(card.r || '?');
  const suitCode = String(card.s || 'S');
  const suitChar = SUIT_SYMBOLS[suitCode] || '♠';
  const colorClass = (suitCode === 'H' || suitCode === 'D') ? 'red' : 'black';
  return (
    `<div class="bj-card ${colorClass} ${extraClass}">` +
      `<div class="bj-card-corner"><span>${rank}</span><span class="bj-card-suit-sm">${suitChar}</span></div>` +
      `<div class="bj-card-suit-center">${suitChar}</div>` +
      `<div class="bj-card-corner bottom"><span>${rank}</span><span class="bj-card-suit-sm">${suitChar}</span></div>` +
    `</div>`
  );
}

function renderHistoryStrip() {
  const el = document.getElementById('bj-history-strip');
  if (!el) return;
  if (bjHistory.length === 0) {
    el.innerHTML = '';
    return;
  }
  el.innerHTML = bjHistory.slice(0, 8).map(function(entry) {
    const cls = entry.outcome === 'blackjack' ? 'blackjack' : (entry.outcome === 'win' ? 'win' : (entry.outcome === 'push' ? 'push' : 'lose'));
    return `<span class="bj-hist-chip ${cls}">${entry.label}</span>`;
  }).join('');
}

function pushHistory(outcome, payout, totalBet) {
  let label = 'L';
  if (outcome === 'blackjack') label = 'BJ';
  else if (outcome === 'win') label = 'W +' + Math.round(payout - totalBet);
  else if (outcome === 'push') label = 'PUSH';
  else label = 'L -' + Math.round(totalBet - payout);
  bjHistory.unshift({ outcome: outcome, label: label });
  if (bjHistory.length > 8) bjHistory.pop();
  renderHistoryStrip();
}

function setStatusBanner(text, color = '#fff') {
  const el = document.getElementById('bj-status-banner');
  if (!el) return;
  el.textContent = text;
  el.style.color = color;
}

function updateScorePill(el, total, isSoft, isBust, isBj) {
  if (!el) return;
  el.classList.remove('is-bust', 'is-bj');
  if (total === null || total === undefined || total === '') {
    el.textContent = '—';
    return;
  }
  if (isBj) {
    el.textContent = 'BJ 21';
    el.classList.add('is-bj');
  } else if (isBust) {
    el.textContent = String(total) + ' BUST';
    el.classList.add('is-bust');
  } else if (isSoft && total < 21) {
    el.textContent = String(total) + ' (S)';
  } else {
    el.textContent = String(total);
  }
}

function renderDealerCards(cards, hideHoleCard, dealerTotal, animLastFlip = false, animLastDeal = false) {
  const row = document.getElementById('bj-dealer-cards');
  const pill = document.getElementById('bj-dealer-score-pill');
  if (!row) return;

  let html = '';
  const list = Array.isArray(cards) ? cards : [];
  const totalCardCount = list.length + (hideHoleCard ? 1 : 0);
  row.classList.toggle('many-cards', totalCardCount >= 5);

  for (let i = 0; i < list.length; i++) {
    let cls = '';
    if (animLastFlip && i === 1) cls = 'bj-card-flip-anim';
    else if (animLastDeal && i === list.length - 1) cls = 'bj-card-deal-anim';
    html += renderCardHtml(list[i], cls);
  }
  if (hideHoleCard) {
    html += renderCardHtml(null, animLastDeal ? 'bj-card-deal-anim' : '');
  }
  row.innerHTML = html;

  if (list.length === 0) {
    updateScorePill(pill, null, false, false, false);
    return;
  }
  const ev = evalCardsLocal(list);
  const shownTotal = (typeof dealerTotal === 'number' && !hideHoleCard) ? dealerTotal : ev.total;
  const isBj = !hideHoleCard && list.length === 2 && shownTotal === 21;
  updateScorePill(pill, shownTotal, !hideHoleCard && ev.isSoft, !hideHoleCard && shownTotal > 21, isBj);
}

function renderPlayerHands(hands, activeHandIdx, isPlaying, animAllDeal = false) {
  const container = document.getElementById('bj-player-hands');
  if (!container) return;

  const list = Array.isArray(hands) ? hands : [];
  container.classList.toggle('is-split', list.length > 1);
  if (list.length === 0) {
    container.innerHTML =
      `<div class="bj-hand-box">` +
        `<div class="bj-zone-header"><span class="bj-zone-label">YOUR HAND</span><span class="bj-score-pill">—</span></div>` +
        `<div class="bj-cards-row"></div>` +
      `</div>`;
    return;
  }

  let html = '';
  for (let i = 0; i < list.length; i++) {
    const h = list[i] || {};
    const cards = Array.isArray(h.cards) ? h.cards : [];
    const ev = evalCardsLocal(cards);
    const total = typeof h.total === 'number' ? h.total : ev.total;
    const isSoft = typeof h.is_soft === 'boolean' ? h.is_soft : ev.isSoft;
    const isBust = total > 21 || h.outcome === 'bust' || h.status === 'busted';
    const isBj = h.outcome === 'blackjack' || (!h.is_split && cards.length === 2 && total === 21 && h.status === 'blackjack');
    const isActive = isPlaying && i === activeHandIdx && h.status === 'active';

    let boxClasses = 'bj-hand-box';
    if (isActive) boxClasses += ' active-hand';
    if (h.outcome) boxClasses += ' outcome-' + h.outcome;

    let outcomeBadge = '';
    if (h.outcome) {
      let label = h.outcome.toUpperCase();
      if (h.outcome === 'blackjack') label = 'BLACKJACK 2.2X (+' + parseFloat(h.payout || 0).toFixed(2) + ')';
      else if (h.outcome === 'win') label = 'WIN 2.0X (+' + parseFloat(h.payout || 0).toFixed(2) + ')';
      else if (h.outcome === 'push') label = 'PUSH (' + parseFloat(h.payout || 0).toFixed(2) + ')';
      else if (h.outcome === 'bust') label = 'BUST';
      else label = h.tie_17_loss ? '17 TIE • DEALER WINS' : 'DEALER WINS';
      outcomeBadge = `<span class="bj-outcome-tag ${h.outcome}">${label}</span>`;
    }

    const cardsHtml = cards.map(function(c, ci) {
      const anim = animAllDeal || (ci === cards.length - 1 && h.status === 'active' && cards.length > 2) ? 'bj-card-deal-anim' : '';
      return renderCardHtml(c, anim);
    }).join('');

    const title = list.length > 1 ? ('HAND ' + (i + 1)) : 'YOUR HAND';
    const pillClass = isBj ? 'bj-score-pill is-bj' : (isBust ? 'bj-score-pill is-bust' : 'bj-score-pill');
    const pillText = isBj ? 'BJ 21' : (isBust ? (String(total) + ' BUST') : (isSoft && total < 21 ? (String(total) + ' (S)') : String(total)));
    const rowCls = cards.length >= 5 ? 'bj-cards-row many-cards' : 'bj-cards-row';

    html +=
      `<div class="${boxClasses}">` +
        `<div class="bj-zone-header">` +
          `<span class="bj-zone-label">${title}</span>` +
          `<span class="${pillClass}">${pillText}</span>` +
          `<span class="bj-hand-bet-tag">${parseFloat(h.bet || 0).toFixed(0)} PGT${h.doubled ? ' • 2X' : ''}</span>` +
        `</div>` +
        `<div class="${rowCls}">${cardsHtml}</div>` +
        outcomeBadge +
      `</div>`;
  }
  container.innerHTML = html;
}

function updateControlsUI(state) {
  const panel = document.getElementById('panel-game-blackjack');
  const actionBar = document.getElementById('bj-action-bar');
  const btnDeal = document.getElementById('btn-bj-deal');
  const betInput = document.getElementById('blackjack-bet-input');
  const btnHit = document.getElementById('btn-bj-hit');
  const btnStand = document.getElementById('btn-bj-stand');
  const btnDouble = document.getElementById('btn-bj-double');
  const btnSplit = document.getElementById('btn-bj-split');
  const modBtns = document.querySelectorAll('.bj-wager-mod-btn');

  const isPlayingView = Boolean(bjIsPlaying && state);
  if (panel) panel.classList.toggle('bj-playing', isPlayingView);

  if (isPlayingView) {
    if (actionBar) actionBar.style.display = 'grid';
    if (btnDeal) {
      btnDeal.disabled = true;
      btnDeal.textContent = 'HAND IN PROGRESS...';
    }
    if (betInput) betInput.disabled = true;
    modBtns.forEach(function(b) { b.disabled = true; });

    if (btnHit) {
      btnHit.disabled = bjIsBusy;
      btnHit.textContent = (bjIsBusy && bjPendingAction === 'hit') ? 'HITTING...' : 'HIT';
    }
    if (btnStand) {
      btnStand.disabled = bjIsBusy;
      btnStand.textContent = (bjIsBusy && bjPendingAction === 'stand') ? 'STANDING...' : 'STAND';
    }
    if (btnDouble) {
      btnDouble.disabled = bjIsBusy || !state.can_double;
      btnDouble.textContent = (bjIsBusy && bjPendingAction === 'double') ? 'DOUBLING...' : 'DOUBLE 2X';
    }
    if (btnSplit) {
      btnSplit.disabled = bjIsBusy || !state.can_split;
      btnSplit.textContent = (bjIsBusy && bjPendingAction === 'split') ? 'SPLITTING...' : 'SPLIT';
    }
  } else {
    if (actionBar) actionBar.style.display = 'none';
    if (btnDeal) {
      btnDeal.disabled = bjIsBusy;
      btnDeal.textContent = bjIsBusy ? 'DEALING...' : '🃏 DEAL HAND';
    }
    if (betInput) betInput.disabled = bjIsBusy;
    modBtns.forEach(function(b) { b.disabled = bjIsBusy; });
    if (btnHit) btnHit.textContent = 'HIT';
    if (btnStand) btnStand.textContent = 'STAND';
    if (btnDouble) btnDouble.textContent = 'DOUBLE 2X';
    if (btnSplit) btnSplit.textContent = 'SPLIT';
  }
}

export function updateBlackjackWagerLabels() {
  const formatted = `${parseFloat((appState && appState.state && appState.state.balancePgt) || 0).toFixed(2)} PGT`;
  const label = document.getElementById('blackjack-wallet-balance-label');
  if (label) label.textContent = formatted;
  const tablePill = document.getElementById('bj-table-balance-pill');
  if (tablePill) tablePill.textContent = formatted;
}
window.updateBlackjackWagerLabels = updateBlackjackWagerLabels;

export function setBlackjackWager(type) {
  if (bjIsPlaying || bjIsBusy) return;
  const input = document.getElementById('blackjack-bet-input');
  if (!input) return;
  const bal = (appState && appState.state && appState.state.balancePgt) ? appState.state.balancePgt : 0;
  let val = Math.floor(parseFloat(input.value)) || 50;

  if (type === 'min') val = 10;
  else if (type === 'half') val = Math.max(10, Math.floor(val / 2));
  else if (type === 'double') val = Math.min(5000, Math.max(10, val * 2));
  else if (type === 'max') val = Math.min(5000, Math.max(10, Math.floor(bal)));

  if (val < 10) val = 10;
  if (val > 5000) val = 5000;
  if (val > bal && bal >= 10) val = Math.floor(bal);

  input.value = val;
  bjBaseBet = val;
}
window.setBlackjackWager = setBlackjackWager;

async function handleRoundCompleted(result, isNaturalDeal = false) {
  const dealerCards = Array.isArray(result.dealer_cards) ? result.dealer_cards : [];
  const totalBet = parseFloat(result.total_bet || bjBaseBet || 0);
  const payout = parseFloat(result.payout || 0);
  const mult = parseFloat(result.multiplier !== undefined ? result.multiplier : (totalBet > 0 ? payout / totalBet : 0));
  const outcome = result.outcome || (payout > totalBet ? 'win' : (payout === totalBet && totalBet > 0 ? 'push' : 'lose'));

  // Animate dealer hole card flip + any extra dealer drawn cards
  if (dealerCards.length >= 2) {
    if (sfx && typeof sfx.playCardFlip === 'function') sfx.playCardFlip();
    renderDealerCards(dealerCards.slice(0, 2), false, null, true, false);
    if (!isNaturalDeal && dealerCards.length > 2) {
      for (let i = 2; i < dealerCards.length; i++) {
        await sleep(150);
        if (sfx && typeof sfx.playCardDeal === 'function') sfx.playCardDeal();
        renderDealerCards(dealerCards.slice(0, i + 1), false, null, false, true);
      }
      await sleep(60);
    }
  }
  renderDealerCards(dealerCards, false, result.dealer_total, false, false);
  renderPlayerHands(result.player_hands, result.active_hand_idx || 0, false, false);

  bjIsPlaying = false;
  bjIsBusy = false;
  bjPendingAction = null;
  bjSessionId = null;
  bjActiveState = null;

  if (typeof result.new_balance === 'number' || (result.new_balance !== undefined && result.new_balance !== null)) {
    appState.update({ balancePgt: parseFloat(result.new_balance) });
  }
  updateBlackjackWagerLabels();

  if (result.jackpot_amount) {
    const counterEl = document.getElementById('progressive-jackpot-counter');
    if (counterEl) counterEl.textContent = `${parseFloat(result.jackpot_amount).toFixed(2)} PGT`;
  }
  if (result.jackpot_won && typeof window.handleServerJackpotWin === 'function') {
    window.handleServerJackpotWin(result, 'Cyber Blackjack');
  }

  const net = payout - totalBet;
  if (result.jackpot_won) {
    setStatusBanner(`👑 GLOBAL JACKPOT HIT! +${parseFloat(result.jackpot_payout || 0).toFixed(2)} PGT!`, '#f5b942');
  } else if (outcome === 'blackjack') {
    if (sfx && typeof sfx.playSuccess === 'function') sfx.playSuccess();
    triggerConfetti();
    setStatusBanner(`🃏 NATURAL BLACKJACK! Paid 2.2x (+${payout.toFixed(2)} PGT)`, '#f5b942');
    appState.addActivity('You', 'hit Blackjack (2.2x)', `+${payout.toFixed(2)} PGT`);
  } else if (outcome === 'win') {
    if (sfx && typeof sfx.playSuccess === 'function') sfx.playSuccess();
    setStatusBanner(`🎉 YOU WIN! +${payout.toFixed(2)} PGT (Net +${net.toFixed(2)} PGT)`, '#2ee59d');
    appState.addActivity('You', 'won Cyber Blackjack hand', `+${payout.toFixed(2)} PGT`);
  } else if (outcome === 'push') {
    if (sfx && typeof sfx.playCoin === 'function') sfx.playCoin();
    setStatusBanner(`🤝 PUSH! Wager refunded (+${payout.toFixed(2)} PGT)`, '#cbd5e1');
  } else {
    if (sfx && typeof sfx.playError === 'function') sfx.playError();
    setStatusBanner(
      result.dealer_wins_tie_17
        ? `❌ 17 Tie — Dealer wins! -${Math.abs(net).toFixed(2)} PGT`
        : `❌ Dealer wins! -${Math.abs(net).toFixed(2)} PGT`,
      '#fb7185'
    );
    appState.addActivity('You', 'lost Cyber Blackjack hand', `-${totalBet.toFixed(2)} PGT`);
  }

  pushHistory(outcome, payout, totalBet);
  recordGameMetrics('Cyber Blackjack', totalBet, payout, 0, true);
  logBetWin('Cyber Blackjack', totalBet, payout, mult, true);
  updateControlsUI(null);
}

export async function initBlackjackGame() {
  attachBlackjackControls();
  updateBlackjackWagerLabels();
  renderHistoryStrip();
  if (!bjIsPlaying && !bjActiveState) {
    renderDealerCards([], false, null);
    renderPlayerHands([], 0, false);
    setStatusBanner('Place your wager and deal a hand!', '#fff');
    updateControlsUI(null);
  }

  if (bjResumeChecked || bjIsPlaying || !appState || !appState.isPlayerConnected()) return;
  bjResumeChecked = true;
  const wallet = getCanonicalWallet();
  if (!wallet) return;

  try {
    const res = await executeAuthenticatedRpc('get_active_blackjack_game', { p_wallet: wallet });
    if (res && !res.error && res.data && res.data.has_active) {
      const state = res.data;
      bjSessionId = state.session_id;
      bjIsPlaying = true;
      bjActiveState = state;
      bjBaseBet = parseFloat(state.base_bet || 50);
      const betInput = document.getElementById('blackjack-bet-input');
      if (betInput) betInput.value = bjBaseBet;
      renderDealerCards(state.dealer_cards, true, state.dealer_total);
      renderPlayerHands(state.player_hands, state.active_hand_idx || 0, true);
      setStatusBanner('Resumed active hand — choose your move!', 'var(--color-primary)');
      updateControlsUI(state);
    }
  } catch (err) {
    console.warn('[Blackjack] Active hand check skipped:', err);
  }
}
window.initBlackjackGame = initBlackjackGame;

export async function startBlackjackHand() {
  if (bjIsPlaying || bjIsBusy) return;
  const input = document.getElementById('blackjack-bet-input');
  if (!input) return;

  const bet = Math.floor(parseFloat(input.value)) || 0;
  const balance = parseFloat((appState && appState.state && appState.state.balancePgt) || 0);

  if (!Number.isFinite(bet) || bet < 10) {
    triggerToast('Minimum wager is 10 PGT!', 'error');
    return;
  }
  if (bet > 5000) {
    triggerToast('Maximum wager is 5,000 PGT!', 'error');
    return;
  }
  if (bet > balance) {
    triggerToast('Insufficient PGT balance!', 'error');
    return;
  }

  bjIsBusy = true;
  bjPendingAction = null;
  bjBaseBet = bet;
  updateControlsUI(null);
  setStatusBanner('Dealing hand...', 'var(--color-primary)');

  if (sfx && typeof sfx.init === 'function') {
    setTimeout(function() { try { sfx.init(); } catch (e) {} }, 0);
  }

  // Optimistic upfront deduction & jackpot counter preview
  appState.update({ balancePgt: balance - bet });
  updateBlackjackWagerLabels();
  if (typeof window.processBetJackpot === 'function') {
    window.processBetJackpot(bet, 'Cyber Blackjack');
  }

  const wallet = getCanonicalWallet();
  let result = null;
  try {
    if (!wallet) throw new Error('Please sign in to play Cyber Blackjack.');
    const res = await executeAuthenticatedRpc('start_blackjack_game', {
      p_wallet: wallet,
      p_bet: bet
    });
    if (res.error) throw res.error;
    result = Array.isArray(res.data) ? res.data[0] : res.data;
  } catch (err) {
    console.error('[Blackjack] Start error:', err);
    result = { success: false, error: (err && err.message) ? err.message : 'Server validation failed!' };
  }

  if (!result || !result.success) {
    appState.update({ balancePgt: parseFloat(appState.state.balancePgt || 0) + bet });
    updateBlackjackWagerLabels();
    bjIsBusy = false;
    setStatusBanner('Error dealing hand — wager refunded.', '#fb7185');
    triggerToast((result && result.error) || 'Failed to deal hand.', 'error');
    updateControlsUI(null);
    return;
  }

  if (result.resumed) {
    // Refund optimistic deduction and restore authoritative jackpot counter on resume
    const safeBal = (result.new_balance !== undefined && result.new_balance !== null && !isNaN(parseFloat(result.new_balance)))
      ? parseFloat(result.new_balance)
      : (parseFloat(appState.state.balancePgt || 0) + bet);
    appState.update({ balancePgt: safeBal });
    updateBlackjackWagerLabels();
    if (result.jackpot_amount) {
      const counterEl = document.getElementById('progressive-jackpot-counter');
      if (counterEl) counterEl.textContent = `${parseFloat(result.jackpot_amount).toFixed(2)} PGT`;
    }
    bjSessionId = result.session_id;
    bjIsPlaying = true;
    bjActiveState = result;
    bjIsBusy = false;
    renderDealerCards(result.dealer_cards, true, result.dealer_total);
    renderPlayerHands(result.player_hands, result.active_hand_idx || 0, true);
    setStatusBanner('Resumed unfinished hand — choose your move!', 'var(--color-primary)');
    triggerToast('Resumed your active Blackjack hand (no extra bet charged).', 'info');
    updateControlsUI(result);
    return;
  }

  if (sfx && typeof sfx.playCardDeal === 'function') sfx.playCardDeal();
  renderDealerCards(result.dealer_cards ? result.dealer_cards.slice(0, 1) : [], true, null, false, true);
  renderPlayerHands(result.player_hands, result.active_hand_idx || 0, result.status === 'active', true);

  if (result.jackpot_amount) {
    const counterEl = document.getElementById('progressive-jackpot-counter');
    if (counterEl) counterEl.textContent = `${parseFloat(result.jackpot_amount).toFixed(2)} PGT`;
  }

  if (result.status === 'completed') {
    await sleep(140);
    await handleRoundCompleted(result, true);
    return;
  }

  bjSessionId = result.session_id;
  bjIsPlaying = true;
  bjActiveState = result;
  bjIsBusy = false;

  if (result.new_balance !== undefined && result.new_balance !== null) {
    appState.update({ balancePgt: parseFloat(result.new_balance) });
    updateBlackjackWagerLabels();
  }

  const pHand = result.player_hands && result.player_hands[0];
  setStatusBanner(`Your total is ${pHand ? pHand.total : '?'} — Hit, Stand, Double or Split!`, 'var(--color-primary)');
  updateControlsUI(result);
}
window.startBlackjackHand = startBlackjackHand;

export async function blackjackAction(action) {
  if (!bjIsPlaying || bjIsBusy || !bjSessionId) return;
  const act = String(action || '').toLowerCase();
  const extraCost = (act === 'double' || act === 'split') ? parseFloat(bjActiveState && bjActiveState.player_hands && bjActiveState.player_hands[bjActiveState.active_hand_idx || 0] ? bjActiveState.player_hands[bjActiveState.active_hand_idx || 0].bet : bjBaseBet) : 0;
  const currentBal = parseFloat((appState && appState.state && appState.state.balancePgt) || 0);

  if (extraCost > 0 && currentBal < extraCost) {
    triggerToast(`Insufficient PGT balance to ${act}!`, 'error');
    return;
  }

  bjPendingAction = act;
  bjIsBusy = true;
  updateControlsUI(bjActiveState);
  if (act === 'hit') setStatusBanner('Drawing card...', 'var(--color-primary)');
  else if (act === 'stand') setStatusBanner('Dealer playing...', 'var(--color-primary)');
  else if (act === 'double') setStatusBanner('Doubling down...', 'var(--color-primary)');
  else if (act === 'split') setStatusBanner('Splitting hand...', 'var(--color-primary)');

  if (extraCost > 0 && typeof window.processBetJackpot === 'function') {
    window.processBetJackpot(extraCost, 'Cyber Blackjack');
  }

  const wallet = getCanonicalWallet();
  let result = null;
  try {
    const res = await executeAuthenticatedRpc('action_blackjack_game', {
      p_wallet: wallet,
      p_session_id: bjSessionId,
      p_action: act
    });
    if (res.error) throw res.error;
    result = Array.isArray(res.data) ? res.data[0] : res.data;
  } catch (err) {
    console.error('[Blackjack] Action error:', err);
    result = { success: false, error: (err && err.message) ? err.message : 'Action failed!' };
  }

  if (!result || !result.success) {
    bjIsBusy = false;
    bjPendingAction = null;
    triggerToast((result && result.error) || 'Blackjack action failed.', 'error');
    updateControlsUI(bjActiveState);
    return;
  }

  if (act === 'hit' || act === 'double' || act === 'split') {
    if (sfx && typeof sfx.playCardDeal === 'function') sfx.playCardDeal();
  }

  if (result.status === 'completed') {
    renderPlayerHands(result.player_hands, result.active_hand_idx || 0, false, false);
    await sleep(80);
    await handleRoundCompleted(result, false);
    return;
  }

  bjActiveState = result;
  bjIsBusy = false;
  bjPendingAction = null;
  if (result.new_balance !== undefined && result.new_balance !== null) {
    appState.update({ balancePgt: parseFloat(result.new_balance) });
    updateBlackjackWagerLabels();
  }
  if (result.jackpot_amount) {
    const counterEl = document.getElementById('progressive-jackpot-counter');
    if (counterEl) counterEl.textContent = `${parseFloat(result.jackpot_amount).toFixed(2)} PGT`;
  }

  renderDealerCards(result.dealer_cards, true, result.dealer_total);
  renderPlayerHands(result.player_hands, result.active_hand_idx || 0, true);
  const activeHand = result.player_hands && result.player_hands[result.active_hand_idx || 0];
  const handLabel = (result.player_hands && result.player_hands.length > 1) ? `Hand ${(result.active_hand_idx || 0) + 1}` : 'Your hand';
  setStatusBanner(`${handLabel} is ${activeHand ? activeHand.total : '?'} — Hit, Stand${result.can_double ? ' or Double' : ''}!`, 'var(--color-primary)');
  updateControlsUI(result);
}
window.blackjackAction = blackjackAction;
