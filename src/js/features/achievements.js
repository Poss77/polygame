import { supabase } from '../core/config.js';
import { appState } from '../core/state.js';
import { triggerToast, escapeHtml } from '../core/ui.js';
import { executeAuthenticatedRpc } from '../core/auth-web3.js';
import { getSeason1Progress, getSeason2Progress, isSeason1ApexUnlocked, isSeason2ApexUnlocked } from './relics.js';
import { triggerConfetti } from '../utils/confetti.js';
import { sfx } from '../core/audio.js';

export const ACHIEVEMENT_TIERS = [
  {
    id: 1,
    rank: 'PG Recruit',
    badge: '🥉 PG Recruit',
    icon: '🥉',
    color: '#38bdf8',
    rewardPgt: 500,
    rewardNft: null,
    minAgeDays: 0,
    subtitle: 'Early milestones across Faucet, Arcade, PolySpace, and Relics.',
    goals: [
      { id: 't1_claims_1', label: 'First Faucet Claim', desc: 'Claim the 24h Faucet once', target: 1, metric: (m) => m.total_claims },
      { id: 't1_claims_7', label: 'Weekly Regular', desc: '7 total lifetime Faucet claims', target: 7, metric: (m) => m.total_claims },
      { id: 't1_dodge_5k', label: 'Orbital Pilot', desc: 'Score 5,000+ in Astro-Dodge', target: 5000, metric: (m) => m.dodge_best },
      { id: 't1_drift_5k', label: 'Neon Racer', desc: 'Score 5,000+ in Cyber Drift', target: 5000, metric: (m) => m.drift_best },
      { id: 't1_stacker_25', label: 'Skyscraper', desc: 'Reach 25+ in Cyber Stacker', target: 25, metric: (m) => m.stacker_best },
      { id: 't1_warp_5', label: 'Space Cadet', desc: 'Upgrade PolySpace Warp Engine to Level 5', target: 5, metric: (m) => m.warp_level },
      { id: 't1_relic_1', label: 'First Relic', desc: 'Discover 1 Quantum Relic (Serie 1 or 2)', target: 1, metric: (m) => m.relics_total }
    ]
  },
  {
    id: 2,
    rank: 'PG Junior',
    badge: '🥈 PG Junior',
    icon: '🥈',
    color: '#c084fc',
    rewardPgt: 2500,
    rewardNft: null,
    minAgeDays: 0,
    subtitle: 'Consistent play, stronger high scores, and deeper fleet operations.',
    goals: [
      { id: 't2_claims_30', label: '30-Claim Habit', desc: '30 total lifetime Faucet claims', target: 30, metric: (m) => m.total_claims },
      { id: 't2_plays_500', label: 'Centurion', desc: 'Complete 500 Arcade game sessions', target: 500, metric: (m) => m.total_arcade_plays },
      {
        id: 't2_ace_score',
        label: 'High-Velocity Ace',
        desc: '25,000 Astro-Dodge OR 75,000 Cyber Drift OR 50,000 Cyber Runner',
        target: 1,
        customProgress: (m) => {
          const dPct = Math.min(1, (m.dodge_best || 0) / 25000);
          const drPct = Math.min(1, (m.drift_best || 0) / 75000);
          const rPct = Math.min(1, (m.runner_best || 0) / 50000);
          const bestPct = Math.max(dPct, drPct, rPct);
          const done = bestPct >= 1;
          const label = done
            ? 'Completed!'
            : `Best: ${Math.round(bestPct * 100)}% (Astro ${Number(m.dodge_best || 0).toLocaleString()}/25k · Drift ${Number(m.drift_best || 0).toLocaleString()}/75k · Runner ${Number(m.runner_best || 0).toLocaleString()}/50k)`;
          return { current: done ? 1 : bestPct, target: 1, pct: Math.round(bestPct * 100), done, text: label };
        }
      },
      { id: 't2_minerals_250k', label: 'Deep Miner', desc: 'Mine 250,000 total minerals in PolySpace', target: 250000, metric: (m) => m.minerals_mined_total },
      { id: 't2_warp_12', label: 'Fleet Commander', desc: 'Upgrade PolySpace Warp Engine to Level 12', target: 12, metric: (m) => m.warp_level },
      { id: 't2_boss_250k', label: 'Leviathan Hunter', desc: 'Deal 250,000 lifetime World Boss damage', target: 250000, metric: (m) => m.alltime_boss_damage },
      { id: 't2_relic_6', label: 'Relic Collector', desc: 'Hold 6 unique Quantum Relics (S1 + S2)', target: 6, metric: (m) => m.relics_total }
    ]
  },
  {
    id: 3,
    rank: 'PG Senior',
    badge: '🥇 PG Senior',
    icon: '🥇',
    color: '#ffaa00',
    rewardPgt: 10000,
    rewardNft: null,
    minAgeDays: 90,
    subtitle: 'Veteran commitment across World Boss, 1-year staking, and Relic sets.',
    goals: [
      { id: 't3_age_90', label: '90-Day Veteran', desc: 'Account age of at least 90 days', target: 90, suffix: 'd', metric: (m) => m.account_age_days },
      { id: 't3_claims_100', label: 'Century Claimer', desc: '100 total lifetime Faucet claims', target: 100, metric: (m) => m.total_claims },
      { id: 't3_plays_1500', label: 'Arcade Master', desc: 'Complete 1,500 Arcade game sessions', target: 1500, metric: (m) => m.total_arcade_plays },
      { id: 't3_exp_500', label: 'Exoplanet Tycoon', desc: 'Complete 500 PolySpace expeditions', target: 500, metric: (m) => m.expeditions_completed },
      { id: 't3_boss_100m', label: 'Titan Slayer', desc: 'Deal 100,000,000 lifetime World Boss damage', target: 100000000, metric: (m) => m.alltime_boss_damage },
      { id: 't3_stake_200k_1y', label: 'Diamond Vault Holder', desc: '200,000+ PGT actively staked (1-year lock)', target: 200000, suffix: ' PGT', metric: (m) => m.staked_pgt_1y },
      { id: 't3_relic_12', label: 'Relic Custodian', desc: 'Hold 12+ unique relics in either Serie 1 or Serie 2', target: 12, metric: (m) => Math.max(m.relics_s1 || 0, m.relics_s2 || 0) },
      { id: 't3_refs_3', label: 'Squad Leader', desc: 'Have 3 direct referrals (Tier 1)', target: 3, metric: (m) => m.direct_referrals }
    ]
  },
  {
    id: 4,
    rank: 'PG Expert',
    badge: '👑 PG Expert',
    icon: '👑',
    color: '#ffd700',
    rewardPgt: 50000,
    rewardNft: { id: 'nft_pg_expert', name: 'PG Expert Crest' },
    minAgeDays: 300,
    subtitle: 'Full-year mastery — unlocks 50,000 PGT, PG Expert Crest NFT & golden halo.',
    goals: [
      { id: 't4_age_300', label: '300-Day Legend', desc: 'Account age of at least 300 days', target: 300, suffix: 'd', metric: (m) => m.account_age_days },
      { id: 't4_claims_365', label: 'Solar Orbit', desc: '365 total lifetime Faucet claims', target: 365, metric: (m) => m.total_claims },
      { id: 't4_plays_3650', label: 'Arcade Legend', desc: 'Complete 3,650 Arcade game sessions', target: 3650, metric: (m) => m.total_arcade_plays },
      { id: 't4_warp_40', label: 'Void Sovereign', desc: 'Upgrade PolySpace Warp Engine to Level 40', target: 40, metric: (m) => m.warp_level },
      { id: 't4_exp_1500', label: 'Interstellar Fleet', desc: 'Complete 1,500 PolySpace expeditions', target: 1500, metric: (m) => m.expeditions_completed },
      {
        id: 't4_apex_set',
        label: 'The Complete Cosmos',
        desc: 'Complete a full Relic Set (17/17 Serie 1 OR 18/18 Serie 2)',
        target: 1,
        customProgress: (m) => {
          const s1Pct = Math.min(1, (m.relics_s1 || 0) / 17);
          const s2Pct = Math.min(1, (m.relics_s2 || 0) / 18);
          const done = !!(m.s1_apex || m.s2_apex || s1Pct >= 1 || s2Pct >= 1);
          const bestPct = done ? 1 : Math.max(s1Pct, s2Pct);
          return {
            current: bestPct,
            target: 1,
            pct: Math.round(bestPct * 100),
            done,
            text: done ? 'Apex Set Complete!' : `S1: ${m.relics_s1 || 0}/17 · S2: ${m.relics_s2 || 0}/18`
          };
        }
      },
      { id: 't4_earned_100k', label: 'PGT Centurion', desc: 'Accumulate 100,000+ PGT lifetime earned', target: 100000, suffix: ' PGT', metric: (m) => m.total_earned },
      { id: 't4_refs_7', label: 'Network Commander', desc: 'Have 7 direct referrals (Tier 1)', target: 7, metric: (m) => m.direct_referrals }
    ]
  }
];

const RANK_META = {
  4: { tier: 4, rank: 'PG Expert', label: '👑 PG Expert', color: '#ffd700', bg: 'rgba(255,215,0,0.16)', border: '#ffd700' },
  3: { tier: 3, rank: 'PG Senior', label: '🥇 PG Senior', color: '#ffaa00', bg: 'rgba(255,170,0,0.15)', border: '#ffaa00' },
  2: { tier: 2, rank: 'PG Junior', label: '🥈 PG Junior', color: '#c084fc', bg: 'rgba(192,132,252,0.15)', border: '#c084fc' },
  1: { tier: 1, rank: 'PG Recruit', label: '🥉 PG Recruit', color: '#38bdf8', bg: 'rgba(56,189,248,0.15)', border: '#38bdf8' }
};

let _cachedAchievementsData = null;
let _lastAchievementsFetchAt = 0;
let _isClaimingTier = false;

function normalizeClaimedTiers(claimedTiers) {
  if (!Array.isArray(claimedTiers)) return [];
  return Array.from(new Set(claimedTiers.map((n) => parseInt(n, 10)).filter((n) => n >= 1 && n <= 4))).sort((a, b) => a - b);
}

export function getHighestAchievementRank(claimedTiers) {
  const list = normalizeClaimedTiers(claimedTiers);
  const maxTier = list.length > 0 ? Math.max(...list) : 0;
  return RANK_META[maxTier] || null;
}

export function getAchievementBadgeHtml(claimedTiers) {
  const info = getHighestAchievementRank(claimedTiers);
  if (!info) return '';
  return `<span class="ach-rank-pill ach-rank-t${info.tier}" style="background:${info.bg}; color:${info.color}; border:1px solid ${info.border};" title="Career Achievement Rank: ${escapeHtml(info.rank)}">${escapeHtml(info.label)}</span>`;
}

function getLocalFallbackStatus() {
  const st = (appState && appState.state) ? appState.state : {};
  const space = (st.spaceState && typeof st.spaceState === 'object') ? st.spaceState : {};
  const relics = st.relics || {};
  let s1Count = 0;
  let s2Count = 0;
  let s1Apex = false;
  let s2Apex = false;
  try {
    if (typeof getSeason1Progress === 'function') s1Count = getSeason1Progress(relics).ownedCount || 0;
    if (typeof getSeason2Progress === 'function') s2Count = getSeason2Progress(relics).ownedCount || 0;
    if (typeof isSeason1ApexUnlocked === 'function') s1Apex = !!isSeason1ApexUnlocked(relics);
    if (typeof isSeason2ApexUnlocked === 'function') s2Apex = !!isSeason2ApexUnlocked(relics);
  } catch (_) {}

  const createdMs = st.createdAt ? new Date(st.createdAt).getTime() : NaN;
  const ageDays = (!isNaN(createdMs) && createdMs > 0) ? Math.max(0, Math.floor((Date.now() - createdMs) / 86400000)) : 0;
  const staked1y = (appState && typeof appState.getStakedPgt1YearTotal === 'function') ? Number(appState.getStakedPgt1YearTotal() || 0) : 0;
  const claimed = normalizeClaimedTiers(st.claimedAchievementTiers);

  return {
    success: true,
    claimed_tiers: claimed,
    account_age_days: ageDays,
    metrics: {
      total_claims: Number(st.totalClaims || 0),
      total_arcade_plays: Number(st.totalArcadePlays || 0),
      dodge_best: Math.max(Number(st.alltimeGameHighScore || 0), Number(st.gameHighScore || 0)),
      drift_best: Math.max(Number(st.alltimeDriftHighScore || 0), Number(st.driftHighScore || 0)),
      stacker_best: Math.max(Number(st.alltimeStackerHighScore || 0), Number(st.stackerHighScore || 0)),
      runner_best: Math.max(Number(st.alltimeRunnerHighScore || 0), Number(st.runnerHighScore || 0)),
      warp_level: Math.max(1, Number(space.warpLevel || 1)),
      minerals_mined_total: Number(space.mineralsMinedTotal || 0),
      expeditions_completed: Number(space.missionsCompleted || 0),
      alltime_boss_damage: Number(st.alltimeBossDamage || 0),
      staked_pgt_1y: staked1y,
      direct_referrals: Number(st.referralsL1 || 0),
      total_earned: Number(st.totalEarned || 0),
      relics_s1: s1Count,
      relics_s2: s2Count,
      relics_total: s1Count + s2Count,
      s1_apex: s1Apex,
      s2_apex: s2Apex,
      account_age_days: ageDays
    },
    _isLocalFallback: true
  };
}

function evaluateGoal(goal, metrics) {
  if (typeof goal.customProgress === 'function') {
    return goal.customProgress(metrics);
  }
  const raw = Math.max(0, Number(goal.metric(metrics) || 0));
  const target = Number(goal.target || 1);
  const done = raw >= target;
  const pct = Math.min(100, Math.round((raw / target) * 100));
  const suffix = goal.suffix || '';
  const fmt = (n) => Math.floor(n).toLocaleString();
  return {
    current: Math.min(raw, target),
    target,
    pct,
    done,
    text: `${fmt(Math.min(raw, target))}${suffix} / ${fmt(target)}${suffix}`
  };
}

function getEffectiveStatus() {
  if (_cachedAchievementsData && _cachedAchievementsData.success) {
    return {
      ..._cachedAchievementsData,
      metrics: {
        ...(_cachedAchievementsData.metrics || {}),
        account_age_days: Number(_cachedAchievementsData.account_age_days || 0)
      }
    };
  }
  return getLocalFallbackStatus();
}

export function refreshAchievementClaimBadge() {
  const badgeEl = document.getElementById('profile-achievements-badge');
  if (!badgeEl) return;

  const isConnected = !!(appState && typeof appState.isPlayerConnected === 'function' && appState.isPlayerConnected());
  if (!isConnected) {
    badgeEl.style.display = 'none';
    return;
  }

  const status = getEffectiveStatus();
  const claimed = normalizeClaimedTiers(status.claimed_tiers);
  const metrics = status.metrics || {};

  let claimableCount = 0;
  for (const tier of ACHIEVEMENT_TIERS) {
    if (claimed.includes(tier.id)) continue;
    const prevOk = tier.id === 1 || claimed.includes(tier.id - 1);
    const allDone = tier.goals.every((g) => evaluateGoal(g, metrics).done);
    if (prevOk && allDone) claimableCount += 1;
  }

  if (claimableCount > 0) {
    badgeEl.textContent = String(claimableCount);
    badgeEl.style.display = 'inline-block';
  } else {
    badgeEl.style.display = 'none';
  }
}

export async function loadPlayerAchievements(forceRefresh = false) {
  const isConnected = !!(appState && typeof appState.isPlayerConnected === 'function' && appState.isPlayerConnected());
  const playerId = appState?.state?.playerId || appState?.state?.walletAddress || '';

  if (!isConnected || !playerId || String(playerId).startsWith('0xguest') || !supabase) {
    _cachedAchievementsData = null;
    refreshAchievementClaimBadge();
    renderPlayerAchievements();
    return getLocalFallbackStatus();
  }

  const now = Date.now();
  if (!forceRefresh && _cachedAchievementsData && (now - _lastAchievementsFetchAt) < 15000) {
    refreshAchievementClaimBadge();
    renderPlayerAchievements();
    return _cachedAchievementsData;
  }

  try {
    const { data, error } = await supabase.rpc('get_player_achievements_status', {
      p_player_id: playerId
    });
    if (!error && data && data.success) {
      _cachedAchievementsData = data;
      _lastAchievementsFetchAt = Date.now();
      if (appState && appState.state && Array.isArray(data.claimed_tiers)) {
        appState.state.claimedAchievementTiers = normalizeClaimedTiers(data.claimed_tiers);
      }
    }
  } catch (err) {
    if (window.POLY_DEBUG) console.warn('[Achievements] load error:', err);
  }

  refreshAchievementClaimBadge();
  renderPlayerAchievements();
  return getEffectiveStatus();
}

export function renderPlayerAchievements() {
  const container = document.getElementById('player-achievements-container');
  if (!container) return;

  const isConnected = !!(appState && typeof appState.isPlayerConnected === 'function' && appState.isPlayerConnected());
  const status = getEffectiveStatus();
  const claimed = normalizeClaimedTiers(status.claimed_tiers);
  const metrics = status.metrics || {};
  const highestRank = getHighestAchievementRank(claimed);

  let totalGoals = 0;
  let completedGoals = 0;

  const tierCardsHtml = ACHIEVEMENT_TIERS.map((tier) => {
    const isClaimed = claimed.includes(tier.id);
    const prevClaimed = tier.id === 1 || claimed.includes(tier.id - 1);
    const evals = tier.goals.map((g) => ({ goal: g, res: evaluateGoal(g, metrics) }));
    const tierDoneCount = evals.filter((e) => e.res.done).length;
    const tierAllDone = tierDoneCount === tier.goals.length;

    totalGoals += tier.goals.length;
    completedGoals += tierDoneCount;

    const rewardSummary = tier.rewardNft
      ? `+${tier.rewardPgt.toLocaleString()} PGT + ${tier.rewardNft.name} NFT`
      : `+${tier.rewardPgt.toLocaleString()} PGT`;

    let actionBtnHtml = '';
    if (isClaimed) {
      actionBtnHtml = `<span class="ach-status-pill claimed">✅ Claimed · ${escapeHtml(tier.rank)}</span>`;
    } else if (!isConnected) {
      actionBtnHtml = `<span class="ach-status-pill locked">🔒 Sign in to Claim</span>`;
    } else if (tierAllDone && prevClaimed) {
      actionBtnHtml = `<button type="button" class="ach-claim-btn" ${_isClaimingTier ? 'disabled' : ''} onclick="window.claimAchievementTierAction(${tier.id})">🎁 Claim ${escapeHtml(tier.rank)} (${escapeHtml(rewardSummary)})</button>`;
    } else if (tierAllDone && !prevClaimed) {
      actionBtnHtml = `<span class="ach-status-pill waiting">⏳ Claim Tier ${tier.id - 1} First</span>`;
    } else {
      actionBtnHtml = `<span class="ach-status-pill locked">🔒 ${tierDoneCount} / ${tier.goals.length} Completed</span>`;
    }

    const goalsHtml = evals.map(({ goal, res }) => `
      <div class="ach-goal-row ${res.done ? 'done' : ''}">
        <div class="ach-goal-top">
          <span class="ach-goal-check">${res.done ? '✅' : '⬜'}</span>
          <div class="ach-goal-text">
            <div class="ach-goal-label">${escapeHtml(goal.label)}</div>
            <div class="ach-goal-desc">${escapeHtml(goal.desc)}</div>
          </div>
          <span class="ach-goal-pct">${res.pct}%</span>
        </div>
        <div class="ach-progress-track">
          <div class="ach-progress-fill" style="width:${res.pct}%; background:${res.done ? '#00ff88' : tier.color};"></div>
        </div>
        <div class="ach-goal-meta">${escapeHtml(res.text)}</div>
      </div>
    `).join('');

    return `
      <div class="card ach-tier-card ${isClaimed ? 'is-claimed' : (tierAllDone && prevClaimed && isConnected ? 'is-ready' : '')}" style="border-color: ${isClaimed ? 'rgba(0,255,136,0.45)' : (tierAllDone && prevClaimed && isConnected ? '#ffd700' : 'var(--border)')};">
        <div class="ach-tier-header">
          <div>
            <div class="ach-tier-title-row">
              <span class="ach-tier-badge" style="color:${tier.color};">${escapeHtml(tier.badge)}</span>
              <span class="ach-tier-tag">Tier ${tier.id}${tier.minAgeDays > 0 ? ` · ${tier.minAgeDays}d+ Account` : ''}</span>
            </div>
            <p class="ach-tier-sub">${escapeHtml(tier.subtitle)}</p>
          </div>
          <div class="ach-tier-reward-box">
            <div class="ach-reward-label">One-Time Reward</div>
            <div class="ach-reward-val">${escapeHtml(rewardSummary)}</div>
          </div>
        </div>

        <div class="ach-goals-grid">
          ${goalsHtml}
        </div>

        <div class="ach-tier-footer">
          <span class="ach-tier-progress-txt">${tierDoneCount} / ${tier.goals.length} milestones complete</span>
          ${actionBtnHtml}
        </div>
      </div>
    `;
  }).join('');

  const overallPct = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

  const rankStepsHtml = ACHIEVEMENT_TIERS.map((tier) => {
    const unlocked = claimed.includes(tier.id);
    return `<span class="ach-rank-step ${unlocked ? 'unlocked' : ''}" style="${unlocked ? `border-color:${tier.color}; color:${tier.color}; background:rgba(255,255,255,0.06);` : ''}">${escapeHtml(tier.icon)} ${escapeHtml(tier.rank)}</span>`;
  }).join('<span class="ach-rank-arrow">→</span>');

  container.innerHTML = `
    <div class="card ach-summary-card">
      <div class="ach-summary-top">
        <div>
          <h3 class="card-title" style="color: #ffd700; margin: 0 0 0.3rem 0;">🏆 Career Achievements &amp; PG Ranks</h3>
          <p style="color: var(--text-muted); font-size: 0.85rem; margin: 0;">
            Every milestone is verified server-side and retroactive. Total lifetime Faucet claims count (missed days never reset your progress).
          </p>
        </div>
        <div class="ach-current-rank-box">
          <div class="ach-reward-label">Current Rank</div>
          <div style="margin-top: 0.25rem;">
            ${highestRank ? getAchievementBadgeHtml(claimed) : `<span class="ach-rank-pill unranked">Unranked</span>`}
          </div>
        </div>
      </div>

      <div class="ach-master-progress">
        <div class="ach-master-progress-head">
          <span>Overall Completion: <strong>${completedGoals} / ${totalGoals}</strong> milestones</span>
          <strong style="color: var(--color-primary);">${overallPct}%</strong>
        </div>
        <div class="ach-progress-track lg">
          <div class="ach-progress-fill" style="width:${overallPct}%; background: linear-gradient(90deg, #38bdf8, #c084fc, #ffaa00, #ffd700);"></div>
        </div>
      </div>

      <div class="ach-rank-chain">
        ${rankStepsHtml}
      </div>
    </div>

    <div class="ach-tiers-stack">
      ${tierCardsHtml}
    </div>
  `;
}

export async function claimAchievementTierAction(tierId) {
  if (_isClaimingTier) return;
  const isConnected = !!(appState && typeof appState.isPlayerConnected === 'function' && appState.isPlayerConnected());
  const playerId = appState?.state?.playerId || appState?.state?.walletAddress || '';

  if (!isConnected || !playerId) {
    if (typeof triggerToast === 'function') triggerToast('Please sign in to claim achievement rewards.', 'warning');
    return;
  }

  _isClaimingTier = true;
  renderPlayerAchievements();

  try {
    const { data, error } = await executeAuthenticatedRpc('claim_achievement_tier', {
      p_player_id: playerId,
      p_tier_id: parseInt(tierId, 10)
    });

    if (error || !data || !data.success) {
      const msg = (data && data.error) || (error && error.message) || 'Could not claim achievement reward.';
      if (typeof triggerToast === 'function') triggerToast(`⚠️ ${msg}`, 'error', 6500);
      return;
    }

    // Sync local UI state immediately from server response
    if (appState && appState.state) {
      appState.state.balancePgt = Number(data.balance_pgt != null ? data.balance_pgt : appState.state.balancePgt);
      appState.state.totalEarned = Number(data.total_earned != null ? data.total_earned : appState.state.totalEarned);
      appState.state.claimedAchievementTiers = normalizeClaimedTiers(data.claimed_tiers);
      if (Array.isArray(data.crate_nfts)) {
        appState.state.crateNfts = data.crate_nfts;
      }
      if (typeof appState.save === 'function') appState.save();
      if (typeof appState.syncUI === 'function') appState.syncUI();
    }

    if (typeof sfx?.playPowerUp === 'function') sfx.playPowerUp();
    if (typeof triggerConfetti === 'function') triggerConfetti();

    const nftMsg = data.nft_granted ? ' + PG Expert Crest NFT!' : '';
    if (typeof triggerToast === 'function') {
      triggerToast(`🎉 Unlocked ${data.rank_title}! +${Number(data.reward_pgt || 0).toLocaleString()} PGT${nftMsg}`, 'success', 7500);
    }

    if (typeof window.renderNftInventory === 'function') window.renderNftInventory();
    if (typeof window.syncProfileView === 'function') window.syncProfileView();

    _cachedAchievementsData = null;
    await loadPlayerAchievements(true);
  } catch (err) {
    console.error('[Achievements] claim error:', err);
    if (typeof triggerToast === 'function') triggerToast('⚠️ Failed to claim achievement reward.', 'error');
  } finally {
    _isClaimingTier = false;
    renderPlayerAchievements();
    refreshAchievementClaimBadge();
  }
}

// Expose globally for HTML handlers & cross-module profile integration
if (typeof window !== 'undefined') {
  window.ACHIEVEMENT_TIERS = ACHIEVEMENT_TIERS;
  window.getHighestAchievementRank = getHighestAchievementRank;
  window.getAchievementBadgeHtml = getAchievementBadgeHtml;
  window.loadPlayerAchievements = loadPlayerAchievements;
  window.renderPlayerAchievements = renderPlayerAchievements;
  window.claimAchievementTierAction = claimAchievementTierAction;
  window.refreshAchievementClaimBadge = refreshAchievementClaimBadge;
}
