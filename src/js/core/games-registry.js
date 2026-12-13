// ============================================================
// POLYGAME: UNIFIED ARCADE GAMES REGISTRY (SINGLE SOURCE OF TRUTH)
// Centralizes all 9 Earn Arcade game metadata, DOM selectors,
// state keys, database fields, and leaderboard configurations.
// ============================================================

export const ARCADE_GAMES_REGISTRY = {
  astrododge: {
    key: 'astrododge',
    modeView: 'arcade',
    settingKey: 'astrododge',
    panelId: 'panel-game-arcade',
    lbColId: 'leaderboard-col-arcade',
    lbContainerId: 'leaderboard-arcade-container',
    poolElId: 'lb-pool-arcade',
    startOverlayId: 'game-ui-overlay',
    scoreField: 'game_highscore',
    alltimeField: 'alltime_game_highscore',
    stateScoreKey: 'gameHighScore',
    careerKey: 'alltimeGameHighScore',
    profileScoreElId: 'profile-score-dodge',
    profileWeeklyElId: 'profile-weekly-dodge',
    pubScoreElId: 'pub-profile-score-dodge',
    pubWeeklyElId: 'pub-profile-weekly-dodge',
    windowInstance: 'dodgeGame',
    playingProp: 'isPlaying',
    title: 'Astro-Dodge',
    shortTitle: 'Astro',
    icon: '🚀',
    defaultPool: 50000,
    lbCardTitle: 'Astro-Dodge High Scores',
    lbCardColor: 'var(--color-primary)',
    lbPoolColor: 'var(--color-warning)',
    lbSubtitle: 'Top players win bonus PGT weekly! Pool resets every Sunday (reset can be delayed by a few hours).',
    archiveTitle: '🚀 Astro-Dodge Tournament Pool',
    archiveScoreField: 'astrododge_score',
    aspectPreset: 'landscape',
    frameMaxWidth: '640px',
    touchPreset: 'pointer_touch',
    spotlightTagline: 'Warp Speed · Dodge Mines & Boss Raids',
    spotlightGradient: 'radial-gradient(circle at 20% 25%, rgba(0, 240, 255, 0.22), transparent 60%), linear-gradient(135deg, #0d1b2e 0%, #102a42 100%)'
  },
  invaders: {
    key: 'invaders',
    modeView: 'invaders',
    settingKey: 'invaders',
    panelId: 'panel-game-invaders',
    lbColId: 'leaderboard-col-invaders',
    lbContainerId: 'leaderboard-invaders-container',
    poolElId: 'lb-pool-invaders',
    startOverlayId: 'invaders-ui-overlay',
    scoreField: 'invaders_highscore',
    alltimeField: 'alltime_invaders_highscore',
    stateScoreKey: 'invadersHighScore',
    careerKey: 'alltimeInvadersHighScore',
    profileScoreElId: 'profile-score-invaders',
    profileWeeklyElId: 'profile-weekly-invaders',
    pubScoreElId: 'pub-profile-score-invaders',
    pubWeeklyElId: 'pub-profile-weekly-invaders',
    windowInstance: 'invadersGame',
    playingProp: 'isPlaying',
    title: 'Cyber Invaders',
    shortTitle: 'Invaders',
    icon: '👾',
    defaultPool: 50000,
    lbCardTitle: 'Cyber Invaders High Scores',
    lbCardColor: 'var(--color-primary)',
    lbPoolColor: 'var(--color-warning)',
    lbSubtitle: 'Top defenders win bonus PGT weekly! Pool resets every Sunday (reset can be delayed by a few hours).',
    archiveTitle: '👾 Cyber Invaders Tournament Pool',
    archiveScoreField: 'invaders_score',
    aspectPreset: 'landscape',
    frameMaxWidth: '640px',
    touchPreset: 'pointer_touch',
    spotlightTagline: 'Sector Assault · Spread Cannons & UFO Waves',
    spotlightGradient: 'radial-gradient(circle at 20% 25%, rgba(0, 255, 136, 0.20), transparent 60%), linear-gradient(135deg, #0d211d 0%, #102b36 100%)'
  },
  drift: {
    key: 'drift',
    modeView: 'drift',
    settingKey: 'drift',
    panelId: 'panel-game-drift',
    lbColId: 'leaderboard-col-drift',
    lbContainerId: 'leaderboard-drift-container',
    poolElId: 'lb-pool-drift',
    startOverlayId: 'drift-start-screen',
    gameoverOverlayId: 'drift-gameover-screen',
    scoreField: 'drift_highscore',
    alltimeField: 'alltime_drift_highscore',
    stateScoreKey: 'driftHighScore',
    careerKey: 'alltimeDriftHighScore',
    profileScoreElId: 'profile-score-drift',
    profileWeeklyElId: 'profile-weekly-drift',
    pubScoreElId: 'pub-profile-score-drift',
    pubWeeklyElId: 'pub-profile-weekly-drift',
    windowInstance: 'cyberDrift',
    playingProp: 'isRunning',
    title: 'Cyber Drift',
    shortTitle: 'Drift',
    icon: '🏎️',
    defaultPool: 50000,
    lbCardTitle: 'Cyber Drift High Scores',
    lbCardColor: 'var(--color-accent)',
    lbPoolColor: 'var(--color-warning)',
    lbSubtitle: 'Top racers win bonus PGT weekly! Pool resets every Sunday (reset can be delayed by a few hours).',
    archiveTitle: '🏎️ Cyber Drift Tournament Pool',
    archiveScoreField: 'drift_score',
    aspectPreset: 'landscape',
    frameMaxWidth: '640px',
    touchPreset: 'left_right_action',
    controlsHudId: 'drift-controls-hud',
    spotlightTagline: 'Synthwave 3D Racer · Nitro Overdrive & Orbs',
    spotlightGradient: 'radial-gradient(circle at 20% 25%, rgba(255, 0, 128, 0.22), transparent 60%), linear-gradient(135deg, #251026 0%, #161835 100%)'
  },
  stacker: {
    key: 'stacker',
    modeView: 'stacker',
    settingKey: 'stacker',
    panelId: 'panel-game-stacker',
    fallbackPanelId: 'panel-game-catcher',
    lbColId: 'leaderboard-col-stacker',
    fallbackLbColId: 'leaderboard-col-catcher',
    lbContainerId: 'leaderboard-stacker-container',
    fallbackContainerId: 'leaderboard-catcher-container',
    poolElId: 'lb-pool-stacker',
    fallbackPoolElId: 'lb-pool-catcher',
    startOverlayId: 'stacker-start-screen',
    gameoverOverlayId: 'stacker-gameover-screen',
    scoreField: 'stacker_highscore',
    alltimeField: 'alltime_stacker_highscore',
    stateScoreKey: 'stackerHighScore',
    careerKey: 'alltimeStackerHighScore',
    profileScoreElId: 'profile-score-stacker',
    profileWeeklyElId: 'profile-weekly-stacker',
    pubScoreElId: 'pub-profile-score-stacker',
    pubWeeklyElId: 'pub-profile-weekly-stacker',
    windowInstance: 'cyberStacker',
    playingProp: 'isPlaying',
    title: 'Cyber Stacker',
    shortTitle: 'Stacker',
    icon: '🧱',
    defaultPool: 50000,
    lbCardTitle: '👑 Cyber Stacker VIP Leaderboard',
    lbCardColor: 'var(--color-warning)',
    lbPoolColor: 'var(--color-warning)',
    lbSubtitle: 'Top architects win bonus PGT weekly! Pool resets every Sunday (reset can be delayed by a few hours).',
    archiveTitle: '👑 Cyber Stacker Tournament Pool',
    archiveScoreField: 'stacker_score',
    aspectPreset: 'classic',
    frameMaxWidth: '640px',
    touchPreset: 'pointer_touch',
    controlsHudId: 'stacker-controls-hud',
    spotlightTagline: 'Precision Neon Towers · Combo Block Drops',
    spotlightGradient: 'radial-gradient(circle at 20% 25%, rgba(245, 185, 66, 0.24), transparent 60%), linear-gradient(135deg, #241b0c 0%, #191928 100%)'
  },
  skeet: {
    key: 'skeet',
    modeView: 'skeet',
    settingKey: 'skeet',
    panelId: 'panel-game-skeet',
    lbColId: 'leaderboard-col-skeet',
    lbContainerId: 'leaderboard-skeet-container',
    poolElId: 'lb-pool-skeet',
    startOverlayId: 'skeet-overlay-start',
    gameoverOverlayId: 'skeet-overlay-gameover',
    scoreField: 'skeet_highscore',
    alltimeField: 'alltime_skeet_highscore',
    stateScoreKey: 'skeetHighScore',
    careerKey: 'alltimeSkeetHighScore',
    profileScoreElId: 'profile-score-skeet',
    profileWeeklyElId: 'profile-weekly-skeet',
    pubScoreElId: 'pub-profile-score-skeet',
    pubWeeklyElId: 'pub-profile-weekly-skeet',
    windowInstance: 'skeetEngine',
    playingProp: 'isPlaying',
    title: 'Cyber Skeet',
    shortTitle: 'Skeet',
    icon: '🎯',
    defaultPool: 25000,
    lbCardTitle: '🎯 Cyber Skeet Leaderboard',
    lbCardColor: 'var(--color-accent)',
    lbPoolColor: 'var(--color-accent)',
    lbSubtitle: 'Top sharpshooters win bonus PGT weekly! Pool resets every Sunday (reset can be delayed by a few hours).',
    archiveTitle: '🎯 Cyber Skeet Tournament Pool',
    archiveScoreField: 'skeet_score',
    aspectPreset: 'landscape',
    frameMaxWidth: '800px',
    touchPreset: 'pointer_touch',
    controlsHudId: 'skeet-touchpad',
    spotlightTagline: 'Twin-Barrel Laser · 10x Air Clay Combos',
    spotlightGradient: 'radial-gradient(circle at 20% 25%, rgba(255, 102, 0, 0.22), transparent 60%), linear-gradient(135deg, #26140e 0%, #171c2e 100%)'
  },
  defense: {
    key: 'defense',
    modeView: 'defense',
    settingKey: 'defense',
    panelId: 'panel-game-defense',
    lbColId: 'leaderboard-col-defense',
    lbContainerId: 'leaderboard-defense-container',
    poolElId: 'lb-pool-defense',
    startOverlayId: 'defense-overlay-start',
    gameoverOverlayId: 'defense-overlay-gameover',
    scoreField: 'defense_highscore',
    alltimeField: 'defense_alltime_best',
    stateScoreKey: 'defenseHighScore',
    careerKey: 'alltimeDefenseHighScore',
    profileScoreElId: 'profile-score-defense',
    profileWeeklyElId: 'profile-weekly-defense',
    pubScoreElId: 'pub-profile-score-defense',
    pubWeeklyElId: 'pub-profile-weekly-defense',
    windowInstance: 'defenseEngine',
    playingProp: 'isPlaying',
    title: 'Cyber Defense',
    shortTitle: 'Defense',
    icon: '🛡️',
    defaultPool: 25000,
    lbCardTitle: '🛡️ Cyber Defense Leaderboard',
    lbCardColor: 'var(--color-primary)',
    lbPoolColor: 'var(--color-primary)',
    lbSubtitle: 'Top tactical commanders win bonus PGT weekly! Pool resets every Sunday (reset can be delayed by a few hours).',
    archiveTitle: '🛡️ Cyber Defense Tournament Pool',
    archiveScoreField: 'defense_score',
    aspectPreset: 'landscape',
    frameMaxWidth: '800px',
    touchPreset: 'pointer_touch',
    controlsHudId: 'defense-turret-bar',
    spotlightTagline: 'Tactical Grid Turrets · Defend the Core',
    spotlightGradient: 'radial-gradient(circle at 20% 25%, rgba(0, 210, 255, 0.22), transparent 60%), linear-gradient(135deg, #0e1c2b 0%, #181a30 100%)'
  },
  runner: {
    key: 'runner',
    modeView: 'runner',
    settingKey: 'runner',
    panelId: 'panel-game-runner',
    lbColId: 'leaderboard-col-runner',
    lbContainerId: 'leaderboard-runner-container',
    poolElId: 'lb-pool-runner',
    startOverlayId: 'runner-start-screen',
    gameoverOverlayId: 'runner-gameover-screen',
    scoreField: 'runner_highscore',
    alltimeField: 'alltime_runner_highscore',
    stateScoreKey: 'runnerHighScore',
    careerKey: 'alltimeRunnerHighScore',
    profileScoreElId: 'profile-score-runner',
    profileWeeklyElId: 'profile-weekly-runner',
    pubScoreElId: 'pub-profile-score-runner',
    pubWeeklyElId: 'pub-profile-weekly-runner',
    windowInstance: 'cyberRunner',
    playingProp: 'isRunning',
    title: 'Cyber Runner',
    shortTitle: 'Runner',
    icon: '⚡',
    defaultPool: 50000,
    lbCardTitle: '⚡ Cyber Runner Leaderboard',
    lbCardColor: 'var(--color-primary)',
    lbPoolColor: 'var(--color-primary)',
    lbSubtitle: 'Top parkour runners win bonus PGT weekly! Pool resets every Sunday (reset can be delayed by a few hours).',
    archiveTitle: '🏃 Cyber Runner Tournament Pool',
    archiveScoreField: 'runner_score',
    aspectPreset: 'landscape',
    frameMaxWidth: '640px',
    touchPreset: 'swipe',
    controlsHudId: 'runner-controls-hud',
    spotlightTagline: 'Infinite Hyper-Parkour · Vaults & Data Shards',
    spotlightGradient: 'radial-gradient(circle at 20% 25%, rgba(0, 240, 255, 0.24), transparent 60%), linear-gradient(135deg, #0c2231 0%, #1d1538 100%)'
  },
  q2048: {
    key: 'q2048',
    modeView: 'q2048',
    settingKey: 'q2048',
    panelId: 'panel-game-q2048',
    lbColId: 'leaderboard-col-q2048',
    lbContainerId: 'leaderboard-q2048-container',
    poolElId: 'lb-pool-q2048',
    startOverlayId: 'q2048-start-screen',
    gameoverOverlayId: 'q2048-gameover-screen',
    scoreField: 'q2048_highscore',
    alltimeField: 'alltime_q2048_highscore',
    stateScoreKey: 'q2048HighScore',
    careerKey: 'alltimeQ2048HighScore',
    profileScoreElId: 'profile-score-q2048',
    profileWeeklyElId: 'profile-weekly-q2048',
    pubScoreElId: 'pub-profile-score-q2048',
    pubWeeklyElId: 'pub-profile-weekly-q2048',
    windowInstance: 'cyber2048',
    playingProp: 'isPlaying',
    title: 'Cyber 2048',
    shortTitle: '2048',
    icon: '🧩',
    defaultPool: 50000,
    lbCardTitle: '🧩 Cyber 2048 Leaderboard',
    lbCardColor: 'var(--color-accent)',
    lbPoolColor: 'var(--color-accent)',
    lbSubtitle: 'Top quantum puzzle masters win bonus PGT weekly! Pool resets every Sunday (reset can be delayed by a few hours).',
    archiveTitle: '🧩 Cyber 2048 Tournament Pool',
    archiveScoreField: 'q2048_score',
    aspectPreset: 'portrait',
    frameMaxWidth: '500px',
    touchPreset: 'swipe',
    controlsHudId: 'q2048-controls-hud',
    spotlightTagline: 'Quantum Matrix · Merge to 2048 & Multiplier Tiles',
    spotlightGradient: 'radial-gradient(circle at 20% 25%, rgba(168, 85, 247, 0.24), transparent 60%), linear-gradient(135deg, #1f1233 0%, #131c2e 100%)'
  },
  tetris: {
    key: 'tetris',
    modeView: 'tetris',
    settingKey: 'tetris',
    panelId: 'panel-game-tetris',
    lbColId: 'leaderboard-col-tetris',
    lbContainerId: 'leaderboard-tetris-container',
    poolElId: 'lb-pool-tetris',
    startOverlayId: 'tetris-start-screen',
    gameoverOverlayId: 'tetris-gameover-screen',
    pauseOverlayId: 'tetris-pause-screen',
    scoreField: 'tetris_highscore',
    alltimeField: 'alltime_tetris_highscore',
    stateScoreKey: 'tetrisHighScore',
    careerKey: 'alltimeTetrisHighScore',
    profileScoreElId: 'profile-score-tetris',
    profileWeeklyElId: 'profile-weekly-tetris',
    pubScoreElId: 'pub-profile-score-tetris',
    pubWeeklyElId: 'pub-profile-weekly-tetris',
    windowInstance: 'cyberTetrisGame',
    playingProp: 'isPlaying',
    title: 'Cyber Tetris',
    shortTitle: 'Tetris',
    icon: '🧱',
    defaultPool: 50000,
    lbCardTitle: '🧱 Cyber Tetris Leaderboard',
    lbCardColor: '#d500f9',
    lbPoolColor: '#d500f9',
    lbSubtitle: 'Top falling-block matrix architects win weekly tournament prizes! Pool resets every Sunday (reset can be delayed by a few hours).',
    archiveTitle: '🧱 Cyber Tetris Tournament Pool',
    archiveScoreField: 'tetris_score',
    aspectPreset: 'portrait',
    frameMaxWidth: '500px',
    touchPreset: 'dpad_action',
    controlsHudId: 'tetris-controls-hud',
    spotlightTagline: 'Hyper-Speed Falling Blocks · Back-to-Back Clears',
    spotlightGradient: 'radial-gradient(circle at 20% 25%, rgba(213, 0, 249, 0.24), transparent 60%), linear-gradient(135deg, #241033 0%, #14192e 100%)'
  },
  bubble: {
    key: 'bubble',
    modeView: 'bubble',
    settingKey: 'bubble',
    panelId: 'panel-game-bubble',
    lbColId: 'leaderboard-col-bubble',
    lbContainerId: 'leaderboard-bubble-container',
    poolElId: 'lb-pool-bubble',
    startOverlayId: 'bubble-ui-overlay',
    scoreField: 'bubble_highscore',
    alltimeField: 'alltime_bubble_highscore',
    stateScoreKey: 'bubbleHighScore',
    careerKey: 'alltimeBubbleHighScore',
    profileScoreElId: 'profile-score-bubble',
    profileWeeklyElId: 'profile-weekly-bubble',
    pubScoreElId: 'pub-profile-score-bubble',
    pubWeeklyElId: 'pub-profile-weekly-bubble',
    windowInstance: 'bubbleGame',
    playingProp: 'isPlaying',
    title: 'Cyber Bubble',
    shortTitle: 'Bubble',
    icon: '🫧',
    defaultPool: 50000,
    lbCardTitle: '🫧 Cyber Bubble Leaderboard',
    lbCardColor: '#ff2a85',
    lbPoolColor: '#ff2a85',
    lbSubtitle: 'Top bubble poppers win weekly bonus PGT! Pool resets every Sunday (reset can be delayed by a few hours).',
    archiveTitle: '🫧 Cyber Bubble Tournament Pool',
    archiveScoreField: 'bubble_score',
    aspectPreset: 'landscape',
    frameMaxWidth: '640px',
    touchPreset: 'pointer_touch',
    spotlightTagline: '5 rotating arenas · Sticky Wire & 2x Harpoon',
    spotlightGradient: 'radial-gradient(circle at 20% 25%, rgba(255, 42, 133, 0.24), transparent 60%), linear-gradient(135deg, #251029 0%, #151830 100%)'
  }
};

export const ARCADE_GAMES_LIST = Object.values(ARCADE_GAMES_REGISTRY);

export const FEATURED_ROTATION_ORDER = [
  'bubble', 'astrododge', 'runner', 'invaders', 'drift',
  'skeet', 'q2048', 'tetris', 'stacker', 'defense'
];

export const FEATURED_BONUS_MULTIPLIER = 1.10;
const FEATURED_EPOCH_ANCHOR_SEC = 1767571200; // Monday 2026-01-05 00:00:00 UTC

/**
 * Returns the canonical ISO 8601 UTC week string (e.g., "2026-W50"),
 * matching PostgreSQL TO_CHAR(NOW() AT TIME ZONE 'UTC', 'IYYY-"W"IW').
 */
export function getCurrentIsoWeekId(date = new Date()) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Returns UTC Monday 00:00:00 and NEXT Monday 00:00:00 for a given date.
 */
export function getUtcWeekBounds(date = new Date()) {
  const dayNum = date.getUTCDay() || 7; // 1=Mon..7=Sun
  const startUtc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - (dayNum - 1)));
  const endUtc = new Date(startUtc.getTime() + 7 * 86400000);
  return { startUtc, endUtc };
}

/**
 * Resolves the active Featured Game of the Week (manual admin override or
 * deterministic Monday 00:00 UTC auto-rotation across eligible public Earn games).
 */
export function getFeaturedWeeklyGame(payoutSettings, schedule, date = new Date()) {
  const defaultPayoutFallbacks = {
    stacker: { vip_only: true, test_mode: false, harvest_enabled: true },
    defense: { vip_only: false, test_mode: true, harvest_enabled: true }
  };
  const resolvedSettings = Object.assign({}, defaultPayoutFallbacks, payoutSettings || {});
  const resolvedSchedule = (schedule && typeof schedule === 'object') ? schedule : {};
  const weekId = getCurrentIsoWeekId(date);
  const { startUtc, endUtc } = getUtcWeekBounds(date);

  const rawOverride = typeof resolvedSchedule[weekId] === 'string' ? resolvedSchedule[weekId].trim() : '';
  if (rawOverride && ARCADE_GAMES_REGISTRY[rawOverride]) {
    return {
      gameKey: rawOverride,
      game: ARCADE_GAMES_REGISTRY[rawOverride],
      weekId,
      isOverride: true,
      bonusMultiplier: FEATURED_BONUS_MULTIPLIER,
      bonusPct: 10,
      weekStartAt: startUtc,
      nextRotationAt: endUtc
    };
  }

  let eligible = FEATURED_ROTATION_ORDER.filter((key) => {
    const conf = resolvedSettings[key] || {};
    const isTest = Boolean(conf.test_mode);
    const isVip = Boolean(conf.vip_only);
    const harvestOk = conf.harvest_enabled !== false;
    return !isTest && !isVip && harvestOk;
  });

  if (eligible.length === 0) {
    eligible = ['bubble', 'astrododge', 'runner', 'invaders', 'drift', 'skeet', 'q2048', 'tetris'];
  }

  const nowSec = Math.floor(date.getTime() / 1000);
  const weekIndex = Math.floor((nowSec - FEATURED_EPOCH_ANCHOR_SEC) / 604800);
  const pickIdx = ((weekIndex % eligible.length) + eligible.length) % eligible.length;
  const gameKey = eligible[pickIdx] || 'bubble';

  return {
    gameKey,
    game: ARCADE_GAMES_REGISTRY[gameKey] || ARCADE_GAMES_REGISTRY.bubble,
    weekId,
    isOverride: false,
    bonusMultiplier: FEATURED_BONUS_MULTIPLIER,
    bonusPct: 10,
    weekStartAt: startUtc,
    nextRotationAt: endUtc
  };
}

/**
 * Generates an ordered list of the next N UTC weeks for Admin scheduling.
 */
export function getUpcomingIsoWeeks(count = 8, fromDate = new Date()) {
  const { startUtc } = getUtcWeekBounds(fromDate);
  const weeks = [];
  for (let i = 0; i < count; i++) {
    const monday = new Date(startUtc.getTime() + i * 7 * 86400000);
    const sunday = new Date(monday.getTime() + 6 * 86400000);
    weeks.push({
      weekId: getCurrentIsoWeekId(monday),
      startDate: monday,
      endDate: sunday,
      isCurrent: i === 0
    });
  }
  return weeks;
}

/**
 * Returns the active weekly featured bonus multiplier (1.10) if `gameKey`
 * matches the currently featured Earn game, or 1.0 otherwise.
 */
export function getFeaturedMultiplierForGame(gameKey) {
  const keyMap = { arcade: 'astrododge', catcher: 'stacker' };
  const normalized = keyMap[gameKey] || gameKey;
  if (!normalized) return 1.0;
  const stateObj = (typeof window !== 'undefined' && window.appState && window.appState.state) ? window.appState.state : {};
  const featured = getFeaturedWeeklyGame(stateObj.gamePayoutSettings, stateObj.featuredGameSchedule);
  if (featured && featured.gameKey === normalized) {
    return Number(featured.bonusMultiplier || FEATURED_BONUS_MULTIPLIER);
  }
  return 1.0;
}

/**
 * Generates and populates the inner HTML of all 9 arcade leaderboard cards
 * from the unified ARCADE_GAMES_REGISTRY so index.html only needs mount divs.
 */
export function initArcadeLeaderboardCards() {
  if (typeof document === 'undefined') return;
  for (const game of ARCADE_GAMES_LIST) {
    const colEl = document.getElementById(game.lbColId);
    if (!colEl) continue;
    // Only populate if not already rendered
    if (colEl.querySelector(`#${game.lbContainerId}`)) continue;

    const starshipQuickLinks = (game.key === 'astrododge') ? `
      <div style="margin-top: 1rem; padding-top: 0.85rem; border-top: 1px solid rgba(255,255,255,0.08); display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: space-between; align-items: center;">
        <button type="button" onclick="if(window.openStarshipLeaderboard){window.openStarshipLeaderboard();}else{switchTab('holders');}" class="btn-secondary" style="flex: 1 1 auto; padding: 0.48rem 0.75rem; font-size: 0.78rem; font-weight: 800; border-color: rgba(0,240,255,0.45); color: var(--color-primary); background: rgba(0,240,255,0.08); cursor: pointer;">
          🛸 Top 10 Upgraded Ships &amp; OpenSea ↗
        </button>
        <button type="button" onclick="if(window.PolyHangar && typeof window.PolyHangar.openHangarModal==='function'){window.PolyHangar.openHangarModal();}" class="btn-secondary" style="padding: 0.48rem 0.75rem; font-size: 0.78rem; font-weight: 800; border-color: rgba(0,255,136,0.45); color: #00ff88; background: rgba(0,255,136,0.08); cursor: pointer;">
          🚀 Buy Ship
        </button>
      </div>
    ` : '';

    colEl.innerHTML = `
      <h3 class="card-title" style="margin-bottom: 0.75rem; color: ${game.lbCardColor};" data-i18n="lb.title.${game.key}">${game.lbCardTitle}</h3>
      <div class="lb-mode-toggle" id="lb-mode-toggle-${game.key}" style="display: flex; gap: 0.4rem; margin-bottom: 0.85rem; padding: 3px; background: rgba(0, 0, 0, 0.35); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px;">
        <button type="button" class="lb-mode-btn active" data-lb-mode="highscore" onclick="window.switchGameLeaderboardMode && window.switchGameLeaderboardMode('${game.key}', 'highscore')" style="flex: 1; padding: 0.42rem 0.55rem; font-size: 0.78rem; font-weight: 800; border-radius: 6px; border: 1px solid rgba(0, 240, 255, 0.45); background: rgba(0, 240, 255, 0.16); color: #00f0ff; cursor: pointer; transition: all 0.15s ease;">
          🏆 Best Run
        </button>
        <button type="button" class="lb-mode-btn" data-lb-mode="weekly_total" onclick="window.switchGameLeaderboardMode && window.switchGameLeaderboardMode('${game.key}', 'weekly_total')" style="flex: 1; padding: 0.42rem 0.55rem; font-size: 0.78rem; font-weight: 700; border-radius: 6px; border: 1px solid transparent; background: transparent; color: var(--text-muted); cursor: pointer; transition: all 0.15s ease;">
          🔥 Weekly Total
        </button>
      </div>
      <p id="lb-subtitle-${game.key}" style="color: var(--text-muted); font-size: 0.85rem; margin-bottom: 1rem;" data-i18n="lb.subtitle.${game.key}">${game.lbSubtitle}</p>
      <div style="font-size: 0.85rem; color: ${game.lbPoolColor}; font-weight: 700; margin-bottom: 1rem; display: flex; justify-content: space-between; align-items: center; gap: 0.5rem;">
        <span id="${game.poolElId}">Weekly Pool: ${game.defaultPool.toLocaleString()} PGT</span>
        <span class="leaderboard-reset-timer">Resets: --d --h --m</span>
      </div>
      <div class="leaderboard-list" id="${game.lbContainerId}">
        <div style="text-align: center; padding: 1.5rem; color: var(--text-dim);">Loading leaderboard...</div>
      </div>
      ${starshipQuickLinks}
    `;
  }
}

if (typeof window !== 'undefined') {
  window.ARCADE_GAMES_REGISTRY = ARCADE_GAMES_REGISTRY;
  window.ARCADE_GAMES_LIST = ARCADE_GAMES_LIST;
  window.FEATURED_ROTATION_ORDER = FEATURED_ROTATION_ORDER;
  window.getCurrentIsoWeekId = getCurrentIsoWeekId;
  window.getFeaturedWeeklyGame = getFeaturedWeeklyGame;
  window.getUpcomingIsoWeeks = getUpcomingIsoWeeks;
  window.getFeaturedMultiplierForGame = getFeaturedMultiplierForGame;
  window.initArcadeLeaderboardCards = initArcadeLeaderboardCards;
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initArcadeLeaderboardCards, { once: true });
    } else {
      initArcadeLeaderboardCards();
    }
  }
}
