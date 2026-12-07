// ==============================================================================
// POLYGAME ARCADE SECURITY: Cloudflare Turnstile Anti-Bot Sentinel (PLAN-010)
// ==============================================================================
// Enforces periodic Cloudflare Turnstile human verification every N arcade runs
// to protect leaderboards, high scores, and PGT minting from automated macros.
// Features:
//   1. Solid, High-Contrast Modal (no semi-transparency).
//   2. Reliable Visible Widget (`appearance: 'always'`).
//   3. Single-Flight Mutex Execution (prevents multiple runs/loops in console).
//   4. Automatic Bot Warning: Records atomic `bot_warning` in Supabase on fail.
//   5. Master Admin Live Kill-Switch: Immediate disable toggle in Admin Portal.
// ==============================================================================

import { TURNSTILE_SITE_KEY, supabase } from '../core/config.js';
import { appState } from '../core/state.js';

const SESSION_STORAGE_KEY = 'polygame_arcade_plays_since_turnstile';
let turnstileArcadeWidgetId = null;
let activeVerificationResolver = null;
let isChallengeInProgress = false;
let lastVerifiedToken = null;

/**
 * Get cached Turnstile verification token from recent successful challenge.
 */
export function getLastVerifiedToken() {
  return lastVerifiedToken;
}

/**
 * Clears the consumed Turnstile token after use by startArcadeSession.
 */
export function clearLastVerifiedToken() {
  lastVerifiedToken = null;
}

/**
 * Syncs the local arcade play count with authoritative server count.
 */
export function syncArcadePlayCount(count) {
  try {
    const val = typeof count === 'number' ? count : 0;
    sessionStorage.setItem(SESSION_STORAGE_KEY, val.toString());
  } catch (e) {}
}

/**
 * Get current consecutive arcade runs since last Turnstile verification.
 */
export function getArcadePlayCount() {
  try {
    const val = sessionStorage.getItem(SESSION_STORAGE_KEY);
    return val ? parseInt(val, 10) || 0 : 0;
  } catch (e) {
    return 0;
  }
}

/**
 * Increment arcade run counter by 1.
 */
export function incrementArcadePlayCount() {
  try {
    const current = getArcadePlayCount() + 1;
    sessionStorage.setItem(SESSION_STORAGE_KEY, current.toString());
    return current;
  } catch (e) {
    return 0;
  }
}

/**
 * Reset arcade run counter back to 0 (called upon successful Turnstile verification).
 */
export function resetArcadePlayCount() {
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, '0');
  } catch (e) {}
}

/**
 * Checks if the player is required to complete Turnstile before their next arcade run.
 * Respects the Master Admin Kill-Switch (turnstile_arcade_enabled) and VIP Bypass.
 */
export function requiresVerification() {
  const state = appState?.state || {};

  // 0. Guests & Unauthenticated Visitors:
  // Guests play purely in client-side free demo mode (Zero Anon Writes, 0 server PGT rewards, no DB sessions).
  // Never interrupt unauthenticated guests or automated headless guest test suites with Turnstile.
  const isConnected = (appState && typeof appState.isPlayerConnected === 'function')
    ? appState.isPlayerConnected()
    : false;
  const rawId = (appState && typeof appState.getPlayerId === 'function')
    ? (appState.getPlayerId() || '')
    : (state.playerId || state.walletAddress || '');
  if (!isConnected || rawId.toLowerCase().startsWith('0xguest')) {
    return false;
  }

  // 1. Live Master Kill-Switch: If disabled by admin, never prompt
  if (state.turnstileArcadeEnabled === false) {
    return false;
  }

  // 2. VIP Bypass check (if enabled in settings)
  if (state.turnstileArcadeVipBypass === true && typeof appState.isVipActive === 'function' && appState.isVipActive()) {
    return false;
  }

  // 3. Frequency threshold (default: every 3 games)
  const frequency = typeof state.turnstileArcadeFrequency === 'number' && state.turnstileArcadeFrequency > 0
    ? state.turnstileArcadeFrequency
    : 3;

  const currentPlays = getArcadePlayCount();
  return currentPlays >= frequency;
}

/**
 * Record an atomic bot warning in Supabase when Turnstile fails or is bypassed.
 */
export async function recordTurnstileBotWarning(gameName = 'Arcade', reason = 'turnstile_arcade_failed') {
  try {
    const isConnected = (appState && typeof appState.isPlayerConnected === 'function')
      ? appState.isPlayerConnected()
      : false;
    const client = supabase || window.supabaseClient || window.supabase;
    if (!client || !isConnected) return;

    const wallet = (appState && typeof appState.getPlayerId === 'function') 
      ? appState.getPlayerId() 
      : (appState && appState.state && (appState.state.playerId || appState.state.walletAddress || ''));
    
    if (!wallet || wallet.toLowerCase().startsWith('0xguest')) return;

    console.warn(`[ArcadeSecurity] Recording bot warning for ${wallet} in ${gameName}: ${reason}`);

    const { data, error } = await client.rpc('record_bot_warning', {
      p_player_id: wallet,
      p_reason: reason,
      p_game: gameName,
      p_details: {
        source: 'turnstile_arcade_sentinel',
        timestamp: new Date().toISOString(),
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown'
      }
    });

    if (!error && data && data.success && data.bot_warning !== undefined) {
      const warningCount = parseInt(data.bot_warning, 10);
      if (appState && typeof appState.update === 'function') {
        appState.update({ botWarning: warningCount });
      }
      const badge = document.getElementById('profile-bot-warning-badge');
      if (badge) {
        badge.innerText = `${warningCount} Warnings`;
        badge.style.display = 'inline-block';
      }
    }
  } catch (err) {
    console.warn('[ArcadeSecurity] Failed to record Turnstile bot warning:', err);
  }
}

/**
 * Pause all active arcade game engines to prevent obstacles from hitting the player.
 */
export function pauseAllArcadeGames() {
  if (typeof window === 'undefined') return;
  if (window.dodgeGame && typeof window.dodgeGame === 'object') window.dodgeGame.isPaused = true;
  if (window.invadersGame && typeof window.invadersGame === 'object') window.invadersGame.isPaused = true;
  if (window.cyberDrift && typeof window.cyberDrift === 'object') window.cyberDrift.isPaused = true;
  if (window.cyberStacker && typeof window.cyberStacker === 'object') window.cyberStacker.isPaused = true;
  if (window.skeetEngine && typeof window.skeetEngine === 'object') window.skeetEngine.isPaused = true;
  if (window.defenseEngine && typeof window.defenseEngine === 'object') window.defenseEngine.isPaused = true;
  if (window.cyberRunner && typeof window.cyberRunner === 'object') window.cyberRunner.isPaused = true;
  if (window.cyber2048 && typeof window.cyber2048 === 'object') window.cyber2048.isPaused = true;
  if (window.cyberTetrisGame && typeof window.cyberTetrisGame === 'object') window.cyberTetrisGame.isPaused = true;
  if (window.bubbleGame && typeof window.bubbleGame === 'object') window.bubbleGame.isPaused = true;
}

/**
 * Resume all arcade game engines after verification completes.
 */
export function resumeAllArcadeGames() {
  if (typeof window === 'undefined') return;
  if (window.dodgeGame && typeof window.dodgeGame === 'object') window.dodgeGame.isPaused = false;
  if (window.invadersGame && typeof window.invadersGame === 'object') window.invadersGame.isPaused = false;
  if (window.cyberDrift && typeof window.cyberDrift === 'object') window.cyberDrift.isPaused = false;
  if (window.cyberStacker && typeof window.cyberStacker === 'object') window.cyberStacker.isPaused = false;
  if (window.skeetEngine && typeof window.skeetEngine === 'object') window.skeetEngine.isPaused = false;
  if (window.defenseEngine && typeof window.defenseEngine === 'object') window.defenseEngine.isPaused = false;
  if (window.cyberRunner && typeof window.cyberRunner === 'object') window.cyberRunner.isPaused = false;
  if (window.cyber2048 && typeof window.cyber2048 === 'object') window.cyber2048.isPaused = false;
  if (window.cyberTetrisGame && typeof window.cyberTetrisGame === 'object') window.cyberTetrisGame.isPaused = false;
  if (window.bubbleGame && typeof window.bubbleGame === 'object') window.bubbleGame.isPaused = false;
}

/**
 * Prompts the player with the Cloudflare Turnstile modal.
 * Returns a Promise that resolves to true (verified) or false (canceled/failed).
 * Uses a single-flight promise to prevent multiple runs in a row.
 */
export function promptTurnstileChallenge(gameName = 'Arcade') {
  // 0. Guests & Unauthenticated Visitors: Immediately bypass without prompting
  const isConnected = (appState && typeof appState.isPlayerConnected === 'function')
    ? appState.isPlayerConnected()
    : false;
  const rawId = (appState && typeof appState.getPlayerId === 'function')
    ? (appState.getPlayerId() || '')
    : (appState?.state?.playerId || appState?.state?.walletAddress || '');
  if (!isConnected || rawId.toLowerCase().startsWith('0xguest')) {
    return Promise.resolve({ verified: true, token: null, guest: true });
  }

  if (isChallengeInProgress && activeVerificationResolver) {
    return activeVerificationResolver.promise;
  }

  // Freeze game physics & obstacles immediately
  pauseAllArcadeGames();

  let resolver, rejecter;
  const promise = new Promise((resolve, reject) => {
    resolver = resolve;
    rejecter = reject;
  });

  activeVerificationResolver = { resolve: resolver, reject: rejecter, promise };
  isChallengeInProgress = true;

  const modal = document.getElementById('modal-turnstile-arcade');
  const widgetContainer = document.getElementById('turnstile-arcade-widget');
  const statusEl = document.getElementById('turnstile-arcade-status');
  const freqHintEl = document.getElementById('turnstile-arcade-frequency-hint');
  const gameNameEl = document.getElementById('turnstile-arcade-game-name');

  if (gameNameEl) {
    gameNameEl.innerText = gameName;
  }

  const frequency = appState?.state?.turnstileArcadeFrequency || 3;
  if (freqHintEl) {
    freqHintEl.innerText = gameName === 'PolySpace Fleet'
      ? 'Fair-Play anti-macro verification check'
      : `Periodic security check every ${frequency} games`;
  }

  if (statusEl) {
    statusEl.innerText = gameName === 'PolySpace Fleet'
      ? 'Please complete the verification check below to claim your fleet rewards.'
      : 'Please complete the verification check below to start your run.';
    statusEl.style.color = 'var(--text-muted)';
    statusEl.style.display = 'block';
  }

  // Exit native browser fullscreen before showing Turnstile so Android/iOS touch events reach the cross-origin iframe
  try {
    if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
      document.exitFullscreen().catch(() => {});
    } else if (document.webkitFullscreenElement && typeof document.webkitExitFullscreen === 'function') {
      document.webkitExitFullscreen();
    }
  } catch (e) {}

  // Show modal immediately with solid, high-contrast styling and topmost z-index
  if (modal) {
    modal.classList.add('active');
    modal.style.display = 'flex';
    modal.style.opacity = '1';
    modal.style.visibility = 'visible';
    modal.style.pointerEvents = 'auto';
    modal.style.zIndex = '100000000';
  }

  let sdkLoadAttempts = 0;
  let autoRetryCount = 0;
  let loggedWarningThisModal = false;

  function renderWidget() {
    if (!widgetContainer) return;

    if (typeof window.turnstile !== 'undefined') {
      // Remove any prior widget completely to avoid duplicate callbacks
      if (turnstileArcadeWidgetId !== null) {
        try {
          window.turnstile.remove(turnstileArcadeWidgetId);
        } catch (e) {}
        turnstileArcadeWidgetId = null;
      }

      widgetContainer.innerHTML = '';
      try {
        turnstileArcadeWidgetId = window.turnstile.render('#turnstile-arcade-widget', {
          sitekey: TURNSTILE_SITE_KEY,
          theme: 'dark',
          appearance: 'always',
          retry: 'auto',
          'retry-interval': 2500,
          'refresh-expired': 'auto',
          callback: function (token) {
            if (!isChallengeInProgress) return; // Prevent duplicate callback executions

            lastVerifiedToken = token;

            if (statusEl) {
              statusEl.innerText = '✓ Human Verification Confirmed! Resuming game...';
              statusEl.style.color = 'var(--color-success)';
            }

            // Reset consecutive runs counter
            resetArcadePlayCount();

            // Delay 600ms for clear visual confirmation, then cleanly close & resume
            setTimeout(() => {
              const res = activeVerificationResolver;
              activeVerificationResolver = null;
              isChallengeInProgress = false;

              cleanupModal();
              resumeAllArcadeGames();

              if (res && typeof res.resolve === 'function') {
                res.resolve({ verified: true, token });
              }
            }, 600);
          },
          'expired-callback': function () {
            if (statusEl) {
              statusEl.innerText = '⚠️ Verification expired. Please tap the checkbox again.';
              statusEl.style.color = 'var(--color-warning)';
            }
          },
          'timeout-callback': function () {
            if (statusEl) {
              statusEl.innerText = '⚠️ Verification timed out on mobile connection. Retrying...';
              statusEl.style.color = 'var(--color-warning)';
            }
            if (turnstileArcadeWidgetId !== null && typeof window.turnstile !== 'undefined') {
              try { window.turnstile.reset(turnstileArcadeWidgetId); } catch (e) {}
            }
          },
          'error-callback': function (errorCode) {
            const codeStr = String(errorCode || 'unknown');
            // Network/timeout/transient mobile client errors (110600, 600010, 300010, 300030) should retry before flagging
            const isTransientMobileErr = /^(110600|600010|300010|300030|300031)/.test(codeStr);
            if (autoRetryCount < 1) {
              autoRetryCount++;
              if (statusEl) {
                statusEl.innerText = `⚠️ Security check glitch (${codeStr}) — refreshing widget...`;
                statusEl.style.color = 'var(--color-warning)';
              }
              setTimeout(() => {
                if (isChallengeInProgress) renderWidget();
              }, 1200);
              return true;
            }

            if (statusEl) {
              statusEl.innerHTML = `❌ Verification failed (Code: <strong>${codeStr}</strong>). Disable ad-blocker/VPN or <button type="button" onclick="if(window._retryArcadeTurnstile) window._retryArcadeTurnstile();" style="background:rgba(0,240,255,0.18); border:1px solid #00f0ff; color:#00f0ff; border-radius:4px; padding:2px 8px; cursor:pointer; font-weight:700; margin-left:4px;">🔄 Retry</button>`;
              statusEl.style.color = 'var(--color-danger)';
            }
            window._retryArcadeTurnstile = () => {
              autoRetryCount = 0;
              renderWidget();
            };

            // Only record a bot warning once per modal session (and never for pure network/timeout codes)
            if (!loggedWarningThisModal && !isTransientMobileErr) {
              loggedWarningThisModal = true;
              recordTurnstileBotWarning(gameName, `turnstile_arcade_failed_${codeStr}`);
            }
            return true;
          }
        });
      } catch (err) {
        console.warn('[ArcadeSecurity] Turnstile render error:', err);
      }
    } else {
      sdkLoadAttempts++;
      if (sdkLoadAttempts > 40) { // 10 seconds of retrying (40 * 250ms)
        if (statusEl) {
          statusEl.innerText = '⚠️ Security challenge timed out. Please check your connection or ad-blocker, or tap Exit below.';
          statusEl.style.color = 'var(--color-warning)';
        }
        return;
      }
      // If SDK script is still loading, retry shortly
      setTimeout(renderWidget, 250);
    }
  }

  renderWidget();
  return promise;
}

/**
 * Aborts / closes the verification challenge if player exits to hub or cancels.
 */
export function abortVerification() {
  const res = activeVerificationResolver;
  activeVerificationResolver = null;
  isChallengeInProgress = false;

  cleanupModal();
  resumeAllArcadeGames();

  if (res && typeof res.resolve === 'function') {
    res.resolve({ verified: false, token: null });
  }

  if (typeof window.triggerToast === 'function') {
    window.triggerToast('Arcade game launch canceled (verification pending).', 'info');
  }
}

function cleanupModal() {
  const modal = document.getElementById('modal-turnstile-arcade');
  if (modal) {
    modal.classList.remove('active');
    modal.style.pointerEvents = 'none';
    modal.style.opacity = '0';
    setTimeout(() => {
      if (!isChallengeInProgress && modal) {
        modal.style.display = 'none';
        modal.style.visibility = 'hidden';
      }
    }, 250);
  }

  // Completely remove the Turnstile widget instance so it never triggers callbacks again in the background
  if (turnstileArcadeWidgetId !== null && typeof window.turnstile !== 'undefined') {
    try {
      window.turnstile.remove(turnstileArcadeWidgetId);
    } catch (e) {}
    turnstileArcadeWidgetId = null;
  }

  const widgetContainer = document.getElementById('turnstile-arcade-widget');
  if (widgetContainer) {
    widgetContainer.innerHTML = '';
  }

  // Restore focus to the top-level window after removing the cross-origin Turnstile iframe
  if (typeof window !== 'undefined' && typeof window.focus === 'function') {
    try {
      window.focus();
    } catch (e) {}
  }
}

// ==============================================================================
// UNIVERSAL ARCADE TELEMETRY SENTINEL (STEP 1)
// Collects client-side input provenance (isTrusted), window focus ratio,
// and physical action counts across all arcade sessions to defeat bots & macros.
// ==============================================================================
let activeTelemetrySession = null;
let telemetryListenersAttached = false;

/**
 * Detects whether the player is currently on a mobile/touch device or PC.
 */
export function detectArcadePlatform() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'pc';
  try {
    if (navigator.userAgentData && typeof navigator.userAgentData.mobile === 'boolean') {
      if (navigator.userAgentData.mobile) return 'mobile';
    }
    const ua = navigator.userAgent || '';
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
      return 'mobile';
    }
    // iPadOS 13+ Safari reports Macintosh UA with multi-touch
    if (navigator.maxTouchPoints > 1 && /Macintosh/i.test(ua)) {
      return 'mobile';
    }
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches && window.innerWidth <= 1024) {
      return 'mobile';
    }
  } catch (e) {}
  return 'pc';
}

/**
 * Checks whether the arcade game is currently in native or CSS immersive fullscreen.
 */
export function isArcadeFullscreenActive() {
  if (typeof document === 'undefined') return false;
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement) {
      return true;
    }
    if (document.body && (document.body.classList.contains('game-fullscreen-open') || document.body.classList.contains('mobile-fullscreen-active'))) {
      return true;
    }
    const container = document.getElementById('game-window-container');
    if (container && container.classList.contains('fullscreen-active')) {
      return true;
    }
  } catch (e) {}
  return false;
}

function updateTelemetryFullscreen() {
  if (!activeTelemetrySession) return;
  const now = Date.now();
  const currentlyFullscreen = isArcadeFullscreenActive();
  if (activeTelemetrySession.isFullscreen) {
    activeTelemetrySession.fullscreenTimeMs += Math.max(0, now - activeTelemetrySession.lastFullscreenChange);
  }
  activeTelemetrySession.lastFullscreenChange = now;
  activeTelemetrySession.isFullscreen = currentlyFullscreen;
}

function onTelemetryInput(e) {
  if (!activeTelemetrySession || !e) return;
  updateTelemetryFullscreen();
  const isTrusted = (e.isTrusted === true);
  if (isTrusted) {
    activeTelemetrySession.trustedInputs++;
    // Receiving a genuine physical hardware input while the tab is visible proves active foreground focus
    // (fixes false-negative document.hasFocus() after closing a Turnstile iframe or on Mobile Safari canvas touch)
    const isTabVisible = (typeof document !== 'undefined') ? (document.visibilityState === 'visible') : true;
    if (isTabVisible && !activeTelemetrySession.isFocused) {
      activeTelemetrySession.lastFocusChange = Date.now();
      activeTelemetrySession.isFocused = true;
    }
  } else {
    activeTelemetrySession.syntheticInputs++;
    console.warn(`[ArcadeSecurity] Untrusted synthetic ${e.type || 'DOM'} event detected during active arcade session!`);
  }
  activeTelemetrySession.totalInputs++;
}

function updateTelemetryFocus() {
  if (!activeTelemetrySession) return;
  const now = Date.now();
  const currentlyFocused = (typeof document !== 'undefined')
    ? (document.hasFocus() && document.visibilityState === 'visible')
    : true;

  if (activeTelemetrySession.isFocused) {
    activeTelemetrySession.focusedTimeMs += Math.max(0, now - activeTelemetrySession.lastFocusChange);
  }
  activeTelemetrySession.lastFocusChange = now;
  activeTelemetrySession.isFocused = currentlyFocused;
}

function attachTelemetryListeners() {
  if (telemetryListenersAttached || typeof window === 'undefined') return;

  const eventTypes = [
    'keydown', 'keyup',
    'pointerdown', 'pointerup',
    'mousedown', 'mouseup',
    'touchstart', 'touchend',
    'mousemove', 'touchmove'
  ];

  eventTypes.forEach(evt => {
    window.addEventListener(evt, onTelemetryInput, { capture: true, passive: true });
  });

  window.addEventListener('focus', updateTelemetryFocus, { passive: true });
  window.addEventListener('blur', updateTelemetryFocus, { passive: true });
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', updateTelemetryFocus, { passive: true });
    ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach(evt => {
      document.addEventListener(evt, updateTelemetryFullscreen, { passive: true });
    });
  }

  telemetryListenersAttached = true;
}

/**
 * Starts collecting hardware input & focus telemetry for an active arcade session.
 */
export function startTelemetryTracking(sessionId, gameName = 'Arcade') {
  if (!sessionId) return;
  attachTelemetryListeners();

  const now = Date.now();
  // Use visibilityState === 'visible' at session start because document.hasFocus() can be false
  // immediately after removing a cross-origin Cloudflare Turnstile iframe or on iOS Safari.
  const initiallyFocused = (typeof document !== 'undefined')
    ? (document.visibilityState === 'visible')
    : true;
  const initiallyFullscreen = isArcadeFullscreenActive();

  activeTelemetrySession = {
    sessionId: String(sessionId),
    gameName: gameName,
    startTime: now,
    lastFocusChange: now,
    isFocused: initiallyFocused,
    focusedTimeMs: 0,
    platform: detectArcadePlatform(),
    lastFullscreenChange: now,
    isFullscreen: initiallyFullscreen,
    fullscreenTimeMs: 0,
    totalInputs: 0,
    trustedInputs: 0,
    syntheticInputs: 0
  };
}

/**
 * Stops collecting telemetry and summarizes metrics for server validation.
 */
export function stopTelemetryTracking(sessionId) {
  if (!activeTelemetrySession) {
    return {
      is_trusted_ratio: 1.0,
      focus_ratio: 1.0,
      input_count: 0,
      synthetic_count: 0,
      duration_ms: 0,
      platform: detectArcadePlatform(),
      fullscreen: isArcadeFullscreenActive()
    };
  }

  updateTelemetryFocus();
  updateTelemetryFullscreen();

  const now = Date.now();
  const durationMs = Math.max(1, now - activeTelemetrySession.startTime);
  const totalInputs = activeTelemetrySession.totalInputs;
  const trustedInputs = activeTelemetrySession.trustedInputs;
  const syntheticInputs = activeTelemetrySession.syntheticInputs;
  const focusedMs = activeTelemetrySession.focusedTimeMs;
  const fullscreenMs = activeTelemetrySession.fullscreenTimeMs;
  const fullscreenRatio = Math.min(1.0, Math.max(0.0, fullscreenMs / durationMs));
  const playedFullscreen = fullscreenRatio >= 0.5 || (durationMs < 2000 && activeTelemetrySession.isFullscreen);

  let focusRatio = Math.min(1.0, Math.max(0.0, focusedMs / durationMs));
  const isTrustedRatio = totalInputs > 0 ? Math.min(1.0, Math.max(0.0, trustedInputs / totalInputs)) : 1.0;

  // Safeguard: If the player generated continuous 100%-trusted physical inputs (>= 0.5 inputs/sec, 0 synthetic),
  // guarantee focusRatio is not falsely zeroed by iframe/Safari focus quirks.
  const durationSec = Math.max(1, durationMs / 1000);
  if (syntheticInputs === 0 && isTrustedRatio >= 0.95 && trustedInputs >= Math.max(15, Math.floor(durationSec * 0.5))) {
    focusRatio = Math.max(focusRatio, 0.90);
  }

  const telemetryResult = {
    is_trusted_ratio: Number(isTrustedRatio.toFixed(3)),
    focus_ratio: Number(focusRatio.toFixed(3)),
    input_count: totalInputs,
    synthetic_count: syntheticInputs,
    duration_ms: durationMs,
    platform: activeTelemetrySession.platform || detectArcadePlatform(),
    fullscreen: Boolean(playedFullscreen)
  };

  activeTelemetrySession = null;
  return telemetryResult;
}

// Expose on window for global access across games
export const arcadeSecurity = {
  getArcadePlayCount,
  incrementArcadePlayCount,
  resetArcadePlayCount,
  syncArcadePlayCount,
  getLastVerifiedToken,
  clearLastVerifiedToken,
  requiresVerification,
  recordTurnstileBotWarning,
  pauseAllArcadeGames,
  resumeAllArcadeGames,
  promptTurnstileChallenge,
  abortVerification,
  startTelemetryTracking,
  stopTelemetryTracking,
  detectArcadePlatform,
  isArcadeFullscreenActive
};

if (typeof window !== 'undefined') {
  window.arcadeSecurity = arcadeSecurity;
}

export default arcadeSecurity;
