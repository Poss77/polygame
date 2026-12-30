// Auto-extracted from space.js (L116-L1286)
class EngineCoreUIMixin {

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
    s.type = 'module';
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

    // Base Starship rarity multiplier in PolySpace (Rare 1.1x, Epic 1.2x, Legendary 1.3x, Mythic 1.5x, Celestial 1.75x)
    const tierName = String(rarity.tier || rarity || '').toLowerCase();
    const mult = rarity.baseEarnMultiplier || rarity.earnMultiplier || (
      tierName === 'celestial' ? 1.75 :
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

}

const descriptors = Object.getOwnPropertyDescriptors(EngineCoreUIMixin.prototype);
delete descriptors.constructor;
export const engineCoreUIMethods = descriptors;
