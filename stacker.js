/**
 * ============================================================================
 * POLYGAME: CYBER STACKER (PHYSICS NEON TOWER STACKING ARCADE)
 * ============================================================================
 * - 60 FPS HTML5 Canvas Physics-Based Balance & Timing Game
 * - Controls: Mouse Click, Screen Tap, Spacebar, Down Arrow, or Touch Drop Button
 * - Mechanics: Drop varied geometric blocks from a moving quantum crane.
 * - Physics: Center of Mass calculations, tower wobble, tipping instability & collapse.
 * - Precision: Perfect drops (±6px) grant combo multipliers (up to 5.0x) and stabilize tower.
 * - Aesthetics: Ascending camera from neon cyberpunk streets to cyberspace orbit.
 * - Integration: Secure Anti-Cheat session handshake and live weekly leaderboards.
 * ============================================================================
 */

class CyberStackerGame {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.container = null;

    this.width = 640;
    this.height = 480;
    this.renderScaleX = 1;
    this.renderScaleY = 1;
    this.isPlaying = false;
    this.animationId = null;
    this.lastTime = 0;

    // Camera & View
    this.cameraY = 0;
    this.targetCameraY = 0;

    // Crane State
    this.crane = {
      x: 320,
      y: 110,
      baseSpeed: 3.5,
      speed: 3.5,
      direction: 1,
      minX: 80,
      maxX: 560
    };

    // Current Dropping Block
    this.activeBlock = null;

    // Tower Stack (Array of placed blocks)
    this.tower = [];
    this.fallingDebris = [];
    this.particles = [];
    this.floatingTexts = [];
    this.notifications = [];

    // Game Metrics
    this.score = 0;
    this.floors = 0;
    this.lives = 3;
    this.combo = 1.0;
    this.comboCount = 0;
    this.goldenCoresCollected = 0;
    this.towerWobble = 0;
    this.towerWobbleVel = 0;
    this.gameTime = 0;
    this.sessionId = null;

    this._listenersAttached = false;
    this.init();
  }

  init() {
    this.ensureCanvas();
    window.addEventListener('resize', () => this.resize());

    // Keyboard Listeners
    window.addEventListener('keydown', (e) => {
      if (!e || !e.key || typeof e.key !== 'string') return;
      if ([' ', 'ArrowDown', 's', 'S', 'Enter'].includes(e.key) && this.isPlaying && !this.isPaused) {
        if (e.isTrusted !== true) {
          if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Stacker', 'untrusted_keyboard_input');
          return;
        }
        e.preventDefault();
        if (e.repeat) return;
        this.dropActiveBlock();
      }
    });

    this.bindDOMButtons();
  }

  ensureCanvas() {
    if (!this.canvas) {
      this.canvas = document.getElementById('stacker-canvas');
      this.ctx = this.canvas ? this.canvas.getContext('2d', { alpha: false }) : null;
      this.container = document.getElementById('container-stacker');
    }

    if (this.canvas && !this._listenersAttached) {
      this._listenersAttached = true;

      // Click / Tap on Canvas to drop block
      const handleDropInput = (e) => {
        if (!this.isPlaying || this.isPaused) return;
        if (!e || e.isTrusted !== true) {
          if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Stacker', 'untrusted_input');
          return;
        }
        if (e.target.closest('#stacker-start-screen') || e.target.closest('#stacker-gameover-screen') || e.target.closest('button')) {
          return;
        }
        e.preventDefault();
        this.dropActiveBlock();
      };

      this.canvas.addEventListener('mousedown', handleDropInput);
      this.canvas.addEventListener('touchstart', handleDropInput, { passive: false });

      // Fullscreen Outside Tap / Click Drop Handler:
      const handleFullscreenOutsideDrop = (e) => {
        if (!this.isPlaying || this.isPaused) return;
        // Clicks/taps directly on the canvas are handled by the canvas listener
        if (e.target === this.canvas) {
          return;
        }
        if (!e || e.isTrusted !== true) {
          if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Stacker', 'untrusted_input');
          return;
        }

        const isFullscreen = document.body.classList.contains('game-fullscreen-open') || 
                             document.getElementById('game-window-container')?.classList.contains('fullscreen-active');
        if (!isFullscreen) return;

        const panelStacker = document.getElementById('panel-game-stacker') || document.getElementById('panel-game-catcher');
        if (!panelStacker || panelStacker.style.display === 'none') return;

        // Do not trigger if tapping on overlay screens or interactive controls
        if (e.target.closest('#stacker-start-screen') || 
            e.target.closest('#stacker-gameover-screen') || 
            e.target.closest('.btn-fullscreen-close') || 
            e.target.closest('.game-header-bar') || 
            e.target.closest('.game-stats-hud') || 
            e.target.closest('button') || 
            e.target.closest('a')) {
          return;
        }

        if (e.cancelable) {
          e.preventDefault();
        }
        this.dropActiveBlock();
      };

      window.addEventListener('mousedown', handleFullscreenOutsideDrop);
      window.addEventListener('touchstart', handleFullscreenOutsideDrop, { passive: false });
    }

    this.bindDOMButtons();
    this.resize();
  }

  bindDOMButtons() {
    // Touch Drop Button HUD
    const btnDropHud = document.getElementById('stacker-btn-drop');
    if (btnDropHud && !btnDropHud._hasStackerListener) {
      btnDropHud._hasStackerListener = true;
      const onDrop = (e) => {
        if (!this.isPlaying || this.isPaused) return;
        if (!e || e.isTrusted !== true) {
          if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Stacker', 'untrusted_input');
          return;
        }
        e.preventDefault();
        this.dropActiveBlock();
      };
      btnDropHud.addEventListener('touchstart', onDrop, { passive: false });
      btnDropHud.addEventListener('mousedown', onDrop);
    }
  }

  resize() {
    if (!this.canvas) {
      this.canvas = document.getElementById('stacker-canvas');
      this.ctx = this.canvas ? this.canvas.getContext('2d', { alpha: false }) : null;
      this.container = document.getElementById('container-stacker');
    }
    if (!this.canvas || !this.container) return;

    const rect = this.container.getBoundingClientRect();
    const isFullscreen = document.body.classList.contains('game-fullscreen-open') || document.getElementById('game-window-container')?.classList.contains('fullscreen-active');

    // Lock internal gameplay physics to 640x480 so difficulty & tolerances are identical everywhere
    this.width = 640;
    this.height = 480;

    let w, h;
    if (isFullscreen) {
      const availW = Math.max(320, window.innerWidth - 16);
      const availH = Math.max(360, window.innerHeight - 140);
      w = Math.min(availW, Math.round(availH * (4 / 3)));
      h = Math.min(availH, Math.round(w * (3 / 4)));
    } else {
      w = Math.round(rect.width || 640);
      h = Math.round(rect.height || (w * 0.75) || 480);
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2.0);
    this.canvas.width = Math.max(640, Math.round(w * dpr));
    this.canvas.height = Math.max(480, Math.round(h * dpr));
    this.renderScaleX = this.canvas.width / this.width;
    this.renderScaleY = this.canvas.height / this.height;

    this.crane.y = Math.round(Math.min(90, Math.max(65, this.height * 0.14)));
    this.crane.minX = 60;
    this.crane.maxX = this.width - 60;

    // Reposition base foundation if initialized
    if (this.tower.length > 0 && this.tower[0].type === 'foundation') {
      const targetBaseY = this.height - 45;
      const deltaY = targetBaseY - this.tower[0].y;
      if (deltaY !== 0) {
        for (const b of this.tower) {
          b.y += deltaY;
        }
      }
    }

    const hudControls = document.getElementById('stacker-controls-hud');
    if (hudControls) {
      hudControls.style.display = (window.innerWidth <= 768 || w <= 640) ? 'flex' : 'none';
    }

    if (this.ctx && (this.isPlaying || (this.tower && this.tower.length > 0))) {
      this.render();
    }
  }

  // --- Block Shape Generator ---
  generateNextBlock() {
    const floor = this.floors;
    const rand = Math.random();

    let type = 'cube';
    let w = 70;
    let h = 32;
    let color = '#00f0ff';
    let isGold = false;

    if (floor === 0) {
      // First base block: Wide foundation
      type = 'wide';
      w = 140;
      h = 32;
      color = '#00ff88';
    } else if (rand < 0.08) {
      // 8% Golden Quantum Core (+5 PGT bonus)
      type = 'gold';
      w = 60;
      h = 34;
      color = '#ffd700';
      isGold = true;
    } else if (rand < 0.35) {
      // 27% Wide Slab (Stable)
      type = 'wide';
      w = Math.max(80, 120 - Math.floor(floor * 1.5));
      h = 28;
      color = '#00f0ff';
    } else if (rand < 0.65) {
      // 30% Standard Cube
      type = 'cube';
      w = Math.max(55, 75 - Math.floor(floor * 1.2));
      h = 34;
      color = '#a855f7';
    } else if (rand < 0.82) {
      // 17% Narrow Pillar (High height gain, tricky balance)
      type = 'pillar';
      w = Math.max(36, 48 - Math.floor(floor * 0.8));
      h = 50;
      color = '#06b6d4';
    } else {
      // 18% Wedge / Beam Shape
      type = 'wedge';
      w = Math.max(65, 90 - Math.floor(floor * 1.2));
      h = 30;
      color = '#ec4899';
    }

    return {
      type,
      w,
      h,
      color,
      isGold,
      x: this.crane.x,
      y: this.crane.y + 20,
      vy: 0,
      vx: 0,
      rot: 0,
      rotVel: 0,
      state: 'swinging', // 'swinging', 'falling', 'placed', 'toppling'
      floorNumber: floor + 1
    };
  }

  resetGame() {
    this.resize();
    this.score = 0;
    this.floors = 0;
    this.lives = 3;
    this.combo = 1.0;
    this.comboCount = 0;
    this.goldenCoresCollected = 0;
    this.towerWobble = 0;
    this.towerWobbleVel = 0;
    this.gameTime = 0;
    this.cameraY = 0;
    this.targetCameraY = 0;

    this.tower = [];
    this.fallingDebris = [];
    this.particles = [];
    this.floatingTexts = [];
    this.notifications = [];

    // Cache HUD DOM elements & static run multipliers to eliminate per-frame DOM/GC churn
    this._scoreEl = document.getElementById('stacker-live-score');
    this._floorsEl = document.getElementById('stacker-live-floors');
    this._comboEl = document.getElementById('stacker-live-combo');
    this._livesEl = document.getElementById('stacker-live-lives');
    this._earnedEl = document.getElementById('stacker-live-earned');
    this._boostLabelEl = document.getElementById('stacker-nft-boost-label');
    this._lastEarnedStr = null;
    this._lastBoostStr = null;

    const multis = window.appState ? window.appState.getMultipliers() : { nftGameMultiplier: 0 };
    const nftMult = 1 + ((multis.nftGameMultiplier || 0) / 100);
    const isVip = (window.appState && typeof window.appState.isVipActive === 'function' && window.appState.isVipActive());
    const vipLevel = (window.appState && typeof window.appState.getVipLevel === 'function') ? window.appState.getVipLevel() : (isVip ? 2 : 0);
    const vipMult = isVip ? (vipLevel >= 2 ? 2.0 : 1.5) : 1.0;
    const ambMult = (window.appState && window.appState.state && window.appState.state.isAmbassador) ? 2.0 : 1.0;
    const relicMult = (multis && (multis.isApexUnlocked || multis.isSeason1ApexUnlocked)) ? 1.5 : 1.0;
    const featuredMult = (typeof window.getFeaturedMultiplierForGame === 'function') ? window.getFeaturedMultiplierForGame('stacker') : 1.0;
    this._cachedFeaturedMult = featuredMult;
    this._cachedPlayerMult = nftMult * vipMult * ambMult * relicMult * featuredMult;
    this._cachedGlobalEarnMult = (window.appState && window.appState.state && window.appState.state.globalEarnMultiplier !== undefined)
      ? Number(window.appState.state.globalEarnMultiplier)
      : 1.0;

    // Foundation Base Platform at bottom
    const baseFloor = {
      type: 'foundation',
      w: Math.min(220, this.width * 0.42),
      h: 36,
      x: this.width / 2,
      y: this.height - 40,
      color: '#3b82f6',
      isGold: false,
      state: 'placed',
      floorNumber: 0
    };
    this.tower.push(baseFloor);

    // Crane setup
    this.crane.x = this.width / 2;
    this.crane.speed = 3.5;
    this.crane.direction = 1;

    this.activeBlock = this.generateNextBlock();
    this.updateHUD();
  }

  async start() {
    // Check VIP Access Guard
    const isVip = window.appState && typeof window.appState.isVipActive === 'function' && window.appState.isVipActive();
    const isAmb = window.appState && window.appState.state && window.appState.state.isAmbassador;
    const isAdmin = window.appState && window.appState.state && window.appState.state.isAdmin;

    const settings = (window.appState && window.appState.state && window.appState.state.gamePayoutSettings) || {};
    const vipOnly = settings.stacker ? settings.stacker.vip_only : (settings.catcher ? settings.catcher.vip_only : true);

    if (vipOnly && !isVip && !isAdmin) {
      if (window.showVipLockModal) {
        window.showVipLockModal('Cyber Stacker');
      } else if (window.triggerToast) {
        window.triggerToast("👑 VIP Exclusive Game! Upgrade to VIP Pass to play.", "warning");
      }
      return;
    }

    if (this._isStarting) return;
    this._isStarting = true;
    setTimeout(() => { this._isStarting = false; }, 600);

    this.resetGame();
    this.isPlaying = true;
    this.accumulatedTime = 0;

    const startScreen = document.getElementById('stacker-start-screen');
    const gameOverScreen = document.getElementById('stacker-gameover-screen');
    if (startScreen) startScreen.style.display = 'none';
    if (gameOverScreen) gameOverScreen.style.display = 'none';

    // Start Server-Side Anti-Cheat Session Handshake
    this.sessionId = null;
    this.sessionRelicsDroppedCount = 0;
    if (window.startArcadeSession) {
      try {
        this.sessionId = await window.startArcadeSession('Cyber Stacker');
      } catch (err) {
        console.warn("[CyberStacker] Session start error:", err);
      }
    }

    if (this.animationId) cancelAnimationFrame(this.animationId);
    this.lastTime = performance.now();
    this.accumulatedTime = 0;
    this.loop();
  }

  dropActiveBlock() {
    if (!this.isPlaying || !this.activeBlock || this.activeBlock.state !== 'swinging') return;

    this.activeBlock.state = 'falling';
    this.activeBlock.vy = 8.5;
    this.activeBlock.vx = (this.crane.speed * this.crane.direction) * 0.45; // Carry crane momentum

    if (window.sfx && window.sfx.playLaser) window.sfx.playLaser();
  }

  loop() {
    if (!this.isPlaying) return;

    if (this.isPaused) {
      this.lastTime = performance.now();
      this.animationId = requestAnimationFrame(() => this.loop());
      return;
    }

    const now = performance.now();
    if (!this.lastTime) this.lastTime = now;
    let elapsed = now - this.lastTime;
    this.lastTime = now;

    if (elapsed > 200) {
      elapsed = 16.67;
      this.accumulatedTime = 0;
    }

    const timestep = 1000 / 60;
    this.accumulatedTime = (this.accumulatedTime || 0) + elapsed;

    // Snap normal 60Hz VSync jitter (~14.2ms - 20.2ms) to 1 step; normalize 120Hz/144Hz monitors to 60 FPS physics
    if (this.accumulatedTime >= timestep - 2.5 && this.accumulatedTime <= timestep + 3.5) {
      this.accumulatedTime = timestep;
    }
    if (this.accumulatedTime > 150) {
      this.accumulatedTime = 150;
    }

    let updated = false;
    let updates = 0;
    while (this.accumulatedTime >= timestep && updates < 3) {
      this.update();
      this.accumulatedTime -= timestep;
      updated = true;
      updates++;
    }
    if (this.accumulatedTime > timestep * 2) {
      this.accumulatedTime = 0;
    }

    if (updated) {
      this.render();
    }

    if (this.animationId) cancelAnimationFrame(this.animationId);
    this.animationId = requestAnimationFrame(() => this.loop());
  }

  update() {
    this.gameTime++;

    // 1. Update Crane Oscillation (identical through Floor 55, uncapped ramp past Floor 55)
    const speedMultiplier = this.floors <= 55
      ? (1.0 + this.floors * 0.04)
      : (3.2 + (this.floors - 55) * 0.035);
    this.crane.speed = this.crane.baseSpeed * speedMultiplier;
    this.crane.x += this.crane.speed * this.crane.direction;

    if (this.crane.x >= this.crane.maxX) {
      this.crane.x = this.crane.maxX;
      this.crane.direction = -1;
    } else if (this.crane.x <= this.crane.minX) {
      this.crane.x = this.crane.minX;
      this.crane.direction = 1;
    }

    // 2. Update Active Block
    if (this.activeBlock) {
      if (this.activeBlock.state === 'swinging') {
        this.activeBlock.x = this.crane.x;
        this.activeBlock.y = this.crane.y + 20 - this.cameraY;
      } else if (this.activeBlock.state === 'falling') {
        this.activeBlock.y += this.activeBlock.vy;
        this.activeBlock.x += this.activeBlock.vx;
        this.activeBlock.vy += 0.45; // Gravity
        this.activeBlock.rot += this.activeBlock.rotVel;

        // Collision Check with Top of Tower
        const topBlock = this.tower[this.tower.length - 1];
        const landingY = topBlock.y - (this.activeBlock.h / 2) - (topBlock.h / 2);

        if (this.activeBlock.y >= landingY) {
          this.evaluateBlockLanding(this.activeBlock, topBlock);
        }
      }
    }

    // 3. Update Tower Wobble & Physics
    this.towerWobbleVel -= this.towerWobble * 0.08; // Spring restoration
    this.towerWobbleVel *= 0.92; // Damping
    this.towerWobble += this.towerWobbleVel;

    // 4. Update Falling Debris (O(N) in-place compaction)
    let debrisWrite = 0;
    const debrisCullY = this.height + this.cameraY + 200;
    for (let i = 0; i < this.fallingDebris.length; i++) {
      const d = this.fallingDebris[i];
      d.x += d.vx;
      d.y += d.vy;
      d.vy += 0.5;
      d.rot += d.rotVel;
      if (d.y <= debrisCullY) {
        this.fallingDebris[debrisWrite++] = d;
      }
    }
    this.fallingDebris.length = debrisWrite;

    // 5. Update Particles (O(N) in-place compaction)
    let particleWrite = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;
      if (p.alpha > 0) {
        this.particles[particleWrite++] = p;
      }
    }
    this.particles.length = particleWrite;

    // 6. Update Floating Text Popups (O(N) in-place compaction)
    let textWrite = 0;
    for (let i = 0; i < this.floatingTexts.length; i++) {
      const t = this.floatingTexts[i];
      t.y += t.vy;
      if (t.life !== undefined) {
        t.life -= 1;
        t.alpha = Math.max(0, Math.min(1, t.life / ((t.maxLife || 66) * 0.45)));
        if (t.life > 0) {
          this.floatingTexts[textWrite++] = t;
        }
      } else {
        t.alpha -= 0.02;
        if (t.alpha > 0) {
          this.floatingTexts[textWrite++] = t;
        }
      }
    }
    this.floatingTexts.length = textWrite;

    // 6b. Update Stacked Top Notification Banners (non-overlapping screen-space slots)
    if (!this.notifications) this.notifications = [];
    let nWrite = 0;
    for (let i = 0; i < this.notifications.length; i++) {
      const n = this.notifications[i];
      n.life -= 1;
      if (n.life > 0) {
        this.notifications[nWrite++] = n;
      }
    }
    this.notifications.length = nWrite;
    for (let idx = 0; idx < this.notifications.length; idx++) {
      const n = this.notifications[idx];
      const targetY = 22 + idx * 31;
      if (n.y === null) n.y = targetY - 8;
      n.y += (targetY - n.y) * 0.25;
    }

    // 7. Smooth Camera Interpolation (Only scroll up when tower reaches the middle of the screen)
    const topBlock = this.tower[this.tower.length - 1];
    if (topBlock) {
      const scrollThresholdY = Math.round(this.crane.y + 160);
      const idealCameraY = Math.max(0, scrollThresholdY - topBlock.y);
      this.targetCameraY = idealCameraY;
      this.cameraY += (this.targetCameraY - this.cameraY) * 0.1;
    }
  }

  evaluateBlockLanding(block, topBlock) {
    const landingY = topBlock.y - (block.h / 2) - (topBlock.h / 2);
    block.y = landingY;

    // Calculate Offset from Center of Support Block
    const offset = block.x - topBlock.x;
    const maxAllowedOffset = (topBlock.w / 2) + (block.w / 2) - 8;

    // Case 1: COMPLETE MISS (Fell off side)
    if (Math.abs(offset) > maxAllowedOffset) {
      this.handleMissedDrop(block, offset);
      return;
    }

    // Case 2: CRITICAL OVERHANG / COLLAPSE (Center of mass outside support)
    const overhang = Math.abs(offset);
    const criticalThreshold = (topBlock.w / 2) * 0.88;

    if (overhang > criticalThreshold) {
      // Block topples off
      this.handleToppleDrop(block, offset);
      return;
    }

    // Case 3: SUCCESSFUL PLACEMENT
    block.state = 'placed';
    block.y = landingY;
    block.vy = 0;
    block.vx = 0;
    this.tower.push(block);
    this.floors++;

    const isPerfect = Math.abs(offset) <= 6;

    if (isPerfect) {
      // ✨ PERFECT DROP!
      block.x = topBlock.x; // Magnetically snap to true center
      this.comboCount++;
      this.combo = Math.min(5.0, parseFloat((1.0 + (this.comboCount * 0.5)).toFixed(1)));

      const floorPoints = Math.floor(100 * this.combo);
      this.score += floorPoints;

      // Dampen tower wobble completely
      this.towerWobble *= 0.2;
      this.towerWobbleVel = 0;

      this.addSparks(block.x, block.y, '#00f0ff', 30);
      this.addNotification(`✨ PERFECT! (${this.combo.toFixed(1)}x)`, '#00f0ff', 'perfect');
      this.addPopup(`+${floorPoints}`, '#00f0ff', 1.15);
      if (window.sfx && window.sfx.playPowerUp) window.sfx.playPowerUp();
    } else {
      // Standard Landing with Wobble physics
      this.comboCount = 0;
      this.combo = 1.0;

      const accuracyFactor = Math.max(0.3, 1 - (overhang / criticalThreshold));
      const floorPoints = Math.floor(50 * accuracyFactor);
      this.score += floorPoints;

      // Induce wobble in direction of offset
      const wobbleImpulse = (offset / criticalThreshold) * 0.18;
      this.towerWobbleVel += wobbleImpulse;

      this.addSparks(block.x, block.y, block.color, 15);
      this.addPopup(`+${floorPoints}`, '#ffffff', 1.0);
      if (window.sfx && window.sfx.playCoin) window.sfx.playCoin();
    }

    // Golden Core Bonus
    if (block.isGold) {
      this.goldenCoresCollected++;
      this.score += 250;
      this.addSparks(block.x, block.y, '#ffd700', 40);
      this.addNotification('🪙 +5 PGT GOLD CORE!', '#ffd700', 'gold_core');
      this.addPopup('+250', '#ffd700', 1.1);
    }

    // Quantum Relic Drop Check (2% from Golden Core, 0.10% standard placement - doubled with Relic Seeker)
    // Anti-Cheat Hard Cap: Strictly max 1 relic drop per game session across all modes
    const relicMult = (typeof window !== 'undefined' && typeof window.getRelicSpawnMultiplier === 'function') ? window.getRelicSpawnMultiplier() : 1.0;
    const baseRelicChance = block.isGold ? 0.02 : 0.0010;
    const relicChance = baseRelicChance * relicMult;
    if ((this.sessionRelicsDroppedCount || 0) < 1 && Math.random() < relicChance) {
      this.sessionRelicsDroppedCount = (this.sessionRelicsDroppedCount || 0) + 1;
      // Base: 2% Mythic / 13% Legendary / 35% Epic / 50% Rare (Relic Seeker doubles Mythic -> 4% & Legendary -> 26%)
      const relicRand = Math.random();
      const mythicCut = relicMult > 1 ? 0.04 : 0.02;
      const legendaryCut = relicMult > 1 ? 0.30 : 0.15;
      const epicCut = relicMult > 1 ? 0.65 : 0.50;
      let pickedRelic = { id: 'relic_stacker_foundation', name: 'Titanium Bedrock', rarity: 'rare', color: '#00f0ff' };
      if (relicRand < mythicCut) {
        pickedRelic = Math.random() < 0.5
          ? { id: 'relic_apex_singularity', name: 'Quantum Singularity Core', rarity: 'mythic', color: '#ff0055' }
          : { id: 'relic_apex_genesis', name: 'Genesis Matrix', rarity: 'mythic', color: '#ff0055' };
      } else if (relicRand < legendaryCut) {
        pickedRelic = { id: 'relic_stacker_monolith', name: 'Quantum Monolith', rarity: 'legendary', color: '#ffd700' };
      } else if (relicRand < epicCut) {
        pickedRelic = { id: 'relic_stacker_keystone', name: 'Harmonic Keystone', rarity: 'epic', color: '#bd00ff' };
      }

      this.score += 1000;
      this.addSparks(block.x, block.y, '#00f0ff', 50);
      this.addNotification('🏺 QUANTUM RELIC!', '#00f0ff', 'relic');
      if (typeof window.triggerRelicCelebration === 'function') {
        window.triggerRelicCelebration({
          id: pickedRelic.id,
          name: pickedRelic.name,
          rarity: pickedRelic.rarity,
          gameName: 'Cyber Stacker',
          image: `metadata/images/relics/${pickedRelic.id}.jpg`,
          sessionId: this.sessionId
        });
      } else {
        // in-game toast removed
        if (window.appState && window.appState.state) {
          const currentRelics = { ...(window.appState.state.relics || {}) };
          const prev = currentRelics[pickedRelic.id] || { unminted: 0, onchain: 0, total: 0, token_ids: [] };
          currentRelics[pickedRelic.id] = {
            unminted: (prev.unminted || 0) + 1,
            onchain: prev.onchain || 0,
            total: (prev.unminted || 0) + 1 + (prev.onchain || 0),
            token_ids: prev.token_ids || []
          };
          window.appState.update({ relics: currentRelics });
          if (typeof window.renderRelicsVault === 'function') window.renderRelicsVault();
        }
        const sbClient = window.supabaseClient || (window.supabase && typeof window.supabase.rpc === 'function' ? window.supabase : null);
        if (sbClient && window.appState && window.appState.state) {
          const pId = window.appState.state.playerId || window.appState.state.walletAddress;
          if (pId) {
            sbClient.rpc('grant_relic_drop', {
              p_player_id: pId,
              p_relic_id: pickedRelic.id,
              p_amount: 1
            }).catch(e => console.warn("[Relic Harvest Sync]", e));
          }
        }
      }
    }

    // Check Cumulative Tower Stability
    this.checkTowerStability();

    this.updateHUD();

    // Spawn Next Block on Crane
    setTimeout(() => {
      if (this.isPlaying) {
        this.activeBlock = this.generateNextBlock();
      }
    }, 250);
  }

  handleMissedDrop(block, offset) {
    block.state = 'toppling';
    block.vx = (offset > 0 ? 4 : -4);
    block.vy = 2;
    block.rotVel = (offset > 0 ? 0.15 : -0.15);
    this.fallingDebris.push(block);

    this.lives--;
    this.combo = 1.0;
    this.comboCount = 0;
    this.addNotification('❌ MISSED DROP! -1 LIFE', '#ff3366', 'life_lost');
    if (window.sfx && window.sfx.playExplosion) window.sfx.playExplosion();

    this.updateHUD();

    if (this.lives <= 0) {
      this.gameOver();
      return;
    }

    setTimeout(() => {
      if (this.isPlaying) {
        this.activeBlock = this.generateNextBlock();
      }
    }, 400);
  }

  handleToppleDrop(block, offset) {
    block.state = 'toppling';
    block.vx = (offset > 0 ? 3.5 : -3.5);
    block.vy = -2;
    block.rotVel = (offset > 0 ? 0.12 : -0.12);
    this.fallingDebris.push(block);

    this.lives--;
    this.combo = 1.0;
    this.comboCount = 0;
    this.towerWobbleVel += (offset > 0 ? 0.25 : -0.25);

    this.addNotification('⚠️ OVERHANG TOPPLE! -1 LIFE', '#ffaa00', 'life_lost');
    if (window.sfx && window.sfx.playExplosion) window.sfx.playExplosion();

    this.updateHUD();

    if (this.lives <= 0) {
      this.gameOver();
      return;
    }

    setTimeout(() => {
      if (this.isPlaying) {
        this.activeBlock = this.generateNextBlock();
      }
    }, 400);
  }

  checkTowerStability() {
    // If tower has excessive cumulative tilt wobble, topple the top sections!
    if (Math.abs(this.towerWobble) > 0.45 && this.tower.length > 3) {
      const collapseCount = Math.min(3, this.tower.length - 2);
      for (let i = 0; i < collapseCount; i++) {
        const collapsed = this.tower.pop();
        if (collapsed) {
          collapsed.state = 'toppling';
          collapsed.vx = (this.towerWobble > 0 ? 5 : -5) + (Math.random() - 0.5) * 2;
          collapsed.vy = -3 - (i * 2);
          collapsed.rotVel = (this.towerWobble > 0 ? 0.1 : -0.1);
          this.fallingDebris.push(collapsed);
        }
      }
      this.floors = Math.max(0, this.floors - collapseCount);
      this.towerWobble *= 0.3;
      this.addNotification('💥 TOWER SECTION COLLAPSE!', '#ff3366', 'collapse');
      // in-game toast removed
    }
  }

  addSparks(x, y, color, count = 20) {
    const remaining = 60 - this.particles.length;
    if (remaining <= 0) return;
    const safeCount = Math.min(count, 24, remaining);
    for (let i = 0; i < safeCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 6;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: 2 + Math.random() * 3,
        color,
        alpha: 1.0,
        decay: 0.025 + Math.random() * 0.03
      });
    }
  }

  drawRoundedRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  addNotification(text, color = '#ffffff', key = null) {
    if (!this.notifications) this.notifications = [];
    if (key === 'perfect') {
      const existingPerfect = this.notifications.find(n => n.key === 'perfect');
      if (existingPerfect) {
        existingPerfect.text = text;
        existingPerfect.baseText = text;
        existingPerfect.color = color;
        existingPerfect.life = existingPerfect.maxLife;
        existingPerfect.count = 1;
        return;
      }
    } else if (key) {
      const existing = this.notifications.find(n => n.key === key && n.baseText === text);
      if (existing) {
        existing.count = (existing.count || 1) + 1;
        existing.text = `${existing.baseText} ×${existing.count}`;
        existing.life = existing.maxLife;
        return;
      }
    }

    this.notifications.push({
      baseText: text,
      text,
      color,
      key,
      count: 1,
      life: 105,
      maxLife: 105,
      y: null
    });

    if (this.notifications.length > 3) {
      this.notifications.shift();
    }
  }

  renderNotifications(ctx) {
    if (!this.notifications || this.notifications.length === 0) return;
    ctx.save();
    ctx.font = '800 16px "Outfit", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < this.notifications.length; i++) {
      const n = this.notifications[i];
      const elapsed = n.maxLife - n.life;
      const alpha = Math.max(0, Math.min(1, elapsed / 8, n.life / 22));
      if (alpha <= 0) continue;

      const tw = ctx.measureText(n.text).width;
      const pillW = Math.min(this.width - 24, tw + 28);
      const pillH = 28;
      const px = (this.width - pillW) / 2;
      const cy = n.y !== null ? n.y : (22 + i * 31);
      const py = cy - pillH / 2;

      ctx.save();
      ctx.globalAlpha = alpha;
      this.drawRoundedRect(ctx, px, py, pillW, pillH, pillH / 2);
      ctx.fillStyle = 'rgba(6, 10, 20, 0.88)';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = n.color;
      ctx.stroke();

      ctx.fillStyle = n.color;
      ctx.fillText(n.text, this.width / 2, cy + 0.5);
      ctx.restore();
    }

    ctx.restore();
  }

  addPopup(text, color = '#fff', scale = 1.0) {
    const topBlock = this.tower[this.tower.length - 1];
    const fontSize = Math.round(20 * scale);
    let textWidth = text.length * fontSize * 0.6;
    if (this.ctx) {
      this.ctx.save();
      this.ctx.font = `800 ${fontSize}px "Outfit", "Segoe UI", sans-serif`;
      textWidth = this.ctx.measureText(text).width;
      this.ctx.restore();
    }

    const halfW = textWidth / 2 + 12;
    const rawX = topBlock ? topBlock.x : this.width / 2;
    const px = Math.max(halfW, Math.min(this.width - halfW, rawX));
    let py = topBlock ? topBlock.y - 32 : this.height / 2;

    for (let iter = 0; iter < 8; iter++) {
      let collided = null;
      for (let i = 0; i < this.floatingTexts.length; i++) {
        const ft = this.floatingTexts[i];
        const minDX = ((ft.width || 50) + textWidth) * 0.5 + 8;
        const minDY = Math.max(ft.fontSize || 20, fontSize) + 6;
        if (Math.abs(ft.x - px) < minDX && Math.abs(ft.y - py) < minDY) {
          collided = ft;
          break;
        }
      }
      if (!collided) break;
      py -= Math.max(collided.fontSize || 20, fontSize) + 7;
    }

    this.floatingTexts.push({
      text,
      color,
      x: px,
      y: py,
      vy: -1.35,
      alpha: 1.0,
      fontSize,
      width: textWidth,
      life: 66,
      maxLife: 66
    });
  }

  updateHUD() {
    if (!this._scoreEl) this._scoreEl = document.getElementById('stacker-live-score');
    if (this._scoreEl) this._scoreEl.textContent = this.score.toLocaleString();

    if (!this._floorsEl) this._floorsEl = document.getElementById('stacker-live-floors');
    if (this._floorsEl) this._floorsEl.textContent = `${this.floors}F (${(this.floors * 3.5).toFixed(1)}m)`;

    if (!this._comboEl) this._comboEl = document.getElementById('stacker-live-combo');
    if (this._comboEl) {
      this._comboEl.textContent = `${this.combo.toFixed(1)}x`;
      this._comboEl.style.color = (this.combo > 1.0) ? 'var(--color-secondary)' : 'var(--text-muted)';
    }

    if (!this._livesEl) this._livesEl = document.getElementById('stacker-live-lives');
    if (this._livesEl) {
      let heartStr = '';
      for (let i = 0; i < this.lives; i++) heartStr += '❤️';
      for (let i = this.lives; i < 3; i++) heartStr += '🖤';
      this._livesEl.textContent = heartStr;
    }

    this.updateLiveEarnDisplay();
  }

  updateLiveEarnDisplay() {
    if (!this._earnedEl) this._earnedEl = document.getElementById('stacker-live-earned');
    if (!this._earnedEl) return;

    const playerMult = this._cachedPlayerMult || 1.0;
    const globalEarnMult = this._cachedGlobalEarnMult !== undefined ? this._cachedGlobalEarnMult : 1.0;
    const basePgt = Math.min(75.0, (((this.floors * 0.45) + (this.score / 1500.0)) * 0.70) * globalEarnMult);
    const estPgt = Math.min(1500.0, (basePgt * playerMult) + Math.min((this.goldenCoresCollected || 0) * 5.0, 100.0));

    const earnedStr = estPgt.toFixed(2);
    if (this._lastEarnedStr !== earnedStr) {
      this._lastEarnedStr = earnedStr;
      this._earnedEl.textContent = earnedStr;
    }
    if (!this._boostLabelEl) this._boostLabelEl = document.getElementById('stacker-nft-boost-label');
    const featBadge = (this._cachedFeaturedMult > 1.0) ? ' <span style="color:#00ff88; font-size:0.75rem;">(⭐ +10%)</span>' : '';
    const boostStr = `${playerMult.toFixed(2)}x${featBadge}`;
    if (this._boostLabelEl && this._lastBoostStr !== boostStr) {
      this._lastBoostStr = boostStr;
      this._boostLabelEl.innerHTML = boostStr;
    }
  }

  render() {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.save();
    ctx.setTransform(this.renderScaleX || 1, 0, 0, this.renderScaleY || 1, 0, 0);
    ctx.shadowBlur = 0;

    // 1. Dynamic Atmospheric Background (Cached gradient instance per altitude tier & canvas height)
    const altitude = this.floors;
    const tier = altitude < 10 ? 0 : (altitude < 25 ? 1 : 2);
    if (!this._bgGrad || this._bgGradTier !== tier || this._bgGradHeight !== this.height) {
      const grad = ctx.createLinearGradient(0, 0, 0, this.height);
      if (tier === 0) {
        grad.addColorStop(0, '#0a051b');
        grad.addColorStop(1, '#060a14');
      } else if (tier === 1) {
        grad.addColorStop(0, '#150a2a');
        grad.addColorStop(1, '#081026');
      } else {
        grad.addColorStop(0, '#020208');
        grad.addColorStop(1, '#0d041e');
      }
      this._bgGrad = grad;
      this._bgGradTier = tier;
      this._bgGradHeight = this.height;
    }

    ctx.fillStyle = this._bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Neon Cyber Grid Background (Batched into 1 single stroke draw call)
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.05)';
    ctx.lineWidth = 1;
    const gridSize = 40;
    const gridOffsetY = Math.floor(this.cameraY % gridSize);
    ctx.beginPath();
    for (let x = 0; x < this.width; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
    }
    for (let y = gridOffsetY; y < this.height; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
    }
    ctx.stroke();

    // 2. Quantum Crane & Cable (Fixed at Top of Screen, zero shadowBlur)
    ctx.strokeStyle = 'rgba(255, 170, 0, 0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(this.crane.minX, this.crane.y);
    ctx.lineTo(this.crane.maxX, this.crane.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Crane Trolley Hook (Layered alpha halo instead of shadowBlur)
    ctx.fillStyle = 'rgba(255, 170, 0, 0.25)';
    ctx.fillRect(this.crane.x - 21, this.crane.y - 11, 42, 22);
    ctx.fillStyle = '#ffaa00';
    ctx.fillRect(this.crane.x - 18, this.crane.y - 8, 36, 16);

    // Cable to Active Block
    if (this.activeBlock && this.activeBlock.state === 'swinging') {
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.crane.x, this.crane.y + 8);
      ctx.lineTo(this.activeBlock.x, this.activeBlock.y - (this.activeBlock.h / 2));
      ctx.stroke();
    }

    // --- Apply Camera Offset for World Objects ---
    ctx.save();
    ctx.translate(0, this.cameraY);

    // 3. Render Placed Tower Blocks (Viewport-culled & zero shadowBlur)
    const towerLen = this.tower.length;
    const viewBottom = this.height + 40;
    for (let i = 0; i < towerLen; i++) {
      const b = this.tower[i];
      const screenY = b.y + this.cameraY;
      if (screenY - b.h > viewBottom || screenY + b.h < -40) continue;

      ctx.save();

      // Cumulative Wobble Offset as tower gets higher
      const blockWobble = (i / Math.max(1, towerLen)) * this.towerWobble * 25;
      ctx.translate(b.x + blockWobble, b.y);

      if (b.type === 'foundation') {
        // Heavy base slab
        ctx.globalAlpha = 0.22;
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(-b.w / 2 - 3, -b.h / 2 - 3, b.w + 6, b.h + 6);
        ctx.globalAlpha = 1.0;

        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2;
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
      } else {
        // Lightweight outer alpha halo instead of expensive software shadowBlur
        ctx.globalAlpha = b.isGold ? 0.28 : 0.22;
        ctx.fillStyle = b.color;
        ctx.fillRect(-b.w / 2 - 3, -b.h / 2 - 3, b.w + 6, b.h + 6);
        ctx.globalAlpha = 1.0;

        // Geometric Block Body
        ctx.fillStyle = b.color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        if (typeof ctx.roundRect === 'function') {
          ctx.beginPath();
          ctx.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 4);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
          ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
        }

        // Inner Cyber Line Accent
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-b.w * 0.35, 0);
        ctx.lineTo(b.w * 0.35, 0);
        ctx.stroke();

        // Floor Badge
        if (b.floorNumber > 0 && b.floorNumber % 5 === 0) {
          ctx.font = '800 12px "Outfit", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineJoin = 'round';
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(4, 8, 18, 0.9)';
          ctx.strokeText(`${b.floorNumber}F`, 0, 0);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(`${b.floorNumber}F`, 0, 0);
        }
      }

      ctx.restore();
    }

    // 4. Render Falling Debris / Toppled Blocks (Zero shadowBlur)
    for (let i = 0; i < this.fallingDebris.length; i++) {
      const d = this.fallingDebris[i];
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      ctx.fillStyle = d.color;
      ctx.fillRect(-d.w / 2, -d.h / 2, d.w, d.h);
      ctx.restore();
    }

    // 5. Render Active Dropping Block (Layered alpha halo, zero shadowBlur)
    if (this.activeBlock) {
      const b = this.activeBlock;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);

      ctx.globalAlpha = 0.24;
      ctx.fillStyle = b.color;
      ctx.fillRect(-b.w / 2 - 3, -b.h / 2 - 3, b.w + 6, b.h + 6);
      ctx.globalAlpha = 1.0;

      ctx.fillStyle = b.color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;

      if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 4);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
      }

      ctx.restore();
    }

    // 6. Render Particles (Batched fillRect, zero save/restore/arc overhead)
    if (this.particles.length > 0) {
      ctx.save();
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
      }
      ctx.restore();
    }

    // 7. Render Floating Text Popups (Larger outlined popups, zero shadowBlur)
    if (this.floatingTexts.length > 0) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(4, 8, 18, 0.92)';
      ctx.lineWidth = 4;
      for (let i = 0; i < this.floatingTexts.length; i++) {
        const t = this.floatingTexts[i];
        const tx = Math.round(t.x);
        const ty = Math.round(t.y);
        ctx.globalAlpha = t.alpha;
        ctx.font = `800 ${t.fontSize || 20}px "Outfit", "Segoe UI", sans-serif`;
        ctx.fillStyle = t.color;
        ctx.strokeText(t.text, tx, ty);
        ctx.fillText(t.text, tx, ty);
      }
      ctx.restore();
    }

    ctx.restore(); // Restore Camera

    // 8. Render Screen-Space Stacked Top Notification Banners
    this.renderNotifications(ctx);

    ctx.restore(); // Restore Canvas
  }

  async gameOver() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    if (this.animationId) cancelAnimationFrame(this.animationId);

    const multis = window.appState ? window.appState.getMultipliers() : null;
    const nftPct = multis ? (multis.nftGameMultiplier || 0) : 0;
    const nftMult = 1 + (nftPct / 100);
    const isVip = window.appState && typeof window.appState.isVipActive === 'function' && window.appState.isVipActive();
    const vipLevel = (window.appState && typeof window.appState.getVipLevel === 'function') ? window.appState.getVipLevel() : (isVip ? 2 : 0);
    const vipMult = isVip ? (vipLevel >= 2 ? 2.0 : 1.5) : 1.0;
    const isAmb = window.appState && window.appState.state && window.appState.state.isAmbassador;
    const ambMult = isAmb ? 2.0 : 1.0;
    const relicMult = (multis && (multis.isApexUnlocked || multis.isSeason1ApexUnlocked)) ? 1.5 : 1.0;
    const featuredMult = (typeof window.getFeaturedMultiplierForGame === 'function') ? window.getFeaturedMultiplierForGame('stacker') : 1.0;
    const playerMult = nftMult * vipMult * ambMult * relicMult * featuredMult;

    const cleanScore = Math.floor(this.score || 0);

    // Hard 500k pts score ceiling check
    if (cleanScore > 500000) {
      if (window.antiBot && typeof window.antiBot.reportSuspiciousActivity === 'function') {
        window.antiBot.reportSuspiciousActivity('Cyber Stacker', 'score_limit_500k_exceeded', { score: cleanScore });
      }
      if (window.endArcadeSession && this.sessionId) {
        window.endArcadeSession(this.sessionId, cleanScore, this.floors, Math.min(this.goldenCoresCollected || 0, 20), nftMult).catch(() => {});
      }
      const gameOverScreen = document.getElementById('stacker-gameover-screen');
      const finalScoreEl = document.getElementById('stacker-final-score');
      const finalFloorsEl = document.getElementById('stacker-final-floors');
      const finalPgtEl = document.getElementById('stacker-final-pgt');
      const multBreakdownEl = document.getElementById('stacker-mult-breakdown');
      const highscoreText = document.getElementById('stacker-highscore-text');

      if (finalScoreEl) finalScoreEl.innerText = cleanScore.toLocaleString();
      if (finalFloorsEl) finalFloorsEl.innerText = `${this.floors} Floors`;
      if (finalPgtEl) finalPgtEl.innerHTML = `<span style="color:var(--color-danger);">+0.00 PGT (Limit Exceeded)</span>`;
      if (multBreakdownEl) multBreakdownEl.innerHTML = `<span style="color:var(--color-danger); font-weight:700;">⚠️ Maximum Score Limit (500,000) Exceeded</span>`;
      if (highscoreText) highscoreText.style.display = 'none';
      window.lastArcadeResult = { game: 'Cyber Stacker', title: 'Cyber Stacker', score: cleanScore, pgt: 0 };
      if (gameOverScreen) {
        gameOverScreen.classList.remove('hidden');
        gameOverScreen.style.display = 'flex';
      }
      return;
    }

    const globalEarnMult = (window.appState && window.appState.state && window.appState.state.globalEarnMultiplier !== undefined) ? Number(window.appState.state.globalEarnMultiplier) : 1.0;
    // Strict 75.00 PGT Base Cap
    const rawBase = Math.min(75.0, (((this.floors * 0.45) + (cleanScore / 1500.0)) * 0.70) * globalEarnMult);
    // Strict 100.00 PGT Golden Core Bonus Cap
    const tokenPgt = Math.min((this.goldenCoresCollected || 0) * 5.0, 100.0);
    // Strict 1500.00 PGT Catastrophe Cap
    const finalPgt = cleanScore > 0 ? Math.min(1500.0, parseFloat(((rawBase * playerMult) + tokenPgt).toFixed(2))) : 0;

    let isNewHigh = (window.appState && cleanScore > (window.appState.state.stackerHighScore || window.appState.state.catcherHighScore || 0));
    const isPlayerConnected = (window.appState && typeof window.appState.isPlayerConnected === 'function') ? window.appState.isPlayerConnected() : false;
    let verifiedPgt = this.sessionId ? finalPgt : (isPlayerConnected ? 0.0 : finalPgt);
    let isHarvestDisabled = false;
    let isDailyLimitReached = false;
    // Submit Session End through Secure Server Handshake
    if (window.endArcadeSession && this.sessionId) {
      try {
        const res = await window.endArcadeSession(this.sessionId, cleanScore, this.floors, Math.min(this.goldenCoresCollected || 0, 20), nftMult);
        if (res && (res.payout !== undefined || res.payout_pgt !== undefined || res.success)) {
          verifiedPgt = parseFloat(res.payout !== undefined ? res.payout : (res.payout_pgt !== undefined ? res.payout_pgt : 0));
          if (res.is_new_high) isNewHigh = true;
          if (res.harvest_enabled === false) isHarvestDisabled = true;
          if (res.daily_limit_reached) isDailyLimitReached = true;
        } else if (res && (res.daily_limit_reached || (res.error && res.error.includes('limit')))) {
          verifiedPgt = 0.0;
          isDailyLimitReached = true;
        }
      } catch (err) {
        console.warn("[CyberStacker] endArcadeSession exception:", err);
      }
    }

    if (isNewHigh && window.appState) {
      window.appState.update({ 
        stackerHighScore: cleanScore,
        catcherHighScore: cleanScore
      });
    }

    if (window.trackQuestProgress) {
      window.trackQuestProgress('arcade', 1);
    }

    window.lastArcadeResult = {
      game: 'Cyber Stacker',
      title: 'Cyber Stacker',
      score: cleanScore,
      pgt: isPlayerConnected ? verifiedPgt : 0
    };
    if (isNewHigh && cleanScore > 0 && typeof window.triggerConfetti === 'function') {
      window.triggerConfetti();
    }

    // Render Game Over UI
    const gameOverScreen = document.getElementById('stacker-gameover-screen');
    const finalScoreEl = document.getElementById('stacker-final-score');
    const finalFloorsEl = document.getElementById('stacker-final-floors');
    const finalPgtEl = document.getElementById('stacker-final-pgt');
    const multBreakdownEl = document.getElementById('stacker-mult-breakdown');
    const highscoreText = document.getElementById('stacker-highscore-text');

    const gamePgt = Math.max(0, verifiedPgt - tokenPgt);
    const maxPlays = (window.appState && window.appState.state && window.appState.state.maxDailyPlaysPerGame) ? window.appState.state.maxDailyPlaysPerGame : 35;
    let payoutDisplay = `+${verifiedPgt.toFixed(2)} PGT`;
    if (isHarvestDisabled) {
      payoutDisplay = `+0.00 PGT <span style="display:block; color:var(--color-danger); font-size:0.75rem; margin-top:2px;">🚫 In-Game Harvest Paused by Admin</span>`;
    } else if (isDailyLimitReached) {
      payoutDisplay = `+0.00 PGT <span style="display:block; color:var(--color-warning); font-size:0.75rem; margin-top:2px;">⚠️ Daily Limit (${maxPlays}/${maxPlays} plays) • Rewards Paused</span>`;
    } else if (isPlayerConnected && !this.sessionId && cleanScore > 0) {
      payoutDisplay = `+0.00 PGT <span style="display:block; color:var(--color-warning); font-size:0.75rem; margin-top:2px;">⚠️ Session Not Verified • Rewards Paused</span>`;
    } else if (!isPlayerConnected) {
      payoutDisplay = (window.getGuestPayoutCtaHtml)
        ? window.getGuestPayoutCtaHtml(verifiedPgt)
        : `<span style="color:var(--text-dim); font-size:1.1rem;">Sign in to Earn PGT</span>`;
    } else if (tokenPgt > 0 && verifiedPgt > 0) {
      payoutDisplay = `+${gamePgt.toFixed(2)} PGT <span style="color:var(--color-warning); font-size:0.9em; font-weight:700;">+ ${tokenPgt.toFixed(0)} PGT Bonus</span>`;
    }

    if (finalScoreEl) finalScoreEl.innerText = cleanScore.toLocaleString();
    if (finalFloorsEl) finalFloorsEl.innerText = `${this.floors} Floors Stacked (${(this.floors * 3.5).toFixed(1)}m)`;
    if (finalPgtEl) finalPgtEl.innerHTML = payoutDisplay;

    const vipBadgeStr = (isVip ? (vipLevel >= 2 ? ' 🔥 <span style="color:var(--color-warning); font-size:0.8rem;">(Gold VIP 2.0x)</span>' : ' 🥈 <span style="color:#c0c0c0; font-size:0.8rem;">(Silver VIP 1.5x)</span>') : '') +
      (isAmb ? ' 🎖️ <span style="color:var(--color-warning); font-size:0.8rem;">(Ambassador 2.0x)</span>' : '') +
      ((multis && (multis.isApexUnlocked || multis.isSeason1ApexUnlocked)) ? ' 🏺 <span style="color:#ffd700; font-size:0.8rem;">(Relics 1.5x)</span>' : '') +
      (featuredMult > 1.0 ? ' ⭐ <span style="color:#00ff88; font-size:0.8rem;">(Featured +10%)</span>' : '');
    if (multBreakdownEl) {
      multBreakdownEl.innerHTML = `Base: ${rawBase.toFixed(2)} PGT • Multiplier: <strong style="color:var(--color-secondary);">${playerMult.toFixed(2)}x</strong> (${nftPct}% NFT${vipBadgeStr})`;
    }

    if (highscoreText) {
      highscoreText.style.display = isNewHigh ? 'block' : 'none';
    }

    if (window.submitHighScoreToDB && cleanScore > 0) {
      window.submitHighScoreToDB('stacker', cleanScore);
    }

    if (isPlayerConnected && typeof window.sendDiscordEarnAnnouncement === 'function') {
      window.sendDiscordEarnAnnouncement('Cyber Stacker', cleanScore, verifiedPgt);
    } else if (isPlayerConnected && typeof window.sendDiscordHighScore === 'function') {
      window.sendDiscordHighScore('Cyber Stacker', cleanScore, verifiedPgt);
    }

    if (window.appState && window.appState.addActivity) {
      window.appState.addActivity('You', `built a ${this.floors}-floor neon skyscraper in Cyber Stacker`, `+${verifiedPgt.toFixed(2)} PGT`);
    }

    if (gameOverScreen) gameOverScreen.style.display = 'flex';
  }

  stop() {
    this.isPlaying = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    const startScreen = document.getElementById('stacker-start-screen');
    const gameOverScreen = document.getElementById('stacker-gameover-screen');
    if (startScreen) startScreen.style.display = 'flex';
    if (gameOverScreen) gameOverScreen.style.display = 'none';
  }
}

// Global instance initialization & helpers
window.launchCyberStackerGame = function() {
  if (window.cyberStacker) {
    window.cyberStacker.ensureCanvas();
    window.cyberStacker.start();
  }
};

window.cyberStacker = new CyberStackerGame();

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    if (window.cyberStacker) {
      window.cyberStacker.ensureCanvas();
    }
  });
} else if (window.cyberStacker) {
  window.cyberStacker.ensureCanvas();
}
