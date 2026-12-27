// Auto-split from src/js/core/db-sync.js
import { supabase, ADMIN_WALLET_ADDRESS, web3Provider, realSigner, setWeb3Provider, setRealSigner, APP_VERSION } from '../config.js';
import { appState, PolyState } from '../state.js';
import { triggerToast } from '../ui.js';
import { mergeRelicsObjects } from '../../features/relics.js';
import { executeAuthenticatedRpc, ensureValidSupabaseSession } from '../auth-web3.js';
import { getAppState, restoreDailyQuestsFromDb, isValidEthereumAddress, formatShortAddress, maybeAutoLaunchWelcomeWheel } from './sync-helpers.js';
import { getSignupSource } from './referral-tracking.js';
import { updateSpaceNavBadge } from './global-settings.js';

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
      activeAppState.state.claimedAchievementTiers = Array.isArray(userRow.claimed_achievement_tiers) ? userRow.claimed_achievement_tiers : [];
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
