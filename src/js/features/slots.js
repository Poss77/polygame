// ============================================================
// POLYGAME: CYBER SLOTS (3x3 5-PAYLINE, ~88% RTP)
// Reel strips match supabase/rpcs/05_casino_minigames.sql 1:1
// ============================================================

import { appState } from '../core/state.js';
import { sfx } from '../core/audio.js';
import { triggerToast } from '../core/ui.js';
import { recordGameMetrics, logBetWin } from '../core/db-sync.js';
import { triggerConfetti } from '../utils/confetti.js';
import { executeAuthenticatedRpc } from '../core/auth-web3.js';

const SLOTS_REEL_STRIPS = [
  ['W','C','L','G','C','B','L','D','C','L','G','S','C','B','L','7','C','G','L','C','D','L','B','G'],
  ['W','L','C','B','L','G','C','D','L','C','S','G','L','B','C','7','L','G','C','L','D','C','G','L'],
  ['W','C','G','L','B','C','L','D','G','L','C','S','L','G','C','7','L','B','C','G','L','D','C','L']
];

const SLOTS_SYMBOL_META = {
  W: { icon: '⚡', label: 'WILD', mult: 100.0 },
  '7': { icon: '7️⃣', label: '777', mult: 30.0 },
  D: { icon: '💎', label: 'DIAMOND', mult: 15.0 },
  B: { icon: '🪙', label: 'PGT BAR', mult: 6.0 },
  G: { icon: '🔔', label: 'BELL', mult: 3.0 },
  C: { icon: '🍒', label: 'CHERRY', mult: 1.5 },
  L: { icon: '🍋', label: 'LEMON', mult: 1.0 },
  S: { icon: '🌀', label: 'SCATTER', mult: 12.0 }
};

const PAYLINE_COLORS = {
  1: '#00f0ff', // Center
  2: '#2ee59d', // Top
  3: '#f5b942', // Bottom
  4: '#f472b6', // Diag TL-BR
  5: '#a855f7'  // Diag BL-TR
};

const ROW_CENTERS_Y = [50, 150, 250];
const COL_CENTERS_X = [50, 150, 250];

let slotsIsSpinning = false;
let slotsTurbo = false;
let slotsAutoRemaining = 0;
let slotsAutoTimer = null;
let slotsSpinTickTimer = null;
let slotsCurrentGrid = [
  ['7', 'W', '7'],
  ['D', '7', 'D'],
  ['B', 'G', 'B']
];
let slotsInitialized = false;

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

function renderCellHtml(sym, reelIdx, rowIdx, extraClass = '') {
  const meta = SLOTS_SYMBOL_META[sym] || SLOTS_SYMBOL_META.L;
  const posAttr = (rowIdx >= 0) ? `data-reel="${reelIdx}" data-row="${rowIdx}"` : '';
  return (
    `<div class="slots-cell sym-${sym} ${extraClass}" ${posAttr}>` +
      `<span class="slots-sym-icon">${meta.icon}</span>` +
      `<span class="slots-sym-tag">${meta.label}</span>` +
    `</div>`
  );
}

function renderStaticReel(reelIdx, colSymbols) {
  const strip = document.getElementById(`slots-strip-${reelIdx}`);
  if (!strip) return;
  strip.style.transition = 'none';
  strip.style.transform = 'translateY(0px)';
  strip.innerHTML =
    renderCellHtml(colSymbols[0], reelIdx, 0) +
    renderCellHtml(colSymbols[1], reelIdx, 1) +
    renderCellHtml(colSymbols[2], reelIdx, 2);
}

function renderPaytable() {
  const grid = document.getElementById('slots-paytable-grid');
  if (!grid) return;
  const input = document.getElementById('slots-bet-input');
  const bet = Math.max(10, Math.min(5000, Math.floor(parseFloat(input ? input.value : 50)) || 50));
  const order = ['W', '7', 'D', 'B', 'G', 'C', 'L', 'S'];
  grid.innerHTML = order.map(function(code) {
    const meta = SLOTS_SYMBOL_META[code];
    const multLabel = code === 'S' ? '3+ = 12×' : (meta.mult + '×');
    const winPgt = (bet * meta.mult).toFixed(0);
    return (
      `<div class="slots-pt-item">` +
        `<span style="font-size:1.3rem;">${meta.icon}</span>` +
        `<span style="font-weight:800; color:#fff;">${meta.label}</span>` +
        `<span class="slots-pt-mult">${multLabel}</span>` +
        `<span class="slots-pt-val">${winPgt} PGT</span>` +
      `</div>`
    );
  }).join('');
}

function clearPaylineOverlay() {
  const svg = document.getElementById('slots-payline-svg');
  if (svg) svg.innerHTML = '';
  document.querySelectorAll('.slots-cell.win-cell, .slots-cell.scatter-cell').forEach(function(el) {
    el.classList.remove('win-cell', 'scatter-cell');
  });
}

function drawWinningPaylines(winningLines, grid, scatterCount) {
  const svg = document.getElementById('slots-payline-svg');
  if (svg) {
    let linesHtml = '';
    (winningLines || []).forEach(function(wl) {
      const rows = wl.rows || [1, 1, 1];
      const color = PAYLINE_COLORS[wl.line_id] || '#f5b942';
      const pts = [
        `${COL_CENTERS_X[0]},${ROW_CENTERS_Y[rows[0]]}`,
        `${COL_CENTERS_X[1]},${ROW_CENTERS_Y[rows[1]]}`,
        `${COL_CENTERS_X[2]},${ROW_CENTERS_Y[rows[2]]}`
      ].join(' ');
      linesHtml +=
        `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" opacity="0.28"/>` +
        `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;

      for (let c = 0; c < 3; c++) {
        const cell = document.querySelector(`.slots-cell[data-reel="${c}"][data-row="${rows[c]}"]`);
        if (cell) cell.classList.add('win-cell');
      }
    });
    svg.innerHTML = linesHtml;
  }

  if (scatterCount >= 2 && Array.isArray(grid)) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (grid[r] && grid[r][c] === 'S') {
          const cell = document.querySelector(`.slots-cell[data-reel="${c}"][data-row="${r}"]`);
          if (cell) cell.classList.add('scatter-cell');
        }
      }
    }
  }
}

function setSlotsAnnouncement(text, color = '#fff') {
  const el = document.getElementById('slots-announcement');
  if (!el) return;
  el.innerText = text;
  el.style.color = color;
}

function updateSlotsButtonsUI() {
  const btnSpin = document.getElementById('btn-slots-spin');
  const btnAuto = document.getElementById('btn-slots-auto');
  const btnTurbo = document.getElementById('btn-slots-turbo');
  const betInput = document.getElementById('slots-bet-input');
  const modBtns = document.querySelectorAll('.slots-wager-mod-btn');

  if (btnSpin) {
    btnSpin.disabled = slotsIsSpinning;
    btnSpin.innerText = slotsIsSpinning ? '🌀 SPINNING...' : '🎰 SPIN REELS';
  }
  if (btnTurbo) {
    btnTurbo.classList.toggle('active', slotsTurbo);
  }
  if (btnAuto) {
    btnAuto.classList.toggle('active', slotsAutoRemaining > 0);
    btnAuto.innerText = slotsAutoRemaining > 0 ? `⏹ STOP (${slotsAutoRemaining})` : '🔁 AUTO (10)';
  }
  const lockInputs = slotsIsSpinning || slotsAutoRemaining > 0;
  if (betInput) betInput.disabled = lockInputs;
  modBtns.forEach(function(b) { b.disabled = lockInputs; });
}

export function updateSlotsWagerLabels() {
  const label = document.getElementById('slots-wallet-balance-label');
  if (label && appState && appState.state) {
    label.innerText = `${parseFloat(appState.state.balancePgt || 0).toFixed(2)} PGT`;
  }
}
window.updateSlotsWagerLabels = updateSlotsWagerLabels;

export function setSlotsWager(type) {
  if (slotsIsSpinning || slotsAutoRemaining > 0) return;
  const input = document.getElementById('slots-bet-input');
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
  renderPaytable();
}
window.setSlotsWager = setSlotsWager;

export function toggleSlotsPaytable() {
  const drawer = document.getElementById('slots-paytable-drawer');
  if (!drawer) return;
  const show = drawer.style.display === 'none' || drawer.style.display === '';
  drawer.style.display = show ? 'block' : 'none';
  if (show) renderPaytable();
}
window.toggleSlotsPaytable = toggleSlotsPaytable;

export function toggleSlotsTurbo() {
  slotsTurbo = !slotsTurbo;
  updateSlotsButtonsUI();
  triggerToast(slotsTurbo ? '⚡ Turbo Spin enabled' : 'Turbo Spin disabled', 'info');
}
window.toggleSlotsTurbo = toggleSlotsTurbo;

export function stopSlotsAutoSpin() {
  slotsAutoRemaining = 0;
  if (slotsAutoTimer) {
    clearTimeout(slotsAutoTimer);
    slotsAutoTimer = null;
  }
  updateSlotsButtonsUI();
}
window.stopSlotsAutoSpin = stopSlotsAutoSpin;

export function toggleSlotsAuto() {
  if (slotsAutoRemaining > 0) {
    stopSlotsAutoSpin();
    triggerToast('Auto-Spin stopped.', 'info');
    return;
  }
  slotsAutoRemaining = 10;
  updateSlotsButtonsUI();
  if (!slotsIsSpinning) {
    spinCyberSlots();
  }
}
window.toggleSlotsAuto = toggleSlotsAuto;

function startReelSpinVisual(reelIdx) {
  const col = document.getElementById(`slots-reel-${reelIdx}`);
  const strip = document.getElementById(`slots-strip-${reelIdx}`);
  if (!col || !strip) return;

  col.classList.remove('is-landing', 'is-anticipation');
  col.classList.add('is-spinning');

  const reelStrip = SLOTS_REEL_STRIPS[reelIdx];
  const fillerCount = 12;
  let html = '';
  for (let i = 0; i < fillerCount; i++) {
    const sym = reelStrip[(i * 2 + reelIdx) % reelStrip.length];
    html += renderCellHtml(sym, reelIdx, -1);
  }
  strip.innerHTML = html;
  strip.style.transition = 'none';
  strip.style.transform = 'translateY(0px)';

  const sampleCell = strip.querySelector('.slots-cell');
  const cellH = sampleCell ? sampleCell.offsetHeight : 94;
  const maxOffset = Math.max(0, (fillerCount - 3) * cellH);

  let pos = 0;
  const step = slotsTurbo ? 46 : 30;
  const tickId = setInterval(function() {
    if (!col.classList.contains('is-spinning')) {
      clearInterval(tickId);
      return;
    }
    pos = (pos + step) % maxOffset;
    strip.style.transform = `translateY(-${pos}px)`;
  }, 16);
}

function stopReelVisual(reelIdx, colSymbols, isTease = false) {
  const col = document.getElementById(`slots-reel-${reelIdx}`);
  if (col) {
    col.classList.remove('is-spinning', 'is-anticipation');
    col.classList.add('is-landing');
  }
  renderStaticReel(reelIdx, colSymbols);
  if (sfx && typeof sfx.playSlotReelStop === 'function') {
    sfx.playSlotReelStop(reelIdx, isTease);
  }
}

function detectReel3Anticipation(grid) {
  if (!Array.isArray(grid) || grid.length < 3) return false;
  let scatters = 0;
  for (let r = 0; r < 3; r++) {
    if (grid[r][0] === 'S') scatters++;
    if (grid[r][1] === 'S') scatters++;
  }
  if (scatters >= 2) return true;
  // Check top/mid/bottom or diagonals for high-value pair on Reels 0 & 1
  const pairs = [
    [grid[1][0], grid[1][1]],
    [grid[0][0], grid[0][1]],
    [grid[2][0], grid[2][1]],
    [grid[0][0], grid[1][1]],
    [grid[2][0], grid[1][1]]
  ];
  for (let i = 0; i < pairs.length; i++) {
    const a = pairs[i][0];
    const b = pairs[i][1];
    if ((a === 'W' || a === '7' || a === 'D') && (b === 'W' || b === a)) return true;
    if (b === 'W' && (a === 'W' || a === '7' || a === 'D')) return true;
  }
  return false;
}

export function initSlotsGame() {
  updateSlotsWagerLabels();
  renderPaytable();
  if (!slotsInitialized) {
    slotsInitialized = true;
    for (let c = 0; c < 3; c++) {
      renderStaticReel(c, [slotsCurrentGrid[0][c], slotsCurrentGrid[1][c], slotsCurrentGrid[2][c]]);
    }
    const betInput = document.getElementById('slots-bet-input');
    if (betInput) {
      betInput.addEventListener('input', renderPaytable);
    }
  }
  updateSlotsButtonsUI();
}
window.initSlotsGame = initSlotsGame;

export async function spinCyberSlots() {
  if (slotsIsSpinning) return;
  const input = document.getElementById('slots-bet-input');
  if (!input) return;

  const bet = Math.floor(parseFloat(input.value)) || 0;
  const balance = parseFloat((appState && appState.state && appState.state.balancePgt) || 0);

  if (!Number.isFinite(bet) || bet < 10) {
    triggerToast('Minimum wager is 10 PGT!', 'error');
    stopSlotsAutoSpin();
    return;
  }
  if (bet > 5000) {
    triggerToast('Maximum wager is 5,000 PGT!', 'error');
    stopSlotsAutoSpin();
    return;
  }
  if (bet > balance) {
    triggerToast('Insufficient PGT balance!', 'error');
    stopSlotsAutoSpin();
    return;
  }

  if (sfx && typeof sfx.init === 'function') sfx.init();
  slotsIsSpinning = true;
  clearPaylineOverlay();
  setSlotsAnnouncement('Spinning quantum reels...', 'var(--color-primary)');
  updateSlotsButtonsUI();

  // Optimistic upfront deduction
  appState.update({ balancePgt: balance - bet });
  updateSlotsWagerLabels();
  if (typeof window.processBetJackpot === 'function') {
    window.processBetJackpot(bet, 'Cyber Slots');
  }

  for (let c = 0; c < 3; c++) {
    startReelSpinVisual(c);
  }
  let tickStep = 0;
  slotsSpinTickTimer = setInterval(function() {
    if (sfx && typeof sfx.playSlotSpinTick === 'function') {
      sfx.playSlotSpinTick(tickStep++);
    }
  }, slotsTurbo ? 85 : 105);

  const spinStartAt = Date.now();
  const wallet = getCanonicalWallet();
  let result = null;

  try {
    if (!wallet) throw new Error('Please sign in to spin Cyber Slots.');
    const res = await executeAuthenticatedRpc('play_slots', {
      p_wallet: wallet,
      p_bet: bet
    });
    if (res.error) throw res.error;
    result = Array.isArray(res.data) ? res.data[0] : res.data;
  } catch (err) {
    console.error('[Slots] Spin error:', err);
    result = { success: false, error: (err && err.message) ? err.message : 'Spin failed!' };
  }

  if (!result || !result.success) {
    if (slotsSpinTickTimer) {
      clearInterval(slotsSpinTickTimer);
      slotsSpinTickTimer = null;
    }
    for (let c = 0; c < 3; c++) {
      const col = document.getElementById(`slots-reel-${c}`);
      if (col) col.classList.remove('is-spinning', 'is-anticipation');
      renderStaticReel(c, [slotsCurrentGrid[0][c], slotsCurrentGrid[1][c], slotsCurrentGrid[2][c]]);
    }
    appState.update({ balancePgt: parseFloat(appState.state.balancePgt || 0) + bet });
    updateSlotsWagerLabels();
    slotsIsSpinning = false;
    stopSlotsAutoSpin();
    setSlotsAnnouncement('Spin error — wager refunded.', '#fb7185');
    triggerToast((result && result.error) || 'Slots spin failed.', 'error');
    updateSlotsButtonsUI();
    return;
  }

  const grid = result.grid || slotsCurrentGrid;
  slotsCurrentGrid = grid;
  const isTease = !slotsTurbo && detectReel3Anticipation(grid);

  const r0Delay = slotsTurbo ? 180 : 520;
  const r1Delay = slotsTurbo ? 320 : 900;
  const r2Delay = slotsTurbo ? 460 : (isTease ? 1750 : 1280);

  const elapsed0 = Date.now() - spinStartAt;
  if (elapsed0 < r0Delay) await sleep(r0Delay - elapsed0);
  stopReelVisual(0, [grid[0][0], grid[1][0], grid[2][0]], false);

  const elapsed1 = Date.now() - spinStartAt;
  if (elapsed1 < r1Delay) await sleep(r1Delay - elapsed1);
  stopReelVisual(1, [grid[0][1], grid[1][1], grid[2][1]], isTease);

  if (isTease) {
    const col2 = document.getElementById('slots-reel-2');
    if (col2) col2.classList.add('is-anticipation');
    setSlotsAnnouncement('✨ BIG HIT POSSIBLE... ✨', '#f5b942');
  }

  const elapsed2 = Date.now() - spinStartAt;
  if (elapsed2 < r2Delay) await sleep(r2Delay - elapsed2);

  if (slotsSpinTickTimer) {
    clearInterval(slotsSpinTickTimer);
    slotsSpinTickTimer = null;
  }
  stopReelVisual(2, [grid[0][2], grid[1][2], grid[2][2]], false);

  const payout = parseFloat(result.payout || 0);
  const mult = parseFloat(result.multiplier || 0);
  const winLines = Array.isArray(result.winning_lines) ? result.winning_lines : [];
  const scatterCount = parseInt(result.scatter_count || 0, 10) || 0;

  if (result.new_balance !== undefined && result.new_balance !== null) {
    appState.update({ balancePgt: parseFloat(result.new_balance) });
  }
  updateSlotsWagerLabels();

  if (result.jackpot_amount) {
    const counterEl = document.getElementById('progressive-jackpot-counter');
    if (counterEl) counterEl.innerText = `${parseFloat(result.jackpot_amount).toFixed(2)} PGT`;
  }
  if (result.jackpot_won && typeof window.handleServerJackpotWin === 'function') {
    window.handleServerJackpotWin(result, 'Cyber Slots');
  }

  if (payout > 0) {
    drawWinningPaylines(winLines, grid, scatterCount);
    const lastWinEl = document.getElementById('slots-last-win-pill');
    if (lastWinEl) lastWinEl.innerHTML = `LAST WIN: <strong>+${payout.toFixed(2)} PGT</strong>`;

    if (sfx && typeof sfx.playSlotWinFanfare === 'function') sfx.playSlotWinFanfare(mult);
    if (mult >= 10) triggerConfetti();

    const parts = [];
    if (winLines.length > 0) parts.push(`${winLines.length} Line${winLines.length > 1 ? 's' : ''}`);
    if (scatterCount >= 2) parts.push(`${scatterCount} Scatters`);
    const tag = parts.length > 0 ? ` (${parts.join(' + ')})` : '';
    const winMsg = result.jackpot_won
      ? `👑 GLOBAL JACKPOT HIT! +${parseFloat(result.jackpot_payout || 0).toFixed(2)} PGT!`
      : `🎉 ${mult.toFixed(2)}× WIN! +${payout.toFixed(2)} PGT${tag}`;
    setSlotsAnnouncement(winMsg, mult >= 5 || result.jackpot_won ? '#f5b942' : '#2ee59d');
    if (payout > bet) {
      appState.addActivity('You', `won Cyber Slots (${mult.toFixed(2)}×)`, `+${payout.toFixed(2)} PGT`);
    }
  } else {
    setSlotsAnnouncement('No match this spin — try again!', 'var(--text-muted)');
  }

  recordGameMetrics('Cyber Slots', bet, payout, 0, true);
  logBetWin('Cyber Slots', bet, payout, mult, true);

  slotsIsSpinning = false;

  // Continue auto-spin if active and safe
  if (slotsAutoRemaining > 0) {
    slotsAutoRemaining -= 1;
    const panel = document.getElementById('panel-game-slots');
    const panelHidden = !panel || panel.style.display === 'none';
    const nextBal = parseFloat((appState && appState.state && appState.state.balancePgt) || 0);
    if (panelHidden || mult >= 10 || result.jackpot_won || nextBal < bet) {
      if (mult >= 10 || result.jackpot_won) {
        triggerToast('🔁 Auto-Spin paused on big win!', 'success');
      }
      stopSlotsAutoSpin();
    } else if (slotsAutoRemaining > 0) {
      updateSlotsButtonsUI();
      slotsAutoTimer = setTimeout(function() {
        spinCyberSlots();
      }, slotsTurbo ? 320 : 680);
      return;
    }
  }
  updateSlotsButtonsUI();
}
window.spinCyberSlots = spinCyberSlots;
