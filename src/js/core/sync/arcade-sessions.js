// Auto-split from src/js/core/db-sync.js
import { supabase } from '../config.js';
import { appState } from '../state.js';
import { triggerToast } from '../ui.js';
import { executeAuthenticatedRpc } from '../auth-web3.js';
import { recordGuestGamePlay } from './referral-tracking.js';
import { syncProfileWithDb } from './profile-sync.js';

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
