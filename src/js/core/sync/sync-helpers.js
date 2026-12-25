// Auto-split from src/js/core/db-sync.js
import { appState } from '../state.js';

export const getAppState = () => {
  try {
    if (typeof appState !== 'undefined' && appState) return appState;
  } catch (e) {}
  return (typeof window !== 'undefined' && window.appState) ? window.appState : null;
};

/** Restores daily quests from DB, trusting server streak/claim state while preserving today's local progress. */
export function restoreDailyQuestsFromDb(activeAppState, rawDbQuests) {
  const today = new Date().toISOString().split('T')[0];
  let localQ = activeAppState.state.dailyQuests;
  if (!localQ || typeof localQ !== 'object' || !localQ.date) {
    try {
      const ls = localStorage.getItem('polygame_daily_quests');
      if (ls) localQ = JSON.parse(ls);
    } catch (e) {}
  }
  localQ = localQ || {};

  const dbQ = (rawDbQuests && typeof rawDbQuests === 'object' && Object.keys(rawDbQuests).length > 0)
    ? rawDbQuests
    : null;

  // Server DB is authoritative for streak_days, last_streak_date, and streak_wheel_available
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  let authStreak = dbQ
    ? Math.max(0, parseInt(dbQ.streak_days || 0, 10))
    : Math.max(0, parseInt(localQ.streak_days || 0, 10));
  const authLastStreakDate = dbQ
    ? (dbQ.last_streak_date || '')
    : (localQ.last_streak_date || '');
  const authWheelAvailable = dbQ
    ? !!dbQ.streak_wheel_available
    : !!localQ.streak_wheel_available;
  const authTotalSpins = Math.max(
    parseInt((dbQ && dbQ.total_streak_spins) || 0, 10),
    parseInt((localQ && localQ.total_streak_spins) || 0, 10)
  );
  const authBestStreak = Math.max(
    parseInt((dbQ && dbQ.best_streak) || 0, 10),
    parseInt((localQ && localQ.best_streak) || 0, 10),
    authStreak
  );

  if (dbQ && dbQ.date !== today && authLastStreakDate !== yesterday && authLastStreakDate !== today) {
    authStreak = 0;
  }

  if (dbQ && dbQ.date === today && localQ.date === today) {
    activeAppState.state.dailyQuests = {
      date: today,
      games: Math.max(dbQ.games || 0, localQ.games || 0),
      mining: Math.max(dbQ.mining || 0, localQ.mining || 0),
      wins: Math.max(dbQ.wins || 0, localQ.wins || 0),
      games_claimed: !!dbQ.games_claimed,
      mining_claimed: !!dbQ.mining_claimed,
      wins_claimed: !!dbQ.wins_claimed,
      master_claimed: !!dbQ.master_claimed,
      streak_days: authStreak,
      last_streak_date: authLastStreakDate,
      streak_wheel_available: authWheelAvailable,
      total_streak_spins: authTotalSpins,
      best_streak: authBestStreak
    };
  } else if (dbQ && dbQ.date === today) {
    activeAppState.state.dailyQuests = {
      ...dbQ,
      streak_days: authStreak,
      last_streak_date: authLastStreakDate,
      streak_wheel_available: authWheelAvailable,
      total_streak_spins: authTotalSpins,
      best_streak: authBestStreak
    };
  } else if (localQ.date === today) {
    activeAppState.state.dailyQuests = {
      date: today,
      games: localQ.games || 0,
      mining: localQ.mining || 0,
      wins: localQ.wins || 0,
      games_claimed: false,
      mining_claimed: false,
      wins_claimed: false,
      master_claimed: false,
      streak_days: authStreak,
      last_streak_date: authLastStreakDate,
      streak_wheel_available: authWheelAvailable,
      total_streak_spins: authTotalSpins,
      best_streak: authBestStreak
    };
  } else {
    activeAppState.state.dailyQuests = {
      date: today,
      games: 0,
      mining: 0,
      wins: 0,
      games_claimed: false,
      mining_claimed: false,
      wins_claimed: false,
      master_claimed: false,
      streak_days: authStreak,
      last_streak_date: authLastStreakDate,
      streak_wheel_available: authWheelAvailable,
      total_streak_spins: authTotalSpins,
      best_streak: authBestStreak
    };
  }

  try {
    localStorage.setItem('polygame_daily_quests', JSON.stringify(activeAppState.state.dailyQuests));
  } catch (e) {}

  if (typeof window.syncDailyQuests === 'function') {
    window.syncDailyQuests(true);
  }
  if (window.renderDailyQuestsUI) {
    window.renderDailyQuestsUI();
  }
}

// --- Strict Web3 Address Validation & Shortening Helpers ---

export function isValidEthereumAddress(address) {
  if (!address || typeof address !== 'string') return false;
  const cleanAddr = address.trim().toLowerCase();
  return /^0x[a-fA-F0-9]{40}$/.test(cleanAddr) && !cleanAddr.startsWith('0xpgt') && !cleanAddr.startsWith('0xg');
}
window.isValidEthereumAddress = isValidEthereumAddress;

export function formatShortAddress(address) {
  if (!address) return 'None';
  const lower = address.toLowerCase();
  if (lower.startsWith('0xpgt') || lower.startsWith('0xg')) return 'Google User';
  if (address.length >= 42) {
    return address.substring(0, 6) + '...' + address.substring(address.length - 4);
  }
  return address;
}
window.formatShortAddress = formatShortAddress;

// --- Lightweight Landing ?ref=... Campaign Tracking & Immediate URL Cleanup ---
export function maybeAutoLaunchWelcomeWheel(activeAppState, userRow = null, isBrandNewSignup = false) {
  if (typeof window === 'undefined' || !activeAppState || !activeAppState.state) return;
  try {
    if (typeof activeAppState.isPlayerConnected === 'function' && !activeAppState.isPlayerConnected()) return;
    const pid = (activeAppState.state.playerId || userRow?.player_id || '').toLowerCase();
    const bonusSpins = Math.max(0, parseInt(
      userRow && userRow.bonus_wheel_spins !== undefined ? userRow.bonus_wheel_spins : (activeAppState.state.bonusWheelSpins || 0),
      10
    ));
    if (!pid || bonusSpins <= 0) return;

    const totalSpins = parseInt(userRow?.daily_quests?.total_streak_spins || activeAppState.state.dailyQuests?.total_streak_spins || 0, 10);
    const createdMs = userRow?.created_at ? new Date(userRow.created_at).getTime() : 0;
    const isFreshAccount = isBrandNewSignup || (createdMs > 0 && (Date.now() - createdMs) < 10 * 60 * 1000 && totalSpins === 0);
    if (!isFreshAccount) return;

    const promptKey = `pg_welcome_wheel_prompted_${pid}`;
    try {
      if (sessionStorage.getItem(promptKey)) return;
      sessionStorage.setItem(promptKey, '1');
    } catch (_) {}

    setTimeout(() => {
      try {
        if (typeof window.openStreakWheelModal === 'function') {
          window.openStreakWheelModal();
        }
      } catch (_) {}
    }, 850);
  } catch (e) {}
}
