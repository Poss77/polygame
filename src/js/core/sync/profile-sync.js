// Auto-split from src/js/core/db-sync.js
import { supabase, ADMIN_WALLET_ADDRESS, setWeb3Provider, setRealSigner, APP_VERSION } from '../config.js';
import { appState, PolyState } from '../state.js';
import { closeModal, triggerToast, connectWeb3 } from '../ui.js';
import { mergeRelicsObjects } from '../../features/relics.js';
import { hasValidWeb3Session, clearWeb3Session } from '../auth-web3.js';
import { getAppState, restoreDailyQuestsFromDb, formatShortAddress, maybeAutoLaunchWelcomeWheel } from './sync-helpers.js';
import { getSignupSource } from './referral-tracking.js';
import { syncJackpotData, syncReferralData } from './casino-sync.js';
import { updateSpaceNavBadge } from './global-settings.js';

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
        activeAppState.state.claimedAchievementTiers = Array.isArray(data.claimed_achievement_tiers) ? data.claimed_achievement_tiers : [];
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
      claimedAchievementTiers: Array.isArray(dbUserRecord?.claimed_achievement_tiers) ? dbUserRecord.claimed_achievement_tiers : (activeAppState.state.claimedAchievementTiers || []),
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
      let lastKnownChainId = String(window.ethereum.chainId || '').toLowerCase();
      window.ethereum.on('accountsChanged', (accs) => {
        if (localStorage.getItem('polygame_user_logged_out') === 'true') return;
        if (!appState || !appState.state || !appState.state.walletConnected) return; // Prevent unauthenticated reloads
        if (!accs || accs.length === 0) {
          logoutUser();
        } else {
          const nextAddr = String(accs[0] || '').toLowerCase();
          const curAddr = String(appState.state.linkedWalletAddress || appState.state.walletAddress || '').toLowerCase();
          if (nextAddr && /^0x[a-f0-9]{40}$/.test(curAddr) && nextAddr !== curAddr) {
            window.location.reload();
          }
        }
      });
      window.ethereum.on('chainChanged', (newChainId) => {
        if (localStorage.getItem('polygame_user_logged_out') === 'true') return;
        if (!appState || !appState.state || !appState.state.walletConnected) return; // Prevent unauthenticated reloads
        const nextChain = String(newChainId || '').toLowerCase();
        if (!nextChain || (lastKnownChainId && nextChain === lastKnownChainId)) return;
        lastKnownChainId = nextChain;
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
