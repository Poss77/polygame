// ============================================================
// POLYSPACE: PLANETARY MINING & BASE RAIDS (Modular ES Orchestrator)
// Prototype mixin modules live under src/js/features/polyspace/engine-*.js
// ============================================================
import { engineCoreUIMethods } from './src/js/features/polyspace/engine-core-ui.js?v=1.6.178';
import { engineCanvasRendererMethods } from './src/js/features/polyspace/engine-canvas-renderer.js?v=1.6.178';
import { engineExpeditionsMethods } from './src/js/features/polyspace/engine-expeditions.js?v=1.6.178';
import { engineSocialLeaderboardsMethods } from './src/js/features/polyspace/engine-social-leaderboards.js?v=1.6.178';
import { engineHyperdriveRadarMethods } from './src/js/features/polyspace/engine-hyperdrive-radar.js?v=1.6.178';

class PolySpaceEngine {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.stars = null;

    // Default Player Space State
    this.state = {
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

      expeditions: [], // Array of up to 3 active expeditions: [{ id, type, name, startTime, endTime }]
      missionLogs: [], // Log of completed space missions: [{ id, name, time, timestamp, earnedIron, earnedTit, earnedQuant, earnedPgt, isCritical }]

      pokesToday: 0,
      lastPokeDate: null,
      lastRaidDate: null,
      lastOpDate: null,
      raidsWon: 0,
      mineralsMinedTotal: 0,
      pgtMinedTotal: 0
    };

    this._selectedExpeditionBatch = 1;
    this._isLaunchingExpedition = false;
    this._isCancellingExpeditions = false;

    // Tactical Expedition Map Interactive Zoom & Pan State
    this._mapZoom = 1.0;
    this._mapPanX = 0;
    this._mapPanY = 0;
    this._isTrackingShip = false;
    this._trackingExpIndex = 0;
    this._shipScreenPositions = [];
    this._isDraggingMap = false;
    this._dragStartX = 0;
    this._dragStartY = 0;
    this._dragStartPanX = 0;
    this._dragStartPanY = 0;

    // Responsive Canvas Mode: 'galaxy' (unified Galaxy + Radar) | 'hangar' | 'split'
    let savedMode = null;
    try {
      if (typeof localStorage !== 'undefined') {
        savedMode = localStorage.getItem('polyspace_canvas_mode');
      }
    } catch (e) {}
    this._canvasMode = (savedMode === 'hangar' || savedMode === 'split')
      ? savedMode
      : 'galaxy';

    // Auto-update UI (paused during active arcade gameplay or hidden tab)
    setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (typeof window !== 'undefined' && typeof window.isAnyArcadeGamePlaying === 'function' && window.isAnyArcadeGamePlaying()) return;
      this.updateUI();
    }, 1000);

    // Smooth Canvas rendering loop (strictly active-view gated)
    this._animRunning = false;
    this.animationLoop = () => {
      const spaceView = document.getElementById('view-space');
      if (!spaceView || !spaceView.classList.contains('active')) {
        this._animRunning = false;
        return;
      }
      if (this.ctx && this.canvas) {
        this.renderHangarView();
      }
      requestAnimationFrame(this.animationLoop);
    };

    this.startAnimationLoop = () => {
      if (this._animRunning) return;
      const spaceView = document.getElementById('view-space');
      if (!spaceView || !spaceView.classList.contains('active')) return;
      this._animRunning = true;
      requestAnimationFrame(this.animationLoop);
    };

    // Automatic cloud state synchronization and loop management on tab focus / visibility return
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', () => {
        const spaceView = document.getElementById('view-space');
        if (spaceView && spaceView.classList.contains('active')) {
          this.syncCloudSpaceState(false);
          this.startAnimationLoop();
        }
      });
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          const spaceView = document.getElementById('view-space');
          if (spaceView && spaceView.classList.contains('active')) {
            this.syncCloudSpaceState(false);
            this.startAnimationLoop();
          }
        } else {
          this._animRunning = false;
        }
      });
    }
  }
}

Object.defineProperties(PolySpaceEngine.prototype, engineCoreUIMethods);
Object.defineProperties(PolySpaceEngine.prototype, engineCanvasRendererMethods);
Object.defineProperties(PolySpaceEngine.prototype, engineExpeditionsMethods);
Object.defineProperties(PolySpaceEngine.prototype, engineSocialLeaderboardsMethods);
Object.defineProperties(PolySpaceEngine.prototype, engineHyperdriveRadarMethods);

window.PolySpaceEngine = PolySpaceEngine;

// Global instance initialization


window.polySpace = new PolySpaceEngine();

window.initPolySpace = function() {
  if (window.polySpace) {
    window.polySpace.init();
    window.polySpace.loadFleetPowerLeaderboard();
    window.polySpace.loadWorldBossLeaderboard();
  }
};
window.startOfflineExpedition = function(type, count) {
  if (window.polySpace && typeof window.polySpace.startOfflineExpedition === 'function') {
    window.polySpace.startOfflineExpedition(type, count);
  }
};
window.claimExpeditionLoot = function(id) {
  if (window.polySpace && typeof window.polySpace.claimExpeditionLoot === 'function') {
    window.polySpace.claimExpeditionLoot(id);
  }
};
window.claimAllExpeditions = function() {
  if (window.polySpace && typeof window.polySpace.claimAllExpeditions === 'function') {
    window.polySpace.claimAllExpeditions();
  }
};
window.cancelAllExpeditions = function() {
  if (window.polySpace && typeof window.polySpace.cancelAllExpeditions === 'function') {
    window.polySpace.cancelAllExpeditions();
  }
};
window.cancelExpedition = function(id) {
  if (window.polySpace && typeof window.polySpace.cancelExpedition === 'function') {
    window.polySpace.cancelExpedition(id);
  }
};
window.setExpeditionBatchCount = function(count) {
  if (window.polySpace && typeof window.polySpace.setExpeditionBatchCount === 'function') {
    window.polySpace.setExpeditionBatchCount(count);
  }
};
window.upgradeSpacePart = function(part) {
  if (window.polySpace && typeof window.polySpace.upgrade === 'function') {
    window.polySpace.upgrade(part);
    window.polySpace.loadFleetPowerLeaderboard();
  }
};
window.pokeFriendlyBase = function() {
  if (window.polySpace && typeof window.polySpace.pokeFriendlyBase === 'function') {
    window.polySpace.pokeFriendlyBase();
  } else if (window.triggerToast) {
    window.triggerToast("PolySpace Fleet Command initializing, please wait...", "warning");
  }
};
window.launchSpaceRaid = function() {
  if (window.polySpace && typeof window.polySpace.openSectorTacticalRadar === 'function') {
    window.polySpace.openSectorTacticalRadar();
  } else if (window.polySpace && typeof window.polySpace.launchRaid === 'function') {
    window.polySpace.launchRaid();
  } else if (window.triggerToast) {
    window.triggerToast("PolySpace Fleet Command initializing, please wait...", "warning");
  }
};
window.smeltSpaceOre = function(recipe) {
  if (window.polySpace && typeof window.polySpace.smeltOre === 'function') {
    return window.polySpace.smeltOre(recipe);
  }
};
window.scanSpaceAnomaly = function() {
  if (window.polySpace && typeof window.polySpace.scanAnomaly === 'function') {
    window.polySpace.scanAnomaly();
  } else if (window.triggerToast) {
    window.triggerToast("PolySpace Fleet Command initializing, please wait...", "warning");
  }
};
window.attackWorldBoss = function(count) {
  if (window.polySpace && typeof window.polySpace.attackWorldBoss === 'function') {
    window.polySpace.attackWorldBoss(count);
  }
};
window.loadWorldBossLeaderboard = function() {
  if (window.polySpace && typeof window.polySpace.loadWorldBossLeaderboard === 'function') {
    window.polySpace.loadWorldBossLeaderboard();
  }
};
window.clearMissionLogs = function() {
  if (window.polySpace && typeof window.polySpace.clearMissionLogs === 'function') {
    window.polySpace.clearMissionLogs();
  }
};
window.zoomMapIn = function() { if (window.polySpace) window.polySpace.zoomIn(); };
window.zoomMapOut = function() { if (window.polySpace) window.polySpace.zoomOut(); };
window.resetMapZoom = function() { if (window.polySpace) window.polySpace.resetMapZoom(); };
window.toggleShipTracking = function() { if (window.polySpace) window.polySpace.toggleShipTracking(); };
window.trackSpecificExpedition = function(expId) { if (window.polySpace) window.polySpace.trackSpecificExpedition(expId); };
window.setSpaceCanvasMode = function(mode) { if (window.polySpace) window.polySpace.setCanvasMode(mode); };
window.togglePolySpaceAutoFullscreen = function() { if (window.polySpace) window.polySpace.toggleAutoFullscreen(); };


window.claimRadarPgtHarvest = function() { if (window.polySpace) window.polySpace.claimRadarPgtHarvest(); };
