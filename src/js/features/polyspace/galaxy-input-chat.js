// Auto-extracted from src/js/features/polyspace-galaxy.js (L956-L1719)
class GalaxyInputChatMixin {
  // --------------------------------------------------------------------------
  // 2. INPUT & SANDBOX CONTROLS
  // --------------------------------------------------------------------------
  updateUpgrades() {
    const ps = (window.polySpace && window.polySpace.state) ? window.polySpace.state : {};
    this.shieldLevel = Math.max(1, parseInt(ps.shieldLevel, 10) || 1);
    this.turretLevel = Math.max(1, parseInt(ps.turretLevel, 10) || 1);
    this.warpLevel = Math.max(1, parseInt(ps.warpLevel, 10) || 1);

    const avg = Math.round((this.shieldLevel + this.turretLevel + this.warpLevel) / 3);
    const tierBadge = document.getElementById('ship-tier-badge');
    if (tierBadge) {
      const tier = avg >= 40 ? 'Tier 5 Singularity Titan' : avg >= 30 ? 'Tier 4 Dreadnought' : avg >= 20 ? 'Tier 3 Battlecruiser' : avg >= 10 ? 'Tier 2 Frigate' : 'Tier 1 Scout';
      tierBadge.innerText = `${tier} (Avg Lvl ${avg})`;
    }

    // If currently inside 3D battle, live-scale player ship stats immediately!
    if (this.mode === 'combat3d' && this.player3D) {
      const newMaxShield = 400 + this.shieldLevel * 120;
      this.player3D.maxShield = newMaxShield;
      this.player3D.shield = Math.min(newMaxShield, this.player3D.shield + 200);
      this.update3DHUD();
    }
  }

  maxAllUpgrades() {
    document.getElementById('slider-shield').value = 50;
    document.getElementById('slider-turret').value = 50;
    document.getElementById('slider-warp').value = 50;
    this.updateUpgrades();
    this.showToast('⚡ All Ship Upgrades set to MAX LEVEL 50! Ready for System #50!');
  }

  showToast(msg) {
    const el = document.getElementById('psg-toast-banner');
    if (!el) return;
    el.innerText = msg;
    el.style.display = 'block';
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => { el.style.display = 'none'; }, 3600);
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.width = rect.width || window.innerWidth;
    this.height = rect.height || (window.innerHeight - 62);
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  initEvents() {
    this.keys = {};
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.useKeyboardSteer = false;

    window.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) || '';
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);
      if (isTyping || this.paused) return;

      this.keys[e.code] = true;
      this._markOwnActivity();
      if (this.mode === 'combat3d' && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        this.useKeyboardSteer = true;
        e.preventDefault();
      }
      if (this.mode === 'galaxy' && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'Space') {
        if (this.mode === 'combat3d') {
          e.preventDefault();
          if (!e.repeat) this.fireHomingMissile();
        } else if (this.mode === 'galaxy') {
          e.preventDefault();
          if (!e.repeat && this.funLaserCd2D <= 0) this.fireFunLaser2D();
        }
      }
      if (e.code === 'KeyE' && this.mode === 'combat3d' && !e.repeat) {
        this.fireHomingMissile();
      }
      if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyQ') && this.mode === 'combat3d' && !e.repeat) {
        e.preventDefault();
        this.triggerBarrelRoll();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
    window.addEventListener('blur', () => {
      this.keys = {};
    });

    // Canvas Mouse Events for both 2D Galaxy and 3D Dogfight
    this.canvas.addEventListener('mousedown', (e) => {
      this._markOwnActivity();
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      if (this.mode === 'galaxy') {
        if (e.button === 2 || e.shiftKey) {
          this.isPanning = true;
          this.followShip2D = false;
          this.panStartX = mx;
          this.panStartY = my;
          this.panOriginX = this.camX;
          this.panOriginY = this.camY;
          return;
        }
        this.panMoved = false;
        this.isPanning = true;
        this.panStartX = mx;
        this.panStartY = my;
        this.panOriginX = this.camX;
        this.panOriginY = this.camY;
      } else if (this.mode === 'combat3d') {
        if (e.button === 0) this.mouseDown = true;
        if (e.button === 2) this.fireHomingMissile();
      }
    });

    window.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      if (this.useKeyboardSteer && Math.hypot(mx - this.mouseX, my - this.mouseY) > 4) {
        this.useKeyboardSteer = false;
      }
      this.mouseX = mx;
      this.mouseY = my;

      if (this.mode === 'galaxy' && this.isPanning) {
        const dx = mx - this.panStartX;
        const dy = my - this.panStartY;
        if (Math.hypot(dx, dy) > 6) {
          this.panMoved = true;
          this.followShip2D = false;
          const B = this.galaxyBound;
          const VB = this.voidBound || 12200;
          this.camX = Math.max(-VB, Math.min(B, this.panOriginX - dx / this.camZoom));
          this.camY = Math.max(-VB, Math.min(B, this.panOriginY - dy / this.camZoom));
        }
      } else if (this.mode === 'galaxy' && this._isFullscreen && !this.paused && this.worldBoss) {
        if (mx >= 0 && my >= 0 && mx <= rect.width && my <= rect.height) {
          const world = this.screenToWorld(mx, my);
          this.updateBossHoverTooltip(world.x, world.y, this.camZoom, e.clientX, e.clientY);
        } else {
          this.hideBossHoverTooltip();
        }
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (this.mode === 'galaxy' && this.isPanning) {
        this.isPanning = false;
        if (!this.panMoved && e.button === 0) {
          const rect = this.canvas.getBoundingClientRect();
          const mx = e.clientX - rect.left;
          const my = e.clientY - rect.top;
          this.handleGalaxyClick(mx, my);
        }
      }
      if (e.button === 0) this.mouseDown = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('wheel', (e) => {
      if (this.mode !== 'galaxy') return;
      e.preventDefault();
      this._introZoomTarget = null;
      const factor = e.deltaY < 0 ? 1.16 : 0.86;
      this.camZoom = Math.max(0.06, Math.min(3.0, this.camZoom * factor));
      this._updateFullscreenZoomUI();
    }, { passive: false });

    // ==================== MOBILE TOUCH CONTROLS ====================
    this.isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    this.autoFire3D = this.isTouchDevice;
    this.touchFiring = false;
    this.touchStick = { active: false, id: null, originX: 0, originY: 0, curX: 0, curY: 0, nx: 0, ny: 0 };
    this.touchPinch = { active: false, startDist: 0, startZoom: 1 };
    this.touchPanId = null;

    // Wire Mobile Hold-to-Fire Button
    const fireBtn = document.getElementById('btn-mobile-fire');
    if (fireBtn) {
      const startFire = (e) => { e.preventDefault(); this.touchFiring = true; fireBtn.classList.add('pressed'); };
      const endFire = (e) => { e.preventDefault(); this.touchFiring = false; fireBtn.classList.remove('pressed'); };
      fireBtn.addEventListener('touchstart', startFire, { passive: false });
      fireBtn.addEventListener('touchend', endFire, { passive: false });
      fireBtn.addEventListener('touchcancel', endFire, { passive: false });
      fireBtn.addEventListener('mousedown', startFire);
      window.addEventListener('mouseup', () => { this.touchFiring = false; fireBtn.classList.remove('pressed'); });
    }

    this.canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this._markOwnActivity();
      const rect = this.canvas.getBoundingClientRect();
      if (this.mode === 'galaxy') {
        if (e.touches.length === 2) {
          const t0 = e.touches[0], t1 = e.touches[1];
          this.touchPinch.active = true;
          this.touchPinch.startDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
          this.touchPinch.startZoom = this.camZoom;
          this.isPanning = false;
          return;
        }
        if (e.touches.length === 1) {
          const t = e.touches[0];
          this.touchPanId = t.identifier;
          this.panMoved = false;
          this.isPanning = true;
          this.panStartX = t.clientX - rect.left;
          this.panStartY = t.clientY - rect.top;
          this.panOriginX = this.camX;
          this.panOriginY = this.camY;
        }
      } else if (this.mode === 'combat3d') {
        // Spawn Floating Virtual Flight Stick wherever thumb lands on canvas
        for (const t of e.changedTouches) {
          if (!this.touchStick.active) {
            const tx = t.clientX - rect.left;
            const ty = t.clientY - rect.top;
            this.touchStick = { active: true, id: t.identifier, originX: tx, originY: ty, curX: tx, curY: ty, nx: 0, ny: 0 };
          }
        }
      }
    }, { passive: false });

    this.canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      if (this.mode === 'galaxy') {
        if (e.touches.length === 2 && this.touchPinch.active) {
          const t0 = e.touches[0], t1 = e.touches[1];
          const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
          const scale = dist / this.touchPinch.startDist;
          this.camZoom = Math.max(0.06, Math.min(3.0, this.touchPinch.startZoom * scale));
          this._updateFullscreenZoomUI();
          return;
        }
        if (this.isPanning && e.touches.length === 1) {
          const t = e.touches[0];
          const mx = t.clientX - rect.left;
          const my = t.clientY - rect.top;
          const dx = mx - this.panStartX;
          const dy = my - this.panStartY;
          if (Math.hypot(dx, dy) > 8) {
            this.panMoved = true;
            this.followShip2D = false;
            const B = this.galaxyBound;
            const VB = this.voidBound || 12200;
            this.camX = Math.max(-VB, Math.min(B, this.panOriginX - dx / this.camZoom));
            this.camY = Math.max(-VB, Math.min(B, this.panOriginY - dy / this.camZoom));
          }
        }
      } else if (this.mode === 'combat3d' && this.touchStick.active) {
        for (const t of e.touches) {
          if (t.identifier === this.touchStick.id) {
            const tx = t.clientX - rect.left;
            const ty = t.clientY - rect.top;
            const maxR = 62;
            const dx = tx - this.touchStick.originX;
            const dy = ty - this.touchStick.originY;
            const d = Math.hypot(dx, dy) || 1;
            const clamped = Math.min(maxR, d);
            this.touchStick.curX = this.touchStick.originX + (dx / d) * clamped;
            this.touchStick.curY = this.touchStick.originY + (dy / d) * clamped;
            this.touchStick.nx = (this.touchStick.curX - this.touchStick.originX) / maxR;
            this.touchStick.ny = (this.touchStick.curY - this.touchStick.originY) / maxR;
          }
        }
      }
    }, { passive: false });

    const endTouch = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (this.mode === 'galaxy') {
        if (e.touches.length < 2) this.touchPinch.active = false;
        if (this.isPanning && e.touches.length === 0) {
          this.isPanning = false;
          if (!this.panMoved && e.changedTouches.length > 0) {
            const t = e.changedTouches[0];
            this.handleGalaxyClick(t.clientX - rect.left, t.clientY - rect.top);
          }
        }
      } else if (this.mode === 'combat3d') {
        for (const t of e.changedTouches) {
          if (this.touchStick.active && t.identifier === this.touchStick.id) {
            this.touchStick = { active: false, id: null, originX: 0, originY: 0, curX: 0, curY: 0, nx: 0, ny: 0 };
          }
        }
      }
    };
    this.canvas.addEventListener('touchend', endTouch, { passive: false });
    this.canvas.addEventListener('touchcancel', endTouch, { passive: false });
  }

  adjustZoom(factor) {
    this.camZoom = Math.max(0.06, Math.min(3.0, this.camZoom * factor));
    this._updateFullscreenZoomUI();
  }

  _updateFullscreenZoomUI() {
    const disp = document.getElementById('psg-fs-zoom-display');
    if (disp) {
      const z = this.camZoom || 1.0;
      disp.innerText = `${z < 1.0 ? z.toFixed(2) : z.toFixed(1)}x`;
    }
  }

  // --------------------------------------------------------------------------
  // 2B. LIVE GALAXY COMMS CHAT PANEL (SUPABASE REALTIME BROADCAST)
  // --------------------------------------------------------------------------
  initGalaxyChatUI() {
    this.galaxyChatMessages = this.galaxyChatMessages || [];
    this._galaxyChatIds = this._galaxyChatIds || new Set();
    this._galaxyChatUnread = 0;
    this._lastGalaxyChatSentAt = 0;
    this._setGalaxyChatCollapsed(!this._isFullscreen || window.innerWidth <= 720);
    if (this.galaxyChatMessages.length === 0) {
      this._onIncomingGalaxyChat({
        id: 'sys-welcome',
        system: true,
        text: '📡 Live Galaxy Comms online. Tap 📍 to share your coordinates!'
      });
    }
  }

  _setGalaxyChatCollapsed(collapsed) {
    this._galaxyChatCollapsed = Boolean(collapsed);
    const panel = document.getElementById('psg-chat-panel');
    const toggleBtn = document.getElementById('psg-chat-toggle-btn');
    const unreadEl = document.getElementById('psg-chat-unread');
    if (panel) panel.classList.toggle('collapsed', this._galaxyChatCollapsed);
    if (toggleBtn) toggleBtn.innerText = this._galaxyChatCollapsed ? '+' : '−';
    if (!this._galaxyChatCollapsed) {
      this._galaxyChatUnread = 0;
      if (unreadEl) unreadEl.style.display = 'none';
      const box = document.getElementById('psg-chat-messages');
      if (box) box.scrollTop = box.scrollHeight;
    }
  }

  toggleGalaxyChat() {
    this._setGalaxyChatCollapsed(!this._galaxyChatCollapsed);
  }

  flyToChatCoords(x, y) {
    const nx = Number(x);
    const ny = Number(y);
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) return;
    const clamped = this.clampGalaxyPos(Math.round(nx), Math.round(ny), this.ship2D.x, this.ship2D.y);
    this.ship2D.targetX = clamped.x;
    this.ship2D.targetY = clamped.y;
    this.followShip2D = true;
    this.showToast(`🧭 Autopilot locked to (${clamped.x}, ${clamped.y})!`);
  }

  _getBookmarksStorageKey() {
    const pid = (typeof window !== 'undefined' && window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress)) || 'guest';
    return `psg_galaxy_bookmarks_${String(pid).toLowerCase()}`;
  }

  _loadBookmarks() {
    try {
      const raw = localStorage.getItem(this._getBookmarksStorageKey());
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
    } catch (e) {
      return [];
    }
  }

  _saveBookmarks(list) {
    try {
      localStorage.setItem(this._getBookmarksStorageKey(), JSON.stringify((list || []).slice(0, 12)));
    } catch (e) {}
  }

  _escBookmarkHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch] || ch));
  }

  closeBookmarksModal() {
    const modal = document.getElementById('psg-bookmarks-modal');
    if (modal) modal.style.display = 'none';
  }

  saveCurrentBookmark() {
    const inp = document.getElementById('psg-bm-name-input');
    const curX = Math.round(Number(this.ship2D?.x || 0));
    const curY = Math.round(Number(this.ship2D?.y || 0));
    const rawName = inp ? String(inp.value || '').trim() : '';
    const name = (rawName || `Sector (${curX}, ${curY})`).slice(0, 28);
    const list = this._loadBookmarks();
    if (list.length >= 12) {
      this.showToast('📌 Bookmark limit reached (12 max). Remove one first.');
      return;
    }
    list.unshift({
      id: `bm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      x: curX,
      y: curY,
      createdAt: Date.now()
    });
    this._saveBookmarks(list);
    this.showToast(`📌 Saved bookmark "${name}" (${curX}, ${curY})`);
    this.openBookmarksModal();
  }

  deleteBookmark(bmId) {
    const next = this._loadBookmarks().filter(b => b.id !== bmId);
    this._saveBookmarks(next);
    this.openBookmarksModal();
  }

  flyToBookmark(x, y, label = '') {
    this.closeBookmarksModal();
    this.flyToChatCoords(x, y);
    if (label) {
      this.showToast(`🧭 Autopilot locked to ${label} (${Math.round(x)}, ${Math.round(y)})!`);
    }
  }

  openBookmarksModal() {
    let modal = document.getElementById('psg-bookmarks-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'psg-bookmarks-modal';
      modal.style.cssText = 'display:none; position:fixed; inset:0; width:100vw; height:100vh; height:100dvh; background:rgba(2,6,18,0.86); backdrop-filter:blur(6px); z-index:100000035; align-items:center; justify-content:center; padding:12px; color:#f8fafc;';
      modal.onclick = (ev) => {
        if (ev.target === modal) this.closeBookmarksModal();
      };
      document.body.appendChild(modal);
    }
    const host = document.fullscreenElement || document.body;
    if (host && modal.parentElement !== host) {
      host.appendChild(modal);
    }

    const curX = Math.round(Number(this.ship2D?.x || 0));
    const curY = Math.round(Number(this.ship2D?.y || 0));

    // Suggest nearest named star system for convenience
    let defaultLabel = `Sector (${curX}, ${curY})`;
    if (Array.isArray(this.systems) && this.systems.length > 0) {
      let bestSys = null;
      let bestD = Infinity;
      for (const s of this.systems) {
        const d = Math.hypot((s.x || 0) - curX, (s.y || 0) - curY);
        if (d < bestD) { bestD = d; bestSys = s; }
      }
      if (bestSys && bestD <= 450 && bestSys.name) {
        defaultLabel = String(bestSys.name).slice(0, 28);
      }
    }

    const curWeek = this._getUtcIsoWeekKey();
    if (!this.weeklyBlackHole || this.weeklyBlackHole.weekKey !== curWeek) {
      this.weeklyBlackHole = this.generateWeeklyBlackHole();
    }
    const bh = this.weeklyBlackHole;
    const presets = [
      { icon: '🌍', name: 'Terra Command', sub: 'Home Base & Codex', x: 0, y: 0, color: '#34d399' },
      { icon: '🛸', name: 'Starforge Prime', sub: 'Starship Mint, Burn & Fusion', x: Math.round(this.starforgeStation?.x ?? 300), y: Math.round(this.starforgeStation?.y ?? 700), color: '#f0abfc' },
      { icon: '🏦', name: 'Vault Citadel', sub: 'PGT & Ore Staking', x: Math.round(this.stakingStation?.x ?? 1220), y: Math.round(this.stakingStation?.y ?? -1020), color: '#fde047' },
      { icon: '⚔️', name: 'Colosseum Prime', sub: 'Open Duel Arena (24h)', x: Math.round(this.duelArena?.x ?? -1220), y: Math.round(this.duelArena?.y ?? 1020), color: '#ff4d79' },
      { icon: '🌀', name: bh?.name || 'Weekly Black Hole Rift', sub: 'Weekly Rift Event', x: Math.round(bh?.x ?? -4800), y: Math.round(bh?.y ?? 4800), color: '#c084fc' }
    ];

    const presetsHtml = presets.map(p => {
      const dist = Math.round(Math.hypot(p.x - curX, p.y - curY));
      return `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:7px 10px; background:rgba(15,23,42,0.75); border:1px solid rgba(255,255,255,0.1); border-radius:8px;">
          <div style="min-width:0;">
            <div style="font-size:0.8rem; font-weight:800; color:${p.color}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${p.icon} ${this._escBookmarkHtml(p.name)}</div>
            <div style="font-size:0.68rem; color:#94a3b8; font-family:monospace;">(${p.x}, ${p.y}) • ${dist.toLocaleString()}u away • ${p.sub}</div>
          </div>
          <button type="button" onclick="window.PolySpaceGalaxy.instance.flyToBookmark(${p.x}, ${p.y}, '${this._escBookmarkHtml(p.name).replace(/'/g, '')}')" style="background:rgba(0,240,255,0.16); border:1px solid #00f0ff; color:#fff; border-radius:6px; padding:5px 10px; font-size:0.72rem; font-weight:800; cursor:pointer; flex-shrink:0;">🧭 Fly</button>
        </div>
      `;
    }).join('');

    const saved = this._loadBookmarks();
    const savedHtml = saved.length === 0
      ? '<div style="text-align:center; padding:12px; font-size:0.74rem; color:#64748b; border:1px dashed rgba(255,255,255,0.12); border-radius:8px;">No custom bookmarks yet. Save your current coordinates above!</div>'
      : saved.map(bm => {
          const bx = Math.round(Number(bm.x || 0));
          const by = Math.round(Number(bm.y || 0));
          const dist = Math.round(Math.hypot(bx - curX, by - curY));
          const safeName = this._escBookmarkHtml(bm.name || 'Saved Sector');
          const safeId = this._escBookmarkHtml(bm.id);
          return `
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:7px 10px; background:rgba(15,23,42,0.85); border:1px solid rgba(192,132,252,0.28); border-radius:8px;">
              <div style="min-width:0; flex:1;">
                <div style="font-size:0.8rem; font-weight:800; color:#e9d5ff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">📌 ${safeName}</div>
                <div style="font-size:0.68rem; color:#94a3b8; font-family:monospace;">(${bx}, ${by}) • ${dist.toLocaleString()}u away</div>
              </div>
              <div style="display:flex; gap:5px; flex-shrink:0;">
                <button type="button" onclick="window.PolySpaceGalaxy.instance.flyToBookmark(${bx}, ${by})" style="background:rgba(0,240,255,0.16); border:1px solid #00f0ff; color:#fff; border-radius:6px; padding:4px 9px; font-size:0.72rem; font-weight:800; cursor:pointer;">🧭 Fly</button>
                <button type="button" onclick="window.PolySpaceGalaxy.instance.deleteBookmark('${safeId}')" style="background:rgba(255,0,85,0.15); border:1px solid rgba(255,0,85,0.45); color:#fda4af; border-radius:6px; padding:4px 8px; font-size:0.72rem; font-weight:800; cursor:pointer;" title="Delete Bookmark">✕</button>
              </div>
            </div>
          `;
        }).join('');

    modal.innerHTML = `
      <div style="background:linear-gradient(155deg,#0a1228,#040814); border:2px solid #c084fc; border-radius:14px; width:100%; max-width:460px; max-height:88vh; overflow-y:auto; padding:16px 18px; box-shadow:0 0 38px rgba(192,132,252,0.3);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <div>
            <div style="font-size:0.66rem; color:#d8b4fe; font-weight:900; letter-spacing:0.8px;">GALAXY NAVIGATION</div>
            <h3 style="margin:2px 0 0; font-size:1.05rem; font-weight:900; color:#fff;">📌 Coordinate Bookmarks</h3>
          </div>
          <button type="button" onclick="window.PolySpaceGalaxy.instance.closeBookmarksModal()" style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.2); color:#cbd5e1; border-radius:7px; padding:4px 9px; font-size:0.8rem; font-weight:800; cursor:pointer;">✕</button>
        </div>

        <div style="background:rgba(0,240,255,0.07); border:1px solid rgba(0,240,255,0.28); border-radius:9px; padding:9px 10px; margin-bottom:12px;">
          <div style="font-size:0.7rem; color:#67e8f9; font-weight:800; margin-bottom:6px;">📍 Save Current Position: <span style="font-family:monospace; color:#00ff88;">(${curX}, ${curY})</span></div>
          <div style="display:flex; gap:6px;">
            <input id="psg-bm-name-input" type="text" maxlength="28" value="${this._escBookmarkHtml(defaultLabel)}" placeholder="Bookmark name..." style="flex:1; min-width:0; background:rgba(2,6,18,0.9); border:1px solid rgba(192,132,252,0.45); color:#fff; border-radius:6px; padding:6px 9px; font-size:0.76rem; outline:none;" onkeydown="if(event.key==='Enter'){event.preventDefault();window.PolySpaceGalaxy.instance.saveCurrentBookmark();}" />
            <button type="button" onclick="window.PolySpaceGalaxy.instance.saveCurrentBookmark()" style="background:linear-gradient(135deg,#a855f7,#6366f1); border:none; color:#fff; border-radius:6px; padding:6px 12px; font-size:0.75rem; font-weight:900; cursor:pointer; flex-shrink:0;">+ Save</button>
          </div>
        </div>

        <div style="font-size:0.68rem; color:#94a3b8; font-weight:900; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:6px;">Pinned Landmarks</div>
        <div style="display:flex; flex-direction:column; gap:6px; margin-bottom:12px;">${presetsHtml}</div>

        <div style="font-size:0.68rem; color:#94a3b8; font-weight:900; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:6px;">Saved Sectors (${saved.length}/12)</div>
        <div style="display:flex; flex-direction:column; gap:6px;">${savedHtml}</div>
      </div>
    `;
    modal.style.display = 'flex';
  }

  _onIncomingGalaxyChat(payload) {
    if (!payload || !payload.text) return;
    this.galaxyChatMessages = this.galaxyChatMessages || [];
    this._galaxyChatIds = this._galaxyChatIds || new Set();
    const msgId = String(payload.id || `${payload.ts || Date.now()}-${Math.random()}`);
    if (this._galaxyChatIds.has(msgId)) return;
    this._galaxyChatIds.add(msgId);
    this.galaxyChatMessages.push({
      id: msgId,
      system: !!payload.system,
      color: payload.color || null,
      username: String(payload.username || 'Pilot').slice(0, 24),
      rarity: String(payload.rarity || 'Pilot'),
      text: String(payload.text).slice(0, 140),
      x: (payload.x !== null && payload.x !== undefined && Number.isFinite(Number(payload.x))) ? Math.round(Number(payload.x)) : null,
      y: (payload.y !== null && payload.y !== undefined && Number.isFinite(Number(payload.y))) ? Math.round(Number(payload.y)) : null,
      ts: payload.ts || Date.now()
    });
    if (this.galaxyChatMessages.length > 40) {
      this.galaxyChatMessages.shift();
    }
    if (this._galaxyChatCollapsed && !payload.system) {
      this._galaxyChatUnread = (this._galaxyChatUnread || 0) + 1;
      const unreadEl = document.getElementById('psg-chat-unread');
      if (unreadEl) {
        unreadEl.innerText = this._galaxyChatUnread > 9 ? '9+' : String(this._galaxyChatUnread);
        unreadEl.style.display = 'inline-block';
      }
    }
    this._renderGalaxyChatMessages();
  }

  _renderGalaxyChatMessages() {
    const box = document.getElementById('psg-chat-messages');
    if (!box) return;
    box.innerHTML = (this.galaxyChatMessages || []).map((m) => {
      const coordBtn = (m.x !== null && m.y !== null)
        ? `<button type="button" class="psg-chat-coord" onclick="window.PolySpaceGalaxy.instance.flyToChatCoords(${m.x}, ${m.y})" title="Click to fly to (${m.x}, ${m.y})">📍${m.x},${m.y}</button>`
        : '';
      if (m.system) {
        const sysColor = m.color || '#67e8f9';
        return `<div class="psg-chat-msg" style="color:${sysColor}; font-size:0.66rem; opacity:0.92;">${this._escapeHtml(m.text)}${coordBtn}</div>`;
      }
      const nameColor = m.rarity === 'Celestial' ? '#f0abfc' : (m.rarity === 'Mythic' ? '#ffd700' : (m.rarity === 'Legendary' ? '#c084fc' : '#38bdf8'));
      const nameGlow = m.rarity === 'Celestial' ? 'text-shadow:0 0 8px rgba(240,171,252,0.65);' : '';
      return `<div class="psg-chat-msg"><span style="color:${nameColor}; font-weight:800; ${nameGlow}">${this._escapeHtml(m.username)}:</span> <span>${this._escapeHtml(m.text)}</span>${coordBtn}</div>`;
    }).join('');
    box.scrollTop = box.scrollHeight;
  }

  broadcastGalaxyActivity(type, text, coords = null, color = '#00f0ff') {
    if (!text) return;
    const { pid } = this._getSupabaseAndPlayerId();
    const now = Date.now();
    const payload = {
      id: `act-${(pid || 'anon').slice(0, 6)}-${now}-${Math.floor(Math.random() * 9999)}`,
      type: String(type || 'event'),
      text: String(text).slice(0, 140),
      x: (coords && Number.isFinite(Number(coords.x))) ? Math.round(Number(coords.x)) : null,
      y: (coords && Number.isFinite(Number(coords.y))) ? Math.round(Number(coords.y)) : null,
      color: color || '#00f0ff',
      ts: now
    };
    this._onIncomingGalaxyActivity(payload);
    if (this.livePresenceChannel && typeof this.livePresenceChannel.send === 'function') {
      this.livePresenceChannel.send({
        type: 'broadcast',
        event: 'galaxy_activity',
        payload
      }).catch(() => {});
    }
  }

  _onIncomingGalaxyActivity(payload) {
    if (!payload || !payload.text) return;
    this._activityFeedIds = this._activityFeedIds || new Set();
    const actId = String(payload.id || `${payload.ts || Date.now()}-${Math.random()}`);
    if (this._activityFeedIds.has(actId)) return;
    this._activityFeedIds.add(actId);
    if (this._activityFeedIds.size > 80) {
      const firstKey = this._activityFeedIds.values().next().value;
      if (firstKey) this._activityFeedIds.delete(firstKey);
    }

    const accent = payload.color || '#00f0ff';
    const feedEl = document.getElementById('psg-activity-feed');
    if (feedEl) {
      const item = document.createElement('div');
      item.className = 'psg-feed-item';
      item.style.borderLeftColor = accent;
      const hasCoords = payload.x !== null && payload.x !== undefined && payload.y !== null && payload.y !== undefined;
      const coordHtml = hasCoords
        ? `<button type="button" class="psg-chat-coord" style="flex-shrink:0;" onclick="event.stopPropagation(); window.PolySpaceGalaxy.instance.flyToChatCoords(${Math.round(payload.x)}, ${Math.round(payload.y)})" title="Autopilot to (${Math.round(payload.x)}, ${Math.round(payload.y)})">📍</button>`
        : '';
      item.innerHTML = `<span style="color:${accent}; font-size:0.62rem; font-weight:900; letter-spacing:0.4px; flex-shrink:0;">LIVE</span><span style="flex:1; min-width:0;">${this._escapeHtml(payload.text)}</span>${coordHtml}`;
      feedEl.appendChild(item);
      while (feedEl.children.length > 3) {
        feedEl.removeChild(feedEl.firstChild);
      }
      setTimeout(() => { item.style.opacity = '0'; }, 9200);
      setTimeout(() => { if (item.parentElement) item.parentElement.removeChild(item); }, 9800);
    }

    // Also mirror into Galaxy Comms as a compact live system event
    this._onIncomingGalaxyChat({
      id: `chat-${actId}`,
      system: true,
      color: accent,
      text: `📡 [LIVE] ${payload.text}`,
      x: payload.x,
      y: payload.y,
      ts: payload.ts || Date.now()
    });
  }

  async loadGalaxyChatHistory() {
    const { sb } = this._getSupabaseAndPlayerId();
    if (!sb) return;
    try {
      const { data, error } = await sb.rpc('get_polyspace_galaxy_chat', { p_limit: 30 });
      if (error || !data || !Array.isArray(data.messages)) return;
      if (data.messages.length > 0) {
        // Remove welcome placeholder if real persisted messages exist
        this.galaxyChatMessages = (this.galaxyChatMessages || []).filter(m => m.id !== 'sys-welcome');
        const prevCollapsed = this._galaxyChatCollapsed;
        this._galaxyChatCollapsed = false; // don't trigger unread badge for initial history load
        for (const m of data.messages) {
          this._onIncomingGalaxyChat(m);
        }
        this._galaxyChatCollapsed = prevCollapsed;
      }
    } catch (err) {
      console.warn('[PolySpaceGalaxy] loadGalaxyChatHistory warning:', err);
    }
  }

  async sendGalaxyChat(pinCoords = false) {
    const input = document.getElementById('psg-chat-input');
    const rawText = input ? input.value.trim() : '';
    const text = rawText || (pinCoords ? 'Meet me at my coordinates!' : '');
    if (!text) return;

    const now = Date.now();
    if (now - (this._lastGalaxyChatSentAt || 0) < 1800) {
      this.showToast('⏳ Slow down pilot — wait 2s between messages.');
      return;
    }
    const { sb, pid } = this._getSupabaseAndPlayerId();
    if (!sb || !pid) {
      this.showToast('⚠️ Sign in to chat in Galaxy Comms!');
      return;
    }
    this._lastGalaxyChatSentAt = now;
    if (input) input.value = '';

    const st = (window.appState && window.appState.state) || window.PolyState || {};
    const myName = st.username || (pid.length > 10 ? `${pid.slice(0, 6)}…${pid.slice(-4)}` : pid);
    const _psShip = (window.polySpace && typeof window.polySpace.getEquippedStarshipMultiplier === 'function')
      ? window.polySpace.getEquippedStarshipMultiplier() : null;
    const myRarity = (_psShip && _psShip.ship && _psShip.ship.rarity) || 'Pilot';
    const px = pinCoords ? Math.round(this.ship2D.x) : null;
    const py = pinCoords ? Math.round(this.ship2D.y) : null;

    let payload = null;
    try {
      const { data, error } = await sb.rpc('post_polyspace_galaxy_chat', {
        p_player_id: pid,
        p_message: text.slice(0, 140),
        p_x: px,
        p_y: py,
        p_rarity: myRarity
      });
      if (!error && data && data.ok && data.msg) {
        payload = data.msg;
      } else if (data && data.error) {
        this.showToast(`⚠️ ${data.error}`);
        return;
      }
    } catch (err) {
      console.warn('[PolySpaceGalaxy] post_polyspace_galaxy_chat fallback:', err);
    }

    if (!payload) {
      payload = {
        id: `${pid.slice(0, 8)}-${now}-${Math.floor(Math.random() * 9999)}`,
        playerId: pid,
        username: myName,
        rarity: myRarity,
        text: text.slice(0, 140),
        x: px,
        y: py,
        ts: now
      };
    }

    this._onIncomingGalaxyChat(payload);
    if (this.livePresenceChannel && typeof this.livePresenceChannel.send === 'function') {
      try {
        await this.livePresenceChannel.send({
          type: 'broadcast',
          event: 'galaxy_chat',
          payload
        });
      } catch (err) {
        console.warn('[PolySpaceGalaxy] galaxy_chat send warning:', err);
      }
    }
  }

  toggleAutoFire() {
    this.autoFire3D = !this.autoFire3D;
    const btn = document.getElementById('btn-mobile-autofire');
    if (btn) {
      btn.innerText = this.autoFire3D ? '⚡ AUTO-FIRE: ON' : '⚡ AUTO-FIRE: OFF';
      btn.classList.toggle('off', !this.autoFire3D);
    }
  }

}

const descriptors = Object.getOwnPropertyDescriptors(GalaxyInputChatMixin.prototype);
delete descriptors.constructor;
export const galaxyInputChatMethods = descriptors;
