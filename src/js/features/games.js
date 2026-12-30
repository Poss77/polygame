import { ARCADE_GAMES_REGISTRY, ARCADE_GAMES_LIST, initArcadeLeaderboardCards, getFeaturedWeeklyGame } from '../core/games-registry.js';
import { PolyArcadeHost, PolyGameSDK } from '../core/arcade-host.js';
import { ensureGameLoaded, isGameLoaded } from '../core/game-loader.js';
export const ARCADE_GAMES = ARCADE_GAMES_LIST;
// ============================================================
// POLYGAME: ARCADE GAMES VIEW & TAB NAVIGATION ROUTER
// Manages tab switching, fullscreen mode, and game panel routing
// ============================================================

import { supabase } from '../core/config.js';
import { escapeHtml, openModal, closeModal } from '../core/ui.js';
import { getWeeklyPrizeForRank } from './profile.js';
import { getWeeklyTotalPrizeForRank } from './leaderboards.js';

export function isAnyArcadeGamePlaying() {
  if (typeof window === 'undefined') return false;
  if (window.PolySpaceGalaxy?.instance && !window.PolySpaceGalaxy.instance.paused && window.PolySpaceGalaxy.instance.mode === 'combat') {
    return true;
  }
  return ARCADE_GAMES_LIST.some(g => Boolean(window[g.windowInstance]?.[g.playingProp]));
}
if (typeof window !== 'undefined') {
  window.isAnyArcadeGamePlaying = isAnyArcadeGamePlaying;
}

export function switchGameCategory(category) {
  const tabEarn = document.getElementById('tab-category-earn');
  const tabDaily = document.getElementById('tab-category-daily');
  const tabBet = document.getElementById('tab-category-bet');

  const gridEarn = document.getElementById('grid-category-earn');
  const gridDaily = document.getElementById('grid-category-daily');
  const gridBet = document.getElementById('grid-category-bet');

  if (tabEarn) tabEarn.classList.remove('active');
  if (tabDaily) tabDaily.classList.remove('active');
  if (tabBet) tabBet.classList.remove('active');

  if (gridEarn) { gridEarn.style.display = 'none'; gridEarn.classList.remove('grid-category-hidden'); }
  if (gridDaily) { gridDaily.style.display = 'none'; gridDaily.classList.remove('grid-category-hidden'); }
  if (gridBet) { gridBet.style.display = 'none'; gridBet.classList.remove('grid-category-hidden'); }

  if (category === 'earn' && tabEarn && gridEarn) {
    tabEarn.classList.add('active');
    gridEarn.style.display = 'grid';
    if (typeof loadTopWeeklyArcadePlayers === 'function') {
      loadTopWeeklyArcadePlayers();
    }
  } else if (category === 'daily' && tabDaily && gridDaily) {
    tabDaily.classList.add('active');
    gridDaily.style.display = 'block';
    if (typeof window.refreshDailyGamesHubStatus === 'function') {
      window.refreshDailyGamesHubStatus();
    }
    setTimeout(() => { ensureGameLoaded('wordle-words').catch(() => {}); }, 150);
  } else if (category === 'bet' && tabBet && gridBet) {
    tabBet.classList.add('active');
    gridBet.style.display = 'block';
    if (typeof window.loadWeeklyWinsLeaderboard === 'function') {
      window.loadWeeklyWinsLeaderboard();
    }
  }

  // Ensure game view is closed and all active panels hidden when switching category
  closeGameView();
}

export function closeGameView() {
  try {
    document.body.classList.remove('game-fullscreen-open');
    document.body.classList.remove('game-active');
    const sidebarEl = document.querySelector('.sidebar');
    if (sidebarEl) sidebarEl.style.display = '';

    if (typeof window.exitGameFullscreen === 'function') {
      window.exitGameFullscreen();
    }

    // Stop active game loops cleanly across unified registry
    for (const g of ARCADE_GAMES_LIST) {
      try {
        const inst = window[g.windowInstance];
        if (inst) {
          if (typeof inst.stop === 'function') inst.stop();
          else if (g.playingProp in inst) inst[g.playingProp] = false;
        }
      } catch (e) {}
    }
    try { if (typeof window.stopPlinkoLoop === 'function') window.stopPlinkoLoop(); } catch (e) {}
    try { if (typeof window.stopSlotsAutoSpin === 'function') window.stopSlotsAutoSpin(); } catch (e) {}
    if (window.skeetEngine && typeof window.skeetEngine.stop === 'function') {
      try { window.skeetEngine.stop(); } catch (e) {}
    }

    // Restore start screen UI overlays from registry
    for (const g of ARCADE_GAMES_LIST) {
      if (g.startOverlayId) {
        const el = document.getElementById(g.startOverlayId);
        if (el) {
          if (g.key === 'astrododge') el.classList.remove('hidden');
          else if (g.key === 'skeet') el.style.display = 'none';
          else el.style.display = 'flex';
        }
      }
      if (g.gameoverOverlayId) {
        const el = document.getElementById(g.gameoverOverlayId);
        if (el) el.style.display = 'none';
      }
      if (g.pauseOverlayId) {
        const el = document.getElementById(g.pauseOverlayId);
        if (el) el.style.display = 'none';
      }
    }
    const controlsDrift = document.getElementById('drift-controls-hud');
    if (controlsDrift) controlsDrift.style.display = 'none';
    const turretBarDefense = document.getElementById('defense-turret-bar');
    if (turretBarDefense) turretBarDefense.style.display = 'none';

    const gameWindowContainer = document.getElementById('game-window-container');
    if (gameWindowContainer) gameWindowContainer.classList.remove('fullscreen-active');
    if (document.body) document.body.classList.remove('game-fullscreen-open');
    document.body.classList.remove('game-active');

    const activeContainer = document.getElementById('active-game-container');
    const tabsContainer = document.getElementById('games-category-tabs');
    
    if (activeContainer) {
      activeContainer.classList.remove('active-game');
      activeContainer.classList.add('hidden-game');
      activeContainer.style.setProperty('display', 'none', 'important');
    }
    if (tabsContainer) tabsContainer.style.display = 'flex';

    // Hide all individual game panels
    const panelIds = [
      'panel-game-arcade', 'panel-game-invaders', 'panel-game-drift', 'panel-game-stacker', 'panel-game-skeet', 'panel-game-defense',
      'panel-game-runner', 'panel-game-q2048', 'panel-game-tetris', 'panel-game-bubble',
      'panel-game-roshambo', 'panel-game-spinner', 'panel-game-crash', 'panel-game-plinko', 'panel-game-mines', 'panel-game-blackjack', 'panel-game-slots',
      'panel-game-wordle', 'panel-game-sudoku'
    ];
    panelIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.style.removeProperty('display');
        el.style.display = 'none';
        el.classList.remove('game-panel-hidden');
      }
    });

    const skeetHud = document.getElementById('skeet-hud');
    if (skeetHud) { skeetHud.style.removeProperty('display'); skeetHud.style.display = 'none'; }
    const skeetTouchpad = document.getElementById('skeet-touchpad');
    if (skeetTouchpad) { skeetTouchpad.style.removeProperty('display'); skeetTouchpad.style.display = 'none'; }
    const skeetStart = document.getElementById('skeet-overlay-start');
    if (skeetStart) { skeetStart.style.removeProperty('display'); skeetStart.style.display = 'none'; }
    const skeetGameover = document.getElementById('skeet-overlay-gameover');
    if (skeetGameover) { skeetGameover.style.removeProperty('display'); skeetGameover.style.display = 'none'; }
    if (window.skeetEngine && typeof window.skeetEngine.stop === 'function') {
      try { window.skeetEngine.stop(); } catch (e) {}
    }

    // Hide all game-specific leaderboard columns
    ARCADE_GAMES_LIST.forEach(g => {
      const el = document.getElementById(g.lbColId) || (g.fallbackLbColId ? document.getElementById(g.fallbackLbColId) : null);
      if (el) el.style.display = 'none';
    });

    const gridEarn = document.getElementById('grid-category-earn');
    const gridDaily = document.getElementById('grid-category-daily');
    const gridBet = document.getElementById('grid-category-bet');

    if (gridEarn) gridEarn.classList.remove('grid-category-hidden');
    if (gridDaily) gridDaily.classList.remove('grid-category-hidden');
    if (gridBet) gridBet.classList.remove('grid-category-hidden');

    // Reactivate the correct grid based on active tab
    const activeTab = document.querySelector('#games-category-tabs .nft-tab.active');
    if (activeTab) {
      const id = activeTab.id;
      if (id === 'tab-category-earn' && gridEarn) gridEarn.style.display = 'grid';
      if (id === 'tab-category-daily' && gridDaily) {
        gridDaily.style.display = 'block';
        if (typeof window.refreshDailyGamesHubStatus === 'function') {
          window.refreshDailyGamesHubStatus();
        }
      }
      if (id === 'tab-category-bet' && gridBet) gridBet.style.display = 'block';
    } else if (gridEarn) {
      gridEarn.style.display = 'grid';
    }
  } catch (err) {
    console.error("[closeGameView] Exception caught:", err);
  }
}

export function isWhitelistedGameTester() {
  if (!window.appState) return false;

  // 1. Any logged-in Admin or Official Ambassador is automatically a whitelisted tester
  if (window.appState.state && (window.appState.state.isAdmin || window.appState.state.isAmbassador)) return true;

  // 2. Extract all identifiers across state and local storage
  const playerId = (window.appState.getPlayerId?.() || window.appState.state?.playerId || '').toLowerCase();
  const wallet = (window.appState.state?.walletAddress || '').toLowerCase();
  const linked = (window.appState.state?.linkedWalletAddress || '').toLowerCase();
  const localPid = (typeof localStorage !== 'undefined' ? (localStorage.getItem('polygame_player_id') || '') : '').toLowerCase();

  const WHITELISTED_IDS = [
    '0x10b9993990c9ef8a212c9557cb02ad94da9a654d', // Master Admin Wallet
    '0xpgt85c8416473bd6a8c45ada81ac85aeabb',       // Master Admin Player ID
    '0x92206284cae2b1be18c8bcc9042ee5cd3cfcd7a5', // Poss Wallet
    '0xpgt8312e02d37185b5983e6922d1dae1cce',       // Poss Player ID
    '0x5416216beb51f3327c37a5303f69280e51de9918', // Troubs Wallet
    '0xpgt1315acc40000000000000000000000000000'   // Troubs Player ID
  ];

  return WHITELISTED_IDS.includes(playerId) ||
         WHITELISTED_IDS.includes(wallet) ||
         WHITELISTED_IDS.includes(linked) ||
         WHITELISTED_IDS.includes(localPid);
}
window.isWhitelistedGameTester = isWhitelistedGameTester;

export function updateGameTileBadges(settings) {
  if (!settings && window.appState && window.appState.state) {
    settings = window.appState.state.gamePayoutSettings;
  }
  const defaultFallback = {
    stacker: { vip_only: true, test_mode: false, harvest_enabled: true },
    defense: { vip_only: false, test_mode: true, harvest_enabled: true },
    bubble: { vip_only: false, test_mode: false, harvest_enabled: true }
  };
  const activeSettings = Object.assign({}, defaultFallback, settings || {});

  const isWhitelistedTester = isWhitelistedGameTester();
  const schedule = (window.appState && window.appState.state) ? window.appState.state.featuredGameSchedule : {};
  const featuredInfo = getFeaturedWeeklyGame(activeSettings, schedule);
  const featuredKey = featuredInfo ? featuredInfo.gameKey : null;

  const cards = document.querySelectorAll('.nft-card[data-game-key], .profile-game-card[data-game-key]');
  cards.forEach(card => {
    const key = card.getAttribute('data-game-key');
    const conf = activeSettings[key] || {};
    let badgeContainer = card.querySelector('.game-tile-badges');
    if (!badgeContainer && !card.classList.contains('profile-game-card')) {
      badgeContainer = document.createElement('div');
      badgeContainer.className = 'game-tile-badges';
      badgeContainer.style.cssText = 'position: absolute; top: 12px; right: 12px; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; z-index: 5;';
      card.style.position = 'relative';
      card.prepend(badgeContainer);
    }

    let badgesHtml = '';

    // 0a. Featured Game of the Week (+10% PGT Bonus)
    if (featuredKey && key === featuredKey && !card.classList.contains('profile-game-card')) {
      badgesHtml += `
        <div class="badge-featured-game" title="Featured Game of the Week (${featuredInfo.weekId}) — +10% PGT Bonus" style="background: linear-gradient(135deg, rgba(0, 255, 136, 0.24), rgba(0, 240, 255, 0.24)); color: #00ff88; border: 1px solid rgba(0, 255, 136, 0.65); font-size: 0.65rem; font-weight: 900; padding: 0.22rem 0.6rem; border-radius: 12px; letter-spacing: 0.5px; box-shadow: 0 0 12px rgba(0, 255, 136, 0.35);">⭐ FEATURED +10% PGT</div>
      `;
    }

    // 0. Test Mode Check (Hidden from public; only visible to Admin, Ambassadors, and Whitelisted Testers)
    if (conf.test_mode) {
      if (!isWhitelistedTester) {
        card.style.display = 'none';
        return;
      } else {
        card.style.display = '';
        badgesHtml += `
          <div class="badge-test-mode" style="background: linear-gradient(135deg, #00f0ff, #7000ff); color: #fff; font-size: 0.65rem; font-weight: 900; padding: 0.2rem 0.55rem; border-radius: 12px; letter-spacing: 0.5px; box-shadow: 0 0 10px rgba(0, 240, 255, 0.4); text-shadow: 0 1px 2px rgba(0,0,0,0.5);">🧪 TEST MODE</div>
        `;
      }
    } else {
      card.style.display = '';
    }


    // 1. VIP Only Badge (Reusing Cyber Stacker's exact pill styling)
    if (conf.vip_only) {
      badgesHtml += `
        <div class="badge-vip-only" style="background: linear-gradient(135deg, #ffaa00, #ff5500); color: #000; font-size: 0.65rem; font-weight: 900; padding: 0.2rem 0.55rem; border-radius: 12px; letter-spacing: 0.5px; box-shadow: 0 0 10px rgba(255, 170, 0, 0.35);">👑 VIP ONLY</div>
      `;
    }

    // 2. No PGT Earned (In-Game Harvest disabled) Badge
    if (conf.harvest_enabled === false && key !== 'boss' && key !== 'space' && key !== 'roshambo' && key !== 'spinner' && key !== 'crash' && key !== 'plinko' && key !== 'mines' && key !== 'blackjack' && key !== 'slots') {
      badgesHtml += `
        <div class="badge-no-harvest" style="background: rgba(255, 0, 85, 0.2); color: #ff0055; border: 1px solid #ff0055; font-size: 0.65rem; font-weight: 800; padding: 0.2rem 0.55rem; border-radius: 12px; letter-spacing: 0.5px; box-shadow: 0 0 10px rgba(255, 0, 85, 0.25);">🚫 NO PGT EARNED</div>
      `;
    }

    // 3. Quantum Relics Season Badge (S1 vs S2; Cyber Defense permanently excluded)
    const S1_RELIC_GAMES = ['astrododge', 'invaders', 'drift', 'stacker', 'space'];
    const S2_RELIC_GAMES = ['skeet', 'bubble', 'runner', 'tetris', 'q2048'];
    if (S1_RELIC_GAMES.includes(key)) {
      badgesHtml += `
        <div class="badge-relic-season badge-relic-s1" title="Quantum Relics Season 1 Drops Active" style="background: linear-gradient(135deg, rgba(0, 240, 255, 0.22), rgba(255, 215, 0, 0.18)); color: #00f0ff; border: 1px solid rgba(0, 240, 255, 0.55); font-size: 0.65rem; font-weight: 900; padding: 0.2rem 0.55rem; border-radius: 12px; letter-spacing: 0.5px; box-shadow: 0 0 10px rgba(0, 240, 255, 0.25);">🏺 S1</div>
      `;
    } else if (S2_RELIC_GAMES.includes(key)) {
      badgesHtml += `
        <div class="badge-relic-season badge-relic-s2" title="Quantum Relics Season 2 Drops Active" style="background: linear-gradient(135deg, rgba(232, 121, 249, 0.25), rgba(236, 72, 153, 0.25)); color: #f0abfc; border: 1px solid rgba(232, 121, 249, 0.6); font-size: 0.65rem; font-weight: 900; padding: 0.2rem 0.55rem; border-radius: 12px; letter-spacing: 0.5px; box-shadow: 0 0 10px rgba(236, 72, 153, 0.28);">🏺 S2</div>
      `;
    }

    if (badgeContainer) {
      badgeContainer.innerHTML = badgesHtml;
    }
  });
}
window.updateGameTileBadges = updateGameTileBadges;

export function switchGameModeView(mode) {
  // VIP Access Guard check
  const isVip = window.appState && typeof window.appState.isVipActive === 'function' && window.appState.isVipActive();
  const isAmb = window.appState && window.appState.state && window.appState.state.isAmbassador;
  const isAdmin = window.appState && window.appState.state && window.appState.state.isAdmin;

  const settings = (window.appState && window.appState.state && window.appState.state.gamePayoutSettings) || {};
  const gameKeyMap = { 'arcade': 'astrododge', 'invaders': 'invaders', 'drift': 'drift', 'catcher': 'stacker', 'stacker': 'stacker', 'skeet': 'skeet', 'defense': 'defense', 'runner': 'runner', 'q2048': 'q2048', 'tetris': 'tetris', 'bubble': 'bubble', 'roshambo': 'roshambo', 'spinner': 'spinner', 'plinko': 'plinko', 'crash': 'crash', 'mines': 'mines', 'blackjack': 'blackjack', 'slots': 'slots', 'wordle': 'wordle', 'sudoku': 'sudoku' };
  const gKey = gameKeyMap[mode] || mode;

  // Test Mode Whitelist Guard (Blocks non-testers from launching test_mode games)
  const isTestMode = (settings[gKey] && settings[gKey].test_mode !== undefined)
    ? Boolean(settings[gKey].test_mode)
    : (gKey === 'defense');

  if (isTestMode) {
    if (!isWhitelistedGameTester()) {
      if (window.triggerToast) window.triggerToast("🧪 This game is currently in private test mode.", "warning");
      return;
    }
  }

  const isVipOnly = settings[gKey] ? Boolean(settings[gKey].vip_only) : (gKey === 'stacker');

  if (isVipOnly && !isVip && !isAdmin) {
    if (window.showVipLockModal) {
      window.showVipLockModal(settings[gKey]?.name || mode);
    } else if (window.triggerToast) {
      window.triggerToast("👑 VIP Exclusive Game! Upgrade to VIP Pass to play.", "warning");
    }
    return;
  }

  // Ensure Games view is active when launched directly from Dashboard or external links
  const gamesViewEl = document.getElementById('view-games');
  if (gamesViewEl && !gamesViewEl.classList.contains('active') && typeof window.switchTab === 'function') {
    window.switchTab('games');
  }

  const activeContainer = document.getElementById('active-game-container');
  const tabsContainer = document.getElementById('games-category-tabs');
  
  const gridEarn = document.getElementById('grid-category-earn');
  const gridDaily = document.getElementById('grid-category-daily');
  const gridBet = document.getElementById('grid-category-bet');

  if (activeContainer) {
    activeContainer.classList.remove('hidden-game');
    activeContainer.classList.add('active-game');
    document.body.classList.add('game-active');
    activeContainer.style.setProperty('display', 'grid', 'important');
  }
  if (tabsContainer) tabsContainer.style.display = 'flex';
  
  if (gridEarn) { gridEarn.style.display = 'none'; gridEarn.classList.add('grid-category-hidden'); }
  if (gridDaily) { gridDaily.style.display = 'none'; gridDaily.classList.add('grid-category-hidden'); }
  if (gridBet) { gridBet.style.display = 'none'; gridBet.classList.add('grid-category-hidden'); }

  const panelArcade = document.getElementById('panel-game-arcade');
  const panelInvaders = document.getElementById('panel-game-invaders');
  const panelDrift = document.getElementById('panel-game-drift');
  const panelStacker = document.getElementById('panel-game-stacker') || document.getElementById('panel-game-catcher');
  const panelSkeet = document.getElementById('panel-game-skeet');
  const panelDefense = document.getElementById('panel-game-defense');
  const panelRunner = document.getElementById('panel-game-runner');
  const panelQ2048 = document.getElementById('panel-game-q2048');
  const panelTetris = document.getElementById('panel-game-tetris');
  const panelBubble = document.getElementById('panel-game-bubble');
  const panelRoshambo = document.getElementById('panel-game-roshambo');
  const panelSpinner = document.getElementById('panel-game-spinner');
  const panelCrash = document.getElementById('panel-game-crash');
  const panelPlinko = document.getElementById('panel-game-plinko');
  const panelMines = document.getElementById('panel-game-mines');
  const panelBlackjack = document.getElementById('panel-game-blackjack');
  const panelSlots = document.getElementById('panel-game-slots');
  const panelWordle = document.getElementById('panel-game-wordle');
  const panelSudoku = document.getElementById('panel-game-sudoku');

  const lbArcade = document.getElementById('leaderboard-col-arcade');
  const lbInvaders = document.getElementById('leaderboard-col-invaders');
  const lbDrift = document.getElementById('leaderboard-col-drift');
  const lbStacker = document.getElementById('leaderboard-col-stacker') || document.getElementById('leaderboard-col-catcher');
  const lbSkeet = document.getElementById('leaderboard-col-skeet');
  const lbDefense = document.getElementById('leaderboard-col-defense');
  const lbRunner = document.getElementById('leaderboard-col-runner');
  const lbQ2048 = document.getElementById('leaderboard-col-q2048');
  const lbTetris = document.getElementById('leaderboard-col-tetris');
  const lbBubble = document.getElementById('leaderboard-col-bubble');

  const allPanels = [
    { el: panelArcade, key: 'arcade' },
    { el: panelInvaders, key: 'invaders' },
    { el: panelDrift, key: 'drift' },
    { el: panelStacker, key: 'stacker' },
    { el: panelSkeet, key: 'skeet' },
    { el: panelDefense, key: 'defense' },
    { el: panelRunner, key: 'runner' },
    { el: panelQ2048, key: 'q2048' },
    { el: panelTetris, key: 'tetris' },
    { el: panelBubble, key: 'bubble' },
    { el: panelRoshambo, key: 'roshambo' },
    { el: panelSpinner, key: 'spinner' },
    { el: panelCrash, key: 'crash' },
    { el: panelPlinko, key: 'plinko' },
    { el: panelMines, key: 'mines' },
    { el: panelBlackjack, key: 'blackjack' },
    { el: panelSlots, key: 'slots' },
    { el: panelWordle, key: 'wordle' },
    { el: panelSudoku, key: 'sudoku' }
  ];

  allPanels.forEach(({ el }) => {
    if (el) {
      el.style.removeProperty('display');
      el.style.display = 'none';
      el.classList.remove('game-panel-hidden');
    }
  });

  // Stop any other running arcade game loop when switching directly between games
  for (const g of ARCADE_GAMES_LIST) {
    if (g.key === gKey) continue;
    try {
      const inst = window[g.windowInstance];
      if (inst) {
        if (typeof inst.stop === 'function') inst.stop();
        else if (g.playingProp in inst) inst[g.playingProp] = false;
      }
    } catch (e) {}
  }

  // Skeet-specific element isolation
  const skeetHud = document.getElementById('skeet-hud');
  const skeetTouchpad = document.getElementById('skeet-touchpad');
  const skeetStart = document.getElementById('skeet-overlay-start');
  const skeetGameover = document.getElementById('skeet-overlay-gameover');

  if (mode !== 'skeet') {
    if (skeetHud) { skeetHud.style.removeProperty('display'); skeetHud.style.display = 'none'; }
    if (skeetTouchpad) { skeetTouchpad.style.removeProperty('display'); skeetTouchpad.style.display = 'none'; }
    if (skeetStart) { skeetStart.style.removeProperty('display'); skeetStart.style.display = 'none'; }
    if (skeetGameover) { skeetGameover.style.removeProperty('display'); skeetGameover.style.display = 'none'; }
    if (window.skeetEngine && typeof window.skeetEngine.stop === 'function') {
      try { window.skeetEngine.stop(); } catch (e) {}
    }
  }
  if (mode !== 'plinko') {
    if (typeof window.stopPlinkoLoop === 'function') {
      try { window.stopPlinkoLoop(); } catch (e) {}
    }
  }
  if (mode !== 'slots') {
    if (typeof window.stopSlotsAutoSpin === 'function') {
      try { window.stopSlotsAutoSpin(); } catch (e) {}
    }
  }

  ARCADE_GAMES_LIST.forEach(g => {
    const el = document.getElementById(g.lbColId) || (g.fallbackLbColId ? document.getElementById(g.fallbackLbColId) : null);
    if (el) el.style.display = 'none';
  });

  const runPostLoadInit = () => {
    if (mode === 'arcade') {
      if (window.sfx && typeof window.sfx.updateBgmSelectorUI === 'function') {
        window.sfx.updateBgmSelectorUI();
      }
    } else if (mode === 'drift') {
      if (window.cyberDrift && typeof window.cyberDrift.resize === 'function') {
        window.cyberDrift.resize();
      }
    } else if (mode === 'stacker' || mode === 'catcher') {
      if (window.cyberStacker) {
        if (typeof window.cyberStacker.ensureCanvas === 'function') window.cyberStacker.ensureCanvas();
        if (typeof window.cyberStacker.resize === 'function') window.cyberStacker.resize();
      }
    } else if (mode === 'skeet') {
      if (typeof window.initCyberSkeet === 'function') {
        const engine = window.initCyberSkeet();
        if (engine && typeof engine.resizeCanvas === 'function') engine.resizeCanvas();
      }
    } else if (mode === 'defense') {
      if (typeof window.initCyberDefense === 'function') window.initCyberDefense();
    } else if (mode === 'runner') {
      if (window.cyberRunner && typeof window.cyberRunner.resize === 'function') {
        window.cyberRunner.resize();
      }
    } else if (mode === 'q2048') {
      if (window.cyber2048 && typeof window.cyber2048.init === 'function') {
        window.cyber2048.init();
      }
    } else if (mode === 'tetris') {
      if (window.cyberTetrisGame) {
        if (typeof window.cyberTetrisGame.initCanvases === 'function') window.cyberTetrisGame.initCanvases();
        if (typeof window.cyberTetrisGame.render === 'function') window.cyberTetrisGame.render();
      }
    }
  };

  if (mode === 'arcade') {
    if (panelArcade) {
      panelArcade.style.removeProperty('display');
      panelArcade.style.display = 'flex';
    }
    if (lbArcade) lbArcade.style.display = 'block';
    const overlay = document.getElementById('game-ui-overlay');
    if (overlay) {
      overlay.classList.remove('hidden');
      overlay.style.removeProperty('display');
      overlay.style.display = 'flex';
    }
  } else if (mode === 'invaders') {
    if (panelInvaders) {
      panelInvaders.style.removeProperty('display');
      panelInvaders.style.display = 'flex';
    }
    if (lbInvaders) lbInvaders.style.display = 'block';
    const overlay = document.getElementById('invaders-ui-overlay');
    if (overlay) {
      overlay.style.removeProperty('display');
      overlay.style.display = 'flex';
    }
  } else if (mode === 'drift') {
    if (panelDrift) {
      panelDrift.style.removeProperty('display');
      panelDrift.style.display = 'flex';
    }
    if (lbDrift) lbDrift.style.display = 'block';
    const overlay = document.getElementById('drift-ui-overlay');
    if (overlay) {
      overlay.style.removeProperty('display');
      overlay.style.display = 'flex';
    }
    if (typeof window.loadDriftLeaderboard === 'function') window.loadDriftLeaderboard();
  } else if (mode === 'stacker' || mode === 'catcher') {
    if (panelStacker) {
      panelStacker.style.removeProperty('display');
      panelStacker.style.display = 'flex';
    }
    if (lbStacker) lbStacker.style.display = 'block';
    const startScreen = document.getElementById('stacker-start-screen') || document.getElementById('catcher-start-screen');
    if (startScreen) {
      startScreen.style.removeProperty('display');
      startScreen.style.display = 'flex';
    }
    if (typeof window.loadStackerLeaderboard === 'function') window.loadStackerLeaderboard();
    else if (typeof window.loadCatcherLeaderboard === 'function') window.loadCatcherLeaderboard();
  } else if (mode === 'skeet') {
    if (panelSkeet) {
      panelSkeet.style.removeProperty('display');
      panelSkeet.style.display = 'flex';
    }
    if (lbSkeet) lbSkeet.style.display = 'block';
    if (skeetHud) { skeetHud.style.removeProperty('display'); skeetHud.style.display = 'flex'; }
    if (skeetTouchpad) { skeetTouchpad.style.removeProperty('display'); skeetTouchpad.style.display = 'flex'; }
    if (skeetStart) {
      skeetStart.style.removeProperty('display');
      skeetStart.classList.remove('hidden');
      skeetStart.style.display = 'flex';
    }
    if (typeof window.loadSkeetLeaderboard === 'function') window.loadSkeetLeaderboard();
  } else if (mode === 'defense') {
    if (panelDefense) {
      panelDefense.style.removeProperty('display');
      panelDefense.style.display = 'flex';
    }
    if (lbDefense) lbDefense.style.display = 'block';
    const startScreen = document.getElementById('defense-overlay-start');
    if (startScreen) {
      startScreen.style.removeProperty('display');
      startScreen.style.display = 'flex';
    }
    const turretBar = document.getElementById('defense-turret-bar');
    if (turretBar) turretBar.style.display = 'none';
    if (typeof window.loadDefenseLeaderboard === 'function') window.loadDefenseLeaderboard();
    else if (typeof window.loadGameLeaderboard === 'function') window.loadGameLeaderboard('defense');
  } else if (mode === 'runner') {
    if (panelRunner) {
      panelRunner.style.removeProperty('display');
      panelRunner.style.display = 'flex';
    }
    if (lbRunner) lbRunner.style.display = 'block';
    const startScreen = document.getElementById('runner-start-screen');
    if (startScreen) {
      startScreen.style.removeProperty('display');
      startScreen.style.display = 'flex';
    }
    if (typeof window.loadRunnerLeaderboard === 'function') window.loadRunnerLeaderboard();
    else if (typeof window.loadGameLeaderboard === 'function') window.loadGameLeaderboard('runner');
  } else if (mode === 'q2048') {
    if (panelQ2048) {
      panelQ2048.style.removeProperty('display');
      panelQ2048.style.display = 'flex';
    }
    if (lbQ2048) lbQ2048.style.display = 'block';
    const startScreen = document.getElementById('q2048-start-screen');
    if (startScreen) {
      startScreen.style.removeProperty('display');
      startScreen.style.display = 'flex';
    }
    if (typeof window.loadQ2048Leaderboard === 'function') window.loadQ2048Leaderboard();
    else if (typeof window.loadGameLeaderboard === 'function') window.loadGameLeaderboard('q2048');
  } else if (mode === 'tetris') {
    if (panelTetris) {
      panelTetris.style.removeProperty('display');
      panelTetris.style.display = 'flex';
    }
    if (lbTetris) lbTetris.style.display = 'block';
    const startScreen = document.getElementById('tetris-start-screen');
    if (startScreen) {
      startScreen.style.removeProperty('display');
      startScreen.style.display = 'flex';
    }
    const overScreen = document.getElementById('tetris-gameover-screen');
    if (overScreen) overScreen.style.display = 'none';
    const pauseScreen = document.getElementById('tetris-pause-screen');
    if (pauseScreen) pauseScreen.style.display = 'none';

    // Update best score display
    const highscore = (window.PolyState?.state?.user?.tetris_highscore) || (window.appState?.state?.tetrisHighScore) || 0;
    const bestEl = document.getElementById('tetris-best-val');
    if (bestEl) bestEl.innerText = highscore.toLocaleString();

    if (typeof window.loadTetrisLeaderboard === 'function') window.loadTetrisLeaderboard();
    else if (typeof window.loadGameLeaderboard === 'function') window.loadGameLeaderboard('tetris');
  } else if (mode === 'bubble') {
    if (panelBubble) {
      panelBubble.style.removeProperty('display');
      panelBubble.style.display = 'flex';
    }
    if (lbBubble) lbBubble.style.display = 'block';
    const overlay = document.getElementById('bubble-ui-overlay');
    if (overlay) {
      overlay.style.removeProperty('display');
      overlay.style.display = 'flex';
    }
    if (typeof window.loadBubbleLeaderboard === 'function') window.loadBubbleLeaderboard();
    else if (typeof window.loadGameLeaderboard === 'function') window.loadGameLeaderboard('bubble');
  } else if (mode === 'roshambo') {
    if (panelRoshambo) {
      panelRoshambo.style.removeProperty('display');
      panelRoshambo.style.display = 'block';
    }
    if (typeof window.updateRoshamboWagerLabels === 'function') window.updateRoshamboWagerLabels();
  } else if (mode === 'spinner') {
    if (panelSpinner) {
      panelSpinner.style.removeProperty('display');
      panelSpinner.style.display = 'block';
    }
    if (typeof window.updateSpinnerWagerLabels === 'function') window.updateSpinnerWagerLabels();
  } else if (mode === 'crash') {
    if (panelCrash) {
      panelCrash.style.removeProperty('display');
      panelCrash.style.display = 'block';
    }
    if (window.updateCrashWagerLabels) window.updateCrashWagerLabels();
  } else if (mode === 'plinko') {
    if (panelPlinko) {
      panelPlinko.style.removeProperty('display');
      panelPlinko.style.display = 'block';
    }
    if (window.updatePlinkoWagerLabels) window.updatePlinkoWagerLabels();
    if (typeof window.startPlinkoLoop === 'function') {
      try { window.startPlinkoLoop(); } catch (e) {}
    }
  } else if (mode === 'mines') {
    if (panelMines) {
      panelMines.style.removeProperty('display');
      panelMines.style.display = 'block';
    }
    if (window.updateMinesWagerLabels) window.updateMinesWagerLabels();
    if (window.renderMinesBoard) window.renderMinesBoard();
  } else if (mode === 'blackjack') {
    if (panelBlackjack) {
      panelBlackjack.style.removeProperty('display');
      panelBlackjack.style.display = 'flex';
    }
    if (typeof window.initBlackjackGame === 'function') window.initBlackjackGame();
    if (window.innerWidth <= 768 && typeof window.openMobileGameFullscreen === 'function') {
      window.openMobileGameFullscreen();
    }
  } else if (mode === 'slots') {
    if (panelSlots) {
      panelSlots.style.removeProperty('display');
      panelSlots.style.display = 'flex';
    }
    if (typeof window.initSlotsGame === 'function') window.initSlotsGame();
  } else if (mode === 'wordle') {
    if (panelWordle) {
      panelWordle.style.removeProperty('display');
      panelWordle.style.display = 'flex';
    }
    if (typeof window.initWordleGame === 'function') window.initWordleGame();
  } else if (mode === 'sudoku') {
    if (panelSudoku) {
      panelSudoku.style.removeProperty('display');
      panelSudoku.style.display = 'flex';
    }
    if (typeof window.initSudokuGame === 'function') window.initSudokuGame();
  }

  // Lazy-load the selected game engine script on first visit (or initialize immediately if cached)
  if (isGameLoaded(mode)) {
    runPostLoadInit();
  } else {
    ensureGameLoaded(mode).then(runPostLoadInit).catch((err) => {
      console.error(`[Games] Failed to load engine for "${mode}":`, err);
      if (window.triggerToast) {
        window.triggerToast('Failed to load game engine. Please try again.', 'error');
      }
    });
  }

  // Synchronize Unified Arcade Top HUD Bar (Game Badge, Active Multiplier Pill, Audio Mute, Aspect Frame)
  if (PolyArcadeHost && typeof PolyArcadeHost.syncHeaderBar === 'function') {
    PolyArcadeHost.syncHeaderBar(mode);
  }

  // Immediately sync bottom Earn Multiplier labels before game start
  const bottomBoostMap = {
    astrododge: 'game-nft-boost-label',
    invaders: 'invaders-nft-boost-label',
    bubble: 'bubble-nft-boost-label'
  };
  const bottomBoostId = bottomBoostMap[gKey];
  if (bottomBoostId && PolyGameSDK && typeof PolyGameSDK.getActiveMultiplier === 'function') {
    const bottomEl = document.getElementById(bottomBoostId);
    const multData = PolyGameSDK.getActiveMultiplier(gKey);
    if (bottomEl && multData) {
      const featSpan = (multData.featuredMult > 1.0)
        ? ' <span style="color:#00ff88; font-size:0.75rem;">(⭐ +10%)</span>'
        : '';
      bottomEl.innerHTML = `${Number(multData.total || 1).toFixed(2)}x${featSpan}`;
    }
  }

  // Automatically trigger full screen mode on mobile screens (≤768px width or landscape mobile ≤500px height)
  if (window.innerWidth <= 768 || window.innerHeight <= 500) {
    if (typeof window.openMobileGameFullscreen === 'function') {
      window.openMobileGameFullscreen();
    }
  }
}

if (typeof window !== 'undefined') {
  window.switchGameCategory = switchGameCategory;
  window.closeGameView = closeGameView;
  window.switchGameModeView = switchGameModeView;
}

// ============================================================
// TOP 3 BEST WEEKLY PLAYERS (ARCADE GRAND PRIX SHOWCASE)
// Points: 1st=5pts, 2nd=4pts, 3rd=3pts, 4th=2pts, 5th-10th=1pt
// Strict Guard: Never counts games in test mode
// ============================================================

// ARCADE_GAMES is exported from games-registry.js at top of module

export const GRAND_PRIX_POINTS_LOOKUP = [5, 4, 3, 2, 1, 1, 1, 1, 1, 1];

export function checkIsCurrentUser(player) {
  if (!player) return false;
  if (!window.appState || !window.appState.state || !window.appState.isPlayerConnected()) return false;
  const currentPid = (window.appState.getPlayerId?.() || window.appState.state.playerId || '').toLowerCase();
  const currentPrimary = (window.appState.state.walletAddress || '').toLowerCase();
  const currentLinked = (window.appState.state.linkedWalletAddress || '').toLowerCase();

  const pPid = (player.playerId || player.player_id || '').toLowerCase();
  const pLinked = (player.linkedWallet || player.linked_wallet_address || '').toLowerCase();

  if (currentPid && (currentPid === pPid || currentPid === pLinked)) return true;
  if (currentPrimary && (currentPrimary === pPid || currentPrimary === pLinked)) return true;
  if (currentLinked && (currentLinked === pPid || currentLinked === pLinked)) return true;
  return false;
}

// 5-minute client cache + in-flight deduplication for Grand Prix podium & weekly standings
let cachedGrandPrixTop3 = null;
let lastGrandPrixFetchTime = 0;
let inFlightGrandPrixPromise = null;
const GRAND_PRIX_CACHE_TTL_MS = 5 * 60 * 1000; // 5-minute TTL to reduce Supabase edge log ingestion

let cachedStandingGameResults = null;
let lastStandingFetchTime = 0;
const STANDING_CACHE_TTL_MS = 5 * 60 * 1000; // 5-minute TTL to reduce Supabase edge log ingestion

export function invalidateGrandPrixCache() {
  cachedGrandPrixTop3 = null;
  lastGrandPrixFetchTime = 0;
  cachedStandingGameResults = null;
  lastStandingFetchTime = 0;
}
window.invalidateGrandPrixCache = invalidateGrandPrixCache;

export async function loadTopWeeklyArcadePlayers(forceRefresh = false) {
  const container = document.getElementById('weekly-champions-podium');
  if (!container) return;

  const gamesView = document.getElementById('view-games');
  if (!forceRefresh && gamesView && !gamesView.classList.contains('active')) return;

  const now = Date.now();
  if (!forceRefresh && cachedGrandPrixTop3 && (now - lastGrandPrixFetchTime < GRAND_PRIX_CACHE_TTL_MS)) {
    renderGrandPrixPodium(cachedGrandPrixTop3, container);
    return;
  }

  if (!forceRefresh && inFlightGrandPrixPromise) {
    try {
      const top3 = await inFlightGrandPrixPromise;
      if (top3) renderGrandPrixPodium(top3, container);
    } catch (_) {}
    return;
  }

  const client = (typeof supabase !== 'undefined' && supabase) ? supabase : (typeof window !== 'undefined' ? window.supabaseClient : null);
  if (!client) {
    container.innerHTML = '<div class="podium-empty-slot" style="grid-column: 1 / -1;">Database connecting...</div>';
    return;
  }

  // 1. Determine eligible arcade games, STRICTLY EXCLUDING any games in test mode
  const settings = (window.appState && window.appState.state && window.appState.state.gamePayoutSettings) || {};
  
  const eligibleGames = ARCADE_GAMES.filter(g => {
    const conf = settings[g.settingKey] || (g.settingKey === 'stacker' ? settings.catcher : null);
    // Strict Guard: Exclude if test_mode is enabled in global settings
    return !conf || conf.test_mode !== true;
  });

  inFlightGrandPrixPromise = (async () => {
    const POINTS_LOOKUP = GRAND_PRIX_POINTS_LOOKUP; // 1st: 5pts, 2nd: 4pts, 3rd: 3pts, 4th: 2pts, 5th-10th: 1pt

    // Fetch all eligible games in 1 single batched users query (cuts 10 HTTP/log calls down to 1)
    const scoreCols = Array.from(new Set(eligibleGames.map(g => g.scoreField)));
    let allRows = [];
    if (scoreCols.length > 0) {
      try {
        const orClause = scoreCols.map(c => `${c}.gt.0`).join(',');
        const { data, error } = await client.from('users')
          .select(`player_id, linked_wallet_address, username, is_banned, ${scoreCols.join(', ')}`)
          .or(orClause)
          .limit(500);
        if (error) {
          console.warn('[loadTopWeeklyArcadePlayers] Batched query error:', error);
        } else if (Array.isArray(data)) {
          allRows = data.filter(r => !r.is_banned);
        }
      } catch (err) {
        console.warn('[loadTopWeeklyArcadePlayers] Batched fetch failed:', err);
      }
    }
    const gameResults = eligibleGames.map((g) => {
      const rows = allRows
        .filter(r => Number(r[g.scoreField] || 0) > 0)
        .sort((a, b) => Number(b[g.scoreField] || 0) - Number(a[g.scoreField] || 0))
        .slice(0, 10);
      return { game: g, rows };
    });

    // Aggregate points by unique player
    const playerScores = {};

    gameResults.forEach(({ game, rows }) => {
      rows.forEach((row, idx) => {
        const rank = idx + 1;
        const pts = POINTS_LOOKUP[idx] || 1;
        const uniqueKey = (row.linked_wallet_address || row.player_id || '').toLowerCase();
        if (!uniqueKey) return;

        if (!playerScores[uniqueKey]) {
          playerScores[uniqueKey] = {
            playerId: row.player_id,
            linkedWallet: row.linked_wallet_address,
            username: row.username,
            totalPoints: 0,
            goldCount: 0,
            silverCount: 0,
            bronzeCount: 0,
            placements: []
          };
        }

        playerScores[uniqueKey].totalPoints += pts;
        if (rank === 1) playerScores[uniqueKey].goldCount++;
        else if (rank === 2) playerScores[uniqueKey].silverCount++;
        else if (rank === 3) playerScores[uniqueKey].bronzeCount++;

        playerScores[uniqueKey].placements.push({
          gameKey: game.key,
          title: game.shortTitle,
          icon: game.icon,
          rank: rank,
          pts: pts
        });
      });
    });

    // Sort players: Total points DESC, then gold count DESC, then silver count DESC, then bronze count DESC
    const sortedPlayers = Object.values(playerScores).sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      if (b.goldCount !== a.goldCount) return b.goldCount - a.goldCount;
      if (b.silverCount !== a.silverCount) return b.silverCount - a.silverCount;
      return b.bronzeCount - a.bronzeCount;
    });

    // Top 3 for the podium
    const top3 = sortedPlayers.slice(0, 3);
    cachedGrandPrixTop3 = top3;
    lastGrandPrixFetchTime = Date.now();
    return top3;
  })();

  try {
    const top3 = await inFlightGrandPrixPromise;
    renderGrandPrixPodium(top3, container);
  } catch (err) {
    console.error("[loadTopWeeklyArcadePlayers] Unexpected error:", err);
    container.innerHTML = '<div class="podium-empty-row" style="color: var(--color-danger);">Error loading weekly champions.</div>';
  } finally {
    inFlightGrandPrixPromise = null;
  }
}

function renderGrandPrixPodium(top3, container) {
  if (!top3 || top3.length === 0) {
    container.innerHTML = `
      <div class="podium-empty-row">
        <span>🎮 No arcade scores recorded yet this week!</span>
        <span style="color: var(--text-dim);">0 pts</span>
      </div>
    `;
    return;
  }

  const podiumRanks = [
    { rank: 1, medal: '🥇', class: 'rank-1' },
    { rank: 2, medal: '🥈', class: 'rank-2' },
    { rank: 3, medal: '🥉', class: 'rank-3' }
  ];

  let html = '';

  for (let i = 0; i < 3; i++) {
    const pConf = podiumRanks[i];
    const player = top3[i];

    if (!player) {
      html += `
        <div class="podium-empty-row">
          <div class="podium-row-left">
            <span class="podium-rank-icon">${pConf.medal}</span>
            <span style="color: var(--text-dim);">Awaiting Challenger...</span>
          </div>
          <span style="color: var(--text-dim); font-size: 0.75rem;">-- pts</span>
        </div>
      `;
      continue;
    }

    const isUser = checkIsCurrentUser(player);
    const targetAddr = player.linkedWallet || player.playerId || '';
    const isInternalAddr = (addr) => !addr || addr.toLowerCase().startsWith('0xpgt') || addr.toLowerCase().startsWith('0xg');
    let shortAddr = targetAddr;
    if (shortAddr.length >= 12) {
      shortAddr = `${shortAddr.substring(0, 6)}...${shortAddr.substring(shortAddr.length - 4)}`;
    }
    let displayName = player.username;
    if (isUser && window.appState && window.appState.state && window.appState.state.username) {
      displayName = window.appState.state.username;
    }
    if (!displayName || displayName.trim() === '') {
      displayName = isInternalAddr(targetAddr) ? 'Player_' + targetAddr.substring(targetAddr.length - 4) : shortAddr;
    }

    const safeDisplayName = typeof escapeHtml === 'function' ? escapeHtml(displayName) : (displayName || '');
    const safeTargetAddr = encodeURIComponent(targetAddr);

    html += `
      <div class="podium-row ${pConf.class}" onclick="if(window.openPublicProfile) window.openPublicProfile('${safeTargetAddr}')" title="Click to view profile">
        <div class="podium-row-left">
          <span class="podium-rank-icon">${pConf.medal}</span>
          <span class="podium-player-name">${safeDisplayName}</span>
          ${isUser ? '<span style="background: rgba(0, 255, 135, 0.2); color: #00ff87; border: 1px solid #00ff87; font-size: 0.62rem; font-weight: 800; padding: 0.05rem 0.35rem; border-radius: 6px;">(You)</span>' : ''}
        </div>
        <div class="podium-row-pts">
          ${player.totalPoints} pts
        </div>
      </div>
    `;
  }

  container.innerHTML = html;
}

// ============================================================
// MY WEEKLY STANDING & PAYOUT MODAL
// Aggregates user's rank, high score, Grand Prix points, and 
// estimated Sunday weekly PGT prize across all arcade games
// ============================================================

export async function openMyWeeklyStandingModal(forceRefresh = false) {
  if (typeof openModal === 'function') {
    openModal('my-weekly-standing');
  } else if (typeof window.openModal === 'function') {
    window.openModal('my-weekly-standing');
  }

  const bodyEl = document.getElementById('my-weekly-standing-body');
  if (!bodyEl) return;

  // Render initial loading skeleton
  bodyEl.innerHTML = `
    <div style="text-align: center; padding: 2.2rem 1rem;">
      <div style="font-size: 2.5rem; animation: pulse-live 1.5s infinite ease-in-out; margin-bottom: 0.75rem;">📊</div>
      <div style="color: var(--color-primary); font-weight: 800; font-size: 1rem; margin-bottom: 0.35rem;">Fetching Tournament Leaderboards...</div>
      <div style="color: var(--text-dim); font-size: 0.8rem;">Calculating your weekly rankings, Grand Prix points, and projected PGT pool rewards.</div>
    </div>
  `;

  const isConnected = !!(window.appState && typeof window.appState.isPlayerConnected === 'function' && window.appState.isPlayerConnected());
  if (!isConnected) {
    bodyEl.innerHTML = `
      <div style="text-align: center; padding: 2rem 1.5rem; background: rgba(0, 240, 255, 0.04); border: 1px solid rgba(0, 240, 255, 0.2); border-radius: 12px;">
        <span style="font-size: 2.5rem; display: block; margin-bottom: 0.75rem;">🔒</span>
        <h4 style="color: #fff; font-size: 1.1rem; font-weight: 800; margin: 0 0 0.4rem 0;">Account Not Connected</h4>
        <p style="color: var(--text-muted); font-size: 0.82rem; line-height: 1.5; margin: 0 auto 1.25rem auto; max-width: 400px;">
          Connect your Web3 wallet or guest account to view your live weekly rankings, championship Grand Prix points, and projected Sunday PGT payouts.
        </p>
        <button class="btn btn-primary" onclick="closeModal('my-weekly-standing'); if(window.openModal) window.openModal('wallet');" style="background: linear-gradient(135deg, var(--color-primary), var(--color-secondary)); color: #000; font-weight: 800; font-size: 0.85rem; padding: 0.65rem 1.5rem; border-radius: 8px; border: none; cursor: pointer;">
          🔗 Connect Wallet / Account
        </button>
      </div>
    `;
    return;
  }

  const client = (typeof supabase !== 'undefined' && supabase) ? supabase : (typeof window !== 'undefined' ? window.supabaseClient : null);
  if (!client) {
    bodyEl.innerHTML = '<div style="text-align: center; color: var(--color-danger); padding: 2rem;">Database connecting... Please retry in a moment.</div>';
    return;
  }

  const settings = (window.appState && window.appState.state && window.appState.state.gamePayoutSettings) || {};
  const eligibleGames = ARCADE_GAMES.filter(g => {
    const conf = settings[g.settingKey] || (g.settingKey === 'stacker' ? settings.catcher : null);
    return !conf || conf.test_mode !== true;
  });

  const multis = (window.appState && typeof window.appState.getMultipliers === 'function') ? window.appState.getMultipliers() : {};
  const playerMult = multis.totalLeaderboardMultiplier || 1.0;
  const playerMultStr = playerMult % 1 === 0 ? playerMult.toFixed(0) : playerMult.toFixed(2).replace(/0$/, '');
  const isVip = !!multis.isVip;
  const vipLvl = multis.vipLevel;

  try {
    const POINTS_LOOKUP = GRAND_PRIX_POINTS_LOOKUP;

    // 90-second client cache check for weekly standing top 100 queries (Best Run + Weekly Total pools)
    let gameResults;
    const now = Date.now();
    if (!forceRefresh && cachedStandingGameResults && (now - lastStandingFetchTime < STANDING_CACHE_TTL_MS)) {
      gameResults = cachedStandingGameResults;
    } else {
      const scoreCols = Array.from(new Set(eligibleGames.map(g => g.scoreField)));
      const orClause = scoreCols.map(c => `${c}.gt.0`).join(',');
      const [poolsRes, allUsersRes, wtResults] = await Promise.all([
        Promise.resolve(
          client.from('arcade_weekly_total_pools').select('game_key, pool_pgt')
        ).catch(() => ({ data: [], error: null })),
        scoreCols.length > 0
          ? Promise.resolve(
              client.from('users')
                .select(`player_id, linked_wallet_address, username, is_banned, ${scoreCols.join(', ')}`)
                .or(orClause)
                .limit(500)
            ).catch(() => ({ data: [], error: null }))
          : Promise.resolve({ data: [], error: null }),
        Promise.all(eligibleGames.map(async (g) => {
          try {
            const wtRes = await Promise.resolve(
              client.rpc('get_arcade_weekly_points_leaderboard', {
                p_game_key: g.key,
                p_limit: 100
              })
            ).catch(() => ({ data: [], error: null }));
            return (wtRes && !wtRes.error && wtRes.data) ? wtRes.data.filter(u => !u.is_banned) : [];
          } catch (err) {
            console.warn(`[openMyWeeklyStandingModal] Weekly total fetch failed for ${g.key}:`, err);
            return [];
          }
        }))
      ]);
      const allStandingUsers = (allUsersRes && !allUsersRes.error && Array.isArray(allUsersRes.data))
        ? allUsersRes.data.filter(u => !u.is_banned)
        : [];
      const perGameResults = eligibleGames.map((g, idx) => ({
        game: g,
        rows: allStandingUsers
          .filter(u => Number(u[g.scoreField] || 0) > 0)
          .sort((a, b) => Number(b[g.scoreField] || 0) - Number(a[g.scoreField] || 0))
          .slice(0, 100),
        wtRows: wtResults[idx] || []
      }));
      const wtPoolMap = {};
      ((poolsRes && !poolsRes.error && poolsRes.data) || []).forEach(r => {
        if (r && r.game_key) wtPoolMap[r.game_key] = Number(r.pool_pgt || 0);
      });
      gameResults = perGameResults.map(item => ({
        ...item,
        wtPool: wtPoolMap[item.game.key] || 0
      }));
      cachedStandingGameResults = gameResults;
      lastStandingFetchTime = Date.now();
    }

    // 1. Calculate Grand Prix points across all players using top 10 rows
    const playerScores = {};
    gameResults.forEach(({ game, rows }) => {
      const top10 = rows.slice(0, 10);
      top10.forEach((row, idx) => {
        const rank = idx + 1;
        const pts = POINTS_LOOKUP[idx] || 1;
        const uniqueKey = (row.linked_wallet_address || row.player_id || '').toLowerCase();
        if (!uniqueKey) return;

        if (!playerScores[uniqueKey]) {
          playerScores[uniqueKey] = {
            playerId: row.player_id,
            linkedWallet: row.linked_wallet_address,
            username: row.username,
            totalPoints: 0,
            goldCount: 0,
            silverCount: 0,
            bronzeCount: 0
          };
        }

        playerScores[uniqueKey].totalPoints += pts;
        if (rank === 1) playerScores[uniqueKey].goldCount++;
        else if (rank === 2) playerScores[uniqueKey].silverCount++;
        else if (rank === 3) playerScores[uniqueKey].bronzeCount++;
      });
    });

    const sortedPlayers = Object.values(playerScores).sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      if (b.goldCount !== a.goldCount) return b.goldCount - a.goldCount;
      if (b.silverCount !== a.silverCount) return b.silverCount - a.silverCount;
      return b.bronzeCount - a.bronzeCount;
    });

    let userGpRank = null;
    let userGpPoints = 0;
    const gpUserIdx = sortedPlayers.findIndex(p => checkIsCurrentUser(p));
    if (gpUserIdx >= 0) {
      userGpRank = gpUserIdx + 1;
      userGpPoints = sortedPlayers[gpUserIdx].totalPoints;
    }

    // 2. Calculate game-by-game stats (Best Run + Weekly Total Pool)
    let totalEstHighScorePgt = 0;
    let totalEstWeeklyTotalPgt = 0;
    let totalEstWeeklyPgt = 0;
    let gamesRankedInTop100 = 0;

    const gameRowsHtml = gameResults.map(({ game, rows, wtRows = [], wtPool = 0 }) => {
      const uIdx = rows.findIndex(r => checkIsCurrentUser(r));
      const wtIdx = wtRows.findIndex(r => checkIsCurrentUser(r));
      let rank = null;
      let score = 0;
      let gpPts = 0;
      let basePrize = 0;
      let finalPrize = 0;
      let wtRank = wtIdx >= 0 ? wtIdx + 1 : null;
      let wtPrize = wtRank ? getWeeklyTotalPrizeForRank(wtRank, wtPool) : 0;

      const conf = settings[game.settingKey] || (game.settingKey === 'stacker' ? settings.catcher : null) || {};
      const pool = (conf.weekly_pool_pgt !== undefined && conf.weekly_pool_pgt !== null) ? Number(conf.weekly_pool_pgt) : game.defaultPool;

      if (uIdx >= 0) {
        rank = uIdx + 1;
        score = rows[uIdx][game.scoreField] || 0;
        gpPts = (rank <= 10) ? (POINTS_LOOKUP[uIdx] || 1) : 0;
        basePrize = getWeeklyPrizeForRank(rank, pool);
        finalPrize = Math.round(basePrize * playerMult);
        totalEstHighScorePgt += finalPrize;
        gamesRankedInTop100++;
      } else {
        let localScore = 0;
        if (window.appState && window.appState.state) {
          localScore = parseInt(window.appState.state[game.stateScoreKey] || 0, 10);
          if (game.key === 'astrododge' && !localScore) {
            localScore = parseInt(window.appState.state.highScore || 0, 10);
          }
        }
        score = localScore;
        rank = localScore > 0 ? 101 : null; // 101 represents 100+
      }
      if (wtPrize > 0) {
        totalEstWeeklyTotalPgt = Math.round((totalEstWeeklyTotalPgt + wtPrize) * 100) / 100;
      }
      const rowTotalPrize = Math.round((finalPrize + wtPrize) * 100) / 100;
      totalEstWeeklyPgt = Math.round((totalEstHighScorePgt + totalEstWeeklyTotalPgt) * 100) / 100;

      let rankBadgeHtml = '';
      if (rank === 1) {
        rankBadgeHtml = '<span style="background: rgba(255, 170, 0, 0.2); color: #ffaa00; border: 1px solid rgba(255, 170, 0, 0.45); font-weight: 800; font-size: 0.68rem; padding: 0.1rem 0.35rem; border-radius: 6px; white-space: nowrap;">🥇 1st</span>';
      } else if (rank === 2) {
        rankBadgeHtml = '<span style="background: rgba(0, 240, 255, 0.2); color: #00f0ff; border: 1px solid rgba(0, 240, 255, 0.45); font-weight: 800; font-size: 0.68rem; padding: 0.1rem 0.35rem; border-radius: 6px; white-space: nowrap;">🥈 2nd</span>';
      } else if (rank === 3) {
        rankBadgeHtml = '<span style="background: rgba(255, 119, 0, 0.2); color: #ff7700; border: 1px solid rgba(255, 119, 0, 0.45); font-weight: 800; font-size: 0.68rem; padding: 0.1rem 0.35rem; border-radius: 6px; white-space: nowrap;">🥉 3rd</span>';
      } else if (rank && rank <= 10) {
        rankBadgeHtml = `<span style="background: rgba(0, 255, 135, 0.15); color: #00ff87; border: 1px solid rgba(0, 255, 135, 0.4); font-weight: 800; font-size: 0.68rem; padding: 0.1rem 0.35rem; border-radius: 6px; white-space: nowrap;">#${rank}</span>`;
      } else if (rank && rank <= 100) {
        rankBadgeHtml = `<span style="background: rgba(255, 255, 255, 0.08); color: #fff; border: 1px solid var(--border-glass); font-weight: 700; font-size: 0.68rem; padding: 0.1rem 0.35rem; border-radius: 6px; white-space: nowrap;">#${rank}</span>`;
      } else if (rank === 101) {
        rankBadgeHtml = '<span style="color: var(--text-dim); font-size: 0.68rem; font-weight: 600; white-space: nowrap;">100+</span>';
      } else {
        rankBadgeHtml = '<span style="color: var(--text-dim); font-size: 0.68rem; opacity: 0.6; white-space: nowrap;">Unranked</span>';
      }

      // Check user's career best to highlight easy rank-beat opportunities
      let careerBest = 0;
      if (window.appState && window.appState.state) {
        careerBest = Math.max(
          parseInt(window.appState.state[game.careerKey] || 0, 10),
          parseInt(window.appState.state[game.stateScoreKey] || 0, 10)
        );
        if (game.key === 'stacker') {
          careerBest = Math.max(careerBest, parseInt(window.appState.state.alltimeCatcherHighScore || 0, 10));
        }
      }

      let opportunityHtml = '';
      const isUnranked = !rank || rank > 100 || score === 0;

      if (isUnranked) {
        // Player is unranked: guaranteed opportunity to improve ranking by playing
        let tooltip = `🎯 Unranked Opportunity! Play ${game.title} this week to enter the leaderboard and earn weekly PGT prizes!`;
        if (careerBest > 0 && rows.length > 0) {
          const otherRows = rows.filter(r => !checkIsCurrentUser(r));
          const betterCount = otherRows.filter(r => (r[game.scoreField] || 0) >= careerBest).length;
          const potentialRank = betterCount + 1;
          if (potentialRank <= 100) {
            const potentialBasePrize = getWeeklyPrizeForRank(potentialRank, pool);
            const potentialFinalPrize = Math.round(potentialBasePrize * playerMult);
            tooltip = `🎯 Unranked Opportunity! Career Best (${careerBest.toLocaleString()} pts) can reach Rank #${potentialRank}${potentialFinalPrize > 0 ? ` (+${potentialFinalPrize.toLocaleString()} PGT)` : ''}`;
          }
        }
        const safeTooltip = (typeof escapeHtml === 'function' ? escapeHtml(tooltip) : tooltip).replace(/'/g, '&#39;');
        opportunityHtml = `<span class="standing-opportunity-badge" title="${safeTooltip}" onclick="event.stopPropagation(); if(window.triggerToast) window.triggerToast('${tooltip.replace(/'/g, "\\'")}', 'info');">🎯</span>`;
      } else if (careerBest > (score * 1.33) && rows.length > 0) {
        // Player is ranked: only show if career best is >33% higher than current weekly score
        const otherRows = rows.filter(r => !checkIsCurrentUser(r));
        const betterCount = otherRows.filter(r => (r[game.scoreField] || 0) >= careerBest).length;
        const potentialRank = betterCount + 1;

        if (potentialRank < rank && potentialRank <= 100) {
          const potentialBasePrize = getWeeklyPrizeForRank(potentialRank, pool);
          const potentialFinalPrize = Math.round(potentialBasePrize * playerMult);
          const diffPgt = Math.max(0, potentialFinalPrize - finalPrize);
          const pctHigher = Math.round(((careerBest - score) / score) * 100);
          const tooltip = `🎯 Easy Beat! Career Best (${careerBest.toLocaleString()} pts (+${pctHigher}% vs weekly)) can reach Rank #${potentialRank}${diffPgt > 0 ? ` (+${diffPgt.toLocaleString()} PGT)` : ''}`;
          const safeTooltip = (typeof escapeHtml === 'function' ? escapeHtml(tooltip) : tooltip).replace(/'/g, '&#39;');
          opportunityHtml = `<span class="standing-opportunity-badge" title="${safeTooltip}" onclick="event.stopPropagation(); if(window.triggerToast) window.triggerToast('${tooltip.replace(/'/g, "\\'")}', 'info');">🎯</span>`;
        }
      }

      const isRankedInPool = (rank && rank <= 100) || (wtRank && wtRank <= 100);
      const wtPrizeStr = wtPrize > 0 ? wtPrize.toLocaleString(undefined, { minimumFractionDigits: wtPrize % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 }) : '0';
      const rowTotalStr = rowTotalPrize.toLocaleString(undefined, { minimumFractionDigits: rowTotalPrize % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 });

      return `
        <div class="standing-breakdown-row ${isRankedInPool ? 'is-ranked' : ''}" onclick="closeModal('my-weekly-standing'); if(window.switchTab) window.switchTab('games'); if(window.switchGameModeView) window.switchGameModeView('${game.modeView}');" title="Click to play ${game.title}">
          <div class="standing-col-game">
            <span class="standing-game-icon">${game.icon}</span>
            <div class="standing-game-meta">
              <div class="standing-game-title">
                <span>${game.title}</span>
                ${opportunityHtml}
              </div>
              <div class="standing-game-pool">Pool: ${pool.toLocaleString()} PGT${wtPool > 0 ? ` · 🔥 ${Math.round(wtPool).toLocaleString()}` : ''}</div>
            </div>
          </div>
          
          <div class="standing-col-rank">
            ${rankBadgeHtml}
            <span class="standing-score-val">${score > 0 ? score.toLocaleString() : '--'}</span>
            ${wtRank ? `<span style="font-size:0.62rem; color:#ffb347; font-weight:700;">🔥 #${wtRank} Total</span>` : ''}
          </div>

          <div class="standing-col-payout">
            ${rowTotalPrize > 0 ? `
              <div class="standing-payout-val">+${rowTotalStr} PGT</div>
              <div class="standing-sub-payout">${gpPts > 0 ? `+${gpPts} GP` : ''}${wtPrize > 0 ? ` <span style="color:#ffb347;">(🔥+${wtPrizeStr})</span>` : ''} ${finalPrize > 0 && playerMult > 1.0 ? `<span style="color:#ffd700;">(${playerMultStr}x)</span>` : ''}</div>
            ` : (gpPts > 0 ? `
              <div class="standing-gp-only">+${gpPts} GP pts</div>
              <div class="standing-sub-payout">0 PGT</div>
            ` : `
              <div class="standing-payout-zero">0 PGT</div>
              <div class="standing-sub-payout">0 GP</div>
            `)}
          </div>
        </div>
      `;
    }).join('');

    const summaryCardsHtml = `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 0.5rem; margin-bottom: 0.35rem;">
        <!-- Grand Prix Overall -->
        <div style="background: rgba(0, 240, 255, 0.06); border: 1px solid rgba(0, 240, 255, 0.25); border-radius: 12px; padding: 0.75rem; text-align: center;">
          <div style="font-size: 0.68rem; font-weight: 800; color: var(--color-primary); letter-spacing: 0.5px; text-transform: uppercase;">Grand Prix Rank</div>
          <div style="font-size: 1.35rem; font-weight: 900; color: #fff; margin: 0.2rem 0;">
            ${userGpRank ? (userGpRank === 1 ? '🥇 #1' : (userGpRank === 2 ? '🥈 #2' : (userGpRank === 3 ? '🥉 #3' : `#${userGpRank}`))) : '--'}
          </div>
          <div style="font-size: 0.72rem; color: #ffaa00; font-weight: 700;">
            ${userGpPoints} Total PTS
          </div>
        </div>

        <!-- Multiplier -->
        <div style="background: rgba(255, 234, 0, 0.06); border: 1px solid rgba(255, 234, 0, 0.25); border-radius: 12px; padding: 0.75rem; text-align: center;">
          <div style="font-size: 0.68rem; font-weight: 800; color: #ffea00; letter-spacing: 0.5px; text-transform: uppercase;">Active Multiplier</div>
          <div style="font-size: 1.35rem; font-weight: 900; color: #ffea00; margin: 0.2rem 0;">
            ⚡ ${playerMultStr}x
          </div>
          <div style="font-size: 0.72rem; color: var(--text-dim);">
            ${isVip ? (vipLvl >= 2 ? 'VIP Gold' : 'VIP Silver') : 'Standard Tier'}
          </div>
        </div>

        <!-- Est. Weekly Reward -->
        <div style="background: rgba(0, 255, 135, 0.06); border: 1px solid rgba(0, 255, 135, 0.25); border-radius: 12px; padding: 0.75rem; text-align: center;">
          <div style="font-size: 0.68rem; font-weight: 800; color: #00ff87; letter-spacing: 0.5px; text-transform: uppercase;">Est. Sunday Payout</div>
          <div style="font-size: 1.35rem; font-weight: 900; color: #00ff87; margin: 0.2rem 0; text-shadow: 0 0 10px rgba(0, 255, 135, 0.3);">
            ${totalEstWeeklyPgt.toLocaleString(undefined, { minimumFractionDigits: totalEstWeeklyPgt % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })} <span style="font-size: 0.8rem;">PGT</span>
          </div>
          <div style="font-size: 0.72rem; color: var(--text-dim);">
            ${totalEstWeeklyTotalPgt > 0 ? `🏆 ${totalEstHighScorePgt.toLocaleString()} + 🔥 ${totalEstWeeklyTotalPgt.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : `Across ${gamesRankedInTop100} Ranked ${gamesRankedInTop100 === 1 ? 'Game' : 'Games'}`}
          </div>
        </div>
      </div>
    `;

    bodyEl.innerHTML = `
      ${summaryCardsHtml}

      <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 0.4rem; padding: 0 0.1rem;">
        <span style="font-size: 0.75rem; font-weight: 800; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em;">
          🎮 Game Leaderboards Breakdown
        </span>
        <span style="font-size: 0.68rem; color: var(--text-dim);">
          Resets Sunday 00:00 UTC
        </span>
      </div>

      <div class="standing-rows-container">
        ${gameRowsHtml}
      </div>

      <div style="background: rgba(0, 240, 255, 0.04); border: 1px dashed rgba(0, 240, 255, 0.2); border-radius: 10px; padding: 0.65rem 0.85rem; font-size: 0.72rem; color: var(--text-dim); line-height: 1.4;">
        💡 <strong>Tournament Rules:</strong> Top 100 on every individual game leaderboard receive a direct weekly PGT pool payout. Top 10 also earn Grand Prix championship points toward the showcase podium.
      </div>

      <div style="display: flex; gap: 0.5rem; margin-top: 0.3rem;">
        <button class="btn btn-primary" onclick="closeModal('my-weekly-standing'); if(window.switchTab) window.switchTab('games');" style="flex: 1; background: linear-gradient(135deg, var(--color-primary), var(--color-secondary)); color: #000; font-weight: 800; font-size: 0.85rem; padding: 0.65rem; border-radius: 8px; border: none; cursor: pointer;">
          🚀 Play Games to Boost Rank
        </button>
        <button class="btn btn-secondary" onclick="closeModal('my-weekly-standing');" style="background: rgba(255, 255, 255, 0.08); color: #fff; font-weight: 700; font-size: 0.85rem; padding: 0.65rem 1.25rem; border-radius: 8px; border: 1px solid var(--border-glass); cursor: pointer;">
          Close
        </button>
      </div>
    `;

  } catch (err) {
    console.error("[openMyWeeklyStandingModal] Error computing weekly standings:", err);
    bodyEl.innerHTML = '<div style="text-align: center; color: var(--color-danger); padding: 2rem;">Error calculating weekly standings. Please try again.</div>';
  }
}

if (typeof window !== 'undefined') {
  window.loadTopWeeklyArcadePlayers = loadTopWeeklyArcadePlayers;
  window.openMyWeeklyStandingModal = openMyWeeklyStandingModal;
}

// 🛡️ Anti-Cheat & Fair Play: Auto-pause arcade games when tab is hidden
// Prevents background automated loops (e.g. multi-tab driving or bot scripts) while tab is invisible
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      ARCADE_GAMES_LIST.forEach(g => {
        const inst = window[g.windowInstance];
        if (inst && inst[g.playingProp] && 'isPaused' in inst && !inst.isPaused) {
          inst._wasAutoPausedByTab = true;
          inst.isPaused = true;
        }
      });
    } else {
      ARCADE_GAMES_LIST.forEach(g => {
        const inst = window[g.windowInstance];
        if (inst && inst._wasAutoPausedByTab) {
          inst._wasAutoPausedByTab = false;
          inst.isPaused = false;
        }
      });
    }
  });
}


