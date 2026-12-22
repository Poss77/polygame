// ============================================================
// POLYSPACE: PLANETARY MINING & BASE RAIDS SIMULATION ENGINE
// ============================================================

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

  init() {
    this.loadSpaceState();
    this.syncCloudSpaceState(true);
    if (!this._pgtTokenImg) {
      this._pgtTokenImg = new Image();
      this._pgtTokenImg.src = 'src/assets/pgt-token-icon.jpg';
    }
    this.initRadarPgtHarvest();
    this.canvas = document.getElementById('space-canvas');
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');

    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = (rect.width || 640) * dpr;
    this.canvas.height = (rect.height || 400) * dpr;
    this.ctx.scale(dpr, dpr);
    this.width = rect.width || 640;
    this.height = rect.height || 400;

    if (!this._hasHangarCanvasListeners) {
      this._hasHangarCanvasListeners = true;
      this.canvas.addEventListener('click', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const clickY = e.clientY - rect.top;
        const mode = this._canvasMode || 'radar';
        const isRadarOnly = mode === 'radar' || mode === 'galaxy';
        const isHangarOnly = mode === 'hangar';
        const divX = (rect.width || this.width) * 0.43;
        const mapMinX = isRadarOnly ? 0 : divX;

        // 0. Check Click directly on Floating PGT Token on the Tactical Map
        if (this._radarPgtCoinSpawned && this._radarPgtTokenScreenPos) {
          const tp = this._radarPgtTokenScreenPos;
          const dist = Math.hypot(clickX - tp.x, clickY - tp.y);
          if (dist <= Math.max(22, (tp.radius || 15) + 6)) {
            if (window.sfx && window.sfx.playClick) window.sfx.playClick();
            this.handleRadarCoinClick();
            return;
          }
        }

        // 1. Check NFT Dock bounds in Hangar (if not radar-only)
        if (!isRadarOnly && this._nftDockBounds) {
          const b = this._nftDockBounds;
          if (clickX >= b.x && clickX <= b.x + b.w && clickY >= b.y && clickY <= b.y + b.h) {
            if (window.PolyHangar && typeof window.PolyHangar.openHangarModal === 'function') {
              if (window.sfx && window.sfx.playClick) window.sfx.playClick();
              window.PolyHangar.openHangarModal();
              return;
            }
          }
        }

        // 2. Click directly on a cruising ship on tactical map to lock onto it
        if (!isHangarOnly && clickX >= mapMinX && this._shipScreenPositions && this._shipScreenPositions.length > 0) {
          for (let i = 0; i < this._shipScreenPositions.length; i++) {
            const sp = this._shipScreenPositions[i];
            const dist = Math.hypot(clickX - sp.screenX, clickY - sp.screenY);
            if (dist <= 26) {
              if (window.sfx && window.sfx.playClick) window.sfx.playClick();
              this.trackSpecificExpedition(sp.id);
              return;
            }
          }
        }

        // 3. In integrated Galaxy mode, forward non-drag clicks on #space-canvas to Galaxy world coords
        if (mode === 'galaxy' && !this._dragMoved && window.PolySpaceGalaxy && typeof window.PolySpaceGalaxy.handleWorldClick === 'function') {
          const zoom = this._mapZoom || 1.0;
          const panX = this._mapPanX || 0;
          const panY = this._mapPanY || 0;
          const mapCenterX = (rect.width || this.width) * 0.5;
          const mapCenterY = (rect.height || this.height) * 0.5;
          const baseX = this._lastRadarBaseX != null ? this._lastRadarBaseX : mapCenterX;
          const baseY = this._lastRadarBaseY != null ? this._lastRadarBaseY : mapCenterY;
          const canvasX = (clickX - (mapCenterX + panX)) / zoom + mapCenterX;
          const canvasY = (clickY - (mapCenterY + panY)) / zoom + mapCenterY;
          window.PolySpaceGalaxy.handleWorldClick(canvasX - baseX, canvasY - baseY, zoom);
        }
      });

      this.canvas.addEventListener('mousemove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const mode = this._canvasMode || 'radar';
        const isRadarOnly = mode === 'radar' || mode === 'galaxy';
        const isHangarOnly = mode === 'hangar';
        const divX = (rect.width || this.width) * 0.43;
        const mapMinX = isRadarOnly ? 0 : divX;
        const b = this._nftDockBounds;

        if (this._radarPgtCoinSpawned && this._radarPgtTokenScreenPos) {
          const tp = this._radarPgtTokenScreenPos;
          const dist = Math.hypot(mx - tp.x, my - tp.y);
          if (dist <= Math.max(22, (tp.radius || 15) + 6)) {
            this.canvas.style.cursor = 'pointer';
            this.canvas.title = '✨ Click to Harvest PGT Token!';
            return;
          }
        }

        if (!isRadarOnly && b && mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
          this.canvas.style.cursor = 'pointer';
        } else if (!isHangarOnly && mx >= mapMinX && (mode === 'galaxy' || (this._mapZoom || 1.0) > 1.0)) {
          this.canvas.style.cursor = this._isDraggingMap ? 'grabbing' : 'grab';
        } else {
          this.canvas.style.cursor = 'default';
        }

        if (mode === 'galaxy' && window.PolySpaceGalaxy && typeof window.PolySpaceGalaxy.handleWorldHover === 'function') {
          const zoom = this._mapZoom || 1.0;
          const panX = this._mapPanX || 0;
          const panY = this._mapPanY || 0;
          const mapCenterX = (rect.width || this.width) * 0.5;
          const mapCenterY = (rect.height || this.height) * 0.5;
          const baseX = this._lastRadarBaseX != null ? this._lastRadarBaseX : mapCenterX;
          const baseY = this._lastRadarBaseY != null ? this._lastRadarBaseY : mapCenterY;
          const canvasX = (mx - (mapCenterX + panX)) / zoom + mapCenterX;
          const canvasY = (my - (mapCenterY + panY)) / zoom + mapCenterY;
          const isOverBoss = window.PolySpaceGalaxy.handleWorldHover(canvasX - baseX, canvasY - baseY, zoom, e.clientX, e.clientY);
          if (isOverBoss) this.canvas.style.cursor = 'pointer';
        }
      });

      this.canvas.addEventListener('mouseleave', () => {
        this.canvas.style.cursor = 'default';
        if (window.PolySpaceGalaxy && typeof window.PolySpaceGalaxy.hideBossHover === 'function') {
          window.PolySpaceGalaxy.hideBossHover();
        }
      });

      // Tactical Map Zoom & Pan Canvas Interaction Listeners
      this.canvas.addEventListener('wheel', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mode = this._canvasMode || 'radar';
        if (mode === 'hangar') return;
        const mapMinX = (mode === 'radar' || mode === 'galaxy') ? 0 : (rect.width || this.width) * 0.43;
        if (mouseX >= mapMinX) {
          e.preventDefault();
          if (e.deltaY < 0) {
            this.zoomIn();
          } else {
            this.zoomOut();
          }
        }
      }, { passive: false });

      this.canvas.addEventListener('mousedown', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mode = this._canvasMode || 'radar';
        if (mode === 'hangar') return;
        const mapMinX = (mode === 'radar' || mode === 'galaxy') ? 0 : (rect.width || this.width) * 0.43;
        if (mouseX >= mapMinX && (mode === 'galaxy' || (this._mapZoom || 1.0) > 1.0)) {
          this._isDraggingMap = true;
          this._dragMoved = false;
          this._dragStartX = e.clientX;
          this._dragStartY = e.clientY;
          this._dragStartPanX = this._mapPanX || 0;
          this._dragStartPanY = this._mapPanY || 0;
          this._isTrackingShip = false;
          this._updateMapZoomUI();
          this.canvas.style.cursor = 'grabbing';
        }
      });

      window.addEventListener('mousemove', (e) => {
        if (!this._isDraggingMap) return;
        const dx = e.clientX - this._dragStartX;
        const dy = e.clientY - this._dragStartY;
        if (Math.hypot(dx, dy) > 6) {
          this._dragMoved = true;
          if (this._canvasMode === 'galaxy' && window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance) {
            window.PolySpaceGalaxy.instance.followShip2D = false;
          }
        }
        this._mapPanX = this._dragStartPanX + dx;
        this._mapPanY = this._dragStartPanY + dy;
      });

      window.addEventListener('mouseup', () => {
        if (this._isDraggingMap) {
          this._isDraggingMap = false;
          if (this.canvas) {
            this.canvas.style.cursor = (this._mapZoom || 1.0) > 1.0 ? 'grab' : 'default';
          }
        }
      });

      this.canvas.addEventListener('dblclick', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mode = this._canvasMode || 'galaxy';
        if (mode === 'hangar') return;
        const mapMinX = (mode === 'radar' || mode === 'galaxy') ? 0 : (rect.width || this.width) * 0.43;
        if (mouseX >= mapMinX) {
          if ((this._mapZoom || 1.0) > 1.0) {
            this.resetMapZoom();
          } else {
            this.setMapZoom(2.0);
          }
        }
      });

      // Mobile touch pinch-to-zoom & drag-pan
      let initialTouchDist = 0;
      let initialTouchZoom = 1.0;
      this.canvas.addEventListener('touchstart', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const mode = this._canvasMode || 'galaxy';
        if (mode === 'hangar') return;
        const mapMinX = (mode === 'radar' || mode === 'galaxy') ? 0 : (rect.width || this.width) * 0.43;
        if (e.touches.length === 1) {
          const t = e.touches[0];
          const touchX = t.clientX - rect.left;
          if (touchX >= mapMinX && (mode === 'galaxy' || (this._mapZoom || 1.0) > 1.0)) {
            this._isDraggingMap = true;
            this._dragMoved = false;
            this._dragStartX = t.clientX;
            this._dragStartY = t.clientY;
            this._dragStartPanX = this._mapPanX || 0;
            this._dragStartPanY = this._mapPanY || 0;
            this._isTrackingShip = false;
            this._updateMapZoomUI();
          }
        } else if (e.touches.length === 2) {
          const t1 = e.touches[0];
          const t2 = e.touches[1];
          const midX = ((t1.clientX + t2.clientX) / 2) - rect.left;
          if (midX >= mapMinX) {
            initialTouchDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
            initialTouchZoom = this._mapZoom || 1.0;
          }
        }
      }, { passive: true });

      this.canvas.addEventListener('touchmove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const mode = this._canvasMode || 'galaxy';
        if (mode === 'hangar') return;
        const mapMinX = (mode === 'radar' || mode === 'galaxy') ? 0 : (rect.width || this.width) * 0.43;
        if (e.touches.length === 2 && initialTouchDist > 0) {
          const t1 = e.touches[0];
          const t2 = e.touches[1];
          const midX = ((t1.clientX + t2.clientX) / 2) - rect.left;
          if (midX >= mapMinX) {
            const currentDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
            const ratio = currentDist / initialTouchDist;
            this.setMapZoom(initialTouchZoom * ratio);
            if (e.cancelable) e.preventDefault();
          }
        } else if (e.touches.length === 1 && this._isDraggingMap) {
          const t = e.touches[0];
          const dx = t.clientX - this._dragStartX;
          const dy = t.clientY - this._dragStartY;
          if (Math.hypot(dx, dy) > 6) {
            this._dragMoved = true;
            if (this._canvasMode === 'galaxy' && window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance) {
              window.PolySpaceGalaxy.instance.followShip2D = false;
            }
          }
          this._mapPanX = this._dragStartPanX + dx;
          this._mapPanY = this._dragStartPanY + dy;
          if (e.cancelable) e.preventDefault();
        }
      }, { passive: false });

      this.canvas.addEventListener('touchend', () => {
        initialTouchDist = 0;
        this._isDraggingMap = false;
      });
    }

    this._updateCanvasModeUI();
    this._updateAutoFullscreenBtnUI();
    if (this._canvasMode === 'galaxy') {
      const host = document.getElementById('space-galaxy-host');
      if (host) {
        host.style.display = 'block';
        host.style.pointerEvents = 'none';
      }
      this._ensureGalaxyModuleLoaded(() => {
        if (this._canvasMode === 'galaxy' && window.PolySpaceGalaxy) {
          window.PolySpaceGalaxy.mount(document.getElementById('space-galaxy-host'));
          if (window._polySpaceAutoFullPending && this._isAutoFullscreenEnabled() && window.PolySpaceGalaxy.instance && typeof window.PolySpaceGalaxy.instance.setFullscreen === 'function') {
            window._polySpaceAutoFullPending = false;
            window.PolySpaceGalaxy.instance.setFullscreen(true);
          }
        }
      });
    } else if (window._polySpaceAutoFullPending && this._isAutoFullscreenEnabled()) {
      window._polySpaceAutoFullPending = false;
      this.setCanvasMode('galaxy');
      this._ensureGalaxyModuleLoaded(() => {
        if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance && typeof window.PolySpaceGalaxy.instance.setFullscreen === 'function') {
          window.PolySpaceGalaxy.instance.setFullscreen(true);
        }
      });
    }
    this.renderHangarView();
    this.updateUI();
    this.startAnimationLoop();
  }

  _isAutoFullscreenEnabled() {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem('polyspace_auto_fullscreen') === '1';
    } catch (_) {
      return false;
    }
  }

  toggleAutoFullscreen() {
    const next = !this._isAutoFullscreenEnabled();
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('polyspace_auto_fullscreen', next ? '1' : '0');
      }
    } catch (_) {}
    this._updateAutoFullscreenBtnUI();
    if (window.sfx && window.sfx.playClick) window.sfx.playClick();
    if (window.triggerToast) {
      window.triggerToast(
        next
          ? '⛶ Auto-Fullscreen ON — PolySpace will launch directly into Fullscreen Galaxy! (Use Collapse to return)'
          : '⛶ Auto-Fullscreen OFF — PolySpace will open in the standard overview page.',
        'info'
      );
    }
  }

  _updateAutoFullscreenBtnUI() {
    const btn = document.getElementById('btn-polyspace-autofull-toggle');
    const lbl = document.getElementById('polyspace-autofull-label');
    const on = this._isAutoFullscreenEnabled();
    if (lbl) lbl.textContent = on ? 'Auto-Full: ON' : 'Auto-Full: OFF';
    if (btn) {
      btn.style.borderColor = on ? 'rgba(168, 85, 247, 0.7)' : 'rgba(148, 163, 184, 0.35)';
      btn.style.background = on ? 'rgba(168, 85, 247, 0.22)' : 'rgba(5, 12, 28, 0.85)';
      btn.style.color = on ? '#e9d5ff' : '#94a3b8';
      btn.style.boxShadow = on ? '0 0 10px rgba(168, 85, 247, 0.35)' : 'none';
    }
  }

  _isGalaxyBetaTester() {
    // Public Launch: PolySpace 2D/3D Galaxy is open to all players
    return true;
  }

  _ensureGalaxyModuleLoaded(cb) {
    if (window.PolySpaceGalaxy) {
      if (cb) cb();
      return;
    }
    if (this._galaxyLoading) return;
    this._galaxyLoading = true;
    const s = document.createElement('script');
    const ver = (window.APP_VERSION || Date.now());
    s.src = `src/js/features/polyspace-galaxy.js?v=${encodeURIComponent(ver)}`;
    s.onload = () => {
      this._galaxyLoading = false;
      if (cb) cb();
    };
    s.onerror = () => {
      this._galaxyLoading = false;
      console.error('[PolySpace] Failed to load polyspace-galaxy.js');
    };
    document.body.appendChild(s);
  }

  setCanvasMode(mode) {
    // Unified Galaxy + Radar view: route legacy 'radar' calls to 'galaxy'
    if (mode === 'radar') {
      mode = 'galaxy';
    }
    if (mode !== 'hangar' && mode !== 'split' && mode !== 'galaxy') {
      mode = 'galaxy';
    }
    const prevMode = this._canvasMode || 'galaxy';
    if (prevMode === 'galaxy') {
      this._savedGalaxyCam = {
        zoom: this._mapZoom || 1.0,
        panX: this._mapPanX || 0,
        panY: this._mapPanY || 0
      };
    } else if (prevMode === 'split') {
      this._savedRadarCam = {
        zoom: Math.max(1.0, this._mapZoom || 1.0),
        panX: this._mapPanX || 0,
        panY: this._mapPanY || 0
      };
    }

    this._canvasMode = mode;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('polyspace_canvas_mode', mode);
      }
    } catch (e) {}

    this._updateCanvasModeUI();
    if (mode === 'galaxy') {
      const host = document.getElementById('space-galaxy-host');
      if (host) {
        host.style.display = 'block';
        host.style.pointerEvents = 'none';
      }
      const gCam = this._savedGalaxyCam || { zoom: 1.0, panX: 0, panY: 0 };
      this._mapZoom = gCam.zoom;
      this._mapPanX = gCam.panX;
      this._mapPanY = gCam.panY;
      this._updateMapZoomUI();
      this._ensureGalaxyModuleLoaded(() => {
        if (this._canvasMode === 'galaxy' && window.PolySpaceGalaxy) {
          window.PolySpaceGalaxy.mount(document.getElementById('space-galaxy-host'));
        }
      });
    } else {
      const host = document.getElementById('space-galaxy-host');
      if (host) host.style.display = 'none';
      if (window.PolySpaceGalaxy && typeof window.PolySpaceGalaxy.pause === 'function') {
        window.PolySpaceGalaxy.pause();
      }
      if (mode === 'split') {
        const rCam = this._savedRadarCam || { zoom: 1.0, panX: 0, panY: 0 };
        this._mapZoom = Math.max(1.0, rCam.zoom || 1.0);
        this._mapPanX = rCam.panX || 0;
        this._mapPanY = rCam.panY || 0;
      }
      this._updateMapZoomUI();
      if (this.ctx && this.canvas) {
        this.renderHangarView();
      }
    }
    if (window.sfx && window.sfx.playClick) {
      window.sfx.playClick();
    }
  }

  _updateCanvasModeUI() {
    const mode = this._canvasMode || 'galaxy';
    const btnGalaxy = document.getElementById('btn-mode-galaxy');
    const btnHangar = document.getElementById('btn-mode-hangar');
    const btnSplit = document.getElementById('btn-mode-split');
    const zoomHud = document.getElementById('space-map-zoom-hud');
    const titleEl = document.getElementById('space-canvas-title');

    const activeBg = 'rgba(0, 240, 255, 0.28)';
    const activeColor = '#00f0ff';
    const activeShadow = '0 0 10px rgba(0, 240, 255, 0.4)';
    const inactiveBg = 'transparent';
    const inactiveColor = '#94a3b8';

    if (btnGalaxy) {
      btnGalaxy.style.display = 'inline-block';
      btnGalaxy.style.background = mode === 'galaxy' ? 'rgba(168, 85, 247, 0.35)' : inactiveBg;
      btnGalaxy.style.color = mode === 'galaxy' ? '#e9d5ff' : '#c084fc';
      btnGalaxy.style.boxShadow = mode === 'galaxy' ? '0 0 10px rgba(168, 85, 247, 0.45)' : 'none';
    }
    if (btnHangar) {
      btnHangar.style.background = mode === 'hangar' ? activeBg : inactiveBg;
      btnHangar.style.color = mode === 'hangar' ? activeColor : inactiveColor;
      btnHangar.style.boxShadow = mode === 'hangar' ? activeShadow : 'none';
    }
    if (btnSplit) {
      btnSplit.style.background = mode === 'split' ? activeBg : inactiveBg;
      btnSplit.style.color = mode === 'split' ? activeColor : inactiveColor;
      btnSplit.style.boxShadow = mode === 'split' ? activeShadow : 'none';
    }

    if (zoomHud) {
      zoomHud.style.display = (mode === 'hangar' || mode === 'galaxy') ? 'none' : 'flex';
      zoomHud.style.top = '8px';
      zoomHud.style.right = '8px';
      zoomHud.style.zIndex = '45';
    }

    if (titleEl) {
      if (mode === 'galaxy') {
        titleEl.textContent = '🌌 PolySpace Galaxy & Radar';
      } else if (mode === 'hangar') {
        titleEl.textContent = '🚀 PolySpace Starship Hangar';
      } else {
        titleEl.textContent = '🚀 Fleet Hangar & Radar';
      }
    }
  }

  _getStarterDismissKey() {
    const st = (window.appState && window.appState.state) || window.PolyState || {};
    const pid = String(st.player_id || st.playerId || st.wallet || 'guest').toLowerCase();
    return `psg_starter_dismissed_${pid}`;
  }

  dismissStarterChecklist() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(this._getStarterDismissKey(), '1');
      }
    } catch (_) {}
    const el = document.getElementById('space-starter-checklist');
    if (el) el.style.display = 'none';
    this._lastStarterKey = 'dismissed';
  }

  triggerStarterAction(stepNum) {
    if (stepNum === 1) {
      if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance && typeof window.PolySpaceGalaxy.instance.openFleetCommandModal === 'function') {
        window.PolySpaceGalaxy.instance.openFleetCommandModal(null);
      } else {
        const box = document.getElementById('space-expedition-status-box');
        if (box) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } else if (stepNum === 2) {
      if (this._canvasMode !== 'galaxy') this.setCanvasMode('galaxy');
      const runFocus = () => {
        if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance && typeof window.PolySpaceGalaxy.instance.focusStarterSolarSystem === 'function') {
          window.PolySpaceGalaxy.instance.focusStarterSolarSystem();
        }
      };
      if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance) {
        runFocus();
      } else {
        this._ensureGalaxyModuleLoaded(() => setTimeout(runFocus, 250));
      }
    } else if (stepNum === 3) {
      if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance && typeof window.PolySpaceGalaxy.instance.flyToHangarStation === 'function') {
        window.PolySpaceGalaxy.instance.flyToHangarStation();
        if (typeof window.PolySpaceGalaxy.instance.openHangarStationModal === 'function') {
          window.PolySpaceGalaxy.instance.openHangarStationModal();
        }
      } else {
        const lvlEl = document.getElementById('space-lvl-warp');
        if (lvlEl) lvlEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }

  renderStarterChecklist() {
    const el = document.getElementById('space-starter-checklist');
    if (!el) return;
    let dismissed = false;
    try {
      if (typeof localStorage !== 'undefined') {
        dismissed = localStorage.getItem(this._getStarterDismissKey()) === '1';
      }
    } catch (_) {}
    if (dismissed) {
      el.style.display = 'none';
      return;
    }

    const s = this.state || {};
    const step1Done = Boolean(
      (s.expeditions && s.expeditions.length > 0) ||
      (Number(s.pgtMinedTotal || 0) > 0) ||
      (Number(s.iron || 0) > 0) ||
      (Number(s.titanium || 0) > 0) ||
      (Number(s.quantum || 0) > 0)
    );
    const gInst = window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance;
    const clearedCount = (gInst && gInst.clearedSystems && gInst.clearedSystems.size) ? gInst.clearedSystems.size : 0;
    const step2Done = clearedCount > 0;
    const step3Done = Boolean(
      (Number(s.warpLevel || 1) > 1) ||
      (Number(s.laserLevel || 1) > 1) ||
      (Number(s.cargoLevel || 1) > 1) ||
      (Number(s.shieldLevel || 1) > 1) ||
      (Number(s.turretLevel || 1) > 1) ||
      (Number(s.bossDamageWeekly || 0) > 0)
    );

    const doneCount = (step1Done ? 1 : 0) + (step2Done ? 1 : 0) + (step3Done ? 1 : 0);
    const renderKey = `${step1Done ? 1 : 0}-${step2Done ? 1 : 0}-${step3Done ? 1 : 0}`;
    if (this._lastStarterKey === renderKey && el.style.display !== 'none') return;
    this._lastStarterKey = renderKey;

    const pct = Math.round((doneCount / 3) * 100);
    const allDone = doneCount === 3;
    const steps = [
      {
        num: 1,
        done: step1Done,
        icon: '🛰️',
        title: 'Launch a Mining Expedition',
        desc: 'Click a Mining Planet or Fleet Command to mine Iron, Titanium & PGT.',
        cta: '🛰️ Fleet Hub'
      },
      {
        num: 2,
        done: step2Done,
        icon: '⚔️',
        title: 'Clear a 3D Solar System',
        desc: 'Click System #1 on the Galaxy map & win a 3D dogfight for PGT + Ore.',
        cta: '⚔️ Fly to #1'
      },
      {
        num: 3,
        done: step3Done,
        icon: '⚙️',
        title: 'Upgrade Ship or Strike Boss',
        desc: 'Upgrade at Aegis Shipyard (Warp/Laser/Shield/Turrets) or strike Leviathan.',
        cta: '⚙️ Shipyard'
      }
    ];

    el.style.display = 'block';
    el.innerHTML = `
      <div style="background: linear-gradient(135deg, rgba(8, 18, 38, 0.94), rgba(18, 12, 42, 0.92)); border: 1px solid ${allDone ? 'rgba(0, 255, 136, 0.5)' : 'rgba(0, 240, 255, 0.4)'}; border-radius: 10px; padding: 0.8rem 1rem; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.45);">
        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-bottom: 0.6rem;">
          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <span style="font-size: 0.85rem; font-weight: 900; color: ${allDone ? '#00ff88' : '#00f0ff'}; letter-spacing: 0.4px;">
              ${allDone ? '🎉 NEW PILOT TRAINING COMPLETE!' : '🧭 NEW PILOT STARTER CHECKLIST'}
            </span>
            <span style="font-size: 0.7rem; font-weight: 800; padding: 2px 8px; border-radius: 99px; background: ${allDone ? 'rgba(0,255,136,0.18)' : 'rgba(0,240,255,0.15)'}; border: 1px solid ${allDone ? 'rgba(0,255,136,0.45)' : 'rgba(0,240,255,0.4)'}; color: ${allDone ? '#00ff88' : '#67e8f9'};">
              ${doneCount} / 3 Completed
            </span>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <div style="width: 90px; height: 6px; background: rgba(255,255,255,0.1); border-radius: 99px; overflow: hidden;">
              <div style="width: ${pct}%; height: 100%; background: linear-gradient(90deg, #00f0ff, #00ff88); transition: width 0.3s ease;"></div>
            </div>
            <button type="button" onclick="window.polySpace && window.polySpace.dismissStarterChecklist()" style="background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.2); color: #cbd5e1; border-radius: 6px; padding: 2px 8px; font-size: 0.7rem; font-weight: 700; cursor: pointer;">
              ${allDone ? '✓ Dismiss' : '✕ Hide'}
            </button>
          </div>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.6rem;">
          ${steps.map(st => `
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; background: ${st.done ? 'rgba(0, 255, 136, 0.08)' : 'rgba(2, 6, 18, 0.55)'}; border: 1px solid ${st.done ? 'rgba(0, 255, 136, 0.35)' : 'rgba(255, 255, 255, 0.1)'}; border-radius: 8px; padding: 0.55rem 0.7rem;">
              <div style="min-width: 0;">
                <div style="font-size: 0.76rem; font-weight: 800; color: ${st.done ? '#00ff88' : '#f8fafc'}; display: flex; align-items: center; gap: 5px;">
                  <span>${st.done ? '✅' : st.icon}</span>
                  <span style="${st.done ? 'text-decoration: line-through; opacity: 0.85;' : ''}">${st.num}. ${st.title}</span>
                </div>
                <div style="font-size: 0.68rem; color: #94a3b8; margin-top: 2px; line-height: 1.3;">${st.desc}</div>
              </div>
              ${st.done
                ? `<span style="font-size: 0.68rem; font-weight: 900; color: #00ff88; flex-shrink: 0;">DONE</span>`
                : `<button type="button" onclick="window.polySpace && window.polySpace.triggerStarterAction(${st.num})" style="background: rgba(0, 240, 255, 0.16); border: 1px solid rgba(0, 240, 255, 0.5); color: #67e8f9; border-radius: 6px; padding: 4px 8px; font-size: 0.68rem; font-weight: 800; cursor: pointer; white-space: nowrap; flex-shrink: 0;">${st.cta}</button>`
              }
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  setMapZoom(level, centerOnShip = false) {
    const isGalaxy = this._canvasMode === 'galaxy';
    const minZ = isGalaxy ? 0.06 : 1.0;
    const maxZ = isGalaxy ? 3.0 : 5.0;
    const oldZoom = this._mapZoom || 1.0;
    const clamped = isGalaxy
      ? Math.max(minZ, Math.min(maxZ, level))
      : Math.max(minZ, Math.min(maxZ, Math.round(level * 10) / 10));
    this._mapZoom = clamped;
    if (oldZoom > 0 && clamped !== oldZoom) {
      const ratio = clamped / oldZoom;
      this._mapPanX = (this._mapPanX || 0) * ratio;
      this._mapPanY = (this._mapPanY || 0) * ratio;
    }
    if (!isGalaxy && clamped === 1.0) {
      this._mapPanX = 0;
      this._mapPanY = 0;
      this._isTrackingShip = false;
    }
    if (centerOnShip) {
      this._isTrackingShip = true;
    }
    this._updateMapZoomUI();
  }

  zoomIn() {
    if (this._canvasMode === 'galaxy') {
      this.setMapZoom((this._mapZoom || 1.0) * 1.22);
    } else {
      this.setMapZoom((this._mapZoom || 1.0) + 0.3);
    }
  }

  zoomOut() {
    if (this._canvasMode === 'galaxy') {
      this.setMapZoom((this._mapZoom || 1.0) * 0.82);
    } else {
      this.setMapZoom((this._mapZoom || 1.0) - 0.3);
    }
  }

  resetMapZoom() {
    this._isTrackingShip = false;
    this._trackingExpIndex = 0;
    this._mapPanX = 0;
    this._mapPanY = 0;
    this.setMapZoom(1.0);
  }

  toggleShipTracking(targetId = null) {
    const activeList = this.state.expeditions || [];
    if (activeList.length === 0) {
      if (window.triggerToast) {
        window.triggerToast("No active starship expedition to track!", "info");
      } else if (window.showToast) {
        window.showToast("No active starship expedition to track!", "info");
      }
      return;
    }

    if (targetId) {
      const idx = activeList.findIndex(e => e.id === targetId);
      if (idx !== -1) {
        this._trackingExpIndex = idx;
        this._isTrackingShip = true;
        if ((this._mapZoom || 1.0) <= 1.2) {
          this.setMapZoom(2.8);
        }
        const expName = activeList[idx].name || 'Starship';
        if (window.triggerToast) {
          window.triggerToast(`🛸 Radar Camera locked on ${expName} (${idx + 1}/${activeList.length})`, "success");
        }
        this._updateMapZoomUI();
        return;
      }
    }

    if (!this._isTrackingShip) {
      this._isTrackingShip = true;
      this._trackingExpIndex = 0;
      if ((this._mapZoom || 1.0) <= 1.2) {
        this.setMapZoom(2.8);
      }
      const expName = activeList[0]?.name || 'Starship';
      if (window.triggerToast) {
        window.triggerToast(`🛸 Radar Camera locked on ${expName}${activeList.length > 1 ? ` (1/${activeList.length})` : ''}`, "success");
      }
    } else {
      // Already tracking: cycle to next active expedition if multiple exist, or unlock
      if (activeList.length > 1 && (this._trackingExpIndex + 1) < activeList.length) {
        this._trackingExpIndex++;
        const expName = activeList[this._trackingExpIndex]?.name || 'Starship';
        if (window.triggerToast) {
          window.triggerToast(`🛸 Radar Camera switched to ${expName} (${this._trackingExpIndex + 1}/${activeList.length})`, "info");
        }
      } else {
        this._isTrackingShip = false;
        this._trackingExpIndex = 0;
        if (window.triggerToast) {
          window.triggerToast("Radar tracking unlocked", "info");
        }
      }
    }
    this._updateMapZoomUI();
  }

  trackSpecificExpedition(expId) {
    this.toggleShipTracking(expId);
  }

  _updateMapZoomUI() {
    const zoomDisp = document.getElementById('map-zoom-display');
    if (zoomDisp) {
      const z = this._mapZoom || 1.0;
      zoomDisp.innerText = `${z < 1.0 ? z.toFixed(2) : z.toFixed(1)}x`;
    }
    const trackBtn = document.getElementById('btn-map-track-ship');
    if (trackBtn) {
      const activeList = this.state.expeditions || [];
      if (this._isTrackingShip && activeList.length > 0) {
        trackBtn.style.background = 'rgba(0, 240, 255, 0.35)';
        trackBtn.style.border = '1px solid #00f0ff';
        trackBtn.style.color = '#fff';
        trackBtn.style.boxShadow = '0 0 8px rgba(0, 240, 255, 0.6)';
        const currIdx = (this._trackingExpIndex || 0) + 1;
        trackBtn.innerHTML = `<span>🛸 Track ${activeList.length > 1 ? `(${currIdx}/${activeList.length})` : ''}</span>`;
      } else {
        trackBtn.style.background = 'rgba(0, 240, 255, 0.12)';
        trackBtn.style.border = '1px solid rgba(0, 240, 255, 0.3)';
        trackBtn.style.color = '#38bdf8';
        trackBtn.style.boxShadow = 'none';
        trackBtn.innerHTML = `<span>🛸 Track</span>`;
      }
    }
  }

  loadSpaceState() {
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

    if (window.appState && window.appState.state && window.appState.state.spaceState) {
      const loaded = window.appState.state.spaceState;
      this.state = { ...defaultSpace, ...loaded };
      
      // Migration: convert single activeExpedition to expeditions array
      if (loaded.activeExpedition && (!this.state.expeditions || this.state.expeditions.length === 0)) {
        this.state.expeditions = [{ id: 'exp_' + Date.now(), ...loaded.activeExpedition }];
        delete this.state.activeExpedition;
      }
      if (!Array.isArray(this.state.expeditions)) {
        this.state.expeditions = [];
      }
      if (!Array.isArray(this.state.missionLogs)) {
        this.state.missionLogs = [];
      }
    } else {
      this.state = { ...defaultSpace };
    }
    this.calculateFleetPower();
    this.updateUI();
  }

  async syncCloudSpaceState(force = false) {
    if (this._isSyncingCloud) return false;
    const now = Date.now();
    if (!force && this._lastCloudSyncTime && (now - this._lastCloudSyncTime < 4000)) {
      return false;
    }
    const sbClient = this.getSupabaseClient();
    const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;
    if (!sbClient || !isPlayerConnected || !window.appState || !window.appState.state) {
      return false;
    }

    const canonicalId = (window.appState.state.playerId || window.appState.state.walletAddress || '').toLowerCase();
    if (!canonicalId) return false;

    this._isSyncingCloud = true;
    this._lastCloudSyncTime = now;

    try {
      let query = sbClient
        .from('users')
        .select('space_state, updated_at, player_id');
      
      if (canonicalId.startsWith('0x') && canonicalId.length === 42) {
        query = query.or(`linked_wallet_address.ilike.${canonicalId},player_id.ilike.${canonicalId}`);
      } else {
        query = query.or(`player_id.ilike.${canonicalId},linked_wallet_address.ilike.${canonicalId}`);
      }
      
      const { data: userRows, error } = await query
        .order('created_at', { ascending: true })
        .limit(1);
      
      const data = (Array.isArray(userRows) && userRows.length > 0) ? userRows[0] : null;

      if (!error && data && data.space_state && typeof data.space_state === 'object' && Object.keys(data.space_state).length > 0) {
        const cloudState = data.space_state;
        this._lastKnownCloudWarp = parseInt(cloudState.warpLevel, 10) || 1;
        this._lastKnownCloudCargo = parseInt(cloudState.cargoLevel, 10) || 1;
        this._lastKnownCloudLaser = parseInt(cloudState.laserLevel, 10) || 1;
        const localStateStr = JSON.stringify(this.state);
        const cloudStateStr = JSON.stringify(cloudState);
        
        if (localStateStr !== cloudStateStr) {
          // Grace period protection: if we saved locally within the last 4 seconds, verify cloud is actually fresher
          if (this._lastLocalSaveTimestamp && (Date.now() - this._lastLocalSaveTimestamp) < 4000) {
            const cloudUpdatedTime = data.updated_at ? new Date(data.updated_at).getTime() : 0;
            if (cloudUpdatedTime <= this._lastLocalSaveTimestamp) {
              return false;
            }
          }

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
          this.state = { ...defaultSpace, ...cloudState };
          if (!Array.isArray(this.state.expeditions)) this.state.expeditions = [];
          if (!Array.isArray(this.state.missionLogs)) this.state.missionLogs = [];
          
          window.appState.update({ spaceState: { ...this.state } });
          window.appState._spaceStateLoaded = true;
          try {
            localStorage.setItem('polyspace_state', JSON.stringify(this.state));
          } catch (_) {}
          this.calculateFleetPower();
          this.updateUI();
          if (typeof window.updateSpaceNavBadge === 'function') window.updateSpaceNavBadge();
          if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance) {
            if (typeof window.PolySpaceGalaxy.instance.updateUpgrades === 'function') {
              window.PolySpaceGalaxy.instance.updateUpgrades();
            }
            if (typeof window.PolySpaceGalaxy.instance.renderHangarStationModal === 'function') {
              window.PolySpaceGalaxy.instance.renderHangarStationModal();
            }
            const fm = document.getElementById('fleet-command-modal');
            if (fm && fm.style.display === 'flex' && typeof window.PolySpaceGalaxy.instance.renderFleetCommandModal === 'function') {
              window.PolySpaceGalaxy.instance.renderFleetCommandModal();
            }
          }
          return true;
        } else {
          try {
            localStorage.setItem('polyspace_state', JSON.stringify(this.state));
          } catch (_) {}
          if (typeof window.updateSpaceNavBadge === 'function') window.updateSpaceNavBadge();
        }
      }
    } catch (err) {
      console.warn("[PolySpace syncCloudSpaceState Exception]", err);
    } finally {
      this._isSyncingCloud = false;
    }
    return false;
  }

  getSupabaseClient() {
    if (window.supabaseClient) return window.supabaseClient;
    if (window.appState && window.appState.supabase) return window.appState.supabase;
    if (typeof window.supabase !== 'undefined' && typeof window.supabase.createClient === 'function') {
      window.supabaseClient = window.supabase.createClient(
        "https://jgtfnsufemvqkyytscgl.supabase.co",
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpndGZuc3VmZW12cWt5eXRzY2dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQzNjcwODAsImV4cCI6MjA5OTk0MzA4MH0.njyzkMMjsco4ZGrhIqOtPUwqj1_rM-VcLACm5Hdw-gA"
      );
      return window.supabaseClient;
    }
    return null;
  }

  async executeRpc(rpcName, params = {}) {
    if (typeof window !== 'undefined' && typeof window.executeAuthenticatedRpc === 'function') {
      return await window.executeAuthenticatedRpc(rpcName, params);
    }
    const sbClient = this.getSupabaseClient();
    if (sbClient && typeof sbClient.rpc === 'function') {
      return await sbClient.rpc(rpcName, params);
    }
    return { data: null, error: { message: 'Database connection unavailable' } };
  }

  async saveSpaceState(syncLeaderboard = false) {
    this._lastLocalSaveTimestamp = Date.now();
    this.calculateFleetPower();
    const spaceData = JSON.parse(JSON.stringify(this.state));
    try {
      localStorage.setItem('polyspace_state', JSON.stringify(spaceData));
    } catch (e) {
      console.warn("[PolySpace LocalStorage Error]", e);
    }
    if (window.appState) {
      window.appState.state.spaceState = spaceData;
      window.appState._spaceStateDirty = false;
      if (typeof window.appState.save === 'function') {
        window.appState.save();
      }
    }

    // Instant local UI update
    this.updateUI();

    // Direct asynchronous Supabase update
    const sbClient = this.getSupabaseClient();
    if (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress) && sbClient) {
      const canonicalId = (window.appState.state.playerId || window.appState.state.walletAddress || '').toLowerCase();
      
      // Safety guard: If local state is lower than verified cloud state, never overwrite cloud!
      const isDowngrade = (
        (this._lastKnownCloudWarp && this._lastKnownCloudWarp > 1 && (this.state.warpLevel || 1) < this._lastKnownCloudWarp) ||
        (this._lastKnownCloudCargo && this._lastKnownCloudCargo > 1 && (this.state.cargoLevel || 1) < this._lastKnownCloudCargo) ||
        (this._lastKnownCloudLaser && this._lastKnownCloudLaser > 1 && (this.state.laserLevel || 1) < this._lastKnownCloudLaser)
      );
      if (isDowngrade) {
        console.warn("[PolySpace Safety Alert] Local module level lower than cloud! Refusing to overwrite cloud state.");
        return Promise.resolve();
      }

      try {
        let error = null;
        // 1. Try dedicated secure RPC (with automatic JWT refresh & transient retry)
        const rpcRes = await this.executeRpc('save_polyspace_state', {
          p_player_id: canonicalId,
          p_space_state: spaceData
        });
        if (rpcRes.error || (rpcRes.data && !rpcRes.data.success)) {
          error = rpcRes.error || new Error((rpcRes.data && rpcRes.data.error) || 'Failed to save space state');
        } else if (rpcRes.data && rpcRes.data.success && rpcRes.data.space_state) {
          // Sync server-validated state everywhere (prevents stale phantom local expeditions)
          this.state = { ...this.state, ...rpcRes.data.space_state };
          if (!Array.isArray(this.state.expeditions)) this.state.expeditions = [];
          if (!Array.isArray(this.state.missionLogs)) this.state.missionLogs = [];
          if (window.appState && window.appState.state) {
            window.appState.state.spaceState = { ...this.state };
            if (typeof window.appState.save === 'function') {
              window.appState.save();
            }
          }
          try {
            localStorage.setItem('polyspace_state', JSON.stringify(this.state));
          } catch (_) {}
          this.calculateFleetPower();
          this.updateUI();
          if (typeof window.updateSpaceNavBadge === 'function') window.updateSpaceNavBadge();
        }

        if (error) {
          console.warn("[PolySpace DB Sync Warning]", error.message);
        } else if (window.appState) {
          window.appState._spaceStateDirty = false;
        }
        if (syncLeaderboard) {
          this.loadFleetPowerLeaderboard();
        }
      } catch (err) {
        console.warn("[PolySpace DB Sync Exception]", err);
      }
    }
    return Promise.resolve();
  }

  calculateFleetPower() {
    this.state.fleetPower = (this.state.warpLevel * 100) + 
                            (this.state.laserLevel * 80) + 
                            (this.state.cargoLevel * 50) + 
                            (this.state.shieldLevel * 30) + 
                            (this.state.turretLevel * 45);
  }

  getEquippedStarshipMultiplier() {
    const nftBoosts = (window.PolyHangar && typeof window.PolyHangar.getEquippedStarshipBoosts === 'function')
      ? window.PolyHangar.getEquippedStarshipBoosts()
      : { isEquipped: false };

    let ship = (nftBoosts.isEquipped && nftBoosts.ship && !nftBoosts.ship.isDemo && nftBoosts.ship.tokenId && nftBoosts.ship.tokenId > 0)
      ? nftBoosts.ship
      : null;
    let rarity = ship ? nftBoosts.rarity : null;
    const isTier3Plus = (this.state.modules?.combat?.level || 0) >= 3;

    if (!ship) {
      const candidate = (window.appState && window.appState.state && window.appState.state.equippedStarship)
        || (this.state && this.state.equippedStarship);
      if (candidate && !candidate.isDemo && candidate.tokenId && candidate.tokenId > 0 && !String(candidate.name || '').toLowerCase().includes('demo')) {
        ship = candidate;
        if (ship.dna && window.PolyHangar && typeof window.PolyHangar.getStarshipRarity === 'function') {
          rarity = window.PolyHangar.getStarshipRarity(ship.dna);
        }
      }
    }

    if (!ship || !rarity || ship.isDemo || !ship.tokenId || ship.tokenId === 0 || String(ship.name || '').toLowerCase().includes('demo')) {
      return { mult: 1.0, rarity: null, rarityColor: '#00f0ff', ship: null };
    }

    // Base Starship rarity multiplier only in PolySpace (Rare 1.1x, Epic 1.2x, Legendary 1.3x, Mythic 1.5x)
    const tierName = String(rarity.tier || rarity || '').toLowerCase();
    const mult = rarity.baseEarnMultiplier || rarity.earnMultiplier || (
      tierName === 'mythic' ? 1.50 :
      tierName === 'legendary' ? 1.30 :
      tierName === 'epic' ? 1.20 : 1.10
    );

    return {
      mult: parseFloat(Number(mult).toFixed(2)),
      rarity: rarity.tier || (tierName ? tierName.charAt(0).toUpperCase() + tierName.slice(1) : 'Rare'),
      rarityColor: rarity.flame || '#00f0ff',
      ship
    };
  }

  getSeason2RelicBonusInfo() {
    const relics = (window.appState && window.appState.state && window.appState.state.relics) || {};
    if (typeof window.getSeason2Progress === 'function') {
      const p = window.getSeason2Progress(relics);
      return {
        unlocked: Boolean(p.isComplete),
        mult: p.isComplete ? 1.5 : 1.0,
        ownedCount: p.ownedCount || 0,
        totalCount: p.totalCount || 18
      };
    }

    const s2Ids = [
      'relic_skeet_clay', 'relic_skeet_scope', 'relic_skeet_shotgun',
      'relic_bubble_orb', 'relic_bubble_harpoon', 'relic_bubble_pearl',
      'relic_runner_sneakers', 'relic_runner_hoverboard', 'relic_runner_jetpack',
      'relic_tetris_block', 'relic_tetris_beam', 'relic_tetris_crown',
      'relic_2048_tile', 'relic_2048_cube', 'relic_2048_gold',
      'relic_s2_mythic_compass', 'relic_s2_mythic_gem', 'relic_s2_mythic_key'
    ];
    let ownedCount = 0;
    s2Ids.forEach((id) => {
      const val = relics[id];
      if (!val) return;
      if (typeof val === 'number' && val > 0) ownedCount++;
      else if (val === true) ownedCount++;
      else if (
        typeof val === 'object' &&
        ((val.total || 0) > 0 || (val.unminted || 0) > 0 || (val.onchain || 0) > 0 || (Array.isArray(val.token_ids) && val.token_ids.length > 0))
      ) {
        ownedCount++;
      }
    });
    const unlocked = ownedCount >= s2Ids.length;
    return { unlocked, mult: unlocked ? 1.5 : 1.0, ownedCount, totalCount: s2Ids.length };
  }

  getModuleUpgradeCost(lvl, part = '') {
    const currentLvl = Math.max(1, lvl || 1);
    const p = String(part || '').toLowerCase();
    if (p === 'shield' || p === 'turret') {
      return {
        iron: Math.floor(60 * Math.pow(1.14, currentLvl - 1)),
        tit: Math.floor(25 * Math.pow(1.14, currentLvl - 1)),
        pgt: Math.floor(40 * Math.pow(1.14, currentLvl - 1))
      };
    }
    if (currentLvl <= 35) {
      return {
        iron: Math.floor(80 * Math.pow(1.22, currentLvl - 1)),
        tit: Math.floor(30 * Math.pow(1.22, currentLvl - 1)),
        pgt: Math.floor(50 * Math.pow(1.22, currentLvl - 1))
      };
    }
    const mineralTaper = Math.pow(1.18, currentLvl - 35);
    const pgtTaper = Math.pow(1.15, currentLvl - 35);
    return {
      iron: Math.floor((80 * Math.pow(1.22, 34)) * mineralTaper),
      tit: Math.floor((30 * Math.pow(1.22, 34)) * mineralTaper),
      pgt: Math.floor((50 * Math.pow(1.22, 34)) * pgtTaper)
    };
  }

  getLaserMultiplier(lvl) {
    const l = Math.max(1, lvl || 1);
    if (l <= 20) {
      return 1.0 + (l - 1) * 0.18;
    }
    return 4.42 + (l - 20) * 0.25;
  }

  // --- VISUAL ENHANCEMENTS: AAA SCI-FI HANGAR BAY & TACTICAL MAP ---

  drawHangarBulkheadArchitecture(w, h, divX) {
    this.ctx.save();

    // Top-Left Structural Corner Truss
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(0, 36);
    this.ctx.lineTo(36, 0);
    this.ctx.moveTo(0, 22);
    this.ctx.lineTo(22, 0);
    this.ctx.stroke();

    // Corner Rivet Lights
    this.ctx.fillStyle = '#00f0ff';
    this.ctx.beginPath();
    this.ctx.arc(18, 18, 1.5, 0, Math.PI * 2);
    this.ctx.arc(11, 11, 1.5, 0, Math.PI * 2);
    this.ctx.fill();

    // Left Wall Energy Conduit Pipe & Pulsing Plasma Nodes
    const conduitX = 7;
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.12)';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(conduitX, 36);
    this.ctx.lineTo(conduitX, h - 65);
    this.ctx.stroke();

    // Animated Traveling Energy Packet
    this.ctx.save();
    this.ctx.strokeStyle = '#00f0ff';
    this.ctx.lineWidth = 1.5;
    this.ctx.setLineDash([4, 12]);
    this.ctx.lineDashOffset = -Date.now() / 35;
    this.ctx.beginPath();
    this.ctx.moveTo(conduitX, 36);
    this.ctx.lineTo(conduitX, h - 65);
    this.ctx.stroke();
    this.ctx.restore();

    // If Hangar fills full canvas width, draw symmetrical right bulkhead gantry
    if (divX >= w - 10) {
      const rightX = w;
      this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(rightX, 36);
      this.ctx.lineTo(rightX - 36, 0);
      this.ctx.moveTo(rightX, 22);
      this.ctx.lineTo(rightX - 22, 0);
      this.ctx.stroke();

      this.ctx.fillStyle = '#00f0ff';
      this.ctx.beginPath();
      this.ctx.arc(rightX - 18, 18, 1.5, 0, Math.PI * 2);
      this.ctx.arc(rightX - 11, 11, 1.5, 0, Math.PI * 2);
      this.ctx.fill();

      const rightConduitX = rightX - 7;
      this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.12)';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(rightConduitX, 36);
      this.ctx.lineTo(rightConduitX, h - 65);
      this.ctx.stroke();

      this.ctx.save();
      this.ctx.strokeStyle = '#00f0ff';
      this.ctx.lineWidth = 1.5;
      this.ctx.setLineDash([4, 12]);
      this.ctx.lineDashOffset = -Date.now() / 35;
      this.ctx.beginPath();
      this.ctx.moveTo(rightConduitX, 36);
      this.ctx.lineTo(rightConduitX, h - 65);
      this.ctx.stroke();
      this.ctx.restore();

      this.ctx.save();
      this.ctx.translate(rightX - 13, 50);
      this.ctx.rotate(Math.PI / 2);
      this.ctx.font = '7px monospace';
      this.ctx.fillStyle = 'rgba(0, 240, 255, 0.4)';
      this.ctx.fillText('BAY 01 • SHIELD ACTIVE', 0, 0);
      this.ctx.restore();
    }

    this.ctx.restore();
  }

  drawHangarAtmosphericMotes(w, h, divX) {
    if (!this._hangarMotes) {
      this._hangarMotes = [];
      for (let i = 0; i < 18; i++) {
        this._hangarMotes.push({
          x: Math.random() * (divX - 25) + 12,
          y: Math.random() * h,
          r: Math.random() * 1.4 + 0.6,
          vy: -(Math.random() * 0.3 + 0.12),
          vx: (Math.random() - 0.5) * 0.18,
          alpha: Math.random() * 0.5 + 0.2,
          color: Math.random() > 0.4 ? 'rgba(0, 240, 255,' : 'rgba(236, 72, 153,'
        });
      }
    }

    this.ctx.save();
    this._hangarMotes.forEach(m => {
      m.y += m.vy;
      m.x += m.vx;
      if (m.y < 0) {
        m.y = h;
        m.x = Math.random() * (divX - 25) + 12;
      }
      if (m.x < 10) m.x = divX - 15;
      if (m.x > divX - 10) m.x = 15;

      this.ctx.fillStyle = `${m.color} ${m.alpha * (0.6 + Math.sin(Date.now() / 400 + m.x) * 0.4)})`;
      this.ctx.beginPath();
      this.ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      this.ctx.fill();
    });
    this.ctx.restore();
  }

  drawHangarDockingCradle(cx, cy, w, h) {
    this.ctx.save();
    const platY = cy + 28;

    // Upward Holographic Projector Glow Core
    const coreGrad = this.ctx.createRadialGradient(cx, platY, 5, cx, platY, 80);
    coreGrad.addColorStop(0, 'rgba(0, 240, 255, 0.22)');
    coreGrad.addColorStop(0.5, 'rgba(189, 0, 255, 0.08)');
    coreGrad.addColorStop(1, 'rgba(3, 7, 18, 0)');
    this.ctx.fillStyle = coreGrad;
    this.ctx.beginPath();
    this.ctx.ellipse(cx, platY, 85, 26, 0, 0, Math.PI * 2);
    this.ctx.fill();

    // Outer Docking Ring (Isometric Perspective Ellipse)
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
    this.ctx.lineWidth = 1.5;
    this.ctx.setLineDash([6, 5]);
    this.ctx.beginPath();
    this.ctx.ellipse(cx, platY, 82, 24, 0, 0, Math.PI * 2);
    this.ctx.stroke();

    // Inner Magnetic Confinement Ring
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
    this.ctx.lineWidth = 1.2;
    this.ctx.setLineDash([]);
    this.ctx.beginPath();
    this.ctx.ellipse(cx, platY, 56, 16, 0, 0, Math.PI * 2);
    this.ctx.stroke();

    // Center Hex Anchor Core
    this.ctx.strokeStyle = 'rgba(189, 0, 255, 0.45)';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.ellipse(cx, platY, 30, 9, 0, 0, Math.PI * 2);
    this.ctx.stroke();

    // 4 Pulsing Runway Perimeter Beacons
    const strobe = Math.sin(Date.now() / 240);
    const beaconAlpha = 0.5 + strobe * 0.4;
    const beaconPoints = [
      { x: cx - 82, y: platY },
      { x: cx + 82, y: platY },
      { x: cx, y: platY - 24 },
      { x: cx, y: platY + 24 }
    ];

    beaconPoints.forEach(pt => {
      this.ctx.shadowBlur = 10;
      this.ctx.shadowColor = '#00f0ff';
      this.ctx.fillStyle = `rgba(0, 240, 255, ${beaconAlpha})`;
      this.ctx.beginPath();
      this.ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.arc(pt.x, pt.y, 1, 0, Math.PI * 2);
      this.ctx.fill();
    });
    this.ctx.shadowBlur = 0;

    // Lateral Magnetic Dock Clamps (Left & Right Brackets)
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.6)';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(cx - 70, platY - 6);
    this.ctx.lineTo(cx - 56, platY);
    this.ctx.lineTo(cx - 70, platY + 6);
    this.ctx.stroke();

    this.ctx.beginPath();
    this.ctx.moveTo(cx + 70, platY - 6);
    this.ctx.lineTo(cx + 56, platY);
    this.ctx.lineTo(cx + 70, platY + 6);
    this.ctx.stroke();

    this.ctx.restore();
  }

  drawHangarDiagnosticScanner(cx, cy) {
    this.ctx.save();

    // Smooth sweeping motion up and down the flagship hull
    const scanProgress = (Math.sin(Date.now() / 900) + 1) / 2;
    const scanY = (cy - 68) + scanProgress * 115;
    const scanWidth = 62 + Math.sin(scanProgress * Math.PI) * 24;

    // Soft Vertical Scan Fan / Projection
    const fanGrad = this.ctx.createLinearGradient(cx, scanY - 8, cx, scanY + 8);
    fanGrad.addColorStop(0, 'rgba(0, 240, 255, 0)');
    fanGrad.addColorStop(0.5, 'rgba(0, 240, 255, 0.12)');
    fanGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
    this.ctx.fillStyle = fanGrad;
    this.ctx.fillRect(cx - scanWidth, scanY - 8, scanWidth * 2, 16);

    // Sharp Laser Scan Line
    const lineGrad = this.ctx.createLinearGradient(cx - scanWidth, scanY, cx + scanWidth, scanY);
    lineGrad.addColorStop(0, 'rgba(0, 240, 255, 0)');
    lineGrad.addColorStop(0.2, '#00f0ff');
    lineGrad.addColorStop(0.5, '#ffffff');
    lineGrad.addColorStop(0.8, '#00f0ff');
    lineGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');

    this.ctx.strokeStyle = lineGrad;
    this.ctx.lineWidth = 1.5;
    this.ctx.shadowColor = '#00f0ff';
    this.ctx.shadowBlur = 8;
    this.ctx.beginPath();
    this.ctx.moveTo(cx - scanWidth, scanY);
    this.ctx.lineTo(cx + scanWidth, scanY);
    this.ctx.stroke();
    this.ctx.shadowBlur = 0;

    // Telemetry scan readout floating next to the beam
    this.ctx.font = 'bold 7px monospace';
    this.ctx.fillStyle = 'rgba(0, 240, 255, 0.5)';
    this.ctx.textAlign = 'left';
    this.ctx.fillText(`SCAN // ${Math.floor(scanProgress * 100)}%`, cx + scanWidth + 5, scanY + 2);

    this.ctx.restore();
  }

  drawTacticalNebulaClouds(w, h, divX) {
    this.ctx.save();
    const isRadarFull = divX === 0;

    // Cosmic Indigo Gas Cloud 1
    const n1X = isRadarFull ? w * 0.75 : w * 0.76;
    const n1Y = isRadarFull ? h * 0.35 : h * 0.38;
    const n1 = this.ctx.createRadialGradient(n1X, n1Y, 20, n1X, n1Y, 170);
    n1.addColorStop(0, 'rgba(124, 58, 237, 0.12)');
    n1.addColorStop(0.6, 'rgba(79, 70, 229, 0.05)');
    n1.addColorStop(1, 'rgba(3, 7, 18, 0)');
    this.ctx.fillStyle = n1;
    this.ctx.fillRect(divX, 0, w - divX, h);

    // Deep Magenta Stardust Cloud 2
    const n2X = isRadarFull ? w * 0.82 : w * 0.88;
    const n2Y = isRadarFull ? h * 0.72 : h * 0.72;
    const n2 = this.ctx.createRadialGradient(n2X, n2Y, 10, n2X, n2Y, 140);
    n2.addColorStop(0, 'rgba(236, 72, 153, 0.09)');
    n2.addColorStop(0.6, 'rgba(168, 85, 247, 0.04)');
    n2.addColorStop(1, 'rgba(3, 7, 18, 0)');
    this.ctx.fillStyle = n2;
    this.ctx.fillRect(divX, 0, w - divX, h);

    // Radiant Violet Nebula Cloud 3 (Bottom-Left Nebula Sector)
    const n3X = isRadarFull ? w * 0.20 : w * 0.51;
    const n3Y = isRadarFull ? h * 0.78 : h * 0.78;
    const n3 = this.ctx.createRadialGradient(n3X, n3Y, 15, n3X, n3Y, 130);
    n3.addColorStop(0, 'rgba(168, 85, 247, 0.15)');
    n3.addColorStop(0.5, 'rgba(124, 58, 237, 0.06)');
    n3.addColorStop(1, 'rgba(3, 7, 18, 0)');
    this.ctx.fillStyle = n3;
    this.ctx.fillRect(divX, 0, w - divX, h);

    this.ctx.restore();
  }

  drawTacticalRadarSweep(baseX, baseY) {
    this.ctx.save();

    // Faint Range Rings from Outpost Hub
    this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.07)';
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([3, 5]);
    [40, 85, 145].forEach(r => {
      this.ctx.beginPath();
      this.ctx.arc(baseX, baseY, r, 0, Math.PI * 2);
      this.ctx.stroke();
    });

    // 360-Degree Rotating Sonar / Radar Sweep Beam
    const sweepAngle = (Date.now() / 3200) % (Math.PI * 2);
    const sweepRadius = 140;

    const rGrad = this.ctx.createRadialGradient(baseX, baseY, 0, baseX, baseY, sweepRadius);
    rGrad.addColorStop(0, 'rgba(56, 189, 248, 0.20)');
    rGrad.addColorStop(0.7, 'rgba(56, 189, 248, 0.04)');
    rGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');

    this.ctx.fillStyle = rGrad;
    this.ctx.beginPath();
    this.ctx.moveTo(baseX, baseY);
    this.ctx.arc(baseX, baseY, sweepRadius, sweepAngle - 0.35, sweepAngle, false);
    this.ctx.closePath();
    this.ctx.fill();

    // Leading Edge Radar Laser Line
    this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    this.ctx.lineWidth = 1.2;
    this.ctx.setLineDash([]);
    this.ctx.beginPath();
    this.ctx.moveTo(baseX, baseY);
    this.ctx.lineTo(baseX + Math.cos(sweepAngle) * sweepRadius, baseY + Math.sin(sweepAngle) * sweepRadius);
    this.ctx.stroke();

    this.ctx.restore();
  }

  drawEquippedStarshipNFTBadge(w, h, divX, isCentered = false) {
    const dockH = 46;
    const maxW = isCentered ? 260 : 224;
    const dockW = isCentered ? Math.min(maxW, w - 32) : Math.min(224, Math.max(140, divX - 24));
    const dockX = isCentered ? Math.round((w - dockW) / 2) : 12;
    const dockY = h - dockH - 10;

    this._nftDockBounds = { x: dockX, y: dockY, w: dockW, h: dockH };

    const shipInfo = this.getEquippedStarshipMultiplier();
    const hasShip = !!(shipInfo && shipInfo.ship && shipInfo.ship.dna);

    this.ctx.save();

    // Rounded background card
    const r = 8;
    this.ctx.beginPath();
    if (typeof this.ctx.roundRect === 'function') {
      this.ctx.roundRect(dockX, dockY, dockW, dockH, r);
    } else {
      this.ctx.rect(dockX, dockY, dockW, dockH);
    }

    if (hasShip) {
      // Sleek Cyberpunk Glass Container with Rarity Glow
      const bgGrad = this.ctx.createLinearGradient(dockX, dockY, dockX + dockW, dockY + dockH);
      bgGrad.addColorStop(0, 'rgba(10, 18, 38, 0.94)');
      bgGrad.addColorStop(1, 'rgba(3, 7, 18, 0.96)');
      this.ctx.fillStyle = bgGrad;
      this.ctx.fill();

      this.ctx.strokeStyle = shipInfo.rarityColor || '#00f0ff';
      this.ctx.lineWidth = 1.2;
      this.ctx.shadowColor = shipInfo.rarityColor || '#00f0ff';
      this.ctx.shadowBlur = 6;
      this.ctx.stroke();
      this.ctx.shadowBlur = 0;

      // Left Accent Strip
      this.ctx.fillStyle = shipInfo.rarityColor || '#00f0ff';
      this.ctx.fillRect(dockX, dockY + 7, 3, dockH - 14);

      // Render Mini Procedural Ship NFT preview with active rarity thrusters
      const previewX = dockX + 23;
      const previewY = dockY + dockH / 2;

      if (window.PolyHangar && typeof window.PolyHangar.renderProceduralShip === 'function') {
        window.PolyHangar.renderProceduralShip(
          this.ctx,
          previewX,
          previewY,
          shipInfo.ship.dna,
          0.24,
          -Math.PI / 2,
          Date.now() / 300,
          true
        );
      }

      // Starship Labels & Multiplier Indication
      const textX = dockX + 44;
      const rarityLabel = (shipInfo.rarity || 'RARE').toUpperCase();
      const multVal = shipInfo.mult || 1.10;
      const bonusPct = Math.round((multVal - 1) * 100);

      // Row 1: Rarity Badge Pill
      this.ctx.textAlign = 'left';
      this.ctx.textBaseline = 'middle';
      this.ctx.font = 'bold 9.5px sans-serif';
      this.ctx.fillStyle = shipInfo.rarityColor || '#00f0ff';
      const labelText = dockW < 185 ? `🛸 ${rarityLabel}` : `🛸 ${rarityLabel} STARSHIP`;
      this.ctx.fillText(labelText, textX, dockY + 16);

      // Row 2: Multiplier Value in Gold
      this.ctx.font = 'bold 9px monospace';
      this.ctx.fillStyle = '#ffd700';
      const multText = dockW < 185 ? `⚡ ${multVal.toFixed(2)}x (+${bonusPct}%)` : `⚡ ${multVal.toFixed(2)}x Yield (+${bonusPct}%)`;
      this.ctx.fillText(multText, textX, dockY + 31);

      // Interactive CTA Button on Right: [ FLEET ↗ ]
      if (dockW >= 195) {
        const btnW = 44;
        const btnH = 16;
        const btnX = dockX + dockW - btnW - 8;
        const btnY = dockY + (dockH - btnH) / 2;

        this.ctx.beginPath();
        if (typeof this.ctx.roundRect === 'function') {
          this.ctx.roundRect(btnX, btnY, btnW, btnH, 4);
        } else {
          this.ctx.rect(btnX, btnY, btnW, btnH);
        }
        this.ctx.fillStyle = 'rgba(0, 240, 255, 0.12)';
        this.ctx.fill();
        this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
        this.ctx.lineWidth = 1;
        this.ctx.stroke();

        this.ctx.fillStyle = '#00f0ff';
        this.ctx.font = 'bold 7.5px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('FLEET ↗', btnX + btnW / 2, btnY + btnH / 2);
      }

      // Live Active Green Status Pill in top right
      const pulseAlpha = 0.6 + Math.sin(Date.now() / 300) * 0.4;
      this.ctx.fillStyle = `rgba(0, 255, 136, ${pulseAlpha})`;
      this.ctx.beginPath();
      this.ctx.arc(dockX + dockW - 8, dockY + 8, 2.5, 0, Math.PI * 2);
      this.ctx.fill();

    } else {
      // Empty Dock Prompt
      this.ctx.fillStyle = 'rgba(5, 10, 22, 0.85)';
      this.ctx.fill();
      this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
      this.ctx.lineWidth = 1;
      this.ctx.setLineDash([4, 4]);
      this.ctx.stroke();
      this.ctx.setLineDash([]);

      const previewX = dockX + 23;
      const previewY = dockY + dockH / 2;
      this.ctx.font = '16px sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText('🛸', previewX, previewY);

      const textX = dockX + 44;
      this.ctx.textAlign = 'left';
      this.ctx.font = 'bold 9px sans-serif';
      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      this.ctx.fillText(dockW < 185 ? 'NO STARSHIP' : 'NO STARSHIP EQUIPPED', textX, dockY + 16);

      this.ctx.font = 'bold 8.5px sans-serif';
      this.ctx.fillStyle = '#00f0ff';
      this.ctx.fillText(dockW < 185 ? 'Click to Equip' : 'Click to Equip (+10-50%)', textX, dockY + 31);
    }

    this.ctx.restore();
  }

  updateUI() {
    this._updateCanvasModeUI();
    // Notification Badge: Ready/Completed Expeditions for Header & Navigation
    const now = Date.now();
    const readyExpeditions = (this.state.expeditions || []).filter(e => now >= e.endTime);
    const readyCount = readyExpeditions.length;
    const navBadge = document.getElementById('space-nav-badge');
    if (navBadge) {
      if (readyCount > 0) {
        navBadge.innerText = readyCount > 9 ? '9+' : readyCount;
        navBadge.style.display = 'inline-flex';
        navBadge.setAttribute('title', `${readyCount} expedition${readyCount > 1 ? 's' : ''} returned to base!`);
      } else {
        navBadge.style.display = 'none';
      }
    }

    // Fast bailout if space view is not currently open/active
    const spaceView = document.getElementById('view-space');
    if (!spaceView || !spaceView.classList.contains('active')) {
      return;
    }

    const ironEl = document.getElementById('space-val-iron');
    const titEl = document.getElementById('space-val-titanium');
    const quantEl = document.getElementById('space-val-quantum');
    const pgtEl = document.getElementById('space-val-pgtore');
    const pgtMinedEl = document.getElementById('space-val-pgtmined');
    const powerEl = document.getElementById('space-val-power');

    if (ironEl) ironEl.innerText = Math.floor(this.state.iron || 0).toLocaleString();
    if (titEl) titEl.innerText = Math.floor(this.state.titanium || 0).toLocaleString();
    if (quantEl) quantEl.innerText = Math.floor(this.state.quantum || 0).toLocaleString();
    if (pgtEl) pgtEl.innerText = Math.floor(this.state.pgtOre || 0).toLocaleString();
    if (pgtMinedEl) pgtMinedEl.innerText = (this.state.pgtMinedTotal || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (powerEl) powerEl.innerText = (this.state.fleetPower || 100).toLocaleString();
    
    const bossCrystalsEl = document.getElementById('boss-player-crystals');
    if (bossCrystalsEl) bossCrystalsEl.innerText = Math.floor(this.state.quantum || 0).toLocaleString();

    const hangarPowerEl = document.getElementById('space-hangar-power-val');
    if (hangarPowerEl) hangarPowerEl.innerText = this.state.fleetPower.toLocaleString();

    this.renderStarterChecklist();

    const warpLvl = document.getElementById('space-lvl-warp');
    const laserLvl = document.getElementById('space-lvl-laser');
    const cargoLvl = document.getElementById('space-lvl-cargo');
    const shieldLvl = document.getElementById('space-lvl-shield');
    const turretLvl = document.getElementById('space-lvl-turret');

    const curShieldLvl = Math.max(1, parseInt(this.state.shieldLevel, 10) || 1);
    const curTurretLvl = Math.max(1, parseInt(this.state.turretLevel, 10) || 1);

    if (warpLvl) warpLvl.innerText = `Lvl ${this.state.warpLevel}`;
    if (laserLvl) laserLvl.innerText = `Lvl ${this.state.laserLevel}`;
    if (cargoLvl) cargoLvl.innerText = `Lvl ${this.state.cargoLevel}`;
    if (shieldLvl) shieldLvl.innerText = `Lvl ${curShieldLvl}`;
    if (turretLvl) turretLvl.innerText = `Lvl ${curTurretLvl}`;

    const warpBonus = document.getElementById('space-bonus-warp');
    const warpCost = document.getElementById('space-cost-warp');
    const laserBonus = document.getElementById('space-bonus-laser');
    const laserCost = document.getElementById('space-cost-laser');
    const cargoBonus = document.getElementById('space-bonus-cargo');
    const cargoCost = document.getElementById('space-cost-cargo');
    const shieldBonus = document.getElementById('space-bonus-shield');
    const shieldCost = document.getElementById('space-cost-shield');
    const turretBonus = document.getElementById('space-bonus-turret');
    const turretCost = document.getElementById('space-cost-turret');

    if (warpBonus) {
      const curSpeed = Math.round((this.state.warpLevel - 1) * 5);
      const nextSpeed = Math.round(this.state.warpLevel * 5);
      let destStr = "Unlocks Asteroids (15m)";
      let nextDestStr = "";
      if (this.state.warpLevel >= 6) destStr = "All Destinations Unlocked";
      else if (this.state.warpLevel === 5) { destStr = "Unlocks Deep Space (72h)"; nextDestStr = " • Next: Unlocks 7-Day Odyssey (168h)"; }
      else if (this.state.warpLevel === 4) { destStr = "Unlocks Sector 9 (24h)"; nextDestStr = " • Next: Unlocks Deep Space (72h)"; }
      else if (this.state.warpLevel === 3) { destStr = "Unlocks Void (8h)"; nextDestStr = " • Next: Unlocks Sector 9 (24h)"; }
      else if (this.state.warpLevel === 2) { destStr = "Unlocks Nebula (2h)"; nextDestStr = " • Next: Unlocks Void (8h)"; }
      else if (this.state.warpLevel === 1) { destStr = "Unlocks Asteroids (15m)"; nextDestStr = " • Next: Unlocks Nebula (2h)"; }
      
      warpBonus.innerHTML = `Current: <strong>+${curSpeed}% Speed</strong> (${destStr})<br><span style="color:var(--color-accent); font-size:0.7rem;">Next Lvl ${this.state.warpLevel + 1}: +${nextSpeed}% Speed (+100 Power)${nextDestStr}</span>`;
    }
    if (warpCost) {
      if (this.state.warpLevel >= 50) {
        warpCost.innerText = "⭐ MAX LEVEL 50 REACHED";
        warpCost.style.color = "var(--color-success)";
      } else {
        const c = this.getModuleUpgradeCost(this.state.warpLevel);
        warpCost.innerText = `Cost: ${c.iron.toLocaleString()} Iron | ${c.tit.toLocaleString()} Tit | ${c.pgt.toLocaleString()} PGT`;
      }
    }

    if (laserBonus) {
      const curMult = this.getLaserMultiplier(this.state.laserLevel);
      const nextMult = this.getLaserMultiplier(this.state.laserLevel + 1);
      const curLaser = Math.round((curMult - 1) * 100);
      const nextLaser = Math.round((nextMult - 1) * 100);
      const pgtOreStatus = this.state.laserLevel >= 35
        ? `<span style="color:#ffd700; font-size:0.7rem; font-weight:800; display:block; margin-top:2px;">✨ Rare PGT Ore Extraction Active (Lvl 35+)</span>`
        : `<span style="color:var(--text-muted); font-size:0.7rem; display:block; margin-top:2px;">🔒 Unlocks Rare PGT Ore Extraction at Lvl 35 (${this.state.laserLevel}/35)</span>`;
      laserBonus.innerHTML = `Current: <strong>+${curLaser}% PGT Yield</strong><br><span style="color:var(--color-primary); font-size:0.7rem;">Next Lvl ${this.state.laserLevel + 1}: +${nextLaser}% PGT Yield (+80 Power)</span><br>${pgtOreStatus}`;
    }
    if (laserCost) {
      if (this.state.laserLevel >= 50) {
        laserCost.innerText = "⭐ MAX LEVEL 50 REACHED";
        laserCost.style.color = "var(--color-success)";
      } else {
        const c = this.getModuleUpgradeCost(this.state.laserLevel);
        laserCost.innerText = `Cost: ${c.iron.toLocaleString()} Iron | ${c.tit.toLocaleString()} Tit | ${c.pgt.toLocaleString()} PGT`;
      }
    }

    if (cargoBonus) {
      const curCargo = Math.round((this.state.cargoLevel - 1) * 25);
      const nextCargo = Math.round(this.state.cargoLevel * 25);
      cargoBonus.innerHTML = `Current: <strong>+${curCargo}% Ore Boost</strong><br><span style="color:var(--color-warning); font-size:0.7rem;">Next Lvl ${this.state.cargoLevel + 1}: +${nextCargo}% Ore Boost (+50 Power)</span>`;
    }
    if (cargoCost) {
      if (this.state.cargoLevel >= 50) {
        cargoCost.innerText = "⭐ MAX LEVEL 50 REACHED";
        cargoCost.style.color = "var(--color-success)";
      } else {
        const c = this.getModuleUpgradeCost(this.state.cargoLevel);
        cargoCost.innerText = `Cost: ${c.iron.toLocaleString()} Iron | ${c.tit.toLocaleString()} Tit | ${c.pgt.toLocaleString()} PGT`;
      }
    }

    if (shieldBonus) {
      const curShieldHp = 400 + curShieldLvl * 120;
      const curHullHp = 500 + curShieldLvl * 60;
      const nextShieldHp = 400 + (curShieldLvl + 1) * 120;
      const nextHullHp = 500 + (curShieldLvl + 1) * 60;
      shieldBonus.innerHTML = curShieldLvl >= 50
        ? `Current: <strong>${curShieldHp.toLocaleString()} Shield</strong> • ${curHullHp.toLocaleString()} Hull<br><span style="color:var(--color-success); font-size:0.7rem;">✨ Max 3D Combat Defense Active</span>`
        : `Current: <strong>${curShieldHp.toLocaleString()} Shield</strong> • ${curHullHp.toLocaleString()} Hull<br><span style="color:#38bdf8; font-size:0.7rem;">Next Lvl ${curShieldLvl + 1}: ${nextShieldHp.toLocaleString()} Shield • ${nextHullHp.toLocaleString()} Hull (+60 Power)</span>`;
    }
    if (shieldCost) {
      if (curShieldLvl >= 50) {
        shieldCost.innerText = "⭐ MAX LEVEL 50 REACHED";
        shieldCost.style.color = "var(--color-success)";
      } else {
        const c = this.getModuleUpgradeCost(curShieldLvl, 'shield');
        shieldCost.innerText = `Cost: ${c.iron.toLocaleString()} Iron | ${c.tit.toLocaleString()} Tit | ${c.pgt.toLocaleString()} PGT`;
      }
    }

    if (turretBonus) {
      const curDmg = Math.round(18 + Math.pow(curTurretLvl, 1.55) * 1.45);
      const nextDmg = Math.round(18 + Math.pow(curTurretLvl + 1, 1.55) * 1.45);
      const turretPattern = curTurretLvl >= 25 ? 'Quad Singularity' : 'Twin Plasma';
      const quadStatus = curTurretLvl >= 25
        ? `<span style="color:#ffd700; font-size:0.7rem; font-weight:800; display:block; margin-top:2px;">✨ Quad Singularity Turrets Active (Lvl 25+)</span>`
        : `<span style="color:var(--text-muted); font-size:0.7rem; display:block; margin-top:2px;">🔒 Unlocks Quad Turrets at Lvl 25 (${curTurretLvl}/25)</span>`;
      turretBonus.innerHTML = curTurretLvl >= 50
        ? `Current: <strong>${curDmg.toLocaleString()} DMG</strong> (${turretPattern})<br>${quadStatus}`
        : `Current: <strong>${curDmg.toLocaleString()} DMG</strong> (${turretPattern})<br><span style="color:#ff4d79; font-size:0.7rem;">Next Lvl ${curTurretLvl + 1}: ${nextDmg.toLocaleString()} DMG (+90 Power)</span><br>${quadStatus}`;
    }
    if (turretCost) {
      if (curTurretLvl >= 50) {
        turretCost.innerText = "⭐ MAX LEVEL 50 REACHED";
        turretCost.style.color = "var(--color-success)";
      } else {
        const c = this.getModuleUpgradeCost(curTurretLvl, 'turret');
        turretCost.innerText = `Cost: ${c.iron.toLocaleString()} Iron | ${c.tit.toLocaleString()} Tit | ${c.pgt.toLocaleString()} PGT`;
      }
    }

    // Deep-Space Operations & Outpost Hub Buttons
    const todayStr = new Date().toISOString().split('T')[0];
    const btnPoke = document.getElementById('btn-space-poke');
    if (btnPoke) {
      const isPoked = !!(this.state.lastPokeDate && this.state.lastPokeDate >= todayStr);
      btnPoke.innerText = isPoked ? '🤝 Allied Outpost Poked Today (Resets 00:00 UTC)' : '🤝 Poke Allied Outpost (+Shield & Bonus Loot)';
      btnPoke.style.opacity = isPoked ? '0.55' : '1';
      btnPoke.style.cursor = isPoked ? 'not-allowed' : 'pointer';
      btnPoke.disabled = isPoked || !!this._isPokingOutpost;
    }

    const btnRaid = document.getElementById('btn-space-raid');
    if (btnRaid) {
      const isRaided = !!(this.state.lastRaidDate && this.state.lastRaidDate >= todayStr);
      btnRaid.innerText = isRaided ? '🎯 Outpost Raid Completed Today (Resets 00:00 UTC)' : '🎯 Launch Outpost Raid (Steal Minerals)';
      btnRaid.style.opacity = isRaided ? '0.55' : '1';
      btnRaid.style.cursor = isRaided ? 'not-allowed' : 'pointer';
      btnRaid.disabled = isRaided || !!this._isRaidingOutpost;
    }

    const btnAnomaly = document.getElementById('btn-space-anomaly');
    if (btnAnomaly) {
      const now = Date.now();
      const lastScan = this.state.lastAnomalyScanTime || 0;
      const cooldownMs = 6 * 60 * 60 * 1000;
      const elapsed = now - lastScan;
      if (elapsed < cooldownMs) {
        const remSecs = Math.ceil((cooldownMs - elapsed) / 1000);
        const hrs = Math.floor(remSecs / 3600);
        const mins = Math.floor((remSecs % 3600) / 60);
        const secs = remSecs % 60;
        btnAnomaly.innerText = `🌌 Pulse-Scan Recharging (${hrs}h ${mins}m ${secs < 10 ? '0' : ''}${secs}s)`;
        btnAnomaly.style.opacity = '0.65';
        btnAnomaly.style.cursor = 'not-allowed';
        btnAnomaly.disabled = true;
      } else {
        btnAnomaly.innerText = '🌌 Pulse-Scan Deep-Space Anomaly (Ready)';
        btnAnomaly.style.opacity = '1';
        btnAnomaly.style.cursor = 'pointer';
        btnAnomaly.disabled = !!this._isScanningAnomaly;
      }
    }

    // Render Concurrent Expeditions UI (Up to 3 Slots)
    const statusContainer = document.getElementById('space-expedition-status-box');
    if (!statusContainer) return;

    if (!statusContainer.dataset.pointerGuardAttached) {
      statusContainer.dataset.pointerGuardAttached = '1';
      statusContainer.addEventListener('pointerdown', () => {
        this._expeditionPointerDown = true;
        clearTimeout(this._expeditionPointerTimer);
        this._expeditionPointerTimer = setTimeout(() => { this._expeditionPointerDown = false; }, 1500);
      });
      const clearPointer = () => {
        this._expeditionPointerDown = false;
        clearTimeout(this._expeditionPointerTimer);
      };
      statusContainer.addEventListener('pointerup', clearPointer);
      statusContainer.addEventListener('pointercancel', clearPointer);
    }

    // Never replace DOM while user is mid-click inside the Fleet Command Center
    if (this._expeditionPointerDown) return;

    // Capture previous scroll position of Mission Outcome History to prevent auto-scrolling to top on 1s tick
    const existingLogsScroll = document.getElementById('mission-outcome-history-scroll');
    const prevScrollTop = existingLogsScroll ? existingLogsScroll.scrollTop : 0;

    const activeCount = (this.state.expeditions || []).length;
    // Scale max slots from 3 up to 5 based on Warp Level (Level 10 = 4, Level 20 = 5)
    const maxSlots = Math.min(5, 3 + Math.floor((this.state.warpLevel || 1) / 10));
    const shipInfo = this.getEquippedStarshipMultiplier();
    const s2Info = this.getSeason2RelicBonusInfo();
    const nowSig = Date.now();
    const expSig = (this.state.expeditions || []).map(e => `${e.id}:${nowSig >= e.endTime ? 1 : 0}:${e.hasBoosted ? 1 : 0}:${e.boostMissed ? 1 : 0}:${e.endTime}`).join(',');
    const logsArr = this.state.missionLogs || [];
    const structSig = `${activeCount}|${maxSlots}|${readyCount}|${this.selectedBatchCount || 1}|${this.state.cargoLevel}|${this.state.laserLevel}|${this.state.warpLevel}|${shipInfo.mult}|${s2Info.unlocked ? 1 : 0}|${logsArr.length}|${logsArr[0]?.time || logsArr[0]?.timestamp || ''}|${expSig}`;

    if (this._lastExpeditionStructSig === structSig) {
      // Update only countdown timers & progress bars in-place so buttons are never destroyed mid-click
      (this.state.expeditions || []).forEach(exp => {
        if (nowSig >= exp.endTime) return;
        const totalSecs = Math.ceil((exp.endTime - nowSig) / 1000);
        const hrs = Math.floor(totalSecs / 3600);
        const mins = Math.floor((totalSecs % 3600) / 60);
        const secs = totalSecs % 60;
        const timeStr = `${hrs > 0 ? hrs + 'h ' : ''}${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
        const baseDur = exp.type === 'asteroids' ? 15*60*1000 :
                        exp.type === 'nebula' ? 2*60*60*1000 :
                        exp.type === 'void' ? 8*60*60*1000 :
                        exp.type === 'sector9' ? 24*60*60*1000 :
                        exp.type === 'deepspace' ? 72*60*60*1000 :
                        exp.type === 'odyssey' ? 7*24*60*60*1000 : 15*60*1000;
        const startTime = exp.startTime || (exp.endTime - baseDur);
        const totalDuration = Math.max(1, exp.endTime - startTime);
        const elapsed = Math.max(0, nowSig - startTime);
        const progressRatio = Math.min(1.0, Math.max(0.0, elapsed / totalDuration));
        const progressPercent = Math.min(100, Math.max(0, Math.round(progressRatio * 100)));

        const timerEl = statusContainer.querySelector(`[data-exp-timer="${exp.id}"]`);
        if (timerEl) timerEl.textContent = timeStr;
        const pctEl = statusContainer.querySelector(`[data-exp-pct="${exp.id}"]`);
        if (pctEl) pctEl.textContent = `(${progressPercent}%)`;
        const barEl = statusContainer.querySelector(`[data-exp-bar="${exp.id}"]`);
        if (barEl) barEl.style.width = `${progressPercent}%`;
        const shipEl = statusContainer.querySelector(`[data-exp-ship="${exp.id}"]`);
        if (shipEl) {
          shipEl.style.left = `calc(30px + (100% - 64px) * ${progressRatio})`;
          shipEl.title = `${progressPercent}% Traveled`;
        }
      });
      return;
    }
    this._lastExpeditionStructSig = structSig;

    // Anti-clicker layout randomization (stable per ready cycle, never flickers mid-hover)
    if (!this._claimBtnSideMap) this._claimBtnSideMap = {};
    if (readyCount === 0) {
      this._claimBtnSideMap = {};
      this._claimAllOnLeft = null;
    } else if (this._claimAllOnLeft === null || this._claimAllOnLeft === undefined) {
      this._claimAllOnLeft = Math.random() < 0.5;
    }
    const claimAllBtnHtml = readyCount > 0 ? `
      <button class="btn-primary" onclick="claimAllExpeditions()" style="background: linear-gradient(135deg, #00ff66, #00f0ff); color: #000; font-weight: 800; font-size: 0.74rem; padding: 0.25rem 0.65rem; border-radius: 4px; box-shadow: 0 0 10px rgba(0,255,102,0.45); cursor:pointer; border:none; display:inline-flex; align-items:center; gap:0.3rem;" title="Claim all returned starships at once">
        ⚡ CLAIM ALL (${readyCount})
      </button>
    ` : '';

    let html = `
      <div style="display:flex; justify-content:space-between; align-items:center; width:100%; margin-bottom: 0.75rem; flex-wrap: wrap; gap: 0.5rem;">
        <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          ${this._claimAllOnLeft ? claimAllBtnHtml : ''}
          <h4 style="color: #fff; font-size: 1.1rem; margin:0;">🛸 Fleet Command Center</h4>
          ${!this._claimAllOnLeft ? claimAllBtnHtml : ''}
          ${activeCount > 0 ? `
            <button class="btn-secondary" onclick="cancelAllExpeditions()" style="background: rgba(255, 0, 85, 0.15); border: 1px solid rgba(255, 0, 85, 0.5); color: #ff0055; font-weight: 800; font-size: 0.74rem; padding: 0.25rem 0.65rem; border-radius: 4px; cursor:pointer; display:inline-flex; align-items:center; gap:0.3rem; transition: all 0.2s ease;" title="Recall and cancel all active expeditions (with confirmation)">
              🛑 CANCEL ALL (${activeCount})
            </button>
          ` : ''}
        </div>
        <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap; justify-content:flex-end;">
          ${shipInfo.ship && shipInfo.mult > 1.0 ? `
            <span style="background:rgba(56,189,248,0.12); border:1px solid ${shipInfo.rarityColor}; color:${shipInfo.rarityColor}; font-size:0.72rem; font-weight:800; padding:2px 7px; border-radius:4px; display:inline-flex; align-items:center; gap:3px;" title="Equipped ${shipInfo.rarity} Starship NFT Multiplier (${shipInfo.mult}x PGT)">
              🛸 ${shipInfo.rarity} (${shipInfo.mult}x PGT)
            </span>
          ` : ''}
          ${s2Info.unlocked ? `
            <span style="background:rgba(0,255,136,0.14); border:1px solid #00ff88; color:#00ff88; font-size:0.72rem; font-weight:800; padding:2px 7px; border-radius:4px; display:inline-flex; align-items:center; gap:3px;" title="All 18 Serie 2 Quantum Relics Owned — 1.5x Ore &amp; PGT Active">
              🚀 Serie 2 Relics (1.5x Ore &amp; PGT)
            </span>
          ` : ''}
          <span style="font-size:0.85rem; font-weight:700; color:var(--color-accent);">Active Expeditions: ${activeCount}/${maxSlots}</span>
        </div>
      </div>
    `;

    // Render active expedition cards with visual space flight progress bar
    if (activeCount > 0) {
      html += `<div style="display:flex; flex-direction:column; gap:0.65rem; width:100%; margin-bottom: 1rem;">`;
      const destMeta = {
        asteroids: { icon: '🪨', label: 'Asteroid Belt', color: '#94a3b8' },
        nebula: { icon: '🪐', label: 'Neon Nebula', color: '#00f0ff' },
        void: { icon: '🟣', label: 'Void Exoplanet', color: '#a855f7' },
        sector9: { icon: '🌌', label: 'Sector 9', color: '#38bdf8' },
        deepspace: { icon: '🪐', label: 'Deep Space', color: '#f59e0b' },
        odyssey: { icon: '🌠', label: 'Galactic Odyssey', color: '#ec4899' }
      };

      this.state.expeditions.forEach((exp, idx) => {
        const now = Date.now();
        const meta = destMeta[exp.type] || { icon: '🪐', label: exp.name, color: '#00f0ff' };

        if (now >= exp.endTime) {
          if (this._claimBtnSideMap[exp.id] === undefined) {
            this._claimBtnSideMap[exp.id] = Math.random() < 0.5;
          }
          const claimOnLeft = !!this._claimBtnSideMap[exp.id];
          const claimBtnHtml = `<button class="btn-primary" onclick="claimExpeditionLoot('${exp.id}')" style="background: var(--color-success); color: #000; font-weight: 800; font-size: 0.76rem; padding: 0.35rem 0.75rem; border-radius: 4px; box-shadow: 0 0 8px rgba(0,255,102,0.4); cursor:pointer; flex-shrink: 0;">🎁 CLAIM LOOT</button>`;
          html += `
            <div style="background: rgba(0, 255, 102, 0.10); border: 1px solid var(--color-success); border-radius: 8px; padding: 0.55rem 0.85rem; box-shadow: 0 4px 12px rgba(0,255,102,0.15); box-sizing: border-box;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem; flex-wrap: wrap; gap: 0.35rem;">
                ${claimOnLeft ? claimBtnHtml : ''}
                <div style="display:flex; align-items:center; gap:0.45rem; min-width: 0; flex: 1 1 auto; ${claimOnLeft ? 'justify-content:flex-end;' : ''}">
                  <span style="font-size:1.15rem; filter:drop-shadow(0 0 6px var(--color-success)); flex-shrink: 0;">${meta.icon}</span>
                  <strong style="color:var(--color-success); font-size:0.9rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">🎉 ${exp.name} Returned!</strong>
                </div>
                ${!claimOnLeft ? claimBtnHtml : ''}
              </div>

              <!-- Completed Flight Corridor (Arrived at Destination) -->
              <div style="position: relative; width: 100%; height: 26px; background: rgba(0, 30, 15, 0.85); border: 1px solid rgba(0, 255, 102, 0.35); border-radius: 13px; padding: 0 8px; display: flex; align-items: center; box-shadow: inset 0 0 8px rgba(0,0,0,0.6); overflow: visible;">
                <div style="position: absolute; left: 8px; z-index: 2; font-size: 0.85rem;" title="Command Base Station">🛰️</div>
                <div style="position: absolute; left: 30px; right: 34px; height: 5px; background: rgba(0, 255, 102, 0.2); border-radius: 3px; overflow: hidden;">
                  <div style="width: 100%; height: 100%; background: linear-gradient(90deg, #00f0ff, #00ff66); box-shadow: 0 0 8px rgba(0, 255, 102, 0.8); border-radius: 3px;"></div>
                </div>
                <div style="position: absolute; right: 30px; z-index: 3; font-size: 1rem; filter: drop-shadow(0 0 6px #00ff66);" title="Landed at Destination Planet!">
                  🚀
                </div>
                <div style="position: absolute; right: 8px; z-index: 2; font-size: 1.05rem; filter: drop-shadow(0 0 8px #00ff66);" title="Target Planet: ${meta.label}">${meta.icon}</div>
              </div>
            </div>
          `;
        } else {
          const totalSecs = Math.ceil((exp.endTime - now) / 1000);
          const hrs = Math.floor(totalSecs / 3600);
          const mins = Math.floor((totalSecs % 3600) / 60);
          const secs = totalSecs % 60;
          const timeStr = `${hrs > 0 ? hrs + 'h ' : ''}${mins}m ${secs < 10 ? '0' : ''}${secs}s`;

          // Calculate Real-Time Progress Percentage (0% to 100%)
          const baseDur = exp.type === 'asteroids' ? 15*60*1000 :
                          exp.type === 'nebula' ? 2*60*60*1000 :
                          exp.type === 'void' ? 8*60*60*1000 :
                          exp.type === 'sector9' ? 24*60*60*1000 :
                          exp.type === 'deepspace' ? 72*60*60*1000 :
                          exp.type === 'odyssey' ? 7*24*60*60*1000 : 15*60*1000;
          const startTime = exp.startTime || (exp.endTime - baseDur);
          const totalDuration = Math.max(1, exp.endTime - startTime);
          const elapsed = Math.max(0, now - startTime);
          const progressRatio = Math.min(1.0, Math.max(0.0, elapsed / totalDuration));
          const progressPercent = Math.min(100, Math.max(0, Math.round(progressRatio * 100)));

          html += `
            <div style="background: rgba(0, 240, 255, 0.05); border: 1px solid rgba(0, 240, 255, 0.22); border-radius: 8px; padding: 0.55rem 0.85rem; box-shadow: 0 4px 12px rgba(0,0,0,0.3); box-sizing: border-box;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0.4rem; flex-wrap: wrap; gap: 0.35rem;">
                <div style="display:flex; align-items:center; gap:0.45rem; min-width: 0; flex: 1 1 auto;">
                  <span style="font-size:1.15rem; filter:drop-shadow(0 0 5px ${meta.color}); flex-shrink: 0;">${meta.icon}</span>
                  <strong style="color:var(--color-accent); font-size:0.88rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">🚀 ${exp.name}</strong>
                </div>
                <div style="display:flex; align-items:center; gap:0.35rem; flex-shrink: 0;">
                  <span data-exp-timer="${exp.id}" style="font-size: 0.95rem; font-weight: 800; color: var(--color-warning);">${timeStr}</span>
                  <span data-exp-pct="${exp.id}" style="font-size: 0.72rem; color: var(--color-primary); font-weight: 700;">(${progressPercent}%)</span>
                  ${!exp.hasBoosted ? `
                    <button onclick="window.polySpace && window.polySpace.openHyperdriveCalibration('${exp.id}')" style="background: linear-gradient(135deg, #00f0ff, #bd00ff); color: #000; border: none; border-radius: 4px; font-size: 0.68rem; padding: 0.18rem 0.45rem; cursor: pointer; font-weight: 800; box-shadow: 0 0 8px rgba(0,240,255,0.4);" title="Align hyperdrive harmonic rings for instant 10%-35% mission duration boost!">⚡ Boost</button>
                  ` : exp.boostMissed ? `
                    <span style="background: rgba(255, 68, 68, 0.15); color: #ff5555; border: 1px solid rgba(255, 68, 68, 0.35); font-size: 0.65rem; font-weight: 700; padding: 0.12rem 0.38rem; border-radius: 4px;" title="Hyperdrive calibration timed out and was missed">⚡ Missed</span>
                  ` : `
                    <span style="background: rgba(0, 255, 102, 0.15); color: #00ff66; border: 1px solid rgba(0, 255, 102, 0.3); font-size: 0.65rem; font-weight: 700; padding: 0.12rem 0.38rem; border-radius: 4px;" title="Hyperdrive speed calibration active">⚡ ${exp.boostPct ? `-${exp.boostPct}%` : 'Boosted'}</span>
                  `}
                  <button onclick="cancelExpedition('${exp.id}')" style="background: rgba(255, 0, 85, 0.12); border: 1px solid rgba(255, 0, 85, 0.4); color: #ff0055; border-radius: 4px; font-size: 0.68rem; padding: 0.18rem 0.45rem; cursor: pointer; font-weight: 700;" title="Recall this starship (with confirmation)">Abort</button>
                </div>
              </div>

              <!-- Real-Time Visual Flight Corridor (Ship flying to Planet) -->
              <div style="position: relative; width: 100%; height: 26px; background: rgba(5, 12, 28, 0.9); border: 1px solid rgba(0, 240, 255, 0.22); border-radius: 13px; padding: 0 8px; display: flex; align-items: center; box-shadow: inset 0 0 10px rgba(0,0,0,0.7); overflow: visible;">
                <!-- Origin Starbase Hub -->
                <div style="position: absolute; left: 8px; z-index: 2; font-size: 0.85rem; filter: drop-shadow(0 0 4px #00f0ff);" title="Command Base Station">🛰️</div>

                <!-- Flight Track Beam -->
                <div style="position: absolute; left: 30px; right: 34px; height: 5px; background: rgba(255, 255, 255, 0.08); border-radius: 3px; overflow: hidden;">
                  <div data-exp-bar="${exp.id}" style="width: ${progressPercent}%; height: 100%; background: linear-gradient(90deg, #00f0ff, #00ff66, #ffaa00); box-shadow: 0 0 8px rgba(0, 255, 102, 0.6); border-radius: 3px; transition: width 0.5s ease-out;"></div>
                </div>

                <!-- Animated Flying Ship Icon navigating across the corridor -->
                <div data-exp-ship="${exp.id}" style="position: absolute; left: calc(30px + (100% - 64px) * ${progressRatio}); transform: translateX(-50%); z-index: 3; font-size: 1rem; filter: drop-shadow(0 0 6px #00f0ff) drop-shadow(-4px 0 6px #ff00ff); transition: left 0.5s ease-out; user-select:none;" title="${progressPercent}% Traveled">
                  🚀
                </div>

                <!-- Target Mission Planet -->
                <div style="position: absolute; right: 8px; z-index: 2; font-size: 1.05rem; filter: drop-shadow(0 0 6px ${meta.color});" title="Target Planet: ${meta.label}">${meta.icon}</div>
              </div>
            </div>
          `;
        }
      });
      html += `</div>`;
    }

    // If slots available, show destination picker
    if (activeCount < maxSlots) {
      const cargoMult = (1 + (this.state.cargoLevel - 1) * 0.25);
      const laserMult = this.getLaserMultiplier(this.state.laserLevel);
      const starshipMult = shipInfo.mult || 1.0;
      const s2Mult = s2Info.mult || 1.0;

      // Base PGT & Iron yields calculated from ship upgrades (Laser Level & Cargo Level) + Starship Rarity Multiplier + Serie 2 Relics 1.5x Bonus
      const basePgtAst = 0.5 * laserMult * starshipMult * s2Mult;
      const ironAst = Math.floor(Math.floor(40 * cargoMult) * s2Mult);
      const pgtAstStr = `~${(basePgtAst * 0.8).toFixed(2)}-${(basePgtAst * 1.2).toFixed(2)}`;

      const basePgtNeb = 1.7 * laserMult * starshipMult * s2Mult;
      const ironNeb = Math.floor(Math.floor(110 * cargoMult) * s2Mult);
      const pgtNebStr = `~${(basePgtNeb * 0.8).toFixed(2)}-${(basePgtNeb * 1.2).toFixed(2)}`;
      
      const basePgtVoid = 3.8 * laserMult * starshipMult * s2Mult;
      const ironVoid = Math.floor(Math.floor(240 * cargoMult) * s2Mult);
      const pgtVoidStr = `~${(basePgtVoid * 0.8).toFixed(2)}-${(basePgtVoid * 1.2).toFixed(2)}`;

      const basePgtSec = 7.2 * laserMult * starshipMult * s2Mult;
      const ironSec = Math.floor(Math.floor(550 * cargoMult) * s2Mult);
      const pgtSecStr = `~${(basePgtSec * 0.8).toFixed(2)}-${(basePgtSec * 1.2).toFixed(2)}`;

      const basePgtDeep = 17.125 * laserMult * starshipMult * s2Mult;
      const ironDeep = Math.floor(Math.floor(1100 * cargoMult) * s2Mult);
      const pgtDeepStr = `~${(basePgtDeep * 0.8).toFixed(2)}-${(basePgtDeep * 1.2).toFixed(2)}`;

      const basePgtOdyssey = 30.625 * laserMult * starshipMult * s2Mult;
      const ironOdyssey = Math.floor(Math.floor(2200 * cargoMult) * s2Mult);
      const pgtOdysseyStr = `~${(basePgtOdyssey * 0.8).toFixed(2)}-${(basePgtOdyssey * 1.2).toFixed(2)}`;

      // Duration strings reflecting Warp Speed Boost
      const tAst = this.formatExpeditionDuration(15 * 60 * 1000);
      const tNeb = this.formatExpeditionDuration(2 * 60 * 60 * 1000);
      const tVoid = this.formatExpeditionDuration(8 * 60 * 60 * 1000);
      const tSec = this.formatExpeditionDuration(24 * 60 * 60 * 1000);
      const tDeep = this.formatExpeditionDuration(72 * 60 * 60 * 1000);
      const tOdyssey = this.formatExpeditionDuration(7 * 24 * 60 * 60 * 1000);

      const availableSlots = maxSlots - activeCount;
      const selectedBatch = Math.min(this._selectedExpeditionBatch || 1, availableSlots);

      html += `
        <div style="width:100%; border-top:1px solid var(--border-glass); padding-top:0.75rem; margin-top:0.25rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0.75rem; flex-wrap: wrap; gap: 0.4rem;">
            <div style="display:flex; align-items:center; gap:0.4rem; flex-wrap:wrap;">
              <span style="color: var(--text-muted); font-size: 0.8rem;">
                Deploy Starships (<strong style="color:var(--color-accent);">${availableSlots}</strong> slot${availableSlots > 1 ? 's' : ''} available):
              </span>
              ${shipInfo.ship && starshipMult > 1.0 ? `
                <span style="background:rgba(0,0,0,0.45); border:1px solid ${shipInfo.rarityColor}; color:${shipInfo.rarityColor}; font-size:0.72rem; font-weight:800; padding:1px 6px; border-radius:4px; display:inline-flex; align-items:center; gap:3px;" title="Equipped Starship Yield Bonus (${shipInfo.rarity} ${starshipMult}x)">
                  🛸 ${shipInfo.rarity} Flagship (${starshipMult}x PGT)
                </span>
              ` : ''}
              ${s2Info.unlocked ? `
                <span style="background:rgba(0,255,136,0.14); border:1px solid #00ff88; color:#00ff88; font-size:0.72rem; font-weight:800; padding:1px 6px; border-radius:4px; display:inline-flex; align-items:center; gap:3px;" title="All 18 Serie 2 Relics Owned — 1.5x Ore &amp; PGT Applied">
                  🚀 Serie 2 Relics (1.5x Ore &amp; PGT)
                </span>
              ` : ''}
            </div>
            ${availableSlots > 1 ? `
              <div style="display:flex; align-items:center; gap:0.3rem; background: rgba(0,0,0,0.35); padding: 0.2rem 0.45rem; border-radius: 6px; border: 1px solid var(--border-glass);">
                <span style="font-size:0.72rem; color:var(--text-dim); font-weight: 600;">Squadron:</span>
                ${Array.from({ length: availableSlots }, (_, i) => i + 1).map(n => `
                  <button type="button" onclick="setExpeditionBatchCount(${n})" style="
                    background: ${selectedBatch === n ? 'var(--color-primary)' : 'rgba(255,255,255,0.06)'};
                    color: ${selectedBatch === n ? '#000' : '#fff'};
                    font-weight: ${selectedBatch === n ? '800' : '600'};
                    border: 1px solid ${selectedBatch === n ? 'var(--color-primary)' : 'rgba(255,255,255,0.15)'};
                    border-radius: 3px;
                    padding: 0.15rem 0.4rem;
                    font-size: 0.72rem;
                    cursor: pointer;
                    min-width: 22px;
                  ">${n === availableSlots ? `ALL (${n})` : n}</button>
                `).join('')}
              </div>
            ` : ''}
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <!-- Asteroids -->
            <div style="display:flex; flex-direction:column; gap:0.25rem;">
              <div style="display:flex; gap:0.3rem; width:100%;">
                <button class="btn-primary" onclick="startOfflineExpedition('asteroids', ${selectedBatch})" style="background: var(--color-primary); color: #000; font-weight: 700; padding: 0.5rem 0.65rem; font-size:0.75rem; flex: 1;">
                  🪨 Asteroids (${tAst})${selectedBatch > 1 ? ` x${selectedBatch}` : ''}
                </button>
                ${availableSlots > 1 ? `
                  <button class="btn-secondary" onclick="startOfflineExpedition('asteroids', ${availableSlots})" style="background: rgba(0, 240, 255, 0.15); border: 1px solid var(--color-accent); color: var(--color-accent); font-weight: 800; padding: 0.5rem 0.55rem; font-size:0.72rem; white-space:nowrap; border-radius:4px; cursor:pointer;" title="Launch all ${availableSlots} slots to Asteroids at once">
                    🚀 ALL (${availableSlots})
                  </button>
                ` : ''}
              </div>
              <div style="font-size:0.7rem; color:var(--text-dim); text-align:center;">${pgtAstStr} PGT (±20%) | ${ironAst} Iron</div>
            </div>

            <!-- Nebula -->
            <div style="display:flex; flex-direction:column; gap:0.25rem;">
              <div style="display:flex; gap:0.3rem; width:100%;">
                <button class="btn-primary" onclick="startOfflineExpedition('nebula', ${selectedBatch})" style="background: var(--color-accent); color: #000; font-weight: 700; padding: 0.5rem 0.65rem; font-size:0.75rem; flex: 1;">
                  🪐 Nebula (${tNeb})${selectedBatch > 1 ? ` x${selectedBatch}` : ''}
                </button>
                ${availableSlots > 1 ? `
                  <button class="btn-secondary" onclick="startOfflineExpedition('nebula', ${availableSlots})" style="background: rgba(0, 240, 255, 0.15); border: 1px solid var(--color-accent); color: var(--color-accent); font-weight: 800; padding: 0.5rem 0.55rem; font-size:0.72rem; white-space:nowrap; border-radius:4px; cursor:pointer;" title="Launch all ${availableSlots} slots to Nebula at once">
                    🚀 ALL (${availableSlots})
                  </button>
                ` : ''}
              </div>
              <div style="font-size:0.7rem; color:var(--text-dim); text-align:center;">${pgtNebStr} PGT (±20%) | ${ironNeb} Iron</div>
            </div>

            <!-- Void -->
            <div style="display:flex; flex-direction:column; gap:0.25rem;">
              <div style="display:flex; gap:0.3rem; width:100%;">
                <button class="btn-primary" onclick="startOfflineExpedition('void', ${selectedBatch})" style="background: #ff00ff; color: #fff; font-weight: 700; padding: 0.5rem 0.65rem; font-size:0.75rem; flex: 1;">
                  🌌 Void (${tVoid})${selectedBatch > 1 ? ` x${selectedBatch}` : ''}
                </button>
                ${availableSlots > 1 ? `
                  <button class="btn-secondary" onclick="startOfflineExpedition('void', ${availableSlots})" style="background: rgba(255, 0, 255, 0.18); border: 1px solid #ff00ff; color: #ff00ff; font-weight: 800; padding: 0.5rem 0.55rem; font-size:0.72rem; white-space:nowrap; border-radius:4px; cursor:pointer;" title="Launch all ${availableSlots} slots to Deep Void at once">
                    🚀 ALL (${availableSlots})
                  </button>
                ` : ''}
              </div>
              <div style="font-size:0.7rem; color:var(--text-dim); text-align:center;">${pgtVoidStr} PGT (±20%) | ${ironVoid} Iron</div>
            </div>

            <!-- Sector 9 -->
            <div style="display:flex; flex-direction:column; gap:0.25rem;">
              <div style="display:flex; gap:0.3rem; width:100%;">
                <button class="btn-primary" onclick="startOfflineExpedition('sector9', ${selectedBatch})" style="background: #ffaa00; color: #000; font-weight: 700; padding: 0.5rem 0.65rem; font-size:0.75rem; flex: 1;">
                  🛸 Sector 9 (${tSec})${selectedBatch > 1 ? ` x${selectedBatch}` : ''}
                </button>
                ${availableSlots > 1 ? `
                  <button class="btn-secondary" onclick="startOfflineExpedition('sector9', ${availableSlots})" style="background: rgba(255, 170, 0, 0.18); border: 1px solid #ffaa00; color: #ffaa00; font-weight: 800; padding: 0.5rem 0.55rem; font-size:0.72rem; white-space:nowrap; border-radius:4px; cursor:pointer;" title="Launch all ${availableSlots} slots to Sector 9 at once">
                    🚀 ALL (${availableSlots})
                  </button>
                ` : ''}
              </div>
              <div style="font-size:0.7rem; color:var(--text-dim); text-align:center;">${pgtSecStr} PGT (±20%) | ${ironSec} Iron</div>
            </div>

            <!-- Deep Space -->
            <div style="display:flex; flex-direction:column; gap:0.25rem; grid-column: span 2;">
              <div style="display:flex; gap:0.35rem; width:100%;">
                <button class="btn-primary" onclick="startOfflineExpedition('deepspace', ${selectedBatch})" style="background: linear-gradient(135deg, #00f0ff, #ff00ff); color: #fff; font-weight: 800; padding: 0.55rem 0.75rem; font-size:0.8rem; flex: 1; border: 1px solid #ffffff;">
                  🚀 3-Day Deep-Space Expedition (${tDeep})${selectedBatch > 1 ? ` x${selectedBatch}` : ''}
                </button>
                ${availableSlots > 1 ? `
                  <button class="btn-secondary" onclick="startOfflineExpedition('deepspace', ${availableSlots})" style="background: rgba(0, 240, 255, 0.2); border: 1px solid #00f0ff; color: #00f0ff; font-weight: 800; padding: 0.55rem 0.75rem; font-size:0.78rem; white-space:nowrap; border-radius:4px; cursor:pointer;" title="Launch all ${availableSlots} slots to Deep Space at once">
                    🚀 ALL (${availableSlots})
                  </button>
                ` : ''}
              </div>
              <div style="font-size:0.7rem; color:var(--color-success); text-align:center; font-weight:700;">${pgtDeepStr} PGT (±20%) | ${ironDeep} Iron | High Titanium & Quantum Ore</div>
            </div>

            <!-- Odyssey -->
            <div style="display:flex; flex-direction:column; gap:0.25rem; grid-column: span 2;">
              <div style="display:flex; gap:0.35rem; width:100%;">
                <button class="btn-primary" onclick="startOfflineExpedition('odyssey', ${selectedBatch})" style="background: linear-gradient(135deg, #ffaa00, #00f0ff, #ff00ff); color: #fff; font-weight: 800; padding: 0.6rem 0.75rem; font-size:0.85rem; flex: 1; border: 1px solid #ffea00; box-shadow: 0 0 10px rgba(255,170,0,0.3);">
                  🌌 7-Day Deep-Space Odyssey (${tOdyssey})${selectedBatch > 1 ? ` x${selectedBatch}` : ''}
                </button>
                ${availableSlots > 1 ? `
                  <button class="btn-secondary" onclick="startOfflineExpedition('odyssey', ${availableSlots})" style="background: rgba(255, 234, 0, 0.2); border: 1px solid #ffea00; color: #ffea00; font-weight: 800; padding: 0.6rem 0.75rem; font-size:0.78rem; white-space:nowrap; border-radius:4px; cursor:pointer;" title="Launch all ${availableSlots} slots to Galactic Odyssey at once">
                    🚀 ALL (${availableSlots})
                  </button>
                ` : ''}
              </div>
              <div style="font-size:0.7rem; color:#ffea00; text-align:center; font-weight:700;">${pgtOdysseyStr} PGT (±20%) | ${ironOdyssey} Iron | Massive Titanium & Quantum Ore</div>
            </div>
          </div>
        </div>
      `;
    }

    // Render Mission Outcome History Feed
    const logs = this.state.missionLogs || [];
    let logsHtml = '';
    if (logs.length === 0) {
      logsHtml = `<div style="font-size:0.75rem; color:var(--text-dim); text-align:center; padding:0.6rem 0;">No completed space missions logged yet. Launch an expedition above!</div>`;
    } else {
      logs.forEach(log => {
        const critBadge = log.isCritical ? `<span style="background: rgba(255, 0, 85, 0.2); color: #ff0055; border: 1px solid #ff0055; padding: 0.1rem 0.4rem; border-radius: 4px; font-size: 0.65rem; font-weight: 800; margin-left: 0.3rem;">💥 3x CRITICAL</span>` : '';

        const logShipMult = log.starshipMult !== undefined ? Number(log.starshipMult) : (shipInfo.mult || 1.0);
        const rawRarity = log.starshipRarity ? String(log.starshipRarity).trim() : (shipInfo.rarity || 'Ship');
        const logShipRarity = rawRarity ? (rawRarity.charAt(0).toUpperCase() + rawRarity.slice(1).toLowerCase()) : 'Ship';
        const logS2Mult = log.s2RelicMult !== undefined ? Number(log.s2RelicMult) : (s2Info.unlocked ? 1.5 : 1.0);

        const shipBadge = logShipMult > 1.0
          ? `<span style="background: rgba(0, 240, 255, 0.12); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.5); padding: 0.1rem 0.4rem; border-radius: 4px; font-size: 0.65rem; font-weight: 800; margin-left: 0.3rem;" title="${logShipRarity} Starship NFT Multiplier (${logShipMult}x PGT)">🛸 ${logShipMult}x ${logShipRarity}</span>`
          : '';
        const s2Badge = logS2Mult > 1.0
          ? `<span style="background: rgba(0, 255, 136, 0.14); color: #00ff88; border: 1px solid rgba(0, 255, 136, 0.5); padding: 0.1rem 0.4rem; border-radius: 4px; font-size: 0.65rem; font-weight: 800; margin-left: 0.3rem;" title="Serie 2 Relics Complete — ${logS2Mult}x Ore &amp; PGT Multiplier">🚀 ${logS2Mult}x S2 Relics</span>`
          : '';

        const pgtNum = Number(log.earnedPgt || 0);
        const pgtStr = pgtNum > 0 ? `<span style="color: var(--color-warning); font-weight: 700;">+${pgtNum.toFixed(2)} PGT</span>` : '';
        const ironStr = log.earnedIron > 0 ? `<span style="color: #cbd5e1;">+${log.earnedIron} Iron</span>` : '';
        const titStr = log.earnedTit > 0 ? `<span style="color: #38bdf8;">+${log.earnedTit} Tit</span>` : '';
        const quantStr = log.earnedQuant > 0 ? `<span style="color: #ff00ff;">+${log.earnedQuant} Quant</span>` : '';
        const pgtOreStr = log.earnedPgtOre > 0 ? `<span style="color: #ffd700; font-weight: 700;">+${log.earnedPgtOre} PGT Ore</span>` : '';

        logsHtml += `
          <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-glass); border-radius: 6px; padding: 0.5rem 0.75rem; font-size: 0.75rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.4rem;">
            <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 0.25rem;">
              <span style="color: #fff; font-weight: 700;">🛸 ${log.name}</span>
              <span style="color: var(--text-dim); margin-left: 0.2rem; font-size: 0.7rem;">${log.time}</span>
              ${critBadge}${shipBadge}${s2Badge}
            </div>
            <div style="display: flex; gap: 0.5rem; align-items: center; font-size: 0.72rem; flex-wrap: wrap;">
              ${pgtStr} ${ironStr} ${titStr} ${quantStr} ${pgtOreStr}
            </div>
          </div>
        `;
      });
    }

    html += `
      <div style="width:100%; border-top: 1px solid var(--border-glass); padding-top: 0.75rem; margin-top: 0.75rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
          <h5 style="color: var(--color-accent); margin: 0; font-size: 0.85rem; font-weight: 800; display: flex; align-items: center; gap: 0.4rem;">
            📜 Mission Outcome History <span style="font-size: 0.7rem; color: var(--text-dim); font-weight: normal;">(Last 20 Missions)</span>
          </h5>
          ${logs.length > 0 ? `<button onclick="window.clearMissionLogs()" style="background: transparent; border: none; color: var(--text-dim); font-size: 0.7rem; cursor: pointer; text-decoration: underline;">Clear History</button>` : ''}
        </div>
        <div id="mission-outcome-history-scroll" style="max-height: 180px; overflow-y: auto; display: flex; flex-direction: column; gap: 0.4rem; padding-right: 0.25rem;">
          ${logsHtml}
        </div>
      </div>
    `;

    statusContainer.innerHTML = html;

    // Restore scroll position after DOM re-render
    if (prevScrollTop > 0) {
      const newLogsScroll = document.getElementById('mission-outcome-history-scroll');
      if (newLogsScroll) newLogsScroll.scrollTop = prevScrollTop;
    }
  }

  formatExpeditionDuration(baseMs) {
    const speedMult = 1 + ((this.state.warpLevel - 1) * 0.05);
    const ms = Math.round(baseMs / speedMult);
    const totalSecs = Math.ceil(ms / 1000);
    const days = Math.floor(totalSecs / 86400);
    const hrs = Math.floor((totalSecs % 86400) / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);

    if (days >= 1) {
      return `${days}d ${hrs}h`;
    } else if (hrs >= 1) {
      return `${hrs}h ${mins}m`;
    } else {
      return `${mins}m`;
    }
  }

  setExpeditionBatchCount(count) {
    this._selectedExpeditionBatch = Math.max(1, parseInt(count, 10) || 1);
    this.updateUI();
  }

  // --- PASSIVE OFFLINE EXPEDITIONS ---

  async startOfflineExpedition(destinationType, count = 1) {
    if (this._isLaunchingExpedition) return;
    this._isLaunchingExpedition = true;

    try {
      await this.syncCloudSpaceState(false);
      if (!this.state.expeditions) this.state.expeditions = [];
      
      const maxSlots = Math.min(5, 3 + Math.floor((this.state.warpLevel || 1) / 10));
      const availableSlots = Math.max(0, maxSlots - this.state.expeditions.length);

      if (availableSlots <= 0) {
        if (window.triggerToast) window.triggerToast(`All ${maxSlots} Fleet Slots are active! Wait for an expedition to finish.`, "error");
        return;
      }

      // Anti-Cheat: Clamp requested launch count strictly between 1 and availableSlots
      const reqCount = parseInt(count, 10) || (this._selectedExpeditionBatch || 1);
      const launchCount = Math.min(Math.max(1, reqCount), availableSlots);

      const sbClient = this.getSupabaseClient();
      const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;
      const canonicalId = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();

      // 1. ATOMIC SERVER-SIDE EXPEDITION LAUNCH (RPC)
      if (sbClient && isPlayerConnected && canonicalId) {
        try {
          const { data, error } = await this.executeRpc('start_polyspace_expedition', {
            p_player_id: canonicalId,
            p_destination: destinationType,
            p_count: launchCount
          });

          if (!error && data && data.success) {
            this.state = data.space_state;
            this._lastLocalSaveTimestamp = Date.now();
            if (window.appState) {
              window.appState.state.spaceState = { ...this.state };
              window.appState._spaceStateDirty = false;
              if (typeof window.appState.save === 'function') {
                window.appState.save();
              }
            }
            try {
              localStorage.setItem('polyspace_state', JSON.stringify(this.state));
            } catch (e) {}

            this._selectedExpeditionBatch = 1;
            this.updateUI();
            if (typeof window.updateSpaceNavBadge === 'function') window.updateSpaceNavBadge();

            const actualCount = data.launched_count || launchCount;
            const destName = data.destination || destinationType;
            if (window.triggerToast) {
              if (actualCount > 1) {
                window.triggerToast(`🚀 Launched ${actualCount} Starships to ${destName}! You can close the tab!`, "success");
              } else {
                window.triggerToast(`Launched Starship to ${destName}! You can close the tab!`, "success");
              }
            }
            return;
          } else if (error || (data && !data.success)) {
            const errMsg = (data && data.error) || (error && error.message) || "Failed to launch expedition";
            console.warn("[PolySpace start_polyspace_expedition error]", errMsg);
            const lowerErr = String(errMsg).toLowerCase();
            const isAuthErr = lowerErr.includes('authentication_required') || lowerErr.includes('jwt') || lowerErr.includes('token') || lowerErr.includes('401') || lowerErr.includes('permission denied');
            if (window.triggerToast) {
              if (errMsg.includes("requires Warp") || errMsg.includes("Fleet Slots are currently in use")) {
                window.triggerToast(errMsg, "error");
              } else if (isAuthErr) {
                window.triggerToast("⚠️ Session expired — please reconnect your wallet/account and retry launching.", "error");
              } else {
                window.triggerToast(`⚠️ Expedition launch failed: ${errMsg}`, "error");
              }
            }
            await this.syncCloudSpaceState(true);
            return;
          }
        } catch (rpcErr) {
          console.warn("[PolySpace start_polyspace_expedition Exception]", rpcErr);
          if (window.triggerToast) {
            window.triggerToast("⚠️ Network error launching expedition — please retry.", "error");
          }
          await this.syncCloudSpaceState(true);
          return;
        }
      }

      // Never allow silent local-only phantom expeditions for connected players
      if (isPlayerConnected) {
        if (window.triggerToast) window.triggerToast("⚠️ Unable to reach server to launch expedition. Please refresh and try again.", "error");
        await this.syncCloudSpaceState(true);
        return;
      }

      // Offline / Guest Local Fallback:

      let baseDurationMs = 15 * 60 * 1000; // 15 mins base
      let name = "Alpha Asteroid Belt";

      if (destinationType === 'nebula') {
        if (this.state.warpLevel < 2) {
          if (window.triggerToast) window.triggerToast("Requires Warp Drive Lvl 2!", "error");
          return;
        }
        baseDurationMs = 2 * 60 * 60 * 1000; // 2 hours base
        name = "Neon Nebula";
      } else if (destinationType === 'void') {
        if (this.state.warpLevel < 3) {
          if (window.triggerToast) window.triggerToast("Requires Warp Drive Lvl 3!", "error");
          return;
        }
        baseDurationMs = 8 * 60 * 60 * 1000; // 8 hours base
        name = "Deep Void Exoplanet";
      } else if (destinationType === 'sector9') {
        if (this.state.warpLevel < 4) {
          if (window.triggerToast) window.triggerToast("Requires Warp Drive Lvl 4!", "error");
          return;
        }
        baseDurationMs = 24 * 60 * 60 * 1000; // 24 hours (1 Day) base
        name = "Deep Space Sector 9";
      } else if (destinationType === 'deepspace') {
        if (this.state.warpLevel < 5) {
          if (window.triggerToast) window.triggerToast("Requires Warp Drive Lvl 5!", "error");
          return;
        }
        baseDurationMs = 72 * 60 * 60 * 1000; // 72 hours (3 Days) base
        name = "3-Day Deep-Space Expedition";
      } else if (destinationType === 'odyssey') {
        if (this.state.warpLevel < 6) {
          if (window.triggerToast) window.triggerToast("Requires Warp Drive Lvl 6!", "error");
          return;
        }
        baseDurationMs = 7 * 24 * 60 * 60 * 1000; // 7 Days (168 Hours) base
        name = "7-Day Deep-Space Odyssey";
      }

      // Apply Warp Drive Speed Boost Reduction (+5% speed per level)
      const warpSpeedMult = 1 + ((this.state.warpLevel - 1) * 0.05);
      const durationMs = Math.round(baseDurationMs / warpSpeedMult);

      const startTime = Date.now();
      const endTime = startTime + durationMs;

      for (let i = 0; i < launchCount; i++) {
        const expSuffix = launchCount > 1 ? ` #${i + 1}` : '';
        this.state.expeditions.push({
          id: 'exp_' + (startTime + i) + '_' + Math.random().toString(36).substr(2, 5),
          type: destinationType,
          name: `${name}${expSuffix}`,
          startTime: startTime,
          endTime: endTime
        });
      }

      // Reset selected batch after launch
      this._selectedExpeditionBatch = 1;

      await this.saveSpaceState();
      if (window.triggerToast) {
        if (launchCount > 1) {
          window.triggerToast(`🚀 Launched ${launchCount} Starships to ${name}! You can close the tab!`, "success");
        } else {
          window.triggerToast(`Launched Starship to ${name}! You can close the tab!`, "success");
        }
      }
    } finally {
      this._isLaunchingExpedition = false;
    }
  }

  async executePolySpaceClaimRpc(canonicalId, expeditionId = 'ALL') {
    const sbClient = this.getSupabaseClient();
    let res = await this.executeRpc('claim_polyspace_expedition', {
      p_player_id: canonicalId,
      p_expedition_id: expeditionId || 'ALL'
    });

    if (res?.data && !res.data.success && res.data.turnstile_required) {
      if (window.triggerToast && res.data.error) {
        window.triggerToast(`🛡️ ${res.data.error}`, 'warning');
      }
      if (window.arcadeSecurity && typeof window.arcadeSecurity.promptTurnstileChallenge === 'function') {
        const challengeRes = await window.arcadeSecurity.promptTurnstileChallenge('PolySpace Fleet');
        const isVerified = (typeof challengeRes === 'object' && challengeRes !== null)
          ? challengeRes.verified
          : Boolean(challengeRes);
        const token = (typeof challengeRes === 'object' && challengeRes !== null && challengeRes.token)
          ? challengeRes.token
          : (window.arcadeSecurity.getLastVerifiedToken ? window.arcadeSecurity.getLastVerifiedToken() : null);

        if (!isVerified || !token || !sbClient) {
          return { data: { success: false, error: 'Human verification cancelled or incomplete.' }, error: null };
        }

        const { data: vData, error: vErr } = await sbClient.functions.invoke('verify-turnstile', {
          body: {
            playerId: canonicalId,
            turnstileToken: token,
            gameName: 'PolySpace'
          }
        });

        if (vErr || (vData && !vData.success)) {
          return { data: { success: false, error: vData?.error || vErr?.message || 'Human verification failed.' }, error: vErr };
        }

        if (typeof window.arcadeSecurity.clearLastVerifiedToken === 'function') {
          window.arcadeSecurity.clearLastVerifiedToken();
        }

        res = await this.executeRpc('claim_polyspace_expedition', {
          p_player_id: canonicalId,
          p_expedition_id: expeditionId || 'ALL'
        });
      }
    }

    return res;
  }

  async claimExpeditionLoot(expId, isBatch = false) {
    if (!isBatch) {
      if (this._isClaimingExpedition) return null;
      this._isClaimingExpedition = true;
    }
    try {
      const sbClient = this.getSupabaseClient();
      const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;
      const canonicalId = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();

      // 1. ATOMIC SERVER-SIDE CLAIM (Anti-Cheat & Multi-Window Mutex)
      if (sbClient && isPlayerConnected && canonicalId) {
        try {
          const { data, error } = await this.executePolySpaceClaimRpc(canonicalId, expId || 'ALL');

          if (!error && data && data.success) {
            const { earned_iron, earned_tit, earned_quant, earned_pgt_ore, earned_pgt, is_critical, discovered_relic, exp_name, new_balance, new_space_state } = data;

            // Sync local state directly with authoritative server space_state
            this._lastLocalSaveTimestamp = Date.now();
            if (window.appState) {
              if (window.appState._dbSaveTimer) {
                clearTimeout(window.appState._dbSaveTimer);
                window.appState._dbSaveTimer = null;
              }
              window.appState._spaceStateDirty = false;
            }

            if (new_space_state && typeof new_space_state === 'object') {
              this.state = { ...this.state, ...new_space_state };
              if (window.appState) {
                window.appState.state.spaceState = { ...this.state };
                if (typeof window.appState.save === 'function') {
                  window.appState.save();
                }
              }
              try {
                localStorage.setItem('polyspace_state', JSON.stringify(this.state));
              } catch (e) {}
            }
            if (typeof window.updateSpaceNavBadge === 'function') window.updateSpaceNavBadge();

          // Authoritative PGT balance update
          if (new_balance !== undefined && new_balance !== null && window.appState) {
            window.appState.update({ balancePgt: parseFloat(parseFloat(new_balance).toFixed(2)) });
          }

          // In-game relic celebration if rolled
          if (discovered_relic && discovered_relic.id) {
            const rMeta = (typeof window.getRelicMeta === 'function') ? window.getRelicMeta(discovered_relic.id) : null;
            if (typeof window.triggerRelicCelebration === 'function') {
              window.triggerRelicCelebration({
                id: discovered_relic.id,
                name: rMeta ? rMeta.name : discovered_relic.id.replace(/_/g, ' ').toUpperCase(),
                rarity: rMeta ? rMeta.rarity : 'rare',
                gameName: 'PolySpace',
                image: `metadata/images/relics/${discovered_relic.id}.jpg`,
                skipRpc: true // already granted server-side in claim_polyspace_expedition
              });
            }
          }

          if (window.trackQuestProgress) window.trackQuestProgress('mining', 1);

          this.updateUI();

          // Floating loot particles
          if (this.canvas) {
            this.particles = this.particles || [];
            const cx = this.width * 0.22;
            const cy = this.height / 2;
            this.particles.push({ text: `+${earned_iron} Iron`, color: '#aaaaaa', x: cx, y: cy, vy: -1.5 - Math.random(), life: 1.0 });
            if (earned_tit > 0) this.particles.push({ text: `+${earned_tit} Tit`, color: '#38bdf8', x: cx, y: cy + 15, vy: -1.2 - Math.random(), life: 1.0 });
            if (earned_quant > 0) this.particles.push({ text: `+${earned_quant} Quant`, color: '#ff00ff', x: cx, y: cy + 30, vy: -1.0 - Math.random(), life: 1.0 });
            if (earned_pgt_ore > 0) this.particles.push({ text: `+${earned_pgt_ore} PGT Ore!`, color: '#ffd700', x: cx, y: cy - 45, vy: -2.0 - Math.random(), life: 2.0 });
            if (earned_pgt > 0) this.particles.push({ text: `+${earned_pgt} PGT`, color: '#ffaa00', x: cx, y: cy - 15, vy: -1.8 - Math.random(), life: 1.0 });
            if (is_critical) this.particles.push({ text: 'CRITICAL SUCCESS (3x)!', color: '#ff0055', x: cx, y: cy - 30, vy: -2, life: 1.5 });
          }

          const pgtOreToastStr = earned_pgt_ore > 0 ? `, +${earned_pgt_ore} Rare PGT Ore` : '';
          const toastMsg = is_critical 
            ? `CRITICAL SUCCESS! 3x Loot Claimed from ${exp_name || 'Fleet'}! +${earned_iron} Iron, +${earned_tit} Tit${pgtOreToastStr} & +${earned_pgt} PGT!`
            : `Loot Claimed from ${exp_name || 'Fleet'}! +${earned_iron} Iron, +${earned_tit} Tit${pgtOreToastStr} & +${earned_pgt} PGT!`;
          if (!isBatch && window.triggerToast) window.triggerToast(toastMsg, is_critical ? "warning" : "success");
          if (!isBatch && window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();

          return {
            earnedIron: earned_iron,
            earnedTit: earned_tit,
            earnedQuant: earned_quant,
            earnedPgtOre: earned_pgt_ore,
            earnedPgt: earned_pgt,
            isCritical: is_critical,
            discoveredRelic: discovered_relic,
            expName: exp_name
          };
        } else if (data && !data.success) {
          if (data.error && data.error.includes('in progress')) {
            if (window.triggerToast) window.triggerToast("Expedition is still in progress!", "error");
            return null;
          } else {
            if (window.triggerToast) window.triggerToast(data.error || "Expedition not ready to claim!", "info");
            await this.syncCloudSpaceState(true);
            return null;
          }
        } else if (error) {
          console.warn("[PolySpace claim_polyspace_expedition RPC Error]", error);
          if (!isBatch && window.triggerToast) {
            const lowerErr = String(error.message || '').toLowerCase();
            const isAuthErr = lowerErr.includes('authentication_required') || lowerErr.includes('jwt') || lowerErr.includes('token') || lowerErr.includes('401') || lowerErr.includes('permission denied');
            window.triggerToast(
              isAuthErr
                ? "⚠️ Session expired — please reconnect your wallet/account and retry claiming."
                : `Claim failed: ${error.message || 'Server error — please retry.'}`,
              "error"
            );
          }
        }
      } catch (rpcErr) {
        console.warn("[PolySpace claim_polyspace_expedition RPC Exception]", rpcErr);
        if (!isBatch && window.triggerToast) {
          window.triggerToast("⚠️ Claim failed due to a network error — please retry.", "error");
        }
      }
    }

    // For connected players, claiming MUST be authoritative via Supabase RPC.
    // Do not allow client-side fallbacks that fake rewards or desync fleet slots.
    if (isPlayerConnected) {
      await this.syncCloudSpaceState(true);
      return null;
    }

    // 2. Client-Side Offline Fallback (Only for local guests without an account)
    if (!isBatch) {
      await this.syncCloudSpaceState(true);
    }
    if (!this.state.expeditions || this.state.expeditions.length === 0) return null;

    const idx = this.state.expeditions.findIndex(e => e.id === expId || (!expId && Date.now() >= e.endTime));
    if (idx === -1) return null;

    const exp = this.state.expeditions[idx];
    if (Date.now() < exp.endTime) {
      if (window.triggerToast) window.triggerToast("Expedition is still in progress!", "error");
      return null;
    }

    let earnedIron = 0;
    let earnedTit = 0;
    let earnedQuant = 0;
    let basePgt = 0.5;

    const cargoMult = (1 + (this.state.cargoLevel - 1) * 0.25);
    const laserMult = this.getLaserMultiplier(this.state.laserLevel);

    if (exp.type === 'asteroids') {
      earnedIron = Math.floor(40 * cargoMult);
      basePgt = 0.5;
    } else if (exp.type === 'nebula') {
      earnedIron = Math.floor(110 * cargoMult);
      earnedTit = Math.floor(35 * cargoMult);
      basePgt = 1.7;
    } else if (exp.type === 'void') {
      earnedIron = Math.floor(240 * cargoMult);
      earnedTit = Math.floor(80 * cargoMult);
      earnedQuant = Math.floor(20 * cargoMult);
      basePgt = 3.8;
    } else if (exp.type === 'sector9') { // 24-Hour Expedition
      earnedIron = Math.floor(550 * cargoMult);
      earnedTit = Math.floor(180 * cargoMult);
      earnedQuant = Math.floor(45 * cargoMult);
      basePgt = 7.2;
    } else if (exp.type === 'deepspace') { // 3-Day Deep Space Expedition
      earnedIron = Math.floor(1100 * cargoMult);
      earnedTit = Math.floor(380 * cargoMult);
      earnedQuant = Math.floor(100 * cargoMult);
      basePgt = 17.125;
    } else if (exp.type === 'odyssey') { // 7-Day Odyssey Expedition
      earnedIron = Math.floor(2200 * cargoMult);
      earnedTit = Math.floor(850 * cargoMult);
      earnedQuant = Math.floor(250 * cargoMult);
      basePgt = 30.625;
    }

    const shipInfo = this.getEquippedStarshipMultiplier();
    let earnedPgt = basePgt * laserMult * (shipInfo.mult || 1.0);

    // Apply ±20% Exploration Variance RNG (0.80 to 1.20)
    const pgtVariance = 0.80 + (Math.random() * 0.40);
    earnedPgt = earnedPgt * pgtVariance;
    earnedPgt = parseFloat(earnedPgt.toFixed(2));

    // CRITICAL SUCCESS RNG (10% chance for 3x Mega Payout)
    let isCritical = false;
    if (Math.random() < 0.10) {
      isCritical = true;
      earnedIron *= 3;
      earnedTit *= 3;
      earnedQuant *= 3;
      earnedPgt = parseFloat((earnedPgt * 3).toFixed(2));
    }

    // Serie 2 Relics Set Multiplier (1.5x Ore & PGT on PolySpace Missions)
    const s2Info = this.getSeason2RelicBonusInfo();
    const s2Mult = s2Info.mult || 1.0;
    if (s2Mult > 1.0) {
      earnedIron = Math.floor(earnedIron * s2Mult);
      earnedTit = Math.floor(earnedTit * s2Mult);
      earnedQuant = Math.floor(earnedQuant * s2Mult);
      earnedPgt = parseFloat((earnedPgt * s2Mult).toFixed(2));
    }

    // Rare PGT Ore Extraction (Requires Mining Laser Level >= 35)
    let earnedPgtOre = 0;
    if ((this.state.laserLevel || 1) >= 35) {
      let pgtOreChance = 0.02; // Asteroids (15m): 2.0%
      if (exp.type === 'nebula') pgtOreChance = 0.05;      // Nebula (2h): 5.0%
      else if (exp.type === 'void') pgtOreChance = 0.10;    // Void (8h): 10.0%
      else if (exp.type === 'sector9') pgtOreChance = 0.18; // Sector 9 (24h): 18.0%
      else if (exp.type === 'deepspace') pgtOreChance = 0.30; // Deep Space (3-Day): 30.0%
      else if (exp.type === 'odyssey') pgtOreChance = 0.50; // Odyssey (7-Day): 50.0%

      if (Math.random() < pgtOreChance) {
        earnedPgtOre = 1;
        if ((exp.type === 'deepspace' && Math.random() < 0.15) || (exp.type === 'odyssey' && Math.random() < 0.30)) {
          earnedPgtOre = 2;
        }
        if (isCritical) {
          earnedPgtOre += 1;
        }
      }
    }

    this.state.iron += earnedIron;
    this.state.titanium += earnedTit;
    this.state.quantum += earnedQuant;
    if (earnedPgtOre > 0) {
      this.state.pgtOre = (this.state.pgtOre || 0) + earnedPgtOre;
    }
    this.state.mineralsMinedTotal = (this.state.mineralsMinedTotal || 0) + earnedIron + earnedTit + earnedQuant + earnedPgtOre;
    this.state.pgtMinedTotal = parseFloat(((this.state.pgtMinedTotal || 0) + earnedPgt).toFixed(2));

    // Create Log Entry for Mission Outcome History
    if (!Array.isArray(this.state.missionLogs)) {
      this.state.missionLogs = [];
    }

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const logEntry = {
      id: 'log_' + Date.now(),
      name: exp.name,
      time: timeStr,
      timestamp: Date.now(),
      earnedIron,
      earnedTit,
      earnedQuant,
      earnedPgtOre,
      earnedPgt,
      isCritical,
      starshipMult: shipInfo.mult || 1.0,
      starshipRarity: shipInfo.rarity || null,
      s2RelicMult: s2Mult
    };

    this.state.missionLogs.unshift(logEntry);
    if (this.state.missionLogs.length > 20) {
      this.state.missionLogs = this.state.missionLogs.slice(0, 20);
    }

    // Remove claimed expedition from active list & persist state instantly to DB + localStorage
    this.state.expeditions.splice(idx, 1);
    if (window.trackQuestProgress) window.trackQuestProgress('mining', 1);

    await this.saveSpaceState();

    if (this.canvas) {
      this.particles = this.particles || [];
      const cx = this.width * 0.22;
      const cy = this.height / 2;
      this.particles.push({ text: `+${earnedIron} Iron`, color: '#aaaaaa', x: cx, y: cy, vy: -1.5 - Math.random(), life: 1.0 });
      if (earnedTit > 0) this.particles.push({ text: `+${earnedTit} Tit`, color: '#38bdf8', x: cx, y: cy + 15, vy: -1.2 - Math.random(), life: 1.0 });
      if (earnedQuant > 0) this.particles.push({ text: `+${earnedQuant} Quant`, color: '#ff00ff', x: cx, y: cy + 30, vy: -1.0 - Math.random(), life: 1.0 });
      if (earnedPgtOre > 0) this.particles.push({ text: `+${earnedPgtOre} PGT Ore!`, color: '#ffd700', x: cx, y: cy - 45, vy: -2.0 - Math.random(), life: 2.0 });
      if (earnedPgt > 0) this.particles.push({ text: `+${earnedPgt} PGT`, color: '#ffaa00', x: cx, y: cy - 15, vy: -1.8 - Math.random(), life: 1.0 });
      if (isCritical) {
        this.particles.push({ text: 'CRITICAL SUCCESS (3x)!', color: '#ff0055', x: cx, y: cy - 30, vy: -2, life: 1.5 });
      }
    }

    const pgtOreToastStr = earnedPgtOre > 0 ? `, +${earnedPgtOre} Rare PGT Ore` : '';
    const toastMsg = isCritical 
      ? `CRITICAL SUCCESS! 3x Loot Claimed from ${exp.name}! +${earnedIron} Iron, +${earnedTit} Tit${pgtOreToastStr} & +${earnedPgt} PGT!`
      : `Loot Claimed from ${exp.name}! +${earnedIron} Iron, +${earnedTit} Tit${pgtOreToastStr} & +${earnedPgt} PGT!`;
    if (!isBatch && window.triggerToast) window.triggerToast(toastMsg, isCritical ? "warning" : "success");
    if (!isBatch && window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();

    return {
      earnedIron,
      earnedTit,
      earnedQuant,
      earnedPgtOre,
      earnedPgt,
      isCritical,
      discoveredRelic: null,
      expName: exp.name
    };
    } finally {
      if (!isBatch) this._isClaimingExpedition = false;
    }
  }

  async claimAllExpeditions() {
    if (this._isClaimingExpedition) return;
    this._isClaimingExpedition = true;
    try {
      const sbClient = this.getSupabaseClient();
      const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;
      const canonicalId = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();

      // 1. Atomic Server-Side Batch Claim
      if (sbClient && isPlayerConnected && canonicalId) {
        try {
          const { data, error } = await this.executePolySpaceClaimRpc(canonicalId, 'ALL');

          if (!error && data && data.success) {
            const { claimed_count, earned_iron, earned_tit, earned_quant, earned_pgt_ore, earned_pgt, new_balance, new_space_state, discovered_relic } = data;

            this._lastLocalSaveTimestamp = Date.now();
            if (window.appState) {
              if (window.appState._dbSaveTimer) {
                clearTimeout(window.appState._dbSaveTimer);
                window.appState._dbSaveTimer = null;
              }
              window.appState._spaceStateDirty = false;
            }

            if (new_space_state && typeof new_space_state === 'object') {
              this.state = { ...this.state, ...new_space_state };
              if (window.appState) {
                window.appState.state.spaceState = { ...this.state };
                if (typeof window.appState.save === 'function') {
                  window.appState.save();
                }
              }
              try {
                localStorage.setItem('polyspace_state', JSON.stringify(this.state));
              } catch (e) {}
            }

            if (new_balance !== undefined && new_balance !== null && window.appState) {
              window.appState.update({ balancePgt: parseFloat(parseFloat(new_balance).toFixed(2)) });
            }

            // In-game relic celebration if rolled in Claim All
            if (discovered_relic && discovered_relic.id) {
              const rMeta = (typeof window.getRelicMeta === 'function') ? window.getRelicMeta(discovered_relic.id) : null;
              if (typeof window.triggerRelicCelebration === 'function') {
                window.triggerRelicCelebration({
                  id: discovered_relic.id,
                  name: rMeta ? rMeta.name : discovered_relic.id.replace(/_/g, ' ').toUpperCase(),
                  rarity: rMeta ? rMeta.rarity : 'rare',
                  gameName: 'PolySpace',
                  image: `metadata/images/relics/${discovered_relic.id}.jpg`,
                  skipRpc: true // already granted server-side in claim_polyspace_expedition
                });
              }
            }

            if (window.trackQuestProgress) window.trackQuestProgress('mining', claimed_count || 1);

            this.updateUI();
            if (typeof window.updateSpaceNavBadge === 'function') window.updateSpaceNavBadge();
            if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
            const oreStr = earned_pgt_ore > 0 ? `, +${earned_pgt_ore} Rare PGT Ore` : '';
            const quantStr = earned_quant > 0 ? `, +${earned_quant} Quant` : '';
            const relicToastStr = discovered_relic?.id ? ' 🏺 QUANTUM RELIC DISCOVERED!' : '';
            if (window.triggerToast) {
              window.triggerToast(`🎁 All ${claimed_count} Expeditions Claimed! +${earned_iron} Iron, +${earned_tit} Tit${quantStr}${oreStr}${relicToastStr} & +${earned_pgt.toFixed(2)} PGT!`, "success");
            }
            return;
          } else if (data && !data.success) {
            if (window.triggerToast) window.triggerToast(data.error || "No completed expeditions ready to claim!", "info");
            await this.syncCloudSpaceState(true);
            return;
          } else if (error) {
            console.warn("[PolySpace claimAllExpeditions RPC Error]", error);
            if (window.triggerToast) {
              const lowerErr = String(error.message || '').toLowerCase();
              const isAuthErr = lowerErr.includes('authentication_required') || lowerErr.includes('jwt') || lowerErr.includes('token') || lowerErr.includes('401') || lowerErr.includes('permission denied');
              window.triggerToast(
                isAuthErr
                  ? "⚠️ Session expired — please reconnect your wallet/account and retry claiming."
                  : `Claim failed: ${error.message || 'Server error — please retry.'}`,
                "error"
              );
            }
          }
        } catch (e) {
          console.warn("[PolySpace claimAllExpeditions RPC Exception]", e);
          if (window.triggerToast) {
            window.triggerToast("⚠️ Claim failed due to a network error — please retry.", "error");
          }
        }
      }

      // For connected players, claiming MUST be authoritative via Supabase RPC.
      if (isPlayerConnected) {
        await this.syncCloudSpaceState(true);
        return;
      }

      // 2. Client-Side Offline Batch Fallback (Only for local guests without an account)
      await this.syncCloudSpaceState(true);
      if (!this.state.expeditions || this.state.expeditions.length === 0) return;
      const now = Date.now();
      const readyExpeditions = this.state.expeditions.filter(e => now >= e.endTime);
      if (readyExpeditions.length === 0) {
        if (window.triggerToast) window.triggerToast("No completed expeditions ready to claim!", "info");
        return;
      }

      let totalIron = 0;
      let totalTit = 0;
      let totalQuant = 0;
      let totalPgtOre = 0;
      let totalPgt = 0;
      let claimedCount = 0;

      const readyIds = readyExpeditions.map(e => e.id);
      for (const id of readyIds) {
        const res = await this.claimExpeditionLoot(id, true);
        if (res) {
          claimedCount++;
          totalIron += res.earnedIron || 0;
          totalTit += res.earnedTit || 0;
          totalQuant += res.earnedQuant || 0;
          totalPgtOre += res.earnedPgtOre || 0;
          totalPgt += res.earnedPgt || 0;
        }
      }

      if (claimedCount > 0) {
        await this.saveSpaceState();
        this.updateUI();
        if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
        const oreStr = totalPgtOre > 0 ? `, +${totalPgtOre} Rare PGT Ore` : '';
        const quantStr = totalQuant > 0 ? `, +${totalQuant} Quant` : '';
        if (window.triggerToast) {
          window.triggerToast(`🎁 All ${claimedCount} Expeditions Claimed! +${totalIron} Iron, +${totalTit} Tit${quantStr}${oreStr} & +${totalPgt.toFixed(2)} PGT!`, "success");
        }
      }
    } finally {
      this._isClaimingExpedition = false;
    }
  }

  clearMissionLogs() {
    this.state.missionLogs = [];
    this.state._clearMissionLogs = true;
    this.saveSpaceState().finally(() => {
      delete this.state._clearMissionLogs;
    });
  }

  async cancelAllExpeditions() {
    if (this._isCancellingExpeditions) return;
    const expeditions = this.state.expeditions || [];
    if (expeditions.length === 0) {
      if (window.triggerToast) window.triggerToast("No active expeditions to cancel!", "info");
      return;
    }

    const count = expeditions.length;
    const confirmed = window.confirm(
      `🛑 RECALL ALL STARSHIPS?\n\nAre you sure you want to cancel and abort all ${count} active expedition${count > 1 ? 's' : ''}?\n\nAll starships will return to base immediately without rewards.`
    );
    if (!confirmed) return;

    this._isCancellingExpeditions = true;
    try {
      const sbClient = this.getSupabaseClient();
      const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;
      const canonicalId = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();

      let serverSuccess = false;
      let serverErrMsg = '';
      if (sbClient && isPlayerConnected && canonicalId) {
        try {
          const { data, error } = await this.executeRpc('cancel_polyspace_expeditions', {
            p_player_id: canonicalId,
            p_expedition_id: 'ALL'
          });
          if (!error && data && data.success) {
            serverSuccess = true;
            if (data.new_space_state && typeof data.new_space_state === 'object') {
              this.state = { ...this.state, ...data.new_space_state };
              if (window.appState) {
                window.appState.state.spaceState = { ...this.state };
                if (typeof window.appState.save === 'function') {
                  window.appState.save();
                }
              }
            } else {
              this.state.expeditions = [];
            }
          } else {
            serverErrMsg = (data && data.error) || (error && error.message) || '';
          }
        } catch (rpcErr) {
          serverErrMsg = (rpcErr && rpcErr.message) || '';
          console.warn("[PolySpace cancel_polyspace_expeditions RPC Exception]", rpcErr);
        }
      }

      if (isPlayerConnected && !serverSuccess) {
        if (window.triggerToast) {
          window.triggerToast(`⚠️ Could not recall starships on server: ${serverErrMsg || 'please retry.'}`, "error");
        }
        await this.syncCloudSpaceState(true);
        return;
      }

      if (!serverSuccess) {
        this.state.expeditions = [];
        await this.saveSpaceState();
      }

      try {
        localStorage.setItem('polyspace_state', JSON.stringify(this.state));
      } catch (e) {}

      this._selectedExpeditionBatch = 1;
      this.updateUI();
      if (typeof window.updateSpaceNavBadge === 'function') window.updateSpaceNavBadge();
      if (window.triggerToast) {
        window.triggerToast(`🛑 Recalled all ${count} starships! All expedition slots are now open.`, "warning");
      }
    } finally {
      this._isCancellingExpeditions = false;
    }
  }

  async cancelExpedition(expId) {
    if (this._isCancellingExpeditions || !expId) return;
    const expeditions = this.state.expeditions || [];
    const target = expeditions.find(e => e.id === expId);
    if (!target) return;

    const confirmed = window.confirm(
      `🛑 RECALL STARSHIP?\n\nRecall "${target.name}"? The starship will return to base immediately without rewards.`
    );
    if (!confirmed) return;

    this._isCancellingExpeditions = true;
    try {
      const sbClient = this.getSupabaseClient();
      const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;
      const canonicalId = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();

      let serverSuccess = false;
      let serverErrMsg = '';
      if (sbClient && isPlayerConnected && canonicalId) {
        try {
          const { data, error } = await this.executeRpc('cancel_polyspace_expeditions', {
            p_player_id: canonicalId,
            p_expedition_id: expId
          });
          if (!error && data && data.success) {
            serverSuccess = true;
            if (data.new_space_state && typeof data.new_space_state === 'object') {
              this.state = { ...this.state, ...data.new_space_state };
              if (window.appState) {
                window.appState.state.spaceState = { ...this.state };
                if (typeof window.appState.save === 'function') {
                  window.appState.save();
                }
              }
            } else {
              this.state.expeditions = (this.state.expeditions || []).filter(e => e.id !== expId);
            }
          } else {
            serverErrMsg = (data && data.error) || (error && error.message) || '';
          }
        } catch (rpcErr) {
          serverErrMsg = (rpcErr && rpcErr.message) || '';
          console.warn("[PolySpace cancel_polyspace_expeditions RPC Exception]", rpcErr);
        }
      }

      if (isPlayerConnected && !serverSuccess) {
        if (window.triggerToast) {
          window.triggerToast(`⚠️ Could not recall starship on server: ${serverErrMsg || 'please retry.'}`, "error");
        }
        await this.syncCloudSpaceState(true);
        return;
      }

      if (!serverSuccess) {
        this.state.expeditions = (this.state.expeditions || []).filter(e => e.id !== expId);
        await this.saveSpaceState();
      }

      try {
        localStorage.setItem('polyspace_state', JSON.stringify(this.state));
      } catch (e) {}

      this.updateUI();
      if (typeof window.updateSpaceNavBadge === 'function') window.updateSpaceNavBadge();
      if (window.triggerToast) {
        window.triggerToast(`🛑 Starship recalled from ${target.name}! Slot is now open.`, "warning");
      }
    } finally {
      this._isCancellingExpeditions = false;
    }
  }

  // --- SLEEK HIGH-TECH STARSHIP GRAPHICS ---

  renderHangarView() {
    if (!this.ctx || !this.canvas) return;
    
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    const expectedWidth = Math.floor(rect.width * dpr);
    const expectedHeight = Math.floor(rect.height * dpr);
    
    if (this.canvas.width !== expectedWidth || this.canvas.height !== expectedHeight) {
      this.canvas.width = expectedWidth;
      this.canvas.height = expectedHeight;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.width = rect.width;
      this.height = rect.height;
    }
    
    const w = this.width;
    const h = this.height;
    const mode = this._canvasMode || 'radar';
    const isGalaxyMode = mode === 'galaxy';
    const isRadarOnly = mode === 'radar' || isGalaxyMode;
    const isHangarOnly = mode === 'hangar';
    const isSplit = mode === 'split';
    const divX = isRadarOnly ? 0 : (isHangarOnly ? w : w * 0.43);

    this.ctx.clearRect(0, 0, w, h);
    
    // Deep Space Background
    this.ctx.fillStyle = '#030712';
    this.ctx.fillRect(0, 0, w, h);

    if (!this.stars) {
      this.stars = [];
      for (let i = 0; i < 75; i++) {
        this.stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          size: Math.random() * 2,
          alpha: Math.random()
        });
      }
    }

    // Render twinkling stars
    this.stars.forEach(star => {
      this.ctx.fillStyle = `rgba(0, 240, 255, ${0.3 + Math.sin(Date.now() / 500 + star.x) * 0.4})`;
      this.ctx.beginPath();
      this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      this.ctx.fill();
    });

    // ============================================================
    // VIEWPORT SECTION 1: STARSHIP HANGAR (Rendered if NOT Radar-only)
    // ============================================================
    if (!isRadarOnly) {
      this.ctx.save();
      if (isSplit) {
        this.ctx.beginPath();
        this.ctx.rect(0, 0, divX, h);
        this.ctx.clip();
      }

      // Radial Core Nebula Glow on Hangar Center
      const hangarCx = isHangarOnly ? (w / 2) : (w * 0.22);
      const hangarCy = isHangarOnly ? (h / 2 - 28) : (h / 2 - 24);
      const grad = this.ctx.createRadialGradient(hangarCx, hangarCy, 20, hangarCx, hangarCy, 200);
      grad.addColorStop(0, 'rgba(0, 240, 255, 0.15)');
      grad.addColorStop(0.5, 'rgba(255, 0, 255, 0.05)');
      grad.addColorStop(1, 'rgba(3, 7, 18, 0.0)');
      this.ctx.fillStyle = grad;
      this.ctx.fillRect(0, 0, isHangarOnly ? w : divX, h);

      // Bulkhead Gantry Architecture & Atmospheric Motes
      this.drawHangarBulkheadArchitecture(w, h, isHangarOnly ? w : divX);
      this.drawHangarAtmosphericMotes(w, h, isHangarOnly ? w : divX);

      // Hangar Docking Light Beams
      this.ctx.save();
      this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.12)';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      const beamSpread = isHangarOnly ? 140 : 90;
      const beamBottomSpread = isHangarOnly ? 60 : 35;
      this.ctx.moveTo(hangarCx - beamSpread, 0);
      this.ctx.lineTo(hangarCx - beamBottomSpread, h);
      this.ctx.moveTo(hangarCx + beamSpread, 0);
      this.ctx.lineTo(hangarCx + beamBottomSpread, h);
      this.ctx.stroke();

      // Holographic Launch Platform / Magnetic Cradle (under Flagship)
      this.drawHangarDockingCradle(hangarCx, hangarCy, w, h);

      // Procedural Modular Flagship Sprite across 5 Evolution Tiers (docked idle thruster flame)
      const flameLen = 14 + Math.sin(Date.now() / 90) * 4;
      this.drawFlagshipSprite(hangarCx, hangarCy, flameLen);

      // Automated Diagnostic Hull Scanner Beam
      this.drawHangarDiagnosticScanner(hangarCx, hangarCy);

      this.ctx.restore();

      // Equipped Starship NFT Mini-Dock (Bottom centered if Hangar-only, bottom-left if Split)
      this.drawEquippedStarshipNFTBadge(w, h, divX, isHangarOnly);

      this.ctx.restore(); // end hangar clip
    }

    // ============================================================
    // VIEWPORT DIVIDER (Rendered only in Split Mode)
    // ============================================================
    if (isSplit) {
      this.ctx.save();
      this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
      this.ctx.lineWidth = 1.5;
      this.ctx.setLineDash([6, 6]);
      this.ctx.beginPath();
      this.ctx.moveTo(divX, 10);
      this.ctx.lineTo(divX, h - 10);
      this.ctx.stroke();
      this.ctx.restore();
    }

    // ============================================================
    // VIEWPORT SECTION 2: TACTICAL RADAR MAP (Rendered if NOT Hangar-only)
    // ============================================================
    if (!isHangarOnly) {
      const mapStartX = isRadarOnly ? 0 : divX;
      const mapWidth = isRadarOnly ? w : (w - divX);

      // Cosmic Nebula Backdrop across Map area
      this.drawTacticalNebulaClouds(w, h, mapStartX);

      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.rect(mapStartX, 0, mapWidth, h);
      this.ctx.clip();

      // Base coordinates & Destination layout
      // In Radar-only mode: Outpost Hub dead center (0.50w, 0.50h), wide radial spread
      // In Split mode: Outpost Hub at (0.62w, 0.48h)
      const baseX = isRadarOnly ? (w * 0.50) : (w * 0.62);
      const baseY = isRadarOnly ? (h * 0.50) : (h * 0.48);

      const destinations = isRadarOnly ? [
        { key: 'asteroids', name: '🪨 Asteroids (15m)', x: w * 0.24, y: h * 0.20, color: '#38bdf8', size: 7 },
        { key: 'nebula', name: '🪐 Nebula (2h)', x: w * 0.20, y: h * 0.78, color: '#a855f7', size: 9 },
        { key: 'sector9', name: '🛸 Sector 9 (24h)', x: w * 0.76, y: h * 0.20, color: '#ff0055', size: 11 },
        { key: 'deepspace', name: '🚀 Deep Space (3 Days)', x: w * 0.86, y: h * 0.50, color: '#00ffff', size: 12 },
        { key: 'void', name: '🌌 Deep Void (8h+)', x: w * 0.50, y: h * 0.85, color: '#f59e0b', size: 10 },
        { key: 'odyssey', name: '🌌 7-Day Odyssey (7 Days)', x: w * 0.80, y: h * 0.82, color: '#ffea00', size: 13 }
      ] : [
        { key: 'asteroids', name: '🪨 Asteroids (15m)', x: w * 0.53, y: h * 0.20, color: '#38bdf8', size: 7 },
        { key: 'nebula', name: '🪐 Nebula (2h)', x: w * 0.51, y: h * 0.78, color: '#a855f7', size: 9 },
        { key: 'sector9', name: '🛸 Sector 9 (24h)', x: w * 0.85, y: h * 0.22, color: '#ff0055', size: 11 },
        { key: 'deepspace', name: '🚀 Deep Space (3 Days)', x: w * 0.89, y: h * 0.50, color: '#00ffff', size: 12 },
        { key: 'void', name: '🌌 Deep Void (8h+)', x: w * 0.72, y: h * 0.84, color: '#f59e0b', size: 10 },
        { key: 'odyssey', name: '🌌 7-Day Odyssey (7 Days)', x: w * 0.90, y: h * 0.76, color: '#ffea00', size: 13 }
      ];

      const activeList = this.state.expeditions || [];

      // Zoom & Pan Camera calculations for Tactical Map
      const zoom = this._mapZoom || 1.0;
      const mapCenterX = (mapStartX + w) / 2;
      const mapCenterY = h / 2;

      // Camera ship tracking: smooth lock onto selected cruising ship
      if (this._isTrackingShip && activeList.length > 0) {
        const targetIdx = Math.min(this._trackingExpIndex || 0, activeList.length - 1);
        const activeExp = activeList[targetIdx];
        const now = Date.now();
        const totalDur = Math.max(1, activeExp.endTime - activeExp.startTime);
        const elapsed = Math.max(0, now - activeExp.startTime);
        const progress = Math.min(1.0, elapsed / totalDur);
        const targetDest = destinations.find(d => d.key === activeExp.type) || destinations[0];

        const matchingExps = activeList.filter(e => e.type === targetDest.key);
        const shipMatchIdx = matchingExps.findIndex(e => e.id === activeExp.id);
        const lineYOffset = matchingExps.length > 1 && shipMatchIdx !== -1 
          ? (shipMatchIdx - (matchingExps.length - 1) / 2) * 8 
          : 0;

        const shipX = baseX + (targetDest.x - baseX) * progress;
        const shipY = (baseY + lineYOffset) + (targetDest.y - (baseY + lineYOffset)) * progress;

        const targetPanX = (mapCenterX - shipX) * zoom;
        const targetPanY = (mapCenterY - shipY) * zoom;
        this._mapPanX = (this._mapPanX || 0) + (targetPanX - (this._mapPanX || 0)) * 0.12;
        this._mapPanY = (this._mapPanY || 0) + (targetPanY - (this._mapPanY || 0)) * 0.12;
      }

      // Clamp pan bounds so player cannot scroll map completely out of view
      this._lastRadarBaseX = baseX;
      this._lastRadarBaseY = baseY;
      if (isGalaxyMode) {
        const gInst = window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance;
        if (gInst && gInst.followShip2D && !this._isDraggingMap) {
          const targetPanX = (mapCenterX - (baseX + gInst.ship2D.x)) * zoom;
          const targetPanY = (mapCenterY - (baseY + gInst.ship2D.y)) * zoom;
          this._mapPanX = (this._mapPanX || 0) + (targetPanX - (this._mapPanX || 0)) * 0.14;
          this._mapPanY = (this._mapPanY || 0) + (targetPanY - (this._mapPanY || 0)) * 0.14;
        }
        const maxGalPan = 10000 * zoom;
        this._mapPanX = Math.max(-maxGalPan, Math.min(maxGalPan, this._mapPanX || 0));
        this._mapPanY = Math.max(-maxGalPan, Math.min(maxGalPan, this._mapPanY || 0));
      } else if (zoom > 1.0) {
        const maxPanX = mapWidth * (zoom - 1) * 0.55;
        const maxPanY = h * (zoom - 1) * 0.55;
        this._mapPanX = Math.max(-maxPanX, Math.min(maxPanX, this._mapPanX || 0));
        this._mapPanY = Math.max(-maxPanY, Math.min(maxPanY, this._mapPanY || 0));
      } else {
        this._mapPanX = 0;
        this._mapPanY = 0;
      }

      const panX = this._mapPanX || 0;
      const panY = this._mapPanY || 0;

      if (zoom !== 1.0 || panX !== 0 || panY !== 0) {
        this.ctx.translate(mapCenterX + panX, mapCenterY + panY);
        this.ctx.scale(zoom, zoom);
        this.ctx.translate(-mapCenterX, -mapCenterY);
      }

      // Integrated Milky Way Galaxy Backdrop (behind native Radar planets, Black Hole & expeditions!)
      if (isGalaxyMode && window.PolySpaceGalaxy && typeof window.PolySpaceGalaxy.renderBackdropOnRadar === 'function') {
        window.PolySpaceGalaxy.renderBackdropOnRadar(this.ctx, baseX, baseY, zoom);
      }

      // ----------------------------------------------------------------------
      // Tactical Space Landmarks: 1 Black Hole, 1 Red Star, 1 White Dwarf, 1 Exoplanet
      // ----------------------------------------------------------------------
      this.drawCelestialSpaceObjects(w, h, isRadarOnly);

      // Floating PGT Token on Tactical Radar (Click-to-harvest directly on map)
      this.drawFloatingRadarPgtToken(baseX, baseY, mapCenterX, mapCenterY, zoom, panX, panY);

      // Tactical Rotating Radar Sweep Beam from Outpost Hub (Radar mode only; Galaxy mode keeps hub clean)
      if (!isGalaxyMode) {
        this.drawTacticalRadarSweep(baseX, baseY);
      }

      this.ctx.save();
      if (window.PolySpaceGalaxy && typeof window.PolySpaceGalaxy.renderOutpostHub === 'function' && window.PolySpaceGalaxy.renderOutpostHub(this.ctx, baseX, baseY, false)) {
        // Rendered unified multi-ring orbital starbase Outpost Hub
      } else {
        // Fallback Outpost Hub
        const pulseRadius = 22 + Math.sin(Date.now() / 300) * 4;
        this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        this.ctx.ellipse(baseX, baseY, pulseRadius, pulseRadius / 3, -0.2, 0, Math.PI * 2);
        this.ctx.stroke();

        this.ctx.fillStyle = '#1d4ed8';
        this.ctx.strokeStyle = '#38bdf8';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(baseX, baseY, 15, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.stroke();

        this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
        this.ctx.beginPath();
        this.ctx.ellipse(baseX, baseY, 22, 7, -0.2, 0, Math.PI * 2);
        this.ctx.stroke();

        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 9px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('🌍 Outpost Hub', baseX, baseY + 28);
      }
      this.ctx.restore();

      this._shipScreenPositions = [];

      destinations.forEach(dest => {
        const targetX = dest.x;
        const targetY = dest.y;

        // Find ALL active expeditions matching this target type
        const matchingExps = activeList.filter(e => e.type === dest.key);
        const isActive = matchingExps.length > 0;

        this.ctx.save();

        // 1. Trajectory Lines
        if (isActive) {
          matchingExps.forEach((activeExp, idx) => {
            const now = Date.now();
            const totalDur = activeExp.endTime - activeExp.startTime;
            const elapsed = Math.max(0, now - activeExp.startTime);
            const progress = Math.min(1.0, elapsed / Math.max(1, totalDur));
            const pct = Math.floor(progress * 100);

            // Slight line offset if multiple ships traveling to same destination
            const lineYOffset = matchingExps.length > 1 ? (idx - (matchingExps.length - 1) / 2) * 8 : 0;

            // Glowing Trajectory Line
            this.ctx.strokeStyle = dest.color;
            this.ctx.lineWidth = 1.5;
            this.ctx.setLineDash([4, 4]);
            this.ctx.beginPath();
            this.ctx.moveTo(baseX, baseY + lineYOffset);
            this.ctx.lineTo(targetX, targetY + lineYOffset);
            this.ctx.stroke();

            // Cruising Ship Probe along trajectory
            const shipX = baseX + (targetX - baseX) * progress;
            const shipY = (baseY + lineYOffset) + (targetY - (baseY + lineYOffset)) * progress;
            const angle = Math.atan2(targetY - (baseY + lineYOffset), targetX - baseX);

            // Record ship screen coordinates for click-to-lock
            const screenX = (shipX - mapCenterX) * zoom + mapCenterX + panX;
            const screenY = (shipY - mapCenterY) * zoom + mapCenterY + panY;
            this._shipScreenPositions.push({ id: activeExp.id, screenX, screenY });

            this.ctx.save();
            this.ctx.translate(shipX, shipY);
            this.ctx.rotate(angle);

            const shipInfo = this.getEquippedStarshipMultiplier();
            const hasShip = !!(shipInfo && shipInfo.ship && shipInfo.ship.dna);

            if (hasShip && window.PolyHangar && typeof window.PolyHangar.renderProceduralShip === 'function') {
              // Render equipped Starship NFT at 50% scale (0.12) with full vector chassis, wings & rarity thruster flames
              window.PolyHangar.renderProceduralShip(
                this.ctx,
                0,
                0,
                shipInfo.ship.dna,
                0.12,
                0,
                Date.now() / 200 + idx,
                true
              );
            } else {
              // Plasma Thruster Plume
              const flameLen = 3 + Math.sin(Date.now() / 40 + idx) * 1.5;
              this.ctx.fillStyle = '#ff007f';
              this.ctx.beginPath();
              this.ctx.moveTo(-3, -1);
              this.ctx.lineTo(-3 - flameLen, 0);
              this.ctx.lineTo(-3, 1);
              this.ctx.closePath();
              this.ctx.fill();

              // Sleek Mini Probe Hull (50% scale)
              this.ctx.fillStyle = '#ffffff';
              this.ctx.strokeStyle = dest.color;
              this.ctx.lineWidth = 1;
              this.ctx.beginPath();
              this.ctx.moveTo(4, 0);
              this.ctx.lineTo(-3, -3);
              this.ctx.lineTo(-1, 0);
              this.ctx.lineTo(-3, 3);
              this.ctx.closePath();
              this.ctx.fill();
              this.ctx.stroke();
            }

            this.ctx.restore();

            // Progress Percentage floating cleanly above ship (no box, no emoji)
            this.ctx.save();
            this.ctx.font = 'bold 8.5px monospace';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'bottom';
            this.ctx.shadowColor = '#000000';
            this.ctx.shadowBlur = 4;
            this.ctx.fillStyle = '#ffffff';
            this.ctx.fillText(`${pct}%`, shipX, shipY - 6);
            this.ctx.restore();
          });
        } else {
          // Idle Dotted Line
          this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
          this.ctx.lineWidth = 1;
          this.ctx.setLineDash([3, 5]);
          this.ctx.beginPath();
          this.ctx.moveTo(baseX, baseY);
          this.ctx.lineTo(targetX, targetY);
          this.ctx.stroke();
        }

        // 2. Planet / Destination Node Drawing (Compact & Sleek)
        this.ctx.save();
        const nodeRadius = dest.size;

        if (isActive) {
          // Outer Glowing Atmosphere Ring
          const pulse = Math.sin(Date.now() / 400) * 2;
          this.ctx.strokeStyle = dest.color;
          this.ctx.lineWidth = 2;
          this.ctx.beginPath();
          this.ctx.arc(targetX, targetY, nodeRadius + 4 + pulse, 0, Math.PI * 2);
          this.ctx.stroke();

          // Planet Body with Gradient Glow
          const pGrad = this.ctx.createRadialGradient(targetX - 2, targetY - 2, 1, targetX, targetY, nodeRadius);
          pGrad.addColorStop(0, '#ffffff');
          pGrad.addColorStop(0.5, dest.color);
          pGrad.addColorStop(1, '#050c1c');

          this.ctx.fillStyle = pGrad;
          this.ctx.strokeStyle = '#ffffff';
          this.ctx.lineWidth = 1.5;
          this.ctx.beginPath();
          this.ctx.arc(targetX, targetY, nodeRadius, 0, Math.PI * 2);
          this.ctx.fill();
          this.ctx.stroke();

          // Active Count Badge if > 1 ship
          if (matchingExps.length > 1) {
            this.ctx.fillStyle = '#ff0055';
            this.ctx.beginPath();
            this.ctx.arc(targetX + nodeRadius - 1, targetY - nodeRadius + 1, 7, 0, Math.PI * 2);
            this.ctx.fill();

            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = 'bold 8px sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(`${matchingExps.length}`, targetX + nodeRadius - 1, targetY - nodeRadius + 1);
          }

          // Label (Bright White)
          this.ctx.fillStyle = '#ffffff';
          this.ctx.font = 'bold 9px sans-serif';
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'top';
          this.ctx.fillText(dest.name, targetX, targetY + nodeRadius + 7);
        } else {
          // Idle Planet Node (Subtle & Dark Glass)
          this.ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
          this.ctx.strokeStyle = dest.color;
          this.ctx.lineWidth = 1.2;
          this.ctx.beginPath();
          this.ctx.arc(targetX, targetY, nodeRadius - 1, 0, Math.PI * 2);
          this.ctx.fill();
          this.ctx.stroke();

          // Label (Dim Muted Text)
          this.ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
          this.ctx.font = '9px sans-serif';
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'top';
          this.ctx.fillText(dest.name, targetX, targetY + nodeRadius + 6);
        }

        this.ctx.restore();
        this.ctx.restore();
      });

      // Integrated Milky Way Galaxy Foreground (50 Solar Systems, Trade Beacons, Live Pilots & NFT Flagship!)
      if (isGalaxyMode && window.PolySpaceGalaxy && typeof window.PolySpaceGalaxy.renderForegroundOnRadar === 'function') {
        window.PolySpaceGalaxy.renderForegroundOnRadar(this.ctx, baseX, baseY, zoom);
      }

      this.ctx.restore(); // end map clip
    }

    // Render Floating Loot Particles
    if (this.particles && this.particles.length > 0) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        let p = this.particles[i];
        this.ctx.fillStyle = p.color;
        this.ctx.globalAlpha = Math.max(0, p.life);
        this.ctx.font = 'bold 12px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(p.text, p.x, p.y);
        p.y += p.vy;
        p.life -= 0.015; // fade out speed
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      this.ctx.globalAlpha = 1.0;
    }
  }

  // --- UPGRADES (Max Level 50) ---

  async upgrade(part) {
    await this.syncCloudSpaceState(true);
    const currentLvl = Math.max(1, parseInt(this.state[`${part}Level`], 10) || 1);
    this.state[`${part}Level`] = currentLvl;
    if (currentLvl >= 50) {
      if (window.triggerToast) window.triggerToast(`Maximum Level 50 already reached for ${part.toUpperCase()}!`, "error");
      return;
    }

    const costs = this.getModuleUpgradeCost(currentLvl, part);
    const costIron = costs.iron;
    const costTit = costs.tit;
    const costPgt = costs.pgt;

    const currentPgt = (window.appState && window.appState.state) ? (window.appState.state.balancePgt || 0) : 0;

    if (this.state.iron < costIron || this.state.titanium < costTit || currentPgt < costPgt) {
      if (window.triggerToast) window.triggerToast(`Requires ${costIron.toLocaleString()} Iron, ${costTit.toLocaleString()} Titanium & ${costPgt.toLocaleString()} PGT`, "error");
      return;
    }

    const canonicalId = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();
    const sbClient = this.getSupabaseClient();
    const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;

    // 1. Authoritative Server-Side Atomic Upgrade
    if (canonicalId && sbClient && isPlayerConnected) {
      try {
        let { data: res, error } = await this.executeRpc('upgrade_polyspace_module', {
          p_player_id: canonicalId,
          p_module_type: part.toLowerCase()
        });
        if (Array.isArray(res)) res = res[0];
        if (res && res.success) {
          if (res.new_space_state && typeof res.new_space_state === 'object') {
            this.state = { ...this.state, ...res.new_space_state };
            if (window.appState) {
              window.appState.update({ spaceState: { ...this.state } });
            }
          }
          if (res.new_balance !== undefined && res.new_balance !== null && window.appState) {
            window.appState.update({ balancePgt: parseFloat(parseFloat(res.new_balance).toFixed(2)) });
          }
          if (typeof window.appState.syncUI === 'function') window.appState.syncUI();
          this.calculateFleetPower();
          this.updateUI();
          if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance) {
            if (typeof window.PolySpaceGalaxy.instance.updateUpgrades === 'function') {
              window.PolySpaceGalaxy.instance.updateUpgrades();
            }
            if (typeof window.PolySpaceGalaxy.instance.renderHangarStationModal === 'function') {
              window.PolySpaceGalaxy.instance.renderHangarStationModal();
            }
          }
          if (window.triggerToast) window.triggerToast(`🚀 ${part.toUpperCase()} Upgraded to Level ${res.new_level || this.state[`${part}Level`]}!`, "success");
          if (window.sfx && window.sfx.playPowerUp) window.sfx.playPowerUp();
          return;
        } else if (res && !res.success && res.message) {
          if (window.triggerToast) window.triggerToast(res.message, "error");
          await this.syncCloudSpaceState(true);
          return;
        }
      } catch (err) {
        console.warn("[upgrade_polyspace_module RPC Exception, falling back]", err);
      }
    }

    // 2. Offline / Local Fallback
    this.state.iron -= costIron;
    this.state.titanium -= costTit;
    this.state[`${part}Level`]++;

    if (window.appState) {
      const newBal = Math.max(0, currentPgt - costPgt);
      window.appState.update({ balancePgt: newBal, spaceState: this.state });
    }

    this.saveSpaceState();

    if (window.triggerToast) window.triggerToast(`${part.toUpperCase()} Upgraded to Level ${this.state[`${part}Level`]}!`, "success");
    if (window.sfx && window.sfx.playPowerUp) window.sfx.playPowerUp();
  }

  // --- FRIENDLY OUTPOST POKE & RIVAL RAIDS ---

  async pokeFriendlyBase() {
    if (this._isPokingOutpost) return;
    this._isPokingOutpost = true;

    const btnPoke = document.getElementById('btn-space-poke');
    if (btnPoke) {
      btnPoke.disabled = true;
      btnPoke.style.opacity = '0.5';
    }

    try {
      await this.syncCloudSpaceState(true);
      this.loadSpaceState();
      const todayStr = new Date().toISOString().split('T')[0];
      if (this.state.lastPokeDate && this.state.lastPokeDate >= todayStr) {
        if (window.triggerToast) window.triggerToast("Allied Outpost already poked today (1/day limit)! Resets at midnight UTC.", "error");
        return;
      }

      if (!window.appState || typeof window.appState.isPlayerConnected !== 'function' || !window.appState.isPlayerConnected()) {
        if (window.triggerToast) window.triggerToast("Please connect your wallet or sign in with Google first.", "error");
        return;
      }

      if (!window.pokeAlliedOutpost) {
        if (window.triggerToast) window.triggerToast("PolySpace Outpost service unavailable.", "error");
        return;
      }

      const res = await window.pokeAlliedOutpost().catch(e => {
        console.warn("[pokeFriendlyBase exception]", e);
        return { success: false, error: e.message || "Network error during Outpost Poke" };
      });

      if (res && res.success) {
        if (res.space_state) {
          this.state = { ...this.state, ...res.space_state };
          if (window.appState) {
            window.appState.state.spaceState = { ...this.state };
            if (typeof window.appState.save === 'function') {
              window.appState.save();
            }
          }
          try {
            localStorage.setItem('polyspace_state', JSON.stringify(this.state));
          } catch (e) {}
        }
        if (window.triggerToast) {
          window.triggerToast(`Poked Allied Outpost! Boosted their shield & gained +${res.bonus_iron} Iron & +${res.bonus_pgt} PGT!`, "success");
        }
        if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
      } else {
        const errMsg = (res && res.error) ? res.error : "Allied Outpost claim failed or cooldown active.";
        if (window.triggerToast) window.triggerToast(errMsg, "error");
        if (window.sfx && window.sfx.playError) window.sfx.playError();
      }
    } finally {
      this._isPokingOutpost = false;
      this.updateUI();
    }
  }

  async launchRaid(directBypass = false) {
    if (!directBypass && typeof this.openSectorTacticalRadar === 'function') {
      this.openSectorTacticalRadar();
      return;
    }
    if (this._isRaidingOutpost) return;
    this._isRaidingOutpost = true;

    const btnRaid = document.getElementById('btn-space-raid');
    if (btnRaid) {
      btnRaid.disabled = true;
      btnRaid.style.opacity = '0.5';
    }

    try {
      await this.syncCloudSpaceState(true);
      this.loadSpaceState();
      const todayStr = new Date().toISOString().split('T')[0];
      if (this.state.lastRaidDate && this.state.lastRaidDate >= todayStr) {
        if (window.triggerToast) window.triggerToast("Outpost Raid already launched today (1/day limit)! Resets at midnight UTC.", "error");
        return;
      }

      if (this.state.iron < 15) {
        if (window.triggerToast) window.triggerToast("Raid requires 15 Iron for Fuel!", "error");
        return;
      }

      if (!window.appState || typeof window.appState.isPlayerConnected !== 'function' || !window.appState.isPlayerConnected()) {
        if (window.triggerToast) window.triggerToast("Please connect your wallet or sign in with Google first.", "error");
        return;
      }

      if (!window.launchOutpostRaid) {
        if (window.triggerToast) window.triggerToast("PolySpace Raid service unavailable.", "error");
        return;
      }

      const raidTarget = (typeof this._radarSelectedTarget === 'number') ? this._radarSelectedTarget : 0;
      const res = await window.launchOutpostRaid(raidTarget).catch(e => {
        console.warn("[launchRaid exception]", e);
        return { success: false, error: e.message || "Network error during Outpost Raid" };
      });

      if (res && res.success) {
        if (res.space_state) {
          this.state = { ...this.state, ...res.space_state };
          if (window.appState) {
            window.appState.state.spaceState = { ...this.state };
            if (typeof window.appState.save === 'function') {
              window.appState.save();
            }
          }
          try {
            localStorage.setItem('polyspace_state', JSON.stringify(this.state));
          } catch (e) {}
        }
        if (res.victory) {
          const rewards = [];
          if (res.stolen_iron > 0) rewards.push(`+${res.stolen_iron} Iron`);
          if (res.stolen_titanium > 0) rewards.push(`+${res.stolen_titanium} Titanium`);
          if (res.stolen_quantum > 0) rewards.push(`+${res.stolen_quantum} Quantum`);
          if (res.stolen_pgt_ore > 0) rewards.push(`+${res.stolen_pgt_ore} Rare PGT Ore`);
          if (res.stolen_pgt > 0) rewards.push(`+${res.stolen_pgt} PGT`);
          const lootText = rewards.length > 0 ? rewards.join(', ') : 'Resources Secured';
          if (window.triggerToast) window.triggerToast(`Raid Victory! Defeated Outpost (${res.enemy_power} Power) & Stole ${lootText}!`, "success");
          if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
        } else {
          if (window.triggerToast) window.triggerToast(res.message || `Raid Defeated! Enemy Outpost defense (${res.enemy_power} Power) was too strong.`, "error");
          if (window.sfx && window.sfx.playError) window.sfx.playError();
        }
      } else {
        const errMsg = (res && res.error) ? res.error : "Outpost Raid rejected or cooldown active.";
        if (window.triggerToast) window.triggerToast(errMsg, "error");
        if (window.sfx && window.sfx.playError) window.sfx.playError();
      }
    } finally {
      this._isRaidingOutpost = false;
      this.updateUI();
    }
  }

  // --- PLANETARY ORE REFINERY / SMELTER ---
  async smeltOre(recipe) {
    const sbClient = this.getSupabaseClient();
    const activePId = window.appState && window.appState.state ? (window.appState.state.playerId || window.appState.state.walletAddress || '') : '';
    const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;

    // 1. Authoritative Server-Side Atomic Smelting
    if (sbClient && activePId && isPlayerConnected) {
      try {
        const { data: res, error } = await this.executeRpc('smelt_space_ore', {
          p_player_id: activePId.toLowerCase(),
          p_recipe: recipe
        });

        if (error || !res || !res.success) {
          const errMsg = (res && res.message) ? res.message : (error ? (error.message || "Smelting failed") : "Smelting rejected.");
          if (window.triggerToast) window.triggerToast(errMsg, "error");
          if (window.sfx && window.sfx.playError) window.sfx.playError();
          return;
        }

        if (res.space_state && typeof res.space_state === 'object') {
          this.state = { ...this.state, ...res.space_state };
          if (window.appState) {
            window.appState.update({ spaceState: { ...this.state } });
          }
        }
        this.updateUI();

        if (window.triggerToast) window.triggerToast(res.message || "Refinery Smelt Completed!", "success");
        if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
        return;
      } catch (rpcErr) {
        console.warn("[PolySpace smelt_space_ore RPC Exception, falling back]", rpcErr);
      }
    }

    // 2. Offline / Local Fallback
    await this.syncCloudSpaceState(true);
    this.loadSpaceState();

    if (recipe === 'quantum_10x') {
      if ((this.state.titanium || 0) < 1000) {
        if (window.triggerToast) window.triggerToast("Requires 1,000 Titanium Ore!", "error");
        return;
      }
      this.state.titanium -= 1000;
      this.state.quantum = (this.state.quantum || 0) + 300;
      this.saveSpaceState();
      if (window.triggerToast) window.triggerToast("🏭 REFINERY SMELTED: 1,000 Titanium Ore ➔ +300 Quantum Ore!", "success");
      if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
    } else if (recipe === 'quantum_100x' || recipe === 'quantum_10000') {
      if ((this.state.titanium || 0) < 10000) {
        if (window.triggerToast) window.triggerToast("Requires 10,000 Titanium Ore for 10x Refinery!", "error");
        return;
      }
      this.state.titanium -= 10000;
      this.state.quantum = (this.state.quantum || 0) + 3000;
      this.saveSpaceState();
      if (window.triggerToast) window.triggerToast("🏭 10x REFINERY SMELTED: 10,000 Titanium Ore ➔ +3,000 Quantum Ore!", "success");
      if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
    } else if (recipe === 'titanium_10x') {
      if ((this.state.iron || 0) < 1500) {
        if (window.triggerToast) window.triggerToast("Requires 1,500 Iron Ore!", "error");
        return;
      }
      this.state.iron -= 1500;
      this.state.titanium = (this.state.titanium || 0) + 400;
      this.saveSpaceState();
      if (window.triggerToast) window.triggerToast("🏭 REFINERY SMELTED: 1,500 Iron Ore ➔ +400 Titanium Ore!", "success");
      if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
    } else if (recipe === 'titanium_100x' || recipe === 'titanium_15000') {
      if ((this.state.iron || 0) < 15000) {
        if (window.triggerToast) window.triggerToast("Requires 15,000 Iron Ore for 10x Refinery!", "error");
        return;
      }
      this.state.iron -= 15000;
      this.state.titanium = (this.state.titanium || 0) + 4000;
      this.saveSpaceState();
      if (window.triggerToast) window.triggerToast("🏭 10x REFINERY SMELTED: 15,000 Iron Ore ➔ +4,000 Titanium Ore!", "success");
      if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
    } else if (recipe === 'pgt_ore' || recipe === 'pgtore' || recipe === 'pgt_ore_bulk' || recipe === 'pgtore_bulk') {
      if ((this.state.quantum || 0) < 5000) {
        if (window.triggerToast) window.triggerToast("Requires 5,000 Quantum Crystals to smelt 2 Rare PGT Ore!", "error");
        return;
      }
      this.state.quantum -= 5000;
      this.state.pgtOre = (this.state.pgtOre || 0) + 2;
      this.saveSpaceState();
      if (window.triggerToast) window.triggerToast("🏭 REFINERY SMELTED: 5,000 Quantum Crystals ➔ +2 Rare PGT Ore!", "success");
      if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
    } else if (recipe === 'quantum') {
      if ((this.state.titanium || 0) < 100) {
        if (window.triggerToast) window.triggerToast("Requires 100 Titanium Ore!", "error");
        return;
      }
      this.state.titanium -= 100;
      this.state.quantum = (this.state.quantum || 0) + 30;
      this.saveSpaceState();
      if (window.triggerToast) window.triggerToast("🏭 REFINERY SMELTED: 100 Titanium Ore ➔ +30 Quantum Ore!", "success");
      if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
    } else if (recipe === 'titanium') {
      if ((this.state.iron || 0) < 150) {
        if (window.triggerToast) window.triggerToast("Requires 150 Iron Ore!", "error");
        return;
      }
      this.state.iron -= 150;
      this.state.titanium = (this.state.titanium || 0) + 40;
      this.saveSpaceState();
      if (window.triggerToast) window.triggerToast("🏭 REFINERY SMELTED: 150 Iron Ore ➔ +40 Titanium Ore!", "success");
      if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
    }
  }

  // --- DEEP SPACE ANOMALY SCANNER (NO PGT TOKEN CREATION) ---
  async scanAnomaly() {
    if (this._isScanningAnomaly) return;
    this._isScanningAnomaly = true;
    try {
      const sbClient = this.getSupabaseClient();
    const activePId = window.appState && window.appState.state ? (window.appState.state.playerId || window.appState.state.walletAddress || '') : '';
    const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;

    // 1. Authoritative Server-Side Atomic Scan
    if (sbClient && activePId && isPlayerConnected) {
      try {
        const { data: res, error } = await this.executeRpc('scan_polyspace_anomaly', {
          p_player_id: activePId.toLowerCase()
        });

        if (error || !res || !res.success) {
          const errMsg = (res && res.message) ? res.message : (error ? (error.message || "Scanner error") : "Scan rejected.");
          if (window.triggerToast) window.triggerToast(errMsg, "error");
          if (window.sfx && window.sfx.playError) window.sfx.playError();
          return;
        }

        if (res.space_state && typeof res.space_state === 'object') {
          this.state = { ...this.state, ...res.space_state };
          if (window.appState) {
            window.appState.update({ spaceState: { ...this.state } });
          }
        }
        this.updateUI();

        const toastType = res.reward_type === 'wormhole' ? 'warning' : (res.reward_type === 'resource_shower' ? 'info' : 'success');
        if (window.triggerToast) window.triggerToast(res.message, toastType);
        if (window.sfx && window.sfx.playPowerUp) window.sfx.playPowerUp();
        return;
      } catch (rpcErr) {
        console.warn("[PolySpace scan_polyspace_anomaly RPC Exception, falling back]", rpcErr);
      }
    }

    // 2. Offline / Local Fallback
    await this.syncCloudSpaceState(true);
    this.loadSpaceState();
    const now = Date.now();
    const lastScan = this.state.lastAnomalyScanTime || 0;
    const cooldownMs = 6 * 60 * 60 * 1000; // 6 hours

    if (now - lastScan < cooldownMs) {
      const remainingMs = cooldownMs - (now - lastScan);
      const remainingHrs = (remainingMs / 3600000).toFixed(1);
      if (window.triggerToast) window.triggerToast(`Scanner recharging! Available in ${remainingHrs} hours.`, "error");
      return;
    }

    this.state.lastAnomalyScanTime = now;
    const rand = Math.random();

    if (rand < 0.35) {
      // 🚀 Temporal Wormhole: Cut all active expedition timers by 25%!
      if (this.state.expeditions && this.state.expeditions.length > 0) {
        this.state.expeditions.forEach(exp => {
          const remaining = exp.endTime - now;
          if (remaining > 0) exp.endTime = now + Math.round(remaining * 0.75);
        });
        if (window.triggerToast) window.triggerToast("🌀 ANOMALY DISCOVERED: Temporal Wormhole! Active expedition timers cut by 25%!", "warning");
      } else {
        this.state.iron += 80;
        if (window.triggerToast) window.triggerToast("🌀 ANOMALY DISCOVERED: Magnetic Field Surge! +80 Iron recovered!", "success");
      }

    } else if (rand < 0.65) {
      // 💎 Derelict Ghost Ship Recovered (In-game minerals only)
      this.state.iron += 100;
      this.state.titanium += 40;
      this.state.quantum += 15;
      if (window.triggerToast) window.triggerToast("🛸 ANOMALY DISCOVERED: Derelict Ghost Ship Salvaged! +100 Iron, +40 Tit, & +15 Quant Ore!", "success");

    } else {
      // 🌌 Cosmic Resource Shower
      this.state.iron += 140;
      this.state.titanium += 50;
      if (window.triggerToast) window.triggerToast("🌌 ANOMALY DISCOVERED: Cosmic Resource Shower! +140 Iron & +50 Titanium!", "info");
    }

    this.saveSpaceState();
    if (window.sfx && window.sfx.playPowerUp) window.sfx.playPowerUp();
    } finally {
      this._isScanningAnomaly = false;
      this.updateUI();
    }
  }

  switchFleetLeaderboardMode(mode) {
    this.fleetLbMode = (mode === 'mined' || mode === 'minerals') ? mode : 'power';
    const btnPower = document.getElementById('btn-space-lb-power');
    const btnMined = document.getElementById('btn-space-lb-mined');
    const btnMinerals = document.getElementById('btn-space-lb-minerals');
    const titleEl = document.getElementById('space-lb-title');

    [btnPower, btnMined, btnMinerals].forEach(b => {
      if (!b) return;
      b.style.background = 'transparent';
      b.style.color = 'var(--text-dim)';
      b.style.fontWeight = '700';
    });

    if (this.fleetLbMode === 'power' && btnPower) {
      btnPower.style.background = 'rgba(0,240,255,0.2)';
      btnPower.style.color = '#00f0ff';
      btnPower.style.fontWeight = '800';
      if (titleEl) titleEl.innerText = '🏆 Top Fleet Power Leaderboard';
    } else if (this.fleetLbMode === 'mined' && btnMined) {
      btnMined.style.background = 'rgba(255,215,0,0.2)';
      btnMined.style.color = '#ffd700';
      btnMined.style.fontWeight = '800';
      if (titleEl) titleEl.innerText = '💎 Top PolySpace PGT Earners';
    } else if (this.fleetLbMode === 'minerals' && btnMinerals) {
      btnMinerals.style.background = 'rgba(0,255,136,0.2)';
      btnMinerals.style.color = '#00ff88';
      btnMinerals.style.fontWeight = '800';
      if (titleEl) titleEl.innerText = '🪨 Top PolySpace Mineral Miners';
    }

    if (Array.isArray(this._fleetLbCachedMapped)) {
      this.renderFleetPowerLeaderboard();
    } else {
      this.loadFleetPowerLeaderboard();
    }
  }

  async loadFleetPowerLeaderboard() {
    const listEl = document.getElementById('space-leaderboard-power');
    if (!listEl) return;

    const sbClient = this.getSupabaseClient();

    let rawData = [];
    if (sbClient) {
      try {
        // 1. Try dedicated fast RPC with server-side fleet power ordering (fetch up to 500 to cover miners & user standing)
        const { data: rpcData, error: rpcErr } = await sbClient.rpc('get_fleet_power_leaderboard', { p_limit: 500 });
        if (rpcData && !rpcErr && Array.isArray(rpcData)) {
          rawData = rpcData;
        } else {
          // 2. Direct query fallback for all users with active space_state
          const { data, error } = await sbClient
            .from('users')
            .select('player_id, linked_wallet_address, user_id, username, vip_until, vip_level, equipped_starship, is_banned, space_state')
            .not('space_state', 'is', null)
            .limit(1000);

          if (data && !error) {
            rawData = data;
          } else if (error) {
            console.warn("[Fleet Leaderboard Query Warning]", error);
          }
        }
      } catch (err) {
        console.error("[Fleet Leaderboard Query Exception]", err);
      }
    }

    const activePId = (window.appState && window.appState.state ? (window.appState.state.playerId || '') : '').toLowerCase();
    const activeLinked = (window.appState && window.appState.state ? (window.appState.state.linkedWalletAddress || window.appState.state.walletAddress || '') : '').toLowerCase();
    const activeUName = (window.appState && window.appState.state ? (window.appState.state.username || '') : '').toLowerCase();

    let userFound = false;
    const seenIdentities = new Set();
    const mapped = [];

    rawData.forEach(u => {
      if (u.is_banned === true) return;

      let isUser = false;
      if (window.checkIsUserRow) {
        isUser = window.checkIsUserRow(u);
      }

      // Inline check if checkIsUserRow module function is not yet loaded
      if (!isUser) {
        const uPid = (u.player_id || '').toLowerCase();
        const uLinked = (u.linked_wallet_address || '').toLowerCase();
        const uName = (u.username || '').toLowerCase();
        if (uPid && activePId && uPid === activePId) isUser = true;
        else if (uLinked && activeLinked && uLinked === activeLinked) isUser = true;
        else if (uName && activeUName && uName === activeUName) isUser = true;
      }

      if (isUser) userFound = true;

      const identityKey = (u.user_id || u.player_id || u.linked_wallet_address || u.username || '').toLowerCase();
      if (identityKey && seenIdentities.has(identityKey)) return; // Skip duplicate records
      if (identityKey) seenIdentities.add(identityKey);

      const ss = (u.space_state && typeof u.space_state === 'object') ? u.space_state : {};
      let power = 100;
      if (u.fleet_power !== undefined && u.fleet_power !== null) {
        power = parseInt(u.fleet_power, 10) || 100;
      } else if (ss.fleetPower !== undefined && ss.fleetPower !== null) {
        power = parseInt(ss.fleetPower, 10) || 100;
      }

      let warpLevel = Math.max(1, parseInt(ss.warpLevel, 10) || 1);
      let laserLevel = Math.max(1, parseInt(ss.laserLevel, 10) || 1);
      let cargoLevel = Math.max(1, parseInt(ss.cargoLevel, 10) || 1);
      let shieldLevel = Math.max(1, parseInt(ss.shieldLevel, 10) || 1);
      let turretLevel = Math.max(1, parseInt(ss.turretLevel, 10) || 1);
      let pgtMined = Math.max(0, parseFloat(ss.pgtMinedTotal) || 0);
      let mineralsMined = Math.max(0, parseInt(ss.mineralsMinedTotal, 10) || 0);
      let raidsWon = Math.max(0, parseInt(ss.raidsWon, 10) || 0);

      if (isUser && this.state) {
        if (typeof this.state.fleetPower === 'number') power = Math.max(power, this.state.fleetPower);
        if (typeof this.state.warpLevel === 'number') warpLevel = Math.max(warpLevel, this.state.warpLevel);
        if (typeof this.state.laserLevel === 'number') laserLevel = Math.max(laserLevel, this.state.laserLevel);
        if (typeof this.state.cargoLevel === 'number') cargoLevel = Math.max(cargoLevel, this.state.cargoLevel);
        if (typeof this.state.shieldLevel === 'number') shieldLevel = Math.max(shieldLevel, this.state.shieldLevel);
        if (typeof this.state.turretLevel === 'number') turretLevel = Math.max(turretLevel, this.state.turretLevel);
        if (typeof this.state.pgtMinedTotal === 'number') pgtMined = Math.max(pgtMined, this.state.pgtMinedTotal);
        if (typeof this.state.mineralsMinedTotal === 'number') mineralsMined = Math.max(mineralsMined, this.state.mineralsMinedTotal);
        if (typeof this.state.raidsWon === 'number') raidsWon = Math.max(raidsWon, this.state.raidsWon);
      }

      mapped.push({
        rawUser: u,
        playerId: u.player_id || '',
        power,
        warpLevel,
        laserLevel,
        cargoLevel,
        shieldLevel,
        turretLevel,
        totalModulesLv: warpLevel + laserLevel + cargoLevel + shieldLevel + turretLevel,
        pgtMined,
        mineralsMined,
        raidsWon,
        isUser
      });
    });

    // If active user is playing/logged in and NOT found in DB list, append live local state entry
    if (!userFound && window.appState && window.appState.state && this.state) {
      const uState = window.appState.state;
      const fakeRow = {
        player_id: uState.playerId || uState.walletAddress || '',
        linked_wallet_address: uState.linkedWalletAddress || uState.walletAddress || '',
        username: uState.username || '',
        vip_until: uState.vipUntil || null,
        vip_level: uState.vipLevel || 0,
        equipped_starship: uState.equippedStarship || null
      };
      const warpLevel = Math.max(1, Number(this.state.warpLevel) || 1);
      const laserLevel = Math.max(1, Number(this.state.laserLevel) || 1);
      const cargoLevel = Math.max(1, Number(this.state.cargoLevel) || 1);
      const shieldLevel = Math.max(1, Number(this.state.shieldLevel) || 1);
      const turretLevel = Math.max(1, Number(this.state.turretLevel) || 1);
      mapped.push({
        rawUser: fakeRow,
        playerId: fakeRow.player_id,
        power: typeof this.state.fleetPower === 'number' ? this.state.fleetPower : 100,
        warpLevel,
        laserLevel,
        cargoLevel,
        shieldLevel,
        turretLevel,
        totalModulesLv: warpLevel + laserLevel + cargoLevel + shieldLevel + turretLevel,
        pgtMined: Math.max(0, Number(this.state.pgtMinedTotal) || 0),
        mineralsMined: Math.max(0, parseInt(this.state.mineralsMinedTotal, 10) || 0),
        raidsWon: Math.max(0, Number(this.state.raidsWon) || 0),
        isUser: true
      });
    }

    // Enrich top 15 by power, top 15 by mined PGT & top 15 by minerals (+ active user) with VIP/Starship & ban status
    if (sbClient && mapped.length > 0) {
      try {
        const topByPower = mapped.slice().sort((a, b) => b.power - a.power).slice(0, 15);
        const topByMined = mapped.slice().sort((a, b) => b.pgtMined - a.pgtMined).slice(0, 15);
        const topByMinerals = mapped.slice().sort((a, b) => b.mineralsMined - a.mineralsMined).slice(0, 15);
        const userEntry = mapped.find(m => m.isUser);
        const candidateIds = Array.from(new Set(
          [...topByPower, ...topByMined, ...topByMinerals, ...(userEntry ? [userEntry] : [])]
            .map(m => m.playerId)
            .filter(Boolean)
        ));

        if (candidateIds.length > 0) {
          const { data: metaRows } = await sbClient
            .from('users')
            .select('player_id, vip_until, vip_level, equipped_starship, is_banned')
            .in('player_id', candidateIds);

          if (metaRows && Array.isArray(metaRows)) {
            const metaById = new Map();
            metaRows.forEach(r => {
              if (r.player_id) metaById.set(r.player_id.toLowerCase(), r);
            });
            for (let i = mapped.length - 1; i >= 0; i--) {
              const pidLower = (mapped[i].playerId || '').toLowerCase();
              const meta = pidLower ? metaById.get(pidLower) : null;
              if (meta) {
                if (meta.is_banned === true) {
                  mapped.splice(i, 1);
                  continue;
                }
                mapped[i].rawUser = {
                  ...mapped[i].rawUser,
                  vip_until: meta.vip_until,
                  vip_level: meta.vip_level,
                  equipped_starship: meta.equipped_starship
                };
              }
            }
          }
        }
      } catch (_enrichErr) {}
    }

    this._fleetLbCachedMapped = mapped;
    this.renderFleetPowerLeaderboard();
  }

  renderFleetPowerLeaderboard() {
    const listEl = document.getElementById('space-leaderboard-power');
    if (!listEl) return;

    const mode = (this.fleetLbMode === 'mined' || this.fleetLbMode === 'minerals') ? this.fleetLbMode : 'power';
    const mapped = Array.isArray(this._fleetLbCachedMapped) ? this._fleetLbCachedMapped.slice() : [];

    mapped.sort((a, b) => {
      if (mode === 'mined') {
        if (b.pgtMined !== a.pgtMined) return b.pgtMined - a.pgtMined;
        return b.power - a.power;
      }
      if (mode === 'minerals') {
        if (b.mineralsMined !== a.mineralsMined) return b.mineralsMined - a.mineralsMined;
        return b.pgtMined - a.pgtMined;
      }
      if (b.power !== a.power) return b.power - a.power;
      return b.pgtMined - a.pgtMined;
    });

    const top10 = mapped.slice(0, 10);
    listEl.innerHTML = '';

    if (top10.length === 0) {
      listEl.innerHTML = '<div style="color:var(--text-dim); text-align:center; padding:1rem;">No registered commanders yet. Upgrade your ship to claim #1!</div>';
      return;
    }

    const buildRowHtml = (player, rank, isPinned = false) => {
      const badge = rank === 1 ? '🥇 ' : rank === 2 ? '🥈 ' : rank === 3 ? '🥉 ' : `#${rank} `;
      const u = player.rawUser || {};
      const addr = u.linked_wallet_address || u.player_id || '';
      let nameHtml = '';
      if (window.formatLeaderboardName) {
        nameHtml = window.formatLeaderboardName(u, player.isUser, true);
      } else if (u.username && u.username.trim().length > 0) {
        nameHtml = typeof window.escapeHtml === 'function' ? window.escapeHtml(u.username) : u.username;
      } else if (addr.length >= 10) {
        nameHtml = addr.substring(0, 6) + '...' + addr.substring(addr.length - 4);
      } else {
        nameHtml = addr || 'Commander';
      }

      const minedFormatted = Number(player.pgtMined || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const mineralsFormatted = Number(player.mineralsMined || 0).toLocaleString();

      let primaryStat = '';
      let secondaryStat = '';
      if (mode === 'mined') {
        primaryStat = `<strong style="color:#ffd700; font-size:0.9rem;">💎 ${minedFormatted} PGT</strong>`;
        secondaryStat = `<span style="color:var(--text-muted); font-size:0.71rem; font-weight:700;"><span style="color:var(--color-accent);">⚡ ${player.power.toLocaleString()}</span> &bull; <span style="color:#86efac;">🪨 ${mineralsFormatted}</span></span>`;
      } else if (mode === 'minerals') {
        primaryStat = `<strong style="color:#00ff88; font-size:0.9rem;">🪨 ${mineralsFormatted} Minerals</strong>`;
        secondaryStat = `<span style="color:var(--text-muted); font-size:0.71rem; font-weight:700;"><span style="color:#ffd700;">💎 ${minedFormatted} PGT</span> &bull; <span style="color:var(--color-accent);">⚡ ${player.power.toLocaleString()}</span></span>`;
      } else {
        primaryStat = `<strong style="color:var(--color-accent); font-size:0.9rem;">⚡ ${player.power.toLocaleString()} Power</strong>`;
        secondaryStat = `<span style="color:var(--text-muted); font-size:0.71rem; font-weight:700;"><span style="color:#ffd700;">💎 ${minedFormatted} PGT</span> &bull; <span style="color:#86efac;">🪨 ${mineralsFormatted}</span></span>`;
      }

      const row = document.createElement('div');
      const podiumBorder = rank === 1 ? 'rgba(255, 215, 0, 0.5)' : rank === 2 ? 'rgba(192, 192, 192, 0.4)' : rank === 3 ? 'rgba(205, 127, 50, 0.4)' : 'rgba(255,255,255,0.06)';
      row.style.cssText = `
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 0.6rem;
        padding: 0.52rem 0.75rem;
        background: ${player.isUser ? 'rgba(0, 240, 255, 0.12)' : (rank <= 3 ? 'rgba(255, 255, 255, 0.045)' : 'rgba(255, 255, 255, 0.025)')};
        border: 1px solid ${player.isUser ? 'var(--color-accent)' : podiumBorder};
        border-radius: 8px;
        font-size: 0.84rem;
        flex-wrap: wrap;
        ${isPinned ? 'opacity: 0.95;' : ''}
      `;

      row.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 0.3rem; min-width: 170px; flex: 1 1 200px;">
          <div style="line-height: 1.35;">
            <span style="font-weight: 800; margin-right: 4px;">${badge}</span>${nameHtml}${player.isUser ? ' <span style="color:var(--color-accent); font-size:0.74rem; font-weight:800;">(You)</span>' : ''}
          </div>
          <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 0.3rem;">
            <span title="Warp Drive Level" style="font-size: 0.68rem; font-weight: 700; padding: 1px 6px; border-radius: 4px; background: rgba(0,240,255,0.1); border: 1px solid rgba(0,240,255,0.28); color: #67e8f9;">🚀 W${player.warpLevel}</span>
            <span title="Mining Laser Level" style="font-size: 0.68rem; font-weight: 700; padding: 1px 6px; border-radius: 4px; background: rgba(255,153,0,0.1); border: 1px solid rgba(255,153,0,0.3); color: #fdba74;">🔫 L${player.laserLevel}</span>
            <span title="Quantum Cargo Level" style="font-size: 0.68rem; font-weight: 700; padding: 1px 6px; border-radius: 4px; background: rgba(0,255,136,0.1); border: 1px solid rgba(0,255,136,0.28); color: #86efac;">📦 C${player.cargoLevel}</span>
            <span title="Quantum Shield Level" style="font-size: 0.68rem; font-weight: 700; padding: 1px 6px; border-radius: 4px; background: rgba(56,189,248,0.12); border: 1px solid rgba(56,189,248,0.32); color: #38bdf8;">🛡️ S${player.shieldLevel || 1}</span>
            <span title="Plasma Turrets Level" style="font-size: 0.68rem; font-weight: 700; padding: 1px 6px; border-radius: 4px; background: rgba(255,77,121,0.12); border: 1px solid rgba(255,77,121,0.32); color: #ff4d79;">☄️ T${player.turretLevel || 1}</span>
          </div>
        </div>
        <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 2px; white-space: nowrap;">
          ${primaryStat}
          ${secondaryStat}
        </div>
      `;
      return row;
    };

    top10.forEach((player, idx) => {
      listEl.appendChild(buildRowHtml(player, idx + 1, false));
    });

    // Pin connected user's standing if they are outside the Top 10
    const userIdx = mapped.findIndex(p => p.isUser);
    if (userIdx >= 10) {
      const sep = document.createElement('div');
      sep.style.cssText = 'font-size: 0.72rem; font-weight: 800; color: var(--color-accent); letter-spacing: 0.5px; margin-top: 0.45rem; padding-top: 0.45rem; border-top: 1px dashed rgba(0,240,255,0.25);';
      sep.innerText = '⚡ YOUR STANDING';
      listEl.appendChild(sep);
      listEl.appendChild(buildRowHtml(mapped[userIdx], userIdx + 1, true));
    }
  }

  // --- WEEKLY COSMIC WORLD BOSS RAID (QUANTUM LEVIATHAN) ---
  async attackWorldBoss(strikeMode = 1) {
    if (this._isStrikingWorldBoss) return;
    await this.syncCloudSpaceState(true);
    this.loadSpaceState();
    const availableCrystals = Math.floor(this.state.quantum || 0);

    let strikes = 1;
    if (strikeMode === 'max') {
      strikes = Math.floor(availableCrystals / 1000);
      if (strikes < 1) {
        if (window.triggerToast) window.triggerToast("Requires at least 1,000 Quantum Crystals to strike the Boss!", "error");
        return;
      }
    } else {
      strikes = parseInt(strikeMode, 10) || 1;
      if (availableCrystals < strikes * 1000) {
        if (window.triggerToast) window.triggerToast(`Requires ${(strikes * 1000).toLocaleString()} Quantum Crystals to strike!`, "error");
        return;
      }
    }

    const totalCost = strikes * 1000;

    // Lock button during strike execution to prevent double/triple deduction race conditions
    this._isStrikingWorldBoss = true;
    const singleBtn = document.getElementById('btn-boss-attack-single');
    const multiBtn = document.getElementById('btn-boss-attack-10x') || document.getElementById('btn-boss-attack-max');
    if (singleBtn) { singleBtn.disabled = true; singleBtn.style.opacity = '0.6'; }
    if (multiBtn) { multiBtn.disabled = true; multiBtn.style.opacity = '0.6'; }

    const unlockStrikeButtons = () => {
      this._isStrikingWorldBoss = false;
      if (singleBtn) { singleBtn.disabled = false; singleBtn.style.opacity = '1'; }
      if (multiBtn) { multiBtn.disabled = false; multiBtn.style.opacity = '1'; }
    };

    if (window.sfx && window.sfx.playLaser) window.sfx.playLaser();

    // 1. BACKGROUND ATOMIC RPC EXECUTION (Server calculates damage & deducts crystals deterministically)
    const sbClient = this.getSupabaseClient();
    const activePId = window.appState && window.appState.state ? (window.appState.state.playerId || window.appState.state.walletAddress || '') : '';

    if (activePId && sbClient) {
      this.executeRpc('strike_world_boss', {
        p_player_id: activePId.toLowerCase(),
        p_crystals_cost: totalCost
      }).then(({ data: res, error }) => {
        if (error || !res || !res.success) {
          unlockStrikeButtons();
          const errMsg = (res && res.message) ? res.message : (error ? (error.message || "Database error") : "Strike rejected.");
          if (window.triggerToast) window.triggerToast(errMsg, "error");
          if (window.sfx && window.sfx.playError) window.sfx.playError();
          return;
        }

        const sDmg = Number(res.strike_damage || 0);
        const sCrits = Number(res.critical_hits || 0);

        if (window.sfx) {
          if (sCrits > 0 && window.sfx.playPowerUp) window.sfx.playPowerUp();
          else if (window.sfx.playSuccess) window.sfx.playSuccess();
        }

        const critText = sCrits > 0 ? ` (🔥 ${sCrits} CRITICAL!)` : '';
        const hitPrefix = strikes > 1 ? `💥 BARRAGE HIT (${strikes}x)!` : '💥 STRIKE HIT!';
        if (window.triggerToast) {
          window.triggerToast(`${hitPrefix} Dealt ${sDmg.toLocaleString()} DMG to Quantum Leviathan${critText}!`, "success");
        }

        // Apply authoritative server numbers
        if (res.remaining_quantum !== undefined) {
          this.state.quantum = Number(res.remaining_quantum);
        }
        if (res.player_weekly_damage !== undefined) {
          this.state.bossDamageWeekly = Number(res.player_weekly_damage);
        }
        if (res.player_attacks_count !== undefined) {
          this.state.bossAttacksCount = Number(res.player_attacks_count);
        }
        if (window.appState && window.appState.state && window.appState.state.spaceState) {
          window.appState.state.spaceState.quantum = this.state.quantum;
          if (typeof window.appState.save === 'function') {
            window.appState.save();
          }
        }
        try {
          localStorage.setItem('polyspace_state', JSON.stringify(this.state));
        } catch (e) {}
        this.updateUI();
        this.renderWorldBossStats(res);
        this.loadWorldBossLeaderboard();
        unlockStrikeButtons();
      }).catch(err => {
        console.warn("strike_world_boss background sync error:", err);
        unlockStrikeButtons();
      });
    } else {
      unlockStrikeButtons();
      if (window.triggerToast) window.triggerToast("World Boss strikes require an active connection to PolyGame network.", "error");
    }
  }

  renderWorldBossStats(data) {
    if (!data) return;
    const levelBadge = document.getElementById('boss-level-badge');
    const hpText = document.getElementById('boss-hp-text');
    const hpBar = document.getElementById('boss-hp-bar');
    const poolText = document.getElementById('boss-weekly-pool-text');
    const playerDmg = document.getElementById('boss-player-damage');
    const playerShare = document.getElementById('boss-player-share');
    const statusBanner = document.getElementById('boss-status-banner');
    const statusText = document.getElementById('boss-status-text');

    const bossLvl = Math.max(1, parseInt(data.boss_level || 1, 10));
    const curHp = Math.max(0, data.boss_current_hp || 0);
    const maxHp = Math.max(1, data.boss_max_hp || 5000000);
    const isSlain = curHp <= 0;
    const pct = Math.min(100, Math.max(0, (curHp / maxHp) * 100));

    if (levelBadge) levelBadge.innerText = `LVL ${bossLvl}`;
    if (hpBar) hpBar.style.width = `${pct}%`;

    if (isSlain) {
      if (hpText) hpText.innerHTML = `<span style="color:#00ff66; font-weight:800;">💀 SLAIN (0 / ${maxHp.toLocaleString()} HP)</span>`;
      if (statusBanner) statusBanner.style.background = 'rgba(0, 255, 102, 0.12)';
      if (statusBanner) statusBanner.style.borderColor = 'rgba(0, 255, 102, 0.4)';
      if (statusText) statusText.innerHTML = `🎉 <strong style="color:#00ff66;">VICTORY!</strong> Leviathan defeated! 100% PGT Pool will be distributed on Sunday Reset & Leviathan will ascend to <strong>LVL ${bossLvl + 1}</strong> (+50% HP, +20% Pool). Keep striking to raise your share!`;
    } else {
      if (hpText) hpText.innerText = `${curHp.toLocaleString()} / ${maxHp.toLocaleString()} HP (${pct.toFixed(1)}%)`;
      if (statusBanner) statusBanner.style.background = 'rgba(255, 0, 119, 0.08)';
      if (statusBanner) statusBanner.style.borderColor = 'rgba(255, 0, 119, 0.3)';
      if (statusText) statusText.innerHTML = `⚔️ Reduce HP to 0 for 100% PGT Pool (+50% HP & +20% Pool at LVL ${bossLvl + 1}). If Boss survives Sunday reset, 25% pool is distributed to hunters & resets to LVL 1.`;
    }

    if (poolText && data.weekly_pool_pgt) poolText.innerText = `${Number(data.weekly_pool_pgt).toLocaleString()} PGT`;
    if (playerDmg && data.player_weekly_damage !== undefined) playerDmg.innerText = Number(data.player_weekly_damage).toLocaleString();
    if (playerShare && data.estimated_pgt_payout !== undefined) {
      const estPgt = Number(data.estimated_pgt_payout);
      const minPgt = estPgt * 0.25;
      const lockLabel = isSlain ? '🔓 <span style="color:#00ff66; font-size:0.7rem;">100% UNLOCKED</span>' : `🔒 <span style="color:#ffb703; font-size:0.7rem;">MIN ${minPgt.toFixed(2)} PGT (25%)</span>`;
      playerShare.innerHTML = `${estPgt.toFixed(2)} PGT (${Number(data.estimated_share_pct || 0).toFixed(1)}%) ${lockLabel}`;
    }
    if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance && typeof window.PolySpaceGalaxy.instance.syncWorldBossState === 'function') {
      window.PolySpaceGalaxy.instance.syncWorldBossState(data);
    }
  }

  async loadWorldBossLeaderboard() {
    const listEl = document.getElementById('boss-top-hunters');
    const levelBadge = document.getElementById('boss-level-badge');
    const recordText = document.getElementById('boss-record-text');
    const recordDate = document.getElementById('boss-record-date');
    const hpText = document.getElementById('boss-hp-text');
    const hpBar = document.getElementById('boss-hp-bar');
    const poolText = document.getElementById('boss-weekly-pool-text');
    const playerDmgEl = document.getElementById('boss-player-damage');
    const playerShareEl = document.getElementById('boss-player-share');
    const statusBanner = document.getElementById('boss-status-banner');
    const statusText = document.getElementById('boss-status-text');

    const sbClient = this.getSupabaseClient();
    if (!sbClient) return;

    try {
      // 1. Fetch Global Settings for Boss Level, HP and Weekly Pool
      const { data: gsData } = await sbClient
        .from('global_settings')
        .select('boss_level, boss_current_hp, boss_max_hp, game_payout_settings')
        .eq('id', 1)
        .single();

      let bossLvl = 1;
      let curHp = 5000000;
      let maxHp = 5000000;
      let bossPool = 10000;

      if (gsData) {
        bossLvl = Math.max(1, parseInt(gsData.boss_level || 1, 10));
        curHp = gsData.boss_current_hp !== undefined && gsData.boss_current_hp !== null ? Number(gsData.boss_current_hp) : 5000000;
        maxHp = gsData.boss_max_hp !== undefined && gsData.boss_max_hp !== null ? Number(gsData.boss_max_hp) : 5000000;
        
        // Base scaled pool formula: 10,000 * 1.20^(level - 1)
        const dynamicScaledPool = Math.round(10000 * Math.pow(1.20, bossLvl - 1));
        const configuredPool = (gsData.game_payout_settings && gsData.game_payout_settings.boss && gsData.game_payout_settings.boss.weekly_pool_pgt !== undefined)
          ? Number(gsData.game_payout_settings.boss.weekly_pool_pgt)
          : null;

        // If explicitly set to 0, weekly pool is paused (0 PGT).
        // If boss has leveled up (> 1) and configured pool is un-scaled (<= 10,000), use the true scaled pool.
        if (configuredPool === 0) {
          bossPool = 0;
        } else if (configuredPool !== null && configuredPool > dynamicScaledPool) {
          bossPool = configuredPool;
        } else {
          bossPool = dynamicScaledPool;
        }
      }

      const isSlain = curHp <= 0;
      const hpPct = Math.min(100, Math.max(0, (curHp / maxHp) * 100));

      if (levelBadge) levelBadge.innerText = `LVL ${bossLvl}`;
      if (hpBar) hpBar.style.width = `${hpPct}%`;
      if (poolText) poolText.innerText = `${bossPool.toLocaleString()} PGT`;

      if (isSlain) {
        if (hpText) hpText.innerHTML = `<span style="color:#00ff66; font-weight:800;">💀 SLAIN (0 / ${maxHp.toLocaleString()} HP)</span>`;
        if (statusBanner) statusBanner.style.background = 'rgba(0, 255, 102, 0.12)';
        if (statusBanner) statusBanner.style.borderColor = 'rgba(0, 255, 102, 0.4)';
        if (statusText) statusText.innerHTML = `🎉 <strong style="color:#00ff66;">VICTORY!</strong> Leviathan defeated! 100% PGT Pool will be distributed on Sunday Reset & Leviathan will ascend to <strong>LVL ${bossLvl + 1}</strong> (+50% HP, +20% Pool). Keep striking to raise your share!`;
      } else {
        if (hpText) hpText.innerText = `${curHp.toLocaleString()} / ${maxHp.toLocaleString()} HP (${hpPct.toFixed(1)}%)`;
        if (statusBanner) statusBanner.style.background = 'rgba(255, 0, 119, 0.08)';
        if (statusBanner) statusBanner.style.borderColor = 'rgba(255, 0, 119, 0.3)';
        if (statusText) statusText.innerHTML = `⚔️ Reduce HP to 0 for 100% PGT Pool (+50% HP & +20% Pool at LVL ${bossLvl + 1}). If Boss survives Sunday reset, 25% pool is distributed to hunters & resets to LVL 1.`;
      }

      // 2. Fetch Top Boss Hunters
      const { data: huntersData } = await sbClient
        .from('users')
        .select('player_id, linked_wallet_address, username, boss_weekly_damage')
        .gt('boss_weekly_damage', 0)
        .order('boss_weekly_damage', { ascending: false })
        .limit(10);

      const activePId = (window.appState && window.appState.state ? (window.appState.state.playerId || '') : '').toLowerCase();
      const activeLinked = (window.appState && window.appState.state ? (window.appState.state.linkedWalletAddress || window.appState.state.walletAddress || '') : '').toLowerCase();

      let totalServerDamage = 0;
      let myWeeklyDamage = this.state.bossDamageWeekly || 0;

      if (huntersData && huntersData.length > 0) {
        huntersData.forEach(h => {
          const dmg = Number(h.boss_weekly_damage || 0);
          totalServerDamage += dmg;
          const hPid = (h.player_id || '').toLowerCase();
          const hLinked = (h.linked_wallet_address || '').toLowerCase();
          if ((hPid && hPid === activePId) || (hLinked && hLinked === activeLinked)) {
            myWeeklyDamage = dmg;
          }
        });

        if (listEl) {
          listEl.innerHTML = '';
          const top5 = huntersData.slice(0, 5);
          top5.forEach((h, idx) => {
            const rankIcon = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`;
            const name = h.username ? h.username : (h.linked_wallet_address ? `${h.linked_wallet_address.substring(0, 6)}...` : (h.player_id ? `${h.player_id.substring(0, 6)}...` : 'Commander'));
            const dmgVal = Number(h.boss_weekly_damage || 0);
            const share = totalServerDamage > 0 ? ((dmgVal / totalServerDamage) * bossPool).toFixed(1) : '0';

            const item = document.createElement('div');
            item.style.display = 'flex';
            item.style.justifyContent = 'space-between';
            item.innerHTML = `
              <span>${rankIcon} <strong>${name}</strong></span>
              <span style="color:#ff2d78; font-weight:700;">${dmgVal.toLocaleString()} DMG <span style="color:#ffd700; font-size:0.7rem;">(~${share} PGT)</span></span>
            `;
            listEl.appendChild(item);
          });
        }
      } else {
        if (listEl) {
          listEl.innerHTML = `
            <div>1. — (0 DMG)</div>
            <div>2. — (0 DMG)</div>
            <div>3. — (0 DMG)</div>
            <div>4. — (0 DMG)</div>
            <div>5. — (0 DMG)</div>
          `;
        }
      }

      if (playerDmgEl) playerDmgEl.innerText = myWeeklyDamage.toLocaleString();
      this.state.bossDamageWeekly = myWeeklyDamage;
      if (playerShareEl) {
        const myPct = totalServerDamage > 0 ? (myWeeklyDamage / totalServerDamage) * 100 : 0;
        const myPgt = totalServerDamage > 0 ? (myWeeklyDamage / totalServerDamage) * bossPool : 0;
        const myGuaranteedPgt = myPgt * 0.25;
        const lockLabel = isSlain ? '🔓 <span style="color:#00ff66; font-size:0.7rem;">100% UNLOCKED</span>' : `🔒 <span style="color:#ffb703; font-size:0.7rem;">MIN ${myGuaranteedPgt.toFixed(2)} PGT (25%)</span>`;
        playerShareEl.innerHTML = `${myPgt.toFixed(2)} PGT (${myPct.toFixed(1)}%) ${lockLabel}`;
      }

      // 3. Fetch All-Time Record Slaying from boss_reset_history (cached in memory for 5 mins)
      if (recordText && recordDate) {
        if (!this._cachedBossRecord || (Date.now() - (this._cachedBossRecordTime || 0) > 300000)) {
          try {
            const { data: recData } = await sbClient
              .from('boss_reset_history')
              .select('boss_level, total_damage, distributed_total, hunters_count, week_label')
              .eq('slain', true)
              .order('boss_level', { ascending: false })
              .limit(1);

            if (recData && recData.length > 0) {
              this._cachedBossRecord = recData[0];
              this._cachedBossRecordTime = Date.now();
            }
          } catch (e) {
            // Graceful fallback to cached/static record
          }
        }

        if (this._cachedBossRecord) {
          const r = this._cachedBossRecord;
          const rLvl = r.boss_level || 8;
          const rDmg = Number(r.total_damage || 0);
          const rPool = Number(r.distributed_total || 0);
          const rHunters = r.hunters_count || 1;
          const dmgStr = rDmg >= 1000000 ? `${(rDmg / 1000000).toFixed(1)}M` : rDmg.toLocaleString();

          const recordBanner = document.getElementById('boss-record-banner');
          // If the current week's boss is slain AND exceeds the all-time record level
          if (isSlain && bossLvl >= rLvl) {
            if (recordBanner) {
              recordBanner.style.background = 'linear-gradient(90deg, rgba(0, 255, 102, 0.2) 0%, rgba(255, 215, 0, 0.15) 100%)';
              recordBanner.style.borderColor = '#00ff66';
            }
            recordText.innerHTML = `🔥 <span style="background:#00ff66; color:#000; font-weight:900; padding:1px 5px; border-radius:3px; font-size:0.65rem; margin-right:4px;">NEW RECORD</span> <strong style="color: #00ff66;">LVL ${bossLvl} DEFEATED!</strong> (Ascending to LVL ${bossLvl + 1})`;
            recordDate.innerHTML = `<span style="color:#00ff66; font-weight:800;">🎉 HISTORIC KILL</span>`;
          } else {
            if (recordBanner) {
              recordBanner.style.background = 'linear-gradient(90deg, rgba(255, 215, 0, 0.12) 0%, rgba(255, 0, 119, 0.08) 100%)';
              recordBanner.style.borderColor = 'rgba(255, 215, 0, 0.35)';
            }
            recordText.innerHTML = `All-Time Record: <strong style="color: #fff;">LVL ${rLvl} Slain</strong> (${dmgStr} DMG • ${rPool.toLocaleString()} PGT)`;
            recordDate.innerText = `${rHunters} Hunters`;
          }
        }
      }

    } catch (err) {
      console.warn("loadWorldBossLeaderboard error:", err);
    }
  }

  // ==========================================================================
  // PILLAR 5: PROCEDURAL SHIP EVOLUTION & HULL UPGRADES
  // ==========================================================================
  drawFlagshipSprite(cx, cy, flameLen) {
    const warpLvl = Math.max(1, parseInt(this.state.warpLevel, 10) || 1);
    const laserLvl = Math.max(1, parseInt(this.state.laserLevel, 10) || 1);
    const cargoLvl = Math.max(1, parseInt(this.state.cargoLevel, 10) || 1);
    const avgLevel = Math.round((warpLvl + laserLvl + cargoLvl) / 3);

    let tier = 1;
    let shipClass = 'Scout Shuttle';
    let tierColor = '#00f0ff';
    if (avgLevel >= 40) {
      tier = 5;
      shipClass = 'Singularity Titan';
      tierColor = '#ec4899';
    } else if (avgLevel >= 30) {
      tier = 4;
      shipClass = 'Apex Dreadnought';
      tierColor = '#ff0055';
    } else if (avgLevel >= 20) {
      tier = 3;
      shipClass = 'Void Battlecruiser';
      tierColor = '#ffd700';
    } else if (avgLevel >= 10) {
      tier = 2;
      shipClass = 'Plasma Frigate';
      tierColor = '#bd00ff';
    } else {
      tier = 1;
      shipClass = 'Scout Shuttle';
      tierColor = '#00f0ff';
    }

    // Dynamic Thruster Flame Gradient based on Warp Level
    let flameGrad;
    if (warpLvl >= 40) {
      const hue = (Date.now() / 20) % 360;
      flameGrad = this.ctx.createLinearGradient(cx, cy + 30, cx, cy + 30 + flameLen * 1.3);
      flameGrad.addColorStop(0, '#ffffff');
      flameGrad.addColorStop(0.3, `hsl(${hue}, 100%, 70%)`);
      flameGrad.addColorStop(0.7, `hsl(${(hue + 60) % 360}, 100%, 55%)`);
      flameGrad.addColorStop(1, 'rgba(0,0,0,0)');
    } else if (warpLvl >= 30) {
      flameGrad = this.ctx.createLinearGradient(cx, cy + 30, cx, cy + 30 + flameLen * 1.2);
      flameGrad.addColorStop(0, '#ffffff');
      flameGrad.addColorStop(0.2, '#ff0055');
      flameGrad.addColorStop(0.7, '#880022');
      flameGrad.addColorStop(1, 'rgba(255, 0, 85, 0)');
    } else if (warpLvl >= 20) {
      flameGrad = this.ctx.createLinearGradient(cx, cy + 30, cx, cy + 30 + flameLen * 1.1);
      flameGrad.addColorStop(0, '#ffffff');
      flameGrad.addColorStop(0.3, '#ffd700');
      flameGrad.addColorStop(0.7, '#ff6600');
      flameGrad.addColorStop(1, 'rgba(255, 100, 0, 0)');
    } else if (warpLvl >= 10) {
      flameGrad = this.ctx.createLinearGradient(cx, cy + 30, cx, cy + 30 + flameLen);
      flameGrad.addColorStop(0, '#ffffff');
      flameGrad.addColorStop(0.3, '#bd00ff');
      flameGrad.addColorStop(0.7, '#6600cc');
      flameGrad.addColorStop(1, 'rgba(189, 0, 255, 0)');
    } else {
      flameGrad = this.ctx.createLinearGradient(cx, cy + 30, cx, cy + 30 + flameLen);
      flameGrad.addColorStop(0, '#ffffff');
      flameGrad.addColorStop(0.4, '#00f0ff');
      flameGrad.addColorStop(0.8, '#0066ff');
      flameGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
    }

    // --- PROCEDURAL RENDERING BY TIER ---
    if (tier === 1) {
      // TIER 1: SCOUT SHUTTLE (Fast, needle hull, single ion trail)
      this.ctx.fillStyle = flameGrad;
      this.ctx.beginPath();
      this.ctx.moveTo(cx - 7, cy + 32);
      this.ctx.lineTo(cx, cy + 32 + flameLen * 0.9);
      this.ctx.lineTo(cx + 7, cy + 32);
      this.ctx.closePath();
      this.ctx.fill();

      // Delta Wings
      this.ctx.fillStyle = '#082f49';
      this.ctx.strokeStyle = '#0284c7';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - 10);
      this.ctx.lineTo(cx - 45, cy + 24);
      this.ctx.lineTo(cx - 36, cy + 32);
      this.ctx.lineTo(cx - 10, cy + 22);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - 10);
      this.ctx.lineTo(cx + 45, cy + 24);
      this.ctx.lineTo(cx + 36, cy + 32);
      this.ctx.lineTo(cx + 10, cy + 22);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Slim Aerodynamic Fuselage
      const hullGrad = this.ctx.createLinearGradient(cx - 12, cy, cx + 12, cy);
      hullGrad.addColorStop(0, '#0c1b33');
      hullGrad.addColorStop(0.5, '#1e3a8a');
      hullGrad.addColorStop(1, '#0c1b33');
      this.ctx.fillStyle = hullGrad;
      this.ctx.strokeStyle = '#00f0ff';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - 48);
      this.ctx.lineTo(cx + 13, cy + 18);
      this.ctx.lineTo(cx + 7, cy + 32);
      this.ctx.lineTo(cx - 7, cy + 32);
      this.ctx.lineTo(cx - 13, cy + 18);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Forward Nose Needle
      this.ctx.strokeStyle = '#38bdf8';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - 48);
      this.ctx.lineTo(cx, cy - 58);
      this.ctx.stroke();

      // Canopy
      this.ctx.fillStyle = '#00ffff';
      this.ctx.beginPath();
      this.ctx.ellipse(cx, cy - 18, 4, 10, 0, 0, Math.PI * 2);
      this.ctx.fill();

    } else if (tier === 2) {
      // TIER 2: PLASMA FRIGATE (Reinforced delta wings, twin side thrusters, dual wing cannons)
      this.ctx.fillStyle = flameGrad;
      this.ctx.beginPath();
      this.ctx.moveTo(cx - 9, cy + 34);
      this.ctx.lineTo(cx, cy + 34 + flameLen);
      this.ctx.lineTo(cx + 9, cy + 34);
      this.ctx.closePath();
      this.ctx.fill();

      // Side Thrusters on Wingtips
      const sideFlame = flameLen * 0.65;
      this.ctx.fillRect(cx - 58, cy + 36, 4, sideFlame);
      this.ctx.fillRect(cx + 54, cy + 36, 4, sideFlame);

      // Swept Reinforced Wings
      this.ctx.fillStyle = '#1e1b4b';
      this.ctx.strokeStyle = '#818cf8';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(cx - 12, cy - 12);
      this.ctx.lineTo(cx - 65, cy + 22);
      this.ctx.lineTo(cx - 54, cy + 36);
      this.ctx.lineTo(cx - 14, cy + 24);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.moveTo(cx + 12, cy - 12);
      this.ctx.lineTo(cx + 65, cy + 22);
      this.ctx.lineTo(cx + 54, cy + 36);
      this.ctx.lineTo(cx + 14, cy + 24);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Wing Cannons
      this.ctx.fillStyle = '#bd00ff';
      this.ctx.shadowBlur = 6;
      this.ctx.shadowColor = '#bd00ff';
      this.ctx.fillRect(cx - 66, cy + 8, 3, 14);
      this.ctx.fillRect(cx + 63, cy + 8, 3, 14);
      this.ctx.shadowBlur = 0;

      // Fuselage Body
      const hullGrad = this.ctx.createLinearGradient(cx - 16, cy, cx + 16, cy);
      hullGrad.addColorStop(0, '#13112c');
      hullGrad.addColorStop(0.5, '#312e81');
      hullGrad.addColorStop(1, '#13112c');
      this.ctx.fillStyle = hullGrad;
      this.ctx.strokeStyle = '#a855f7';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - 54);
      this.ctx.lineTo(cx + 17, cy + 20);
      this.ctx.lineTo(cx + 9, cy + 34);
      this.ctx.lineTo(cx - 9, cy + 34);
      this.ctx.lineTo(cx - 17, cy + 20);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Cockpit
      this.ctx.fillStyle = '#00ffff';
      this.ctx.beginPath();
      this.ctx.ellipse(cx, cy - 20, 5, 12, 0, 0, Math.PI * 2);
      this.ctx.fill();

    } else if (tier === 3) {
      // TIER 3: VOID BATTLECRUISER (Heavy armor, shield aura, triple thrusters)
      const shieldPulse = 0.15 + Math.sin(Date.now() / 400) * 0.08;
      this.ctx.strokeStyle = `rgba(255, 215, 0, ${shieldPulse})`;
      this.ctx.fillStyle = `rgba(0, 240, 255, ${shieldPulse * 0.4})`;
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.ellipse(cx, cy - 2, 75, 65, 0, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();

      // Triple Thruster Exhaust
      this.ctx.fillStyle = flameGrad;
      this.ctx.beginPath();
      this.ctx.moveTo(cx - 10, cy + 36);
      this.ctx.lineTo(cx, cy + 36 + flameLen * 1.1);
      this.ctx.lineTo(cx + 10, cy + 36);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.fillRect(cx - 32, cy + 38, 6, flameLen * 0.7);
      this.ctx.fillRect(cx + 26, cy + 38, 6, flameLen * 0.7);

      // Heavy Armored Chevron Wings
      this.ctx.fillStyle = '#1e293b';
      this.ctx.strokeStyle = '#ffd700';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(cx - 16, cy - 14);
      this.ctx.lineTo(cx - 78, cy + 24);
      this.ctx.lineTo(cx - 62, cy + 42);
      this.ctx.lineTo(cx - 20, cy + 24);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.moveTo(cx + 16, cy - 14);
      this.ctx.lineTo(cx + 78, cy + 24);
      this.ctx.lineTo(cx + 62, cy + 42);
      this.ctx.lineTo(cx + 20, cy + 24);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Dorsal Armor Plating Plates
      this.ctx.fillStyle = '#0f172a';
      this.ctx.fillRect(cx - 50, cy + 14, 18, 12);
      this.ctx.fillRect(cx + 32, cy + 14, 18, 12);

      // Wing Turret Pods
      this.ctx.fillStyle = '#ffd700';
      this.ctx.beginPath();
      this.ctx.arc(cx - 41, cy + 20, 4, 0, Math.PI * 2);
      this.ctx.arc(cx + 41, cy + 20, 4, 0, Math.PI * 2);
      this.ctx.fill();

      // Fuselage Body
      const hullGrad = this.ctx.createLinearGradient(cx - 20, cy, cx + 20, cy);
      hullGrad.addColorStop(0, '#09152a');
      hullGrad.addColorStop(0.5, '#1e3a8a');
      hullGrad.addColorStop(1, '#09152a');
      this.ctx.fillStyle = hullGrad;
      this.ctx.strokeStyle = '#ffd700';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - 58);
      this.ctx.lineTo(cx + 20, cy + 20);
      this.ctx.lineTo(cx + 10, cy + 36);
      this.ctx.lineTo(cx - 10, cy + 36);
      this.ctx.lineTo(cx - 20, cy + 20);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Glowing Reactor Core
      this.ctx.fillStyle = '#ffd700';
      this.ctx.shadowBlur = 12;
      this.ctx.shadowColor = '#ffd700';
      this.ctx.beginPath();
      this.ctx.arc(cx, cy + 12, 6, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.shadowBlur = 0;

      // Canopy
      this.ctx.fillStyle = '#00ffff';
      this.ctx.beginPath();
      this.ctx.ellipse(cx, cy - 22, 6, 14, 0, 0, Math.PI * 2);
      this.ctx.fill();

    } else if (tier === 4) {
      // TIER 4: APEX DREADNOUGHT (Triple hull outriggers, quad heavy thrusters, 2 orbiting escort drones)
      const droneTime = Date.now() / 900;
      for (let d = 0; d < 2; d++) {
        const angle = droneTime + d * Math.PI;
        const dx = cx + Math.cos(angle) * 82;
        const dy = cy + Math.sin(angle) * 38;

        this.ctx.strokeStyle = 'rgba(255, 0, 85, 0.25)';
        this.ctx.lineWidth = 1;
        this.ctx.setLineDash([2, 4]);
        this.ctx.beginPath();
        this.ctx.moveTo(cx, cy);
        this.ctx.lineTo(dx, dy);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        this.ctx.fillStyle = '#ff0055';
        this.ctx.shadowBlur = 8;
        this.ctx.shadowColor = '#ff0055';
        this.ctx.beginPath();
        this.ctx.moveTo(dx, dy - 6);
        this.ctx.lineTo(dx + 5, dy);
        this.ctx.lineTo(dx, dy + 6);
        this.ctx.lineTo(dx - 5, dy);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.shadowBlur = 0;

        this.ctx.fillStyle = '#00ffff';
        this.ctx.fillRect(dx - 1.5, dy + 6, 3, 5);
      }

      // Quad Heavy Thruster Flames
      this.ctx.fillStyle = flameGrad;
      this.ctx.fillRect(cx - 28, cy + 38, 8, flameLen * 0.9);
      this.ctx.fillRect(cx - 10, cy + 40, 7, flameLen * 1.15);
      this.ctx.fillRect(cx + 3, cy + 40, 7, flameLen * 1.15);
      this.ctx.fillRect(cx + 20, cy + 38, 8, flameLen * 0.9);

      // Flanking Outrigger Sponsons
      const sponsonGrad = this.ctx.createLinearGradient(cx - 50, cy, cx - 20, cy);
      sponsonGrad.addColorStop(0, '#1c0512');
      sponsonGrad.addColorStop(0.5, '#450a1d');
      sponsonGrad.addColorStop(1, '#1c0512');

      this.ctx.fillStyle = sponsonGrad;
      this.ctx.strokeStyle = '#ff0055';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(cx - 36, cy - 35);
      this.ctx.lineTo(cx - 20, cy + 10);
      this.ctx.lineTo(cx - 22, cy + 38);
      this.ctx.lineTo(cx - 38, cy + 36);
      this.ctx.lineTo(cx - 44, cy + 5);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.moveTo(cx + 36, cy - 35);
      this.ctx.lineTo(cx + 20, cy + 10);
      this.ctx.lineTo(cx + 22, cy + 38);
      this.ctx.lineTo(cx + 38, cy + 36);
      this.ctx.lineTo(cx + 44, cy + 5);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Heavy Assault Wings
      this.ctx.fillStyle = '#0f172a';
      this.ctx.strokeStyle = '#ff0055';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(cx - 20, cy - 8);
      this.ctx.lineTo(cx - 86, cy + 24);
      this.ctx.lineTo(cx - 68, cy + 44);
      this.ctx.lineTo(cx - 26, cy + 28);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.moveTo(cx + 20, cy - 8);
      this.ctx.lineTo(cx + 86, cy + 24);
      this.ctx.lineTo(cx + 68, cy + 44);
      this.ctx.lineTo(cx + 26, cy + 28);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Wing Plasma Super-Cannons
      this.ctx.fillStyle = '#00ffff';
      this.ctx.shadowBlur = 10;
      this.ctx.shadowColor = '#00ffff';
      this.ctx.fillRect(cx - 88, cy + 10, 4, 18);
      this.ctx.fillRect(cx + 84, cy + 10, 4, 18);
      this.ctx.shadowBlur = 0;

      // Central Dreadnought Fuselage
      const hullGrad = this.ctx.createLinearGradient(cx - 20, cy, cx + 20, cy);
      hullGrad.addColorStop(0, '#090d16');
      hullGrad.addColorStop(0.5, '#1e293b');
      hullGrad.addColorStop(1, '#090d16');
      this.ctx.fillStyle = hullGrad;
      this.ctx.strokeStyle = '#ff0055';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - 64);
      this.ctx.lineTo(cx + 22, cy + 16);
      this.ctx.lineTo(cx + 12, cy + 38);
      this.ctx.lineTo(cx - 12, cy + 38);
      this.ctx.lineTo(cx - 22, cy + 16);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Spinal Super-Cannon Conduit
      this.ctx.strokeStyle = '#ff0055';
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - 64);
      this.ctx.lineTo(cx, cy + 10);
      this.ctx.stroke();

      // Glowing Reactor Core
      this.ctx.fillStyle = '#ff0055';
      this.ctx.shadowBlur = 16;
      this.ctx.shadowColor = '#ff0055';
      this.ctx.beginPath();
      this.ctx.arc(cx, cy + 12, 8, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.shadowBlur = 0;

      // Cockpit Canopy
      this.ctx.fillStyle = '#ffaa00';
      this.ctx.beginPath();
      this.ctx.ellipse(cx, cy - 25, 6, 16, 0, 0, Math.PI * 2);
      this.ctx.fill();

    } else {
      // TIER 5: SINGULARITY TITAN (Dark-matter flagship, singularity drive, 4 quantum escort drones)
      const droneTime = Date.now() / 800;
      for (let d = 0; d < 4; d++) {
        const angle = droneTime + (d * Math.PI / 2);
        const dx = cx + Math.cos(angle) * 88;
        const dy = cy + Math.sin(angle) * 42;

        const tetherHue = (Date.now() / 15 + d * 90) % 360;
        this.ctx.strokeStyle = `hsla(${tetherHue}, 100%, 70%, 0.35)`;
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(cx, cy + 8);
        this.ctx.lineTo(dx, dy);
        this.ctx.stroke();

        this.ctx.fillStyle = `hsl(${tetherHue}, 100%, 65%)`;
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = `hsl(${tetherHue}, 100%, 65%)`;
        this.ctx.beginPath();
        this.ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.shadowBlur = 0;
      }

      // Hex-Thruster Prismatic Plumes
      this.ctx.fillStyle = flameGrad;
      this.ctx.fillRect(cx - 36, cy + 38, 6, flameLen * 0.85);
      this.ctx.fillRect(cx - 22, cy + 42, 7, flameLen * 1.1);
      this.ctx.fillRect(cx - 8, cy + 44, 6, flameLen * 1.3);
      this.ctx.fillRect(cx + 2, cy + 44, 6, flameLen * 1.3);
      this.ctx.fillRect(cx + 15, cy + 42, 7, flameLen * 1.1);
      this.ctx.fillRect(cx + 30, cy + 38, 6, flameLen * 0.85);

      // Crystalline Forward Wing Arrays
      this.ctx.fillStyle = '#090514';
      this.ctx.strokeStyle = '#ec4899';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(cx - 18, cy - 20);
      this.ctx.lineTo(cx - 92, cy + 18);
      this.ctx.lineTo(cx - 72, cy + 46);
      this.ctx.lineTo(cx - 30, cy + 30);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.moveTo(cx + 18, cy - 20);
      this.ctx.lineTo(cx + 92, cy + 18);
      this.ctx.lineTo(cx + 72, cy + 46);
      this.ctx.lineTo(cx + 30, cy + 30);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Monumental Obsidian Hull
      const hullGrad = this.ctx.createLinearGradient(cx - 24, cy, cx + 24, cy);
      hullGrad.addColorStop(0, '#04020a');
      hullGrad.addColorStop(0.5, '#1e1035');
      hullGrad.addColorStop(1, '#04020a');
      this.ctx.fillStyle = hullGrad;
      this.ctx.strokeStyle = '#00f0ff';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - 70);
      this.ctx.lineTo(cx + 24, cy + 16);
      this.ctx.lineTo(cx + 14, cy + 42);
      this.ctx.lineTo(cx - 14, cy + 42);
      this.ctx.lineTo(cx - 24, cy + 16);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Singularity Gravitational Core
      const coreX = cx;
      const coreY = cy + 8;
      const rot = Date.now() / 600;

      this.ctx.save();
      this.ctx.translate(coreX, coreY);
      this.ctx.rotate(rot);
      const accGrad = this.ctx.createRadialGradient(0, 0, 4, 0, 0, 16);
      accGrad.addColorStop(0, '#ffffff');
      accGrad.addColorStop(0.3, '#ec4899');
      accGrad.addColorStop(0.7, '#8b5cf6');
      accGrad.addColorStop(1, 'rgba(0,0,0,0)');
      this.ctx.fillStyle = accGrad;
      this.ctx.beginPath();
      this.ctx.ellipse(0, 0, 16, 8, 0, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();

      // Black Event Horizon
      this.ctx.fillStyle = '#000000';
      this.ctx.strokeStyle = '#00f0ff';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.arc(coreX, coreY, 6, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();

      // Center Spark
      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.arc(coreX, coreY, 1.8, 0, Math.PI * 2);
      this.ctx.fill();

      // Canopy
      this.ctx.fillStyle = '#00ffff';
      this.ctx.beginPath();
      this.ctx.ellipse(cx, cy - 28, 5, 18, 0, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Flagship Evolution Badge & Stats
    this.ctx.fillStyle = tierColor;
    this.ctx.font = 'bold 11px sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.shadowBlur = 8;
    this.ctx.shadowColor = tierColor;
    this.ctx.fillText(`🚀 TIER ${tier} • ${shipClass.toUpperCase()}`, cx, cy + 76);
    this.ctx.shadowBlur = 0;

    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    this.ctx.font = '9px monospace';
    this.ctx.fillText(`⚡ Power: ${this.state.fleetPower || 100} • Avg Lvl: ${avgLevel}`, cx, cy + 90);
  }

  // ==========================================================================
  // PILLAR 4: IN-FLIGHT HYPERDRIVE CALIBRATION MINI-GAME
  // ==========================================================================
  openHyperdriveCalibration(expId) {
    const exp = (this.state.expeditions || []).find(e => e.id === expId);
    if (!exp) {
      if (window.triggerToast) window.triggerToast("Expedition not found or already returned.", "error");
      return;
    }
    if (exp.hasBoosted) {
      if (window.triggerToast) window.triggerToast("Hyperdrive calibration already completed for this mission!", "warning");
      return;
    }
    if (Date.now() >= exp.endTime) {
      if (window.triggerToast) window.triggerToast("Expedition has already reached its destination!", "warning");
      return;
    }

    this._hyperdriveExpId = expId;
    this._hyperdriveActiveRingIdx = 0;
    this._hyperdriveStatus = 'playing';
    this._hyperdriveStartTime = Date.now();
    this._hyperdriveTimeLimit = 8.5;
    this._hyperdriveShake = 0;
    this._hyperdriveMessage = '';
    this._hyperdriveParticles = [];
    this._hyperdriveSeed = null;

    // Issue cryptographic challenge seed via Supabase RPC if authenticated
    const sbClient = this.getSupabaseClient();
    const canonicalId = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();
    const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;
    if (sbClient && isPlayerConnected && canonicalId) {
      this._startBoostPromise = this.executeRpc('start_hyperdrive_boost', {
        p_player_id: canonicalId,
        p_expedition_id: expId
      }).then(res => {
        if (res.data && res.data.success) {
          this._hyperdriveSeed = res.data.seed;
        } else {
          console.warn("[start_hyperdrive_boost]", res);
        }
        return res;
      }).catch(err => {
        console.warn("[start_hyperdrive_boost]", err);
        return null;
      });
    } else {
      this._startBoostPromise = null;
    }

    // 3 Concentric Harmonic Rings inside 320x320 canvas with randomized target zones & alternating rotation
    const arcWidth = 0.22 * Math.PI; // Half-size target arc (~39.6°)

    // Pick well-distributed base sectors with random jitter so the 3 target bars are never in the same location
    const sectorAngles = [
      (0 / 3) * 2 * Math.PI + (Math.random() - 0.5) * 0.7 * Math.PI,
      (1 / 3) * 2 * Math.PI + (Math.random() - 0.5) * 0.7 * Math.PI,
      (2 / 3) * 2 * Math.PI + (Math.random() - 0.5) * 0.7 * Math.PI
    ];
    // Shuffle sector distribution so any ring can appear in any quadrant
    for (let i = sectorAngles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [sectorAngles[i], sectorAngles[j]] = [sectorAngles[j], sectorAngles[i]];
    }

    const ringConfigs = [
      { radius: 46, speed: 0.048 },
      { radius: 82, speed: -0.058 },
      { radius: 118, speed: 0.068 }
    ];

    this._hyperdriveRings = ringConfigs.map((cfg, idx) => {
      const start = ((sectorAngles[idx] % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      const targetCenter = start + arcWidth / 2;
      // Start rotating node 180° opposite target bar so player has a clean ~1.2s–1.5s reaction runway
      const startAngle = (targetCenter + Math.PI) % (2 * Math.PI);
      return {
        radius: cfg.radius,
        speed: cfg.speed,
        angle: startAngle,
        sectorStart: start,
        sectorEnd: start + arcWidth,
        arcWidth: arcWidth,
        locked: false
      };
    });

    const progEl = document.getElementById('hyperdrive-ring-progress');
    if (progEl) progEl.innerText = 'Ring 1 / 3';

    if (window.openModal) window.openModal('hyperdrive-boost');
    this.startHyperdriveLoop();

    // Attach click and spacebar listeners
    const canvas = document.getElementById('canvas-hyperdrive-boost');
    if (canvas) {
      canvas.onclick = () => this.lockHyperdriveRing();
    }

    if (!this._hyperdriveKeyHandler) {
      this._hyperdriveKeyHandler = (e) => {
        if (e.code === 'Space' && this._hyperdriveStatus === 'playing') {
          const modal = document.getElementById('modal-hyperdrive-boost');
          if (modal && (modal.classList.contains('active') || modal.style.display === 'flex')) {
            e.preventDefault();
            this.lockHyperdriveRing();
          }
        }
      };
      window.addEventListener('keydown', this._hyperdriveKeyHandler);
    }
  }

  lockHyperdriveRing() {
    if (this._hyperdriveStatus !== 'playing') return;
    const ring = this._hyperdriveRings[this._hyperdriveActiveRingIdx];
    if (!ring || ring.locked) return;

    // Normalizing angles and calculating clockwise angular distance from sectorStart
    const normAngle = ((ring.angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const normStart = ((ring.sectorStart % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const diff = ((normAngle - normStart) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    const arcWidth = ring.arcWidth || (0.22 * Math.PI);
    const isHit = (diff <= arcWidth);

    if (isHit) {
      ring.locked = true;
      if (window.sfx && window.sfx.playPowerup) window.sfx.playPowerup();
      else if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();

      // Burst particles at lock point
      const px = 160 + Math.cos(normAngle) * ring.radius;
      const py = 160 + Math.sin(normAngle) * ring.radius;
      for (let i = 0; i < 22; i++) {
        this._hyperdriveParticles.push({
          x: px,
          y: py,
          vx: (Math.random() - 0.5) * 6.5,
          vy: (Math.random() - 0.5) * 6.5,
          color: '#00ff66',
          life: 1.0
        });
      }

      this._hyperdriveActiveRingIdx++;
      if (this._hyperdriveActiveRingIdx < this._hyperdriveRings.length) {
        // Position next ring's node 180° opposite its target bar for clean timing runway
        const nextRing = this._hyperdriveRings[this._hyperdriveActiveRingIdx];
        if (nextRing) {
          nextRing.angle = (nextRing.sectorStart + nextRing.arcWidth / 2 + Math.PI) % (2 * Math.PI);
        }
      }

      const progEl = document.getElementById('hyperdrive-ring-progress');
      if (progEl) {
        progEl.innerText = this._hyperdriveActiveRingIdx < 3 ? `Ring ${this._hyperdriveActiveRingIdx + 1} / 3` : 'All 3 Synchronized!';
      }

      if (this._hyperdriveActiveRingIdx >= 3) {
        this.finalizeHyperdriveBoost();
      }
    } else {
      this._hyperdriveShake = 10;
      this._hyperdriveMessage = 'HARMONIC MISMATCH! REALIGNING...';
      if (window.sfx && window.sfx.playError) window.sfx.playError();
      setTimeout(() => {
        if (this._hyperdriveMessage === 'HARMONIC MISMATCH! REALIGNING...') {
          this._hyperdriveMessage = '';
        }
      }, 800);
    }
  }

  async finalizeHyperdriveBoost() {
    this._hyperdriveStatus = 'success';
    if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();

    const expId = this._hyperdriveExpId;
    const exp = (this.state.expeditions || []).find(e => e.id === expId);
    const sbClient = this.getSupabaseClient();
    const canonicalId = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();
    const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;

    // Await start challenge seed if still pending
    if (this._startBoostPromise) {
      try {
        await this._startBoostPromise;
      } catch (err) {
        console.warn("[finalizeHyperdriveBoost] await start error:", err);
      }
    }

    let serverApplied = false;
    let boostErrMsg = '';
    let boostPct = 25;
    if (sbClient && isPlayerConnected && canonicalId && this._hyperdriveSeed) {
      try {
        const { data, error } = await this.executeRpc('complete_hyperdrive_boost', {
          p_player_id: canonicalId,
          p_expedition_id: expId,
          p_seed: this._hyperdriveSeed
        });
        if (!error && data && data.success) {
          serverApplied = true;
          boostPct = data.boost_pct || 25;
          if (data.space_state) {
            this.state = { ...this.state, ...data.space_state };
            if (!Array.isArray(this.state.expeditions)) this.state.expeditions = [];
          } else if (exp) {
            exp.endTime = Number(data.new_end_time) || exp.endTime;
            exp.hasBoosted = true;
            exp.boostPct = boostPct;
          }
        } else {
          boostErrMsg = (data && data.error) || (error && error.message) || '';
          console.warn("[complete_hyperdrive_boost failed]", boostErrMsg || error);
        }
      } catch (rpcErr) {
        boostErrMsg = (rpcErr && rpcErr.message) || '';
        console.warn("[complete_hyperdrive_boost exception]", rpcErr);
      }
    }

    if (isPlayerConnected && !serverApplied) {
      if (window.triggerToast) {
        window.triggerToast(`⚠️ Hyperdrive boost failed to save on server: ${boostErrMsg || 'please retry.'}`, "error");
      }
      if (window.closeModal) window.closeModal('hyperdrive-boost');
      this.stopHyperdriveLoop();
      await this.syncCloudSpaceState(true);
      return;
    }

    // Client fallback strictly for offline / unconnected local guests
    if (!isPlayerConnected && !serverApplied && exp) {
      boostPct = 10 + Math.floor(Math.random() * 26);
      const now = Date.now();
      const totalDur = Math.max(1000, ((exp.endTime || now) - (exp.startTime || (now - 60000))));
      const reduction = Math.round(totalDur * (boostPct / 100));
      exp.endTime = Math.max((exp.startTime || now) + 1000, (exp.endTime || now) - reduction);
      exp.hasBoosted = true;
      exp.boostPct = boostPct;
    }

    // Persist to local state & storage without clobbering from un-synced cloud
    try {
      localStorage.setItem('polyspace_state', JSON.stringify(this.state));
    } catch (e) {}
    if (window.appState && window.appState.state) {
      window.appState.state.spaceState = { ...this.state };
    }
    this._lastLocalSaveTimestamp = Date.now();
    this.updateUI();
    if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance && typeof window.PolySpaceGalaxy.instance.renderFleetCommandModal === 'function') {
      const fm = document.getElementById('fleet-command-modal');
      if (fm && fm.style.display === 'flex') window.PolySpaceGalaxy.instance.renderFleetCommandModal();
    }

    setTimeout(() => {
      if (window.closeModal) window.closeModal('hyperdrive-boost');
      this.stopHyperdriveLoop();
      this.updateUI();
      if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance && typeof window.PolySpaceGalaxy.instance.renderFleetCommandModal === 'function') {
        const fm = document.getElementById('fleet-command-modal');
        if (fm && fm.style.display === 'flex') window.PolySpaceGalaxy.instance.renderFleetCommandModal();
      }
      if (window.triggerToast) window.triggerToast(`⚡ WARP HARMONICS LOCKED: -${boostPct}% Flight Duration Applied!`, "success");
    }, 1200);
  }

  async handleMissedHyperdriveBoost() {
    const expId = this._hyperdriveExpId;
    const exp = (this.state.expeditions || []).find(e => e.id === expId);
    if (exp) {
      exp.hasBoosted = true;
      exp.boostMissed = true;
    }
    const sbClient = this.getSupabaseClient();
    const canonicalId = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();
    const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;

    if (sbClient && isPlayerConnected && canonicalId && expId) {
      try {
        const { data } = await this.executeRpc('fail_hyperdrive_boost', {
          p_player_id: canonicalId,
          p_expedition_id: expId
        });
        if (data && data.success && data.space_state) {
          this.state = { ...this.state, ...data.space_state };
          if (!Array.isArray(this.state.expeditions)) this.state.expeditions = [];
        }
      } catch (err) {
        console.warn("[fail_hyperdrive_boost exception]", err);
      }
    }

    try {
      localStorage.setItem('polyspace_state', JSON.stringify(this.state));
    } catch (e) {}
    if (window.appState && window.appState.state) {
      window.appState.state.spaceState = { ...this.state };
    }
    this._lastLocalSaveTimestamp = Date.now();
    this.updateUI();
    if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance && typeof window.PolySpaceGalaxy.instance.renderFleetCommandModal === 'function') {
      const fm = document.getElementById('fleet-command-modal');
      if (fm && fm.style.display === 'flex') window.PolySpaceGalaxy.instance.renderFleetCommandModal();
    }

    setTimeout(() => {
      if (window.closeModal) window.closeModal('hyperdrive-boost');
      this.stopHyperdriveLoop();
      this.updateUI();
      if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance && typeof window.PolySpaceGalaxy.instance.renderFleetCommandModal === 'function') {
        const fm = document.getElementById('fleet-command-modal');
        if (fm && fm.style.display === 'flex') window.PolySpaceGalaxy.instance.renderFleetCommandModal();
      }
      if (window.triggerToast) window.triggerToast("⚠️ Calibration timeout! Hyperdrive boost missed for this mission.", "warning");
    }, 1500);
  }

  startHyperdriveLoop() {
    if (this._hyperdriveAnimId) {
      cancelAnimationFrame(this._hyperdriveAnimId);
      this._hyperdriveAnimId = null;
    }
    this._hyperdriveActive = true;
    this._hyperdriveStatus = 'playing';
    const loop = () => {
      if (!this._hyperdriveActive) return;
      this.renderHyperdriveCanvas();
      this._hyperdriveAnimId = requestAnimationFrame(loop);
    };
    this._hyperdriveAnimId = requestAnimationFrame(loop);
  }

  stopHyperdriveLoop() {
    this._hyperdriveActive = false;
    this._hyperdriveStatus = 'idle';
    if (this._hyperdriveAnimId) {
      cancelAnimationFrame(this._hyperdriveAnimId);
      this._hyperdriveAnimId = null;
    }
  }

  renderHyperdriveCanvas() {
    const canvas = document.getElementById('canvas-hyperdrive-boost');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 320;
    const h = 320;
    const cx = 160;
    const cy = 160;

    ctx.save();
    if (this._hyperdriveShake > 0) {
      ctx.translate((Math.random() - 0.5) * this._hyperdriveShake, (Math.random() - 0.5) * this._hyperdriveShake);
      this._hyperdriveShake *= 0.85;
      if (this._hyperdriveShake < 0.5) this._hyperdriveShake = 0;
    }

    ctx.clearRect(0, 0, w, h);

    // Deep Cosmic Void Background
    const bgGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 160);
    bgGrad.addColorStop(0, '#0a192f');
    bgGrad.addColorStop(0.7, '#020617');
    bgGrad.addColorStop(1, '#000000');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Grid Crosshairs
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cx, 15);
    ctx.lineTo(cx, h - 15);
    ctx.moveTo(15, cy);
    ctx.lineTo(w - 15, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Central Quantum Emitter
    const corePulse = 6 + Math.sin(Date.now() / 200) * 2;
    ctx.fillStyle = '#00f0ff';
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#00f0ff';
    ctx.beginPath();
    ctx.arc(cx, cy, corePulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Render 3 Concentric Rings
    (this._hyperdriveRings || []).forEach((ring, idx) => {
      // Ring boundary guideline
      ctx.strokeStyle = ring.locked
        ? 'rgba(0, 255, 102, 0.45)'
        : (idx === this._hyperdriveActiveRingIdx ? 'rgba(0, 240, 255, 0.4)' : 'rgba(255, 255, 255, 0.08)');
      ctx.lineWidth = ring.locked ? 2 : (idx === this._hyperdriveActiveRingIdx ? 1.8 : 1.2);
      ctx.beginPath();
      ctx.arc(cx, cy, ring.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Target Harmonic Window Arc
      ctx.strokeStyle = ring.locked
        ? '#00ff66'
        : (idx === this._hyperdriveActiveRingIdx ? 'rgba(0, 255, 102, 0.9)' : 'rgba(0, 255, 102, 0.28)');
      ctx.lineWidth = ring.locked ? 6 : (idx === this._hyperdriveActiveRingIdx ? 4.5 : 3.5);
      ctx.shadowBlur = ring.locked ? 10 : (idx === this._hyperdriveActiveRingIdx ? 6 : 2);
      ctx.shadowColor = '#00ff66';
      ctx.beginPath();
      ctx.arc(cx, cy, ring.radius, ring.sectorStart, ring.sectorEnd);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Update & Draw Rotating Node ONLY for the active ring if playing
      // When a ring is locked, its revolving point disappears so player immediately knows they are on the next circle!
      // Inactive/future rings also do not display revolving points until their turn.
      if (!ring.locked && idx === this._hyperdriveActiveRingIdx) {
        if (this._hyperdriveStatus === 'playing') {
          ring.angle += ring.speed;
        }

        const nodeX = cx + Math.cos(ring.angle) * ring.radius;
        const nodeY = cy + Math.sin(ring.angle) * ring.radius;

        // Outer cyan aura
        ctx.fillStyle = '#00ffff';
        ctx.shadowBlur = 14;
        ctx.shadowColor = '#00ffff';
        ctx.beginPath();
        ctx.arc(nodeX, nodeY, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Inner white core
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(nodeX, nodeY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Particle Sparks
    for (let i = this._hyperdriveParticles.length - 1; i >= 0; i--) {
      const p = this._hyperdriveParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.035;
      if (p.life <= 0) {
        this._hyperdriveParticles.splice(i, 1);
        continue;
      }
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;
    }

    // Timer Update
    const elapsed = (Date.now() - this._hyperdriveStartTime) / 1000;
    const remainingTime = Math.max(0, this._hyperdriveTimeLimit - elapsed);
    const timerEl = document.getElementById('hyperdrive-timer-display');
    if (timerEl) timerEl.innerText = `${remainingTime.toFixed(1)}s`;

    if (remainingTime <= 0 && this._hyperdriveStatus === 'playing') {
      this._hyperdriveStatus = 'failed';
      this._hyperdriveMessage = 'CALIBRATION TIMEOUT: BOOST MISSED!';
      if (window.sfx && window.sfx.playError) window.sfx.playError();
      this.handleMissedHyperdriveBoost();
    }

    // Status / Feedback Banners
    if (this._hyperdriveMessage) {
      ctx.fillStyle = '#ff0055';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this._hyperdriveMessage, cx, cy + 140);
    }

    if (this._hyperdriveStatus === 'success') {
      ctx.fillStyle = '#00ff66';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#00ff66';
      ctx.fillText('✨ WARP OVERDRIVE ACTIVE (-25%) ✨', cx, cy + 140);
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }

  // ==========================================================================
  // PILLAR 4: SECTOR TACTICAL RADAR & ANIMATED OUTPOST RAIDS
  // ==========================================================================
  openSectorTacticalRadar() {
    this.syncCloudSpaceState(true);
    this.loadSpaceState();

    const todayStr = new Date().toISOString().split('T')[0];
    if (this.state.lastRaidDate && this.state.lastRaidDate >= todayStr) {
      if (window.triggerToast) window.triggerToast("Outpost Raid already completed today (1/day limit)! Resets at midnight UTC.", "warning");
      return;
    }

    if (this.state.iron < 15) {
      if (window.triggerToast) window.triggerToast("Raid requires 15 Iron for Fuel!", "error");
      return;
    }

    this._radarSelectedTarget = 0;
    this._radarSweepAngle = 0;
    this._radarPings = [];

    // Reset Views
    const reconView = document.getElementById('radar-recon-view');
    const combatView = document.getElementById('radar-combat-view');
    const scorecard = document.getElementById('radar-combat-scorecard');
    if (reconView) reconView.style.display = 'flex';
    if (combatView) combatView.style.display = 'none';
    if (scorecard) scorecard.style.display = 'none';

    const fleetPowerEl = document.getElementById('radar-fleet-power-val');
    if (fleetPowerEl) fleetPowerEl.innerText = this.state.fleetPower || 100;

    this.selectRadarTarget(0);

    if (window.openModal) window.openModal('sector-radar');
    const srModal = document.getElementById('modal-sector-radar');
    if (srModal) srModal.style.setProperty('z-index', '100000030', 'important');
    this.startRadarCanvasLoop();

    // Hook radar canvas click
    const canvas = document.getElementById('canvas-sector-radar');
    if (canvas) {
      canvas.onclick = (e) => {
        const rect = canvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        if (clickX < rect.width * 0.35) this.selectRadarTarget(0);
        else if (clickX < rect.width * 0.68) this.selectRadarTarget(1);
        else this.selectRadarTarget(2);
      };
    }
  }

  selectRadarTarget(idx) {
    this._radarSelectedTarget = idx;
    for (let i = 0; i < 3; i++) {
      const card = document.getElementById(`radar-target-${i}`);
      if (card) {
        if (i === idx) {
          card.style.borderColor = '#00f0ff';
          card.style.boxShadow = '0 0 14px rgba(0, 240, 255, 0.45)';
          card.style.transform = 'scale(1.03)';
        } else {
          card.style.borderColor = 'rgba(255, 255, 255, 0.15)';
          card.style.boxShadow = 'none';
          card.style.transform = 'scale(1.0)';
        }
      }
    }
    if (window.sfx && window.sfx.playClick) window.sfx.playClick();
  }

  startRadarCanvasLoop() {
    this.stopRadarCanvasLoop();
    this._radarActive = true;
    const loop = () => {
      if (!this._radarActive) return;
      this.renderRadarCanvas();
      this._radarAnimId = requestAnimationFrame(loop);
    };
    this._radarAnimId = requestAnimationFrame(loop);
  }

  stopRadarCanvasLoop() {
    this._radarActive = false;
    if (this._radarAnimId) {
      cancelAnimationFrame(this._radarAnimId);
      this._radarAnimId = null;
    }
  }

  renderRadarCanvas() {
    const canvas = document.getElementById('canvas-sector-radar');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width || 460;
    const h = canvas.height || 200;
    const cx = w / 2;
    const cy = h / 2;

    ctx.clearRect(0, 0, w, h);

    // Dark Radar Scope CRT Background
    ctx.fillStyle = '#020b18';
    ctx.fillRect(0, 0, w, h);

    // Range Rings
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.14)';
    ctx.lineWidth = 1;
    [35, 65, 95, 125, 155].forEach(r => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Crosshair Lines
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(cx, 10);
    ctx.lineTo(cx, h - 10);
    ctx.moveTo(20, cy);
    ctx.lineTo(w - 20, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rotating Sweep Beam
    this._radarSweepAngle = ((this._radarSweepAngle || 0) + 0.038) % (Math.PI * 2);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this._radarSweepAngle);

    // Trailing Sweep Wedge
    const sweepGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 160);
    sweepGrad.addColorStop(0, 'rgba(0, 240, 255, 0.35)');
    sweepGrad.addColorStop(1, 'rgba(0, 240, 255, 0.0)');
    ctx.fillStyle = sweepGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 160, -0.4, 0);
    ctx.closePath();
    ctx.fill();

    // Leading Sweep Line
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(160, 0);
    ctx.stroke();
    ctx.restore();

    // 3 Recon Target Blips on Radar
    const targets = [
      { id: 0, x: cx - 110, y: cy - 40, label: "DEPOT α", color: "#00ff66" },
      { id: 1, x: cx + 80, y: cy - 45, label: "SILO β", color: "#ffaa00" },
      { id: 2, x: cx + 30, y: cy + 50, label: "DREAD γ", color: "#ff0055" }
    ];

    targets.forEach((tgt, idx) => {
      const isSelected = this._radarSelectedTarget === idx;
      
      // Ping glow if sweep line passes close to target angle
      const dx = tgt.x - cx;
      const dy = tgt.y - cy;
      const targetAngle = ((Math.atan2(dy, dx) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const angleDiff = Math.abs(this._radarSweepAngle - targetAngle);
      const isSwept = angleDiff < 0.25 || angleDiff > (Math.PI * 2 - 0.25);

      // Blip Circle
      ctx.fillStyle = tgt.color;
      ctx.shadowBlur = isSwept ? 12 : 5;
      ctx.shadowColor = tgt.color;
      ctx.beginPath();
      ctx.arc(tgt.x, tgt.y, isSelected ? 5.5 : 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Ping Echo Ring
      if (isSwept) {
        ctx.strokeStyle = tgt.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(tgt.x, tgt.y, 11, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Selected Lock-on Reticle
      if (isSelected) {
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 1.5;
        const s = 10;
        // Bracket corners
        ctx.strokeRect(tgt.x - s, tgt.y - s, s * 2, s * 2);
      }

      // Label
      ctx.fillStyle = isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.7)';
      ctx.font = isSelected ? 'bold 9px monospace' : '8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(tgt.label, tgt.x, tgt.y + 16);
    });
  }

  async startRadarCombatSimulation() {
    if (this._isRaidingOutpost) return;
    this._isRaidingOutpost = true;

    if (this.state.iron < 15) {
      if (window.triggerToast) window.triggerToast("Raid requires 15 Iron for Fuel!", "error");
      this._isRaidingOutpost = false;
      return;
    }

    const reconView = document.getElementById('radar-recon-view');
    const combatView = document.getElementById('radar-combat-view');
    const scorecard = document.getElementById('radar-combat-scorecard');
    if (reconView) reconView.style.display = 'none';
    if (combatView) combatView.style.display = 'flex';
    if (scorecard) scorecard.style.display = 'none';

    this.stopRadarCanvasLoop();
    this.startCombatSimulationCanvas();

    // Trigger authoritative database RPC
    let raidResult = null;
    try {
      if (window.launchOutpostRaid) {
        const targetIdx = (typeof this._radarSelectedTarget === 'number') ? this._radarSelectedTarget : 0;
        raidResult = await window.launchOutpostRaid(targetIdx).catch(e => {
          console.warn("[Radar Combat exception]", e);
          return { success: false, error: e.message || "Network error during Outpost Raid" };
        });
      }
    } catch (e) {
      raidResult = { success: false, error: e.message || "Raid failed" };
    }

    // Run 3-second animated dogfight simulation, then resolve!
    setTimeout(() => {
      this.resolveRadarCombat(raidResult);
    }, 3000);
  }

  startCombatSimulationCanvas() {
    this.stopCombatSimulationCanvas();
    this._combatActive = true;
    this._combatStartTime = Date.now();
    this._combatLasers = [];
    this._combatSparks = [];
    this._combatShake = 0;

    // Tactical Stars
    this._combatStars = [];
    for (let i = 0; i < 40; i++) {
      this._combatStars.push({
        x: Math.random() * 460,
        y: Math.random() * 230,
        speed: 4 + Math.random() * 8,
        size: 1 + Math.random() * 1.5
      });
    }

    const loop = () => {
      if (!this._combatActive) return;
      this.renderCombatSimulationCanvas();
      this._combatAnimId = requestAnimationFrame(loop);
    };
    this._combatAnimId = requestAnimationFrame(loop);
  }

  stopCombatSimulationCanvas() {
    this._combatActive = false;
    if (this._combatAnimId) {
      cancelAnimationFrame(this._combatAnimId);
      this._combatAnimId = null;
    }
  }

  renderCombatSimulationCanvas() {
    const canvas = document.getElementById('canvas-raid-combat');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 460;
    const h = 230;

    ctx.save();
    if (this._combatShake > 0) {
      ctx.translate((Math.random() - 0.5) * this._combatShake, (Math.random() - 0.5) * this._combatShake);
      this._combatShake *= 0.9;
    }

    ctx.clearRect(0, 0, w, h);

    // Deep Combat Space
    ctx.fillStyle = '#030712';
    ctx.fillRect(0, 0, w, h);

    // High Speed Warp Stars moving left
    ctx.fillStyle = '#ffffff';
    (this._combatStars || []).forEach(star => {
      star.x -= star.speed;
      if (star.x < 0) {
        star.x = w;
        star.y = Math.random() * h;
      }
      ctx.fillRect(star.x, star.y, star.size * 2, star.size);
    });

    const elapsed = (Date.now() - this._combatStartTime) / 1000;

    // LEFT: Player Starship (at x=80, y=115)
    const px = 80;
    const py = 115 + Math.sin(Date.now() / 150) * 8;

    // Thruster trail
    const pFlame = 15 + Math.sin(Date.now() / 50) * 6;
    ctx.fillStyle = '#00f0ff';
    ctx.beginPath();
    ctx.moveTo(px - 22, py - 4);
    ctx.lineTo(px - 22 - pFlame, py);
    ctx.lineTo(px - 22, py + 4);
    ctx.closePath();
    ctx.fill();

    // Player Hull
    ctx.fillStyle = '#1e3a8a';
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + 24, py);
    ctx.lineTo(px - 20, py - 14);
    ctx.lineTo(px - 14, py);
    ctx.lineTo(px - 20, py + 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // RIGHT: Enemy Outpost Base (at x=380, y=115)
    const ex = 380;
    const ey = 115 + Math.sin(Date.now() / 250) * 5;

    // Enemy Base Shield / Hull
    const tgt = this._radarSelectedTarget || 0;
    const enemyColor = tgt === 0 ? '#00ff66' : (tgt === 1 ? '#ffaa00' : '#ff0055');

    ctx.fillStyle = '#180e29';
    ctx.strokeStyle = enemyColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ex, ey, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Defense Pod Turrets
    ctx.fillStyle = enemyColor;
    ctx.fillRect(ex - 38, ey - 14, 8, 4);
    ctx.fillRect(ex - 38, ey + 10, 8, 4);

    // Periodically spawn lasers
    if (Math.random() < 0.35 && elapsed < 2.8) {
      // Player laser firing forward
      this._combatLasers.push({
        x: px + 24,
        y: py + (Math.random() - 0.5) * 12,
        vx: 18,
        vy: (ey - py) / 20 + (Math.random() - 0.5) * 2,
        color: '#00f0ff',
        isPlayer: true
      });
      if (Math.random() < 0.2 && window.sfx && window.sfx.playLaser) window.sfx.playLaser();
    }

    if (Math.random() < 0.25 && elapsed < 2.8) {
      // Enemy laser firing back
      this._combatLasers.push({
        x: ex - 36,
        y: ey + (Math.random() - 0.5) * 18,
        vx: -15,
        vy: (py - ey) / 25 + (Math.random() - 0.5) * 2,
        color: enemyColor,
        isPlayer: false
      });
    }

    // Update & draw lasers
    for (let i = this._combatLasers.length - 1; i >= 0; i--) {
      const l = this._combatLasers[i];
      l.x += l.vx;
      l.y += l.vy;

      ctx.strokeStyle = l.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(l.x - l.vx * 1.5, l.y - l.vy * 1.5);
      ctx.stroke();

      // Check hit enemy
      if (l.isPlayer && l.x >= ex - 30) {
        this._combatShake = 8;
        for (let s = 0; s < 6; s++) {
          this._combatSparks.push({
            x: ex - 28,
            y: l.y,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            color: '#00f0ff',
            life: 1.0
          });
        }
        this._combatLasers.splice(i, 1);
        continue;
      }

      // Check hit player
      if (!l.isPlayer && l.x <= px + 20) {
        this._combatShake = 10;
        for (let s = 0; s < 6; s++) {
          this._combatSparks.push({
            x: px + 18,
            y: l.y,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            color: enemyColor,
            life: 1.0
          });
        }
        this._combatLasers.splice(i, 1);
        continue;
      }

      if (l.x < 0 || l.x > w) {
        this._combatLasers.splice(i, 1);
      }
    }

    // Sparks
    for (let i = this._combatSparks.length - 1; i >= 0; i--) {
      const sp = this._combatSparks[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.life -= 0.05;
      if (sp.life <= 0) {
        this._combatSparks.splice(i, 1);
        continue;
      }
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = sp.life;
      ctx.fillRect(sp.x, sp.y, 3, 3);
      ctx.globalAlpha = 1.0;
    }

    // Finale flash at t >= 2.8s
    if (elapsed >= 2.8) {
      const flashAlpha = Math.min(1.0, (elapsed - 2.8) * 5);
      ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha * 0.75})`;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  resolveRadarCombat(res) {
    this.stopCombatSimulationCanvas();
    const scorecard = document.getElementById('radar-combat-scorecard');
    const titleEl = document.getElementById('radar-scorecard-title');
    const descEl = document.getElementById('radar-scorecard-desc');
    const lootGrid = document.getElementById('radar-scorecard-loot-grid');
    const statusBadge = document.getElementById('radar-combat-status-badge');

    if (statusBadge) {
      statusBadge.innerText = '🏁 ENGAGEMENT CONCLUDED';
      statusBadge.style.color = '#00f0ff';
      statusBadge.style.borderColor = 'rgba(0, 240, 255, 0.4)';
    }

    if (scorecard) scorecard.style.display = 'flex';

    if (res && res.success) {
      if (res.space_state) {
        this.state = { ...this.state, ...res.space_state };
        if (window.appState) {
          window.appState.state.spaceState = { ...this.state };
          if (typeof window.appState.save === 'function') {
            window.appState.save();
          }
        }
        try {
          localStorage.setItem('polyspace_state', JSON.stringify(this.state));
        } catch (e) {}
      }
      if (res.victory) {
        if (titleEl) {
          titleEl.innerText = '🏆 RAID VICTORIOUS!';
          titleEl.style.color = '#00ff66';
        }
        if (descEl) {
          descEl.innerText = `Outpost Defenses Overrun! Enemy Defense (${res.enemy_power || '120'} Power) Defeated.`;
        }
        if (lootGrid) {
          const cards = [];
          if (res.stolen_iron > 0) {
            cards.push(`
              <div style="background: rgba(0,255,102,0.1); border: 1px solid #00ff66; border-radius: 6px; padding: 0.4rem;">
                <span style="font-size: 0.65rem; color: var(--text-muted); display: block;">Stolen Iron</span>
                <strong style="color: #00ff66; font-size: 0.85rem;">+${res.stolen_iron}</strong>
              </div>
            `);
          }
          if (res.stolen_titanium > 0) {
            cards.push(`
              <div style="background: rgba(0,240,255,0.1); border: 1px solid #00f0ff; border-radius: 6px; padding: 0.4rem;">
                <span style="font-size: 0.65rem; color: var(--text-muted); display: block;">Stolen Titanium</span>
                <strong style="color: #00f0ff; font-size: 0.85rem;">+${res.stolen_titanium}</strong>
              </div>
            `);
          }
          if (res.stolen_quantum > 0) {
            cards.push(`
              <div style="background: rgba(180,100,255,0.1); border: 1px solid #b464ff; border-radius: 6px; padding: 0.4rem;">
                <span style="font-size: 0.65rem; color: var(--text-muted); display: block;">Quantum Crystals</span>
                <strong style="color: #c084fc; font-size: 0.85rem;">+${res.stolen_quantum}</strong>
              </div>
            `);
          }
          if (res.stolen_pgt_ore > 0) {
            cards.push(`
              <div style="background: rgba(255,60,180,0.1); border: 1px solid #ff3cb4; border-radius: 6px; padding: 0.4rem;">
                <span style="font-size: 0.65rem; color: var(--text-muted); display: block;">Rare PGT Ore</span>
                <strong style="color: #ff3cb4; font-size: 0.85rem;">+${res.stolen_pgt_ore}</strong>
              </div>
            `);
          }
          if (res.stolen_pgt > 0) {
            cards.push(`
              <div style="background: rgba(255,170,0,0.1); border: 1px solid #ffaa00; border-radius: 6px; padding: 0.4rem;">
                <span style="font-size: 0.65rem; color: var(--text-muted); display: block;">Stolen PGT</span>
                <strong style="color: #ffaa00; font-size: 0.85rem;">+${res.stolen_pgt}</strong>
              </div>
            `);
          }
          lootGrid.innerHTML = cards.join('');
        }
        if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
        const toastRewards = [];
        if (res.stolen_iron > 0) toastRewards.push(`+${res.stolen_iron} Iron`);
        if (res.stolen_titanium > 0) toastRewards.push(`+${res.stolen_titanium} Titanium`);
        if (res.stolen_quantum > 0) toastRewards.push(`+${res.stolen_quantum} Quantum Crystals`);
        if (res.stolen_pgt_ore > 0) toastRewards.push(`+${res.stolen_pgt_ore} Rare PGT Ore`);
        if (res.stolen_pgt > 0) toastRewards.push(`+${res.stolen_pgt} PGT`);
        const toastStr = toastRewards.length > 0 ? toastRewards.join(', ') : 'Resources secured';
        if (window.triggerToast) window.triggerToast(`Raid Victory! Stole ${toastStr}!`, "success");
      } else {
        if (titleEl) {
          titleEl.innerText = '💥 RAID REPULSED!';
          titleEl.style.color = '#ff0055';
        }
        if (descEl) {
          descEl.innerText = res.message || `Enemy Outpost Defense (${res.enemy_power || '???'} Power) was too strong for your fleet. Upgrade modules to increase Fleet Power!`;
        }
        if (lootGrid) {
          lootGrid.innerHTML = `
            <div style="grid-column: 1 / -1; background: rgba(255,0,85,0.1); border: 1px solid rgba(255,0,85,0.4); border-radius: 6px; padding: 0.5rem; color: #ff7597; font-size: 0.72rem;">
              Outpost shields held firm. 15 Iron Fuel consumed. Upgrade modules to boost Fleet Power!
            </div>
          `;
        }
        if (window.sfx && window.sfx.playError) window.sfx.playError();
      }
    } else {
      const errMsg = (res && res.error) ? res.error : "Outpost Raid rejected or daily cooldown active.";
      if (titleEl) {
        titleEl.innerText = '⚠️ RAID ABORTED';
        titleEl.style.color = '#ffaa00';
      }
      if (descEl) {
        descEl.innerText = errMsg;
      }
      if (lootGrid) {
        lootGrid.innerHTML = `
          <div style="grid-column: 1 / -1; background: rgba(255,170,0,0.1); border: 1px solid rgba(255,170,0,0.4); border-radius: 6px; padding: 0.5rem; color: #ffaa00; font-size: 0.72rem;">
            ${errMsg}
          </div>
        `;
      }
      if (window.sfx && window.sfx.playError) window.sfx.playError();
    }

    this._isRaidingOutpost = false;
    this.updateUI();
  }

  // ----------------------------------------------------------------------
  // CELESTIAL SPACE OBJECTS: 1 Black Hole, 1 Red Star, 1 White Dwarf, 1 Exoplanet
  // ----------------------------------------------------------------------
  drawCelestialSpaceObjects(w, h, isRadarOnly) {
    if (!this.ctx) return;

    // 1. Black Hole (Cygnus Singularity: Rotating Accretion Disk + Event Horizon)
    const bhX = isRadarOnly ? w * 0.16 : w * 0.47;
    const bhY = isRadarOnly ? h * 0.44 : h * 0.40;
    const bhAngle = (Date.now() / 2400) % (Math.PI * 2);

    this.ctx.save();
    this.ctx.translate(bhX, bhY);
    this.ctx.rotate(bhAngle);

    // Swirling Multichromatic Accretion Disk
    const bhGrad = this.ctx.createRadialGradient(0, 0, 6, 0, 0, 22);
    bhGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    bhGrad.addColorStop(0.2, 'rgba(0, 240, 255, 0.85)');
    bhGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.7)');
    bhGrad.addColorStop(0.8, 'rgba(236, 72, 153, 0.35)');
    bhGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    this.ctx.fillStyle = bhGrad;
    this.ctx.beginPath();
    this.ctx.ellipse(0, 0, 22, 9, 0, 0, Math.PI * 2);
    this.ctx.fill();

    // Gravitational Photon Lensing Ring
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    this.ctx.lineWidth = 1.3;
    this.ctx.beginPath();
    this.ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    this.ctx.stroke();

    // Pitch-Black Event Horizon Void
    this.ctx.fillStyle = '#000000';
    this.ctx.beginPath();
    this.ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.restore();



    // 2. Red Star / Red Giant (Betelgeuse: Radiant Coronal Pulsing + Molten Core)
    const rsX = isRadarOnly ? w * 0.36 : w * 0.50;
    const rsY = isRadarOnly ? h * 0.70 : h * 0.66;
    const rsPulse = 11 + Math.sin(Date.now() / 380) * 1.8;

    this.ctx.save();
    const rsGrad = this.ctx.createRadialGradient(rsX, rsY, 2, rsX, rsY, rsPulse + 6);
    rsGrad.addColorStop(0, '#fffbeb');
    rsGrad.addColorStop(0.3, '#f97316');
    rsGrad.addColorStop(0.7, '#dc2626');
    rsGrad.addColorStop(1, 'rgba(153, 27, 27, 0)');

    this.ctx.fillStyle = rsGrad;
    this.ctx.beginPath();
    this.ctx.arc(rsX, rsY, rsPulse + 6, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = '#ef4444';
    this.ctx.beginPath();
    this.ctx.arc(rsX, rsY, 6.5, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.restore();



    // 3. White Dwarf (Sirius-B: Blinding Core + Stellar Diffraction Spikes)
    const wdX = isRadarOnly ? w * 0.40 : w * 0.60;
    const wdY = isRadarOnly ? h * 0.16 : h * 0.14;
    const wdShimmer = 1 + Math.sin(Date.now() / 220) * 0.25;

    this.ctx.save();
    const wdGrad = this.ctx.createRadialGradient(wdX, wdY, 1, wdX, wdY, 11 * wdShimmer);
    wdGrad.addColorStop(0, '#ffffff');
    wdGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.75)');
    wdGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');

    this.ctx.fillStyle = wdGrad;
    this.ctx.beginPath();
    this.ctx.arc(wdX, wdY, 11 * wdShimmer, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = '#ffffff';
    this.ctx.beginPath();
    this.ctx.arc(wdX, wdY, 3.8, 0, Math.PI * 2);
    this.ctx.fill();

    // 4-point Stellar Cross Spikes
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    const sLen = 9 * wdShimmer;
    this.ctx.moveTo(wdX - sLen, wdY);
    this.ctx.lineTo(wdX + sLen, wdY);
    this.ctx.moveTo(wdX, wdY - sLen);
    this.ctx.lineTo(wdX, wdY + sLen);
    this.ctx.stroke();
    this.ctx.restore();



    // 4. Ringed Exotic Planet (Kepler Gas Giant: Atmospheric Bands + Orbital Rings)
    const plX = isRadarOnly ? w * 0.72 : w * 0.80;
    const plY = isRadarOnly ? h * 0.64 : h * 0.62;

    this.ctx.save();
    const plGrad = this.ctx.createLinearGradient(plX - 8, plY - 8, plX + 8, plY + 8);
    plGrad.addColorStop(0, '#059669');
    plGrad.addColorStop(0.45, '#0284c7');
    plGrad.addColorStop(1, '#4f46e5');

    this.ctx.fillStyle = plGrad;
    this.ctx.beginPath();
    this.ctx.arc(plX, plY, 8, 0, Math.PI * 2);
    this.ctx.fill();

    // 3D Planetary Ring
    this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
    this.ctx.lineWidth = 1.8;
    this.ctx.beginPath();
    this.ctx.ellipse(plX, plY, 16, 5.5, -0.32, 0, Math.PI * 2);
    this.ctx.stroke();
    this.ctx.restore();


  }

  // ----------------------------------------------------------------------
  // RADAR PGT HARVEST ENGINE (PLAN-RADAR-PGT)
  // Spawns floating PGT coin (~1 every 10s), stays until clicked, max 10/day
  // ----------------------------------------------------------------------
  getRadarHarvestDailyLimit() {
    if (typeof this._radarPgtMaxDaily === 'number' && this._radarPgtMaxDaily > 0) {
      return this._radarPgtMaxDaily;
    }
    const isVip = Boolean(window.appState && typeof window.appState.isVipActive === 'function' && window.appState.isVipActive());
    return isVip ? 20 : 10;
  }

  async initRadarPgtHarvest() {
    this._radarPgtClaimsToday = 0;
    this._radarPgtMaxDaily = null;
    this._radarPgtCoinSpawned = false;
    this._radarPgtClaimInProgress = false;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('polygame_radar_double_mode');
        localStorage.removeItem('polygame_radar_harvest_pref');
      }
    } catch (e) {}

    await this.fetchRadarHarvestStatus();

    // Schedule coin spawn in ~30-45 seconds (3-4x more rare) if daily cap not reached
    if (this._radarPgtClaimsToday < this.getRadarHarvestDailyLimit() && !this._radarPgtCoinSpawned) {
      this.scheduleNextRadarPgtCoin(Math.random() * 15000 + 30000);
    }
  }

  async fetchRadarHarvestStatus() {
    const sb = (typeof supabase !== 'undefined') ? supabase : (window.supabase || null);
    const pid = (window.appState && typeof window.appState.getPlayerId === 'function') 
      ? window.appState.getPlayerId() 
      : ((window.appState && window.appState.state) ? (window.appState.state.playerId || window.appState.state.walletAddress) : null);

    if (!sb || !pid || String(pid).startsWith('0xguest')) {
      const limit = this.getRadarHarvestDailyLimit();
      this.updateRadarHarvestUI(0, limit, limit);
      return;
    }

    try {
      const { data, error } = await sb.rpc('get_polyspace_radar_harvest_status', {
        p_player_id: String(pid).toLowerCase()
      });
      if (!error && data && data.success) {
        this._radarPgtClaimsToday = parseInt(data.claims_today || 0, 10);
        if (data.max_daily !== undefined && data.max_daily !== null) {
          this._radarPgtMaxDaily = parseInt(data.max_daily, 10);
        }
        this.updateRadarHarvestUI(this._radarPgtClaimsToday, data.claims_remaining, this._radarPgtMaxDaily);
      }
    } catch (e) {
      console.warn('[fetchRadarHarvestStatus Exception]', e);
    }
  }

  scheduleNextRadarPgtCoin(delayMs = 35000) {
    if (this._radarPgtSpawnTimer) {
      clearTimeout(this._radarPgtSpawnTimer);
      this._radarPgtSpawnTimer = null;
    }
    if (this._radarPgtClaimsToday >= this.getRadarHarvestDailyLimit() || this._radarPgtCoinSpawned) return;

    this._radarPgtSpawnTimer = setTimeout(() => {
      this.spawnRadarPgtCoin();
    }, delayMs);
  }

  spawnRadarPgtCoin() {
    if (this._radarPgtClaimsToday >= this.getRadarHarvestDailyLimit() || this._radarPgtCoinSpawned) return;
    this._radarPgtCoinSpawned = true;

    // Pick random location around tactical radar (between 50px and 130px from base)
    const angle = Math.random() * Math.PI * 2;
    const dist = 50 + Math.random() * 80;
    this._radarPgtTokenNormalized = { angle, dist };

    const laserLvl = (this.state && this.state.laserLevel) || 1;
    const mult = this.getLaserMultiplier(laserLvl);
    const minYield = (0.5 * mult).toFixed(1);
    const maxYield = (10.0 * mult).toFixed(1);
    const subtitleEl = document.getElementById('radar-harvest-subtitle');
    if (subtitleEl) {
      subtitleEl.innerHTML = `<span style="color:#00ff88; font-weight:800;">✨ Cosmic PGT Anomaly Intercepted!</span> Click token to harvest (${minYield} – ${maxYield} PGT)`;
    }
    const indicatorEl = document.getElementById('radar-harvest-status-indicator');
    if (indicatorEl) {
      indicatorEl.style.background = '#00f0ff';
      indicatorEl.style.boxShadow = '0 0 12px #00f0ff';
    }

    // Play subtle laser chime
    try {
      if (window.sfx && typeof window.sfx.playLaser === 'function') {
        window.sfx.playLaser();
      }
    } catch (e) {}
  }

  drawFloatingRadarPgtToken(baseX, baseY, mapCenterX, mapCenterY, zoom, panX, panY) {
    if (!this._radarPgtCoinSpawned || !this._radarPgtTokenNormalized) return;

    const pX = (typeof panX === 'number') ? panX : (this._mapPanX || 0);
    const pY = (typeof panY === 'number') ? panY : (this._mapPanY || 0);
    const z = (typeof zoom === 'number') ? zoom : (this._mapZoom || 1.0);

    const { angle, dist } = this._radarPgtTokenNormalized;
    const tokenX = baseX + Math.cos(angle) * dist;
    const bobY = Math.sin(Date.now() / 320) * 3.5;
    const tokenY = baseY + Math.sin(angle) * dist + bobY;

    // Record screen position for canvas click hit-testing
    const screenX = (tokenX - mapCenterX) * z + mapCenterX + pX;
    const screenY = (tokenY - mapCenterY) * z + mapCenterY + pY;
    this._radarPgtTokenScreenPos = { x: screenX, y: screenY, radius: 15 * z };

    this.ctx.save();
    this.ctx.translate(tokenX, tokenY);

    // 1. Pulsing Outer Aura / Anomaly Ring
    const pulse = 16 + Math.sin(Date.now() / 200) * 3;
    const auraGrad = this.ctx.createRadialGradient(0, 0, 6, 0, 0, pulse + 6);
    auraGrad.addColorStop(0, 'rgba(0, 240, 255, 0.45)');
    auraGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.3)');
    auraGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
    this.ctx.fillStyle = auraGrad;
    this.ctx.beginPath();
    this.ctx.arc(0, 0, pulse + 6, 0, Math.PI * 2);
    this.ctx.fill();

    // 2. Rotating Hologram Rings around the token
    const rot = (Date.now() / 1500) % (Math.PI * 2);
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.7)';
    this.ctx.lineWidth = 1.2;
    this.ctx.beginPath();
    this.ctx.ellipse(0, 0, 18, 7, rot, 0, Math.PI * 2);
    this.ctx.stroke();

    // 3. Render Circular PGT Token (official logo image or stylized token fallback)
    const tokenRadius = 13;
    if (this._pgtTokenImg && this._pgtTokenImg.complete && this._pgtTokenImg.naturalWidth > 0) {
      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.arc(0, 0, tokenRadius, 0, Math.PI * 2);
      this.ctx.clip();
      this.ctx.drawImage(this._pgtTokenImg, -tokenRadius, -tokenRadius, tokenRadius * 2, tokenRadius * 2);
      this.ctx.restore();
    } else {
      this.ctx.fillStyle = '#7c3aed';
      this.ctx.beginPath();
      this.ctx.arc(0, 0, tokenRadius, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = 'bold 9px sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText('PGT', 0, 0);
    }

    // 4. Bright Neon Cyan Border with Glow
    this.ctx.strokeStyle = '#00f0ff';
    this.ctx.lineWidth = 1.8;
    this.ctx.shadowColor = '#00f0ff';
    this.ctx.shadowBlur = 8;
    this.ctx.beginPath();
    this.ctx.arc(0, 0, tokenRadius, 0, Math.PI * 2);
    this.ctx.stroke();
    this.ctx.shadowBlur = 0;

    this.ctx.restore();
  }

  handleRadarCoinClick() {
    this.claimRadarPgtHarvest();
  }

  async claimRadarPgtHarvest() {
    if (this._radarPgtClaimInProgress) return;
    const dailyLimit = this.getRadarHarvestDailyLimit();
    if (this._radarPgtClaimsToday >= dailyLimit) {
      if (window.triggerToast) window.triggerToast(`Daily limit of ${dailyLimit} radar PGT harvests reached!`, "warning");
      return;
    }

    const sb = (typeof supabase !== 'undefined') ? supabase : (window.supabase || null);
    const pid = (window.appState && typeof window.appState.getPlayerId === 'function') 
      ? window.appState.getPlayerId() 
      : ((window.appState && window.appState.state) ? (window.appState.state.playerId || window.appState.state.walletAddress) : null);

    if (!sb || !pid) {
      if (window.triggerToast) window.triggerToast("Please connect your wallet to harvest PGT!", "warning");
      return;
    }

    this._radarPgtClaimInProgress = true;
    const wrapper = document.getElementById('radar-pgt-coin-wrapper');
    if (wrapper) {
      wrapper.style.opacity = '0.5';
      wrapper.style.pointerEvents = 'none';
    }

    try {
      const { data, error } = await sb.rpc('claim_polyspace_radar_harvest', {
        p_player_id: String(pid).toLowerCase(),
        p_gamble_double: false
      });

      if (!error && data && data.success) {
        this._radarPgtClaimsToday = parseInt(data.claims_today, 10);
        if (data.max_daily !== undefined && data.max_daily !== null) {
          this._radarPgtMaxDaily = parseInt(data.max_daily, 10);
        }
        this._radarPgtCoinSpawned = false;
        this._radarPgtTokenScreenPos = null;
        this._radarPgtTokenNormalized = null;

        // Authoritatively update PGT balance in app state
        if (data.new_balance !== undefined && window.appState) {
          window.appState.update({ balancePgt: parseFloat(parseFloat(data.new_balance).toFixed(2)) });
        }

        const rewardVal = parseFloat(data.reward_pgt || 0).toFixed(2);
        const laserMult = parseFloat(data.laser_mult || this.getLaserMultiplier(this.state.laserLevel || 1)).toFixed(2);

        try {
          if (data.is_jackpot && window.confetti) {
            window.confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
          }
          if (window.sfx && typeof window.sfx.playDeposit === 'function') {
            window.sfx.playDeposit();
          } else if (window.sfx && typeof window.sfx.playLaser === 'function') {
            window.sfx.playLaser();
          }
        } catch (e) {}
        const msg = data.is_jackpot 
          ? `🌟 SUPERNOVA JACKPOT! +${rewardVal} PGT Harvested (x${laserMult} Laser Bonus)!` 
          : `✨ Radar PGT Harvested: +${rewardVal} PGT (x${laserMult} Laser Bonus)!`;
        if (window.triggerToast) {
          window.triggerToast(msg, "success");
        }

        this.updateRadarHarvestUI(this._radarPgtClaimsToday, data.claims_remaining, this._radarPgtMaxDaily);

        // Schedule next coin after ~30-45 seconds (3-4x more rare) if remaining < dailyLimit
        if (this._radarPgtClaimsToday < this.getRadarHarvestDailyLimit()) {
          this.scheduleNextRadarPgtCoin(Math.random() * 15000 + 30000);
        }
      } else {
        const err = (data && data.error) || (error && error.message) || 'Harvest failed';
        if (window.triggerToast) window.triggerToast(`⚠️ ${err}`, "warning");
        if (wrapper) {
          wrapper.style.opacity = '1';
          wrapper.style.pointerEvents = 'auto';
        }
      }
    } catch (err) {
      console.warn('[claimRadarPgtHarvest Exception]', err);
      if (wrapper) {
        wrapper.style.opacity = '1';
        wrapper.style.pointerEvents = 'auto';
      }
    } finally {
      this._radarPgtClaimInProgress = false;
    }
  }

  updateRadarHarvestUI(claimsToday, claimsRemaining, maxDaily = null) {
    const countEl = document.getElementById('radar-harvest-count');
    const badgeEl = document.getElementById('radar-harvest-badge');
    const subtitleEl = document.getElementById('radar-harvest-subtitle');
    const indicatorEl = document.getElementById('radar-harvest-status-indicator');
    const laserBadge = document.getElementById('radar-laser-badge');
    const dailyLimit = (typeof maxDaily === 'number' && maxDaily > 0) ? maxDaily : this.getRadarHarvestDailyLimit();
    const vipTag = dailyLimit > 10 ? ' <span style="color:#ffd700; font-size:0.65rem;">(VIP 2x)</span>' : '';

    const laserLvl = (this.state && this.state.laserLevel) || 1;
    const mult = this.getLaserMultiplier(laserLvl);
    const pct = Math.round((mult - 1.0) * 100);
    const minYield = (0.5 * mult).toFixed(1);
    const maxYield = (10.0 * mult).toFixed(1);

    if (laserBadge) {
      laserBadge.innerText = `🔬 Laser: Lvl ${laserLvl} (+${pct}% Yield / ${mult.toFixed(2)}x)`;
    }

    if (countEl) countEl.innerText = claimsToday;

    if (claimsToday >= dailyLimit) {
      if (badgeEl) {
        badgeEl.style.background = 'rgba(255, 170, 0, 0.15)';
        badgeEl.style.borderColor = 'var(--color-warning)';
        badgeEl.style.color = '#ffd700';
        badgeEl.innerHTML = `🪙 Radar Harvest: <strong style="color:#fff;">${claimsToday} / ${dailyLimit}</strong> (Capped)${vipTag}`;
      }
      if (subtitleEl) {
        if (dailyLimit <= 10) {
          subtitleEl.innerHTML = `Daily harvest limit reached (${claimsToday}/${dailyLimit}) • Resets at 00:00 UTC • <a href="javascript:void(0)" onclick="if(window.switchTab) window.switchTab('profile');" style="color:#00f0ff; font-weight:800; text-decoration:underline;">👑 Become VIP for 2x (20/day)!</a>`;
        } else {
          subtitleEl.innerText = `Daily harvest limit reached (${claimsToday}/${dailyLimit}) • Resets at 00:00 UTC`;
        }
        subtitleEl.style.color = '#ffd700';
      }
      if (indicatorEl) {
        indicatorEl.style.background = '#ffd700';
        indicatorEl.style.boxShadow = '0 0 8px #ffd700';
      }
      this._radarPgtCoinSpawned = false;
      this._radarPgtTokenScreenPos = null;
      this._radarPgtTokenNormalized = null;
    } else {
      if (badgeEl) {
        badgeEl.style.background = 'rgba(0, 240, 255, 0.15)';
        badgeEl.style.borderColor = 'rgba(0, 240, 255, 0.4)';
        badgeEl.style.color = '#00f0ff';
        badgeEl.innerHTML = `🪙 Radar Harvest: <strong style="color:#fff;">${claimsToday}</strong> / ${dailyLimit} Today${vipTag}`;
      }
      if (subtitleEl) {
        if (this._radarPgtCoinSpawned) {
          subtitleEl.innerHTML = `<span style="color:#00ff88; font-weight:800;">✨ Cosmic PGT Anomaly Intercepted!</span> Click token to harvest (${minYield} – ${maxYield} PGT)`;
        } else {
          subtitleEl.innerText = `Cosmic PGT tokens drift across tactical radar • Click token to harvest (${minYield} – ${maxYield} PGT)`;
          subtitleEl.style.color = 'var(--text-muted)';
        }
      }
      if (indicatorEl) {
        indicatorEl.style.background = this._radarPgtCoinSpawned ? '#00f0ff' : '#00ff88';
        indicatorEl.style.boxShadow = this._radarPgtCoinSpawned ? '0 0 10px #00f0ff' : '0 0 8px #00ff88';
      }
    }
  }
}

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
