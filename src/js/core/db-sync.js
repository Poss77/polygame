import { ARCADE_GAMES_LIST, getFeaturedWeeklyGame } from './games-registry.js';
import { supabase, ADMIN_WALLET_ADDRESS, BURN_RECEIVER_ADDRESS, web3Provider, realSigner, setWeb3Provider, setRealSigner, APP_VERSION } from './config.js';
import { sfx } from './audio.js';
import { appState, PolyState } from './state.js';
import { closeModal, triggerToast, connectWeb3, escapeHtml, getDirectPolygonPGTBalance } from './ui.js';
import { normalizeRelicsObject, mergeRelicsObjects, countRelicsBySeason } from '../features/relics.js';
import { hasValidWeb3Session, clearWeb3Session, executeAuthenticatedRpc, ensureValidSupabaseSession } from './auth-web3.js';
export { executeAuthenticatedRpc };

const getAppState = () => {
  try {
    if (typeof appState !== 'undefined' && appState) return appState;
  } catch (e) {}
  return (typeof window !== 'undefined' && window.appState) ? window.appState : null;
};

/** Restores daily quests from DB, trusting server streak/claim state while preserving today's local progress. */
function restoreDailyQuestsFromDb(activeAppState, rawDbQuests) {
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

// --- Unauthenticated Guest Visit Tracker ---
export async function trackGuestVisit() {
  if (typeof window !== 'undefined' && typeof window.isAnyArcadeGamePlaying === 'function' && window.isAnyArcadeGamePlaying()) return;
  const activeState = getAppState();
  if (!supabase || (activeState && activeState.isPlayerConnected())) return;
  try {
    const visited = localStorage.getItem('polygame_guest_visit_logged');
    if (!visited) {
      const { data } = await supabase.rpc('record_guest_visit');
      if (data && (data.success || data.guest_visitors !== undefined)) {
        localStorage.setItem('polygame_guest_visit_logged', new Date().toISOString());
      }
    }
  } catch (e) {
    if (window.POLY_DEBUG) console.warn("Guest visit tracking skipped:", e);
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(trackGuestVisit, 2000));
  } else {
    setTimeout(trackGuestVisit, 2000);
  }
}

// Helper to merge NFTs while preserving multiple quantities for consumable VIP passes
export function mergeNftLists(existingList = [], chainList = []) {
  const existing = Array.isArray(existingList) ? existingList : [];
  const chain = Array.isArray(chainList) ? chainList : [];
  if (chain.length === 0) return [...existing];
  
  const isVipPass = id => id && id.startsWith('nft_vip_pass');
  const nonVipExisting = existing.filter(id => !isVipPass(id));
  const nonVipChain = chain.filter(id => !isVipPass(id));
  const mergedNonVip = Array.from(new Set([...nonVipExisting, ...nonVipChain]));

  const chainVips = chain.filter(isVipPass);
  const existingVips = existing.filter(isVipPass);
  const mergedVips = [];
  ['nft_vip_pass', 'nft_vip_pass_yearly'].forEach(vType => {
    const cCount = chainVips.filter(id => id === vType).length;
    const eCount = existingVips.filter(id => id === vType).length;
    const maxCount = Math.max(cCount, eCount);
    for (let i = 0; i < maxCount; i++) mergedVips.push(vType);
  });

  return [...mergedNonVip, ...mergedVips];
}

// --- DB Sync: Load or Merge user profile from Supabase ---

export async function syncProfileWithDb(address, pgtBalance, flrBalance, maticBalance, chainNfts, silent = false) {
    if (!address) return;

    let activeAppState = getAppState();
    if (!activeAppState || !activeAppState.state) {
      const StateClass = (typeof PolyState !== 'undefined') ? PolyState : (typeof window !== 'undefined' ? window.PolyState : null);
      if (StateClass) {
        window.appState = new StateClass();
        activeAppState = window.appState;
      }
    }
    if (!activeAppState || !activeAppState.state) {
      console.error("[syncProfileWithDb] Unable to resolve valid PolyState instance.");
      return;
    }

    if (activeAppState._dbSaveTimer) {
      clearTimeout(activeAppState._dbSaveTimer);
      activeAppState._dbSaveTimer = null;
    }
    activeAppState.isSyncingWithDB = true;
    
    const currentState = activeAppState.state || {};
    const normalizedAddress = (address || '').toLowerCase();
    const isEVMAddress = normalizedAddress && !normalizedAddress.startsWith('0xpgt') && !normalizedAddress.startsWith('0xg');

    // 1. Resolve active Supabase auth user (Google / Email)
    let activeUserId = currentState.authUserId || null;
    if (!activeUserId && supabase && supabase.auth) {
      try {
        const { data: sData } = await supabase.auth.getSession();
        if (sData?.session?.user?.id) {
          activeUserId = sData.session.user.id;
          activeAppState.state.authUserId = activeUserId;
          if (sData.session.user.email) activeAppState.state.authUserEmail = sData.session.user.email;
        }
      } catch (e) {}
    }

    // 1b. Cryptographic Security Shield: Reject unauthenticated EVM wallet queries
    if (isEVMAddress && !activeUserId && !hasValidWeb3Session(normalizedAddress)) {
      console.warn(`[syncProfileWithDb] Security Shield: Refusing to load EVM wallet ${normalizedAddress} without verified 7-day cryptographic signature.`);
      activeAppState.isSyncingWithDB = false;
      return;
    }


    // 2. Early Security Pre-Check & Validation (Prevents ANY local state corruption or cross-wallet bleeding)
    if (activeUserId && isEVMAddress) {
      try {
        const { data: profileRows } = await supabase
          .from('users')
          .select('*')
          .or(`user_id.eq.${activeUserId},web3_auth_id.eq.${activeUserId}`)
          .order('created_at', { ascending: true })
          .limit(1);
        const userProfile = (Array.isArray(profileRows) && profileRows.length > 0) ? profileRows[0] : null;

        if (userProfile) {
          // Check A: Permanent Wallet Lock
          if (userProfile.linked_wallet_address && userProfile.linked_wallet_address.trim() !== '') {
            const currentLinked = userProfile.linked_wallet_address.toLowerCase();
            if (currentLinked !== normalizedAddress) {
              console.warn(`[syncProfileWithDb] Permanent Wallet Lock: account is permanently linked to ${currentLinked}`);
              if (!silent && window.triggerToast) {
                window.triggerToast(`⚠️ Permanent Wallet Lock: This account is permanently linked to ${formatShortAddress(currentLinked)}. Disconnected external wallet ${formatShortAddress(normalizedAddress)}.`, 'warning');
              }
              setWeb3Provider(null);
              setRealSigner(null);

              // Revert and enforce canonical database user profile state
              activeAppState.state.linkedWalletAddress = userProfile.linked_wallet_address;
              activeAppState.state.walletAddress = userProfile.player_id || activeAppState.state.playerId;
              activeAppState.state.walletConnected = false;
              activeAppState.state.walletProvider = (activeAppState.state.authUserId || activeAppState.state.authUserEmail) ? 'google' : 'guest';
              if (typeof activeAppState.save === 'function') activeAppState.save();
              if (typeof activeAppState.syncUI === 'function') activeAppState.syncUI();
              if (typeof window.syncProfileView === 'function') window.syncProfileView();

              activeAppState.isSyncingWithDB = false;
              if (typeof closeModal === 'function') closeModal('wallet');
              if (typeof resetWalletModalUI === 'function') resetWalletModalUI();
              return;
            }
          }

          // Check B: Is incoming wallet already registered in DB under another account?
          const { data: conflictRows } = await supabase
            .from('users')
            .select('user_id, player_id, linked_wallet_address')
            .or(`player_id.ilike.${normalizedAddress},linked_wallet_address.ilike.${normalizedAddress}`)
            .order('created_at', { ascending: true })
            .limit(1);
          const conflictUser = (Array.isArray(conflictRows) && conflictRows.length > 0) ? conflictRows[0] : null;

          if (conflictUser && conflictUser.user_id && conflictUser.user_id !== activeUserId && conflictUser.player_id !== userProfile.player_id) {
            console.warn(`[syncProfileWithDb] Connection Rejected: Address ${normalizedAddress} is already registered to a separate account (user_id: ${conflictUser.user_id || 'standalone'})`);
            if (!silent && window.triggerToast) {
              window.triggerToast(`⚠️ Linking Blocked: Wallet address ${formatShortAddress(address)} is already registered to another account in the database.`, 'error');
            }
            setWeb3Provider(null);
            setRealSigner(null);

            // Revert and enforce canonical database user profile state
            activeAppState.state.linkedWalletAddress = userProfile.linked_wallet_address || '';
            activeAppState.state.walletAddress = userProfile.player_id || activeAppState.state.playerId;
            activeAppState.state.walletConnected = false;
            activeAppState.state.walletProvider = (activeAppState.state.authUserId || activeAppState.state.authUserEmail) ? 'google' : 'guest';
            if (typeof activeAppState.save === 'function') activeAppState.save();
            if (typeof activeAppState.syncUI === 'function') activeAppState.syncUI();
            if (typeof window.syncProfileView === 'function') window.syncProfileView();

            activeAppState.isSyncingWithDB = false;
            if (typeof closeModal === 'function') closeModal('wallet');
            if (typeof resetWalletModalUI === 'function') resetWalletModalUI();
            return;
          }

          // Check C: If user did not have a linked wallet yet and incoming wallet is clean, link it
          if (!userProfile.linked_wallet_address || userProfile.linked_wallet_address.trim() === '') {
            await supabase
              .from('users')
              .update({ linked_wallet_address: normalizedAddress, updated_at: new Date().toISOString() })
              .eq('user_id', activeUserId);
            userProfile.linked_wallet_address = normalizedAddress;
          }
        }
      } catch (preCheckErr) {
        console.error("[syncProfileWithDb] Pre-validation check error:", preCheckErr);
      }
    } else if (!activeUserId) {
      // Direct Web3 account switch check
      const activeAddress = (currentState.linkedWalletAddress || currentState.walletAddress || currentState.playerId || '').toLowerCase();
      if (activeAddress && normalizedAddress && activeAddress !== normalizedAddress && !activeAddress.startsWith('0xguest') && !activeAddress.startsWith('0xpgt') && !activeAddress.startsWith('0xg')) {
        if (window.POLY_DEBUG) console.log(`[syncProfileWithDb] Web3 Account switch detected (${activeAddress} -> ${normalizedAddress}). Resetting local state.`);
        if (typeof activeAppState.resetToDefault === 'function') {
          activeAppState.resetToDefault(normalizedAddress);
        } else if (activeAppState.defaultState) {
          activeAppState.state = JSON.parse(JSON.stringify(activeAppState.defaultState));
          activeAppState.state.walletAddress = normalizedAddress;
          activeAppState.state.linkedWalletAddress = normalizedAddress;
        }
      }
    }

    let dbUserRecord = null;

    if (supabase) {
      if (!silent) triggerToast("Syncing Database Profile...", "success");
      
      let query = supabase.from('users').select('*');
      if (activeUserId) {
        query = query.or(`user_id.eq.${activeUserId},web3_auth_id.eq.${activeUserId},linked_wallet_address.ilike.${normalizedAddress},player_id.ilike.${normalizedAddress}`);
      } else {
        query = query.or(`player_id.ilike.${normalizedAddress},linked_wallet_address.ilike.${normalizedAddress}`);
      }
      // Always order by created_at ASC and limit(1) to guarantee picking the oldest authoritative account
      // and permanently eliminate PostgREST PGRST116 multiple-row coercion errors.
      query = query.order('created_at', { ascending: true }).limit(1);
      
      let { data: rows, error } = await query;
      let data = (Array.isArray(rows) && rows.length > 0) ? rows[0] : (rows && !Array.isArray(rows) ? rows : null);

      if ((!data || error) && isEVMAddress) {
        console.warn("Primary user profile query fallback by player_id / linked_wallet_address:", error);
        const { data: fbRows } = await supabase.from('users').select('*')
          .or(`player_id.ilike.${normalizedAddress},linked_wallet_address.ilike.${normalizedAddress}`)
          .order('created_at', { ascending: true })
          .limit(1);
        if (Array.isArray(fbRows) && fbRows.length > 0) {
          data = fbRows[0];
          error = null;
        }
      }

      if (data && !error) {
        // Security Shield 2A: Google account protection
        // Allow loading if caller is authenticated as this Google user OR has cryptographically verified ownership of the linked Web3 wallet
        const isLinkedWalletVerified = isEVMAddress && 
          hasValidWeb3Session(normalizedAddress) && 
          ((data.linked_wallet_address && data.linked_wallet_address.toLowerCase() === normalizedAddress) ||
           (data.player_id && data.player_id.toLowerCase() === normalizedAddress));

        if (data.user_id && data.user_id !== activeUserId && !isLinkedWalletVerified) {
          console.warn(`[syncProfileWithDb] Security Shield: Blocked attempt to load Google account (${data.user_id}) without matching active Google OAuth session or verified linked Web3 wallet.`);
          activeAppState.isSyncingWithDB = false;
          return;
        }

        // Security Shield 2B: Web3 wallet protection (cannot be loaded without verified 7-day signature)
        const targetEvm = (data.linked_wallet_address || (isEVMAddress ? normalizedAddress : null) || '').toLowerCase();
        if (targetEvm && !data.user_id && !hasValidWeb3Session(targetEvm)) {
          console.warn(`[syncProfileWithDb] Security Shield: Blocked attempt to load Web3 account (${targetEvm}) without verified 7-day cryptographic signature.`);
          activeAppState.isSyncingWithDB = false;
          return;
        }

        // Security Shield 2C: Auto-bind legacy unlinked or hybrid profiles to verified Supabase Web3 session
        if (activeUserId && isEVMAddress && (!data.user_id || data.web3_auth_id !== activeUserId)) {
          try {
            await supabase.rpc('bind_web3_user_session', { p_wallet: normalizedAddress });
            data.web3_auth_id = activeUserId;
            if (window.POLY_DEBUG) console.log(`[syncProfileWithDb] Successfully bound profile to verified Supabase Web3 user_id: ${activeUserId}`);
          } catch (bindErr) {
            console.warn('[syncProfileWithDb] bind_web3_user_session notice:', bindErr);
          }
        }

        dbUserRecord = data;
        // Bind primary database player_id and user credentials
        const canonicalId = (data.player_id || '').toLowerCase();
        if (canonicalId) {
          activeAppState.state.playerId = canonicalId;
          activeAppState.state.walletAddress = canonicalId;
        }
        if (data.linked_wallet_address) {
          activeAppState.state.linkedWalletAddress = data.linked_wallet_address.toLowerCase();
        } else if (normalizedAddress && normalizedAddress !== canonicalId && isEVMAddress) {
          activeAppState.state.linkedWalletAddress = normalizedAddress;
        }
        if (activeUserId) {
          activeAppState.state.authUserId = activeUserId;
        } else {
          activeAppState.state.authUserId = null;
        }
        if (data.web3_auth_id) activeAppState.state.web3AuthId = data.web3_auth_id;
        if (data.email) activeAppState.state.authUserEmail = data.email;

        // User exists in DB, merge DB state into local guest state (DB wins)
        if (window.POLY_DEBUG) console.log("Found existing profile in DB:", data);
        activeAppState.state.vipUntil = data.vip_until || null;
        activeAppState.state.vipLevel = Number(data.vip_level != null ? data.vip_level : (data.vip_until ? 2 : 0));
        activeAppState.state.createdAt = data.created_at || null;
        if (data.username) {
          activeAppState.state.username = data.username;
          localStorage.setItem(`polygame_username_${normalizedAddress}`, data.username);
        } else {
          const localSaved = localStorage.getItem(`polygame_username_${normalizedAddress}`);
          if (localSaved) activeAppState.state.username = localSaved;
        }
        activeAppState.state.isAmbassador = !!data.is_ambassador;
        activeAppState.state.dexLiquidityUsd = parseFloat(data.dex_liquidity_usd || 0);
        if (data.dex_liquidity_usd > 0 && !activeAppState.state.liquidityUsdAmount) {
          activeAppState.state.liquidityUsdAmount = parseFloat(data.dex_liquidity_usd);
        }
        activeAppState.state.isBanned = !!data.is_banned;
        activeAppState.state.balancePgt = data.balance_pgt || 0;
        activeAppState.state.totalClaims = data.total_claims || 0;
        activeAppState.state.totalArcadePlays = parseInt(data.total_arcade_plays || 0, 10);
        const rawLastClaim = data.last_faucet_claim || data.last_claim_time;
        activeAppState.state.lastClaimTime = rawLastClaim ? new Date(rawLastClaim).getTime() : null;
        activeAppState.state.claimStreak = data.faucet_streak !== undefined ? data.faucet_streak : (data.claim_streak || 0);
        activeAppState.state.unclaimedVipFaucetPol = parseFloat(data.unclaimed_vip_faucet_pol || 0);
        activeAppState.state.totalVipFaucetPol = parseFloat(data.total_vip_faucet_pol || 0);
        const rawLastVipClaim = data.last_vip_faucet_claim;
        activeAppState.state.lastVipFaucetClaim = rawLastVipClaim ? new Date(rawLastVipClaim).getTime() : null;
        activeAppState.state.vipFaucetStreak = parseInt(data.vip_faucet_streak || 0, 10);
        // Load persistent local cache for career all-time high scores
        const savedAlltimeKey = `polygame_alltime_scores_${(canonicalId || normalizedAddress || '').toLowerCase()}`;
        let cachedAlltime = {};
        try { cachedAlltime = JSON.parse(localStorage.getItem(savedAlltimeKey) || '{}'); } catch (e) {}

        const prevAlltimeGame = activeAppState.state.alltimeGameHighScore || cachedAlltime.game || 0;
        const prevAlltimeInv = activeAppState.state.alltimeInvadersHighScore || cachedAlltime.invaders || 0;
        const prevAlltimeDrift = activeAppState.state.alltimeDriftHighScore || cachedAlltime.drift || 0;
        const prevAlltimeStack = Math.max(activeAppState.state.alltimeStackerHighScore || 0, activeAppState.state.alltimeCatcherHighScore || 0, cachedAlltime.stacker || 0, cachedAlltime.catcher || 0);
        const prevAlltimeSkeet = activeAppState.state.alltimeSkeetHighScore || cachedAlltime.skeet || 0;
        const prevAlltimeRunner = activeAppState.state.alltimeRunnerHighScore || cachedAlltime.runner || 0;
        const prevAlltimeQ2048 = activeAppState.state.alltimeQ2048HighScore || cachedAlltime.q2048 || 0;
        const prevAlltimeTetris = activeAppState.state.alltimeTetrisHighScore || cachedAlltime.tetris || 0;
        const prevAlltimeBubble = activeAppState.state.alltimeBubbleHighScore || cachedAlltime.bubble || 0;

        activeAppState.state.gameHighScore = parseInt(data.game_highscore || 0, 10);
        activeAppState.state.invadersHighScore = parseInt(data.invaders_highscore || 0, 10);
        activeAppState.state.driftHighScore = parseInt(data.drift_highscore || 0, 10);
        const stackHigh = parseInt(data.stacker_highscore || 0, 10);
        activeAppState.state.stackerHighScore = stackHigh;
        activeAppState.state.catcherHighScore = stackHigh;
        activeAppState.state.skeetHighScore = parseInt(data.skeet_highscore || 0, 10);
        activeAppState.state.defenseHighScore = parseInt(data.defense_highscore || 0, 10);
        activeAppState.state.runnerHighScore = parseInt(data.runner_highscore || 0, 10);
        activeAppState.state.q2048HighScore = parseInt(data.q2048_highscore || 0, 10);
        activeAppState.state.tetrisHighScore = parseInt(data.tetris_highscore || 0, 10);
        activeAppState.state.bubbleHighScore = parseInt(data.bubble_highscore || 0, 10);

        // Strictly preserve MAX between DB all-time, current weekly, and existing memory/local cache
        const dbAllGame = parseInt(data.alltime_game_highscore || 0, 10);
        const dbAllInv = parseInt(data.alltime_invaders_highscore || 0, 10);
        const dbAllDrift = parseInt(data.alltime_drift_highscore || 0, 10);
        const dbAllStack = parseInt(data.alltime_stacker_highscore || 0, 10);
        const dbAllSkeet = parseInt(data.alltime_skeet_highscore || 0, 10);
        const dbAllDefense = parseInt(data.defense_alltime_best || 0, 10);
        const dbAllRunner = parseInt(data.alltime_runner_highscore || 0, 10);
        const dbAllQ2048 = parseInt(data.alltime_q2048_highscore || 0, 10);
        const dbAllTetris = parseInt(data.alltime_tetris_highscore || 0, 10);
        const dbAllBubble = parseInt(data.alltime_bubble_highscore || 0, 10);
        const prevAlltimeDefense = parseInt(activeAppState.state.alltimeDefenseHighScore || 0, 10);

        activeAppState.state.alltimeGameHighScore = Math.max(prevAlltimeGame, dbAllGame, activeAppState.state.gameHighScore);
        activeAppState.state.alltimeInvadersHighScore = Math.max(prevAlltimeInv, dbAllInv, activeAppState.state.invadersHighScore);
        activeAppState.state.alltimeDriftHighScore = Math.max(prevAlltimeDrift, dbAllDrift, activeAppState.state.driftHighScore);
        activeAppState.state.alltimeStackerHighScore = Math.max(prevAlltimeStack, dbAllStack, stackHigh);
        activeAppState.state.alltimeCatcherHighScore = Math.max(prevAlltimeStack, dbAllStack, stackHigh);
        activeAppState.state.alltimeSkeetHighScore = Math.max(prevAlltimeSkeet, dbAllSkeet, activeAppState.state.skeetHighScore);
        activeAppState.state.alltimeDefenseHighScore = Math.max(prevAlltimeDefense, dbAllDefense, activeAppState.state.defenseHighScore);
        activeAppState.state.alltimeRunnerHighScore = Math.max(prevAlltimeRunner, dbAllRunner, activeAppState.state.runnerHighScore);
        activeAppState.state.alltimeQ2048HighScore = Math.max(prevAlltimeQ2048, dbAllQ2048, activeAppState.state.q2048HighScore);
        activeAppState.state.alltimeTetrisHighScore = Math.max(prevAlltimeTetris, dbAllTetris, activeAppState.state.tetrisHighScore);
        activeAppState.state.alltimeBubbleHighScore = Math.max(prevAlltimeBubble, dbAllBubble, activeAppState.state.bubbleHighScore);

        // Auto-recover career best from tournament archive history if all-time is currently 0
        if (activeAppState.state.alltimeStackerHighScore === 0 && canonicalId) {
          try {
            const { data: hist } = await supabase.from('weekly_leaderboard_history')
              .select('best_score')
              .or(`player_id.ilike.${canonicalId},wallet_address.ilike.${normalizedAddress}`)
              .in('game_type', ['stacker', 'catcher'])
              .order('best_score', { ascending: false })
              .limit(1);
            if (hist && hist.length > 0 && hist[0].best_score > 0) {
              const recovered = Number(hist[0].best_score);
              activeAppState.state.alltimeStackerHighScore = recovered;
              activeAppState.state.alltimeCatcherHighScore = recovered;
            }
          } catch (e) {}
        }

        // Persist updated career bests to local storage
        try {
          localStorage.setItem(savedAlltimeKey, JSON.stringify({
            game: activeAppState.state.alltimeGameHighScore,
            invaders: activeAppState.state.alltimeInvadersHighScore,
            drift: activeAppState.state.alltimeDriftHighScore,
            stacker: activeAppState.state.alltimeStackerHighScore,
            catcher: activeAppState.state.alltimeCatcherHighScore
          }));
        } catch (e) {}
        
        // Keep app_version fresh in database for authenticated login (only PATCH when version differs)
        const targetVersion = APP_VERSION ? `v${APP_VERSION}` : 'v1.5.033';
        if (activeUserId && data.app_version !== targetVersion && canonicalId) {
          data.app_version = targetVersion;
          try {
            supabase.from('users').update({ app_version: targetVersion }).eq('player_id', canonicalId).then(() => {});
          } catch (e) {}
        }

        // Fetch stakes strictly for the verified player_id / canonical identity
        const targetStakeId = canonicalId || data.linked_wallet_address || (activeUserId ? (data.player_id || '') : normalizedAddress);
        let stakesData = [];
        if (targetStakeId) {
          const { data: sData, error: sErr } = await supabase.rpc('get_user_stakes', { p_wallet: targetStakeId });
          if (sData && sData.success) {
            stakesData = sData.stakes;
          } else if (data.stakes) {
            stakesData = data.stakes;
          }
        }
        
        // Sourced strictly from DB record for existing users (prevents cross-account local state bleeding)
        const dbOwned = Array.isArray(data.owned_nfts) ? data.owned_nfts : [];
        if (dbOwned.length >= (activeAppState.state.ownedNfts || []).length || (activeAppState.state.ownedNfts || []).length === 0) {
          activeAppState.state.ownedNfts = [...dbOwned];
        }
        activeAppState.state.crateNfts = data.crate_nfts || [];
        activeAppState.state.stakes = stakesData;
        activeAppState.state.totalStakingYield = data.total_staking_yield || 0;

        // Non-destructive activity merge: keep local recent actions and merge with DB records
        const dbActivities = Array.isArray(data.activities) ? data.activities : [];
        const localActivities = Array.isArray(activeAppState.state.activities) ? activeAppState.state.activities : [];
        const mergedActivities = [...localActivities];
        dbActivities.forEach(dbAct => {
          if (!dbAct || typeof dbAct !== 'object') return;
          const exists = mergedActivities.some(locAct => 
            locAct.action === dbAct.action && locAct.time === dbAct.time && locAct.reward === dbAct.reward
          );
          if (!exists) {
            mergedActivities.push(dbAct);
          }
        });
        activeAppState.state.activities = mergedActivities.slice(0, 20);

        activeAppState.state.referralsList = data.referrals_list || [];
        activeAppState.state.relics = mergeRelicsObjects(data.relics, activeAppState.state.relics);
        if (typeof activeAppState.save === 'function') activeAppState.save();
        if (typeof window.hydrateAndRenderRelicsVault === 'function') {
          window.hydrateAndRenderRelicsVault();
        } else if (typeof window.renderRelicsVault === 'function') {
          window.renderRelicsVault();
        }
        if (typeof window.syncProfileView === 'function') window.syncProfileView();

        // PolySpace state sourced strictly from DB record for existing users (prevents cross-account state bleeding)
        const defaultSpace = {
          warpLevel: 1,
          laserLevel: 1,
          cargoLevel: 1,
          shieldLevel: 1,
          turretLevel: 1,
          fleetPower: 100,
          iron: 50,
          titanium: 10,
          quantum: 0,
          pgtOre: 0,
          expeditions: [],
          missionLogs: [],
          pokesToday: 0,
          lastPokeDate: null,
          lastRaidDate: null,
          lastOpDate: null,
          raidsWon: 0,
          mineralsMinedTotal: 0,
          pgtMinedTotal: 0
        };

        if (data.space_state && typeof data.space_state === 'object' && Object.keys(data.space_state).length > 0) {
          activeAppState.state.spaceState = { ...defaultSpace, ...data.space_state };
        } else {
          activeAppState.state.spaceState = { ...defaultSpace };
        }
        activeAppState._spaceStateLoaded = true;
        try {
          localStorage.setItem('polyspace_state', JSON.stringify(activeAppState.state.spaceState));
        } catch (_) {}

        // Restore Equipped Starship from dedicated equipped_starship column (with space_state fallback)
        const shipObj = data.equipped_starship || (data.space_state && data.space_state.equippedStarship);
        if (shipObj && typeof shipObj === 'object' && Object.keys(shipObj).length > 0 && !shipObj.isDemo && shipObj.tokenId && shipObj.tokenId > 0 && !String(shipObj.name || '').toLowerCase().includes('demo')) {
          activeAppState.state.equippedStarship = shipObj;
          if (activeAppState.isUserAuthenticated()) {
            try {
              localStorage.setItem('polygame_equipped_starship', JSON.stringify(shipObj));
            } catch (e) {}
          }
        } else {
          activeAppState.state.equippedStarship = null;
          try {
            localStorage.removeItem('polygame_equipped_starship');
          } catch (e) {}
        }

        // Restore starship fleet across devices if available in space_state
        if (data.space_state && Array.isArray(data.space_state.starshipFleet) && data.space_state.starshipFleet.length > 0) {
          const validFleet = data.space_state.starshipFleet.filter(s => s && !s.isDemo && s.tokenId && s.tokenId > 0 && !String(s.name || '').toLowerCase().includes('demo'));
          if (validFleet.length > 0) {
            try {
              localStorage.setItem('polygame_user_fleet', JSON.stringify(validFleet));
            } catch (e) {}
          }
        }

        // Background on-chain fleet query if user has linked wallet
        const targetWallet = data.linked_wallet_address || activeAppState.getActiveWeb3Address();
        if (targetWallet && !targetWallet.startsWith('0xpgt') && !targetWallet.startsWith('0xg')) {
          if (typeof window !== 'undefined' && window.PolyHangar && typeof window.PolyHangar.syncFleetFromChain === 'function') {
            setTimeout(() => {
              window.PolyHangar.syncFleetFromChain(targetWallet, false);
            }, 600);
          }
        }

        activeAppState.state.bonusWheelSpins = Math.max(0, parseInt(data.bonus_wheel_spins || 0, 10));
        restoreDailyQuestsFromDb(activeAppState, data.daily_quests);
        maybeAutoLaunchWelcomeWheel(activeAppState, data, false);

        if (window.polySpace && typeof window.polySpace.loadSpaceState === 'function') {
          window.polySpace.loadSpaceState();
          if (typeof window.polySpace.updateUI === 'function') {
            window.polySpace.updateUI();
          }
        }
        updateSpaceNavBadge();

        activeAppState.state.equippedNft = data.equipped_nft;
        activeAppState.state.stakedBalancePgt = data.staked_balance_pgt || 0;
        activeAppState.state.referralsCount = data.referrals_count || 0;
        activeAppState.state.referralsL1 = data.referrals_l1 || 0;
        activeAppState.state.referralsL2 = data.referrals_l2 || 0;
        activeAppState.state.referralsL3 = data.referrals_l3 || 0;
        activeAppState.state.referralsL4 = data.referrals_l4 || 0;
        activeAppState.state.totalReferralCommission = data.total_referral_commission || 0;
        activeAppState.state.unclaimedReferralPgt = data.unclaimed_referral_pgt || 0;
        
        let validRefCode = data.referral_code;
        if (!validRefCode || validRefCode.trim() === '' || validRefCode === 'EMPTY') {
          validRefCode = Math.random().toString(16).substring(2, 10);
          data.referral_code = validRefCode;
          if (activeUserId) {
            try {
              supabase.from('users').update({ referral_code: validRefCode }).eq('user_id', activeUserId).then(() => {});
            } catch (e) {}
          }
        }
        activeAppState.state.referralCode = validRefCode;
      } else {
        const isWeb3Address = normalizedAddress && !normalizedAddress.startsWith('0xpgt') && !normalizedAddress.startsWith('0xg');
        if (!currentState.authUserId) {
          if (window.POLY_DEBUG) console.log("Unauthenticated player: skipping Supabase database row creation. Authentication required.");
          activeAppState.isSyncingWithDB = false;
          return;
        }

        // Hard Anti-Duplicate Guard: verify no record already exists for this wallet before initializing new row
        if (isWeb3Address) {
          const { data: existingCheck } = await supabase.from('users')
            .select('player_id, linked_wallet_address')
            .or(`player_id.ilike.${normalizedAddress},linked_wallet_address.ilike.${normalizedAddress}`)
            .order('created_at', { ascending: true })
            .limit(1);
          if (Array.isArray(existingCheck) && existingCheck.length > 0) {
            console.warn("[syncProfileWithDb] Existing profile already detected in database. Aborting duplicate account creation.");
            activeAppState.isSyncingWithDB = false;
            return;
          }
        }

        // New registered user (Web3 or Google): Create initial user record in Supabase
        if (window.POLY_DEBUG) console.log("No DB profile found. Initializing fresh 0.0 balance user record in Supabase for:", normalizedAddress);

        // Security: Never inherit browser / guest balance or stats for account creation. Everything starts strictly at 0.
        activeAppState.state.balancePgt = 0.0;
        activeAppState.state.stakedBalancePgt = 0.0;
        activeAppState.state.totalClaims = 0;
        activeAppState.state.claimStreak = 0;
        activeAppState.state.lastClaimTime = null;
        activeAppState.state.gameHighScore = 0;
        activeAppState.state.invadersHighScore = 0;
        activeAppState.state.driftHighScore = 0;
        activeAppState.state.ownedNfts = [];
        activeAppState.state.crateNfts = [];
        activeAppState.state.stakes = [];
        activeAppState.state.totalStakingYield = 0.0;
        activeAppState.state.activities = [];
        activeAppState.state.referralsCount = 0;
        activeAppState.state.referralsL1 = 0;
        activeAppState.state.referralsL2 = 0;
        activeAppState.state.referralsL3 = 0;
        activeAppState.state.referralsL4 = 0;
        activeAppState.state.totalReferralCommission = 0.0;
        activeAppState.state.unclaimedReferralPgt = 0.0;

        try {
          const isWeb3Address = normalizedAddress && !normalizedAddress.startsWith('0xpgt') && !normalizedAddress.startsWith('0xg');
          const generatedPlayerId = ('0xpgt' + Math.random().toString(16).substring(2, 10)).toLowerCase();
          const internalId = isWeb3Address ? generatedPlayerId : normalizedAddress;
          const genCode = Math.random().toString(16).substring(2, 10);

          const initUserRecord = {
            player_id: internalId,
            user_id: activeAppState.state.authUserId,
            username: activeAppState.state.username || '',
            auth_provider: isWeb3Address ? 'web3' : 'google',
            referral_code: genCode,
            signup_source: getSignupSource(),
            balance_pgt: 0.0,
            staked_balance_pgt: 0.0,
            faucet_streak: 0,
            game_highscore: 0,
            invaders_highscore: 0,
            drift_highscore: 0,
            stacker_highscore: 0,
            skeet_highscore: 0,
            owned_nfts: [],
            crate_nfts: [],
            total_staking_yield: 0.0,
            activities: [],
            referrals_count: 0,
            referrals_l1: 0,
            referrals_l2: 0,
            referrals_l3: 0,
            referrals_l4: 0,
            total_referral_commission: 0.0,
            unclaimed_referral_pgt: 0.0,
            app_version: APP_VERSION ? `v${APP_VERSION}` : 'v1.5.016',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          };
          activeAppState.state.referralCode = genCode;
          if (isWeb3Address) {
            initUserRecord.linked_wallet_address = normalizedAddress;
          } else if (activeAppState.state.linkedWalletAddress) {
            initUserRecord.linked_wallet_address = activeAppState.state.linkedWalletAddress;
          }
          
          activeAppState.state.playerId = internalId;
          activeAppState.state.walletAddress = internalId;
          if (isWeb3Address) activeAppState.state.linkedWalletAddress = normalizedAddress;

          const { data: existingRows } = await supabase.from('users').select('player_id').or(`player_id.eq.${internalId},linked_wallet_address.eq.${internalId}`).order('created_at', { ascending: true }).limit(1);
          const existingUser = (Array.isArray(existingRows) && existingRows.length > 0) ? existingRows[0] : null;
          if (existingUser) {
            const existingUpdate = { ...initUserRecord };
            delete existingUpdate.signup_source;
            await supabase.from('users').update(existingUpdate).eq('player_id', existingUser.player_id || internalId);
          } else {
            // Check 2-accounts-per-IP creation limit before inserting a new profile
            let signupIp = (typeof window !== 'undefined' && window._userPublicIP) ? window._userPublicIP : null;
            if (!signupIp) {
              try {
                const ipRes = await Promise.race([
                  fetch('https://api.ipify.org?format=json'),
                  new Promise((_, rej) => setTimeout(() => rej(new Error('ip_timeout')), 2000))
                ]);
                const ipJson = await ipRes.json();
                if (ipJson && ipJson.ip) {
                  signupIp = ipJson.ip;
                  if (typeof window !== 'undefined') window._userPublicIP = signupIp;
                }
              } catch (_) {}
            }

            const { data: ipCheck } = await supabase.rpc('check_ip_signup_allowed', { p_ip_address: signupIp });
            if (ipCheck && ipCheck.allowed === false) {
              if (typeof triggerToast === 'function') {
                triggerToast(`🚫 ${ipCheck.error || 'Maximum 2 accounts allowed per IP address.'}`, 'error', 9000);
              }
              try { await supabase.auth.signOut(); } catch (_) {}
              activeAppState.update({ authUserId: null, playerId: null, walletAddress: null, linkedWalletAddress: null });
              activeAppState.isSyncingWithDB = false;
              if (typeof activeAppState.syncUI === 'function') activeAppState.syncUI();
              return null;
            }

            let { error: insertErr } = await supabase.from('users').insert(initUserRecord);
            if (insertErr && (insertErr.code === 'PGRST204' || (insertErr.message && insertErr.message.includes('signup_source')))) {
              delete initUserRecord.signup_source;
              ({ error: insertErr } = await supabase.from('users').insert(initUserRecord));
            }
            if (insertErr) {
              if (insertErr.message && (insertErr.message.includes('REGISTRATION_REJECTED') || insertErr.message.includes('maximum 2 accounts'))) {
                if (typeof triggerToast === 'function') {
                  triggerToast('🚫 Registration blocked: maximum 2 accounts are allowed per IP address.', 'error', 9000);
                }
                try { await supabase.auth.signOut(); } catch (_) {}
                activeAppState.update({ authUserId: null, playerId: null, walletAddress: null, linkedWalletAddress: null });
                activeAppState.isSyncingWithDB = false;
                if (typeof activeAppState.syncUI === 'function') activeAppState.syncUI();
                return null;
              }
              throw insertErr;
            }
            try {
              const { data: freshNewRow } = await supabase
                .from('users')
                .select('player_id, bonus_wheel_spins, created_at, daily_quests')
                .eq('player_id', internalId)
                .maybeSingle();
              if (freshNewRow) {
                activeAppState.state.bonusWheelSpins = Math.max(0, parseInt(freshNewRow.bonus_wheel_spins || 0, 10));
                if (typeof activeAppState.syncUI === 'function') activeAppState.syncUI();
                maybeAutoLaunchWelcomeWheel(activeAppState, freshNewRow, true);
              }
            } catch (_) {}
          }
        } catch (initErr) {
          console.error("Failed to create initial user record in Supabase:", initErr);
        }

        // Check for pending referral link click & bind 4-tier downlines
        const pendingRef = localStorage.getItem('polygame_pending_referral') || sessionStorage.getItem('polygame_pending_referral');
        if (pendingRef) {
          try {
            const targetWallet = activeAppState.state.playerId || normalizedAddress;
            let bindRes = null;
            const res1 = await supabase.rpc('bind_referral_code', {
              p_user_wallet: targetWallet,
              p_ref_code: pendingRef
            });
            bindRes = res1 ? res1.data : null;

            if ((!bindRes || !bindRes.success) && normalizedAddress && normalizedAddress.toLowerCase() !== targetWallet.toLowerCase()) {
              const res2 = await supabase.rpc('bind_referral_code', {
                p_user_wallet: normalizedAddress,
                p_ref_code: pendingRef
              });
              if (res2 && res2.data && res2.data.success) bindRes = res2.data;
            }

            if (bindRes && bindRes.success) {
              triggerToast("🎉 Referral applied across 4-Tier network!", "success");
              localStorage.removeItem('polygame_pending_referral');
              sessionStorage.removeItem('polygame_pending_referral');
            } else if (bindRes && bindRes.message) {
              if (window.POLY_DEBUG) console.log("[bind_referral_code] Result:", bindRes.message);
              if (bindRes.message.includes('already') || bindRes.message.includes('yourself')) {
                localStorage.removeItem('polygame_pending_referral');
                sessionStorage.removeItem('polygame_pending_referral');
              }
            }
          } catch (err) {
            console.warn("Failed to bind referral code via RPC:", err);
          }
        }
      }
    }

    // Remove loader
    const tempLoader = document.getElementById('modal-loader-real-web3');
    if (tempLoader) tempLoader.remove();

    const canonicalId = (dbUserRecord?.player_id || dbUserRecord?.wallet_address || activeAppState.state.playerId || '').toLowerCase();
    const primaryWallet = canonicalId || (activeUserId ? (dbUserRecord?.player_id || '') : normalizedAddress);
    let linkedWallet = activeAppState.state.linkedWalletAddress || dbUserRecord?.linked_wallet_address || '';
    if (!activeUserId && isEVMAddress) {
      linkedWallet = normalizedAddress;
    }

    // Update State (this triggers saveToDB automatically via update())
    const updatePayload = {
      walletConnected: true,
      walletProvider: activeUserId ? "google_linked" : "metamask",
      walletAddress: primaryWallet,
      linkedWalletAddress: linkedWallet,
      onchainBalancePgt: pgtBalance,
      onchainBalance1flr: flrBalance,
      balanceMatic: maticBalance,
      weeklyFaucetClaims: parseInt(dbUserRecord?.weekly_faucet_claims || 0, 10),
      weeklyGamesPlayed: parseInt(dbUserRecord?.weekly_games_played || 0, 10),
      weeklyActiveTier: parseInt(dbUserRecord?.weekly_active_tier || 0, 10),
      lastWeeklyActiveTier: parseInt(dbUserRecord?.last_weekly_active_tier || 0, 10),
      totalArcadePlays: parseInt(dbUserRecord?.total_arcade_plays || 0, 10),
      createdAt: dbUserRecord?.created_at || activeAppState.state.createdAt || null,
      vipUntil: dbUserRecord?.vip_until || activeAppState.state.vipUntil || null,
      vipLevel: Number(dbUserRecord?.vip_level != null ? dbUserRecord.vip_level : (activeAppState.state.vipLevel || (dbUserRecord?.vip_until ? 2 : 0))),
      isAmbassador: !!(dbUserRecord && dbUserRecord.is_ambassador),
      dexLiquidityUsd: parseFloat(dbUserRecord?.dex_liquidity_usd || activeAppState.state.dexLiquidityUsd || 0)
    };

    // Safely update ownedNfts: When a real wallet is connected or linked to synthetic player, merge on-chain verified tokens with in-game NFTs
    const isValidEvmAddr = (a) => a && typeof a === 'string' && a.startsWith('0x') && a.length === 42 && !a.toLowerCase().startsWith('0xpgt') && !a.toLowerCase().startsWith('0xg');
    const onchainTargetAddress = isValidEvmAddr(address) 
      ? address 
      : (dbUserRecord && isValidEvmAddr(dbUserRecord.linked_wallet_address))
        ? dbUserRecord.linked_wallet_address
        : (appState.state && isValidEvmAddr(appState.state.linkedWalletAddress))
          ? appState.state.linkedWalletAddress
          : null;

    let verifiedChainNfts = chainNfts;

    // Fast-path: Initialize immediately from verified chain tokens if available, or cached database profile (<200ms)
    const baseDbNfts = (dbUserRecord && Array.isArray(dbUserRecord.owned_nfts) && dbUserRecord.owned_nfts.length > 0) 
      ? dbUserRecord.owned_nfts 
      : (appState.state.ownedNfts || []);
    if (Array.isArray(verifiedChainNfts)) {
      updatePayload.ownedNfts = verifiedChainNfts;
    } else {
      updatePayload.ownedNfts = (baseDbNfts.length >= (appState.state.ownedNfts || []).length) ? baseDbNfts : (appState.state.ownedNfts || []);
    }
    updatePayload.relics = mergeRelicsObjects(dbUserRecord?.relics, appState.state.relics);

    // If equipped NFT is no longer owned, unequip it automatically
    const combinedNfts = [...updatePayload.ownedNfts, ...(appState.state.crateNfts || [])];
    if (appState.state.equippedNft && !combinedNfts.includes(appState.state.equippedNft)) {
       updatePayload.equippedNft = null;
    }

    appState.isSyncingWithDB = false;
    appState.update(updatePayload);
    if (typeof window.checkFaucetCooldown === 'function') {
      window.checkFaucetCooldown();
    }
    if (typeof window.syncUserLiquidity === 'function') {
      window.syncUserLiquidity();
    }
    appState.saveToDB(); // Overwrite & clean any corrupted DB rows with verified state

    if (typeof window.renderNftInventory === 'function') {
      window.renderNftInventory();
    }
    if (typeof window.hydrateAndRenderRelicsVault === 'function') {
      window.hydrateAndRenderRelicsVault();
    } else if (typeof window.renderRelicsVault === 'function') {
      window.renderRelicsVault();
    }

    // Asynchronous Non-Blocking On-Chain Scan (Runs in background so MetaMask connects in <300ms)
    if (onchainTargetAddress) {
      setTimeout(async () => {
        try {
          const [chainNftsList, chainRelicsObj] = await Promise.all([
            (typeof window.getOwnedNftsFromChain === 'function')
              ? window.getOwnedNftsFromChain(onchainTargetAddress).catch(() => null)
              : Promise.resolve(null),
            (typeof window.getOwnedRelicsFromChain === 'function')
              ? window.getOwnedRelicsFromChain(onchainTargetAddress).catch(() => null)
              : Promise.resolve(null)
          ]);

          const bgUpdate = {};
          let shouldUpdate = false;

          if (Array.isArray(chainNftsList)) {
            const currentOwned = (appState.state.ownedNfts && Array.isArray(appState.state.ownedNfts)) 
              ? appState.state.ownedNfts 
              : ((dbUserRecord && Array.isArray(dbUserRecord.owned_nfts)) ? dbUserRecord.owned_nfts : []);
            
            const currentStr = JSON.stringify([...currentOwned].sort());
            const chainStr = JSON.stringify([...chainNftsList].sort());

            if (currentStr !== chainStr) {
              bgUpdate.ownedNfts = chainNftsList;
              shouldUpdate = true;

              // If equipped NFT was transferred out, automatically unequip it
              const newCombined = [...chainNftsList, ...(appState.state.crateNfts || [])];
              let newEquipped = appState.state.equippedNft;
              if (newEquipped && !newCombined.includes(newEquipped)) {
                newEquipped = null;
                bgUpdate.equippedNft = null;
              }

              appState.update({ 
                ownedNfts: chainNftsList,
                ...(newEquipped === null ? { equippedNft: null } : {})
              });

              if (supabase && onchainTargetAddress) {
                const targetPId = (appState.state.playerId || (dbUserRecord && dbUserRecord.player_id) || onchainTargetAddress).toLowerCase();
                const multiplierNftsList = (chainNftsList || []).filter(id => id && !id.startsWith('nft_vip_pass') && id !== 'nft_relic_seeker');

                // Cryptographically sync on-chain assets via secure Edge Function
                supabase.functions.invoke('sync-assets', {
                  body: {
                    playerId: targetPId,
                    walletAddress: onchainTargetAddress
                  }
                }).then(fnRes => {
                  if (fnRes && fnRes.data && fnRes.data.success) {
                    if (Array.isArray(fnRes.data.verified_nfts)) {
                      if (fnRes.data.verified_nfts.length > 0 || (Array.isArray(chainNftsList) && chainNftsList.length === 0)) {
                        appState.update({ ownedNfts: fnRes.data.verified_nfts });
                        if (typeof window.renderNftInventory === 'function') window.renderNftInventory();
                      }
                    }
                    if (fnRes.data.verified_relics && typeof fnRes.data.verified_relics === 'object') {
                      appState.update({ relics: fnRes.data.verified_relics });
                      if (typeof window.renderRelicsVault === 'function') window.renderRelicsVault();
                    }
                    if (window.POLY_DEBUG) console.log("[syncProfileWithDb] On-chain assets authoritatively verified & synced via sync-assets Edge Function.");
                  }
                }).catch(fnErr => {
                  if (window.POLY_DEBUG) console.warn("[syncProfileWithDb] sync-assets notice:", fnErr);
                });
              }
              if (typeof window.renderNftInventory === 'function') window.renderNftInventory();
              if (typeof window.syncProfileView === 'function') window.syncProfileView();
            }
          }

          if (chainRelicsObj && typeof chainRelicsObj === 'object') {
            // 1. Build authoritative baseline merging existing DB relics and current appState
            const baseRelics = mergeRelicsObjects(dbUserRecord?.relics, appState.state.relics);
            const mergedRelics = { ...baseRelics };

            // 2. Overlay on-chain counts & token_ids without wiping unminted relics
            Object.keys(chainRelicsObj).forEach(rId => {
              const prev = mergedRelics[rId] || { unminted: 0, onchain: 0, total: 0, token_ids: [] };
              const onchainCount = chainRelicsObj[rId].onchain || 0;
              const tokenIds = chainRelicsObj[rId].token_ids || [];
              const unmintedCount = prev.unminted || 0;

              mergedRelics[rId] = {
                unminted: unmintedCount,
                onchain: onchainCount,
                total: unmintedCount + onchainCount,
                token_ids: tokenIds
              };
            });

            bgUpdate.relics = mergedRelics;
            shouldUpdate = true;
          }

          if (shouldUpdate) {
            appState.update(bgUpdate);
            appState.saveToDB();
            if (typeof window.renderNftInventory === 'function') window.renderNftInventory();
            if (typeof window.renderRelicsVault === 'function') window.renderRelicsVault();
          }
        } catch (bgErr) {
          console.warn("[syncProfileWithDb] Background on-chain scan warning:", bgErr);
        }
      }, 50);
    }

    const connectedState = document.getElementById('wallet-connected-state');
    if (connectedState) {
      connectedState.style.display = 'block';
      document.getElementById('wallet-addr-full').innerText = address;
    }
    
    // Check Admin Privileges
    const adminNav = document.getElementById('nav-item-admin');
    const adminCard = document.getElementById('profile-admin-card');
    const adminPanel = document.getElementById('view-admin');
    if (address && typeof address === 'string' && address.toLowerCase() === ADMIN_WALLET_ADDRESS.toLowerCase()) {
      if (window.POLY_DEBUG) console.log("Admin privileges verified for:", address);
      if (adminNav) { adminNav.classList.add('admin-unlocked'); adminNav.style.display = ''; }
      if (adminCard) adminCard.style.display = 'block';
      if (adminPanel) { adminPanel.classList.add('admin-authorized'); adminPanel.style.display = ''; }
      triggerToast("Master Admin Privileges Unlocked!", "success");
    } else {
      if (adminNav) { adminNav.classList.remove('admin-unlocked'); adminNav.style.setProperty('display', 'none', 'important'); }
      if (adminCard) adminCard.style.setProperty('display', 'none', 'important');
      if (adminPanel) {
        adminPanel.classList.remove('admin-authorized');
        adminPanel.classList.remove('active');
        adminPanel.style.setProperty('display', 'none', 'important');
      }
    }

    // Check for Multi-Account IP sharing (> 2 accounts on same IP)
    if (typeof window.checkMultiAccountIP === 'function') {
      window.checkMultiAccountIP(primaryWallet || address, linkedWallet);
    }

    closeModal('wallet');
    if (!silent) triggerToast("MetaMask connected successfully!", "success");

    // Sync progressive jackpot and check for any recent uncelebrated jackpot wins
    if (typeof syncJackpotData === 'function') {
      syncJackpotData();
    }

    // Connection confirmation banner in DevTools console
    try {
      const displayAddr = (linkedWallet || address || primaryWallet || '');
      const shortAddr = displayAddr.length > 12 ? `${displayAddr.slice(0, 6)}...${displayAddr.slice(-4)}` : displayAddr;
      const pgtStr = (typeof pgtBalance === 'number' && !isNaN(pgtBalance)) ? ` | ${pgtBalance.toFixed(2)} PGT` : '';
      const polStr = (typeof maticBalance === 'number' && !isNaN(maticBalance)) ? ` | ${maticBalance.toFixed(3)} POL` : '';
      if (window.POLY_DEBUG) {
        console.log(
          `%c🎮 Polygon Gaming%c Connected: ${shortAddr}${pgtStr}${polStr} (v${APP_VERSION})`,
          'background: linear-gradient(135deg, #7928ca, #ff0080); color: #fff; font-weight: bold; padding: 2px 8px; border-radius: 4px; font-size: 11px;',
          'color: #00f3ff; font-weight: bold; font-size: 11px;'
        );
      }
    } catch (e) {}

    // Hook auto-reload events safely if window.ethereum exists
    if (window.ethereum && typeof window.ethereum.on === 'function') {
      window.ethereum.on('accountsChanged', (accs) => {
        if (localStorage.getItem('polygame_user_logged_out') === 'true') return;
        if (!appState || !appState.state || !appState.state.walletConnected) return; // Prevent unauthenticated reloads
        if (!accs || accs.length === 0) {
          logoutUser();
        } else {
          window.location.reload();
        }
      });
      window.ethereum.on('chainChanged', () => {
        if (localStorage.getItem('polygame_user_logged_out') === 'true') return;
        if (!appState || !appState.state || !appState.state.walletConnected) return; // Prevent unauthenticated reloads
        window.location.reload();
      });
    }

}

// Mock Connect Process wrapper (intercepts MetaMask)
export function mockWalletSelection(providerName) {
  if (providerName === 'metamask') {
    connectWeb3();
    return;
  }

  // Otherwise, use mock connector for other options:
  const selectState = document.getElementById('wallet-select-state');
  const connectedState = document.getElementById('wallet-connected-state');
  const modalTitle = document.getElementById('wallet-modal-title');
  
  modalTitle.innerText = "Connecting...";
  selectState.style.display = 'none';

  const loader = document.createElement('div');
  loader.id = 'modal-loader-temp';
  loader.style.textAlign = 'center';
  loader.style.padding = '2rem 0';
  loader.innerHTML = `
    <div style="width:40px; height:40px; border:3px solid var(--border-cyan); border-top-color:var(--color-primary); border-radius:50%; animation:spin 1s linear infinite; margin: 0 auto 1rem auto;"></div>
    <div style="font-size:0.9rem; color:var(--text-muted);">Please sign transaction inside your client popup...</div>
    <style>@keyframes spin{to{transform:rotate(360deg);}}</style>
  `;
  selectState.parentElement.appendChild(loader);

  setTimeout(() => {
    const tempLoader = document.getElementById('modal-loader-temp');
    if (tempLoader) tempLoader.remove();

    const hex = '0123456789abcdef';
    let mockAddr = '0x';
    for (let i = 0; i < 40; i++) mockAddr += hex[Math.floor(Math.random() * 16)];

    appState.update({
      walletConnected: true,
      walletProvider: providerName,
      walletAddress: mockAddr,
      balanceMatic: 12.45
    });

    modalTitle.innerText = "Wallet Integrated";
    connectedState.style.display = 'block';
    document.getElementById('wallet-addr-full').innerText = mockAddr;

    triggerToast(`Wallet connected using ${providerName.toUpperCase()}`, 'success');
  }, 1800);
}
window.mockWalletSelection = mockWalletSelection;

const _activeSessionStarting = {};

export async function startArcadeSession(gameName) {
  if (!appState.isPlayerConnected()) {
    recordGuestGamePlay();
    return null;
  }
  if (!supabase) return null;
  const cleanGame = (gameName || 'arcade').toLowerCase();
  if (_activeSessionStarting[cleanGame]) {
    return null;
  }
  _activeSessionStarting[cleanGame] = true;

  try {
    const wallet = (appState.getPlayerId() || appState.state.walletAddress || '').toLowerCase();
    
    // Check if player has a recently verified Turnstile token in memory
    let turnstileToken = (typeof window !== 'undefined' && window.arcadeSecurity?.getLastVerifiedToken)
      ? window.arcadeSecurity.getLastVerifiedToken()
      : null;

    let res = await executeAuthenticatedRpc('start_arcade_session', {
      p_player_id: wallet,
      p_game_name: gameName,
      p_turnstile_token: turnstileToken || null
    });
    let data = res.data;
    let error = res.error;

    // 🛡️ Server-Enforced Turnstile Sentinel (PLAN-010 Option A)
    // If the server determines that verification is required before issuing a session:
    if (data && !data.success && data.turnstile_required) {
      if (typeof window !== 'undefined' && window.arcadeSecurity && typeof window.arcadeSecurity.promptTurnstileChallenge === 'function') {
        const challengeRes = await window.arcadeSecurity.promptTurnstileChallenge(gameName);
        const isVerified = (typeof challengeRes === 'object' && challengeRes !== null)
          ? challengeRes.verified
          : Boolean(challengeRes);

        if (!isVerified) {
          return null; // Abort: player canceled or failed the security challenge
        }

        turnstileToken = (typeof challengeRes === 'object' && challengeRes !== null && challengeRes.token)
          ? challengeRes.token
          : (window.arcadeSecurity.getLastVerifiedToken ? window.arcadeSecurity.getLastVerifiedToken() : null);

        if (!turnstileToken) {
          return null;
        }

        // Authoritative Server-Side Turnstile Verification via Edge Function
        try {
          const { data: vData, error: vErr } = await supabase.functions.invoke('verify-turnstile', {
            body: {
              playerId: wallet,
              turnstileToken: turnstileToken,
              gameName: gameName
            }
          });
          if (vErr || (vData && !vData.success)) {
            const errMsg = vData?.error || vErr?.message || "Human verification failed";
            if (typeof window.triggerToast === 'function') {
              window.triggerToast(`❌ ${errMsg}`, 'error');
            }
            return null;
          }
        } catch (vEx) {
          console.error("[startArcadeSession] Turnstile verification exception:", vEx);
          return null;
        }

        // Re-invoke start_arcade_session with the newly verified Turnstile session
        res = await executeAuthenticatedRpc('start_arcade_session', {
          p_player_id: wallet,
          p_game_name: gameName,
          p_turnstile_token: turnstileToken
        });
        data = res.data;
        error = res.error;
      } else {
        return null;
      }
    }

    if (data && !data.success && data.error) {
      if (typeof window.triggerToast === 'function') {
        window.triggerToast(`⚠️ ${data.error}`, 'warning');
      }
      return null;
    }

    if (!error && data && data.success) {
      // Clear consumed verification token
      if (typeof window !== 'undefined' && window.arcadeSecurity && typeof window.arcadeSecurity.clearLastVerifiedToken === 'function') {
        window.arcadeSecurity.clearLastVerifiedToken();
      }
      // Sync local count with authoritative server count
      if (typeof window !== 'undefined' && window.arcadeSecurity && typeof window.arcadeSecurity.syncArcadePlayCount === 'function') {
        window.arcadeSecurity.syncArcadePlayCount(data.completed_since_turnstile);
      }
      const clientMaxDaily = (typeof appState !== 'undefined' && typeof appState.getMaxDailyPlaysPerGame === 'function')
        ? appState.getMaxDailyPlaysPerGame()
        : (data.max_daily_plays || 30);
      const effectiveMaxDaily = Math.max(Number(data.max_daily_plays || 0), Number(clientMaxDaily || 0));
      const completedToday = Number(data.completed_today || 0);
      const isDailyLimitHit = (completedToday >= effectiveMaxDaily && effectiveMaxDaily > 0) || (data.daily_limit_reached && completedToday >= effectiveMaxDaily);

      if (isDailyLimitHit && typeof window.triggerToast === 'function') {
        window.triggerToast(`⚠️ Daily play limit reached (${completedToday || effectiveMaxDaily}/${effectiveMaxDaily}). PGT rewards are paused, but you can still earn Quantum Relics and set new high scores!`, 'warning');
      }
      if (typeof appState !== 'undefined' && appState.state) {
        appState.state.totalArcadePlays = (appState.state.totalArcadePlays || 0) + 1;
        const profileCareerEl = document.getElementById('profile-total-arcade-plays');
        if (profileCareerEl) {
          profileCareerEl.innerText = appState.state.totalArcadePlays.toLocaleString();
        }
      }

      // Universal Telemetry Sentinel (Step 1): Begin tracking hardware input & focus metrics
      if (typeof window !== 'undefined') {
        window.currentArcadeSessionId = data.session_id;
        if (window.arcadeSecurity && typeof window.arcadeSecurity.startTelemetryTracking === 'function') {
          window.arcadeSecurity.startTelemetryTracking(data.session_id, gameName);
        }
      }

      return data.session_id;
    }
  } catch (err) {
    console.warn("[startArcadeSession] RPC error:", err);
  } finally {
    setTimeout(() => { delete _activeSessionStarting[cleanGame]; }, 1000);
  }
  return null;
}
window.startArcadeSession = startArcadeSession;

export async function endArcadeSession(sessionId, score = 0, bonusItems = 0, bonusTokens = 0, nftMult = 1.0) {
  if (!appState.isPlayerConnected()) {
    recordGuestGamePlay();
    return null;
  }
  if (!supabase || !sessionId) return null;
  const wallet = (appState.getPlayerId() || appState.state.walletAddress || '').toLowerCase();
  const multis = (appState && typeof appState.getMultipliers === 'function') ? appState.getMultipliers() : {};
  const rawNft = nftMult || (1 + ((multis.nftGameMultiplier || 0) / 100));
  const verifiedNftMult = Math.max(1.0, Math.min(10.0, rawNft));
  const relicMult = (multis && (multis.isApexUnlocked || multis.isSeason1ApexUnlocked)) ? 1.5 : 1.0;

  // Universal Telemetry Sentinel (Step 1): Finalize input & focus telemetry metrics
  let telemetry = {};
  if (typeof window !== 'undefined') {
    if (window.currentArcadeSessionId === sessionId) {
      window.currentArcadeSessionId = null;
    }
    if (window.arcadeSecurity && typeof window.arcadeSecurity.stopTelemetryTracking === 'function') {
      telemetry = window.arcadeSecurity.stopTelemetryTracking(sessionId);
    }
  }

  try {
    const { data, error } = await executeAuthenticatedRpc('end_arcade_session', {
      p_player_id: wallet,
      p_session_id: sessionId,
      p_score: Math.floor(score),
      p_bonus_items: Math.floor(bonusItems),
      p_bonus_tokens: Math.floor(bonusTokens),
      p_nft_multiplier: verifiedNftMult,
      p_relic_multiplier: relicMult,
      p_telemetry: telemetry
    });
    if (!error && data && data.success) {
      if (typeof window !== 'undefined') {
        window.lastCompletedArcadeSessionId = sessionId;
      }
      const updateData = {};
      if (data.new_balance !== undefined && data.new_balance !== null) {
        updateData.balancePgt = parseFloat(parseFloat(data.new_balance).toFixed(2));
      }
      if (data.weekly_games_played !== undefined) {
        updateData.weeklyGamesPlayed = parseInt(data.weekly_games_played, 10);
      } else {
        updateData.weeklyGamesPlayed = (appState.state.weeklyGamesPlayed || 0) + 1;
      }
      if (data.weekly_active_tier !== undefined) {
        updateData.weeklyActiveTier = parseInt(data.weekly_active_tier, 10);
      } else if (typeof appState.computeWeeklyActiveTier === 'function') {
        updateData.weeklyActiveTier = appState.computeWeeklyActiveTier(appState.state.weeklyFaucetClaims || 0, updateData.weeklyGamesPlayed);
      }
      appState.update(updateData);
      if (typeof window.syncProfileView === 'function') {
        window.syncProfileView();
      }
      data.payout = data.payout_pgt !== undefined ? parseFloat(data.payout_pgt) : parseFloat(data.payout || 0);

      // Instantly refresh the leaderboard for this specific game upon run completion
      try {
        const resolveGameKey = (name) => {
          if (!name) return null;
          const s = String(name).toLowerCase();
          if (s.includes('astro')) return 'astrododge';
          if (s.includes('invader')) return 'invaders';
          if (s.includes('drift')) return 'drift';
          if (s.includes('stacker') || s.includes('catcher')) return 'stacker';
          if (s.includes('skeet')) return 'skeet';
          if (s.includes('defense')) return 'defense';
          if (s.includes('runner')) return 'runner';
          if (s.includes('2048')) return 'q2048';
          if (s.includes('tetris')) return 'tetris';
          if (s.includes('bubble')) return 'bubble';
          return null;
        };

        const activeGameKey = resolveGameKey(data.game_name);
        if (activeGameKey) {
          if (typeof window.invalidateGameLeaderboardCache === 'function') {
            window.invalidateGameLeaderboardCache(activeGameKey);
          }
          if (typeof window.loadGameLeaderboard === 'function') {
            await window.loadGameLeaderboard(activeGameKey, true);
          }
        }

        // If the player set a new personal high score, also refresh the Grand Prix podium
        if (data.is_new_high || data.new_high_score) {
          if (typeof window.invalidateGrandPrixCache === 'function') {
            window.invalidateGrandPrixCache();
          }
          if (typeof window.loadTopWeeklyArcadePlayers === 'function') {
            window.loadTopWeeklyArcadePlayers(true);
          }
        }
      } catch (lbSyncErr) {
        console.warn("[endArcadeSession] Post-game leaderboard refresh caught:", lbSyncErr);
      }

      return data;
    } else if (!error && data) {
      console.warn("[endArcadeSession] Server rejected arcade session:", data.error || data);
      if (data.bot_warning) {
        if (typeof window !== 'undefined' && window.antiBot && typeof window.antiBot.showBotWarningModal === 'function') {
          window.antiBot.showBotWarningModal(data.bot_warning_count || 1, data.violation || data.error, data.game_name || 'Arcade Game');
        }
      }
      return data;
    } else if (error) {
      console.warn("[endArcadeSession] RPC error:", error.message || error.code || error, error);
    }
  } catch (err) {
    console.error("[endArcadeSession] RPC exception:", err);
  }
  return null;
}
window.endArcadeSession = endArcadeSession;

export async function pokeAlliedOutpost() {
  if (!appState.isPlayerConnected() || !supabase) {
    return { success: false, error: "Please sign in or connect a wallet first." };
  }
  const wallet = (appState.getPlayerId() || appState.state.walletAddress || '').toLowerCase();
  try {
    const { data, error } = await executeAuthenticatedRpc('poke_allied_outpost', {
      p_player_id: wallet
    });
    if (error) {
      console.warn("[pokeAlliedOutpost] RPC error:", error);
      return { success: false, error: error.message || "Outpost communication error" };
    }
    if (data) {
      if (data.success) {
        if (data.new_balance !== undefined && data.new_balance !== null) {
          const newBal = parseFloat(parseFloat(data.new_balance).toFixed(2));
          appState.update({ balancePgt: newBal });
        }
        if (data.space_state && typeof data.space_state === 'object') {
          appState.update({ spaceState: data.space_state });
          appState._spaceStateLoaded = true;
          try {
            localStorage.setItem('polyspace_state', JSON.stringify(data.space_state));
          } catch (_) {}
        }
      }
      return data;
    }
  } catch (err) {
    console.error("[pokeAlliedOutpost] RPC exception:", err);
    return { success: false, error: err.message || "Network exception" };
  }
  return { success: false, error: "Empty server response" };
}
window.pokeAlliedOutpost = pokeAlliedOutpost;

export async function launchOutpostRaid(target = 0) {
  if (!appState.isPlayerConnected() || !supabase) {
    return { success: false, error: "Please sign in or connect a wallet first." };
  }
  const wallet = (appState.getPlayerId() || appState.state.walletAddress || '').toLowerCase();
  try {
    const targetIdx = typeof target === 'number' ? target : (parseInt(target, 10) || 0);
    const { data, error } = await executeAuthenticatedRpc('launch_outpost_raid', {
      p_player_id: wallet,
      p_target: targetIdx
    });
    if (error) {
      console.warn("[launchOutpostRaid] RPC error:", error);
      return { success: false, error: error.message || "Raid communication error" };
    }
    if (data) {
      if (data.success) {
        if (data.new_balance !== undefined && data.new_balance !== null) {
          const newBal = parseFloat(parseFloat(data.new_balance).toFixed(2));
          appState.update({ balancePgt: newBal });
        }
        if (data.space_state && typeof data.space_state === 'object') {
          appState.update({ spaceState: data.space_state });
          appState._spaceStateLoaded = true;
          try {
            localStorage.setItem('polyspace_state', JSON.stringify(data.space_state));
          } catch (_) {}
        }
      }
      return data;
    }
  } catch (err) {
    console.error("[launchOutpostRaid] RPC exception:", err);
    return { success: false, error: err.message || "Network exception" };
  }
  return { success: false, error: "Empty server response" };
}
window.launchOutpostRaid = launchOutpostRaid;

// Disconnect wallet / Log out Google Account
export async function logoutUser() {
  if (window.POLY_DEBUG) console.log("[logoutUser] Logout triggered.");
  localStorage.setItem('polygame_user_logged_out', 'true');

  const activeAddr = (appState?.state?.playerId || appState?.state?.walletAddress || appState?.state?.linkedWalletAddress || '');
  if (activeAddr) clearWeb3Session(activeAddr);

  if (supabase && supabase.auth) {
    try { await supabase.auth.signOut(); } catch (e) {}
  }

  // Revoke dApp permissions in MetaMask so extension requires user approval on reconnect
  if (typeof window.ethereum !== 'undefined' && window.ethereum.request) {
    try {
      await window.ethereum.request({
        method: 'wallet_revokePermissions',
        params: [{ eth_accounts: {} }]
      });
    } catch (e) {
      if (window.POLY_DEBUG) console.log("[logoutUser] wallet_revokePermissions not supported or rejected:", e);
    }
  }

  // Disconnect WalletConnect session if active
  if (window.globalWCProvider && typeof window.globalWCProvider.disconnect === 'function') {
    try {
      await window.globalWCProvider.disconnect();
    } catch (e) {}
    window.globalWCProvider = null;
  }

  setWeb3Provider(null);
  setRealSigner(null);

  try {
    Object.keys(localStorage).forEach(k => {
      if (
        k.startsWith('sb-') ||
        k.includes('auth-token') ||
        k === 'polygame_state' ||
        k === 'polygame_state_checksum' ||
        k === 'polygame_guest_address' ||
        k === 'polygame_username' ||
        k === 'polygame_user_fleet' ||
        k === 'polygame_equipped_starship' ||
        k === 'polygame_wallet_address' ||
        k === 'polygame_user_session' ||
        k === 'polygame_player_id'
      ) {
        localStorage.removeItem(k);
      }
    });
  } catch (e) {}

  // Explicitly clear in-memory and local Starship Fleet cache
  if (typeof window.PolyHangar !== 'undefined' && typeof window.PolyHangar.clearFleet === 'function') {
    window.PolyHangar.clearFleet();
  }

  localStorage.setItem('polygame_user_logged_out', 'true');

  if (appState) {
    if (appState._dbSaveTimer) {
      clearTimeout(appState._dbSaveTimer);
      appState._dbSaveTimer = null;
    }
    appState.isSyncingWithDB = true; // Prevent outgoing DB saves during logout reset
    appState.state = JSON.parse(JSON.stringify(appState.defaultState));
    appState.state.walletConnected = false;
    appState.state.walletProvider = null;
    appState.state.authUserId = null;
    appState.state.authUserEmail = null;
    appState.state.linkedWalletAddress = null;
    if (typeof getOrCreateGuestAddress === 'function') {
      appState.state.walletAddress = getOrCreateGuestAddress(true);
    }
    appState.save();
    appState.isSyncingWithDB = false;
  }

  if (typeof window.resetWalletModalUI === 'function') {
    window.resetWalletModalUI();
  }

  const selectState = document.getElementById('wallet-select-state');
  const connectedState = document.getElementById('wallet-connected-state');
  const modalTitle = document.getElementById('wallet-modal-title');
  const adminNav = document.getElementById('nav-item-admin');
  const headerLogout = document.getElementById('btn-header-logout');
  const addrDisplay = document.getElementById('wallet-address-display');
  const connectBtn = document.getElementById('btn-wallet-connect');

  if (modalTitle) modalTitle.innerText = "Connect Crypto Wallet";
  if (connectedState) connectedState.style.display = 'none';
  if (selectState) selectState.style.display = 'block';
  if (adminNav) adminNav.style.display = 'none';
  if (headerLogout) headerLogout.style.display = 'none';
  if (addrDisplay) addrDisplay.style.display = 'none';
  if (connectBtn) connectBtn.style.display = 'flex';

  const adminPanel = document.getElementById('view-admin');
  if (adminPanel && adminPanel.classList.contains('active')) {
    if (window.switchTab) window.switchTab('dashboard');
  }

  // Purge & reload PolySpace Mining Engine state
  if (window.polySpace) {
    if (typeof window.polySpace.loadSpaceState === 'function') window.polySpace.loadSpaceState();
    if (typeof window.polySpace.updateUI === 'function') window.polySpace.updateUI();
  }

  // Refresh all feature module UIs for fresh Guest session
  if (appState && typeof appState.syncUI === 'function') appState.syncUI();
  if (window.renderDailyQuestsUI) window.renderDailyQuestsUI();
  if (window.syncProfileView) window.syncProfileView();
  if (window.renderNftInventory) window.renderNftInventory();
  if (window.renderStakingLedger) window.renderStakingLedger();
  if (window.syncReferralData) window.syncReferralData();
  if (window.updateRoshamboWagerLabels) window.updateRoshamboWagerLabels();
  if (window.checkFaucetCooldown) window.checkFaucetCooldown();

  if (window.triggerToast) window.triggerToast("Logged out successfully. Switched to Guest Mode.", "info");
  if (window.closeModal) window.closeModal('wallet');

  // Hard Page Reload protocol for 100% clean memory & state wipe
  setTimeout(() => {
    window.location.reload();
  }, 150);
}
window.logoutUser = logoutUser;

// Global Delegated Click Listener for Log Out buttons
document.addEventListener('click', (e) => {
  const logoutBtn = e.target.closest('#btn-wallet-disconnect, .btn-account-logout, #btn-header-logout');
  if (logoutBtn) {
    e.preventDefault();
    e.stopPropagation();
    logoutUser();
  }
});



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

export async function recordGameMetrics(game, wager, payout, playtimeSeconds = 0) {
  if (typeof window.trackQuestProgress === 'function') {
    const gName = (game || '').trim().toLowerCase();
    const isEarnGame = ['astro', 'dodge', 'invader', 'drift', 'stacker', 'skeet'].some(k => gName.includes(k));
    const isBetGame = ['roshambo', 'spinner', 'plinko', 'crash', 'mines'].some(k => gName.includes(k));

    if (isEarnGame) {
      window.trackQuestProgress('arcade', 1);
    } else if (isBetGame) {
      if (payout > (wager || 0)) {
        window.trackQuestProgress('wins', 1);
      }
    }
  }
  if (!supabase) return;
  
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

export async function logBetWin(game, betAmount, payout, multiplier) {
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
    if (pay > 0 && typeof window.loadWeeklyWinsLeaderboard === 'function') {
      window.loadWeeklyWinsLeaderboard(true);
    }
  } catch (e) {
    // Non-blocking log catch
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
export function updateSpaceNavBadge() {
  if (typeof document === 'undefined') return;
  const navBadge = document.getElementById('space-nav-badge');
  if (!navBadge) return;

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

  if (readyCount > 0) {
    navBadge.innerText = readyCount > 9 ? '9+' : String(readyCount);
    navBadge.style.display = 'inline-flex';
    navBadge.setAttribute('title', `${readyCount} expedition${readyCount > 1 ? 's' : ''} returned to base!`);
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

export async function submitInvadersScoreToDB(score) {
  if (!supabase || !appState.state.walletAddress) return null;
  
  const address = appState.state.walletAddress.toLowerCase();
  const multis = appState.getMultipliers();
  
  try {
    let { data: res, error } = await executeAuthenticatedRpc('submit_invaders_score', {
      p_wallet: address,
      p_score: score,
      p_nft_game_multiplier: Math.round(((1 + (multis.nftGameMultiplier || 0) / 100) * (multis.isApexUnlocked ? 1.5 : 1.0) - 1) * 100),
      p_global_earn_multiplier: appState.state.globalEarnMultiplier || 1.0
    });
    
    if (res && res.success) {
      const rawNewBal = (res.new_balance !== undefined && res.new_balance !== null) ? parseFloat(res.new_balance) : null;
      if (rawNewBal !== null && !isNaN(rawNewBal)) {
        appState.state.balancePgt = parseFloat(rawNewBal.toFixed(2));
      } else {
        const payoutVal = parseFloat(parseFloat(res.payout || 0).toFixed(2));
        appState.state.balancePgt = parseFloat((appState.state.balancePgt + payoutVal).toFixed(2));
      }

      const isNewHigh = Boolean(res.new_high_score || score > (appState.state.invadersHighScore || 0));
      if (isNewHigh) {
        appState.state.invadersHighScore = score;
        appState.state.alltimeInvadersHighScore = Math.max(appState.state.alltimeInvadersHighScore || 0, score);
        res.new_high_score = true;
      }
      appState.save();

      if (typeof window.loadInvadersLeaderboard === 'function') {
        window.loadInvadersLeaderboard();
      }
      return res;
    }
    if (error) console.warn("[submitInvadersScoreToDB] RPC error:", error);
  } catch (err) {
    console.error("Invaders score submit failed:", err);
  }

  // Safe High Score update (without touching balance_pgt) if RPC failed
  const isNewHigh = score > (appState.state.invadersHighScore || 0);
  if (isNewHigh) {
    appState.state.invadersHighScore = score;
    appState.state.alltimeInvadersHighScore = Math.max(appState.state.alltimeInvadersHighScore || 0, score);
    appState.save();
    // Safely sync via submitHighScoreToDB which checks against the server DB userRow before updating
    if (typeof submitHighScoreToDB === 'function') {
      submitHighScoreToDB('invaders', score);
    }
  }

  if (typeof window.loadInvadersLeaderboard === 'function') {
    window.loadInvadersLeaderboard();
  }

  return { success: true, payout: finalPgt, new_balance: newBal, new_high_score: isNewHigh, score };
}
window.submitInvadersScoreToDB = submitInvadersScoreToDB;
window.syncProfileWithDb = syncProfileWithDb;

export async function submitHighScoreToDB(gameType, score) {
  if (!supabase) return;
  const primary = (appState.state.walletAddress || '').toLowerCase();
  const linked = (appState.state.linkedWalletAddress || '').toLowerCase();
  const pid = (appState.state.playerId || '').toLowerCase();
  const isInternal = (addr) => addr && (addr.startsWith('0xpgt') || addr.startsWith('0xg'));
  const targetWallet = (linked && !isInternal(linked)) ? linked : (pid || primary || linked);
  if (!targetWallet) return;

  const cleanScore = Math.floor(score || 0);
  if (cleanScore <= 0) return;
  if (cleanScore > 500000) {
    console.warn(`[submitHighScoreToDB] Score ${cleanScore} exceeds 500,000 ceiling. Submission blocked.`);
    if (window.antiBot && typeof window.antiBot.reportSuspiciousActivity === 'function') {
      window.antiBot.reportSuspiciousActivity(gameType, 'score_limit_500k_exceeded', { score: cleanScore, source: 'submitHighScoreToDB' });
    }
    return;
  }

  // 1. Maintain local state high scores
  if (gameType === 'astrododge') {
    appState.state.gameHighScore = Math.max(appState.state.gameHighScore || 0, cleanScore);
    appState.state.alltimeGameHighScore = Math.max(appState.state.alltimeGameHighScore || 0, cleanScore);
  } else if (gameType === 'invaders') {
    appState.state.invadersHighScore = Math.max(appState.state.invadersHighScore || 0, cleanScore);
    appState.state.alltimeInvadersHighScore = Math.max(appState.state.alltimeInvadersHighScore || 0, cleanScore);
  } else if (gameType === 'drift') {
    appState.state.driftHighScore = Math.max(appState.state.driftHighScore || 0, cleanScore);
    appState.state.alltimeDriftHighScore = Math.max(appState.state.alltimeDriftHighScore || 0, cleanScore);
  } else if (gameType === 'stacker' || gameType === 'catcher') {
    appState.state.stackerHighScore = Math.max(appState.state.stackerHighScore || 0, cleanScore);
    appState.state.catcherHighScore = Math.max(appState.state.catcherHighScore || 0, cleanScore);
    appState.state.alltimeStackerHighScore = Math.max(appState.state.alltimeStackerHighScore || 0, cleanScore);
    appState.state.alltimeCatcherHighScore = Math.max(appState.state.alltimeCatcherHighScore || 0, cleanScore);
  } else if (gameType === 'skeet') {
    appState.state.skeetHighScore = Math.max(appState.state.skeetHighScore || 0, cleanScore);
    appState.state.alltimeSkeetHighScore = Math.max(appState.state.alltimeSkeetHighScore || 0, cleanScore);
  } else if (gameType === 'defense') {
    appState.state.defenseHighScore = Math.max(appState.state.defenseHighScore || 0, cleanScore);
    appState.state.alltimeDefenseHighScore = Math.max(appState.state.alltimeDefenseHighScore || 0, cleanScore);
  } else if (gameType === 'runner') {
    appState.state.runnerHighScore = Math.max(appState.state.runnerHighScore || 0, cleanScore);
    appState.state.alltimeRunnerHighScore = Math.max(appState.state.alltimeRunnerHighScore || 0, cleanScore);
  } else if (gameType === 'q2048') {
    appState.state.q2048HighScore = Math.max(appState.state.q2048HighScore || 0, cleanScore);
    appState.state.alltimeQ2048HighScore = Math.max(appState.state.alltimeQ2048HighScore || 0, cleanScore);
  } else if (gameType === 'tetris') {
    appState.state.tetrisHighScore = Math.max(appState.state.tetrisHighScore || 0, cleanScore);
    appState.state.alltimeTetrisHighScore = Math.max(appState.state.alltimeTetrisHighScore || 0, cleanScore);
  } else if (gameType === 'bubble') {
    appState.state.bubbleHighScore = Math.max(appState.state.bubbleHighScore || 0, cleanScore);
    appState.state.alltimeBubbleHighScore = Math.max(appState.state.alltimeBubbleHighScore || 0, cleanScore);
  }
  appState.save();

  // 2. Direct monotonic DB update to strictly preserve GREATEST score (Connected players only)
  if (!appState.isPlayerConnected()) return;

  try {
    let query = supabase.from('users').select('player_id, user_id, game_highscore, invaders_highscore, drift_highscore, stacker_highscore, skeet_highscore, defense_highscore, runner_highscore, q2048_highscore, tetris_highscore, bubble_highscore, alltime_game_highscore, alltime_invaders_highscore, alltime_drift_highscore, alltime_stacker_highscore, alltime_skeet_highscore, defense_alltime_best, alltime_runner_highscore, alltime_q2048_highscore, alltime_tetris_highscore, alltime_bubble_highscore');
    if (appState.state.authUserId) {
      query = query.eq('user_id', appState.state.authUserId);
    } else if (pid) {
      query = query.or(`player_id.ilike.${pid},linked_wallet_address.ilike.${targetWallet}`);
    } else {
      query = query.eq('linked_wallet_address', targetWallet);
    }

    query = query.order('created_at', { ascending: true }).limit(1);
    const { data: userRows } = await query;
    const userRow = (Array.isArray(userRows) && userRows.length > 0) ? userRows[0] : null;

    if (userRow && (userRow.player_id || userRow.user_id)) {
      const dbUpdate = { updated_at: new Date().toISOString() };
      let hasUpdate = false;

      if (gameType === 'astrododge') {
        const dbWeekly = userRow.game_highscore || 0;
        appState.state.gameHighScore = Math.max(cleanScore, dbWeekly);
        if (cleanScore > dbWeekly) {
          dbUpdate.game_highscore = cleanScore;
          dbUpdate.alltime_game_highscore = Math.max(userRow.alltime_game_highscore || 0, cleanScore);
          hasUpdate = true;
        }
      }
      if (gameType === 'invaders') {
        const dbWeekly = userRow.invaders_highscore || 0;
        appState.state.invadersHighScore = Math.max(cleanScore, dbWeekly);
        if (cleanScore > dbWeekly) {
          dbUpdate.invaders_highscore = cleanScore;
          dbUpdate.alltime_invaders_highscore = Math.max(userRow.alltime_invaders_highscore || 0, cleanScore);
          hasUpdate = true;
        }
      }
      if (gameType === 'drift') {
        const dbWeekly = userRow.drift_highscore || 0;
        appState.state.driftHighScore = Math.max(cleanScore, dbWeekly);
        if (cleanScore > dbWeekly) {
          dbUpdate.drift_highscore = cleanScore;
          dbUpdate.alltime_drift_highscore = Math.max(userRow.alltime_drift_highscore || 0, cleanScore);
          hasUpdate = true;
        }
      }
      if (gameType === 'stacker' || gameType === 'catcher') {
        const dbWeekly = userRow.stacker_highscore || 0;
        appState.state.stackerHighScore = Math.max(cleanScore, dbWeekly);
        appState.state.catcherHighScore = Math.max(cleanScore, dbWeekly);
        if (cleanScore > dbWeekly) {
          dbUpdate.stacker_highscore = cleanScore;
          dbUpdate.alltime_stacker_highscore = Math.max(userRow.alltime_stacker_highscore || 0, cleanScore);
          hasUpdate = true;
        }
      }
      if (gameType === 'skeet') {
        const dbWeekly = userRow.skeet_highscore || 0;
        appState.state.skeetHighScore = Math.max(cleanScore, dbWeekly);
        if (cleanScore > dbWeekly) {
          dbUpdate.skeet_highscore = cleanScore;
          dbUpdate.alltime_skeet_highscore = Math.max(userRow.alltime_skeet_highscore || 0, cleanScore);
          hasUpdate = true;
        }
      }
      if (gameType === 'defense') {
        const dbWeekly = userRow.defense_highscore || 0;
        appState.state.defenseHighScore = Math.max(cleanScore, dbWeekly);
        if (cleanScore > dbWeekly) {
          dbUpdate.defense_highscore = cleanScore;
          dbUpdate.defense_alltime_best = Math.max(userRow.defense_alltime_best || 0, cleanScore);
          hasUpdate = true;
        }
      }
      if (gameType === 'runner') {
        const dbWeekly = userRow.runner_highscore || 0;
        appState.state.runnerHighScore = Math.max(cleanScore, dbWeekly);
        if (cleanScore > dbWeekly) {
          dbUpdate.runner_highscore = cleanScore;
          dbUpdate.alltime_runner_highscore = Math.max(userRow.alltime_runner_highscore || 0, cleanScore);
          hasUpdate = true;
        }
      }
      if (gameType === 'q2048') {
        const dbWeekly = userRow.q2048_highscore || 0;
        appState.state.q2048HighScore = Math.max(cleanScore, dbWeekly);
        if (cleanScore > dbWeekly) {
          dbUpdate.q2048_highscore = cleanScore;
          dbUpdate.alltime_q2048_highscore = Math.max(userRow.alltime_q2048_highscore || 0, cleanScore);
          hasUpdate = true;
        }
      }
      if (gameType === 'tetris') {
        const dbWeekly = userRow.tetris_highscore || 0;
        appState.state.tetrisHighScore = Math.max(cleanScore, dbWeekly);
        if (cleanScore > dbWeekly) {
          dbUpdate.tetris_highscore = cleanScore;
          dbUpdate.alltime_tetris_highscore = Math.max(userRow.alltime_tetris_highscore || 0, cleanScore);
          hasUpdate = true;
        }
      }
      if (gameType === 'bubble') {
        const dbWeekly = userRow.bubble_highscore || 0;
        appState.state.bubbleHighScore = Math.max(cleanScore, dbWeekly);
        if (cleanScore > dbWeekly) {
          dbUpdate.bubble_highscore = cleanScore;
          dbUpdate.alltime_bubble_highscore = Math.max(userRow.alltime_bubble_highscore || 0, cleanScore);
          hasUpdate = true;
        }
      }

      // NOTE: Tournament & all-time high scores are authoritatively recorded and updated in public.users
      // by the end_arcade_session RPC at the conclusion of every arcade run. Direct table updates and
      // legacy submit_arcade_highscore calls are intentionally bypassed to eliminate 403/401 database errors.
      if (hasUpdate && window.POLY_DEBUG) {
        console.log(`[submitHighScoreToDB] New local high score for ${gameType}: ${cleanScore} (authoritative DB sync via end_arcade_session)`);
      }
    }
  } catch (err) {
    console.error("[submitHighScoreToDB] Exception:", err);
  }

  // 3. Trigger live UI leaderboard refresh immediately (bypassing cache for fresh personal score)
  try {
    if (gameType === 'astrododge' && typeof window.loadAstroDodgeLeaderboard === 'function') {
      window.loadAstroDodgeLeaderboard(true);
    } else if (gameType === 'invaders' && typeof window.loadInvadersLeaderboard === 'function') {
      window.loadInvadersLeaderboard(true);
    } else if (gameType === 'drift' && typeof window.loadDriftLeaderboard === 'function') {
      window.loadDriftLeaderboard(true);
    } else if (gameType === 'stacker' || gameType === 'catcher') {
      if (typeof window.loadStackerLeaderboard === 'function') window.loadStackerLeaderboard(true);
      if (typeof window.loadCatcherLeaderboard === 'function') window.loadCatcherLeaderboard(true);
    } else if (gameType === 'skeet' && typeof window.loadSkeetLeaderboard === 'function') {
      window.loadSkeetLeaderboard(true);
    } else if (gameType === 'defense' && typeof window.loadDefenseLeaderboard === 'function') {
      window.loadDefenseLeaderboard(true);
    } else if (gameType === 'runner' && typeof window.loadRunnerLeaderboard === 'function') {
      window.loadRunnerLeaderboard(true);
    } else if ((gameType === '2048' || gameType === 'q2048') && typeof window.loadQ2048Leaderboard === 'function') {
      window.loadQ2048Leaderboard(true);
    } else if (gameType === 'tetris' && typeof window.loadTetrisLeaderboard === 'function') {
      window.loadTetrisLeaderboard(true);
    } else if (gameType === 'bubble' && typeof window.loadBubbleLeaderboard === 'function') {
      window.loadBubbleLeaderboard(true);
    }
    if (typeof window.invalidateGrandPrixCache === 'function') {
      window.invalidateGrandPrixCache();
    }
  } catch (uiErr) {
    console.warn("[submitHighScoreToDB] UI leaderboard refresh warning:", uiErr);
  }
}
window.submitHighScoreToDB = submitHighScoreToDB;
window.submitArcadeHighScore = submitHighScoreToDB;


// --- Social Auth (Google Passwordless) & Wallet Account Linking ---

export async function loginWithGoogle() {
  localStorage.removeItem('polygame_user_logged_out');
  if (!supabase) {
    if (window.triggerToast) window.triggerToast('Database connection not ready', 'error');
    return;
  }
  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin + window.location.pathname
      }
    });
    if (error) throw error;
  } catch (err) {
    console.error('[loginWithGoogle] Error:', err);
    if (window.triggerToast) window.triggerToast('Google Sign-In failed: ' + err.message, 'error');
  }
}
window.loginWithGoogle = loginWithGoogle;

export async function linkWalletToAccount(address) {
  if (!supabase) return false;
  
  if (!isValidEthereumAddress(address)) {
    if (window.triggerToast) window.triggerToast("Invalid Polygon wallet address. Addresses must start with 0x and be 42 characters long.", "error");
    return false;
  }
  
  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user?.id;

  if (!userId) {
    if (window.triggerToast) window.triggerToast('Please log in with Google first before linking a wallet.', 'warning');
    return false;
  }

  // Security Pre-Check: Prevent linking a wallet address that ALREADY belongs to another account in DB
  try {
    const normAddr = address.toLowerCase();
    const { data: existingRows } = await supabase
      .from('users')
      .select('user_id, player_id, linked_wallet_address')
      .or(`player_id.ilike.${normAddr},linked_wallet_address.ilike.${normAddr}`)
      .order('created_at', { ascending: true })
      .limit(1);
    const existingUser = (Array.isArray(existingRows) && existingRows.length > 0) ? existingRows[0] : null;

    if (existingUser && existingUser.user_id !== userId) {
      if (window.triggerToast) {
        window.triggerToast(`⚠️ Linking Rejected: Wallet address ${formatShortAddress(address)} is already registered to a separate account in the database.`, 'error');
      }
      return false;
    }
  } catch (chkErr) {
    console.error('[linkWalletToAccount] Collision check error:', chkErr);
  }

  try {
    const { data, error } = await executeAuthenticatedRpc('link_wallet_to_account', {
      p_wallet: address.toLowerCase(),
      p_user_id: userId
    });

    if (error) throw error;

    if (!data.success) {
      if (window.triggerToast) window.triggerToast(data.message, 'error');
      return false;
    }

    appState.update({ linkedWalletAddress: address, walletProvider: 'google_linked' });
    if (window.triggerToast) window.triggerToast('Wallet linked to your Google account!', 'success');
    return true;
  } catch (err) {
    console.error('[linkWalletToAccount] Error:', err);
    if (window.triggerToast) window.triggerToast('Failed to link wallet: ' + err.message, 'error');
    return false;
  }
}
window.linkWalletToAccount = linkWalletToAccount;

export async function deleteUserAccount() {
  if (window.triggerToast) {
    window.triggerToast("🛡️ Account deletion via client is disabled. Please contact platform administration to request data removal.", "warning");
  }
}
window.deleteUserAccount = deleteUserAccount;

let _syncAuthInFlight = null;
let _lastSyncedAuthUserId = null;
let _lastSyncedAuthTime = 0;
const AUTH_SYNC_COOLDOWN_MS = 60 * 1000; // 60s cooldown prevents INITIAL_SESSION & cross-tab SIGNED_IN query storms

export async function initAuthListeners() {
  if (!supabase) return;

  try {
    const isLoggedOut = localStorage.getItem('polygame_user_logged_out') === 'true';
    if (!isLoggedOut) {
      // Proactively refresh expired tokens on page load before syncing user
      await ensureValidSupabaseSession(false);
    }
    const { data: { session } } = await supabase.auth.getSession();
    if (!isLoggedOut && session?.user) {
      await syncAuthenticatedUser(session.user);
    }

    supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN') {
        localStorage.removeItem('polygame_user_logged_out');
      }
      if (localStorage.getItem('polygame_user_logged_out') === 'true') {
        return;
      }
      if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.user) {
        await syncAuthenticatedUser(session.user);
      }
    });
  } catch (err) {
    console.error('[initAuthListeners] Error initializing Supabase auth listener:', err);
  }
}

async function syncAuthenticatedUser(user, force = false) {
  if (!user || !supabase) return;
  localStorage.removeItem('polygame_user_logged_out');

  const now = Date.now();
  if (!force && _lastSyncedAuthUserId === user.id && (now - _lastSyncedAuthTime < AUTH_SYNC_COOLDOWN_MS)) {
    return;
  }
  if (_syncAuthInFlight && _lastSyncedAuthUserId === user.id) {
    return await _syncAuthInFlight;
  }

  _lastSyncedAuthUserId = user.id;
  _lastSyncedAuthTime = now;

  _syncAuthInFlight = (async () => {
    let activeAppState = getAppState();
    if (!activeAppState || !activeAppState.state) {
      const StateClass = (typeof PolyState !== 'undefined') ? PolyState : (typeof window !== 'undefined' ? window.PolyState : null);
      if (StateClass) {
        window.appState = new StateClass();
        activeAppState = window.appState;
      }
    }
    if (!activeAppState || !activeAppState.state) {
      console.error("[syncAuthenticatedUser] Critical error: PolyState instance is uninitialized");
      return;
    }

    try {
      // Generate deterministic short internal player_id for Google accounts before real Web3 wallet is linked
      const internalWallet = ('0xpgt' + user.id.replace(/-/g, '').substring(0, 8)).toLowerCase();

      // Match user_id, web3_auth_id, or deterministic player_id in a single query to avoid 3x fallback queries
      let { data: initialRows, error } = await supabase
        .from('users')
        .select('*')
        .or(`user_id.eq.${user.id},web3_auth_id.eq.${user.id},player_id.eq.${internalWallet}`)
        .order('created_at', { ascending: true })
        .limit(1);
      let userRow = (Array.isArray(initialRows) && initialRows.length > 0) ? initialRows[0] : null;

      const rawGoogleName = user.user_metadata?.full_name || user.user_metadata?.name || '';
      const initialUsername = (rawGoogleName && !rawGoogleName.includes('@')) ? rawGoogleName : '';

      if (!userRow) {
        let existingWalletRow = null;

      // Check if a standalone Web3 profile already exists for the active wallet (user_id IS NULL)
      let existingStandaloneRow = null;
      let detectedWeb3 = null;
      try {
        const signerObj = (typeof realSigner !== 'undefined' && realSigner) ? realSigner : (typeof window !== 'undefined' ? window.realSigner : null);
        if (signerObj) detectedWeb3 = (await signerObj.getAddress()).toLowerCase();
      } catch (e) {}
      if (!detectedWeb3 && typeof window !== 'undefined' && window.ethereum && window.ethereum.selectedAddress) {
        detectedWeb3 = window.ethereum.selectedAddress.toLowerCase();
      }
      if (!detectedWeb3 && activeAppState?.state?.linkedWalletAddress) {
        const candidate = activeAppState.state.linkedWalletAddress.toLowerCase();
        if (!candidate.startsWith('0xpgt') && !candidate.startsWith('0xg') && candidate.length === 42) {
          detectedWeb3 = candidate;
        }
      }

      if (detectedWeb3 && !existingWalletRow) {
        try {
          const { data: standaloneRows } = await supabase
            .from('users')
            .select('*')
            .or(`linked_wallet_address.ilike.${detectedWeb3},player_id.ilike.${detectedWeb3}`)
            .order('created_at', { ascending: true })
            .limit(1);
          if (Array.isArray(standaloneRows) && standaloneRows.length > 0) {
            existingStandaloneRow = standaloneRows[0];
          }
        } catch (stErr) {
          console.warn("[syncAuthenticatedUser] Existing wallet lookup notice:", stErr);
        }
      }

      if (existingWalletRow) {
        userRow = existingWalletRow;
        const up = { 
          user_id: user.id, 
          app_version: APP_VERSION ? `v${APP_VERSION}` : 'v1.5.033'
        };
        if (!userRow.username && initialUsername) up.username = initialUsername;
        await supabase.from('users').update(up).eq('user_id', user.id);
      } else if (existingStandaloneRow) {
        // Adopt and link existing profile instead of inserting duplicate empty row!
        userRow = existingStandaloneRow;
        const up = {
          app_version: APP_VERSION ? `v${APP_VERSION}` : 'v1.5.033'
        };
        if (!userRow.user_id) {
          up.user_id = user.id;
          up.auth_provider = user.app_metadata?.provider || 'web3';
        }
        if (!userRow.username && initialUsername) up.username = initialUsername;
        if (!userRow.linked_wallet_address) up.linked_wallet_address = detectedWeb3;
        await supabase.from('users').update(up).eq('player_id', userRow.player_id);
        if (window.POLY_DEBUG) console.log(`[syncAuthenticatedUser] Seamlessly adopted existing profile ${userRow.player_id} into session.`);
      } else {
        const providerName = user.app_metadata?.provider || 'google';
        const newRecord = {
          user_id: user.id,
          player_id: internalWallet,
          username: initialUsername,
          auth_provider: providerName,
          signup_source: getSignupSource(),
          balance_pgt: 0.0,
          staked_balance_pgt: 0.0,
          app_version: APP_VERSION ? `v${APP_VERSION}` : 'v1.5.033',
          created_at: new Date().toISOString()
        };
        if (detectedWeb3) {
          newRecord.linked_wallet_address = detectedWeb3;
        }
        let { data: inserted, error: insertErr } = await supabase
          .from('users')
          .insert(newRecord)
          .select('*')
          .maybeSingle();

        if (insertErr && (insertErr.code === 'PGRST204' || (insertErr.message && insertErr.message.includes('signup_source')))) {
          delete newRecord.signup_source;
          ({ data: inserted, error: insertErr } = await supabase
            .from('users')
            .insert(newRecord)
            .select('*')
            .maybeSingle());
        }
        
        if (inserted) {
          inserted._isBrandNewSignup = true;
          userRow = inserted;
        }
      }
    }

    if (userRow) {
      // Keep app_version fresh in database only when version actually changed
      const targetAppVersion = APP_VERSION ? `v${APP_VERSION}` : 'v1.5.033';
      if (userRow.app_version !== targetAppVersion && userRow.player_id) {
        userRow.app_version = targetAppVersion;
        try {
          supabase.from('users').update({ app_version: targetAppVersion }).eq('player_id', userRow.player_id).then(() => {});
        } catch (e) {}
      }
      // Only set username if real name is available and db username is blank
      if ((!userRow.username || userRow.username.trim() === '') && initialUsername && userRow.player_id) {
        userRow.username = initialUsername;
        try {
          await supabase.from('users').update({ username: initialUsername }).eq('player_id', userRow.player_id);
        } catch (e) {}
      }

      // Primary wallet for Google accounts is ALWAYS the internal address 0xpgt... to guarantee single account integrity
      let activeWallet = userRow.player_id || internalWallet;
      if (!activeWallet || activeWallet.trim() === '' || (!activeWallet.toLowerCase().startsWith('0xpgt') && !activeWallet.toLowerCase().startsWith('0xg'))) {
        activeWallet = internalWallet;
        userRow.player_id = internalWallet;
        try {
          await supabase.from('users').update({ player_id: internalWallet }).eq('user_id', user.id);
        } catch (e) {}
      }

      // Check for pending referral link click & bind 4-tier downlines for Google / Email accounts
      const pendingRef = localStorage.getItem('polygame_pending_referral') || sessionStorage.getItem('polygame_pending_referral');
      const userPid = userRow.player_id || internalWallet;
      if (pendingRef && userRow && userPid) {
        try {
          const { data: bindRes } = await supabase.rpc('bind_referral_code', {
            p_user_wallet: userPid.toLowerCase(),
            p_ref_code: pendingRef
          });
          if (bindRes && bindRes.success) {
            if (window.triggerToast) {
              window.triggerToast("🎉 Referral applied across 4-Tier network!", "success");
            }
          } else if (bindRes && bindRes.message) {
            if (window.POLY_DEBUG) console.log("[syncAuthenticatedUser] Referral bind result:", bindRes.message);
          }
        } catch (err) {
          console.warn("[syncAuthenticatedUser] Failed to bind referral code via RPC:", err);
        }
        localStorage.removeItem('polygame_pending_referral');
        sessionStorage.removeItem('polygame_pending_referral');
      }

      let activeWeb3Address = null;
      const signerObj = (typeof realSigner !== 'undefined' && realSigner) ? realSigner : (typeof window !== 'undefined' ? window.realSigner : null);
      if (signerObj) {
        try { activeWeb3Address = (await signerObj.getAddress()).toLowerCase(); } catch (e) {}
      }
      const isWeb3 = activeWeb3Address && (!activeWeb3Address.startsWith('0xpgt') && !activeWeb3Address.startsWith('0xg')) && activeWeb3Address.length === 42;
      let linked = userRow.linked_wallet_address || '';

      if (isWeb3) {
        // Security Pre-Check A: Permanent Wallet Lock
        if (userRow.linked_wallet_address && userRow.linked_wallet_address.trim() !== '') {
          if (userRow.linked_wallet_address.toLowerCase() !== activeWeb3Address) {
            console.warn(`[syncAuthenticatedUser] Google account is permanently linked to ${userRow.linked_wallet_address}. Disconnecting mismatched wallet ${activeWeb3Address}.`);
            if (window.triggerToast) {
              window.triggerToast(`⚠️ Account permanently linked to ${formatShortAddress(userRow.linked_wallet_address)}. Disconnected external wallet ${formatShortAddress(activeWeb3Address)}.`, 'warning');
            }
            setWeb3Provider(null);
            setRealSigner(null);
            linked = userRow.linked_wallet_address;
          }
        } else {
          // Security Pre-Check B: Check if active Web3 wallet belongs to another account in DB
          try {
            const { data: existingWeb3Rows } = await supabase
              .from('users')
              .select('user_id, player_id, linked_wallet_address')
              .or(`player_id.ilike.${activeWeb3Address},linked_wallet_address.ilike.${activeWeb3Address}`)
              .order('created_at', { ascending: true })
              .limit(1);
            const existingWeb3Row = (Array.isArray(existingWeb3Rows) && existingWeb3Rows.length > 0) ? existingWeb3Rows[0] : null;

            if (existingWeb3Row && existingWeb3Row.user_id && existingWeb3Row.user_id !== user.id) {
              console.warn(`[syncAuthenticatedUser] Active Web3 wallet ${activeWeb3Address} belongs to another account. Disconnecting wallet.`);
              if (window.triggerToast) {
                window.triggerToast(`⚠️ Active wallet ${formatShortAddress(activeWeb3Address)} is registered to another account. Disconnected wallet.`, 'warning');
              }
              setWeb3Provider(null);
              setRealSigner(null);
              linked = '';
            } else {
              const { data: rpcRes } = await executeAuthenticatedRpc('link_wallet_to_account', {
                p_wallet: activeWeb3Address,
                p_user_id: user.id
              });
              if (rpcRes && rpcRes.success && rpcRes.merged_pgt > 0) {
                triggerToast(`🎉 Merged +${rpcRes.merged_pgt} PGT & game scores into your account!`, 'success');
              }
              linked = activeWeb3Address;
            }
          } catch (e) {
            console.error("[syncAuthenticatedUser] Link error:", e);
          }
        }
      }

      const rawLastClaim = userRow.last_faucet_claim || userRow.last_claim_time;
      const lastClaimTs = rawLastClaim ? new Date(rawLastClaim).getTime() : null;

      // Fetch active stakes strictly for this Google account's canonical player_id
      let stakesData = [];
      try {
        const { data: sData, error: sErr } = await supabase.rpc('get_user_stakes', { p_wallet: activeWallet });
        if (sData && sData.success) {
          stakesData = sData.stakes;
        } else if (userRow.stakes) {
          stakesData = userRow.stakes;
        }
      } catch (stkErr) {
        stakesData = userRow.stakes || [];
      }

      // Restore 100% of Database User Data
      if (userRow.username && userRow.username.trim() !== '') {
        activeAppState.state.username = userRow.username;
      }
      activeAppState.state.balancePgt = parseFloat(userRow.balance_pgt || 0);
      activeAppState.state.gameHighScore = parseInt(userRow.game_highscore || 0, 10);
      activeAppState.state.invadersHighScore = parseInt(userRow.invaders_highscore || 0, 10);
      activeAppState.state.alltimeGameHighScore = parseInt(userRow.alltime_game_highscore || userRow.game_highscore || 0, 10);
      activeAppState.state.alltimeInvadersHighScore = parseInt(userRow.alltime_invaders_highscore || userRow.invaders_highscore || 0, 10);
      activeAppState.state.alltimeDriftHighScore = parseInt(userRow.alltime_drift_highscore || userRow.drift_highscore || 0, 10);
      activeAppState.state.driftHighScore = parseInt(userRow.drift_highscore || 0, 10);
      activeAppState.state.lastClaimTime = lastClaimTs;
      activeAppState.state.claimStreak = parseInt(userRow.faucet_streak !== undefined ? userRow.faucet_streak : (userRow.claim_streak || 0), 10);
      if (Array.isArray(userRow.owned_nfts) && (userRow.owned_nfts.length >= (activeAppState.state.ownedNfts || []).length || (activeAppState.state.ownedNfts || []).length === 0)) {
        activeAppState.state.ownedNfts = userRow.owned_nfts;
      }
      activeAppState.state.crateNfts = userRow.crate_nfts || [];
      activeAppState.state.relics = mergeRelicsObjects(userRow.relics, activeAppState.state.relics);
      activeAppState.state.equippedNft = userRow.equipped_nft || null;
      activeAppState.state.stakes = stakesData;
      activeAppState.state.stakedBalancePgt = parseFloat(userRow.staked_balance_pgt || 0);
      activeAppState.state.totalStakingYield = parseFloat(userRow.total_staking_yield || 0);
      activeAppState.state.totalEarned = parseFloat(userRow.total_earned || 0);
      let validGoogleRefCode = userRow.referral_code;
      if (!validGoogleRefCode || validGoogleRefCode.trim() === '' || validGoogleRefCode === 'EMPTY') {
        validGoogleRefCode = Math.random().toString(16).substring(2, 10);
        userRow.referral_code = validGoogleRefCode;
        try {
          supabase.from('users').update({ referral_code: validGoogleRefCode }).eq('user_id', user.id).then(() => {});
        } catch (e) {}
      }
      activeAppState.state.referralCode = validGoogleRefCode;
      activeAppState.state.referralsCount = parseInt(userRow.referrals_count || 0, 10);
      activeAppState.state.referralsL1 = parseInt(userRow.referrals_l1 || 0, 10);
      activeAppState.state.referralsL2 = parseInt(userRow.referrals_l2 || 0, 10);
      activeAppState.state.referralsL3 = parseInt(userRow.referrals_l3 || 0, 10);
      activeAppState.state.referralsL4 = parseInt(userRow.referrals_l4 || 0, 10);
      activeAppState.state.unclaimedReferralPgt = parseFloat(userRow.unclaimed_referral_pgt || 0);
      activeAppState.state.unclaimedReferralPol = parseFloat(userRow.unclaimed_referral_pol || 0);
      activeAppState.state.totalReferralPol = parseFloat(userRow.total_referral_pol || 0);
      activeAppState.state.unclaimedVipFaucetPol = parseFloat(userRow.unclaimed_vip_faucet_pol || 0);
      activeAppState.state.totalVipFaucetPol = parseFloat(userRow.total_vip_faucet_pol || 0);
      const rawLastVipClaimSocial = userRow.last_vip_faucet_claim;
      activeAppState.state.lastVipFaucetClaim = rawLastVipClaimSocial ? new Date(rawLastVipClaimSocial).getTime() : null;
      activeAppState.state.vipFaucetStreak = parseInt(userRow.vip_faucet_streak || 0, 10);
      activeAppState.state.isAmbassador = !!userRow.is_ambassador;
      activeAppState.state.totalReferralCommission = parseFloat(userRow.total_referral_commission || 0);
      activeAppState.state.dexLiquidityUsd = parseFloat(userRow.dex_liquidity_usd || 0);
      if (userRow.dex_liquidity_usd > 0 && !activeAppState.state.liquidityUsdAmount) {
        activeAppState.state.liquidityUsdAmount = parseFloat(userRow.dex_liquidity_usd);
      }

      // Non-destructive activity merge for social logins
      const dbActivitiesSocial = Array.isArray(userRow.activities) ? userRow.activities : [];
      const localActivitiesSocial = Array.isArray(activeAppState.state.activities) ? activeAppState.state.activities : [];
      const mergedActivitiesSocial = [...localActivitiesSocial];
      dbActivitiesSocial.forEach(dbAct => {
        if (!dbAct || typeof dbAct !== 'object') return;
        const exists = mergedActivitiesSocial.some(locAct => 
          locAct.action === dbAct.action && locAct.time === dbAct.time && locAct.reward === dbAct.reward
        );
        if (!exists) {
          mergedActivitiesSocial.push(dbAct);
        }
      });
      activeAppState.state.activities = mergedActivitiesSocial.slice(0, 20);

      const gameHigh = parseInt(userRow.game_highscore || 0, 10);
      const alltimeGameHigh = Math.max(parseInt(userRow.alltime_game_highscore || 0, 10), gameHigh);
      const invHigh = parseInt(userRow.invaders_highscore || 0, 10);
      const alltimeInvHigh = Math.max(parseInt(userRow.alltime_invaders_highscore || 0, 10), invHigh);
      const driftHigh = parseInt(userRow.drift_highscore || 0, 10);
      const alltimeDriftHigh = Math.max(parseInt(userRow.alltime_drift_highscore || 0, 10), driftHigh);
      const stackHigh = parseInt(userRow.stacker_highscore || 0, 10);
      const alltimeStackHigh = Math.max(parseInt(userRow.alltime_stacker_highscore || 0, 10), stackHigh);
      const skeetHigh = parseInt(userRow.skeet_highscore || 0, 10);
      const alltimeSkeetHigh = Math.max(parseInt(userRow.alltime_skeet_highscore || 0, 10), skeetHigh);
      const defenseHigh = parseInt(userRow.defense_highscore || 0, 10);
      const alltimeDefenseHigh = Math.max(parseInt(userRow.defense_alltime_best || 0, 10), defenseHigh);
      const runnerHigh = parseInt(userRow.runner_highscore || 0, 10);
      const alltimeRunnerHigh = Math.max(parseInt(userRow.alltime_runner_highscore || 0, 10), runnerHigh);
      const q2048High = parseInt(userRow.q2048_highscore || 0, 10);
      const alltimeQ2048High = Math.max(parseInt(userRow.alltime_q2048_highscore || 0, 10), q2048High);
      const tetrisHigh = parseInt(userRow.tetris_highscore || 0, 10);
      const alltimeTetrisHigh = Math.max(parseInt(userRow.alltime_tetris_highscore || 0, 10), tetrisHigh);
      const bubbleHigh = parseInt(userRow.bubble_highscore || 0, 10);
      const alltimeBubbleHigh = Math.max(parseInt(userRow.alltime_bubble_highscore || 0, 10), bubbleHigh);

      activeAppState.state.playerId = userPid;
      activeAppState.state.vipUntil = userRow.vip_until || null;
      activeAppState.state.vipLevel = Number(userRow.vip_level != null ? userRow.vip_level : (userRow.vip_until ? 2 : 0));
      activeAppState.state.isAdmin = !!userRow.is_admin;
      activeAppState.state.gameHighScore = gameHigh;
      activeAppState.state.invadersHighScore = invHigh;
      activeAppState.state.driftHighScore = driftHigh;
      activeAppState.state.stackerHighScore = stackHigh;
      activeAppState.state.catcherHighScore = stackHigh;
      activeAppState.state.skeetHighScore = skeetHigh;
      activeAppState.state.defenseHighScore = defenseHigh;
      activeAppState.state.runnerHighScore = runnerHigh;
      activeAppState.state.q2048HighScore = q2048High;
      activeAppState.state.tetrisHighScore = tetrisHigh;
      activeAppState.state.bubbleHighScore = bubbleHigh;
      activeAppState.state.alltimeGameHighScore = alltimeGameHigh;
      activeAppState.state.alltimeInvadersHighScore = alltimeInvHigh;
      activeAppState.state.alltimeDriftHighScore = alltimeDriftHigh;
      activeAppState.state.alltimeStackerHighScore = alltimeStackHigh;
      activeAppState.state.alltimeCatcherHighScore = alltimeStackHigh;
      activeAppState.state.alltimeSkeetHighScore = alltimeSkeetHigh;
      activeAppState.state.alltimeDefenseHighScore = alltimeDefenseHigh;
      activeAppState.state.alltimeRunnerHighScore = alltimeRunnerHigh;
      activeAppState.state.alltimeQ2048HighScore = alltimeQ2048High;
      activeAppState.state.alltimeTetrisHighScore = alltimeTetrisHigh;
      activeAppState.state.alltimeBubbleHighScore = alltimeBubbleHigh;

      activeAppState.state.weeklyFaucetClaims = parseInt(userRow.weekly_faucet_claims || 0, 10);
      activeAppState.state.weeklyGamesPlayed = parseInt(userRow.weekly_games_played || 0, 10);
      activeAppState.state.weeklyActiveTier = parseInt(userRow.weekly_active_tier || 0, 10);
      activeAppState.state.lastWeeklyActiveTier = parseInt(userRow.last_weekly_active_tier || 0, 10);
      activeAppState.state.totalArcadePlays = parseInt(userRow.total_arcade_plays || 0, 10);

      // Restore PolySpace Mining Data
      if (userRow.space_state && typeof userRow.space_state === 'object' && Object.keys(userRow.space_state).length > 0) {
        activeAppState.state.spaceState = { ...userRow.space_state };
        activeAppState._spaceStateLoaded = true;
        try {
          localStorage.setItem('polyspace_state', JSON.stringify(activeAppState.state.spaceState));
        } catch (_) {}
      }

      // Restore Equipped Starship from dedicated equipped_starship column (with space_state fallback)
      const restoredShip = userRow.equipped_starship || (userRow.space_state && userRow.space_state.equippedStarship);
      if (restoredShip && typeof restoredShip === 'object' && Object.keys(restoredShip).length > 0 && !restoredShip.isDemo && restoredShip.tokenId && restoredShip.tokenId > 0 && !String(restoredShip.name || '').toLowerCase().includes('demo')) {
        activeAppState.state.equippedStarship = restoredShip;
        if (activeAppState.isUserAuthenticated()) {
          try {
            localStorage.setItem('polygame_equipped_starship', JSON.stringify(restoredShip));
          } catch (e) {}
        }
      } else {
        activeAppState.state.equippedStarship = null;
        try {
          localStorage.removeItem('polygame_equipped_starship');
        } catch (e) {}
      }

      // Restore starship fleet across devices if available in space_state
      if (userRow.space_state && Array.isArray(userRow.space_state.starshipFleet) && userRow.space_state.starshipFleet.length > 0) {
        const validFleet = userRow.space_state.starshipFleet.filter(s => s && !s.isDemo && s.tokenId && s.tokenId > 0 && !String(s.name || '').toLowerCase().includes('demo'));
        if (validFleet.length > 0) {
          try {
            localStorage.setItem('polygame_user_fleet', JSON.stringify(validFleet));
          } catch (e) {}
        }
      }

      if (window.polySpace && typeof window.polySpace.loadSpaceState === 'function') {
        window.polySpace.loadSpaceState();
      }
      updateSpaceNavBadge();

      const isWeb3Active = !!(window.realSigner && window.web3Provider && linked && activeWeb3Address && linked.toLowerCase() === activeWeb3Address.toLowerCase());

      activeAppState.state.createdAt = userRow.created_at || null;

      const effectiveProvider = (user.app_metadata?.provider || userRow.auth_provider || (user.email ? 'google' : 'web3'));
      const isGoogleAccount = (effectiveProvider === 'google' || !!user.email);
      const isWeb3Account = (effectiveProvider === 'web3' || !user.email);

      activeAppState.update({
        playerId: userPid,
        authUserId: user.id,
        authUserEmail: user.email || null,
        authProvider: effectiveProvider,
        walletConnected: isWeb3Active || (isWeb3Account && !!activeWeb3Address),
        walletProvider: isGoogleAccount ? (isWeb3Active ? 'google_linked' : 'google') : (activeAppState.state.walletProvider || 'metamask'),
        walletAddress: activeWallet,
        linkedWalletAddress: linked,
        dexLiquidityUsd: parseFloat(userRow.dex_liquidity_usd || activeAppState.state.dexLiquidityUsd || 0),
        vipUntil: userRow.vip_until || null,
        vipLevel: Number(userRow.vip_level != null ? userRow.vip_level : (userRow.vip_until ? 2 : 0)),
        weeklyFaucetClaims: parseInt(userRow.weekly_faucet_claims || 0, 10),
        weeklyGamesPlayed: parseInt(userRow.weekly_games_played || 0, 10),
        weeklyActiveTier: parseInt(userRow.weekly_active_tier || 0, 10),
        lastWeeklyActiveTier: parseInt(userRow.last_weekly_active_tier || 0, 10),
        totalArcadePlays: parseInt(userRow.total_arcade_plays || 0, 10),
        createdAt: userRow.created_at || null,
        isAdmin: !!userRow.is_admin,
        isAmbassador: !!userRow.is_ambassador,
        gameHighScore: gameHigh,
        invadersHighScore: invHigh,
        driftHighScore: driftHigh,
        catcherHighScore: stackHigh,
        stackerHighScore: stackHigh,
        skeetHighScore: skeetHigh,
        defenseHighScore: defenseHigh,
        runnerHighScore: runnerHigh,
        q2048HighScore: q2048High,
        tetrisHighScore: tetrisHigh,
        bubbleHighScore: bubbleHigh,
        alltimeGameHighScore: alltimeGameHigh,
        alltimeInvadersHighScore: alltimeInvHigh,
        alltimeDriftHighScore: alltimeDriftHigh,
        alltimeStackerHighScore: alltimeStackHigh,
        alltimeCatcherHighScore: alltimeStackHigh,
        alltimeSkeetHighScore: alltimeSkeetHigh,
        alltimeDefenseHighScore: alltimeDefenseHigh,
        alltimeRunnerHighScore: alltimeRunnerHigh,
        alltimeQ2048HighScore: alltimeQ2048High,
        alltimeTetrisHighScore: alltimeTetrisHigh,
        alltimeBubbleHighScore: alltimeBubbleHigh
      });

      // Background on-chain fleet, balance & DEX LP queries run AFTER activeAppState.update()
      // so linkedWalletAddress and playerId are populated in state.
      const targetWalletRestore = linked || activeAppState.getActiveWeb3Address();
      if (targetWalletRestore && !targetWalletRestore.startsWith('0xpgt') && !targetWalletRestore.startsWith('0xg')) {
        if (typeof window !== 'undefined' && typeof window.refreshOnChainBalances === 'function') {
          window.refreshOnChainBalances();
        }
        if (typeof window !== 'undefined' && typeof window.syncUserLiquidity === 'function') {
          setTimeout(() => {
            window.syncUserLiquidity();
          }, 300);
        }
        if (typeof window !== 'undefined' && window.PolyHangar && typeof window.PolyHangar.syncFleetFromChain === 'function') {
          setTimeout(() => {
            window.PolyHangar.syncFleetFromChain(targetWalletRestore, false);
          }, 600);
        }
      }

      if (typeof window.checkFaucetCooldown === 'function') {
        window.checkFaucetCooldown();
      }
      if (typeof window.syncAmbassadorProfileBadge === 'function') {
        window.syncAmbassadorProfileBadge();
      }
      if (typeof window.syncProfileView === 'function') {
        window.syncProfileView();
      }
      if (typeof window.renderNftInventory === 'function') {
        window.renderNftInventory();
      }
      if (typeof window.hydrateAndRenderRelicsVault === 'function') {
        window.hydrateAndRenderRelicsVault();
      } else if (typeof window.renderRelicsVault === 'function') {
        window.renderRelicsVault();
      }
      if (typeof window.updateStakingUI === 'function') {
        window.updateStakingUI();
      }
      activeAppState.state.bonusWheelSpins = Math.max(0, parseInt(userRow.bonus_wheel_spins || 0, 10));
      restoreDailyQuestsFromDb(activeAppState, userRow.daily_quests);
      maybeAutoLaunchWelcomeWheel(activeAppState, userRow, !!userRow._isBrandNewSignup);
      if (typeof window.updateGameTileBadges === 'function') {
        window.updateGameTileBadges();
      }
      if (typeof window.loadTopWeeklyArcadePlayers === 'function') {
        window.loadTopWeeklyArcadePlayers();
      }
      if (typeof window.loadPlayerMessages === 'function') {
        window.loadPlayerMessages();
      }
      if (typeof window.refreshDailyGamesHubStatus === 'function') {
        window.refreshDailyGamesHubStatus();
      }

      // Ensure active view panel is rendered (guarantees Dashboard is populated)
      const currentActivePanel = document.querySelector('.view-panel.active');
      if (!currentActivePanel && typeof window.switchTab === 'function') {
        window.switchTab('dashboard');
      }

      const selectState = document.getElementById('wallet-select-state');
      const connectedState = document.getElementById('wallet-connected-state');
      const modalTitle = document.getElementById('wallet-modal-title');
      const walletDisp = document.getElementById('wallet-address-display');

      if (selectState) selectState.style.display = 'none';
      if (connectedState) connectedState.style.display = 'block';
      if (modalTitle) modalTitle.innerText = isWeb3Active ? 'Wallet Integrated' : 'Account Manager';

      const btnLinkGoogleModal = document.getElementById('btn-link-google-action');
      if (btnLinkGoogleModal) {
        if (!isGoogleAccount) {
          btnLinkGoogleModal.style.display = 'block';
        } else {
          btnLinkGoogleModal.style.display = 'none';
        }
      }

      const isInternalAddr = (addr) => !addr || addr.toLowerCase().startsWith('0xpgt') || addr.toLowerCase().startsWith('0xg');
      const realLinked = (linked && !isInternalAddr(linked)) 
        ? linked 
        : (!isInternalAddr(userRow.wallet_address) ? userRow.wallet_address : null);

      const fullAddrEl = document.getElementById('wallet-addr-full');
      if (fullAddrEl) {
        if (isGoogleAccount) {
          fullAddrEl.innerHTML = `
            <div style="color: var(--color-success); font-weight: 700; font-size: 1.05rem;">Connected with Google</div>
            <div style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.25rem;">${user.email || 'Google Account'}</div>
            ${realLinked ? `<div style="font-size: 0.75rem; color: var(--color-accent); margin-top: 0.4rem; font-family: monospace;">Linked Wallet: ${realLinked.substring(0, 6)}...${realLinked.substring(realLinked.length - 4)}</div>` : '<div style="font-size: 0.75rem; color: var(--text-dim); margin-top: 0.4rem;">No Web3 Wallet Connected</div>'}
          `;
        } else {
          fullAddrEl.innerHTML = `
            <div style="color: var(--color-success); font-weight: 700; font-size: 1.05rem;">Connected with Web3 Wallet</div>
            <div style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.25rem; font-family: monospace;">${realLinked || userPid}</div>
          `;
        }
      }
      if (walletDisp) {
        walletDisp.innerText = realLinked 
          ? realLinked.substring(0, 6) + '...' + realLinked.substring(realLinked.length - 4) 
          : (isGoogleAccount && user.email ? user.email.split('@')[0] : (userPid ? userPid.substring(0, 6) + '...' + userPid.substring(userPid.length - 4) : 'Connected'));
      }

      // Master Admin Privileges strictly require active cryptographic Web3 wallet
      const adminNav = document.getElementById('nav-item-admin');
      const adminCard = document.getElementById('profile-admin-card');
      const expectedAdmin = (ADMIN_WALLET_ADDRESS || "0x10b9993990c9ef8a212c9557cb02ad94da9a654d").toLowerCase();
      const injected = (typeof window !== 'undefined' && window.ethereum && typeof window.ethereum.selectedAddress === 'string' ? window.ethereum.selectedAddress : '').toLowerCase();
      const isMasterAdminActive = (injected && injected === expectedAdmin);
      if (isMasterAdminActive) {
        if (adminNav) adminNav.style.display = 'block';
        if (adminCard) adminCard.style.display = 'block';
      }

      // Connection confirmation banner in DevTools console
      try {
        const displayId = (realLinked || userPid || user.email || '');
        const shortId = displayId.length > 12 ? `${displayId.slice(0, 6)}...${displayId.slice(-4)}` : displayId;
        const syncLabel = isGoogleAccount ? 'Google Account Synced' : 'Web3 Account Synced';
        if (window.POLY_DEBUG) {
          console.log(
            `%c🎮 Polygon Gaming%c ${syncLabel}: ${shortId} (v${APP_VERSION})`,
            'background: linear-gradient(135deg, #7928ca, #ff0080); color: #fff; font-weight: bold; padding: 2px 8px; border-radius: 4px; font-size: 11px;',
            'color: #00f3ff; font-weight: bold; font-size: 11px;'
          );
        }
      } catch (e) {}

      // Non-blocking background NFT check for Google users with linked Web3 wallet
      setTimeout(() => {
        try {
          const linkedW = (userRow.linked_wallet_address && !isInternalAddr(userRow.linked_wallet_address)) ? userRow.linked_wallet_address : null;
          if (linkedW && linkedW.length >= 42 && typeof window.getOwnedNftsFromChain === 'function') {
            window.getOwnedNftsFromChain(linkedW).then(chainNfts => {
              if (Array.isArray(chainNfts)) {
                const currentStr = JSON.stringify([...(activeAppState.state.ownedNfts || [])].sort());
                const chainStr = JSON.stringify([...chainNfts].sort());
                if (currentStr !== chainStr) {
                  activeAppState.state.ownedNfts = chainNfts;

                  const combined = [...chainNfts, ...(activeAppState.state.crateNfts || [])];
                  if (activeAppState.state.equippedNft && !combined.includes(activeAppState.state.equippedNft)) {
                    activeAppState.state.equippedNft = null;
                  }

                  activeAppState.saveToDB();
                  if (typeof window.renderNftInventory === 'function') window.renderNftInventory();
                  if (typeof window.syncProfileView === 'function') window.syncProfileView();
                }
              }
            }).catch(err => console.warn("Background chain NFT fetch error on Google login:", err));
          }
        } catch (e) {}
      }, 1000);

      // Check for Multi-Account IP sharing (> 2 accounts on same IP)
      if (typeof window.checkMultiAccountIP === 'function') {
        window.checkMultiAccountIP(userPid || activeWallet, linked);
      }
    }
    } catch (e) {
      console.error('Error syncing authenticated social user:', e);
    }
  })();

  try {
    return await _syncAuthInFlight;
  } finally {
    _syncAuthInFlight = null;
  }
}

// Auto-initialize auth listeners when db-sync is imported
initAuthListeners();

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
function maybeAutoLaunchWelcomeWheel(activeAppState, userRow = null, isBrandNewSignup = false) {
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

let _landingRefHandled = false;

export function sanitizeReferralSource(raw) {
  return String(raw || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 48);
}

export function sanitizeTrafficSource(raw) {
  return String(raw || '').trim().toLowerCase().replace(/[^a-z0-9._:-]/g, '').slice(0, 64);
}

export function isIgnoredReferrerHost(host) {
  const cleanHost = String(host || '').trim().toLowerCase().replace(/^www\./, '');
  if (!cleanHost) return true;
  if (typeof window !== 'undefined' && window.location && cleanHost === String(window.location.hostname || '').toLowerCase().replace(/^www\./, '')) {
    return true;
  }
  if (cleanHost === 'accounts.google.com' || cleanHost === 'appleid.apple.com' || cleanHost === 'challenges.cloudflare.com') {
    return true;
  }
  if (cleanHost.endsWith('.supabase.co')) return true;
  return false;
}

export function stripRefFromUrlString(href) {
  const url = new URL(href);
  url.searchParams.delete('ref');
  const searchStr = url.searchParams.toString();
  return url.pathname + (searchStr ? `?${searchStr}` : '') + (url.hash || '');
}

export function getSignupSource() {
  try {
    const src =
      sessionStorage.getItem('pg_referral_source') ||
      sessionStorage.getItem('pg_session_source') ||
      localStorage.getItem('pg_first_touch_source') ||
      'direct';
    return sanitizeTrafficSource(src) || 'direct';
  } catch (e) {
    return 'direct';
  }
}

export function initLandingReferralTracking() {
  if (_landingRefHandled || typeof window === 'undefined') return;
  _landingRefHandled = true;

  try {
    const params = new URLSearchParams(window.location.search || '');
    const rawRef = params.get('ref');
    const cleanRef = sanitizeReferralSource(rawRef);

    // Inspect UTM tags (e.g. a-ads:212585_2388131)
    let utmTag = '';
    try {
      const utmSource = (params.get('utm_source') || '').trim();
      const utmTerm = (params.get('utm_term') || '').trim();
      if (utmSource) {
        utmTag = sanitizeTrafficSource(
          (utmTerm && !utmTerm.includes('{{'))
            ? `${utmSource}:${utmTerm}`
            : utmSource
        );
        if (utmTag) sessionStorage.setItem('polygame_utm_tag', utmTag);
      } else {
        utmTag = sanitizeTrafficSource(sessionStorage.getItem('polygame_utm_tag'));
      }
    } catch (e) {}

    // Inspect external document.referrer while filtering out OAuth / CAPTCHA / self hops
    let externalReferrerHost = '';
    if (typeof document !== 'undefined' && document.referrer) {
      try {
        const u = new URL(document.referrer);
        const host = u.hostname ? u.hostname.replace(/^www\./, '').toLowerCase() : '';
        if (host && !isIgnoredReferrerHost(host)) {
          externalReferrerHost = sanitizeTrafficSource(host);
        }
      } catch (e) {}
    }

    if (cleanRef) {
      try {
        sessionStorage.setItem('pg_referral_source', cleanRef);
        if (!localStorage.getItem('polygame_pending_referral')) {
          localStorage.setItem('polygame_pending_referral', cleanRef);
        }
        if (!sessionStorage.getItem('polygame_pending_referral')) {
          sessionStorage.setItem('polygame_pending_referral', cleanRef);
        }
      } catch (e) {}

      // Immediately clean ?ref= from the address bar while preserving other query params and hash
      try {
        if (window.history && typeof window.history.replaceState === 'function') {
          const cleanPath = stripRefFromUrlString(window.location.href);
          window.history.replaceState({}, '', cleanPath);
        }
      } catch (e) {}
    }

    const landingSource = sanitizeTrafficSource(cleanRef || utmTag || externalReferrerHost || '');
    try {
      if (landingSource) {
        sessionStorage.setItem('pg_session_source', landingSource);
        const existingFirstTouch = localStorage.getItem('pg_first_touch_source');
        if (!existingFirstTouch || existingFirstTouch === 'direct') {
          localStorage.setItem('pg_first_touch_source', landingSource);
        }
      } else if (!localStorage.getItem('pg_first_touch_source')) {
        localStorage.setItem('pg_first_touch_source', 'direct');
      }
    } catch (e) {}
  } catch (e) {
    if (window.POLY_DEBUG) console.warn('[initLandingReferralTracking] Notice:', e);
  }
}
if (typeof window !== 'undefined') {
  window.initLandingReferralTracking = initLandingReferralTracking;
  window.getSignupSource = getSignupSource;
  initLandingReferralTracking();
}

// --- Native Privacy-First Daily Traffic & Guest Analytics ---

export async function trackDailyVisit() {
  if (typeof window !== 'undefined' && typeof window.isAnyArcadeGamePlaying === 'function' && window.isAnyArcadeGamePlaying()) return;
  if (!supabase) return;
  try {
    const today = new Date().toISOString().split('T')[0];
    const sessionKey = 'polygame_session_visit_' + today;
    if (sessionStorage.getItem(sessionKey)) {
      return; // Already recorded for this active browser session today
    }

    const activeSt = getAppState();
    const pid = activeSt?.state?.playerId || activeSt?.state?.walletAddress || localStorage.getItem('polygame_wallet_address') || '0xguest_anon';
    const isGuest = !activeSt?.state?.authUserId && !activeSt?.state?.walletConnected && String(pid).toLowerCase().startsWith('0xguest');

    // Prioritize incoming ?ref= source -> UTM source/term -> external referrer hostname (excluding OAuth hops) -> session/first-touch source -> 'direct'
    let savedRefSource = '';
    try {
      savedRefSource = sanitizeReferralSource(sessionStorage.getItem('pg_referral_source'));
    } catch (e) {}

    let utmRef = '';
    try {
      const params = new URLSearchParams(window.location.search || '');
      const utmSource = (params.get('utm_source') || '').trim();
      const utmTerm = (params.get('utm_term') || '').trim();
      if (utmSource) {
        utmRef = (utmTerm && !utmTerm.includes('{{'))
          ? `${utmSource.toLowerCase()}:${utmTerm}`
          : utmSource.toLowerCase();
        sessionStorage.setItem('polygame_utm_tag', utmRef);
      } else {
        utmRef = sessionStorage.getItem('polygame_utm_tag') || '';
      }
    } catch (e) {}

    let referrerHost = '';
    if (typeof document !== 'undefined' && document.referrer) {
      try {
        const u = new URL(document.referrer);
        const host = u.hostname ? u.hostname.replace(/^www\./, '').toLowerCase() : '';
        if (host && !isIgnoredReferrerHost(host)) {
          referrerHost = host;
        }
      } catch (e) {}
    }

    let persistedSource = '';
    try {
      const sessSrc = sessionStorage.getItem('pg_session_source') || '';
      const firstTouch = localStorage.getItem('pg_first_touch_source') || '';
      persistedSource = sessSrc || (firstTouch !== 'direct' ? firstTouch : '');
    } catch (e) {}

    const ref = (sanitizeTrafficSource(savedRefSource || utmRef || referrerHost || persistedSource) || 'direct').slice(0, 64);

    // Determine device category
    let dev = 'desktop';
    if (typeof navigator !== 'undefined' && navigator.userAgent) {
      const ua = navigator.userAgent;
      if (/tablet|ipad/i.test(ua)) dev = 'tablet';
      else if (/mobile|android|iphone|ipod/i.test(ua)) dev = 'mobile';
    }

    sessionStorage.setItem(sessionKey, '1');

    await supabase.rpc('record_daily_visit', {
      p_visitor_id: String(pid),
      p_is_guest: Boolean(isGuest),
      p_referrer: ref,
      p_device: dev
    });
  } catch (err) {
    if (window.POLY_DEBUG) console.warn('[trackDailyVisit] Analytics notice:', err);
  }
}
window.trackDailyVisit = trackDailyVisit;

export async function recordGuestGamePlay() {
  if (typeof window !== 'undefined' && typeof window.isAnyArcadeGamePlaying === 'function' && window.isAnyArcadeGamePlaying()) return;
  if (!supabase) return;
  try {
    const activeSt = getAppState();
    const isGuest = !activeSt?.state?.authUserId && !activeSt?.state?.walletConnected;
    if (isGuest) {
      await supabase.rpc('record_guest_game_play');
    }
  } catch (err) {
    if (window.POLY_DEBUG) console.warn('[recordGuestGamePlay] Notice:', err);
  }
}
window.recordGuestGamePlay = recordGuestGamePlay;

// Trigger lightweight daily visit tracking 1.2s after initial page bootstrap
if (typeof window !== 'undefined') {
  setTimeout(trackDailyVisit, 1200);
}

