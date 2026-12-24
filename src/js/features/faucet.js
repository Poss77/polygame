import { sfx } from '../core/audio.js';
import { appState } from '../core/state.js';
import { openModal, closeModal, triggerToast, confirmDialog } from '../core/ui.js';
import { supabase, SUPABASE_URL, SUPABASE_KEY, TURNSTILE_SITE_KEY } from '../core/config.js';
import { fetchUserTotalPgtLiquidity } from './dex.js';
import { ensureValidSupabaseSession, executeAuthenticatedRpc } from '../core/auth-web3.js';

  // --- Crypto Faucet human verification (Cloudflare Turnstile for non-VIPs) ---

import { getActiveSeasonalEvent, formatSeasonalCountdown } from './seasonal-events.js';

export const btnClaimFaucet = document.getElementById('btn-claim-faucet');
let turnstileFaucetWidgetId = null;
let isFaucetTurnstileVerifying = false;

// Secure True Time query (uses Supabase server Date header, silent fallback)
export async function fetchTrueTime() {
  try {
    if (supabase) {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/users?select=player_id&limit=1`, { 
        method: 'HEAD', 
        headers: { 
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        },
        cache: 'no-store' 
      });
      const serverDateStr = res.headers.get('date');
      if (serverDateStr) {
        const serverMs = new Date(serverDateStr).getTime();
        if (!isNaN(serverMs) && serverMs > 0) return serverMs;
      }
    }
  } catch (err) {
    // Silent fallback to system clock
  }
  return Date.now();
}

export let cachedTrueTimeOffset = 0;
// Update the clock offset on startup
fetchTrueTime().then(trueMs => {
  cachedTrueTimeOffset = trueMs - Date.now();
}).catch(() => {});

export function getSecureNow() {
  return Date.now() + cachedTrueTimeOffset;
}

export const getFaucetAppState = () => {
  if (typeof appState !== 'undefined' && appState && appState.state) return appState;
  if (typeof window !== 'undefined' && window.appState && window.appState.state) return window.appState;
  return null;
};

let _lastServerDexSyncAt = 0;
const DEX_SERVER_SYNC_TTL_MS = 15 * 60 * 1000;

// Background Liquidity Scanner Sync (Server-Verified via sync-dex-liquidity Edge Function)
export async function syncUserLiquidity(force = false) {
  const stateObj = getFaucetAppState();
  if (!stateObj || !stateObj.state) return;

  // Never execute on-chain DEX scans for unauthenticated guests or synthetic accounts
  const isConn = typeof stateObj.isPlayerConnected === 'function' ? stateObj.isPlayerConnected() : false;
  if (!isConn) return;

  const wallet = stateObj.state.linkedWalletAddress || stateObj.state.walletAddress || '';
  if (!wallet || wallet.startsWith('0xguest') || wallet.startsWith('0xpgt') || wallet.startsWith('0xg_') || wallet.length !== 42) return;

  try {
    // 1. Server-verified sync (updates users.dex_liquidity_usd in Supabase both up & down)
    const now = Date.now();
    if (supabase && (force || (now - _lastServerDexSyncAt >= DEX_SERVER_SYNC_TTL_MS))) {
      const hasSession = await ensureValidSupabaseSession().catch(() => false);
      if (hasSession) {
        const { data: fnData, error: fnErr } = await supabase.functions.invoke('sync-dex-liquidity', {
          body: {}
        });
        if (!fnErr && fnData?.success && !fnData?.skipped && typeof fnData.dex_liquidity_usd === 'number') {
          _lastServerDexSyncAt = now;
          const serverUsd = fnData.dex_liquidity_usd;
          const serverMult = fnData.multiplier || (serverUsd >= 150 ? 1.30 : (serverUsd >= 100 ? 1.20 : (serverUsd >= 50 ? 1.10 : 1.0)));
          stateObj.update({
            liquidityPgtAmount: fnData.total_pgt ?? stateObj.state.liquidityPgtAmount ?? 0,
            liquidityUsdAmount: serverUsd,
            dexLiquidityUsd: serverUsd,
            liquidityMultiplier: serverMult,
            isLiquidityProvider: serverMult > 1.0
          });
          if (typeof stateObj.syncUI === 'function') stateObj.syncUI();
          return;
        }
      }
    }

    // 2. Fallback: local read-only DEX scan (never lowers authoritative DB dexLiquidityUsd)
    const res = await fetchUserTotalPgtLiquidity(wallet, force);
    if (res && typeof res.totalPgt === 'number') {
      const liveUsd = res.totalUsd || 0;
      const dbDexUsd = parseFloat(stateObj.state.dexLiquidityUsd || 0);
      const effectiveUsd = Math.max(dbDexUsd, liveUsd);
      let effectiveMult = 1.0;
      if (effectiveUsd >= 150) effectiveMult = 1.30;
      else if (effectiveUsd >= 100) effectiveMult = 1.20;
      else if (effectiveUsd >= 50) effectiveMult = 1.10;

      stateObj.update({
        liquidityPgtAmount: res.totalPgt,
        liquidityUsdAmount: effectiveUsd,
        dexLiquidityUsd: effectiveUsd,
        liquidityMultiplier: effectiveMult,
        isLiquidityProvider: effectiveMult > 1.0
      });
      if (typeof stateObj.syncUI === 'function') stateObj.syncUI();
    }
  } catch (e) {
    console.warn('[syncUserLiquidity Exception]', e);
  }
}
if (typeof window !== 'undefined') window.syncUserLiquidity = syncUserLiquidity;

export function getFaucetCooldownSec() {
  const baseCooldown = 86400; // 24 hours base
  const stateObj = getFaucetAppState();
  if (stateObj && typeof stateObj.isVipActive === 'function' && stateObj.isVipActive()) {
    const vipLevel = typeof stateObj.getVipLevel === 'function' ? stateObj.getVipLevel() : (Number(stateObj?.state?.vipLevel) === 1 ? 1 : 2);
    if (vipLevel >= 2) {
      return Math.floor(baseCooldown * 0.80); // 20% reduction for Tier 2 Gold VIPs (19.2 hours / 69,120 seconds)
    }
    return Math.floor(baseCooldown * 0.90); // 10% reduction for Tier 1 Silver VIPs (21.6 hours / 77,760 seconds)
  }
  return baseCooldown;
}

export function updateFaucetNavBadge(overridePgtReady = null, overrideVipReady = null) {
  const navBadge = document.getElementById('faucet-nav-badge');
  const heroPrimaryBtn = document.getElementById('btn-banner-action');
  if (!navBadge && !heroPrimaryBtn) return;
  const stateObj = getFaucetAppState();
  const isConnected = stateObj && typeof stateObj.isPlayerConnected === 'function' && stateObj.isPlayerConnected();
  if (!isConnected || !stateObj || !stateObj.state) {
    if (navBadge) {
      if (navBadge.style.display !== 'none') navBadge.style.display = 'none';
      navBadge.classList.remove('faucet-ready-pulse');
    }
    if (heroPrimaryBtn) heroPrimaryBtn.classList.remove('btn-faucet-ready');
    return;
  }

  const now = getSecureNow();

  // 1. Evaluate PGT Faucet
  let pgtReady = false;
  if (typeof overridePgtReady === 'boolean') {
    pgtReady = overridePgtReady;
  } else if (!stateObj.state.lastClaimTime) {
    pgtReady = true;
  } else {
    const lastClaimMs = typeof stateObj.state.lastClaimTime === 'number'
      ? stateObj.state.lastClaimTime
      : new Date(stateObj.state.lastClaimTime).getTime();
    const diffSec = Math.floor((now - lastClaimMs) / 1000);
    const cooldownSec = getFaucetCooldownSec();
    pgtReady = isNaN(diffSec) || diffSec >= cooldownSec;
  }

  // 2. Evaluate VIP POL Faucet (only if user has active VIP status)
  let vipReady = false;
  const isVip = typeof stateObj.isVipActive === 'function' && stateObj.isVipActive();
  if (isVip) {
    if (typeof overrideVipReady === 'boolean') {
      vipReady = overrideVipReady;
    } else if (!stateObj.state.lastVipFaucetClaim) {
      vipReady = true;
    } else {
      const lastVipMs = typeof stateObj.state.lastVipFaucetClaim === 'number'
        ? stateObj.state.lastVipFaucetClaim
        : new Date(stateObj.state.lastVipFaucetClaim).getTime();
      const diffVipSec = Math.floor((now - lastVipMs) / 1000);
      const vipCooldownSec = getVipFaucetCooldownSec();
      vipReady = isNaN(diffVipSec) || diffVipSec >= vipCooldownSec;
    }
  }

  // 3. Dynamic Dual Count: "1" if 1 ready, "2" if both ready, hidden if 0 ready
  const readyCount = (pgtReady ? 1 : 0) + (vipReady ? 1 : 0);

  if (navBadge) {
    if (readyCount > 0) {
      navBadge.innerText = readyCount.toString();
      navBadge.style.display = 'inline-flex';
      navBadge.classList.add('faucet-ready-pulse');
      if (readyCount === 2) {
        navBadge.setAttribute('title', '2 Daily Faucets ready to claim: PGT + VIP POL!');
      } else if (pgtReady) {
        navBadge.setAttribute('title', 'Daily PGT Faucet ready to claim!');
      } else {
        navBadge.setAttribute('title', 'VIP POL Faucet ready to claim!');
      }
    } else {
      navBadge.style.display = 'none';
      navBadge.classList.remove('faucet-ready-pulse');
    }
  }

  if (heroPrimaryBtn) {
    heroPrimaryBtn.classList.toggle('btn-faucet-ready', readyCount > 0);
  }
}

export function checkFaucetCooldown() {
  const stateObj = getFaucetAppState();
  if (!stateObj || !stateObj.state) return;

  if (!stateObj.state.lastClaimTime) {
    setFaucetClaimActive(true);
    updateFaucetNavBadge();
    return;
  }

  const lastClaimMs = typeof stateObj.state.lastClaimTime === 'number'
    ? stateObj.state.lastClaimTime
    : new Date(stateObj.state.lastClaimTime).getTime();

  const now = getSecureNow();
  const diffSec = Math.floor((now - lastClaimMs) / 1000);
  const cooldownSec = getFaucetCooldownSec();

  if (isNaN(diffSec) || diffSec >= cooldownSec) {
    setFaucetClaimActive(true);
  } else {
    setFaucetClaimActive(false);
    updateFaucetCooldownTimer(cooldownSec - diffSec);
  }
  updateFaucetNavBadge();
}

export function setFaucetClaimActive(active) {
  updateFaucetNavBadge(active);
  const stateObj = getFaucetAppState();
  const isVip = stateObj && typeof stateObj.isVipActive === 'function' && stateObj.isVipActive();
  const seasonal = (stateObj && typeof stateObj.getActiveSeasonalEvent === 'function') 
    ? stateObj.getActiveSeasonalEvent() 
    : getActiveSeasonalEvent();
  const btnClaim = btnClaimFaucet || document.getElementById('btn-claim-faucet');

  if (active) {
    if (btnClaim) {
      btnClaim.disabled = false;
      const bonusMult = seasonal ? (1 + seasonal.bonusPercent / 100) : 1.0;
      const defaultEst = (stateObj && stateObj.state && typeof stateObj.state.faucetBasePgt === 'number' ? (stateObj.state.faucetBasePgt * bonusMult).toFixed(2) : (seasonal ? "55.00" : "50.00")) + " PGT";
      const estElem = document.getElementById('faucet-estimated-claim');
      let estVal = (estElem && estElem.innerText) ? estElem.innerText.trim() : defaultEst;
      if (estVal.startsWith("Claim ")) estVal = estVal.substring(6).trim();
      btnClaim.innerText = seasonal ? `${seasonal.icon} Claim ` + estVal : "Claim " + estVal;
    }
    const timerText = document.getElementById('faucet-timer-text');
    if (timerText) timerText.innerText = "READY";
    const statusSub = document.getElementById('faucet-status-subtext');
    if (statusSub) {
      if (seasonal) {
        statusSub.innerText = isVip ? `👑${seasonal.icon} VIP Ready (+${seasonal.bonusPercent}%)` : `${seasonal.icon} Ready (+${seasonal.bonusPercent}% Boost)`;
      } else {
        statusSub.innerText = isVip ? "👑 VIP Ready" : "Claim Now";
      }
    }
    
    const ring = document.getElementById('faucet-progress-ring');
    if (ring) ring.style.strokeDashoffset = 0;
    const btnReminder = document.getElementById('btn-faucet-reminder');
    if (btnReminder) btnReminder.style.display = 'none';
  } else {
    if (btnClaim) btnClaim.disabled = true;
    const btnReminder = document.getElementById('btn-faucet-reminder');
    if (btnReminder) {
      btnReminder.style.display = 'flex';
      const isAct = typeof localStorage !== 'undefined' && localStorage.getItem('polygame_faucet_reminder_active') === 'true';
      updateReminderButtons(isAct);
    }
  }
}

export function updateFaucetCooldownTimer(secondsLeft) {
  updateFaucetNavBadge(false);
  const faucetView = document.getElementById('view-faucet');
  if (!faucetView || !faucetView.classList.contains('active')) return;

  const stateObj = getFaucetAppState();
  const isVip = stateObj && typeof stateObj.isVipActive === 'function' && stateObj.isVipActive();

  const cooldownSec = getFaucetCooldownSec();
  const hrs = Math.floor(secondsLeft / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;
  const displayStr = `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  
  const timerText = document.getElementById('faucet-timer-text');
  if (timerText) timerText.innerText = displayStr;
  const statusSub = document.getElementById('faucet-status-subtext');
  if (statusSub) {
    if (isVip) {
      const vipLevel = typeof stateObj.getVipLevel === 'function' ? stateObj.getVipLevel() : (Number(stateObj?.state?.vipLevel) === 1 ? 1 : 2);
      statusSub.innerText = vipLevel >= 2 ? "👑 GOLD 20% Faster" : "🥈 SILVER 10% Faster";
    } else {
      statusSub.innerText = "Cooldown";
    }
  }
  const btnClaim = btnClaimFaucet || document.getElementById('btn-claim-faucet');
  if (btnClaim) {
    btnClaim.disabled = true;
    btnClaim.innerText = `Claim Locked (${displayStr})`;
  }

  const btnReminder = document.getElementById('btn-faucet-reminder');
  if (btnReminder) {
    btnReminder.style.display = 'flex';
    const isAct = typeof localStorage !== 'undefined' && localStorage.getItem('polygame_faucet_reminder_active') === 'true';
    updateReminderButtons(isAct);
  }
  
  const ring = document.getElementById('faucet-progress-ring');
  if (ring) {
    const totalRingLength = 565.48; // 2 * PI * r
    const fractionLeft = secondsLeft / cooldownSec;
    ring.style.strokeDashoffset = totalRingLength - (fractionLeft * totalRingLength);
  }
}

// Tick cooldown timers and weekly payouts every second (paused during active arcade gameplay or hidden tab)
setInterval(() => {
  if (typeof document !== 'undefined' && document.hidden) return;
  if (typeof window !== 'undefined' && typeof window.isAnyArcadeGamePlaying === 'function' && window.isAnyArcadeGamePlaying()) return;
  const stateObj = getFaucetAppState();
  if (!stateObj || !stateObj.state) return;

  const isConnected = typeof stateObj.isPlayerConnected === 'function' && stateObj.isPlayerConnected();

  if (!isConnected) {
    updateFaucetNavBadge(false, false);
    return;
  }

  let pgtReady = false;
  if (stateObj.state.lastClaimTime) {
    const lastClaimMs = typeof stateObj.state.lastClaimTime === 'number'
      ? stateObj.state.lastClaimTime
      : new Date(stateObj.state.lastClaimTime).getTime();

    const now = getSecureNow();
    const diff = Math.floor((now - lastClaimMs) / 1000);
    const cooldownSec = getFaucetCooldownSec();

    if (!isNaN(diff) && diff < cooldownSec) {
      updateFaucetCooldownTimer(cooldownSec - diff);
      pgtReady = false;
    } else {
      pgtReady = true;
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined' && localStorage.getItem('polygame_faucet_reminder_active') === 'true') {
        localStorage.removeItem('polygame_faucet_reminder_active');
        triggerFaucetPushNotification();
      }
      if (btnClaimFaucet && btnClaimFaucet.disabled) {
        setFaucetClaimActive(true);
      }
    }
  } else {
    // User is connected and has never claimed yet
    pgtReady = true;
    if (btnClaimFaucet && btnClaimFaucet.disabled) {
      setFaucetClaimActive(true);
    }
  }

  // Tick VIP POL Faucet Cooldown if VIP
  let vipReady = false;
  if (typeof stateObj.isVipActive === 'function' && stateObj.isVipActive()) {
    if (stateObj.state.lastVipFaucetClaim) {
      const lastVipMs = typeof stateObj.state.lastVipFaucetClaim === 'number'
        ? stateObj.state.lastVipFaucetClaim
        : new Date(stateObj.state.lastVipFaucetClaim).getTime();
      const now = getSecureNow();
      const diffVip = Math.floor((now - lastVipMs) / 1000);
      const vipCooldownSec = getVipFaucetCooldownSec();

      if (!isNaN(diffVip) && diffVip < vipCooldownSec) {
        updateVipFaucetCooldownTimer(vipCooldownSec - diffVip);
        vipReady = false;
      } else {
        vipReady = true;
        const btnVipClaim = document.getElementById('btn-claim-vip-faucet');
        if (btnVipClaim && btnVipClaim.disabled) {
          setVipFaucetClaimActive(true);
        }
      }
    } else {
      vipReady = true;
      const btnVipClaim = document.getElementById('btn-claim-vip-faucet');
      if (btnVipClaim && btnVipClaim.disabled) {
        setVipFaucetClaimActive(true);
      }
    }
  }

  updateFaucetNavBadge(pgtReady, vipReady);
  updateSeasonalCountdown();
}, 1000);

export function updateSeasonalCountdown() {
  const countdownEl = document.getElementById('faucet-seasonal-countdown') || document.getElementById('faucet-halloween-countdown');
  if (!countdownEl) return;
  const stateObj = getFaucetAppState();
  const seasonal = (stateObj && typeof stateObj.getActiveSeasonalEvent === 'function') 
    ? stateObj.getActiveSeasonalEvent() 
    : getActiveSeasonalEvent();
  if (!seasonal) {
    const banner = document.getElementById('faucet-seasonal-banner') || document.getElementById('faucet-halloween-banner');
    if (banner) banner.style.display = 'none';
    return;
  }
  const now = getSecureNow();
  countdownEl.innerText = formatSeasonalCountdown(seasonal.eventEndMs, now);
}
export const updateHalloweenCountdown = updateSeasonalCountdown;

let isClaimInProgress = false;

export function cleanupFaucetTurnstile() {
  isFaucetTurnstileVerifying = false;
  if (turnstileFaucetWidgetId !== null && typeof window.turnstile !== 'undefined') {
    try {
      window.turnstile.remove(turnstileFaucetWidgetId);
    } catch (e) {}
    turnstileFaucetWidgetId = null;
  }
  const container = document.getElementById('turnstile-faucet-widget');
  if (container) container.innerHTML = '';
}
if (typeof window !== 'undefined') window.cleanupFaucetTurnstile = cleanupFaucetTurnstile;

if (btnClaimFaucet) {
  btnClaimFaucet.addEventListener('click', () => {
    const stateObj = getFaucetAppState();
    if (!stateObj || !stateObj.isPlayerConnected || !stateObj.isPlayerConnected()) {
      openModal('wallet');
      return;
    }
    if (stateObj.isVipActive && stateObj.isVipActive()) {
      triggerToast("👑 VIP Perk: Instant Faucet Claim! Turnstile Bypassed.", "success");
      executeFaucetClaim();
    } else {
      openFaucetTurnstileModal();
    }
  });
}

export function openFaucetTurnstileModal() {
  if (isClaimInProgress || isFaucetTurnstileVerifying) return;
  openModal('captcha');

  const statusEl = document.getElementById('turnstile-faucet-status');
  const container = document.getElementById('turnstile-faucet-widget');
  if (statusEl) {
    statusEl.innerText = 'Please complete the security check below to claim.';
    statusEl.style.color = 'var(--text-muted)';
  }

  let sdkAttempts = 0;
  function renderFaucetWidget() {
    const modal = document.getElementById('modal-captcha');
    if (!modal || !modal.classList.contains('active') || !container) return;

    if (typeof window.turnstile !== 'undefined') {
      if (turnstileFaucetWidgetId !== null) {
        try { window.turnstile.remove(turnstileFaucetWidgetId); } catch (e) {}
        turnstileFaucetWidgetId = null;
      }
      container.innerHTML = '';
      try {
        turnstileFaucetWidgetId = window.turnstile.render('#turnstile-faucet-widget', {
          sitekey: TURNSTILE_SITE_KEY,
          theme: 'dark',
          appearance: 'always',
          callback: async function (token) {
            if (isFaucetTurnstileVerifying || isClaimInProgress) return;
            isFaucetTurnstileVerifying = true;
            if (statusEl) {
              statusEl.innerText = '⏳ Verifying security token...';
              statusEl.style.color = 'var(--color-primary)';
            }

            try {
              const stateObj = getFaucetAppState();
              const playerId = (stateObj?.state?.playerId || stateObj?.state?.walletAddress || '').toLowerCase();
              const { data: vData, error: vErr } = await supabase.functions.invoke('verify-turnstile', {
                body: {
                  playerId,
                  turnstileToken: token,
                  gameName: 'faucet'
                }
              });

              if (vErr || !vData || !vData.success) {
                const msg = vData?.error || vErr?.message || 'Human verification failed. Please try again.';
                isFaucetTurnstileVerifying = false;
                if (statusEl) {
                  statusEl.innerText = `❌ ${msg}`;
                  statusEl.style.color = 'var(--color-danger)';
                }
                sfx.playError();
                if (turnstileFaucetWidgetId !== null) {
                  try { window.turnstile.reset(turnstileFaucetWidgetId); } catch (e) {}
                }
                return;
              }

              sfx.playSuccess();
              if (statusEl) {
                statusEl.innerText = '✓ Verification confirmed! Claiming faucet...';
                statusEl.style.color = 'var(--color-success)';
              }
              closeModal('captcha');
              executeFaucetClaim();
            } catch (err) {
              isFaucetTurnstileVerifying = false;
              if (statusEl) {
                statusEl.innerText = '❌ Verification error. Please retry.';
                statusEl.style.color = 'var(--color-danger)';
              }
            }
          },
          'expired-callback': function () {
            isFaucetTurnstileVerifying = false;
            if (statusEl) {
              statusEl.innerText = '⚠️ Verification expired. Please check the box again.';
              statusEl.style.color = 'var(--color-warning)';
            }
          },
          'error-callback': function () {
            isFaucetTurnstileVerifying = false;
            if (statusEl) {
              statusEl.innerText = '❌ Security check failed. Please retry or disable ad-blockers.';
              statusEl.style.color = 'var(--color-danger)';
            }
          }
        });
      } catch (err) {
        console.warn('[FaucetTurnstile] Render error:', err);
      }
    } else {
      sdkAttempts++;
      if (sdkAttempts > 40) {
        if (statusEl) {
          statusEl.innerText = '⚠️ Security check timed out. Check your connection or ad-blocker.';
          statusEl.style.color = 'var(--color-warning)';
        }
        return;
      }
      setTimeout(renderFaucetWidget, 250);
    }
  }

  renderFaucetWidget();
}

export async function executeFaucetClaim() {
  if (isClaimInProgress) return;
  const stateObj = getFaucetAppState();
  if (!stateObj || !stateObj.state) return;

  const multis = typeof stateObj.getMultipliers === 'function' ? stateObj.getMultipliers() : { totalFaucetBoostPercent: 0 };
  
  if (!stateObj.isPlayerConnected()) {
    openModal('wallet');
    setFaucetClaimActive(true);
    return;
  }
  if (!supabase) {
    triggerToast("Database connection unavailable. Please try again in a moment.", "error");
    setFaucetClaimActive(true);
    return;
  }

  if (stateObj.state.isBanned) {
    triggerToast("Security Alert: Account has been permanently suspended.", "error");
    setFaucetClaimActive(false);
    return;
  }
  
  isClaimInProgress = true;
  const playerId = (stateObj.state.playerId || stateObj.state.walletAddress || '').toLowerCase();
  
  try {
    let { data: res, error } = await executeAuthenticatedRpc('claim_faucet', {
      p_player_id: playerId,
      p_nft_boost_percent: multis.totalFaucetBoostPercent || 0,
      p_1flr_balance: 0,
      p_staked_pgt: typeof stateObj.getStakedPgtTotal === 'function' ? stateObj.getStakedPgtTotal() : 0,
      p_onchain_pgt: stateObj.state.onchainBalancePgt || 0,
      p_lp_pgt: stateObj.state.liquidityPgtAmount || 0,
      p_lp_usd: stateObj.state.liquidityUsdAmount || stateObj.state.dexLiquidityUsd || 0
    });


    if (Array.isArray(res)) res = res[0];
    if (error || !res.success) {
      triggerToast(error ? error.message : res.error, "error");
      if (res && res.turnstile_required) {
        setTimeout(() => openFaucetTurnstileModal(), 250);
        return;
      }
      if (res && res.next_claim) {
        const nextClaimMs = new Date(res.next_claim).getTime();
        const cooldownSec = getFaucetCooldownSec();
        const now = getSecureNow();
        const diffSec = Math.floor((nextClaimMs - now) / 1000);
        if (diffSec > 0) {
          stateObj.update({ lastClaimTime: nextClaimMs - (cooldownSec * 1000) });
          updateFaucetCooldownTimer(diffSec);
          return;
        }
      }
      checkFaucetCooldown();
      return;
    }

    const payoutAmount = parseFloat(res.payout_pgt !== undefined ? res.payout_pgt : (res.payout || 0));
    const newWeeklyFaucets = res.weekly_faucet_claims !== undefined ? parseInt(res.weekly_faucet_claims, 10) : (stateObj.state.weeklyFaucetClaims || 0) + 1;
    const newWeeklyTier = res.weekly_active_tier !== undefined ? parseInt(res.weekly_active_tier, 10) : (typeof stateObj.computeWeeklyActiveTier === 'function' ? stateObj.computeWeeklyActiveTier(newWeeklyFaucets, stateObj.state.weeklyGamesPlayed || 0) : 0);

    stateObj.update({
      balancePgt: stateObj.state.balancePgt + payoutAmount,
      totalClaims: stateObj.state.totalClaims + 1,
      weeklyFaucetClaims: newWeeklyFaucets,
      weeklyActiveTier: newWeeklyTier,
      lastClaimTime: new Date(res.claimed_at || res.last_claim || Date.now()).getTime(),
      claimStreak: res.streak
    });

    // Sync referral data view & profile view
    if (typeof window.syncReferralData === 'function') {
      window.syncReferralData();
    }
    if (typeof window.syncProfileView === 'function') {
      window.syncProfileView();
    }

    sfx.playSuccess();
    const seasonal = (stateObj && typeof stateObj.getActiveSeasonalEvent === 'function') 
      ? stateObj.getActiveSeasonalEvent() 
      : getActiveSeasonalEvent();
    if (seasonal && typeof seasonal.claimToastPgt === 'function') {
      triggerToast(seasonal.claimToastPgt(payoutAmount), 'success');
    } else {
      triggerToast(`Claimed +${payoutAmount.toFixed(2)} PGT Faucet reward!`, 'success');
    }
    if (typeof stateObj.addActivity === 'function') {
      stateObj.addActivity('You', 'claimed faucet', `+${payoutAmount.toFixed(2)} PGT`);
    }
    if (typeof window.recordGameMetrics === 'function') {
      window.recordGameMetrics('Faucet', 1, payoutAmount, 0);
    }
    
    setFaucetClaimActive(false);
    setTimeout(() => {
      showFaucetSuccessModal(payoutAmount);
    }, 350);
  } catch (err) {
    console.error("Faucet claim failed:", err);
    triggerToast("Claim failed. Please try again.", "error");
    setFaucetClaimActive(true);
  } finally {
    isClaimInProgress = false;
    isFaucetTurnstileVerifying = false;
  }
}

// ==============================================================================
// VIP-EXCLUSIVE POL FAUCET SYSTEM
// Base: 0.01 POL (in global_settings), same multipliers as PGT, on-site accumulation
// ==============================================================================

let isVipClaimInProgress = false;
let isVipPayoutInProgress = false;

export function switchFaucetViewTab(tab) {
  // Merged unified 2-column view: faucets are displayed side-by-side / stacked
  checkFaucetCooldown();
  checkVipFaucetCooldown();
  renderVipFaucetUI();
}

export function getVipFaucetCooldownSec() {
  const stateObj = getFaucetAppState();
  const vipLevel = (stateObj && typeof stateObj.getVipLevel === 'function')
    ? stateObj.getVipLevel()
    : (Number(stateObj?.state?.vipLevel) === 1 ? 1 : 2);
  if (vipLevel >= 2) {
    return Math.floor(86400 * 0.80); // 19.2 hours (Tier 2 Gold VIP 20% faster cooldown / 69,120s)
  }
  return Math.floor(86400 * 0.90); // 21.6 hours (Tier 1 Silver VIP 10% faster cooldown / 77,760s)
}

export function getVipEstimatedClaimPol() {
  const stateObj = getFaucetAppState();
  if (!stateObj || !stateObj.state) return 0.0100;
  const basePol = (typeof stateObj.state.vipFaucetBasePol === 'number' && stateObj.state.vipFaucetBasePol > 0)
    ? stateObj.state.vipFaucetBasePol
    : 0.01;
  const multis = typeof stateObj.getMultipliers === 'function' ? stateObj.getMultipliers() : { totalFaucetBoostPercent: 0 };

  // Shared consecutive day streak from PGT or VIP POL
  const streak = Math.max(parseInt(stateObj.state.vipFaucetStreak || 0, 10), parseInt(stateObj.state.claimStreak || 0, 10));
  const streakBoost = Math.min(streak * 2, 10);
  const combinedBoostPercent = Math.min((multis.nftFaucetBoost || 0) + (multis.referralBoost || 0) + streakBoost, 125);

  let totalEst = basePol * (1 + combinedBoostPercent / 100);

  const lpUsd = Math.max(parseFloat(stateObj.state.dexLiquidityUsd || 0), parseFloat(stateObj.state.liquidityUsdAmount || 0));
  let lpMult = 1.0;
  if (lpUsd >= 150) {
    lpMult = 1.30;
  } else if (lpUsd >= 100) {
    lpMult = 1.20;
  } else if (lpUsd >= 50) {
    lpMult = 1.10;
  }

  const pgtStakerMult = typeof stateObj.getStakedPgtMultiplier === 'function' ? stateObj.getStakedPgtMultiplier() : 1.0;
  const isPgtBalWhale = typeof stateObj.isPgtWhale === 'function'
    ? stateObj.isPgtWhale()
    : ((stateObj.state.balancePgt || 0) + (typeof stateObj.getStakedPgtTotal === 'function' ? stateObj.getStakedPgtTotal() : 0)) >= 1000000 || (stateObj.state.onchainBalancePgt || 0) >= 1000000;

  if (lpMult > 1.0) totalEst *= lpMult;
  if (pgtStakerMult > 1.0) totalEst *= pgtStakerMult;
  if (isPgtBalWhale) totalEst *= 1.10;
  if ((multis.faucetRelicMultiplier || 1.0) > 1.0) totalEst *= multis.faucetRelicMultiplier;

  // Dynamic Seasonal Event Bonus (Halloween, Christmas, Easter, etc.)
  const seasonal = (stateObj && typeof stateObj.getActiveSeasonalEvent === 'function')
    ? stateObj.getActiveSeasonalEvent()
    : getActiveSeasonalEvent();
  if (seasonal && seasonal.bonusPercent > 0) {
    totalEst *= (1.0 + seasonal.bonusPercent / 100);
  }

  // VIP Tier Multiplier: Tier 1 Silver is 1.0x base, Tier 2 Gold is 2.5x base (matching 2.5x PGT faucet)
  const vipLevel = typeof stateObj.getVipLevel === 'function' ? stateObj.getVipLevel() : (Number(stateObj?.state?.vipLevel) === 1 ? 1 : 2);
  const vipPolMult = vipLevel >= 2 ? 2.5 : 1.0;
  totalEst *= vipPolMult;

  if (!!stateObj.state.isAmbassador) totalEst *= 2.0;

  totalEst = Math.min(totalEst, 0.500000);
  return Math.round(totalEst * 1000000) / 1000000;
}

export function checkVipFaucetCooldown() {
  const stateObj = getFaucetAppState();
  if (!stateObj || !stateObj.state) return;
  if (typeof stateObj.isVipActive === 'function' && !stateObj.isVipActive()) {
    updateFaucetNavBadge();
    return;
  }

  if (!stateObj.state.lastVipFaucetClaim) {
    setVipFaucetClaimActive(true);
    updateFaucetNavBadge();
    return;
  }

  const lastClaimMs = typeof stateObj.state.lastVipFaucetClaim === 'number'
    ? stateObj.state.lastVipFaucetClaim
    : new Date(stateObj.state.lastVipFaucetClaim).getTime();

  const now = getSecureNow();
  const diffSec = Math.floor((now - lastClaimMs) / 1000);
  const cooldownSec = getVipFaucetCooldownSec();

  if (isNaN(diffSec) || diffSec >= cooldownSec) {
    setVipFaucetClaimActive(true);
  } else {
    setVipFaucetClaimActive(false);
    updateVipFaucetCooldownTimer(cooldownSec - diffSec);
  }
  updateFaucetNavBadge();
}

export function setVipFaucetClaimActive(active) {
  const btnClaim = document.getElementById('btn-claim-vip-faucet');
  const timerText = document.getElementById('vip-faucet-timer-text');
  const statusSub = document.getElementById('vip-faucet-status-subtext');
  const ring = document.getElementById('vip-faucet-progress-ring');

  if (active) {
    if (btnClaim) {
      btnClaim.disabled = false;
      const estPol = getVipEstimatedClaimPol();
      btnClaim.innerText = `👑 Claim ${estPol.toFixed(4)} POL`;
      btnClaim.style.opacity = '1';
      btnClaim.style.cursor = 'pointer';
    }
    if (timerText) timerText.innerText = "READY";
    if (statusSub) statusSub.innerText = "👑 VIP Ready";
    if (ring) ring.style.strokeDashoffset = 0;
  } else {
    if (btnClaim) {
      btnClaim.disabled = true;
      btnClaim.style.opacity = '0.6';
      btnClaim.style.cursor = 'not-allowed';
    }
  }
  updateFaucetNavBadge(null, active);
}

export function updateVipFaucetCooldownTimer(secondsLeft) {
  const faucetView = document.getElementById('view-faucet');
  if (!faucetView || !faucetView.classList.contains('active')) return;

  const cooldownSec = getVipFaucetCooldownSec();
  const hrs = Math.floor(secondsLeft / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;
  const displayStr = `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

  const timerText = document.getElementById('vip-faucet-timer-text');
  if (timerText) timerText.innerText = displayStr;
  const statusSub = document.getElementById('vip-faucet-status-subtext');
  if (statusSub) {
    const stateObj = getFaucetAppState();
    const vipLevel = (stateObj && typeof stateObj.getVipLevel === 'function')
      ? stateObj.getVipLevel()
      : (Number(stateObj?.state?.vipLevel) === 1 ? 1 : 2);
    statusSub.innerText = vipLevel >= 2 ? "👑 GOLD Cooldown (19.2h)" : "🥈 SILVER Cooldown (21.6h)";
  }

  const btnClaim = document.getElementById('btn-claim-vip-faucet');
  if (btnClaim) btnClaim.innerText = `Claim Locked (${displayStr})`;

  const ring = document.getElementById('vip-faucet-progress-ring');
  if (ring) {
    const totalRingLength = 565.48; // 2 * PI * 90
    const fractionLeft = secondsLeft / cooldownSec;
    ring.style.strokeDashoffset = totalRingLength - (fractionLeft * totalRingLength);
  }
}

export function renderVipFaucetUI() {
  const stateObj = getFaucetAppState();
  if (!stateObj || !stateObj.state) return;

  const isVip = typeof stateObj.isVipActive === 'function' && stateObj.isVipActive();
  const lockedStation = document.getElementById('vip-faucet-locked-station') || document.getElementById('vip-faucet-locked-view');
  const activeStation = document.getElementById('vip-faucet-active-station') || document.getElementById('vip-faucet-active-view');

  const payoutSection = document.getElementById('vip-faucet-payout-section');
  const statusBadge = document.getElementById('vip-faucet-payout-status-badge');

  if (!isVip) {
    if (lockedStation) lockedStation.style.display = 'block';
    if (activeStation) activeStation.style.display = 'none';
  } else {
    if (lockedStation) lockedStation.style.display = 'none';
    if (activeStation) activeStation.style.display = 'block';
  }

  const basePol = (typeof stateObj.state.vipFaucetBasePol === 'number' && stateObj.state.vipFaucetBasePol > 0)
    ? stateObj.state.vipFaucetBasePol
    : 0.01;
  const minPayout = (typeof stateObj.state.vipFaucetMinPayoutPol === 'number' && stateObj.state.vipFaucetMinPayoutPol > 0)
    ? stateObj.state.vipFaucetMinPayoutPol
    : 5.0;
  const unclaimedPol = parseFloat(stateObj.state.unclaimedVipFaucetPol || 0);
  const totalPol = parseFloat(stateObj.state.totalVipFaucetPol || 0);
  const streak = Math.max(parseInt(stateObj.state.vipFaucetStreak || 0, 10), parseInt(stateObj.state.claimStreak || 0, 10));
  const streakBoost = Math.min(streak * 2, 10);

  // Show payout section if active VIP, or user has unclaimed POL, or prior VIP faucet history
  const isConnected = typeof stateObj.isPlayerConnected === 'function' ? stateObj.isPlayerConnected() : !!stateObj.state.playerId;
  const shouldShowPayoutSection = isVip || unclaimedPol > 0 || (isConnected && totalPol > 0);
  if (payoutSection) {
    payoutSection.style.display = shouldShowPayoutSection ? 'block' : 'none';
  }
  if (statusBadge) {
    if (!isVip && unclaimedPol > 0) {
      statusBadge.style.display = 'inline-block';
      statusBadge.innerText = 'VIP Expired (Withdrawals Allowed)';
    } else {
      statusBadge.style.display = 'none';
    }
  }

  // Update VIP Tier Multiplier & Cooldown Badge
  const vipTierBadge = document.getElementById('vip-faucet-tier-badge');
  if (vipTierBadge) {
    const vipLevel = typeof stateObj.getVipLevel === 'function' ? stateObj.getVipLevel() : (Number(stateObj?.state?.vipLevel) === 1 ? 1 : 2);
    if (vipLevel >= 2) {
      vipTierBadge.innerHTML = '👑 Gold VIP 2.5x Multiplier Active &amp; 20% Faster Cooldown';
    } else {
      vipTierBadge.innerHTML = '🥈 Silver VIP 1.0x Multiplier Active &amp; 10% Faster Cooldown';
    }
  }

  // Update base payout label
  const baseEl = document.getElementById('vip-faucet-base-payout-display');
  if (baseEl) baseEl.innerText = `${basePol.toFixed(4)} POL`;

  // Update multipliers breakdown
  const multis = typeof stateObj.getMultipliers === 'function' ? stateObj.getMultipliers() : { totalFaucetBoostPercent: 0 };
  const nftBoostEl = document.getElementById('vip-faucet-multiplier-nft');
  if (nftBoostEl) nftBoostEl.innerText = `+${multis.nftFaucetBoost}%`;

  const refBoostEl = document.getElementById('vip-faucet-multiplier-referral');
  if (refBoostEl) refBoostEl.innerText = `+${multis.referralBoost}%`;

  const streakBoostEl = document.getElementById('vip-faucet-multiplier-streak');
  if (streakBoostEl) streakBoostEl.innerText = `+${streakBoost}% (Day ${streak})`;

  const relicsEl = document.getElementById('vip-faucet-multiplier-relics');
  if (relicsEl) {
    const fRelicMult = multis.faucetRelicMultiplier || 1.0;
    const fCompletedSets = multis.completedRelicSets || 0;
    if (fRelicMult > 1.0) {
      const pct = Math.round((fRelicMult - 1) * 100);
      relicsEl.innerText = `x${fRelicMult} (+${pct}%) (${fCompletedSets}/2 Sets)`;
      relicsEl.style.color = fCompletedSets >= 2 ? '#00ff88' : '#ffd700';
    } else {
      relicsEl.innerText = '+0% (0/2 Sets)';
      relicsEl.style.color = 'var(--text-muted)';
    }
  }

  const isVipUser = typeof stateObj.isVipActive === 'function' && stateObj.isVipActive();
  const vipValEl = document.getElementById('faucet-multiplier-vip');
  if (vipValEl) {
    if (isVipUser) {
      const vLvl = typeof stateObj.getVipLevel === 'function' ? stateObj.getVipLevel() : (Number(stateObj?.state?.vipLevel) === 1 ? 1 : 2);
      if (vLvl >= 2) {
        vipValEl.innerHTML = `<span style="color: #ffd700; font-weight: 800;">👑 x2.5 (+150%)</span>`;
      } else {
        vipValEl.innerHTML = `<span style="color: #c0c0c0; font-weight: 800;">🥈 x1.5 (+50%)</span>`;
      }
    } else {
      vipValEl.innerHTML = `<span style="color: var(--text-muted); font-weight: 600;">+0% <span style="font-size: 0.8em; opacity: 0.75;">(x1.5 / x2.5 VIP)</span></span>`;
    }
  }

  const isAmbUser = !!stateObj.state.isAmbassador;
  const ambValEl = document.getElementById('faucet-multiplier-ambassador');
  if (ambValEl) {
    if (isAmbUser) {
      ambValEl.innerHTML = `<span style="color: var(--color-warning); font-weight: 800;">x2 (+100%)</span>`;
    } else {
      ambValEl.innerHTML = `<span style="color: var(--text-muted); font-weight: 600;">+0% <span style="font-size: 0.8em; opacity: 0.75;">(x2 possible)</span></span>`;
    }
  }

  const lpUsd = Math.max(parseFloat(stateObj.state.dexLiquidityUsd || 0), parseFloat(stateObj.state.liquidityUsdAmount || 0));
  let lpMult = 1.0;
  if (lpUsd >= 150) {
    lpMult = 1.30;
  } else if (lpUsd >= 100) {
    lpMult = 1.20;
  } else if (lpUsd >= 50) {
    lpMult = 1.10;
  }

  const pgtStakerMult = typeof stateObj.getStakedPgtMultiplier === 'function' ? stateObj.getStakedPgtMultiplier() : 1.0;
  const isPgtBalWhale = typeof stateObj.isPgtWhale === 'function'
    ? stateObj.isPgtWhale()
    : ((stateObj.state.balancePgt || 0) + (typeof stateObj.getStakedPgtTotal === 'function' ? stateObj.getStakedPgtTotal() : 0)) >= 1000000 || (stateObj.state.onchainBalancePgt || 0) >= 1000000;

  const elLp = document.getElementById('vip-faucet-multiplier-lp') || document.getElementById('faucet-multiplier-lp');
  if (elLp) {
    if (lpMult > 1.0) {
      elLp.innerText = `+${Math.round((lpMult - 1.0) * 100)}% (${lpMult.toFixed(1)}x)`;
      elLp.style.color = (lpMult >= 1.3) ? '#ffd700' : (lpMult >= 1.2 ? '#38bdf8' : 'var(--color-primary)');
    } else {
      elLp.innerText = '+0% (1.1x–1.3x)';
      elLp.style.color = 'var(--text-muted)';
    }
  }
  const elPgt = document.getElementById('vip-faucet-multiplier-pgt');
  if (elPgt) {
    if (pgtStakerMult > 1.0) {
      const pctBoost = Math.round((pgtStakerMult - 1.0) * 100);
      elPgt.innerText = `+${pctBoost}% (${Number(pgtStakerMult.toFixed(2))}x)`;
      elPgt.style.color = (pgtStakerMult >= 1.30) ? '#ffd700' : (pgtStakerMult >= 1.20 ? '#38bdf8' : 'var(--color-success)');
    } else {
      elPgt.innerText = '+0% (1.1x–1.3x)';
      elPgt.style.color = 'var(--text-muted)';
    }
  }
  const elPgtOnchain = document.getElementById('vip-faucet-multiplier-pgt-onchain') || document.getElementById('faucet-multiplier-pgt-onchain');
  if (elPgtOnchain) {
    elPgtOnchain.innerText = isPgtBalWhale ? '+10%' : '+0%';
    elPgtOnchain.style.color = isPgtBalWhale ? 'var(--color-success)' : 'var(--text-muted)';
  }

  // Estimated next claim
  const estPol = getVipEstimatedClaimPol();
  const estClaimEl = document.getElementById('vip-faucet-estimated-claim');
  if (estClaimEl) estClaimEl.innerText = `${estPol.toFixed(4)} POL`;

  const estPolSharedEl = document.getElementById('faucet-estimated-claim-pol');
  if (estPolSharedEl) estPolSharedEl.innerText = `👑 ${estPol.toFixed(4)} POL`;

  const btnClaim = document.getElementById('btn-claim-vip-faucet');
  if (btnClaim && !btnClaim.disabled) {
    btnClaim.innerText = `👑 Claim ${estPol.toFixed(4)} POL`;
  }

  // Accumulated balance & payout box (Executed for active VIPs and expired VIP members)
  const accumBalEl = document.getElementById('vip-faucet-accumulated-balance');
  if (accumBalEl) accumBalEl.innerText = `${unclaimedPol.toFixed(4)} POL`;

  const minPayoutDisplayEl = document.getElementById('vip-faucet-min-payout-display');
  if (minPayoutDisplayEl) minPayoutDisplayEl.innerText = `${minPayout.toFixed(2)} POL`;

  const pct = Math.min(100, Math.max(0, (unclaimedPol / minPayout) * 100));
  const progFill = document.getElementById('vip-faucet-payout-progress-fill');
  if (progFill) progFill.style.width = `${pct}%`;

  const progLabel = document.getElementById('vip-faucet-payout-progress-label');
  if (progLabel) progLabel.innerText = `${unclaimedPol.toFixed(4)} / ${minPayout.toFixed(4)} POL (${pct.toFixed(1)}%)`;

  // Destination wallet label
  const destWallet = (stateObj.state.linkedWalletAddress || stateObj.state.walletAddress || '').toLowerCase();
  const destWalletEl = document.getElementById('vip-faucet-payout-destination');
  const isValidEvm = destWallet && !destWallet.startsWith('0xpgt') && !destWallet.startsWith('0xguest') && destWallet.length >= 42;
  if (destWalletEl) {
    if (isValidEvm) {
      destWalletEl.innerHTML = `Destination Wallet: <span style="color:var(--color-primary); font-family:monospace; font-weight:700;">${destWallet.substring(0, 8)}...${destWallet.substring(destWallet.length - 6)}</span> <span style="color:var(--color-success);">✔</span>`;
    } else {
      destWalletEl.innerHTML = `<span style="color:var(--color-warning);">⚠️ No Web3 EVM wallet linked. Payouts require a linked wallet in Profile.</span>`;
    }
  }

  // Payout amount selector & button state
  const amountContainer = document.getElementById('vip-faucet-amount-container');
  const amountInput = document.getElementById('vip-faucet-payout-amount-input');
  const btnPayout = document.getElementById('btn-request-vip-payout');

  if (unclaimedPol >= minPayout && isValidEvm) {
    if (amountContainer) amountContainer.style.display = 'block';
    if (amountInput) {
      if (document.activeElement !== amountInput) {
        const curVal = parseFloat(amountInput.value);
        if (isNaN(curVal) || curVal <= 0 || curVal > unclaimedPol || curVal < minPayout) {
          amountInput.value = unclaimedPol.toFixed(4);
        }
      }
      amountInput.max = unclaimedPol.toFixed(4);
      amountInput.min = minPayout.toFixed(4);
    }
    updateVipPayoutButtonState(unclaimedPol, minPayout, isValidEvm);
  } else {
    if (amountContainer) amountContainer.style.display = 'none';
    if (btnPayout) {
      btnPayout.disabled = true;
      btnPayout.innerText = `Request Payout (Need ${minPayout.toFixed(2)} POL)`;
      btnPayout.style.background = 'rgba(255, 255, 255, 0.08)';
      btnPayout.style.color = 'var(--text-muted)';
      btnPayout.style.boxShadow = 'none';
      btnPayout.style.cursor = 'not-allowed';
    }
  }

  // Check cooldown status for claim button
  if (isVip) {
    checkVipFaucetCooldown();
  }
}

export async function executeVipFaucetClaim() {
  if (isVipClaimInProgress) return;
  const stateObj = getFaucetAppState();
  if (!stateObj || !stateObj.state) return;

  if (!stateObj.isPlayerConnected()) {
    openModal('wallet');
    return;
  }
  if (!supabase) {
    triggerToast("Database connection unavailable. Please try again in a moment.", "error");
    return;
  }

  if (typeof stateObj.isVipActive === 'function' && !stateObj.isVipActive()) {
    triggerToast("👑 VIP Membership required to claim the VIP POL Faucet.", "error");
    return;
  }

  isVipClaimInProgress = true;
  if (stateObj.state.isBanned) {
    triggerToast("Security Alert: Account has been permanently suspended.", "error");
    if (btn) {
      btn.disabled = true;
      btn.innerText = "🚫 Suspended";
    }
    return;
  }

  const multis = typeof stateObj.getMultipliers === 'function' ? stateObj.getMultipliers() : { totalFaucetBoostPercent: 0 };
  const streak = Math.max(parseInt(stateObj.state.vipFaucetStreak || 0, 10), parseInt(stateObj.state.claimStreak || 0, 10));
  const streakBoost = Math.min(streak * 2, 10);
  const combinedBoostPercent = (multis.nftFaucetBoost || 0) + (multis.referralBoost || 0) + streakBoost;
  const playerId = (stateObj.state.playerId || stateObj.state.walletAddress || '').toLowerCase();

  try {
    let { data: res, error } = await executeAuthenticatedRpc('claim_vip_faucet', {
      p_player_id: playerId,
      p_nft_boost_percent: combinedBoostPercent,
      p_1flr_balance: 0,
      p_staked_pgt: typeof stateObj.getStakedPgtTotal === 'function' ? stateObj.getStakedPgtTotal() : 0,
      p_onchain_pgt: stateObj.state.onchainBalancePgt || 0,
      p_lp_pgt: stateObj.state.liquidityPgtAmount || 0,
      p_lp_usd: stateObj.state.liquidityUsdAmount || stateObj.state.dexLiquidityUsd || 0
    });


    if (Array.isArray(res)) res = res[0];
    if (error || !res.success) {
      triggerToast(error ? error.message : res.error, "error");
      if (res && res.turnstile_required) {
        setTimeout(() => openFaucetTurnstileModal(), 250);
        return;
      }
      if (res && res.next_claim) {
        const nextClaimMs = new Date(res.next_claim).getTime();
        const cooldownSec = getVipFaucetCooldownSec();
        const now = getSecureNow();
        const diffSec = Math.floor((nextClaimMs - now) / 1000);
        if (diffSec > 0) {
          stateObj.update({ lastVipFaucetClaim: nextClaimMs - (cooldownSec * 1000) });
          updateVipFaucetCooldownTimer(diffSec);
          return;
        }
      }
      checkVipFaucetCooldown();
      return;
    }

    const payoutPol = parseFloat(res.payout_pol !== undefined ? res.payout_pol : (res.payout || 0));
    const newUnclaimed = parseFloat(
      res.unclaimed_vip_pol !== undefined 
        ? res.unclaimed_vip_pol 
        : (res.unclaimed_vip_faucet_pol !== undefined 
            ? res.unclaimed_vip_faucet_pol 
            : (parseFloat(stateObj.state.unclaimedVipFaucetPol || 0) + payoutPol))
    );
    const newTotal = parseFloat(
      res.total_vip_pol !== undefined 
        ? res.total_vip_pol 
        : (res.total_vip_faucet_pol !== undefined 
            ? res.total_vip_faucet_pol 
            : (parseFloat(stateObj.state.totalVipFaucetPol || 0) + payoutPol))
    );
    const claimDate = res.claimed_at || res.last_vip_faucet_claim || res.last_claim || Date.now();

    stateObj.update({
      unclaimedVipFaucetPol: newUnclaimed,
      totalVipFaucetPol: newTotal,
      lastVipFaucetClaim: new Date(claimDate).getTime(),
      vipFaucetStreak: res.streak !== undefined ? res.streak : (streak + 1)
    });

    sfx.playSuccess();
    const seasonal = (stateObj && typeof stateObj.getActiveSeasonalEvent === 'function') 
      ? stateObj.getActiveSeasonalEvent() 
      : getActiveSeasonalEvent();
    if (seasonal && typeof seasonal.claimToastPol === 'function') {
      triggerToast(seasonal.claimToastPol(payoutPol) + ` Accumulated: ${newUnclaimed.toFixed(4)} POL`, "success");
    } else {
      triggerToast(`🎉 Claimed +${payoutPol.toFixed(4)} POL! Accumulated: ${newUnclaimed.toFixed(4)} POL`, "success");
    }

    if (typeof stateObj.addActivity === 'function') {
      stateObj.addActivity('You', 'claimed VIP POL faucet', `+${payoutPol.toFixed(4)} POL`);
    }

    renderVipFaucetUI();
    setVipFaucetClaimActive(false);
  } catch (err) {
    console.error("VIP Faucet claim error:", err);
    triggerToast("VIP Claim failed. Please try again.", "error");
    setVipFaucetClaimActive(true);
  } finally {
    isVipClaimInProgress = false;
  }
}

export function getSelectedVipPayoutAmount(unclaimedPol, minPayout) {
  const amountInput = document.getElementById('vip-faucet-payout-amount-input');
  if (amountInput && amountInput.value) {
    const val = parseFloat(amountInput.value);
    if (!isNaN(val) && val > 0) return val;
  }
  return unclaimedPol >= minPayout ? unclaimedPol : minPayout;
}

export function updateVipPayoutButtonState(unclaimedPol, minPayout, isValidEvm) {
  const btnPayout = document.getElementById('btn-request-vip-payout');
  if (!btnPayout) return;

  if (!isValidEvm) {
    btnPayout.disabled = true;
    btnPayout.innerText = "Link Web3 EVM Wallet in Profile to Request Payout";
    btnPayout.style.background = 'rgba(255, 255, 255, 0.08)';
    btnPayout.style.color = 'var(--text-muted)';
    btnPayout.style.boxShadow = 'none';
    btnPayout.style.cursor = 'not-allowed';
    return;
  }

  const requestedAmount = getSelectedVipPayoutAmount(unclaimedPol, minPayout);
  if (requestedAmount < minPayout) {
    btnPayout.disabled = true;
    btnPayout.innerText = `Min Payout is ${minPayout.toFixed(2)} POL`;
    btnPayout.style.background = 'rgba(255, 255, 255, 0.08)';
    btnPayout.style.color = 'var(--text-muted)';
    btnPayout.style.boxShadow = 'none';
    btnPayout.style.cursor = 'not-allowed';
  } else if (requestedAmount > unclaimedPol + 0.00001) {
    btnPayout.disabled = true;
    btnPayout.innerText = `Exceeds Balance (${unclaimedPol.toFixed(4)} POL)`;
    btnPayout.style.background = 'rgba(255, 255, 255, 0.08)';
    btnPayout.style.color = 'var(--text-muted)';
    btnPayout.style.boxShadow = 'none';
    btnPayout.style.cursor = 'not-allowed';
  } else {
    btnPayout.disabled = false;
    btnPayout.innerText = `💎 Request ${requestedAmount.toFixed(4)} POL Payout`;
    btnPayout.style.background = 'linear-gradient(135deg, #ffd700, #ff8800)';
    btnPayout.style.color = '#000';
    btnPayout.style.boxShadow = '0 0 15px rgba(255, 215, 0, 0.4)';
    btnPayout.style.cursor = 'pointer';
  }
}

export async function requestVipFaucetPayout() {
  if (isVipPayoutInProgress) return;
  const stateObj = getFaucetAppState();
  if (!stateObj || !stateObj.state) return;

  const minPayout = (typeof stateObj.state.vipFaucetMinPayoutPol === 'number' && stateObj.state.vipFaucetMinPayoutPol > 0)
    ? stateObj.state.vipFaucetMinPayoutPol
    : 5.0;
  const unclaimed = parseFloat(stateObj.state.unclaimedVipFaucetPol || 0);

  if (unclaimed < minPayout) {
    triggerToast(`Minimum accumulated balance for payout is ${minPayout.toFixed(2)} POL. You have ${unclaimed.toFixed(4)} POL.`, "warning");
    return;
  }

  const destWallet = (stateObj.state.linkedWalletAddress || stateObj.state.walletAddress || '').toLowerCase();
  const isValidEvm = destWallet && !destWallet.startsWith('0xpgt') && !destWallet.startsWith('0xguest') && destWallet.length >= 42;
  if (!isValidEvm) {
    triggerToast("No valid Web3 EVM wallet linked to your account! Please link a wallet in Profile.", "error");
    return;
  }

  const requestedAmount = getSelectedVipPayoutAmount(unclaimed, minPayout);
  if (requestedAmount < minPayout) {
    triggerToast(`Minimum payout request is ${minPayout.toFixed(2)} POL.`, "warning");
    return;
  }
  if (requestedAmount > unclaimed + 0.00001) {
    triggerToast(`Amount exceeds your accumulated balance of ${unclaimed.toFixed(4)} POL.`, "warning");
    return;
  }

  const confirmed = await confirmDialog({
    title: '💎 Request POL On-Chain Payout',
    message: 'Master Admin will review and execute this transfer directly to your linked Polygon wallet.',
    details: [
      { label: 'Amount', value: `${requestedAmount.toFixed(4)} POL` },
      { label: 'Recipient Wallet', value: `${destWallet.slice(0, 8)}...${destWallet.slice(-6)}` },
      { label: 'Gas Fee', value: 'Covered by Admin' }
    ],
    confirmText: 'Request Payout',
    cancelText: 'Cancel',
    tone: 'warning'
  });
  if (!confirmed) return;

  isVipPayoutInProgress = true;
  const btn = document.getElementById('btn-request-vip-payout');
  if (btn) {
    btn.disabled = true;
    btn.innerText = "⏳ Submitting Payout Request...";
  }

  const playerId = (stateObj.state.playerId || stateObj.state.walletAddress || '').toLowerCase();

  try {
    let { data: res, error } = await executeAuthenticatedRpc('request_vip_faucet_pol_payout', {
      p_player_id: playerId,
      p_amount: requestedAmount
    });

    if (Array.isArray(res)) res = res[0];
    if (error || !res.success) {
      triggerToast(error ? error.message : res.error, "error");
      return;
    }

    const newUnclaimed = parseFloat(res.new_unclaimed_balance || 0);
    stateObj.update({
      unclaimedVipFaucetPol: newUnclaimed
    });

    sfx.playSuccess();
    triggerToast(`✅ Payout request for ${requestedAmount.toFixed(4)} POL submitted! Master Admin will process on Polygon.`, "success");

    if (typeof stateObj.addActivity === 'function') {
      stateObj.addActivity('You', 'requested VIP POL payout', `${requestedAmount.toFixed(4)} POL`);
    }

    // Dispatch urgent alert to Master Admin private Discord channel
    import('../utils/discord.js').then(({ sendAdminAlert }) => {
      const isVipNow = typeof stateObj.isVipActive === 'function' && stateObj.isVipActive();
      sendAdminAlert({
        title: "New VIP Faucet POL Payout Request",
        description: `${isVipNow ? '👑 VIP Member' : 'Player (VIP Expired)'} **${stateObj.state.username || playerId.substring(0, 8)}** requested a VIP Faucet payout of **${requestedAmount.toFixed(4)} POL**!`,
        category: "PAYOUT",
        color: 0xFFD700,
        fields: [
          { name: "Player Account", value: playerId, inline: true },
          { name: "Amount", value: `${requestedAmount.toFixed(4)} POL`, inline: true }
        ]
      }).catch(() => {});
    }).catch(() => {});

    renderVipFaucetUI();
  } catch (err) {
    console.error("VIP Faucet payout request failed:", err);
    triggerToast("Failed to submit payout request: " + (err.message || err), "error");
  } finally {
    isVipPayoutInProgress = false;
    renderVipFaucetUI();
  }
}

// Attach event listeners
const btnClaimVip = document.getElementById('btn-claim-vip-faucet');
if (btnClaimVip) {
  btnClaimVip.addEventListener('click', () => {
    executeVipFaucetClaim();
  });
}

const btnPayoutVip = document.getElementById('btn-request-vip-payout');
if (btnPayoutVip) {
  btnPayoutVip.addEventListener('click', () => {
    requestVipFaucetPayout();
  });
}

const inputPayoutVip = document.getElementById('vip-faucet-payout-amount-input');
if (inputPayoutVip) {
  inputPayoutVip.addEventListener('input', () => {
    const stateObj = getFaucetAppState();
    const unclaimed = parseFloat(stateObj?.state?.unclaimedVipFaucetPol || 0);
    const minPayout = (typeof stateObj?.state?.vipFaucetMinPayoutPol === 'number' && stateObj.state.vipFaucetMinPayoutPol > 0)
      ? stateObj.state.vipFaucetMinPayoutPol
      : 5.0;
    const destWallet = (stateObj?.state?.linkedWalletAddress || stateObj?.state?.walletAddress || '').toLowerCase();
    const isValidEvm = destWallet && !destWallet.startsWith('0xpgt') && !destWallet.startsWith('0xguest') && destWallet.length >= 42;
    updateVipPayoutButtonState(unclaimed, minPayout, isValidEvm);
  });
}

const btnVipMin = document.getElementById('btn-vip-payout-min');
if (btnVipMin) {
  btnVipMin.addEventListener('click', () => {
    const input = document.getElementById('vip-faucet-payout-amount-input');
    if (input) {
      input.value = (5.0).toFixed(4);
      input.dispatchEvent(new Event('input'));
    }
  });
}

const btnVipMax = document.getElementById('btn-vip-payout-max');
if (btnVipMax) {
  btnVipMax.addEventListener('click', () => {
    const stateObj = getFaucetAppState();
    const unclaimed = parseFloat(stateObj?.state?.unclaimedVipFaucetPol || 0);
    const input = document.getElementById('vip-faucet-payout-amount-input');
    if (input) {
      input.value = unclaimed.toFixed(4);
      input.dispatchEvent(new Event('input'));
    }
  });
}

export function unlockVipPass() {
  if (typeof window.unlockVipPass === 'function' && window.unlockVipPass !== unlockVipPass) {
    window.unlockVipPass();
    return;
  }
  if (typeof window.closeModal === 'function') {
    window.closeModal('vip-lock');
  }
  if (typeof window.switchTab === 'function') {
    window.switchTab('nft');
    if (typeof window.switchNftView === 'function') {
      window.switchNftView('market');
    }
    setTimeout(() => {
      const target = document.getElementById('nft-group-special') || document.getElementById('nft-market-grid');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        target.style.transition = 'box-shadow 0.4s ease';
        target.style.boxShadow = '0 0 25px rgba(255, 215, 0, 0.4)';
        setTimeout(() => {
          if (target) target.style.boxShadow = 'none';
        }, 1500);
      }
    }, 150);
  }
}

const btnUnlockVipFaucet = document.getElementById('btn-unlock-vip-faucet');
if (btnUnlockVipFaucet) {
  btnUnlockVipFaucet.addEventListener('click', () => {
    unlockVipPass();
  });
}

// ==============================================================================
// POST-CLAIM GAME ROUTING & FAUCET REMINDER SYSTEM
// ==============================================================================

export function showFaucetSuccessModal(payoutAmount) {
  const amtEl = document.getElementById('faucet-success-amount-text');
  if (amtEl) {
    amtEl.innerText = `+${Number(payoutAmount || 50).toFixed(2)} PGT`;
  }
  const isAct = typeof localStorage !== 'undefined' && localStorage.getItem('polygame_faucet_reminder_active') === 'true';
  updateReminderButtons(isAct);
  openModal('faucet-success');
}

export function launchFromFaucetModal(target) {
  closeModal('faucet-success');
  if (target === 'arcade') {
    if (typeof window.switchTab === 'function') window.switchTab('games');
    if (typeof window.switchGameCategory === 'function') window.switchGameCategory('earn');
    if (typeof window.switchGameModeView === 'function') window.switchGameModeView('arcade');
  } else if (target === 'mines') {
    if (typeof window.switchTab === 'function') window.switchTab('games');
    if (typeof window.switchGameCategory === 'function') window.switchGameCategory('bet');
    if (typeof window.switchGameModeView === 'function') window.switchGameModeView('mines');
  } else if (target === 'standings') {
    if (typeof window.switchTab === 'function') window.switchTab('profile');
  } else if (target === 'nft') {
    if (typeof window.switchTab === 'function') window.switchTab('nft');
    if (typeof window.switchNftView === 'function') window.switchNftView('market');
  }
}

export function updateReminderButtons(isActive) {
  const btnPage = document.getElementById('btn-faucet-reminder');
  const btnModal = document.getElementById('btn-modal-faucet-reminder');
  if (isActive) {
    if (btnPage) {
      btnPage.innerHTML = '✅ Reminder Active';
      btnPage.style.borderColor = '#00ff88';
      btnPage.style.color = '#00ff88';
    }
    if (btnModal) {
      btnModal.innerHTML = '✅ Active';
      btnModal.style.borderColor = '#00ff88';
      btnModal.style.color = '#00ff88';
    }
  } else {
    if (btnPage) {
      btnPage.innerHTML = '🔔 Remind Me When Ready';
      btnPage.style.borderColor = 'rgba(0, 240, 255, 0.35)';
      btnPage.style.color = 'var(--color-primary)';
    }
    if (btnModal) {
      btnModal.innerHTML = '🔔 Enable Alert';
      btnModal.style.borderColor = 'var(--color-primary)';
      btnModal.style.color = 'var(--color-primary)';
    }
  }
}

export function openCalendarFallback(targetMs) {
  const start = new Date(targetMs);
  const end = new Date(targetMs + 15 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  const formatIsoUtc = (d) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
  const calUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent("⚡ Claim PolyGame Daily Faucet (50 PGT)")}&dates=${formatIsoUtc(start)}/${formatIsoUtc(end)}&details=${encodeURIComponent("Your daily 50 PGT reward is ready on Polygon Gaming! Visit https://polygongaming.io/ to claim and play.")}&location=https://polygongaming.io/`;
  window.open(calUrl, '_blank');
  triggerToast("📅 Calendar reminder opened! Save it to get alerted tomorrow.", "info");
}

export async function triggerFaucetReminderFromUI(btnEl) {
  const stateObj = getFaucetAppState();
  const nextClaimMs = stateObj?.state?.lastClaimTime 
    ? (stateObj.state.lastClaimTime + (getFaucetCooldownSec() * 1000))
    : (Date.now() + 86400000);

  if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission === 'granted') {
      localStorage.setItem('polygame_faucet_reminder_target', nextClaimMs);
      localStorage.setItem('polygame_faucet_reminder_active', 'true');
      updateReminderButtons(true);
      triggerToast("🔔 Reminder active! You will receive an alert when your faucet resets.", "success");
      return;
    }
    if (Notification.permission !== 'denied') {
      try {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          localStorage.setItem('polygame_faucet_reminder_target', nextClaimMs);
          localStorage.setItem('polygame_faucet_reminder_active', 'true');
          updateReminderButtons(true);
          triggerToast("🔔 Reminder active! We'll alert you the moment your faucet is ready.", "success");
          return;
        }
      } catch (e) {
        console.warn("Notification request permission error:", e);
      }
    }
  }

  // Fallback for denied or unsupported (iOS Safari / mobile browser without push permission)
  openCalendarFallback(nextClaimMs);
}

export function triggerFaucetPushNotification() {
  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready.then(reg => {
        reg.showNotification("⚡ PolyGame Faucet Ready!", {
          body: "Your daily 50 PGT faucet is ready to claim! Head over to multiply your tokens.",
          icon: "favicon.ico",
          badge: "favicon.ico",
          data: { url: window.location.origin }
        });
      }).catch(() => {});
    } else {
      try {
        new Notification("⚡ PolyGame Faucet Ready!", {
          body: "Your daily 50 PGT faucet is ready to claim! Head over to multiply your tokens.",
          icon: "favicon.ico"
        });
      } catch (_e) {}
    }
  }
}

if (typeof window !== 'undefined') {
  window.checkFaucetCooldown = checkFaucetCooldown;
  window.setFaucetClaimActive = setFaucetClaimActive;
  window.updateFaucetNavBadge = updateFaucetNavBadge;
  window.switchFaucetViewTab = switchFaucetViewTab;
  window.checkVipFaucetCooldown = checkVipFaucetCooldown;
  window.setVipFaucetClaimActive = setVipFaucetClaimActive;
  window.renderVipFaucetUI = renderVipFaucetUI;
  window.executeVipFaucetClaim = executeVipFaucetClaim;
  window.requestVipFaucetPayout = requestVipFaucetPayout;
  window.getVipEstimatedClaimPol = getVipEstimatedClaimPol;
  window.unlockVipPass = window.unlockVipPass || unlockVipPass;
  window.showFaucetSuccessModal = showFaucetSuccessModal;
  window.launchFromFaucetModal = launchFromFaucetModal;
  window.triggerFaucetReminderFromUI = triggerFaucetReminderFromUI;
  window.triggerFaucetPushNotification = triggerFaucetPushNotification;
}

