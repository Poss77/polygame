// Auto-split from src/js/core/db-sync.js
import { supabase } from '../config.js';
import { appState } from '../state.js';
import { triggerToast, escapeHtml } from '../ui.js';
import { getAppState } from './sync-helpers.js';

// Global Jackpot Sync Logic with Silent Retry Guard, 60s Throttle & Active Tab Visibility Sentinel
let lastJackpotSyncTime = 0;
const JACKPOT_MIN_THROTTLE_MS = 60 * 1000;

export async function syncJackpotData(force = false) {
  if (!supabase) return;
  // If tab is in background or device was sleeping, skip polling to prevent stale socket errors
  if (typeof document !== 'undefined' && document.hidden) return;

  const now = Date.now();
  if (!force && (now - lastJackpotSyncTime < JACKPOT_MIN_THROTTLE_MS)) return;
  lastJackpotSyncTime = now;

  const fetchWithRetry = async (queryFn, retries = 2, delayMs = 300) => {
    for (let i = 0; i <= retries; i++) {
      try {
        const res = await queryFn();
        if (res && !res.error) return res;
        if (i < retries) await new Promise(r => setTimeout(r, delayMs));
      } catch (e) {
        if (i < retries) await new Promise(r => setTimeout(r, delayMs));
        else return { data: null, error: e };
      }
    }
    return { data: null, error: 'Max retries exceeded' };
  };

  try {
    // Fetch jackpot counter with silent retry guard
    const jackpotRes = await fetchWithRetry(() =>
      supabase.from('global_jackpot').select('amount, current_amount').eq('id', 1).single()
    );

    if (jackpotRes && jackpotRes.data) {
      const val = parseFloat(jackpotRes.data.current_amount || jackpotRes.data.amount || 2000.0);
      const counterEl = document.getElementById('progressive-jackpot-counter');
      if (counterEl) {
        counterEl.innerText = `${Math.max(2000.0, val).toFixed(2)} PGT`;
      }
    }

    // Fetch winners list with silent retry guard
    const winnersRes = await fetchWithRetry(() =>
      supabase.from('jackpot_winners').select('wallet_address, amount, won_at').order('won_at', { ascending: false }).limit(10)
    );

    if (winnersRes && winnersRes.data) {
      const winnersData = winnersRes.data;

      // Retroactive Grand Jackpot Celebration Check
      // If the active player won the most recent progressive jackpot and hasn't celebrated yet, trigger it!
      try {
        const activeSt = (typeof getAppState === 'function' ? getAppState() : (window.appState || null));
        const myPrimary = (activeSt?.state?.walletAddress || activeSt?.state?.playerId || '').toLowerCase();
        const myLinked = (activeSt?.state?.linkedWalletAddress || '').toLowerCase();

        if (winnersData.length > 0 && (myPrimary || myLinked)) {
          const topWinner = winnersData[0];
          const topAddr = (topWinner.wallet_address || '').toLowerCase();
          const isCurrentUserWinner = (myPrimary && topAddr === myPrimary) || (myLinked && topAddr === myLinked);

          if (isCurrentUserWinner) {
            const celebrationKey = 'celebrated_jackpot_' + topWinner.won_at;
            const winTime = new Date(topWinner.won_at).getTime();
            const isRecent = (Date.now() - winTime) < (72 * 3600 * 1000); // Won within last 72h

            if (isRecent && !localStorage.getItem(celebrationKey)) {
              try {
                localStorage.setItem(celebrationKey, 'true');
              } catch (e) {}

              setTimeout(() => {
                if (typeof window.triggerJackpotCelebration === 'function') {
                  const winnerName = activeSt?.state?.username || 'You';
                  window.triggerJackpotCelebration({
                    amount: topWinner.amount,
                    gameName: 'Global Progressive Jackpot',
                    winnerName: winnerName
                  });
                }
              }, 1200);
            }
          }
        }
      } catch (celebErr) {
        console.warn("[syncJackpotData] Celebration check error:", celebErr);
      }

      const listEl = document.getElementById('jackpot-winners-list');
      if (listEl) {
        listEl.innerHTML = '';
        if (winnersData.length === 0) {
          listEl.innerHTML = '<div style="color: var(--text-dim); text-align: center; padding: 1rem;">No winners yet. Spin to be the first!</div>';
        } else {
          // Fetch user profiles map ONLY for winner addresses to eliminate full-table scans
          const winnerAddrs = Array.from(new Set(winnersData.map(w => (w.wallet_address || '').toLowerCase()).filter(Boolean)));
          const userMap = {};
          if (winnerAddrs.length > 0) {
            try {
              const orFilters = winnerAddrs.map(a => `player_id.eq.${a},linked_wallet_address.eq.${a}`).join(',');
              const profilesRes = await fetchWithRetry(() =>
                supabase.from('users').select('player_id, linked_wallet_address, username').or(orFilters).limit(20)
              );
              if (profilesRes && profilesRes.data) {
                profilesRes.data.forEach(u => {
                  if (u.username && u.username.trim() !== '') {
                    if (u.player_id) userMap[u.player_id.toLowerCase()] = u.username.trim();
                    if (u.linked_wallet_address) userMap[u.linked_wallet_address.toLowerCase()] = u.username.trim();
                  }
                });
              }
            } catch (e) {}
          }

          const activeSt = (typeof getAppState === 'function' ? getAppState() : (window.appState || null));
          const myPrimary = (activeSt?.state?.walletAddress || activeSt?.state?.playerId || '').toLowerCase();
          const myLinked = (activeSt?.state?.linkedWalletAddress || '').toLowerCase();

          winnersData.forEach(winner => {
            const rawAddr = (winner.wallet_address || '').toLowerCase();
            const isUser = myPrimary && (rawAddr === myPrimary || rawAddr === myLinked);
            
            let displayName = userMap[rawAddr];
            let isCustomName = !!displayName;

            if (!displayName) {
              if (isUser && activeSt?.state?.username) {
                displayName = activeSt.state.username;
                isCustomName = true;
              } else {
                displayName = winner.wallet_address.length >= 10 
                  ? `${winner.wallet_address.substring(0, 6)}...${winner.wallet_address.substring(winner.wallet_address.length - 4)}` 
                  : winner.wallet_address;
              }
            }

            const date = new Date(winner.won_at).toLocaleDateString();
            const div = document.createElement('div');
            div.style.cssText = `display: flex; justify-content: space-between; align-items: center; padding: 0.5rem; background: ${isUser ? 'rgba(0, 240, 255, 0.08)' : 'rgba(255,255,255,0.02)'}; border: 1px solid var(--border-glass); border-radius: var(--border-radius-sm);`;
            const safeDisplayName = typeof escapeHtml === 'function' ? escapeHtml(displayName) : displayName;
            div.innerHTML = `
              <span style="color: var(--color-primary); font-weight: ${isCustomName ? '700' : '400'}; ${!isCustomName ? 'font-family: monospace;' : ''}">
                ${safeDisplayName} ${isUser ? '<span style="font-size: 0.75rem; color: var(--color-accent); margin-left: 0.25rem;">(You)</span>' : ''}
              </span>
              <span style="color: var(--text-muted); font-size: 0.8rem;">${date}</span>
              <strong style="color: var(--color-accent);">+${parseFloat(winner.amount).toFixed(2)} PGT</strong>
            `;
            listEl.appendChild(div);
          });
        }
      }
    }
  } catch (err) {
    console.warn("[syncJackpotData] Silent retry caught:", err);
  }
}
window.syncJackpotData = syncJackpotData;

// Start auto-sync interval for jackpot (every 120 seconds, only when tab is visible and betting/arcade view is active)
const isJackpotUiActive = () => {
  if (typeof document === 'undefined') return false;
  if (document.hidden) return false;
  if (typeof window.isAnyArcadeGamePlaying === 'function' && window.isAnyArcadeGamePlaying()) return false;
  const gamesTab = document.getElementById('view-games');
  const dashTab = document.getElementById('view-dashboard');
  const isGamesActive = (gamesTab && gamesTab.classList.contains('active')) || (dashTab && dashTab.classList.contains('active'));
  if (!isGamesActive) return false;
  const counterEl = document.getElementById('progressive-jackpot-counter');
  return !!(counterEl && counterEl.offsetParent !== null);
};

setInterval(() => {
  if (!isJackpotUiActive()) return;
  syncJackpotData();
}, 120000);

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && isJackpotUiActive()) {
      syncJackpotData();
    }
  });
}

// Live Referral Data Sync Logic
export async function syncReferralData() {
  if (!supabase || !appState.state.walletConnected || !appState.state.walletAddress) return;
  try {
    const { data: rows, error } = await supabase
      .from('users')
      .select('unclaimed_referral_pgt, total_referral_commission, unclaimed_referral_pol, total_referral_pol, is_ambassador, referrals_count, referrals_l1, referrals_l2, referrals_l3, referrals_l4, referrals_list')
      .or(`player_id.eq.${appState.getPlayerId().toLowerCase()},linked_wallet_address.eq.${appState.getPlayerId().toLowerCase()}`)
      .order('created_at', { ascending: true })
      .limit(1);

    const data = (Array.isArray(rows) && rows.length > 0) ? rows[0] : null;

    if (data && !error) {
      appState.update({
        unclaimedReferralPgt: parseFloat(data.unclaimed_referral_pgt || 0),
        unclaimedReferralPol: parseFloat(data.unclaimed_referral_pol || 0),
        totalReferralPol: parseFloat(data.total_referral_pol || 0),
        isAmbassador: !!data.is_ambassador,
        totalReferralCommission: parseFloat(data.total_referral_commission || 0),
        referralsCount: data.referrals_count || 0,
        referralsL1: data.referrals_l1 || 0,
        referralsL2: data.referrals_l2 || 0,
        referralsL3: data.referrals_l3 || 0,
        referralsL4: data.referrals_l4 || 0,
        referralsList: data.referrals_list || []
      });
    }
  } catch (err) {
    console.warn("Referral sync error:", err);
  }
}
window.syncReferralData = syncReferralData;

export function handleServerJackpotWin(serverResult, gameName = 'Casino Game') {
  if (serverResult && serverResult.jackpot_won && serverResult.jackpot_payout > 0) {
    const numAmt = parseFloat(serverResult.jackpot_payout);
    const formatAmt = numAmt.toFixed(2);
    const activeSt = (typeof getAppState === 'function' ? getAppState() : (window.appState || null));
    const winnerName = activeSt?.state?.username || 'You';

    // Store flag in localStorage to avoid duplicate celebration on sync
    try {
      if (serverResult.jackpot_won_at) {
        localStorage.setItem('celebrated_jackpot_' + serverResult.jackpot_won_at, 'true');
      }
      localStorage.setItem('celebrated_jackpot_latest', Date.now().toString());
    } catch (e) {}

    // 1. Full-screen Grand Jackpot Celebration Modal + Synthesizer Fanfare + Confetti
    if (typeof window.triggerJackpotCelebration === 'function') {
      window.triggerJackpotCelebration({
        amount: numAmt,
        gameName: gameName,
        winnerName: winnerName
      });
    }

    // 2. High-priority toast notification (duration 10s)
    if (window.triggerToast) {
      window.triggerToast(`🚨 GLOBAL PROGRESSIVE JACKPOT HIT! You won +${formatAmt} PGT on ${gameName}! 👑`, 'success', 10000);
    }

    // 3. Activity feed
    if (appState && appState.addActivity) {
      appState.addActivity('You', `won the Global Progressive Jackpot on ${gameName}`, `+${formatAmt} PGT`);
    }

    // 4. Discord announcement
    if (typeof window.sendDiscordJackpotWin === 'function') {
      window.sendDiscordJackpotWin(numAmt, gameName, winnerName);
    }

    // 5. Refresh counters & winners list
    syncJackpotData();
  }
}
window.handleServerJackpotWin = handleServerJackpotWin;

export async function processBetJackpot(betAmount, gameName = 'Casino Game') {
  const numBet = parseFloat(betAmount) || 0;
  if (numBet <= 0) return 0;

  const incVal = numBet * 0.01;

  // Optimistic live UI counter update
  const counterEl = document.getElementById('progressive-jackpot-counter');
  if (counterEl) {
    const rawVal = counterEl.innerText.replace(/[^0-9.]/g, '');
    const currentVal = parseFloat(rawVal) || 2000.0;
    counterEl.innerText = `${(currentVal + incVal).toFixed(2)} PGT`;
  }
  return 0;
}
window.processBetJackpot = processBetJackpot;

export async function recordGameMetrics(game, wager, payout, playtimeSeconds = 0, skipServerRpc = false) {
  if (typeof window.trackQuestProgress === 'function') {
    const gName = (game || '').trim().toLowerCase();
    const isEarnGame = ['astro', 'dodge', 'invader', 'drift', 'stacker', 'skeet'].some(k => gName.includes(k));
    const isBetGame = ['roshambo', 'spinner', 'plinko', 'crash', 'mines', 'blackjack', 'slot'].some(k => gName.includes(k));

    if (isEarnGame) {
      window.trackQuestProgress('arcade', 1);
    } else if (isBetGame) {
      if (payout > (wager || 0)) {
        window.trackQuestProgress('wins', 1);
      }
    }
  }
  if (skipServerRpc || !supabase) return;
  
  try {
    // Call the RPC function to atomically increment global game metrics
    await supabase.rpc('log_game_metric', { 
      p_game: game, 
      p_wager: wager, 
      p_payout: payout,
      p_playtime_seconds: playtimeSeconds
    });
  } catch (e) {
    console.error("Failed to log game metrics:", e);
  }
}

export async function logBetWin(game, betAmount, payout, multiplier, skipDbInsert = false) {
  const bet = parseFloat(betAmount || 0);
  const pay = parseFloat(payout || 0);
  const mult = parseFloat(multiplier !== undefined && multiplier !== null ? multiplier : (bet > 0 ? pay / bet : 1.0));
  const isWin = pay > bet;
  const isPush = pay === bet && bet > 0;
  const outcome = isWin ? 'win' : (isPush ? 'push' : 'loss');
  const profitLoss = Math.round((pay - bet) * 100) / 100;

  if (!supabase || !appState.isPlayerConnected()) return;
  const targetId = appState.getPlayerId() || appState.state.walletAddress || '';
  if (!targetId) return;

  if (!skipDbInsert) {
    try {
      const payload = {
        wallet_address: targetId.toLowerCase(),
        player_id: (appState.getPlayerId() || targetId).toLowerCase(),
        game: game,
        bet_amount: bet,
        payout: pay,
        multiplier: mult,
        outcome: outcome,
        profit_loss: profitLoss
      };
      const { error } = await supabase.from('bet_wins').insert(payload);
      if (error) {
        // Fallback in case outcome or profit_loss columns do not exist yet
        await supabase.from('bet_wins').insert({
          wallet_address: targetId.toLowerCase(),
          player_id: (appState.getPlayerId() || targetId).toLowerCase(),
          game: game,
          bet_amount: bet,
          payout: pay,
          multiplier: mult
        });
      }
    } catch (e) {
      // Non-blocking log catch
    }
  }

  if (pay > 0 && typeof window.loadWeeklyWinsLeaderboard === 'function') {
    window.loadWeeklyWinsLeaderboard(true);
  }

  // Trigger Discord Webhook Notification ONLY for actual Big Bet Wins (Profit > 100 PGT threshold)
  // Dispatched AFTER bet_wins DB insert so discord-relay anti-spoof guard always finds the record
  if (isWin && profitLoss > 100) {
    if (typeof window.sendDiscordBetWinAnnouncement === 'function') {
      window.sendDiscordBetWinAnnouncement(game, bet, pay, mult);
    } else if (typeof window.sendDiscordBigWin === 'function') {
      window.sendDiscordBigWin(game, bet, pay, mult);
    }
  }
}
