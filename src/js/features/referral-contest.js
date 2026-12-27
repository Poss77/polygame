import { supabase } from '../core/config.js';
import { appState } from '../core/state.js';
import { escapeHtml, triggerToast } from '../core/ui.js';
import { sfx } from '../core/audio.js';

const CACHE_TTL_MS = 30000;
let _contestCache = { data: null, fetchedAt: 0, viewerKey: '', contestId: null };
let _activeSubtab = 'current'; // 'current' | 'settlement' | 'winners'
let _selectedContestId = null;
let _countdownInterval = null;
let _lastBoardData = null;

function getViewerId() {
  const st = (typeof window !== 'undefined' && window.appState && window.appState.state) ? window.appState.state : (appState?.state || null);
  if (!st) return '';
  if (typeof appState?.getPlayerId === 'function') {
    const pid = appState.getPlayerId();
    if (pid && !String(pid).startsWith('0xguest')) return String(pid);
  }
  return String(st.playerId || st.linkedWalletAddress || st.walletAddress || '');
}

function getInviteUrl(myStanding) {
  const refInput = document.getElementById('ref-invite-link');
  const st = (typeof window !== 'undefined' && window.appState && window.appState.state) ? window.appState.state : (appState?.state || null);
  const code = myStanding?.referral_code || st?.referralCode || st?.playerId || '';
  if (code && !String(code).startsWith('0xguest')) {
    return `https://polygongaming.io/?ref=${encodeURIComponent(String(code))}`;
  }
  if (refInput && refInput.value && refInput.value.includes('?ref=')) {
    return refInput.value;
  }
  return 'https://polygongaming.io/';
}

function getFallbackBoard() {
  return {
    success: true,
    contest: {
      contest_id: '2027-01',
      title: 'January 2027 Referral Contest',
      prizes_usd: [10, 5, 2],
      total_pool_usd: 17,
      min_points: 3,
      tier_points_json: { '0': 1, '1': 2, '2': 3, '3': 4, '4': 5, '5': 6 },
      payout_currency: 'USDC (Polygon)',
      status: 'active',
      phase: 'upcoming',
      starts_at: '2026-12-28T00:00:00Z',
      ends_at: '2027-02-01T00:00:00Z',
      payout_at: '2027-02-08T00:00:00Z'
    },
    contests_list: [],
    standings: [],
    my_standing: null,
    past_winners: []
  };
}

function formatPrize(n) {
  const val = Number(n || 0);
  if (!Number.isFinite(val)) return '$0';
  return Number.isInteger(val) ? `$${val}` : `$${val.toFixed(2)}`;
}

function formatPrizesCsv(prizes) {
  if (!Array.isArray(prizes) || prizes.length === 0) return '$10 · $5 · $2';
  return prizes.slice(0, 3).map(formatPrize).join(' · ');
}

function formatCountdown(targetIso) {
  const diff = new Date(targetIso).getTime() - Date.now();
  if (!Number.isFinite(diff) || diff <= 0) return '0d 00h 00m 00s';
  const totalSec = Math.floor(diff / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

function formatShortUtc(iso) {
  if (!iso) return '--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--';
  return d.toISOString().slice(0, 10) + ' ' + d.toISOString().slice(11, 16) + ' UTC';
}

function getPhaseMeta(phase) {
  switch (phase) {
    case 'active':
      return { text: '🟢 Live Competition', cls: 'phase-active' };
    case 'settlement':
      return { text: '⏳ 7-Day Payout Settlement', cls: 'phase-settlement' };
    case 'ready_for_payout':
      return { text: '💰 Ready for Payout', cls: 'phase-ready' };
    case 'finalized':
      return { text: '🔒 Finalized — Paying Out', cls: 'phase-settlement' };
    case 'paid':
      return { text: '✅ Completed & Paid', cls: 'phase-paid' };
    default:
      return { text: '⏳ Launching Soon', cls: 'phase-upcoming' };
  }
}

function getCountdownTarget(contest) {
  if (!contest) return { label: 'Starts in', iso: '2026-12-28T00:00:00Z' };
  if (contest.phase === 'upcoming') {
    return { label: 'Starts in', iso: contest.starts_at };
  }
  if (contest.phase === 'active') {
    return { label: 'Ends in (Last Sunday UTC)', iso: contest.ends_at };
  }
  if (contest.phase === 'settlement') {
    return { label: 'Payout Evaluation in', iso: contest.payout_at };
  }
  if (contest.phase === 'ready_for_payout' || contest.phase === 'finalized') {
    return { label: 'Payout Status', iso: null, staticText: 'Processing Payout' };
  }
  return { label: 'Contest Complete', iso: null, staticText: 'Paid Out' };
}

function medalForRank(rank) {
  if (rank === 1) return '🥇';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  return `#${rank}`;
}

async function fetchContestBoard(contestId = null, forceRefresh = false) {
  const viewerId = getViewerId();
  const viewerKey = viewerId.toLowerCase();
  const now = Date.now();
  if (
    !forceRefresh &&
    _contestCache.data &&
    _contestCache.viewerKey === viewerKey &&
    _contestCache.contestId === contestId &&
    now - _contestCache.fetchedAt < CACHE_TTL_MS
  ) {
    return _contestCache.data;
  }

  if (!supabase) return getFallbackBoard();

  try {
    const params = {};
    if (contestId) params.p_contest_id = contestId;
    if (viewerId) params.p_viewer_id = viewerId;
    const { data, error } = await supabase.rpc('get_monthly_referral_contest_board', params);
    if (error || !data || data.success === false) {
      if (error && window.POLY_DEBUG) console.warn('[ReferralContest] RPC fallback:', error.message);
      return getFallbackBoard();
    }
    _contestCache = { data, fetchedAt: now, viewerKey, contestId };
    return data;
  } catch (err) {
    if (window.POLY_DEBUG) console.warn('[ReferralContest] fetch error:', err);
    return getFallbackBoard();
  }
}

function startCountdownTicker() {
  if (_countdownInterval) clearInterval(_countdownInterval);
  const tick = () => {
    if (!_lastBoardData || !_lastBoardData.contest) return;
    const c = _lastBoardData.contest;
    const tgt = getCountdownTarget(c);
    const valText = tgt.staticText || formatCountdown(tgt.iso);

    const lblEl = document.getElementById('contest-countdown-label');
    const timerEl = document.getElementById('contest-countdown-timer');
    if (lblEl) lblEl.textContent = tgt.label;
    if (timerEl) timerEl.textContent = valText;

    const dashCd = document.getElementById('dash-contest-countdown');
    if (dashCd) {
      dashCd.textContent = tgt.staticText ? tgt.staticText : `${tgt.label.replace(' (Last Sunday UTC)', '')}: ${valText}`;
    }
    const refCd = document.getElementById('ref-contest-countdown');
    if (refCd) {
      refCd.textContent = tgt.staticText ? tgt.staticText : `${tgt.label.replace(' (Last Sunday UTC)', '')}: ${valText}`;
    }
  };
  tick();
  _countdownInterval = setInterval(tick, 1000);
}

function updateShortcuts(board) {
  if (!board || !board.contest) return;
  const c = board.contest;
  const prizesStr = formatPrizesCsv(c.prizes_usd);
  const phase = getPhaseMeta(c.phase);
  const minPts = Number(c.min_points || 3);

  // Dashboard shortcut
  const dashPhase = document.getElementById('dash-contest-phase-pill');
  const dashTitle = document.getElementById('dash-contest-title');
  const dashPrizes = document.getElementById('dash-contest-prizes-label');
  const dashMin = document.getElementById('dash-contest-min-pts');
  if (dashPhase) {
    dashPhase.textContent = phase.text;
    dashPhase.className = `contest-phase-badge ${phase.cls}`;
  }
  if (dashTitle) dashTitle.textContent = c.title || 'Monthly Referral Contest';
  if (dashPrizes) dashPrizes.textContent = prizesStr;
  if (dashMin) dashMin.textContent = String(minPts);

  // Referrals page shortcut
  const refPhase = document.getElementById('ref-contest-phase-pill');
  const refTitle = document.getElementById('ref-contest-title');
  const refPrizes = document.getElementById('ref-contest-prizes-label');
  const refMin = document.getElementById('ref-contest-min-pts');
  const refMine = document.getElementById('ref-contest-my-badge');
  if (refPhase) {
    refPhase.textContent = phase.text;
    refPhase.className = `contest-phase-badge ${phase.cls}`;
  }
  if (refTitle) refTitle.textContent = c.title || 'Monthly Referral Contest';
  if (refPrizes) refPrizes.textContent = prizesStr;
  if (refMin) refMin.textContent = String(minPts);
  if (refMine) {
    const ms = board.my_standing;
    if (ms && ms.is_excluded_staff) {
      refMine.textContent = 'Excluded (Admin/Founder)';
      refMine.style.color = '#94a3b8';
    } else if (ms) {
      const rTxt = ms.rank ? `Rank #${ms.rank}` : 'Unranked';
      refMine.textContent = `Your Score: ${ms.contest_points || 0} pts · ${rTxt}`;
      refMine.style.color = ms.qualifies_for_prize ? '#00ff88' : '#ffd700';
    } else {
      refMine.textContent = `Invite friends to score ${minPts}+ pts!`;
      refMine.style.color = 'var(--text-muted)';
    }
  }
}

function renderHero(contest) {
  const phaseMeta = getPhaseMeta(contest.phase);
  const phaseEl = document.getElementById('contest-phase-badge');
  if (phaseEl) {
    phaseEl.textContent = phaseMeta.text;
    phaseEl.className = `contest-phase-badge ${phaseMeta.cls}`;
  }

  const titleEl = document.getElementById('contest-hero-title');
  if (titleEl) titleEl.textContent = contest.title || 'Monthly Referral Contest';

  const currEl = document.getElementById('contest-currency-badge');
  if (currEl) currEl.textContent = contest.payout_currency || 'USDC (Polygon)';

  const minPts = Number(contest.min_points || 3);
  const minPillEl = document.getElementById('contest-min-pts-pill');
  if (minPillEl) minPillEl.textContent = `Min ${minPts} pts to win`;
  const minInlineEl = document.getElementById('contest-min-points-inline');
  if (minInlineEl) minInlineEl.textContent = `${minPts} pts`;

  const poolTotalEl = document.getElementById('contest-pool-total-badge');
  if (poolTotalEl) poolTotalEl.textContent = `Total Pool: ${formatPrize(contest.total_pool_usd)} USD`;

  const datesEl = document.getElementById('contest-schedule-dates');
  if (datesEl) {
    datesEl.textContent = `Window: ${formatShortUtc(contest.starts_at)} → ${formatShortUtc(contest.ends_at)} · Payout: ${formatShortUtc(contest.payout_at)}`;
  }

  const podiumEl = document.getElementById('contest-podium-grid');
  if (podiumEl) {
    const prizes = Array.isArray(contest.prizes_usd) ? contest.prizes_usd : [10, 5, 2];
    podiumEl.innerHTML = prizes.map((amt, i) => {
      const rank = i + 1;
      const cls = rank <= 3 ? `rank-${rank}` : 'rank-other';
      const label = rank === 1 ? '🥇 1st Place' : rank === 2 ? '🥈 2nd Place' : rank === 3 ? '🥉 3rd Place' : `#${rank} Place`;
      return `
        <div class="contest-prize-card ${cls}">
          <span class="prize-medal">${label}</span>
          <strong class="prize-amount">${escapeHtml(formatPrize(amt))}</strong>
          <span class="prize-unit">${escapeHtml(contest.payout_currency || 'USDC (Polygon)')}</span>
        </div>
      `;
    }).join('');
  }

  const legendEl = document.getElementById('contest-level-legend');
  if (legendEl) {
    const tp = contest.tier_points_json || { '0': 1, '1': 2, '2': 3, '3': 4, '4': 5, '5': 6 };
    const meta = [
      { k: '0', label: '⚪ Dormant (L0)' },
      { k: '1', label: '🥉 L1 Scout' },
      { k: '2', label: '🥈 L2 Contender' },
      { k: '3', label: '🥇 L3 Veteran' },
      { k: '4', label: '💎 L4 Elite' },
      { k: '5', label: '👑 L5 Apex' }
    ];
    legendEl.innerHTML = meta.map(m => {
      const pts = Number(tp[m.k] ?? (Number(m.k) + 1));
      return `<span class="contest-lvl-chip lvl-${m.k}">${m.label}: <strong>${pts} ${pts === 1 ? 'pt' : 'pts'}</strong></span>`;
    }).join('');
  }
}

function renderMyStanding(contest, myStanding) {
  const rankEl = document.getElementById('contest-my-rank');
  const ptsEl = document.getElementById('contest-my-points');
  const recEl = document.getElementById('contest-my-recruits');
  const qualEl = document.getElementById('contest-my-qual');
  const walletEl = document.getElementById('contest-wallet-status');
  const inviteInput = document.getElementById('contest-invite-link');
  const recCountLabel = document.getElementById('contest-my-recruits-count-label');
  const recListEl = document.getElementById('contest-my-recruits-list');
  const minPts = Number(contest.min_points || 3);

  if (inviteInput) {
    inviteInput.value = getInviteUrl(myStanding);
  }

  if (!myStanding) {
    if (rankEl) rankEl.textContent = '--';
    if (ptsEl) ptsEl.textContent = '0 pts';
    if (recEl) recEl.textContent = '0';
    if (qualEl) {
      qualEl.textContent = `Need ${minPts} pts`;
      qualEl.style.color = 'var(--text-muted)';
    }
    if (walletEl) {
      walletEl.innerHTML = `<button type="button" class="btn-secondary" style="font-size: 0.78rem; padding: 0.35rem 0.75rem;" onclick="openModal('wallet')">Sign In to Track</button>`;
    }
    if (recCountLabel) recCountLabel.textContent = '0';
    if (recListEl) {
      recListEl.innerHTML = `<div style="color: var(--text-dim); font-size: 0.82rem; padding: 0.6rem 0;">Sign in and share your invite link to see your contest recruits here.</div>`;
    }
    return;
  }

  if (rankEl) rankEl.textContent = myStanding.is_excluded_staff ? '--' : (myStanding.is_disqualified ? 'DQ' : (myStanding.rank ? `#${myStanding.rank}` : 'Unranked'));
  if (ptsEl) ptsEl.textContent = `${myStanding.contest_points || 0} pts`;
  if (recEl) recEl.textContent = String(myStanding.recruits_count || 0);

  if (qualEl) {
    if (myStanding.is_excluded_staff) {
      qualEl.textContent = 'Excluded (Admin/Founder)';
      qualEl.style.color = '#94a3b8';
    } else if (myStanding.is_disqualified) {
      qualEl.textContent = 'Disqualified';
      qualEl.style.color = '#ef4444';
    } else if (myStanding.qualifies_for_prize) {
      const pAmt = Number(myStanding.projected_prize_usd || 0);
      qualEl.textContent = pAmt > 0 ? `✓ Qualified (${formatPrize(pAmt)})` : `✓ Qualified (≥ ${minPts} pts)`;
      qualEl.style.color = '#00ff88';
    } else {
      qualEl.textContent = `Need ${myStanding.points_needed ?? minPts} more pts`;
      qualEl.style.color = '#ffd700';
    }
  }

  if (walletEl) {
    if (myStanding.has_linked_wallet) {
      const w = String(myStanding.linked_wallet_address || '');
      const shortW = w.length > 10 ? `${w.slice(0, 6)}...${w.slice(-4)}` : w;
      walletEl.innerHTML = `<span class="contest-wallet-ok">✓ Payout Wallet: ${escapeHtml(shortW)}</span>`;
    } else {
      walletEl.innerHTML = `<button type="button" class="btn-secondary contest-wallet-warn" onclick="switchTab('profile')">⚠️ Link Polygon Wallet</button>`;
    }
  }

  const recruits = Array.isArray(myStanding.my_recruits) ? myStanding.my_recruits : [];
  if (recCountLabel) recCountLabel.textContent = String(recruits.length);
  if (recListEl) {
    if (recruits.length === 0) {
      recListEl.innerHTML = `<div style="color: var(--text-dim); font-size: 0.82rem; padding: 0.6rem 0;">No organic invites recorded in this contest window yet. Share your link above!</div>`;
    } else {
      recListEl.innerHTML = `
        <div class="contest-mini-recruits-grid">
          ${recruits.map(r => {
            const lvl = Number(r.current_level || 0);
            const pts = Number(r.current_points || 0);
            const dStr = r.referred_at ? new Date(r.referred_at).toISOString().slice(0, 10) : '--';
            return `
              <div class="contest-mini-recruit-row ${r.is_disqualified ? 'is-dq' : ''}">
                <span class="rec-name">${escapeHtml(r.display_name || 'Player***')}</span>
                <span class="rec-date">${escapeHtml(dStr)}</span>
                <span class="contest-lvl-mini lvl-${lvl}">L${lvl}</span>
                <span class="rec-pts">${r.is_disqualified ? 'DQ' : `+${pts} pt${pts === 1 ? '' : 's'}`}</span>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }
  }
}

function renderStandingsTable(contest, standings, myStanding) {
  const tbody = document.getElementById('contest-rankings-tbody');
  if (!tbody) return;
  const minPts = Number(contest.min_points || 3);
  const viewerPid = (myStanding?.player_id || getViewerId() || '').toLowerCase();

  if (!Array.isArray(standings) || standings.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 1.75rem; color: var(--text-dim);">
          No eligible invites recorded yet for this contest. Share your invite link to claim #1!
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = standings.map(row => {
    const isMe = viewerPid && String(row.player_id || '').toLowerCase() === viewerPid;
    const rank = Number(row.rank || 0);
    const chips = [
      row.l5_count > 0 ? `<span class="contest-lvl-mini lvl-5">L5×${row.l5_count}</span>` : '',
      row.l4_count > 0 ? `<span class="contest-lvl-mini lvl-4">L4×${row.l4_count}</span>` : '',
      row.l3_count > 0 ? `<span class="contest-lvl-mini lvl-3">L3×${row.l3_count}</span>` : '',
      row.l2_count > 0 ? `<span class="contest-lvl-mini lvl-2">L2×${row.l2_count}</span>` : '',
      row.l1_count > 0 ? `<span class="contest-lvl-mini lvl-1">L1×${row.l1_count}</span>` : '',
      row.l0_count > 0 ? `<span class="contest-lvl-mini lvl-0">L0×${row.l0_count}</span>` : ''
    ].filter(Boolean).join('');

    let prizeHtml = '';
    if (row.payout_status === 'paid' && row.tx_hash) {
      prizeHtml = `<a href="https://polygonscan.com/tx/${encodeURIComponent(row.tx_hash)}" target="_blank" rel="noopener noreferrer" class="contest-prize-pill paid">✅ Paid ${escapeHtml(formatPrize(row.projected_prize_usd))} ↗</a>`;
    } else if (Number(row.projected_prize_usd || 0) > 0 && row.qualifies_for_prize) {
      const shortCurr = String(contest.payout_currency || 'USDC').replace(/\s*\(Polygon\)/i, '').trim() || 'USDC';
      prizeHtml = `<span class="contest-prize-pill winning">${escapeHtml(formatPrize(row.projected_prize_usd))} ${escapeHtml(shortCurr)}</span>`;
    } else if (!row.qualifies_for_prize) {
      prizeHtml = `<span class="contest-prize-pill needs-pts">Needs ${minPts}+ pts</span>`;
    } else {
      prizeHtml = `<span class="contest-prize-pill qualified">Qualified</span>`;
    }

    const safePid = escapeHtml(String(row.player_id || ''));
    const nameHtml = `<button type="button" class="contest-player-link" onclick="if(window.openPublicProfileModal) window.openPublicProfileModal('${safePid}');">${escapeHtml(row.display_name || 'Player')}${isMe ? ' <span class="contest-you-tag">YOU</span>' : ''}</button>`;

    return `
      <tr class="${isMe ? 'contest-row-me' : ''} ${rank <= 3 ? `contest-row-top-${rank}` : ''}">
        <td class="contest-rank-cell">${medalForRank(rank)}</td>
        <td>${nameHtml}</td>
        <td style="text-align: center; font-weight: 700;">${Number(row.recruits_count || 0)}</td>
        <td><div class="contest-chips-row">${chips || '<span style="color:var(--text-dim);">—</span>'}</div></td>
        <td style="text-align: right; font-weight: 900; color: var(--color-accent); font-family: var(--font-mono);">${Number(row.contest_points || 0)}</td>
        <td style="text-align: right;">${prizeHtml}</td>
      </tr>
    `;
  }).join('');
}

function renderPastWinners(winners) {
  const tbody = document.getElementById('contest-past-winners-tbody');
  if (!tbody) return;
  if (!Array.isArray(winners) || winners.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 1.75rem; color: var(--text-dim);">
          No completed contests yet — join the current competition to become our first champion!
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = winners.map(w => {
    const txHtml = w.tx_hash
      ? `<a href="https://polygonscan.com/tx/${encodeURIComponent(w.tx_hash)}" target="_blank" rel="noopener noreferrer" style="color: var(--color-accent); font-weight: 700; text-decoration: none;">${escapeHtml(String(w.tx_hash).slice(0, 8))}... ↗</a>`
      : `<span style="color: #ffd700; font-size: 0.78rem;">Pending</span>`;
    const paidDetail = w.paid_amount && w.paid_currency
      ? `<div style="font-size: 0.7rem; color: var(--text-dim);">${Number(w.paid_amount)} ${escapeHtml(w.paid_currency)}</div>`
      : '';
    return `
      <tr>
        <td style="font-weight: 700;">${escapeHtml(w.contest_title || w.contest_id)}</td>
        <td class="contest-rank-cell">${medalForRank(Number(w.rank || 0))}</td>
        <td>${escapeHtml(w.display_name || 'Winner')}</td>
        <td style="text-align: right; font-family: var(--font-mono); font-weight: 800;">${Number(w.contest_points || 0)}</td>
        <td style="text-align: right; font-weight: 800; color: #00ff88;">${escapeHtml(formatPrize(w.prize_usd))}${paidDetail}</td>
        <td style="text-align: right;">${txHtml}</td>
      </tr>
    `;
  }).join('');
}

function updateSubtabVisibility(board) {
  const list = Array.isArray(board.contests_list) ? board.contests_list : [];
  const settlementContest = list.find(x => x.phase === 'settlement' || x.phase === 'ready_for_payout');
  const settlementBtn = document.getElementById('btn-contest-tab-settlement');
  if (settlementBtn) {
    if (settlementContest) {
      settlementBtn.style.display = 'inline-flex';
      settlementBtn.dataset.contestId = settlementContest.contest_id;
      settlementBtn.textContent = `⏳ Settlement (${settlementContest.contest_id})`;
    } else {
      settlementBtn.style.display = 'none';
    }
  }

  document.getElementById('btn-contest-tab-current')?.classList.toggle('active', _activeSubtab === 'current');
  settlementBtn?.classList.toggle('active', _activeSubtab === 'settlement');
  document.getElementById('btn-contest-tab-winners')?.classList.toggle('active', _activeSubtab === 'winners');

  const activePanel = document.getElementById('contest-active-panel');
  const winnersPanel = document.getElementById('contest-past-winners-panel');
  if (activePanel) activePanel.style.display = _activeSubtab === 'winners' ? 'none' : 'block';
  if (winnersPanel) winnersPanel.style.display = _activeSubtab === 'winners' ? 'block' : 'none';
}

export async function initReferralContestView(forceRefresh = false) {
  const board = await fetchContestBoard(_selectedContestId, forceRefresh);
  _lastBoardData = board;
  updateSubtabVisibility(board);
  renderHero(board.contest);
  renderMyStanding(board.contest, board.my_standing);
  renderStandingsTable(board.contest, board.standings, board.my_standing);
  renderPastWinners(board.past_winners);
  if (!_selectedContestId) {
    updateShortcuts(board);
  }
  startCountdownTicker();
}

export async function refreshReferralContestShortcuts(forceRefresh = false) {
  const board = await fetchContestBoard(null, forceRefresh);
  if (!_selectedContestId) _lastBoardData = board;
  updateShortcuts(board);
  startCountdownTicker();
}

export async function switchReferralContestSubtab(mode = 'current') {
  _activeSubtab = mode;
  if (mode === 'settlement') {
    const settlementBtn = document.getElementById('btn-contest-tab-settlement');
    _selectedContestId = settlementBtn?.dataset?.contestId || null;
  } else {
    _selectedContestId = null;
  }
  await initReferralContestView(false);
}

export function copyContestInviteLink() {
  const input = document.getElementById('contest-invite-link');
  const url = input?.value || getInviteUrl(_lastBoardData?.my_standing);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => {
      if (sfx && typeof sfx.playCoin === 'function') sfx.playCoin();
      triggerToast('Referral contest invite link copied!', 'success');
    }).catch(() => {
      triggerToast('Copy failed — please select and copy the link manually.', 'warning');
    });
  } else if (input) {
    input.select();
    document.execCommand('copy');
    triggerToast('Referral contest invite link copied!', 'success');
  }
}

export function shareContestOnX() {
  const url = getInviteUrl(_lastBoardData?.my_standing);
  const c = _lastBoardData?.contest;
  const prizes = formatPrizesCsv(c?.prizes_usd || [10, 5, 2]);
  const text = `🏆 Competing in the ${c?.title || 'Monthly Referral Contest'} on Polygon Gaming! Prizes: ${prizes} in ${c?.payout_currency || 'USDC (Polygon)'} for top referrers. Play free retro arcade games & earn PGT:`;
  const intent = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
  window.open(intent, '_blank', 'noopener,noreferrer');
}

if (typeof window !== 'undefined') {
  window.initReferralContestView = initReferralContestView;
  window.refreshReferralContestShortcuts = refreshReferralContestShortcuts;
  window.switchReferralContestSubtab = switchReferralContestSubtab;
  window.copyContestInviteLink = copyContestInviteLink;
  window.shareContestOnX = shareContestOnX;
  const bootContestShortcuts = () => {
    setTimeout(() => {
      refreshReferralContestShortcuts(false);
    }, 450);
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootContestShortcuts);
  } else {
    bootContestShortcuts();
  }
}
