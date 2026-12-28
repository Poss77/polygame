// Auto-split from src/js/core/db-sync.js
import { ARCADE_GAMES_LIST, getFeaturedWeeklyGame } from '../games-registry.js';
import { supabase, BURN_RECEIVER_ADDRESS } from '../config.js';
import { appState } from '../state.js';
import { getDirectPolygonPGTBalance } from '../ui.js';
import { countRelicsBySeason } from '../../features/relics.js';
import { getAppState } from './sync-helpers.js';

export function applyGlobalSettings(data) {
  if (!data || !appState) return;
  if (data.earn_multiplier !== undefined) {
    appState.update({ globalEarnMultiplier: parseFloat(data.earn_multiplier) });
  }
  if (data.faucet_base_pgt !== undefined && data.faucet_base_pgt !== null) {
    appState.update({ faucetBasePgt: parseFloat(data.faucet_base_pgt) });
  }
  if (data.vip_faucet_base_pol !== undefined && data.vip_faucet_base_pol !== null) {
    appState.update({ vipFaucetBasePol: parseFloat(data.vip_faucet_base_pol) });
  }
  if (data.vip_faucet_min_payout_pol !== undefined && data.vip_faucet_min_payout_pol !== null) {
    appState.update({ vipFaucetMinPayoutPol: parseFloat(data.vip_faucet_min_payout_pol) });
  }
  if (data.min_withdraw_pgt !== undefined && data.min_withdraw_pgt !== null) {
    appState.update({ minWithdrawPgt: parseFloat(data.min_withdraw_pgt) });
  }
  if (data.max_withdraw_pgt !== undefined && data.max_withdraw_pgt !== null) {
    appState.update({ maxWithdrawPgt: parseFloat(data.max_withdraw_pgt) });
  }
  if (data.max_weekly_withdrawals !== undefined && data.max_weekly_withdrawals !== null) {
    appState.update({ maxWeeklyWithdrawals: parseInt(data.max_weekly_withdrawals) });
  }
  if (data.max_daily_plays_per_game !== undefined && data.max_daily_plays_per_game !== null) {
    appState.update({ maxDailyPlaysPerGame: parseInt(data.max_daily_plays_per_game) });
  }
  if (data.account_quarantine_days !== undefined && data.account_quarantine_days !== null) {
    appState.update({ accountQuarantineDays: parseInt(data.account_quarantine_days) });
  }
  if (data.turnstile_arcade_enabled !== undefined && data.turnstile_arcade_enabled !== null) {
    appState.update({ turnstileArcadeEnabled: Boolean(data.turnstile_arcade_enabled) });
  }
  if (data.turnstile_arcade_frequency !== undefined && data.turnstile_arcade_frequency !== null) {
    appState.update({ turnstileArcadeFrequency: parseInt(data.turnstile_arcade_frequency, 10) });
  }
  if (data.turnstile_arcade_vip_bypass !== undefined && data.turnstile_arcade_vip_bypass !== null) {
    appState.update({ turnstileArcadeVipBypass: Boolean(data.turnstile_arcade_vip_bypass) });
  }
  if (data.featured_game_schedule !== undefined) {
    appState.update({ featuredGameSchedule: data.featured_game_schedule || {} });
  }
  if (data.game_payout_settings) {
    appState.update({ gamePayoutSettings: data.game_payout_settings });
    updateLeaderboardPoolHeaders(data.game_payout_settings);
    if (typeof window.updateGameTileBadges === 'function') {
      window.updateGameTileBadges(data.game_payout_settings);
    }
    if (typeof window.loadTopWeeklyArcadePlayers === 'function') {
      window.loadTopWeeklyArcadePlayers();
    }
  } else if (data.featured_game_schedule !== undefined && typeof window.updateGameTileBadges === 'function') {
    window.updateGameTileBadges();
  }
  renderDashboardSpotlight();
  // 🛡️ Webhook Concealment: Purge any legacy webhook URLs from client storage
  try {
    localStorage.removeItem('polygame_discord_webhooks');
    if (appState?.state) delete appState.state.discordWebhooks;
  } catch (e) {}

  if (data.site_message !== undefined) {
    appState.update({ siteMessage: data.site_message });
    
    const banner = document.getElementById('site-announcement-banner');
    const bannerText = document.getElementById('site-announcement-text');
    if (banner && bannerText) {
      if (data.site_message && data.site_message.trim().length > 0) {
        bannerText.innerText = data.site_message;
        banner.style.display = 'flex';
      } else {
        banner.style.display = 'none';
      }
    }
  }
}
window.applyGlobalSettings = applyGlobalSettings;

let _spotlightLeaderCache = { gameKey: '', scoreField: '', label: '', fetchedAt: 0 };

const SPOTLIGHT_GAME_ICONS = {
  astrododge: `<svg viewBox="0 0 64 64" width="54" height="54" fill="none"><polygon points="10,19 16,15 21,20 17,26 11,24" fill="rgba(148,163,184,0.2)" stroke="#94a3b8" stroke-width="1.5" stroke-linejoin="round"/><polygon points="46,16 53,14 57,21 51,26 45,22" fill="rgba(0,240,255,0.16)" stroke="#38bdf8" stroke-width="1.5" stroke-linejoin="round"/><path d="M27 44 L32 58 L37 44 Z" fill="rgba(0,240,255,0.35)" stroke="#00f0ff" stroke-width="1.4" stroke-linejoin="round"/><path d="M30 44 L32 52 L34 44 Z" fill="#2ee59d"/><path d="M32 11 L49 44 L38 40 L32 45 L26 40 L15 44 Z" fill="rgba(14,34,62,0.9)" stroke="#00f0ff" stroke-width="2" stroke-linejoin="round"/><ellipse cx="32" cy="27" rx="3.4" ry="6.2" fill="rgba(46,229,157,0.75)" stroke="#e0f2fe" stroke-width="1.2"/></svg>`,
  invaders: `<svg viewBox="0 0 64 64" width="54" height="54" fill="none"><path d="M18 22 H46 V34 H40 V40 H34 V34 H30 V40 H24 V34 H18 Z" fill="rgba(0,240,255,0.22)" stroke="#00f0ff" stroke-width="2" stroke-linejoin="round"/><path d="M22 14 L26 22 M42 14 L38 22 M12 26 L18 28 M52 26 L46 28" stroke="#2ee59d" stroke-width="2.2" stroke-linecap="round"/><rect x="24" y="26" width="5" height="5" rx="1" fill="#f5b942"/><rect x="35" y="26" width="5" height="5" rx="1" fill="#f5b942"/><path d="M32 44 V54 M26 54 H38" stroke="#f472b6" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  drift: `<svg viewBox="0 0 64 64" width="54" height="54" fill="none"><path d="M8 50 L24 22 M56 50 L40 22" stroke="rgba(244,114,182,0.45)" stroke-width="1.6" stroke-linecap="round"/><path d="M14 42 L20 26 L44 26 L50 42 Z" fill="rgba(46,229,157,0.18)" stroke="#2ee59d" stroke-width="2" stroke-linejoin="round"/><path d="M12 42 H52 V49 H12 Z" fill="rgba(0,240,255,0.18)" stroke="#00f0ff" stroke-width="2" stroke-linejoin="round"/><circle cx="20" cy="45.5" r="2.2" fill="#f472b6"/><circle cx="44" cy="45.5" r="2.2" fill="#f472b6"/><path d="M22 33 H42" stroke="#f5b942" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  stacker: `<svg viewBox="0 0 64 64" width="54" height="54" fill="none"><rect x="12" y="42" width="40" height="10" rx="2" fill="rgba(245,185,66,0.22)" stroke="#f5b942" stroke-width="2"/><rect x="17" y="30" width="30" height="10" rx="2" fill="rgba(0,240,255,0.22)" stroke="#00f0ff" stroke-width="2"/><rect x="22" y="18" width="20" height="10" rx="2" fill="rgba(46,229,157,0.25)" stroke="#2ee59d" stroke-width="2"/><path d="M32 6 V18 M25 11 H39" stroke="#f5b942" stroke-width="2" stroke-linecap="round"/></svg>`,
  skeet: `<svg viewBox="0 0 64 64" width="54" height="54" fill="none"><circle cx="32" cy="32" r="20" stroke="#00f0ff" stroke-width="2" opacity="0.8"/><circle cx="32" cy="32" r="11" fill="rgba(46,229,157,0.16)" stroke="#2ee59d" stroke-width="1.8"/><circle cx="32" cy="32" r="3" fill="#fb7185"/><path d="M32 6 V16 M32 48 V58 M6 32 H16 M48 32 H58" stroke="#00f0ff" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  defense: `<svg viewBox="0 0 64 64" width="54" height="54" fill="none"><path d="M32 8 L52 16 V32 C52 44 43 52 32 57 C21 52 12 44 12 32 V16 Z" fill="rgba(0,240,255,0.16)" stroke="#00f0ff" stroke-width="2.2" stroke-linejoin="round"/><path d="M32 16 L44 21 V32 C44 39.5 39 45 32 49 C25 45 20 39.5 20 32 V21 Z" fill="rgba(46,229,157,0.18)" stroke="#2ee59d" stroke-width="1.5"/><circle cx="32" cy="32" r="5" fill="#2ee59d"/></svg>`,
  runner: `<svg viewBox="0 0 64 64" width="54" height="54" fill="none"><path d="M6 52 L24 38 M58 52 L40 38" stroke="rgba(244,114,182,0.5)" stroke-width="1.6" stroke-linecap="round"/><path d="M32 54 L32 39" stroke="rgba(0,240,255,0.45)" stroke-width="1.5" stroke-dasharray="3 3" stroke-linecap="round"/><path d="M9 22 H21 M6 29 H17 M12 36 H20" stroke="#00f0ff" stroke-width="1.8" stroke-linecap="round" opacity="0.75"/><rect x="38" y="34" width="17" height="4" rx="2" fill="rgba(244,63,94,0.35)" stroke="#fb7185" stroke-width="1.5"/><circle cx="33" cy="14" r="4.2" fill="rgba(0,240,255,0.28)" stroke="#00f0ff" stroke-width="2"/><path d="M32 19 L27 29 L36 30 L42 24" stroke="#f472b6" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M27 29 L20 35 L16 32" stroke="#00f0ff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="49" cy="17" r="4" fill="rgba(245,185,66,0.25)" stroke="#f5b942" stroke-width="1.6"/></svg>`,
  q2048: `<svg viewBox="0 0 64 64" width="54" height="54" fill="none"><rect x="10" y="10" width="19" height="19" rx="4" fill="rgba(0,240,255,0.2)" stroke="#00f0ff" stroke-width="2"/><rect x="35" y="10" width="19" height="19" rx="4" fill="rgba(167,139,250,0.24)" stroke="#a78bfa" stroke-width="2"/><rect x="10" y="35" width="19" height="19" rx="4" fill="rgba(46,229,157,0.2)" stroke="#2ee59d" stroke-width="2"/><rect x="35" y="35" width="19" height="19" rx="4" fill="rgba(245,185,66,0.28)" stroke="#f5b942" stroke-width="2.2"/><path d="M29 19.5 H35 M44.5 29 V35" stroke="#e2e8f0" stroke-width="1.8" stroke-linecap="round" opacity="0.65"/></svg>`,
  tetris: `<svg viewBox="0 0 64 64" width="54" height="54" fill="none"><rect x="12" y="18" width="13" height="13" rx="2" fill="rgba(167,139,250,0.3)" stroke="#c4b5fd" stroke-width="2"/><rect x="25.5" y="18" width="13" height="13" rx="2" fill="rgba(167,139,250,0.3)" stroke="#c4b5fd" stroke-width="2"/><rect x="39" y="18" width="13" height="13" rx="2" fill="rgba(167,139,250,0.3)" stroke="#c4b5fd" stroke-width="2"/><rect x="25.5" y="31.5" width="13" height="13" rx="2" fill="rgba(0,240,255,0.28)" stroke="#00f0ff" stroke-width="2"/><rect x="12" y="45" width="13" height="9" rx="2" fill="rgba(46,229,157,0.26)" stroke="#2ee59d" stroke-width="1.8"/><rect x="39" y="45" width="13" height="9" rx="2" fill="rgba(245,185,66,0.26)" stroke="#f5b942" stroke-width="1.8"/></svg>`,
  bubble: `<svg viewBox="0 0 64 64" width="54" height="54" fill="none"><circle cx="24" cy="24" r="12.5" fill="rgba(244,63,94,0.22)" stroke="#fb7185" stroke-width="2.2"/><path d="M18 19 A7 7 0 0 1 25 15" stroke="#ffe4e6" stroke-width="1.8" stroke-linecap="round" opacity="0.85"/><circle cx="46" cy="29" r="8.5" fill="rgba(0,240,255,0.2)" stroke="#00f0ff" stroke-width="2"/><circle cx="15" cy="44" r="5" fill="rgba(168,85,247,0.25)" stroke="#c084fc" stroke-width="1.8"/><path d="M35 55 V26" stroke="#2ee59d" stroke-width="2.6" stroke-linecap="round"/><path d="M29 22 L35 12 L41 22" fill="rgba(46,229,157,0.25)" stroke="#2ee59d" stroke-width="2.2" stroke-linejoin="round"/></svg>`
};

function formatNextWeeklyResetUtc() {
  const now = new Date();
  const day = now.getUTCDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const daysUntilMon = day === 0 ? 1 : (8 - day);
  const nextReset = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + daysUntilMon,
    0, 0, 0, 0
  );
  const diffMs = Math.max(0, nextReset - now.getTime());
  const totalMins = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMins / 1440);
  const hours = Math.floor((totalMins % 1440) / 60);
  const mins = totalMins % 60;
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  return `${hours}h ${mins}m`;
}

function updateSpotlightResetTimer() {
  if (typeof document === 'undefined') return;
  const resetEl = document.getElementById('spotlight-reset-val');
  if (!resetEl) return;
  resetEl.textContent = formatNextWeeklyResetUtc();
  if (typeof window !== 'undefined' && !window._spotlightResetInterval) {
    window._spotlightResetInterval = setInterval(() => {
      const el = document.getElementById('spotlight-reset-val');
      if (el) el.textContent = formatNextWeeklyResetUtc();
    }, 60000);
  }
}

export async function renderDashboardSpotlight(forceLeaderRefresh = false) {
  if (typeof document === 'undefined') return;
  const cardEl = document.getElementById('dashboard-featured-spotlight');
  if (!cardEl) return;

  const stateObj = getAppState()?.state || {};
  const featured = getFeaturedWeeklyGame(stateObj.gamePayoutSettings, stateObj.featuredGameSchedule);
  if (!featured || !featured.game) return;

  const game = featured.game;
  const payoutConf = (stateObj.gamePayoutSettings && stateObj.gamePayoutSettings[featured.gameKey]) || {};
  const poolAmount = Number(payoutConf.pool_pgt || game.defaultPool || 50000);

  const tagEl = document.getElementById('spotlight-tag');
  const artEl = document.getElementById('spotlight-art');
  const iconEl = document.getElementById('spotlight-art-icon');
  const titleEl = document.getElementById('spotlight-art-title');
  const subEl = document.getElementById('spotlight-art-sub');
  const poolEl = document.getElementById('spotlight-pool-val');
  const bonusEl = document.getElementById('spotlight-bonus-val');
  const launchBtn = document.getElementById('spotlight-launch-btn');
  const leaderEl = document.getElementById('spotlight-leader-val');

  if (tagEl) {
    tagEl.textContent = '+10% PGT BONUS';
    tagEl.title = `Featured Game (${featured.weekId}${featured.isOverride ? ' · Scheduled' : ' · Auto-Rotation'})`;
  }
  if (artEl && game.spotlightGradient) {
    artEl.style.background = game.spotlightGradient;
  }
  if (iconEl) {
    iconEl.innerHTML = SPOTLIGHT_GAME_ICONS[featured.gameKey] || SPOTLIGHT_GAME_ICONS.astrododge;
  }
  if (titleEl) {
    titleEl.textContent = game.title;
  }
  if (subEl) {
    subEl.textContent = game.spotlightTagline || game.lbSubtitle || '';
  }
  if (poolEl) {
    poolEl.textContent = `${poolAmount.toLocaleString()} PGT`;
  }
  if (bonusEl) {
    bonusEl.textContent = `+10% PGT (${featured.bonusMultiplier.toFixed(2)}x)`;
  }
  if (launchBtn) {
    launchBtn.textContent = `Launch ${game.title} →`;
    launchBtn.setAttribute('onclick', `switchGameModeView('${game.modeView}')`);
  }

  updateSpotlightResetTimer();

  if (!leaderEl) return;

  const scoreField = game.scoreField;
  const now = Date.now();
  if (
    !forceLeaderRefresh &&
    _spotlightLeaderCache.gameKey === featured.gameKey &&
    _spotlightLeaderCache.scoreField === scoreField &&
    (now - _spotlightLeaderCache.fetchedAt) < 15000 &&
    _spotlightLeaderCache.label
  ) {
    leaderEl.textContent = _spotlightLeaderCache.label;
    return;
  }

  if (!supabase || !scoreField) {
    leaderEl.textContent = 'Be the 1st this week!';
    return;
  }

  try {
    const { data: topRows, error } = await supabase
      .from('users')
      .select(`username, player_id, linked_wallet_address, ${scoreField}`)
      .gt(scoreField, 0)
      .or('is_banned.is.null,is_banned.eq.false')
      .order(scoreField, { ascending: false })
      .limit(1);

    if (error || !topRows || topRows.length === 0) {
      _spotlightLeaderCache = { gameKey: featured.gameKey, scoreField, label: 'Be the 1st this week!', fetchedAt: now };
      leaderEl.textContent = 'Be the 1st this week!';
      return;
    }

    const row = topRows[0];
    const scoreVal = Number(row[scoreField] || 0);
    const rawName = (row.username && row.username.trim())
      ? row.username.trim()
      : (row.linked_wallet_address
          ? `${row.linked_wallet_address.slice(0, 6)}...${row.linked_wallet_address.slice(-4)}`
          : (row.player_id ? `${row.player_id.slice(0, 6)}...${row.player_id.slice(-4)}` : 'Player'));
    const safeName = rawName.length > 14 ? `${rawName.slice(0, 12)}…` : rawName;
    const label = `${safeName} · ${scoreVal.toLocaleString()} pts`;
    _spotlightLeaderCache = { gameKey: featured.gameKey, scoreField, label, fetchedAt: now };
    leaderEl.textContent = label;
  } catch (e) {
    leaderEl.textContent = _spotlightLeaderCache.label || 'Be the 1st this week!';
  }
}
window.renderDashboardSpotlight = renderDashboardSpotlight;

export async function syncGlobalSettings() {
  // 1. Instant Cache Hydration: Apply cached settings immediately with zero network delay
  try {
    const cachedStr = localStorage.getItem('polygame_cached_global_settings');
    if (cachedStr) {
      const cached = JSON.parse(cachedStr);
      applyGlobalSettings(cached);
    }
  } catch (e) {
    // Ignore cache parse errors
  }

  if (!supabase) return;

  // 2. Resilient Network Sync with Timeout Protection & Exponential Backoff
  const maxRetries = 2;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Connection timed out')), 8000)
      );

      const queryPromise = supabase
        .from('global_settings')
        .select('*')
        .eq('id', 1)
        .single();

      const { data, error } = await Promise.race([queryPromise, timeoutPromise]);

      if (data && !error) {
        applyGlobalSettings(data);
        try {
          localStorage.setItem('polygame_cached_global_settings', JSON.stringify(data));
        } catch (e) {}
        return; // Success
      }

      if (error && attempt < maxRetries) {
        await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
      }
    } catch (e) {
      if (attempt < maxRetries) {
        await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
      } else {
        console.warn('[syncGlobalSettings] Network timeout or unreachable, running safely on cached settings.');
      }
    }
  }

  // Also refresh sitewide stats asynchronously
  loadSitewideStats().catch(() => {});
}

// --- Sitewide Platform Statistics (Arcade Plays, Relics Found, Faucet Claims) ---

export function hydrateSitewideStatsFromCache() {
  try {
    const cachedStr = localStorage.getItem('polygame_cached_sitewide_stats');
    if (cachedStr) {
      const data = JSON.parse(cachedStr);
      updateSitewideStatsUI(data.arcadePlays, data.relicsFound, data.faucetClaims, data.relicsS1, data.relicsS2, data.pgtBurnedOnChain);
    }
  } catch (e) {}
}

export function updateSitewideStatsUI(arcadePlays, relicsFound, faucetClaims, relicsS1, relicsS2, pgtBurned) {
  const elArcade = document.getElementById('sitewide-stat-arcade-plays');
  const elRelics = document.getElementById('sitewide-stat-relics-found');
  const elRelicsSplit = document.getElementById('sitewide-stat-relics-split');
  const elClaims = document.getElementById('sitewide-stat-faucet-claims');
  const elBurned = document.getElementById('sitewide-stat-pgt-burned');

  if (elArcade && arcadePlays !== undefined && arcadePlays !== null) {
    elArcade.innerText = Number(arcadePlays).toLocaleString();
  }
  if (elRelics && relicsFound !== undefined && relicsFound !== null) {
    elRelics.innerText = Number(relicsFound).toLocaleString();
  }
  if (elRelicsSplit && relicsS1 !== undefined && relicsS2 !== undefined) {
    elRelicsSplit.innerText = `(S1: ${Number(relicsS1).toLocaleString()} • S2: ${Number(relicsS2).toLocaleString()})`;
  }
  if (elClaims && faucetClaims !== undefined && faucetClaims !== null) {
    elClaims.innerText = Number(faucetClaims).toLocaleString();
  }
  if (elBurned && pgtBurned !== undefined && pgtBurned !== null) {
    elBurned.innerText = `${Number(pgtBurned).toLocaleString(undefined, { maximumFractionDigits: 2 })} PGT`;
  }
}

let _sitewideStatsInFlight = null;
let _lastSitewideStatsFetchAt = 0;
const SITEWIDE_STATS_TTL_MS = 60000; // 60s TTL to prevent duplicate full-table scans

export async function loadSitewideStats(force = false) {
  // 1. Instant 0ms cache hydration
  hydrateSitewideStatsFromCache();
  if (!supabase) return;

  const now = Date.now();
  if (!force && _lastSitewideStatsFetchAt && (now - _lastSitewideStatsFetchAt < SITEWIDE_STATS_TTL_MS)) {
    return;
  }
  if (_sitewideStatsInFlight) {
    return _sitewideStatsInFlight;
  }

  _sitewideStatsInFlight = (async () => {
    try {
      // 2. Fetch arcade plays count (exact, head only), users stats, and global burn metrics in parallel
      const sessionPromise = supabase
        .from('arcade_sessions')
        .select('id', { count: 'exact', head: true });

      const usersPromise = supabase
        .from('users')
        .select('total_claims, relics, total_arcade_plays');

      const burnPromise = getDirectPolygonPGTBalance(BURN_RECEIVER_ADDRESS);

      const [sessionRes, usersRes, burnRes] = await Promise.allSettled([sessionPromise, usersPromise, burnPromise]);

      let sessionArcadePlays = null;
      if (sessionRes.status === 'fulfilled' && !sessionRes.value.error && typeof sessionRes.value.count === 'number') {
        sessionArcadePlays = sessionRes.value.count;
      }

      let liveBurnedPgt = null;
      if (burnRes.status === 'fulfilled' && typeof burnRes.value === 'number' && burnRes.value > 0) {
        liveBurnedPgt = burnRes.value;
      }

      let faucetClaims = 0;
      let relicsFound = 0;
      let relicsS1 = 0;
      let relicsS2 = 0;
      let usersArcadePlays = 0;
      let hasUsersArcadePlays = false;
      let usersLoaded = false;

      if (usersRes.status === 'fulfilled' && !usersRes.value.error && Array.isArray(usersRes.value.data)) {
        usersLoaded = true;
        usersRes.value.data.forEach(u => {
          if (u.total_arcade_plays !== undefined && u.total_arcade_plays !== null) {
            hasUsersArcadePlays = true;
            usersArcadePlays += (parseInt(u.total_arcade_plays) || 0);
          }
          faucetClaims += (parseInt(u.total_claims) || 0);
          const counts = countRelicsBySeason(u.relics || {});
          relicsFound += counts.total;
          relicsS1 += counts.s1;
          relicsS2 += counts.s2;
        });
      }

      let cached = {};
      try {
        cached = JSON.parse(localStorage.getItem('polygame_cached_sitewide_stats') || '{}');
      } catch (e) {}

      // Prefer prune-proof aggregate from users.total_arcade_plays; fallback to live arcade_sessions row count or cache
      const finalArcadePlays = (hasUsersArcadePlays && usersArcadePlays > 0)
        ? usersArcadePlays
        : (sessionArcadePlays !== null ? sessionArcadePlays : (cached.arcadePlays ?? 0));
      const finalRelicsFound = usersLoaded ? relicsFound : (cached.relicsFound ?? 0);
      const finalRelicsS1 = usersLoaded ? relicsS1 : (cached.relicsS1 ?? undefined);
      const finalRelicsS2 = usersLoaded ? relicsS2 : (cached.relicsS2 ?? undefined);
      const finalFaucetClaims = usersLoaded ? faucetClaims : (cached.faucetClaims ?? 0);
      const finalPgtBurned = liveBurnedPgt !== null ? liveBurnedPgt : (cached.pgtBurnedOnChain ?? null);

      updateSitewideStatsUI(finalArcadePlays, finalRelicsFound, finalFaucetClaims, finalRelicsS1, finalRelicsS2, finalPgtBurned);
      _lastSitewideStatsFetchAt = Date.now();

      try {
        localStorage.setItem('polygame_cached_sitewide_stats', JSON.stringify({
          arcadePlays: finalArcadePlays,
          relicsFound: finalRelicsFound,
          relicsS1: finalRelicsS1,
          relicsS2: finalRelicsS2,
          faucetClaims: finalFaucetClaims,
          pgtBurnedOnChain: finalPgtBurned,
          updatedAt: _lastSitewideStatsFetchAt
        }));
      } catch (e) {}
    } catch (err) {
      console.warn('[loadSitewideStats] Failed to fetch sitewide stats:', err);
    } finally {
      _sitewideStatsInFlight = null;
    }
  })();

  return _sitewideStatsInFlight;
}

let _utcClockTimer = null;
export function initHeaderUtcClock() {
  const updateUtcClock = () => {
    const textEl = document.getElementById('header-utc-clock-text');
    const pillEl = document.getElementById('header-utc-clock');
    if (!textEl) return;
    const now = new Date();
    const hh = String(now.getUTCHours()).padStart(2, '0');
    const mm = String(now.getUTCMinutes()).padStart(2, '0');
    const ss = String(now.getUTCSeconds()).padStart(2, '0');
    textEl.textContent = `${hh}:${mm}:${ss} UTC`;
    if (pillEl) {
      const yyyy = now.getUTCFullYear();
      const mon = String(now.getUTCMonth() + 1).padStart(2, '0');
      const dd = String(now.getUTCDate()).padStart(2, '0');
      pillEl.title = `Current Universal Time: ${yyyy}-${mon}-${dd} ${hh}:${mm}:${ss} UTC (Daily resets & events follow UTC)`;
    }
  };

  updateUtcClock();
  if (_utcClockTimer) clearInterval(_utcClockTimer);
  _utcClockTimer = setInterval(updateUtcClock, 1000);
}

let _spaceBadgeTimer = null;
let _lastOpenDuelNavFetchAt = 0;
let _openDuelNavFetchInFlight = false;

async function maybeRefreshOpenDuelNavCount() {
  if (typeof document !== 'undefined' && document.hidden) return;
  if (_openDuelNavFetchInFlight || !supabase) return;
  const now = Date.now();
  if (now - _lastOpenDuelNavFetchAt < 300000) return; // 5-minute throttle
  const activeAppState = getAppState();
  if (!activeAppState || typeof activeAppState.isPlayerConnected !== 'function' || !activeAppState.isPlayerConnected()) return;
  const pid = ((activeAppState.state && (activeAppState.state.playerId || activeAppState.state.walletAddress)) || '').toLowerCase();
  if (!pid || pid.startsWith('0xguest')) return;
  _openDuelNavFetchInFlight = true;
  _lastOpenDuelNavFetchAt = now;
  try {
    const { data, error } = await supabase.rpc('list_polyspace_open_duels', { p_player_id: pid });
    if (!error && data && data.success && Array.isArray(data.open_duels)) {
      const joinableCnt = data.open_duels.filter(d => !d.is_mine).length;
      window._psgOpenDuelCount = joinableCnt;
      if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance) {
        window.PolySpaceGalaxy.instance.openDuelCount = joinableCnt;
      }
      updateSpaceNavBadge(false);
    }
  } catch (e) {
    // non-fatal badge poll
  } finally {
    _openDuelNavFetchInFlight = false;
  }
}

export function updateSpaceNavBadge(allowRemoteCheck = true) {
  if (typeof document === 'undefined') return;
  const navBadge = document.getElementById('space-nav-badge');
  if (!navBadge) return;

  if (allowRemoteCheck) maybeRefreshOpenDuelNavCount();

  let expeditions = window.polySpace?.state?.expeditions;
  if (!Array.isArray(expeditions)) {
    const activeAppState = getAppState();
    expeditions = activeAppState?.state?.spaceState?.expeditions;
  }
  if (!Array.isArray(expeditions)) {
    try {
      const raw = localStorage.getItem('polyspace_state');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.expeditions)) expeditions = parsed.expeditions;
      }
    } catch (e) {}
  }

  const now = Date.now();
  const readyCount = Array.isArray(expeditions)
    ? expeditions.filter(e => e && typeof e.endTime === 'number' && now >= e.endTime).length
    : 0;
  const openDuelCount = Number(
    (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance && window.PolySpaceGalaxy.instance.openDuelCount) ||
    window._psgOpenDuelCount ||
    0
  );

  if (readyCount > 0) {
    navBadge.innerText = readyCount > 9 ? '9+' : String(readyCount);
    navBadge.style.display = 'inline-flex';
    navBadge.style.background = '';
    navBadge.style.color = '';
    const duelNote = openDuelCount > 0 ? ` • ${openDuelCount} Open Arena duel${openDuelCount > 1 ? 's' : ''} waiting` : '';
    navBadge.setAttribute('title', `${readyCount} expedition${readyCount > 1 ? 's' : ''} returned to base!${duelNote}`);
  } else if (openDuelCount > 0) {
    navBadge.innerText = `⚔️${openDuelCount > 9 ? '9+' : openDuelCount}`;
    navBadge.style.display = 'inline-flex';
    navBadge.style.background = 'rgba(255, 0, 85, 0.9)';
    navBadge.style.color = '#fff';
    navBadge.setAttribute('title', `${openDuelCount} Open Arena duel${openDuelCount > 1 ? 's' : ''} waiting at Colosseum Prime!`);
  } else {
    navBadge.style.display = 'none';
  }
}

export function initSpaceNavBadgeWatcher() {
  updateSpaceNavBadge();
  if (_spaceBadgeTimer) clearInterval(_spaceBadgeTimer);
  _spaceBadgeTimer = setInterval(updateSpaceNavBadge, 5000);
}

if (typeof window !== 'undefined') {
  window.loadSitewideStats = loadSitewideStats;
  window.updateSitewideStatsUI = updateSitewideStatsUI;
  window.hydrateSitewideStatsFromCache = hydrateSitewideStatsFromCache;
  window.initHeaderUtcClock = initHeaderUtcClock;
  window.updateSpaceNavBadge = updateSpaceNavBadge;
  window.initSpaceNavBadgeWatcher = initSpaceNavBadgeWatcher;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initHeaderUtcClock();
      initSpaceNavBadgeWatcher();
    }, { once: true });
  } else {
    initHeaderUtcClock();
    initSpaceNavBadgeWatcher();
  }
}

export function updateLeaderboardPoolHeaders(settings) {
  if (!settings) return;
  const s = settings;
  const formatPool = (pool) => pool > 0 ? `Weekly Pool: ${pool.toLocaleString()} PGT` : `Weekly Pool: 0 PGT (Paused)`;

  for (const g of ARCADE_GAMES_LIST) {
    const conf = s[g.settingKey] || (g.key === 'stacker' ? s.catcher : null) || {};
    const pool = (conf.weekly_pool_pgt !== undefined) ? Number(conf.weekly_pool_pgt) : g.defaultPool;
    const el = document.getElementById(g.poolElId) || (g.fallbackPoolElId ? document.getElementById(g.fallbackPoolElId) : null);
    if (el) el.innerText = formatPool(pool);

    if (window.gameLeaderboardsState && window.gameLeaderboardsState[g.key]) {
      window.gameLeaderboardsState[g.key].pool = pool;
      if (typeof window.renderGameLeaderboard === 'function' && window.gameLeaderboardsState[g.key].data?.length > 0) {
        window.renderGameLeaderboard(g.key);
      }
    }
  }
}
