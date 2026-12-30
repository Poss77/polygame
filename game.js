/**
 * Astro-Dodge Mini-Game Engine (HTML5 Canvas)
 * A retro-neon arcade game where players guide a neon ship,
 * collect energy shards, and dodge obstacle mine gates to earn PGT.
 */

class NeonAstroDodge {
  constructor(canvasId, overlayId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.overlay = document.getElementById(overlayId);
    
    // Logical gameplay dimensions (locked to 640x360 so physics/hitboxes stay identical everywhere)
    this.width = 640;
    this.height = 360;
    this.renderScaleX = 1;
    this.renderScaleY = 1;
    this.resize();

    // Game state variables
    this.isPlaying = false;
    this.animationId = null;
    this.score = 0;
    this.shardsCollected = 0;
    this.difficulty = 1;
    this.gameTime = 0;
    
    // Key binds state
    this.resetKeys();

    // Mouse & Touch Controls State
    this.mouseActive = false;
    this.targetMouseX = null;
    this.targetMouseY = null;
    this.isMouseDown = false;
    this.lastTouchTime = 0;

    // Game Entities
    this.player = null;
    this.obstacles = [];
    this.collectibles = [];
    this.particles = [];
    this.powerups = [];
    this.floatTexts = [];
    this.notifications = [];
    this.bullets = [];
    this.missiles = [];
    this.lastMissileLaunchTime = 0;
    this.enemyBullets = [];
    this.enemies = [];
    this.boss = null;
    this.lastBossSpawnFrame = 0;
    this.bossEncounterCount = 0;
    this.bossDefeatedCount = 0;

    // Cosmic Atmosphere & Parallax Nebulae
    this.nebulae = [];

    this.initEvents();
  }

  resetKeys() {
    this.keys = {
      w: false, s: false, a: false, d: false,
      ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false,
      ' ': false, Spacebar: false
    };
  }

  initEvents() {
    // Keyboard inputs
    window.addEventListener('keydown', (e) => {
      if (!e || e.isTrusted !== true) {
        if (window.antiBot) window.antiBot.reportSuspiciousActivity('AstroDodge', 'untrusted_keyboard_input');
        return;
      }
      if (!e.key || typeof e.key !== 'string') return;
      if (e.repeat && this.isPlaying) {
        if ([' ', 'Spacebar', 'Shift', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 's', 'a', 'd', 'W', 'S', 'A', 'D', 'c', 'C'].includes(e.key)) {
          e.preventDefault();
        }
        return;
      }
      if (e.key === ' ' || e.key === 'Spacebar') {
        if (this.isPlaying && !this.isPaused) {
          e.preventDefault();
          this.keys[' '] = true;
          if (document.activeElement && typeof document.activeElement.blur === 'function') {
            document.activeElement.blur();
          }
          this.shootPlasma();
        }
      } else if (e.key === 'Shift' || e.key === 'c' || e.key === 'C') {
        if (this.isPlaying && !this.isPaused) {
          e.preventDefault();
          this.performDash();
        }
      } else {
        const k = e.key.toLowerCase();
        if (this.keys.hasOwnProperty(e.key)) this.keys[e.key] = true;
        if (this.keys.hasOwnProperty(k)) this.keys[k] = true;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 's', 'a', 'd'].includes(e.key) || ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 's', 'a', 'd'].includes(k)) {
          if (this.isPlaying) e.preventDefault();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      if (!e || !e.key || typeof e.key !== 'string') return;
      if (e.key === ' ' || e.key === 'Spacebar') {
        this.keys[' '] = false;
      } else {
        const k = e.key.toLowerCase();
        if (this.keys.hasOwnProperty(e.key)) this.keys[e.key] = false;
        if (this.keys.hasOwnProperty(k)) this.keys[k] = false;
      }
    });

    let cachedRect = null;
    let lastRectTime = 0;

    const getCachedRect = () => {
      const now = performance.now();
      if (!cachedRect || now - lastRectTime > 250) {
        cachedRect = this.canvas.getBoundingClientRect();
        lastRectTime = now;
      }
      return cachedRect;
    };

    window.addEventListener('resize', () => { cachedRect = null; this.resize(); });
    window.addEventListener('scroll', () => { cachedRect = null; }, { passive: true });

    // Mouse Movement & Click Controls for PC
    const getCanvasCoords = (e) => {
      const rect = getCachedRect();
      if (!rect || !rect.width || !rect.height) return { x: e.clientX, y: e.clientY };
      const scaleX = this.width / rect.width;
      const scaleY = this.height / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
      };
    };

    this.canvas.addEventListener('mousemove', (e) => {
      if (!this.isPlaying || this.isPaused) return;
      if (!e || e.isTrusted !== true) {
        if (window.antiBot) window.antiBot.reportSuspiciousActivity('AstroDodge', 'untrusted_mouse_input');
        return;
      }
      // Suppress synthetic mouse events generated by mobile touch taps
      if (performance.now() - (this.lastTouchTime || 0) < 800) return;
      const coords = getCanvasCoords(e);
      this.mouseActive = true;
      this.targetMouseX = coords.x;
      this.targetMouseY = coords.y;
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.isPlaying || this.isPaused) return;
      if (!e || e.isTrusted !== true) {
        if (window.antiBot) window.antiBot.reportSuspiciousActivity('AstroDodge', 'untrusted_mouse_input');
        return;
      }
      // Suppress synthetic mouse events generated by mobile touch taps
      if (performance.now() - (this.lastTouchTime || 0) < 800) return;
      if (e.button === 0) { // Left click to fire & activate mouse aim
        const coords = getCanvasCoords(e);
        // Check if clicked the on-screen Dash Button in the bottom-right HUD
        if (coords.x >= this.width - 130 && coords.x <= this.width - 8 && coords.y >= this.height - 50 && coords.y <= this.height - 8) {
          this.performDash();
          return;
        }
        this.isMouseDown = true;
        this.mouseActive = true;
        this.targetMouseX = coords.x;
        this.targetMouseY = coords.y;
        this.shootPlasma();
      }
    });

    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (this.isPlaying) this.performDash();
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        this.isMouseDown = false;
      }
    });

    const containerEl = document.getElementById('game-window-container') || this.canvas;
    let touchStartY = 0;
    let touchStartX = 0;
    let lastTapTimestamp = 0;
    // cachedRect and getCachedRect defined above and shared across mouse and touch

    const handleTouchStart = (e) => {
      if (!this.isPlaying || this.isPaused || !e.touches || e.touches.length === 0) return;
      if (!e || e.isTrusted !== true) {
        if (window.antiBot) window.antiBot.reportSuspiciousActivity('AstroDodge', 'untrusted_touch_input');
        return;
      }
      if (e.target.closest('.btn-fullscreen-close') || e.target.closest('button')) return;
      if (e.cancelable) e.preventDefault();
      const now = performance.now();
      this.lastTouchTime = now;
      this.mouseActive = false;
      this.targetMouseX = null;
      this.targetMouseY = null;
      this.isMouseDown = false;
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;

      // Check on-screen Dash Button touch
      const touchCoords = getCanvasCoords({ clientX: touchStartX, clientY: touchStartY });
      if (touchCoords.x >= this.width - 130 && touchCoords.x <= this.width - 8 && touchCoords.y >= this.height - 50 && touchCoords.y <= this.height - 8) {
        this.performDash();
        return;
      }

      // Quick double-tap triggers barrel roll dash on touch devices
      if (now - lastTapTimestamp < 280) {
        this.performDash();
      }
      lastTapTimestamp = now;

      this.shootPlasma();
    };

    const handleTouchMove = (e) => {
      if (!this.isPlaying || this.isPaused || !e.touches || e.touches.length === 0) return;
      if (!e || e.isTrusted !== true) {
        if (window.antiBot) window.antiBot.reportSuspiciousActivity('AstroDodge', 'untrusted_touch_input');
        return;
      }
      if (e.target.closest('.btn-fullscreen-close') || e.target.closest('button')) return;
      if (e.cancelable) e.preventDefault();
      this.lastTouchTime = performance.now();
      this.mouseActive = false;
      this.targetMouseX = null;
      this.targetMouseY = null;
      this.isMouseDown = false;
      
      const touchY = e.touches[0].clientY;
      const touchX = e.touches[0].clientX;
      const diffY = touchY - touchStartY;
      const diffX = touchX - touchStartX;
      
      // Update tracking origin immediately to prevent jump/acceleration stacking across frames
      touchStartY = touchY;
      touchStartX = touchX;
      
      if (this.player) {
        const rect = getCachedRect();
        const scaleX = rect.width > 0 ? (this.width / rect.width) : 1.0;
        const scaleY = rect.height > 0 ? (this.height / rect.height) : 1.0;

        // 1:1 Direct Spatial Tracking parity with PC (1.0x on X and Y)
        const moveDeltaY = diffY * scaleY;
        const moveDeltaX = diffX * scaleX;

        this.player.y += moveDeltaY;
        this.player.x += moveDeltaX;

        // Dynamic 3D banking tilt on finger swipe
        const targetTilt = Math.max(-0.38, Math.min(0.38, moveDeltaY * 0.035));
        this.player.tilt += (targetTilt - this.player.tilt) * 0.32;

        const pad = this.player.radius + 5;
        const maxAllowedX = this.width * 0.75; // Allow up to 3/4 of the window width
        if (this.player.y < pad) this.player.y = pad;
        if (this.player.y > this.height - pad) this.player.y = this.height - pad;
        if (this.player.x < pad) this.player.x = pad;
        if (this.player.x > maxAllowedX) this.player.x = maxAllowedX;
      }
    };

    const handleTouchEnd = (e) => {
      this.lastTouchTime = performance.now();
      this.mouseActive = false;
      this.targetMouseX = null;
      this.targetMouseY = null;
      this.isMouseDown = false;
    };

    containerEl.addEventListener('touchstart', handleTouchStart, { passive: false });
    containerEl.addEventListener('touchmove', handleTouchMove, { passive: false });
    containerEl.addEventListener('touchend', handleTouchEnd, { passive: false });
    containerEl.addEventListener('touchcancel', handleTouchEnd, { passive: false });

    // Click handler to launch game
    const startBtn = document.getElementById('btn-start-game');
    if (startBtn) {
      startBtn.addEventListener('click', () => this.startGame());
    }
  }

  shootPlasma() {
    if (!this.player || !this.isPlaying) return;
    const now = performance.now();
    const cooldown = this.nftShotCooldown || 140;
    if (this.lastShootTime && now - this.lastShootTime < cooldown) return;

    this.lastShootTime = now;
    const plasmaDmg = this.nftPlasmaMultiplier || 1.0;

    if (this.player.tripleGun) {
      // 4-Bullet Quad Spread: 2 Center straight + 2 Angled wingtips (up & down)
      this.bullets.push({ x: this.player.x + 22, y: this.player.y - 4, vx: 13, vy: 0, isQuad: true, damage: plasmaDmg });
      this.bullets.push({ x: this.player.x + 22, y: this.player.y + 4, vx: 13, vy: 0, isQuad: true, damage: plasmaDmg });
      this.bullets.push({ x: this.player.x + 20, y: this.player.y - 10, vx: 12.5, vy: -1.8, isQuad: true, damage: plasmaDmg });
      this.bullets.push({ x: this.player.x + 20, y: this.player.y + 10, vx: 12.5, vy: 1.8, isQuad: true, damage: plasmaDmg });
    } else {
      this.bullets.push({ x: this.player.x + 22, y: this.player.y - 5, vx: 12, vy: 0, damage: plasmaDmg });
      this.bullets.push({ x: this.player.x + 22, y: this.player.y + 5, vx: 12, vy: 0, damage: plasmaDmg });
    }

    // Launch Seeking Missile (strictly Weapon Level 2 Overcharge)
    if (this.player.weaponLevel >= 2) {
      this.launchSeekingMissile();
    }

    if (typeof sfx.playLaser === 'function') sfx.playLaser();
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
    const current = this.notifications[0];
    if (current && key && current.key === key && current.baseText === text) {
      current.count = (current.count || 1) + 1;
      current.text = `${current.baseText} ×${current.count}`;
      current.life = current.maxLife;
      return;
    }

    this.notifications = [{
      baseText: text,
      text,
      color,
      key,
      count: 1,
      life: 78,
      maxLife: 78,
      y: null
    }];
  }

  addFloatText(text, x, y, color = '#ffffff', scale = 1.0) {
    if (!this.floatTexts) this.floatTexts = [];
    const safeColor = (typeof color === 'string' && color.startsWith('var('))
      ? (color.includes('danger') ? '#ff0055' : (color.includes('accent') ? '#00ff88' : '#ffd700'))
      : color;

    const fontSize = Math.round(17 * scale);
    let textWidth = text.length * fontSize * 0.6;
    if (this.ctx) {
      this.ctx.save();
      this.ctx.font = `800 ${fontSize}px "Outfit", "Space Grotesk", sans-serif`;
      textWidth = this.ctx.measureText(text).width;
      this.ctx.restore();
    }

    const halfW = textWidth / 2 + 10;
    const clampedX = Math.max(halfW, Math.min(this.width - halfW, x));
    let clampedY = Math.max(48, Math.min(this.height - 24, y));

    for (let iter = 0; iter < 8; iter++) {
      let collided = null;
      for (let i = 0; i < this.floatTexts.length; i++) {
        const ft = this.floatTexts[i];
        const minDX = ((ft.width || 50) + textWidth) * 0.5 + 8;
        const minDY = Math.max(ft.fontSize || 17, fontSize) + 6;
        if (Math.abs(ft.x - clampedX) < minDX && Math.abs(ft.y - clampedY) < minDY) {
          collided = ft;
          break;
        }
      }
      if (!collided) break;
      const step = Math.max(collided.fontSize || 17, fontSize) + 7;
      if (clampedY - step >= 48) {
        clampedY -= step;
      } else {
        clampedY += step;
      }
      clampedY = Math.max(42, Math.min(this.height - 20, clampedY));
    }

    this.floatTexts.push({
      text,
      x: clampedX,
      y: clampedY,
      color: safeColor,
      alpha: 1.0,
      vy: -0.65,
      fontSize,
      width: textWidth,
      life: 66,
      maxLife: 66
    });
  }

  performDash() {
    if (!this.player || !this.isPlaying) return;
    if (this.player.isDashing || (this.player.dashCooldown || 0) > 0) return;

    this.player.isDashing = true;
    this.player.dashTimer = 22; // ~0.36s of roll invulnerability
    this.player.dashCooldown = this.player.dashMaxCooldown || 240; // 4 seconds recharge
    this.player.dashRoll = 0;

    // Tactical forward lunge impulse
    this.player.x = Math.min(this.width * 0.75, this.player.x + 35);

    // Dynamic spiral contrail particles (Lightweight 6-particle burst)
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const spd = 2.0 + Math.random() * 2.5;
      this.particles.push({
        x: this.player.x - 10,
        y: this.player.y,
        vx: -3.0 + Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        color: i % 2 === 0 ? '#00f0ff' : '#ffffff',
        alpha: 0.9,
        size: 2.0 + Math.random() * 2.0
      });
    }

    if (typeof sfx.playPowerUp === 'function') sfx.playPowerUp();
    this.addNotification('🌀 BARREL ROLL!', '#00f0ff', 'dash');
  }

  triggerShieldBreak(sparkX, sparkY) {
    if (!this.player) return;
    const wasCelestialAegis = Boolean(this.player.celestialAegis);
    this.player.celestialAegis = false;
    if (wasCelestialAegis && (this.player.shieldTime || 0) > 0) {
      // Timed Energy Shield orb was also picked up; step down to remaining timed shield!
      this.player.shield = true;
    } else {
      this.player.shield = false;
      this.player.shieldTime = 0;
    }
    this.player.invulnTimer = 45; // ~0.75s post-shield grace invulnerability
    if (typeof sfx.playError === 'function') sfx.playError();
    this.addNotification(wasCelestialAegis ? '🌌 CELESTIAL AEGIS ABSORBED HIT!' : '🛡️ SHIELD SHATTERED!', wasCelestialAegis ? '#f0abfc' : '#ffd700', 'shield_break');
    this.createExplosionSparks(sparkX !== undefined ? sparkX : this.player.x, sparkY !== undefined ? sparkY : this.player.y, wasCelestialAegis ? '#f0abfc' : '#ffd700', 20);
    this.createExplosionSparks(this.player.x, this.player.y, '#00f0ff', 12);
  }

  launchSeekingMissile() {
    if (!this.player || !this.isPlaying) return;
    // Micro-missiles strictly require Level 2 Weapon Overcharge
    if ((this.player.weaponLevel || 0) < 2) return;

    const now = performance.now();
    const cooldown = this.nftMissileCooldown || 1900;
    if (this.lastMissileLaunchTime && now - this.lastMissileLaunchTime < cooldown) return;
    this.lastMissileLaunchTime = now;

    const baseDmg = 3;
    const missileDmg = Math.round(baseDmg * (this.nftPlasmaMultiplier || 1.0));

    this.missiles.push({
      x: this.player.x + 22,
      y: this.player.y,
      vx: 4.5,
      vy: (Math.random() - 0.5) * 1.6,
      speed: 8.0,
      damage: missileDmg,
      life: 300
    });
    if (typeof sfx.playLaser === 'function') sfx.playLaser();
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2.0);
    const isFullscreen = document.body.classList.contains('game-fullscreen-open') ||
      Boolean(document.getElementById('game-window-container')?.classList.contains('fullscreen-active'));
    const cssW = (rect && rect.width > 0) ? rect.width : this.width;
    const minScale = (isFullscreen || cssW >= this.width) ? 2 : 1;
    const targetW = Math.min(1920, Math.max(Math.round(this.width * minScale), Math.round(cssW * dpr)));
    const targetH = Math.round(targetW * (this.height / this.width));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    this.renderScaleX = this.canvas.width / this.width;
    this.renderScaleY = this.canvas.height / this.height;
  }

  async startGame() {
    if (this._isStarting) return;
    this._isStarting = true;
    this.resize();

    let sessId = null;
    try {
      if (window.startArcadeSession) {
        sessId = await window.startArcadeSession('AstroDodge');
      }
    } catch (e) {
      console.warn('[AstroDodge] startArcadeSession error:', e);
    } finally {
      this._isStarting = false;
    }

    if (!sessId && window.appState?.isPlayerConnected?.()) {
      return;
    }

    sfx.init();
    if (typeof sfx.playBgm === 'function') {
      sfx.playBgm();
    }
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    
    // Reset state
    this.isPlaying = true;
    this.score = 0;
    this.shardsCollected = 0;
    this.difficulty = 1;
    this.gameTime = 0;
    this.lastTime = performance.now();
    this.accumulatedTime = 0;
    this.obstacles = [];
    this.collectibles = [];
    this.particles = [];
    this.powerups = [];
    this.floatTexts = [];
    this.notifications = [];
    this.bullets = [];
    this.missiles = [];
    this.lastMissileLaunchTime = 0;
    this.enemyBullets = [];
    this.enemies = [];
    this.boss = null;
    this.lastBossSpawnFrame = 0;
    this.bossEncounterCount = 0;
    this.bossDefeatedCount = 0;
    this.slowMo = false;
    this.slowMoTime = 0;
    this.hasSpawnedTestRelic = false;

    // Soft Parallax Cosmic Nebulae
    this.nebulae = [
      { x: this.width * 0.22, y: this.height * 0.28, r: 155, speed: 0.14, color: 'rgba(139, 92, 246, 0.14)' },
      { x: this.width * 0.72, y: this.height * 0.72, r: 180, speed: 0.10, color: 'rgba(0, 240, 255, 0.11)' },
      { x: this.width * 1.10, y: this.height * 0.42, r: 145, speed: 0.18, color: 'rgba(236, 72, 153, 0.11)' }
    ];

    // Single crisp, optimized background star layer (25 stars)
    this.stars = [];
    for (let i = 0; i < 25; i++) {
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        size: Math.random() * 1.5 + 1.0,
        speed: Math.random() * 1.2 + 0.8,
        alpha: Math.random() * 0.5 + 0.3
      });
    }

    // Read On-Chain NFT Equipped Starship Boosts (Alpha Gate: Poss / Admin)
    const nftBoosts = (window.PolyHangar && typeof window.PolyHangar.getEquippedStarshipBoosts === 'function')
      ? window.PolyHangar.getEquippedStarshipBoosts()
      : { isEquipped: false };

    const validShip = nftBoosts.isEquipped && nftBoosts.ship && !nftBoosts.ship.isDemo && nftBoosts.ship.tokenId && nftBoosts.ship.tokenId > 0 && !String(nftBoosts.ship.name || '').toLowerCase().includes('demo');
    this.nftShip = validShip ? nftBoosts.ship : null;
    this.nftDna = validShip ? nftBoosts.dna : null;
    this.nftRarity = (validShip && nftBoosts.rarity)
      ? nftBoosts.rarity
      : (this.nftDna && window.PolyHangar && typeof window.PolyHangar.getStarshipRarity === 'function' ? window.PolyHangar.getStarshipRarity(this.nftDna) : null);
    this.nftShotCooldown = validShip ? nftBoosts.shotCooldown : 140;
    this.nftPlasmaMultiplier = validShip ? nftBoosts.plasmaMultiplier : 1.0;
    this.nftOverdriveMultiplier = validShip ? nftBoosts.overdriveMultiplier : 1.0;
    this.nftMissileCooldown = validShip ? nftBoosts.missileCooldown : 1900;
    this.nftTierEarnMultiplier = validShip ? (nftBoosts.tierEarnMultiplier || 1.0) : 1.0;
    this.isTier3PlusShip = validShip ? !!nftBoosts.isTier3Plus : false;
    this.nftShipScale = (validShip && this.nftDna && window.PolyHangar && typeof window.PolyHangar.getNormalizedShipScale === 'function')
      ? window.PolyHangar.getNormalizedShipScale(this.nftDna, 28.8, 59.4)
      : (this.nftDna ? 0.39 : 0.48);

    const isCelestialShip = Boolean(validShip && this.nftRarity && this.nftRarity.tier === 'Celestial');

    // Initialize Neon Ship (Celestial Tier 5 starts each run with +1 Free Celestial Aegis Shield)
    this.player = {
      x: 80,
      y: this.height / 2,
      radius: 14,
      speed: 5.5,
      shield: isCelestialShip,
      shieldTime: 0,
      celestialAegis: isCelestialShip,
      invulnTimer: 0,
      tripleGun: false,
      weaponLevel: 0,
      tripleTime: 0,
      glowPulse: 0,
      tilt: 0, // Smooth 3D banking tilt
      isDashing: false,
      dashCooldown: 0,
      dashMaxCooldown: 240, // 4 seconds recharge
      dashTimer: 0,
      dashRoll: 0
    };

    // Reset UI overlay elements
    const startTitle = document.getElementById('game-overlay-title');
    if (startTitle) {
      startTitle.innerText = "Astro-Dodge Arcade";
      startTitle.style.color = "";
    }
    const startDesc = document.getElementById('game-overlay-desc');
    if (startDesc) {
      startDesc.innerHTML = "Use WASD / Mouse to fly, <b>Shift / Double-Tap for Barrel Roll Dash</b>, and blast hazards to survive!";
    }
    const astroShareRow = document.getElementById('astro-dodge-share-row');
    if (astroShareRow) astroShareRow.style.display = 'none';
    const startBtn = document.getElementById('btn-start-game');
    if (startBtn) {
      startBtn.innerText = "Launch";
    }

    // Hide UI Overlay
    this.overlay.classList.add('hidden');
    
    
    // Draw initial feedback
    this._lastScoreVal = null;
    this._lastShardsVal = null;
    this._lastEarnedVal = null;
    this._lastBoostVal = null;
    if (!this._scoreEl) this._scoreEl = document.getElementById('game-live-score');
    if (this._scoreEl) this._scoreEl.textContent = '0';
    if (!this._shardsEl) this._shardsEl = document.getElementById('game-live-shards');
    if (this._shardsEl) this._shardsEl.textContent = '0';
    if (!this._earnedEl) this._earnedEl = document.getElementById('game-live-earned');
    if (this._earnedEl) this._earnedEl.textContent = '0.00';

    // Hook combined NFT & VIP & Starship multiplier display
    const multis = appState.getMultipliers();
    const nftMult = 1 + ((multis.nftGameMultiplier || 0) / 100);
    const isVip = (typeof appState.isVipActive === 'function' && appState.isVipActive());
    const vipLevel = (typeof appState.getVipLevel === 'function') ? appState.getVipLevel() : (isVip ? 2 : 0);
    const vipMult = isVip ? (vipLevel >= 2 ? 2.0 : 1.5) : 1.0;
    const ambMult = appState.state.isAmbassador ? 2.0 : 1.0;
    const relicMult = (multis && (multis.isApexUnlocked || multis.isSeason1ApexUnlocked)) ? 1.5 : 1.0;
    const starshipMult = this.nftTierEarnMultiplier || 1.0;
    const featuredMult = (typeof window.getFeaturedMultiplierForGame === 'function') ? window.getFeaturedMultiplierForGame('astrododge') : 1.0;
    const initialPlayerMult = nftMult * vipMult * ambMult * relicMult * starshipMult * featuredMult;
    this._cachedFeaturedMult = featuredMult;
    this._cachedPlayerMult = initialPlayerMult;
    this._cachedGlobalEarnMult = (typeof appState !== 'undefined' && appState.state && appState.state.globalEarnMultiplier !== undefined) ? Number(appState.state.globalEarnMultiplier) : 1.0;
    this._cachedShipRarity = this.nftRarity || (this.nftDna && window.PolyHangar && typeof window.PolyHangar.getStarshipRarity === 'function' ? window.PolyHangar.getStarshipRarity(this.nftDna) : null);
    const boostLabel = document.getElementById('game-nft-boost-label');
    const initialFeatBadge = featuredMult > 1.0 ? ' <span style="color:#00ff88; font-size:0.75rem;">(⭐ +10%)</span>' : '';
    const initialBoostHtml = `${initialPlayerMult.toFixed(2)}x${initialFeatBadge}`;
    if (boostLabel) {
      boostLabel.innerHTML = initialBoostHtml;
      this._lastBoostVal = initialBoostHtml;
    }
    this.bonusTokensCollected = 0;
    this.sessionId = sessId;
    this.sessionRelicsDroppedCount = 0;

    // Reset Mouse & Touch Controls
    this.mouseActive = false;
    this.targetMouseX = null;
    this.targetMouseY = null;
    this.isMouseDown = false;
    this.lastTouchTime = 0;
    if (this.canvas) this.canvas.style.cursor = 'crosshair';

    // Trigger game loop cleanly
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
    this.lastFrameTime = performance.now();
    this.loop();
  }

  async gameOver() {
    if (!this.isPlaying) return;
    if (window.trackQuestProgress) window.trackQuestProgress('games', 1);
    this.isPlaying = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
    this.resetKeys();
    this.mouseActive = false;
    this.targetMouseX = null;
    this.targetMouseY = null;
    this.isMouseDown = false;
    this.missiles = [];
    if (this.canvas) this.canvas.style.cursor = 'default';
    
    if (typeof sfx !== 'undefined' && typeof sfx.stopBgm === 'function') {
      sfx.stopBgm();
    }

    if (typeof sfx !== 'undefined' && typeof sfx.playExplosion === 'function') {
      try { sfx.playExplosion(); } catch (e) {}
    }
    
    // Calculate rewards
    const multis = (window.appState && typeof window.appState.getMultipliers === 'function') ? window.appState.getMultipliers() : { nftGameMultiplier: 0 };
    const nftMult = 1 + ((multis.nftGameMultiplier || 0) / 100);
    const isVip = (window.appState && typeof window.appState.isVipActive === 'function') ? window.appState.isVipActive() : false;
    const vipLevel = (window.appState && typeof window.appState.getVipLevel === 'function') ? window.appState.getVipLevel() : (isVip ? 2 : 0);
    const vipMult = isVip ? (vipLevel >= 2 ? 2.0 : 1.5) : 1.0;
    const isAmb = (window.appState && window.appState.state) ? window.appState.state.isAmbassador : false;
    const ambMult = isAmb ? 2.0 : 1.0;
    const relicMult = (multis && (multis.isApexUnlocked || multis.isSeason1ApexUnlocked)) ? 1.5 : 1.0;
    const starshipMult = this.nftTierEarnMultiplier || 1.0;
    const featuredMult = (typeof window.getFeaturedMultiplierForGame === 'function') ? window.getFeaturedMultiplierForGame('astrododge') : 1.0;
    const playerMult = nftMult * vipMult * ambMult * relicMult * starshipMult * featuredMult;
    
    const cleanScore = Math.floor(this.score || 0);

    // Hard 500k pts score ceiling check
    if (cleanScore > 500000) {
      if (window.antiBot && typeof window.antiBot.reportSuspiciousActivity === 'function') {
        window.antiBot.reportSuspiciousActivity('AstroDodge', 'score_limit_500k_exceeded', { score: cleanScore });
      }
      if (window.endArcadeSession && this.sessionId) {
        window.endArcadeSession(this.sessionId, cleanScore, this.shardsCollected, Math.min(this.bonusTokensCollected || 0, 20), nftMult * starshipMult).catch(() => {});
      }
      const titleEl = document.getElementById('game-overlay-title');
      const descEl = document.getElementById('game-overlay-desc');
      if (titleEl) {
        titleEl.innerText = "SCORE LIMIT EXCEEDED";
        titleEl.style.color = "var(--color-danger)";
      }
      if (descEl) {
        descEl.innerHTML = `
          <strong style="color:var(--color-danger);">⚠️ MAXIMUM SCORE LIMIT (500,000) EXCEEDED</strong><br>
          <span style="font-size:0.9rem; color:var(--text-muted);">Scores above 500,000 are blocked and flagged. No PGT awarded.</span><br>
          <span style="font-size:1.1rem; font-weight:800; color:var(--color-danger);">Final Payout: +0.00 PGT</span>
        `;
      }
      const overlay = document.getElementById('game-overlay');
      if (overlay) overlay.style.display = 'flex';
      return;
    }

    const globalEarnMult = (window.appState && window.appState.state && window.appState.state.globalEarnMultiplier !== undefined) ? Number(window.appState.state.globalEarnMultiplier) : 1.0;
    // Strict 75.00 PGT Base Cap
    const rawBase = Math.min(75.0, ((cleanScore / 2500.0) + (this.shardsCollected * 0.05)) * globalEarnMult);
    // Strict 100.00 PGT Bonus Token Cap
    const tokenPgt = Math.min((this.bonusTokensCollected || 0) * 5.0, 100.0);
    // Strict 1500.00 PGT Catastrophe Cap
    let finalPgt = cleanScore > 0 ? Math.min(1500.0, parseFloat(((rawBase * playerMult) + tokenPgt).toFixed(2))) : 0;

    // Check high score
    const currentHigh = (window.appState && window.appState.state) ? (window.appState.state.gameHighScore || 0) : 0;
    const isNewHigh = cleanScore > currentHigh;
    if (isNewHigh && window.appState) {
      window.appState.update({ gameHighScore: cleanScore });
      if (cleanScore > 0 && typeof window.triggerConfetti === 'function') {
        window.triggerConfetti();
      }
    }
    if (window.submitHighScoreToDB && cleanScore > 0) {
      window.submitHighScoreToDB('astrododge', cleanScore);
    }

    const titleEl = document.getElementById('game-overlay-title');
    let descEl = document.getElementById('game-overlay-desc');
    const playBtn = document.getElementById('btn-start-game');

    if (!descEl && this.overlay) {
      descEl = document.createElement('p');
      descEl.id = 'game-overlay-desc';
      descEl.className = 'game-desc';
      descEl.style.cssText = 'margin-bottom: 0.85rem; max-width: 440px; text-align: center; line-height: 1.4;';
      if (titleEl && titleEl.nextSibling) {
        this.overlay.insertBefore(descEl, titleEl.nextSibling);
      } else {
        this.overlay.appendChild(descEl);
      }
    }

    if (titleEl) {
      titleEl.innerText = "STARSHIP CRASHED";
      titleEl.style.color = "var(--color-danger)";
    }
    
    const starshipLabelMult = parseFloat(starshipMult.toFixed(2));
    const vipBadgeStr = (isVip ? (vipLevel >= 2 ? ' 🔥 <span style="color:var(--color-warning); font-size:0.8rem;">(Gold VIP 2.0x)</span>' : ' 🥈 <span style="color:#c0c0c0; font-size:0.8rem;">(Silver VIP 1.5x)</span>') : '') +
      (isAmb ? ' 🎖️ <span style="color:var(--color-warning); font-size:0.8rem;">(Ambassador 2.0x)</span>' : '') +
      ((multis && (multis.isApexUnlocked || multis.isSeason1ApexUnlocked)) ? ' 🏺 <span style="color:#ffd700; font-size:0.8rem;">(Relics 1.5x)</span>' : '') +
      (starshipMult > 1.0 ? (this.isTier3PlusShip ? ` 🚀 <span style="color:#00f0ff; font-size:0.8rem;">(Tier 3+ Ship ${starshipLabelMult}x)</span>` : ` 🚀 <span style="color:#00f0ff; font-size:0.8rem;">(Starship ${starshipLabelMult}x)</span>`) : '') +
      (featuredMult > 1.0 ? ' ⭐ <span style="color:#00ff88; font-size:0.8rem;">(Featured +10%)</span>' : '');

    const isPlayerConnected = (window.appState && typeof window.appState.isPlayerConnected === 'function') ? window.appState.isPlayerConnected() : false;
    let verifiedPgt = this.sessionId ? finalPgt : (isPlayerConnected ? 0.0 : finalPgt);
    let isHarvestDisabled = false;
    let isDailyLimitReached = false;
    let serverMaxPlays = null;
    let serverCompletedToday = null;
    try {
      if (window.endArcadeSession && this.sessionId) {
        const res = await window.endArcadeSession(this.sessionId, cleanScore, this.shardsCollected, Math.min(this.bonusTokensCollected || 0, 20), nftMult * starshipMult);
        if (res && (res.payout !== undefined || res.payout_pgt !== undefined || res.success)) {
          verifiedPgt = parseFloat(res.payout !== undefined ? res.payout : (res.payout_pgt !== undefined ? res.payout_pgt : 0));
          if (res.harvest_enabled === false) isHarvestDisabled = true;
          if (res.daily_limit_reached) isDailyLimitReached = true;
          if (res.max_daily_plays) serverMaxPlays = Number(res.max_daily_plays);
          if (res.completed_today) serverCompletedToday = Number(res.completed_today);
        } else if (res && (res.daily_limit_reached || (res.error && res.error.includes('limit')))) {
          verifiedPgt = 0.0;
          isDailyLimitReached = true;
          if (res.max_daily_plays) serverMaxPlays = Number(res.max_daily_plays);
          if (res.completed_today) serverCompletedToday = Number(res.completed_today);
        }
      }
    } catch (err) {
      console.warn("endArcadeSession error in AstroDodge:", err);
    }

    // Synchronize live top HUD with authoritative payout
    if (!this._earnedEl) this._earnedEl = document.getElementById('game-live-earned');
    if (this._earnedEl) this._earnedEl.textContent = verifiedPgt.toFixed(2);

    const gamePgt = Math.max(0, verifiedPgt - tokenPgt);
    const maxPlays = serverMaxPlays || (window.appState && typeof window.appState.getMaxDailyPlaysPerGame === 'function' ? window.appState.getMaxDailyPlaysPerGame() : ((window.appState && window.appState.state && window.appState.state.maxDailyPlaysPerGame) ? window.appState.state.maxDailyPlaysPerGame : 30));
    const playsDone = serverCompletedToday || maxPlays;
    let payoutDisplay = `+${verifiedPgt.toFixed(2)} PGT`;
    if (isHarvestDisabled) {
      payoutDisplay = `+0.00 PGT <span style="display:block; color:var(--color-danger); font-size:0.75rem; margin-top:2px;">🚫 In-Game Harvest Paused by Admin</span>`;
    } else if (isDailyLimitReached) {
      payoutDisplay = `+0.00 PGT <span style="display:block; color:var(--color-warning); font-size:0.75rem; margin-top:2px;">⚠️ Daily Limit (${playsDone}/${maxPlays} plays) • Rewards Paused</span>`;
    } else if (isPlayerConnected && !this.sessionId && cleanScore > 0) {
      payoutDisplay = `+0.00 PGT <span style="display:block; color:var(--color-warning); font-size:0.75rem; margin-top:2px;">⚠️ Session Not Verified • Rewards Paused</span>`;
    } else if (!isPlayerConnected) {
      payoutDisplay = `Demo (+${verifiedPgt.toFixed(2)} PGT unsaved)`;
    } else if (tokenPgt > 0 && verifiedPgt > 0) {
      payoutDisplay = `+${gamePgt.toFixed(2)} PGT <span style="color:var(--color-warning); font-size:0.95em; font-weight:700;">+ ${tokenPgt.toFixed(0)} PGT Bonus</span>`;
    }

    const guestBannerHtml = (!isPlayerConnected && window.getGuestBannerCtaHtml)
      ? window.getGuestBannerCtaHtml(verifiedPgt)
      : '';

    if (descEl) {
      descEl.innerHTML = `
        ${isNewHigh ? '<strong style="color:var(--color-warning);">🏆 NEW HIGH SCORE!</strong><br>' : ''}
        Score: <strong style="color:var(--color-primary);">${cleanScore.toLocaleString()}</strong> | Shards: <strong style="color:var(--color-accent);">${this.shardsCollected}</strong>${this.bossDefeatedCount > 0 ? ` | Bosses: <strong style="color:#ff0055;">☠️ ${this.bossDefeatedCount}</strong>` : ''}<br>
        <span style="font-size:0.9rem; color:var(--text-muted);">Base: ${rawBase.toFixed(2)} PGT • Multiplier: <strong style="color:var(--color-secondary);">${playerMult.toFixed(2)}x</strong> (${multis.nftGameMultiplier}% NFT${vipBadgeStr})</span><br>
        <span style="font-size:1.1rem; font-weight:800; color:var(--color-success);">Final Payout: ${payoutDisplay}</span>
        ${guestBannerHtml}
      `;
    }

    if (playBtn) playBtn.innerText = "Relaunch";

    window.lastArcadeResult = {
      game: 'astrododge',
      title: 'Astro-Dodge',
      score: cleanScore,
      pgt: verifiedPgt
    };
    const astroShareRow = document.getElementById('astro-dodge-share-row');
    if (astroShareRow) astroShareRow.style.display = 'flex';

    if (isPlayerConnected && typeof window.sendDiscordEarnAnnouncement === 'function') {
      window.sendDiscordEarnAnnouncement('AstroDodge', cleanScore, verifiedPgt, this.sessionId);
    } else if (isPlayerConnected && typeof window.sendDiscordHighScore === 'function') {
      window.sendDiscordHighScore('AstroDodge', cleanScore, verifiedPgt, this.sessionId);
    }

    if (window.appState && window.appState.addActivity) {
      window.appState.addActivity('You', `survived ${cleanScore} sectors in AstroDodge`, `+${verifiedPgt.toFixed(2)} PGT`);
    }

    if (this.overlay) {
      this.overlay.classList.remove('hidden');
      this.overlay.style.display = 'flex';
    }
    const overlay = document.getElementById('game-overlay');
    if (overlay) {
      overlay.classList.remove('hidden');
      overlay.style.display = 'flex';
    }
  }

  stop() {
    this.isPlaying = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
    this.resetKeys();
    this.mouseActive = false;
    this.isMouseDown = false;
    this.missiles = [];
    if (this.canvas) this.canvas.style.cursor = 'default';
    if (typeof sfx !== 'undefined' && typeof sfx.stopBgm === 'function') {
      sfx.stopBgm();
    }
    const titleEl = document.getElementById('game-overlay-title');
    if (titleEl) {
      titleEl.innerText = "Astro-Dodge Arcade";
      titleEl.style.color = "";
    }
    const astroShareRow = document.getElementById('astro-dodge-share-row');
    if (astroShareRow) astroShareRow.style.display = 'none';
    const descEl = document.getElementById('game-overlay-desc');
    if (descEl) {
      descEl.innerHTML = "Use WASD / Mouse to pilot your starship, blast enemies and collect PGT shards!";
    }
    const playBtn = document.getElementById('btn-start-game');
    if (playBtn) {
      playBtn.innerText = "Launch";
    }
    if (this.overlay) {
      this.overlay.classList.remove('hidden');
      this.overlay.style.display = 'flex';
    }
    const overlay = document.getElementById('game-overlay');
    if (overlay) {
      overlay.classList.remove('hidden');
      overlay.style.display = 'flex';
    }
  }

  // --- Core Game Loop (Deterministic Fixed Timestep 60 FPS Physics Engine) ---
  loop() {
    if (!this.isPlaying) return;

    if (this.isPaused) {
      this.lastFrameTime = performance.now();
      if (this.animationId) cancelAnimationFrame(this.animationId);
      this.animationId = requestAnimationFrame(() => this.loop());
      return;
    }

    const now = performance.now();
    if (!this.lastFrameTime) this.lastFrameTime = now;
    let elapsed = now - this.lastFrameTime;
    this.lastFrameTime = now;

    // Discard huge lag spikes when tab was minimized or backgrounded
    if (elapsed > 200) {
      elapsed = 16.67;
      this.accumulatedTime = 0;
    }

    const timestep = 1000 / 60; // 16.667ms per standard 60 FPS frame
    this.accumulatedTime = (this.accumulatedTime || 0) + elapsed;

    // Snap normal 60Hz VSync jitter (~14.2ms - 20.2ms) to exactly 1 timestep
    // so 60Hz displays run strictly 1 update + 1 draw per rAF with zero accumulator drift
    if (this.accumulatedTime >= timestep - 2.5 && this.accumulatedTime <= timestep + 3.5) {
      this.accumulatedTime = timestep;
    }

    // Cap accumulator at 150ms to prevent spiral of death on tab switch
    if (this.accumulatedTime > 150) {
      this.accumulatedTime = 150;
    }

    let updated = false;
    let updates = 0;
    // Allow up to 3 physics steps per frame so game stays at 100% real-time pacing without slow-motion lag
    while (this.accumulatedTime >= timestep && updates < 3) {
      this.update();
      this.accumulatedTime -= timestep;
      updated = true;
      updates++;
    }
    if (this.accumulatedTime > timestep * 2) {
      this.accumulatedTime = 0;
    }

    // Only draw when physics stepped so we never waste a full canvas redraw on a 0-update frame
    if (updated) {
      this.draw();
    }

    if (this.animationId) cancelAnimationFrame(this.animationId);
    this.animationId = requestAnimationFrame(() => this.loop());
  }

  // --- Procedural Multi-Tier Boss Generation & Combat Scaling ---
  getBossArchetype(encounterNum) {
    const tier = encounterNum || 1;
    if (tier === 1) {
      return {
        tier: 1,
        name: "CYBER DREADNOUGHT",
        subtitle: "CLASS-I VANGUARD",
        color: "#ff0055",
        secondaryColor: "#ff3377",
        glowColor: "rgba(255, 0, 85, 0.45)",
        coreColor: "#ffee00",
        hullColor: "#1b2038",
        maxHp: 50,
        w: 95,
        h: 80,
        baseVy: 2.2,
        shootInterval: 65,
        bulletSpeed: 5.2,
        attackType: "twin_railguns",
        bonusScore: 1500,
        bonusTokens: 2,
        announcement: "⚠️ WARNING: CYBER DREADNOUGHT BOSS APPROACHING!"
      };
    } else if (tier === 2) {
      return {
        tier: 2,
        name: "VOID SOVEREIGN",
        subtitle: "CLASS-II DARK TITAN",
        color: "#a855f7",
        secondaryColor: "#c084fc",
        glowColor: "rgba(168, 85, 247, 0.5)",
        coreColor: "#00f0ff",
        hullColor: "#18122c",
        maxHp: 85,
        w: 105,
        h: 88,
        baseVy: 2.6,
        shootInterval: 75,
        bulletSpeed: 5.0,
        attackType: "triple_spread",
        bonusScore: 2500,
        bonusTokens: 3,
        announcement: "☠️ CRITICAL WARNING: VOID SOVEREIGN ENTERING SECTOR!"
      };
    } else if (tier === 3) {
      return {
        tier: 3,
        name: "SOLAR DEVOURER",
        subtitle: "CLASS-III PLASMA COLOSSUS",
        color: "#ff9900",
        secondaryColor: "#ffd700",
        glowColor: "rgba(255, 153, 0, 0.55)",
        coreColor: "#00ff88",
        hullColor: "#281b10",
        maxHp: 135,
        w: 115,
        h: 96,
        baseVy: 2.8,
        shootInterval: 68,
        bulletSpeed: 5.6,
        attackType: "quad_barrage",
        bonusScore: 4000,
        bonusTokens: 4,
        announcement: "🔥 SECTOR CRISIS: SOLAR DEVOURER DETECTED!"
      };
    } else {
      const mk = tier - 3;
      const scaledHp = 180 + (tier - 4) * 55;
      const scaledScore = 6000 + (tier - 4) * 2000;
      const scaledTokens = 5 + (tier - 4);
      return {
        tier: tier,
        name: `QUANTUM LEVIATHAN ${mk > 1 ? `MK-${mk}` : 'APEX'}`,
        subtitle: "CLASS-IV OMEGA OVERLORD",
        color: "#00f0ff",
        secondaryColor: "#38bdf8",
        glowColor: "rgba(0, 240, 255, 0.6)",
        coreColor: "#ff0055",
        hullColor: "#0c2130",
        maxHp: scaledHp,
        w: 125,
        h: 104,
        baseVy: 3.2,
        shootInterval: Math.max(45, 56 - (tier - 4) * 2),
        bulletSpeed: 6.2,
        attackType: "apex_maelstrom",
        bonusScore: scaledScore,
        bonusTokens: scaledTokens,
        announcement: `⚡ OMEGA THREAT: QUANTUM LEVIATHAN ${mk > 1 ? `MK-${mk} ` : ''}UNLEASHED!`
      };
    }
  }

  onBossDestroyed() {
    if (!this.boss) return;
    const b = this.boss;
    const bonusTokens = b.bonusTokens || 2;
    const bonusScore = b.bonusScore || 1500;
    
    this.bonusTokensCollected = (this.bonusTokensCollected || 0) + bonusTokens;
    this.bossDefeatedCount = (this.bossDefeatedCount || 0) + 1;
    this.score += bonusScore;

    // Massive tiered explosion spectacle
    this.createExplosionSparks(b.x + b.w / 2, b.y + b.h / 2, b.color, 50);
    this.createExplosionSparks(b.x + b.w / 2, b.y + b.h / 2, b.coreColor, 35);
    this.createExplosionSparks(b.x + b.w / 2, b.y + b.h / 2, '#ffffff', 25);
    if (typeof sfx.playExplosion === 'function') sfx.playExplosion();

    this.addNotification(`🏆 ${b.name} DEFEATED! +${bonusTokens * 5} PGT`, b.color, 'boss_defeat');
    this.addFloatText(`+${bonusScore}`, b.x + b.w / 2, b.y + b.h / 2, '#ffd700', 1.25);

    const liveScoreEl = document.getElementById('game-live-score');
    this.updateScoreUI();

    // in-game toast removed

    this.boss = null; // Boss eliminated, arcade session continues seamlessly!
  }

  updateScoreUI() {
    if (this._lastScoreVal !== this.score) {
      this._lastScoreVal = this.score;
      if (!this._scoreEl) this._scoreEl = document.getElementById('game-live-score');
      if (this._scoreEl) this._scoreEl.textContent = this.score;
    }
    if (this._lastShardsVal !== this.shardsCollected) {
      this._lastShardsVal = this.shardsCollected;
      if (!this._shardsEl) this._shardsEl = document.getElementById('game-live-shards');
      if (this._shardsEl) this._shardsEl.textContent = this.shardsCollected;
    }
  }

  // --- Entity Updates ---
  update() {
    this.gameTime++;
    
    // Smooth continuous difficulty & speed acceleration (+0.015 speed increase per second)
    this.difficulty += 0.00025;
    this.baseSpeedMult = 0.9 + (this.difficulty - 1) * 0.25;

    // Throttle HUD DOM updates to once every 10 frames (~6x/sec) using cached multipliers
    if (!this._hudTick || this._hudTick >= 10) {
      this._hudTick = 0;
      const playerMult = this._cachedPlayerMult || 1.0;
      const globalEarnMult = this._cachedGlobalEarnMult !== undefined ? this._cachedGlobalEarnMult : 1.0;
      const liveRawPgt = Math.min(75.0, ((this.score / 2500.0) + (this.shardsCollected * 0.05)) * globalEarnMult);
      const liveFinalPgt = Math.min(1500.0, (liveRawPgt * playerMult) + Math.min((this.bonusTokensCollected || 0) * 5.0, 100.0));

      if (!this._earnedEl) this._earnedEl = document.getElementById('game-live-earned');
      const earnedStr = liveFinalPgt.toFixed(2);
      if (this._earnedEl && this._lastEarnedVal !== earnedStr) {
        this._lastEarnedVal = earnedStr;
        this._earnedEl.textContent = earnedStr;
      }

      if (!this._boostLabelEl) this._boostLabelEl = document.getElementById('game-nft-boost-label');
      const featBadge = (this._cachedFeaturedMult > 1.0) ? ' <span style="color:#00ff88; font-size:0.75rem;">(⭐ +10%)</span>' : '';
      const boostHtml = `${playerMult.toFixed(2)}x${featBadge}`;
      if (this._boostLabelEl && this._lastBoostVal !== boostHtml) {
        this._lastBoostVal = boostHtml;
        this._boostLabelEl.innerHTML = boostHtml;
      }
    } else {
      this._hudTick++;
    }

    // 0. Update Starfield & Parallax Nebulae
    const starSpeedMult = this.slowMo ? 0.4 : 1.0;
    if (this.nebulae) {
      for (let i = 0; i < this.nebulae.length; i++) {
        const nb = this.nebulae[i];
        nb.x -= nb.speed * (this.baseSpeedMult || 1.0) * starSpeedMult;
        if (nb.x < -nb.r) {
          nb.x = this.width + nb.r;
          nb.y = 40 + Math.random() * (this.height - 80);
        }
      }
    }
    if (this.stars) {
      this.stars.forEach(star => {
        star.x -= star.speed * (this.baseSpeedMult || 1.0) * starSpeedMult;
        if (star.x < -10) {
          star.x = this.width + 10;
          star.y = Math.random() * this.height;
        }
      });
    }

    // Handle Slow-Mo Chronos Timer
    if (this.slowMo) {
      this.slowMoTime--;
      if (this.slowMoTime <= 0) {
        this.slowMo = false;
        // in-game toast removed
      }
    }

    // 1. Move Player
    const dy = (this.keys.w || this.keys.ArrowUp ? -1 : 0) + (this.keys.s || this.keys.ArrowDown ? 1 : 0);
    const dx = (this.keys.a || this.keys.ArrowLeft ? -1 : 0) + (this.keys.d || this.keys.ArrowRight ? 1 : 0);
    
    if (this.player) {
      const pad = this.player.radius + 5;
      const maxAllowedX = this.width * 0.75; // Allow flying up to 3/4 of the window width!

      if (dx !== 0 || dy !== 0) {
        // Keyboard Steering (Overrides mouse while keys are held)
        this.mouseActive = false;
        this.targetMouseX = null;
        this.targetMouseY = null;
        this.player.y += dy * this.player.speed;
        this.player.x += dx * this.player.speed;

        // Smooth 3D Banking Tilt
        const targetTilt = dy * 0.35; // radians (~20 deg)
        this.player.tilt += (targetTilt - this.player.tilt) * 0.2;
      } else if (this.mouseActive && this.targetMouseX !== null && this.targetMouseY !== null) {
        // Mouse Steering (PC) - Fluidly tracks cursor within 3/4 screen limit
        const clampedTargetX = Math.max(pad, Math.min(this.targetMouseX, maxAllowedX));
        const clampedTargetY = Math.max(pad, Math.min(this.targetMouseY, this.height - pad));
        
        const prevY = this.player.y;
        const lerpFactor = 0.22;
        this.player.x += (clampedTargetX - this.player.x) * lerpFactor;
        this.player.y += (clampedTargetY - this.player.y) * lerpFactor;

        // Dynamic 3D Banking Tilt from Mouse Vertical Velocity
        const mouseVy = this.player.y - prevY;
        const targetTilt = Math.abs(mouseVy) > 0.08 ? Math.max(-0.4, Math.min(0.4, mouseVy * 0.08)) : 0;
        this.player.tilt += (targetTilt - this.player.tilt) * 0.25;
      } else {
        // Neutral Flight / Idle: Smoothly level banking tilt back to horizontal (0)
        this.player.tilt += (0 - (this.player.tilt || 0)) * 0.18;
        if (Math.abs(this.player.tilt) < 0.001) this.player.tilt = 0;
      }

      // Continuous firing when mouse button is held down or Spacebar is pressed
      if (this.isMouseDown || this.keys[' ']) {
        this.shootPlasma();
      }

      // Keep player inside canvas boundary (Up to 3/4 width)
      if (this.player.y < pad) this.player.y = pad;
      if (this.player.y > this.height - pad) this.player.y = this.height - pad;
      if (this.player.x < pad) this.player.x = pad;
      if (this.player.x > maxAllowedX) this.player.x = maxAllowedX; // Keep in 3/4 window (75%)

      // Decay shield & post-shield invulnerability timers
      if (this.player.invulnTimer > 0) {
        this.player.invulnTimer--;
      }
      if (this.player.shield) {
        if ((this.player.shieldTime || 0) > 0) {
          this.player.shieldTime--;
        }
        if ((this.player.shieldTime || 0) <= 0 && !this.player.celestialAegis) {
          this.player.shield = false;
          // in-game toast removed
        }
      }

      // Decay weapon overcharge timer
      if (this.player.tripleGun) {
        this.player.tripleTime--;
        if (this.player.tripleTime <= 0) {
          this.player.tripleGun = false;
          this.player.weaponLevel = 0;
          // in-game toast removed
        }
      }

      // Decay tactical dash cooldown
      if (this.player.dashCooldown > 0) {
        this.player.dashCooldown--;
      }

      // Handle active tactical barrel roll dash
      if (this.player.isDashing) {
        this.player.dashTimer--;
        this.player.dashRoll += (Math.PI * 2) / 22; // Complete full 360 roll

        // Spawn high-speed spiral contrail energy particles (throttled)
        if (this.gameTime % 4 === 0) {
          const sideOffset = Math.sin(this.player.dashRoll) * 16;
          this.particles.push({
            x: this.player.x - 12,
            y: this.player.y + sideOffset,
            vx: -5.0 - Math.random() * 2.0,
            vy: (Math.random() - 0.5) * 2.5,
            color: Math.random() > 0.4 ? '#00f0ff' : '#ffffff',
            alpha: 0.9,
            size: 2.5 + Math.random() * 2.0
          });
        }

        if (this.player.dashTimer <= 0) {
          this.player.isDashing = false;
          this.player.dashRoll = 0;
        }
      }

      // Pulse glows
      this.player.glowPulse = Math.sin(this.gameTime * 0.1) * 3;

      // Spawn reactive radiant thrust exhaust particles
      if (this.gameTime % 2 === 0) {
        const isDash = this.player.isDashing;
        this.particles.push({
          x: this.player.x - (isDash ? 18 : 14),
          y: this.player.y + (Math.random() * 6 - 3),
          vx: -(isDash ? 5.5 : 2.2 + Math.random() * 2.5),
          vy: Math.random() * 1 - 0.5,
          color: isDash ? '#00f0ff' : (Math.random() > 0.4 ? '#00f0ff' : '#ff007f'),
          alpha: 0.95,
          size: (isDash ? 3.5 : 2.2) + Math.random() * 3
        });
      }

      // Auto-fire dual or quad plasma blasters based on Rapid Fire level (Lv.1..5 -> 8, 7, 6, 5, 4 frames at 60Hz)
      const rapidLevel = Math.max(1, Math.min(5, Number(this.nftShip?.rapidFireLevel) || 1));
      const autoFireCadence = [8, 8, 7, 6, 5, 4][rapidLevel];
      if (this.gameTime % autoFireCadence === 0) {
        this.lastShootTime = performance.now();
        const plasmaDmg = this.nftPlasmaMultiplier || 1.0;
        if (this.player.tripleGun) {
          this.bullets.push({ x: this.player.x + 22, y: this.player.y - 4, vx: 13, vy: 0, isQuad: true, damage: plasmaDmg });
          this.bullets.push({ x: this.player.x + 22, y: this.player.y + 4, vx: 13, vy: 0, isQuad: true, damage: plasmaDmg });
          this.bullets.push({ x: this.player.x + 20, y: this.player.y - 10, vx: 12.5, vy: -1.8, isQuad: true, damage: plasmaDmg });
          this.bullets.push({ x: this.player.x + 20, y: this.player.y + 10, vx: 12.5, vy: 1.8, isQuad: true, damage: plasmaDmg });
        } else {
          this.bullets.push({ x: this.player.x + 22, y: this.player.y - 5, vx: 12, vy: 0, damage: plasmaDmg });
          this.bullets.push({ x: this.player.x + 22, y: this.player.y + 5, vx: 12, vy: 0, damage: plasmaDmg });
        }
        if (typeof sfx.playLaser === 'function') sfx.playLaser();
      }

      // Auto-launch seeking micro-missiles (strictly Level 2 Weapon Overcharge)
      if (this.player.weaponLevel >= 2) {
        const missileCadence = Math.max(60, Math.min(120, Math.round((this.nftMissileCooldown || 1900) / 16.67)));
        if (this.gameTime % missileCadence === 0) {
          this.launchSeekingMissile();
        }
      }
    }

    // 2. Spawn Obstacles (glowing gate beams - reduced frequency for better breathing room!)
    const spawnRate = Math.max(120 - Math.floor(this.difficulty * 6), 70);
    if (this.gameTime % spawnRate === 0) {
      const obstacleWidth = 18;
      const speed = (1.6 + Math.random() * 0.8) * (0.9 + this.difficulty * 0.1);
      
      const obstacleType = Math.random();
      let obstacleHeight = 90 + Math.random() * 100;
      let obstacleY = 0;

      if (obstacleType < 0.33) {
        obstacleY = 0;
      } else if (obstacleType < 0.66) {
        obstacleY = this.height - obstacleHeight;
      } else {
        obstacleHeight = 75 + Math.random() * 50;
        obstacleY = (this.height - obstacleHeight) / 2 + (Math.random() * 80 - 40);
      }

      this.obstacles.push({
        x: this.width + 20,
        y: obstacleY,
        w: obstacleWidth,
        h: obstacleHeight,
        vx: -speed,
        glowPulse: 0,
        nearMissChecked: false
      });
    }

    // 2.5 Spawn Asteroids & Shooter Enemy Ships
    // Spawns tumbling asteroids every ~80 frames (non-shooting)
    if (this.gameTime % 80 === 0) {
      const speed = (2.0 + Math.random() * 1.0) * (0.9 + this.difficulty * 0.1);
      const radius = 12 + Math.random() * 12;
      const startY = radius + 20 + Math.random() * (this.height - radius * 2 - 40);
      
      // Generate jagged rock points
      const points = [];
      const numPts = 7 + Math.floor(Math.random() * 4);
      for (let p = 0; p < numPts; p++) {
        const angle = (p * Math.PI * 2) / numPts;
        const radVar = radius * (0.7 + Math.random() * 0.5);
        points.push({ x: Math.cos(angle) * radVar, y: Math.sin(angle) * radVar });
      }

      this.enemies.push({
        type: 'asteroid',
        x: this.width + 30,
        y: startY,
        baseY: startY,
        radius: radius,
        vx: -speed,
        rotation: 0,
        rotSpeed: (Math.random() - 0.5) * 0.08,
        points: points,
        hp: radius > 18 ? 2 : 1
      });
    }

    // Spawns Enemy Shooter Ships every ~260 frames (Shooter enemies!)
    if (this.gameTime % 260 === 0) {
      const speed = (1.8 + Math.random() * 0.6) * (0.9 + this.difficulty * 0.1);
      const startY = 50 + Math.random() * (this.height - 100);
      this.enemies.push({
        type: 'shooter',
        x: this.width + 30,
        y: startY,
        baseY: startY,
        radius: 14,
        vx: -speed,
        bobPhase: Math.random() * Math.PI * 2,
        shootTimer: 0,
        hp: 2
      });
    }

    // 2.8 Big Boss Encounter (Every 60 Seconds / 3600 frames)
    if (this.gameTime >= 3600 && (this.gameTime - this.lastBossSpawnFrame >= 3600) && !this.boss) {
      this.lastBossSpawnFrame = this.gameTime;
      this.bossEncounterCount = (this.bossEncounterCount || 0) + 1;
      const archetype = this.getBossArchetype(this.bossEncounterCount);

      this.boss = {
        ...archetype,
        x: this.width + 120,
        targetX: this.width - archetype.w - 30,
        y: this.height / 2 - archetype.h / 2,
        vy: archetype.baseVy,
        hp: archetype.maxHp,
        shootTimer: 0,
        isEnraged: false,
        hasEntered: false,
        swayTime: 0
      };
      // in-game toast removed
      if (typeof sfx.playExplosion === 'function') sfx.playExplosion();
    }

    // Update Big Boss if active
    if (this.boss) {
      const b = this.boss;
      const bossSpeedMult = this.slowMo ? 0.5 : 1.0;

      // 1. Enter from right (explicit state flag prevents re-entering entrance loop on horizontal sway)
      if (!b.hasEntered) {
        b.x -= 2.2 * bossSpeedMult;
        if (b.x <= b.targetX) {
          b.x = b.targetX;
          b.hasEntered = true;
          b.swayTime = 0;
        }
      } else {
        // Enrage check (Tier 3 & 4 when HP < 40%)
        if (b.tier >= 3 && (b.hp / b.maxHp < 0.4) && !b.isEnraged) {
          b.isEnraged = true;
          b.vy *= 1.25;
          b.shootInterval = Math.round(b.shootInterval * 0.75);
          this.addNotification(`🔥 ${b.name} ENRAGED!`, '#ff0055', 'boss_enrage');
          // in-game toast removed
        }

        b.swayTime += 1 * bossSpeedMult;

        // Tier-specific movement patterns with clean boundary clamping and smooth harmonic sways
        if (b.tier === 1) {
          // Standard vertical patrol
          b.y += b.vy * bossSpeedMult;
          const minY = 45;
          const maxY = this.height - 45 - b.h;
          if (b.y < minY) {
            b.y = minY;
            b.vy = Math.abs(b.vy);
          } else if (b.y > maxY) {
            b.y = maxY;
            b.vy = -Math.abs(b.vy);
          }
        } else if (b.tier === 2) {
          // Vertical patrol + gentle horizontal sway (clamped to prevent clipping)
          b.y += b.vy * bossSpeedMult;
          const minY = 40;
          const maxY = this.height - 40 - b.h;
          if (b.y < minY) {
            b.y = minY;
            b.vy = Math.abs(b.vy);
          } else if (b.y > maxY) {
            b.y = maxY;
            b.vy = -Math.abs(b.vy);
          }
          b.x = Math.min(this.width - b.w - 12, b.targetX + Math.sin(b.swayTime * 0.035) * 25);
        } else if (b.tier === 3) {
          // Accelerated vertical sways + forward thrust lunges
          const vyMod = 1 + Math.sin(b.swayTime * 0.06) * 0.25;
          b.y += b.vy * vyMod * bossSpeedMult;
          const minY = 35;
          const maxY = this.height - 35 - b.h;
          if (b.y < minY) {
            b.y = minY;
            b.vy = Math.abs(b.vy);
          } else if (b.y > maxY) {
            b.y = maxY;
            b.vy = -Math.abs(b.vy);
          }
          b.x = Math.min(this.width - b.w - 15, b.targetX + Math.sin(b.swayTime * 0.045) * 35);
        } else {
          // Tier 4+: Complex figure-8 combat evasion
          const vyMod = 1 + Math.sin(b.swayTime * 0.07) * 0.28;
          b.y += b.vy * vyMod * bossSpeedMult;
          const minY = 30;
          const maxY = this.height - 30 - b.h;
          if (b.y < minY) {
            b.y = minY;
            b.vy = Math.abs(b.vy);
          } else if (b.y > maxY) {
            b.y = maxY;
            b.vy = -Math.abs(b.vy);
          }
          b.x = Math.min(this.width - b.w - 15, b.targetX + Math.sin(b.swayTime * 0.05) * 42);
        }
      }

      // Check direct collision with player ship
      if (this.player && 
          this.player.x + this.player.radius > b.x && 
          this.player.x - this.player.radius < b.x + b.w && 
          this.player.y + this.player.radius > b.y && 
          this.player.y - this.player.radius < b.y + b.h) {
        if (this.player.isDashing) {
          // Tactical Roll bounce off boss hull with shockwave
          this.player.x = Math.max(30, b.x - 38);
          this.createExplosionSparks(this.player.x, this.player.y, '#00f0ff', 20);
          b.hp -= 3.0; // Ram damage against boss
          this.score += 150;
          if (b.hp <= 0) {
            this.onBossDestroyed();
          }
        } else if ((this.player.invulnTimer || 0) > 0) {
          this.player.x = Math.max(30, b.x - 34);
        } else if (this.player.shield) {
          this.player.x = Math.max(30, this.player.x - 50);
          this.triggerShieldBreak(this.player.x, this.player.y);
        } else {
          this.createExplosionSparks(this.player.x, this.player.y, '#ff0055', 50);
          this.gameOver();
          return;
        }
      }

      // Attack Pattern Execution (active once boss is in position)
      if (b.hasEntered) {
        b.shootTimer++;
        if (b.shootTimer % (b.shootInterval || 65) === 0) {
          if (b.attackType === 'twin_railguns') {
            // Tier 1: Dual parallel straight lasers
            this.enemyBullets.push({ x: b.x - 8, y: b.y + 20, vx: -b.bulletSpeed, vy: 0, color: b.color });
            this.enemyBullets.push({ x: b.x - 8, y: b.y + b.h - 20, vx: -b.bulletSpeed, vy: 0, color: b.color });
          } else if (b.attackType === 'triple_spread') {
            // Tier 2: 3-way fan spread lasers (gentle, readable fan trajectory)
            this.enemyBullets.push({ x: b.x - 8, y: b.y + 16, vx: -b.bulletSpeed, vy: -1.2, color: b.color });
            this.enemyBullets.push({ x: b.x - 14, y: b.y + b.h / 2, vx: -b.bulletSpeed, vy: 0, color: b.coreColor });
            this.enemyBullets.push({ x: b.x - 8, y: b.y + b.h - 16, vx: -b.bulletSpeed, vy: 1.2, color: b.color });
          } else if (b.attackType === 'quad_barrage') {
            // Tier 3: 4-stream plasma volley (gentle, readable fan trajectory)
            this.enemyBullets.push({ x: b.x - 10, y: b.y + 14, vx: -b.bulletSpeed, vy: -1.6, color: b.color });
            this.enemyBullets.push({ x: b.x - 12, y: b.y + 30, vx: -b.bulletSpeed, vy: -0.5, color: b.coreColor });
            this.enemyBullets.push({ x: b.x - 12, y: b.y + b.h - 30, vx: -b.bulletSpeed, vy: 0.5, color: b.coreColor });
            this.enemyBullets.push({ x: b.x - 10, y: b.y + b.h - 14, vx: -b.bulletSpeed, vy: 1.6, color: b.color });
          } else {
            // Tier 4+: 5-way spread fan
            this.enemyBullets.push({ x: b.x - 10, y: b.y + 10, vx: -b.bulletSpeed, vy: -3.0, color: b.color });
            this.enemyBullets.push({ x: b.x - 12, y: b.y + 26, vx: -b.bulletSpeed, vy: -1.5, color: b.secondaryColor });
            this.enemyBullets.push({ x: b.x - 16, y: b.y + b.h / 2, vx: -b.bulletSpeed * 1.15, vy: 0, color: b.coreColor });
            this.enemyBullets.push({ x: b.x - 12, y: b.y + b.h - 26, vx: -b.bulletSpeed, vy: 1.5, color: b.secondaryColor });
            this.enemyBullets.push({ x: b.x - 10, y: b.y + b.h - 10, vx: -b.bulletSpeed, vy: 3.0, color: b.color });
          }
        }

        // Tier 4+ Seeking Ion Orbs (every 110 frames)
        if (b.tier >= 4 && b.shootTimer % 110 === 0 && this.player) {
          const angle = Math.atan2(this.player.y - (b.y + b.h / 2), this.player.x - b.x);
          this.enemyBullets.push({
            x: b.x - 15,
            y: b.y + b.h / 2,
            vx: Math.cos(angle) * 5.4,
            vy: Math.sin(angle) * 5.4,
            radius: 8,
            isOrb: true,
            color: b.coreColor
          });
        }
      }
    }

    // 3. Update Player Plasma Bullets
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx;
      b.y += (b.vy || 0);

      let bulletHit = false;

      // Bullet hit Big Boss?
      if (this.boss && b.x > this.boss.x && b.x < this.boss.x + this.boss.w && b.y > this.boss.y && b.y < this.boss.y + this.boss.h) {
        const hitDmg = b.damage || (this.nftPlasmaMultiplier || 1.0);
        this.boss.hp -= hitDmg;
        if (this.gameTime % 2 === 0) {
          const sparkCol = this.nftRarity?.flame || this.boss.secondaryColor || '#00f0ff';
          this.createExplosionSparks(b.x, b.y, sparkCol, 3);
        }
        bulletHit = true;

        if (this.boss.hp <= 0) {
          this.onBossDestroyed();
        }
      }

      // Bullet hit enemy asteroids or shooter ships?
      if (!bulletHit) {
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          const dx = b.x - e.x;
          const dy = b.y - e.y;
          if (Math.sqrt(dx*dx + dy*dy) < e.radius + 6) {
            const hitDmg = b.damage || (this.nftPlasmaMultiplier || 1.0);
            e.hp -= hitDmg;
            this.createExplosionSparks(e.x, e.y, e.type === 'asteroid' ? '#aaaaaa' : '#ff0055', 6);
            bulletHit = true;

            if (e.hp <= 0) {
              const points = e.type === 'shooter' ? 200 : 100;
              this.createExplosionSparks(e.x, e.y, e.type === 'asteroid' ? '#8a8a9a' : '#ff2255', 20);
              if (typeof sfx.playExplosion === 'function') sfx.playExplosion();
              
              this.score += points;
              this.addFloatText(
                e.type === 'shooter' ? `💥 +${points}` : `+${points}`,
                e.x,
                e.y - 16,
                e.type === 'shooter' ? '#ff3377' : '#38bdf8'
              );
              this.updateScoreUI();
              this.enemies.splice(j, 1);
            }
            break;
          }
        }
      }

      if (bulletHit || b.x > this.width + 20 || b.y < -30 || b.y > this.height + 30) {
        this.bullets.splice(i, 1);
      }
    }

    // 3.5 Update Homing / Seeking Missiles (Lvl 2 Weapon Boost)
    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const m = this.missiles[i];
      m.life--;
      if (m.life <= 0) {
        this.missiles.splice(i, 1);
        continue;
      }

      // Target Acquisition: Find closest threat (Boss dreadnought, enemy asteroid, or shooter fighter)
      let closestTarget = this.boss || null;
      let minDist = closestTarget ? Math.hypot((this.boss.x + this.boss.w / 2) - m.x, (this.boss.y + this.boss.h / 2) - m.y) : 9999;

      for (const e of this.enemies) {
        const dist = Math.hypot(e.x - m.x, e.y - m.y);
        if (dist < minDist) {
          minDist = dist;
          closestTarget = e;
        }
      }

      if (closestTarget) {
        const tx = closestTarget.w ? (closestTarget.x + closestTarget.w / 2) : closestTarget.x;
        const ty = closestTarget.h ? (closestTarget.y + closestTarget.h / 2) : closestTarget.y;
        const targetAngle = Math.atan2(ty - m.y, tx - m.x);
        const curAngle = Math.atan2(m.vy, m.vx);
        
        // Angular difference wrapped between -PI and PI to eliminate orbiting
        let angleDiff = targetAngle - curAngle;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

        // Dynamic turn rate: sharpens as the missile nears its target to prevent overshooting
        const turnRate = minDist < 100 ? 0.25 : (minDist < 200 ? 0.18 : 0.12);
        const newAngle = curAngle + Math.max(-turnRate, Math.min(turnRate, angleDiff));

        m.vx = Math.cos(newAngle) * m.speed;
        m.vy = Math.sin(newAngle) * m.speed;
      } else {
        // Accelerate forward if no active targets
        m.vx = Math.min(m.speed, m.vx + 0.2);
      }

      m.x += m.vx;
      m.y += m.vy;

      // Exhaust smoke & flame trail particles (calibrated for enlarged missile)
      if (this.gameTime % 2 === 0) {
        this.particles.push({
          x: m.x - 14,
          y: m.y + (Math.random() * 6 - 3),
          vx: -(2.0 + Math.random() * 1.5),
          vy: (Math.random() - 0.5) * 1.2,
          color: Math.random() > 0.4 ? '#ffaa00' : '#ff0055',
          alpha: 0.9,
          size: 3 + Math.random() * 2.5
        });
      }

      let missileHit = false;

      // Hit Big Boss?
      if (this.boss && m.x > this.boss.x && m.x < this.boss.x + this.boss.w && m.y > this.boss.y && m.y < this.boss.y + this.boss.h) {
        this.boss.hp -= (m.damage || 3);
        this.createExplosionSparks(m.x, m.y, '#ffaa00', 16);
        if (typeof sfx.playExplosion === 'function') sfx.playExplosion();
        missileHit = true;

        if (this.boss.hp <= 0) {
          this.onBossDestroyed();
        }
      }

      // Hit Enemy Asteroids or Shooter Ships?
      if (!missileHit) {
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          const dx = m.x - e.x;
          const dy = m.y - e.y;
          if (Math.hypot(dx, dy) < e.radius + 16) {
            e.hp -= (m.damage || 3);
            this.createExplosionSparks(e.x, e.y, '#ffaa00', 18);
            if (typeof sfx.playExplosion === 'function') sfx.playExplosion();
            missileHit = true;

            if (e.hp <= 0) {
              const points = e.type === 'shooter' ? 200 : 100;
              this.score += points;
              this.addFloatText(`🚀 +${points}`, e.x, e.y - 16, '#ffaa00');
              this.updateScoreUI();
              this.enemies.splice(j, 1);
            }
            break;
          }
        }
      }

      if (missileHit || m.x > this.width + 40 || m.x < -40 || m.y < -40 || m.y > this.height + 40) {
        this.missiles.splice(i, 1);
      }
    }

    // 4. Update Enemy Plasma Bullets (Shooter Enemy & Boss Lasers)
    const bulletSpeedMult = (this.slowMo ? 0.5 : 1.0);
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const eb = this.enemyBullets[i];
      eb.x += eb.vx * bulletSpeedMult;
      eb.y += (eb.vy || 0) * bulletSpeedMult;

      // Collide with Player?
      if (this.player && Math.hypot(this.player.x - eb.x, this.player.y - eb.y) < this.player.radius + 6) {
        this.enemyBullets.splice(i, 1);
        if (this.player.isDashing) {
          // Bullet deflected during tactical barrel roll!
          this.createExplosionSparks(eb.x, eb.y, '#00f0ff', 12);
          this.score += 50;
          this.updateScoreUI();
          continue;
        }
        if ((this.player.invulnTimer || 0) > 0) {
          continue;
        }
        if (this.player.shield) {
          this.triggerShieldBreak(eb.x, eb.y);
        } else {
          this.createExplosionSparks(this.player.x, this.player.y, '#ff0055', 40);
          this.gameOver();
          return;
        }
        continue;
      }

      if (eb.x < -20) {
        this.enemyBullets.splice(i, 1);
      }
    }

    // 4.5 Update Enemies (Asteroids & Shooter Ships)
    const currentSpeedMult = this.slowMo ? 0.5 : 1.0;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.x += e.vx * (this.baseSpeedMult || 1.0) * currentSpeedMult;
      
      if (e.type === 'asteroid') {
        e.rotation += e.rotSpeed;
      } else if (e.type === 'shooter') {
        e.y = e.baseY + Math.sin(this.gameTime * 0.06 + e.bobPhase) * 22;
        
        // Shooter enemy fires red laser every ~85 frames (calibrated speed for fair reaction window)
        e.shootTimer++;
        if (e.shootTimer % 85 === 0) {
          const shooterLaserSpeed = 4.2 + (this.difficulty - 1) * 0.35;
          this.enemyBullets.push({ x: e.x - 10, y: e.y, vx: -shooterLaserSpeed, vy: 0 });
        }
      }

      // Collide with Player Ship?
      if (this.player && this.checkCircleCollision(this.player, e)) {
        if (this.player.isDashing) {
          // Dash Ram Shatter!
          this.enemies.splice(i, 1);
          const pts = e.type === 'shooter' ? 250 : 150;
          this.score += pts;
          this.createExplosionSparks(e.x, e.y, '#00f0ff', 25);
          if (typeof sfx.playExplosion === 'function') sfx.playExplosion();
          this.addFloatText(`💥 DASH +${pts}`, e.x, e.y - 18, '#00f0ff');
          this.updateScoreUI();
          continue;
        } else if ((this.player.invulnTimer || 0) > 0) {
          continue;
        } else if (this.player.shield) {
          this.enemies.splice(i, 1);
          this.triggerShieldBreak(e.x, e.y);
          continue;
        } else {
          this.createExplosionSparks(this.player.x, this.player.y, '#ff0055', 40);
          this.gameOver();
          return;
        }
      }

      if (e.x < -40) {
        this.enemies.splice(i, 1);
      }
    }

    // 5. Spawn Collectibles (PGT Energy Shards, Ultra-Rare PGT Crystals & Quantum Relics)
    if (this.gameTime % 90 === 0) {
      const rand = Math.random();
      // ~0.10% base (1 in 1000 cycles / ~25 mins): Quantum Relic Drop (doubled with Quantum Relic Seeker NFT)
      // ~0.35% (1 in 280 cycles / ~7 mins): Ultra-Rare PGT Crystal (+10 PGT)
      // 99.55%: Standard PGT Energy Shard (+100 pts)
      const relicMult = (typeof window !== 'undefined' && typeof window.getRelicSpawnMultiplier === 'function') ? window.getRelicSpawnMultiplier() : 1.0;
      const relicChance = 0.0010 * relicMult;
      // Anti-Cheat Hard Cap: Strictly max 1 relic drop per game session across all modes
      const isRelic = (this.sessionRelicsDroppedCount || 0) < 1 && (rand < relicChance);
      const isRareCrystal = !isRelic && rand < (relicChance + 0.0035);

      if (isRelic) {
        this.sessionRelicsDroppedCount = (this.sessionRelicsDroppedCount || 0) + 1;
        // Weighted Relic Rarity: Base 2% Mythic / 13% Legendary / 35% Epic / 50% Rare (Relic Seeker doubles Mythic -> 4% & Legendary -> 26%)
        const relicRand = Math.random();
        const mythicCut = relicMult > 1 ? 0.04 : 0.02;
        const legendaryCut = relicMult > 1 ? 0.30 : 0.15;
        const epicCut = relicMult > 1 ? 0.65 : 0.50;
        let pickedRelic = { id: 'relic_astrododge_prism', name: 'Quantum Prism', rarity: 'rare', color: '#00f0ff' };
        if (relicRand < mythicCut) {
          pickedRelic = Math.random() < 0.5
            ? { id: 'relic_apex_singularity', name: 'Quantum Singularity Core', rarity: 'mythic', color: '#ff0055' }
            : { id: 'relic_apex_genesis', name: 'Genesis Matrix', rarity: 'mythic', color: '#ff0055' };
        } else if (relicRand < legendaryCut) {
          pickedRelic = { id: 'relic_astrododge_compass', name: 'Chrono Compass', rarity: 'legendary', color: '#ffd700' };
        } else if (relicRand < epicCut) {
          pickedRelic = { id: 'relic_astrododge_deflector', name: 'Kinetic Deflector', rarity: 'epic', color: '#bd00ff' };
        }

        this.collectibles.push({
          type: 'quantum_relic',
          relicId: pickedRelic.id,
          relicName: pickedRelic.name,
          relicColor: pickedRelic.color,
          relicRarity: pickedRelic.rarity,
          x: this.width + 20,
          y: 40 + Math.random() * (this.height - 80),
          radius: 16,
          vx: -1.8,
          glowPulse: 0
        });
      } else {
        this.collectibles.push({
          type: isRareCrystal ? 'rare_crystal' : 'shard',
          x: this.width + 20,
          y: 30 + Math.random() * (this.height - 60),
          radius: isRareCrystal ? 14 : 10,
          vx: isRareCrystal ? -1.8 : (-2.0 - Math.random() * 1.0),
          glowPulse: 0
        });
      }
    }

    // 6. Spawn Power-ups (Shield, Chronos Slow-Mo, OR Triple Laser)
    if (this.gameTime % 400 === 0) {
      const rand = Math.random();
      let type = 'triple';
      if (rand < 0.35) type = 'shield';
      else if (rand < 0.65) type = 'slow';
      
      this.powerups.push({
        type: type,
        x: this.width + 20,
        y: 40 + Math.random() * (this.height - 80),
        radius: 11,
        vx: -2.2
      });
    }

    // 7. Update Obstacles (Base speed acceleration & Slow-Mo multiplier apply!)
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.x += obs.vx * (this.baseSpeedMult || 1.0) * currentSpeedMult;
      obs.glowPulse = Math.sin(this.gameTime * 0.15 + i) * 4;

      // Near Miss Bonus Check (Passing within 28px of player without colliding)
      if (this.player && !obs.nearMissChecked && obs.x < this.player.x) {
        obs.nearMissChecked = true;
        const distY = Math.abs(this.player.y - (obs.y + obs.h / 2));
        if (distY < obs.h / 2 + 35) {
          const nearPts = 50;
          this.score += nearPts;
          this.addFloatText('⚡ NEAR MISS +50', this.player.x, this.player.y - 24, '#ffd700');
          sfx.playCoin();
          this.updateScoreUI();
        }
      }

      // Collide with Player
      if (this.player && this.checkCollision(this.player, obs)) {
        if (this.player.isDashing) {
          if (!obs.slipstreamDodged) {
            obs.slipstreamDodged = true;
            const evadePts = 100;
            this.score += evadePts;
            this.createExplosionSparks(this.player.x, this.player.y, '#00f0ff', 6);
            this.addFloatText('🌀 SLIPSTREAM +100', this.player.x, this.player.y - 24, '#00f0ff');
            this.updateScoreUI();
          }
          continue;
        } else if ((this.player.invulnTimer || 0) > 0) {
          continue;
        } else if (this.player.shield) {
          this.obstacles.splice(i, 1);
          this.triggerShieldBreak(obs.x, this.player.y);
          continue;
        } else {
          this.createExplosionSparks(this.player.x, this.player.y, '#ff0055', 40);
          this.gameOver();
          return;
        }
      }

      // Out of bounds cleanup
      if (obs.x + obs.w < -20) {
        this.obstacles.splice(i, 1);
        this.score += 25; // Passive survival score
        this.updateScoreUI();
      }
    }

    // 8. Update Collectibles
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const col = this.collectibles[i];
      col.x += col.vx * currentSpeedMult;
      col.glowPulse = Math.sin(this.gameTime * 0.2 + i) * 3;

      if (this.player && this.checkCircleCollision(this.player, col)) {
        if (col.type === 'quantum_relic') {
          if (typeof sfx.playPowerUp === 'function') sfx.playPowerUp();
          this.score += 1000;
          
          if (typeof window.triggerRelicCelebration === 'function') {
            window.triggerRelicCelebration({
              id: col.relicId,
              name: col.relicName,
              rarity: col.relicRarity || 'rare',
              gameName: 'AstroDodge',
              image: `metadata/images/relics/${col.relicId}.jpg`,
              sessionId: this.sessionId
            });
          } else {
            // in-game toast removed
            if (window.appState && window.appState.state) {
              const currentRelics = { ...(window.appState.state.relics || {}) };
              const prev = currentRelics[col.relicId] || { unminted: 0, onchain: 0, total: 0, token_ids: [] };
              currentRelics[col.relicId] = {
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
                  p_relic_id: col.relicId,
                  p_amount: 1
                }).catch(e => console.warn("[Relic Harvest Sync]", e));
              }
            }
          }
          
          this.addNotification('🏺 QUANTUM RELIC!', '#00f0ff', 'relic');
          this.createExplosionSparks(col.x, col.y, col.relicColor || '#ffd700', 35);
        } else if (col.type === 'rare_crystal') {
          if (typeof sfx.playPowerUp === 'function') sfx.playPowerUp();
          this.shardsCollected += 5;
          this.score += 500;
          
          // +10 PGT bonus reward verified and credited at game over!
          this.bonusTokensCollected = (this.bonusTokensCollected || 0) + 2;
          // in-game toast removed
          
          this.addNotification('💎 RARE CRYSTAL! +10 PGT', '#ffd700', 'crystal');
          this.createExplosionSparks(col.x, col.y, '#ffd700', 25);
        } else {
          sfx.playCoin();
          this.shardsCollected++;
          this.score += 100;
          this.createExplosionSparks(col.x, col.y, '#00f0ff', 12);
          this.createExplosionSparks(col.x, col.y, '#ffffff', 6);
        }
        
        this.updateScoreUI();
        this.updateScoreUI();
        this.collectibles.splice(i, 1);
        continue;
      }

      if (col.x < -20) {
        this.collectibles.splice(i, 1);
      }
    }

    // 7. Update Power-ups (Shield & Chronos Slow-Mo)
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const pup = this.powerups[i];
      pup.x += pup.vx * currentSpeedMult;

      if (this.player && this.checkCircleCollision(this.player, pup)) {
        sfx.playPowerUp();
        const overdriveMult = this.nftOverdriveMultiplier || 1.0;
        if (pup.type === 'slow') {
          this.slowMo = true;
          this.slowMoTime = Math.round(600 * overdriveMult); // Base 10s scaled by Overdrive Matrix
          this.addNotification('⌛ CHRONOS WARP!', '#c084fc', 'slow');
          this.createExplosionSparks(pup.x, pup.y, '#00f0ff', 18);
        } else if (pup.type === 'triple') {
          const durationFrames = Math.round(1200 * overdriveMult);
          if (this.player.tripleGun && (this.player.weaponLevel || 0) >= 1) {
            // Already have weapon boost -> Upgrade to Level 2 (Quad-Lasers + Homing Missiles)!
            this.player.weaponLevel = 2;
            this.player.tripleTime = durationFrames;
            this.addNotification('🚀 LVL 2 HOMING MISSILES!', '#ffaa00', 'weapon');
            this.createExplosionSparks(pup.x, pup.y, '#ffaa00', 30);
          } else {
            // Level 1: 4-Bullet Quad Spread
            this.player.tripleGun = true;
            this.player.weaponLevel = 1;
            this.player.tripleTime = durationFrames;
            this.addNotification('⚡ QUAD-LASER ACTIVE!', '#00f0ff', 'weapon');
            this.createExplosionSparks(pup.x, pup.y, '#ff00ff', 20);
          }
        } else {
          this.player.shield = true;
          const shieldFrames = Math.round(1200 * overdriveMult);
          this.player.shieldTime = shieldFrames;
          this.addNotification('🛡️ ENERGY SHIELD!', '#ffd700', 'shield');
          this.createExplosionSparks(pup.x, pup.y, '#ffd700', 15);
        }
        
        this.powerups.splice(i, 1);
        continue;
      }

      if (pup.x < -20) {
        this.powerups.splice(i, 1);
      }
    }

    // 8. Update Particles (O(N) in-place compaction, zero splice churn)
    let pWrite = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= 0.02;
      if (p.alpha > 0) {
        this.particles[pWrite++] = p;
      }
    }
    this.particles.length = pWrite;

    // 9. Update Floating Texts in physics step so draw() stays pure & splice-free
    let ftWrite = 0;
    for (let i = 0; i < this.floatTexts.length; i++) {
      const ft = this.floatTexts[i];
      ft.y += ft.vy;
      if (ft.life !== undefined) {
        ft.life -= 1;
        ft.alpha = Math.max(0, Math.min(1, ft.life / ((ft.maxLife || 66) * 0.4)));
        if (ft.life > 0) {
          this.floatTexts[ftWrite++] = ft;
        }
      } else {
        ft.alpha -= 0.02;
        if (ft.alpha > 0) {
          this.floatTexts[ftWrite++] = ft;
        }
      }
    }
    this.floatTexts.length = ftWrite;

    // 10. Update Single-Slot Top Overwrite Notification Banner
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
    const hasActiveBadges = Boolean((this.player && (this.player.shield || this.player.tripleGun)) || this.slowMo);
    const bossIncomingActive = Boolean(!this.boss && (this.gameTime - this.lastBossSpawnFrame >= 3000));
    const startY = bossIncomingActive ? (hasActiveBadges ? 66 : 42) : (hasActiveBadges ? 44 : 18);
    const n = this.notifications[0];
    if (n) {
      if (n.y === null) n.y = startY - 5;
      n.y += (startY - n.y) * 0.32;
    }
  }

  // --- Collision Detection Helpers ---
  checkCollision(player, rect) {
    // Find the closest point on the rectangle to the circle's center
    const closestX = Math.max(rect.x, Math.min(player.x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(player.y, rect.y + rect.h));

    // Calculate distance between closest point and circle center
    const distanceX = player.x - closestX;
    const distanceY = player.y - closestY;
    
    const distanceSquared = (distanceX * distanceX) + (distanceY * distanceY);
    return distanceSquared < (player.radius * player.radius);
  }

  checkCircleCollision(c1, c2) {
    const dx = c1.x - c2.x;
    const dy = c1.y - c2.y;
    const dist = Math.sqrt(dx*dx + dy*dy);
    return dist < (c1.radius + c2.radius);
  }

  createExplosionSparks(x, y, color, count) {
    const remaining = 60 - this.particles.length;
    if (remaining <= 0) return;
    const safeColor = (typeof color === 'string' && color.startsWith('var('))
      ? (color.includes('danger') ? '#ff0055' : (color.includes('accent') ? '#00f0ff' : '#ffd700'))
      : color;
    const safeCount = Math.min(count, 10, remaining);
    for (let i = 0; i < safeCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 4.0;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: safeColor,
        alpha: 1.0,
        size: 2 + Math.random() * 3
      });
    }
  }

  // --- Canvas Rendering Draw Loop ---
  draw() {
    this.ctx.setTransform(this.renderScaleX || 1, 0, 0, this.renderScaleY || 1, 0, 0);
    // Clear canvas with deep cosmic gradient
    this.ctx.fillStyle = '#02030a';
    this.ctx.fillRect(0, 0, this.width, this.height);

    // 0.5 Soft Parallax Cosmic Nebulae
    if (this.nebulae && this.nebulae.length > 0) {
      for (let i = 0; i < this.nebulae.length; i++) {
        const nb = this.nebulae[i];
        const grad = this.ctx.createRadialGradient(nb.x, nb.y, 0, nb.x, nb.y, nb.r);
        grad.addColorStop(0, nb.color);
        grad.addColorStop(1, 'rgba(2, 3, 10, 0)');
        this.ctx.fillStyle = grad;
        this.ctx.beginPath();
        this.ctx.arc(nb.x, nb.y, nb.r, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }

    // 1. Clean Starfield Layer with Warp Streaks during Barrel Roll Dash
    if (this.stars) {
      const isDash = Boolean(this.player && this.player.isDashing);
      const speedStreak = Math.max(0, ((this.difficulty || 1) - 1.2) * 3.5);
      this.ctx.fillStyle = isDash ? '#a5f3fc' : '#ffffff';
      for (let i = 0; i < this.stars.length; i++) {
        const star = this.stars[i];
        this.ctx.globalAlpha = isDash ? Math.min(1, star.alpha + 0.25) : star.alpha;
        const streakLen = isDash ? (star.speed * 9 + 6) : (star.size + speedStreak);
        this.ctx.fillRect(star.x, star.y, streakLen, star.size);
      }
      this.ctx.globalAlpha = 1.0;
    }

    // 3. Chronos Slow-Mo Matrix Screen Aura
    if (this.slowMo) {
      this.ctx.save();
      this.ctx.fillStyle = 'rgba(0, 240, 255, 0.05)';
      this.ctx.fillRect(0, 0, this.width, this.height);
      this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
      this.ctx.lineWidth = 3;
      this.ctx.strokeRect(0, 0, this.width, this.height);
      this.ctx.restore();
    }

    // 4. Draw Exhaust & Explosion Particles (Batched)
    if (this.particles && this.particles.length > 0) {
      this.ctx.save();
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        this.ctx.globalAlpha = p.alpha;
        this.ctx.fillStyle = p.color;
        this.ctx.fillRect(p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
      }
      this.ctx.restore();
    }

    // 4.5 Draw Player Plasma Bullets (Fire beam matches equipped starship rarity propulsion fire)
    let beamFlame = '#00f0ff';
    let beamCore = '#ffffff';
    let beamGlow = 'rgba(0, 240, 255, 0.35)';

    const shipRarity = this._cachedShipRarity || this.nftRarity;
    const isCelestialBeam = Boolean(shipRarity && shipRarity.tier === 'Celestial');
    if (isCelestialBeam) {
      const hue = (this.gameTime * 7) % 360;
      beamFlame = `hsl(${hue}, 96%, 66%)`;
      beamCore = '#fef08a';
      beamGlow = `hsla(${(hue + 55) % 360}, 96%, 68%, 0.42)`;
    } else if (shipRarity && shipRarity.flame) {
      beamFlame = shipRarity.flame;
      beamCore = shipRarity.coreFlame || '#ffffff';
      if (shipRarity.tier === 'Rare') beamGlow = 'rgba(0, 240, 255, 0.35)';
      else if (shipRarity.tier === 'Epic') beamGlow = 'rgba(189, 0, 255, 0.35)';
      else if (shipRarity.tier === 'Legendary') beamGlow = 'rgba(255, 136, 0, 0.35)';
      else if (shipRarity.tier === 'Mythic') beamGlow = 'rgba(255, 0, 85, 0.38)';
    }

    this.bullets.forEach(b => {
      this.ctx.save();
      this.ctx.translate(b.x, b.y);
      if (b.vy) {
        const angle = Math.atan2(b.vy, b.vx);
        this.ctx.rotate(angle);
      }
      this.ctx.fillStyle = beamGlow;
      this.ctx.fillRect(-8, -3.5, 16, 7);
      this.ctx.fillStyle = beamFlame;
      this.ctx.fillRect(-6, -2, 12, 4);
      this.ctx.fillStyle = beamCore;
      this.ctx.fillRect(-3, -1, 6, 2);
      this.ctx.restore();
    });

    // 4.55 Draw Seeking Micro-Missiles (Lvl 2 Weapon Boost - Enhanced Size & Visibility)
    this.missiles.forEach(m => {
      this.ctx.save();
      this.ctx.translate(m.x, m.y);
      const angle = Math.atan2(m.vy, m.vx);
      this.ctx.rotate(angle);

      // 1. Outer Neon Aura / High-Visibility Glow Plume
      this.ctx.fillStyle = 'rgba(255, 136, 0, 0.35)';
      this.ctx.fillRect(-14, -6.5, 28, 13);

      // 2. Main Rocket Fuselage
      this.ctx.fillStyle = '#ff8800';
      this.ctx.fillRect(-12, -4.5, 24, 9);

      // 3. High-Tech Crimson Warhead Cone (Enlarged)
      this.ctx.fillStyle = '#ff0055';
      this.ctx.beginPath();
      this.ctx.moveTo(12, -4.5);
      this.ctx.lineTo(20, 0);
      this.ctx.lineTo(12, 4.5);
      this.ctx.closePath();
      this.ctx.fill();

      // 4. Aerodynamic Stabilizer Fins
      this.ctx.fillStyle = '#ff3366';
      this.ctx.beginPath();
      this.ctx.moveTo(-12, -4.5);
      this.ctx.lineTo(-16, -8);
      this.ctx.lineTo(-8, -4.5);
      this.ctx.closePath();
      this.ctx.fill();

      this.ctx.beginPath();
      this.ctx.moveTo(-12, 4.5);
      this.ctx.lineTo(-16, 8);
      this.ctx.lineTo(-8, 4.5);
      this.ctx.closePath();
      this.ctx.fill();

      // 5. Super-Hot Core Reactor Plume
      this.ctx.fillStyle = '#ffffff';
      this.ctx.fillRect(-6, -2, 14, 4);

      this.ctx.restore();
    });

    // 4.6 Draw High-Visibility Enemy Plasma Bullets
    this.enemyBullets.forEach(eb => {
      this.ctx.save();
      const bulletColor = eb.color || '#ff0055';

      if (eb.isOrb) {
        // Glowing Seeking Plasma Orb (Tier 4 Boss)
        const r = eb.radius || 8;
        this.ctx.fillStyle = 'rgba(255, 0, 85, 0.35)';
        this.ctx.beginPath();
        this.ctx.arc(eb.x, eb.y, r * 1.4, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = bulletColor;
        this.ctx.beginPath();
        this.ctx.arc(eb.x, eb.y, r, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = '#ffffff';
        this.ctx.beginPath();
        this.ctx.arc(eb.x, eb.y, r * 0.45, 0, Math.PI * 2);
        this.ctx.fill();
      } else {
        // Outer soft glow halo
        this.ctx.fillStyle = 'rgba(255, 0, 85, 0.35)';
        this.ctx.fillRect(eb.x - 11, eb.y - 5.5, 22, 11);

        // Core plasma bolt
        this.ctx.fillStyle = bulletColor;
        this.ctx.fillRect(eb.x - 8, eb.y - 3.5, 16, 7);

        // White-hot center core pulse
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(eb.x - 5, eb.y - 1.5, 10, 3);
      }

      this.ctx.restore();
    });

    // 4.8 Draw Enemies (Asteroids & Shooter Fighter Ships)
    this.enemies.forEach(e => {
      this.ctx.save();
      this.ctx.translate(e.x, e.y);

      if (e.type === 'asteroid') {
        // 🪨 ASTEROID: Tumbling Rock Polygon (Zero shadowBlur)
        this.ctx.rotate(e.rotation);
        this.ctx.fillStyle = '#4a5268';
        this.ctx.strokeStyle = '#00f0ff';
        this.ctx.lineWidth = 1.5;

        this.ctx.beginPath();
        if (e.points && e.points.length > 0) {
          this.ctx.moveTo(e.points[0].x, e.points[0].y);
          for (let p = 1; p < e.points.length; p++) {
            this.ctx.lineTo(e.points[p].x, e.points[p].y);
          }
        } else {
          this.ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        }
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();

        // Crater shading
        this.ctx.fillStyle = '#2d3345';
        this.ctx.beginPath();
        this.ctx.arc(-e.radius * 0.3, -e.radius * 0.2, e.radius * 0.25, 0, Math.PI * 2);
        this.ctx.fill();

      } else if (e.type === 'shooter') {
        // 🚀 ENEMY SHOOTER SHIP: Stealth Fighter Jet (Zero shadowBlur)
        this.ctx.fillStyle = '#ff0055';
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 1;

        // Fighter Body (nose facing left)
        this.ctx.beginPath();
        this.ctx.moveTo(-e.radius - 4, 0); // Nose tip
        this.ctx.lineTo(e.radius, -e.radius + 2);
        this.ctx.lineTo(e.radius - 4, 0);
        this.ctx.lineTo(e.radius, e.radius - 2);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();

        // Yellow Visor Eye
        this.ctx.fillStyle = '#ffee00';
        this.ctx.beginPath();
        this.ctx.arc(-3, 0, 3, 0, Math.PI * 2);
        this.ctx.fill();

        // Engine flame trail
        this.ctx.fillStyle = '#ff8800';
        this.ctx.beginPath();
        this.ctx.moveTo(e.radius, -3);
        this.ctx.lineTo(e.radius + 6 + (Math.random() * 4), 0);
        this.ctx.lineTo(e.radius, 3);
        this.ctx.closePath();
        this.ctx.fill();
      }

      this.ctx.restore();
    });

    // 4.9 Draw Dynamic Multi-Tier Big Boss
    if (this.boss) {
      this.ctx.save();
      const b = this.boss;

      if (b.tier === 1) {
        // --- TIER 1: CYBER DREADNOUGHT ---
        this.ctx.fillStyle = b.hullColor || '#1b2038';
        this.ctx.strokeStyle = b.color;
        this.ctx.lineWidth = 2.5;

        // Wedge Hull
        this.ctx.beginPath();
        this.ctx.moveTo(b.x + b.w, b.y);
        this.ctx.lineTo(b.x + 22, b.y + 10);
        this.ctx.lineTo(b.x, b.y + b.h / 2); // Nose tip
        this.ctx.lineTo(b.x + 22, b.y + b.h - 10);
        this.ctx.lineTo(b.x + b.w, b.y + b.h);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();

        // Twin Railgun Turrets
        this.ctx.fillStyle = b.color;
        this.ctx.fillRect(b.x - 8, b.y + 18, 16, 5);
        this.ctx.fillRect(b.x - 8, b.y + b.h - 23, 16, 5);

        // Core Amber Visor
        this.ctx.fillStyle = b.coreColor;
        this.ctx.beginPath();
        this.ctx.ellipse(b.x + 36, b.y + b.h / 2, 12, 6, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // Rear Thruster Jets
        this.ctx.fillStyle = '#00f0ff';
        const flameOffset = Math.sin(this.gameTime * 0.3) * 3;
        this.ctx.fillRect(b.x + b.w, b.y + 16, 8 + flameOffset, 6);
        this.ctx.fillRect(b.x + b.w, b.y + b.h - 22, 8 + flameOffset, 6);

      } else if (b.tier === 2) {
        // --- TIER 2: VOID SOVEREIGN ---
        this.ctx.fillStyle = b.hullColor || '#18122c';
        this.ctx.strokeStyle = b.color;
        this.ctx.lineWidth = 2.5;

        // Swept Forward Blade Wings
        this.ctx.beginPath();
        this.ctx.moveTo(b.x + b.w, b.y + 15);
        this.ctx.lineTo(b.x + 40, b.y);
        this.ctx.lineTo(b.x + 10, b.y - 8); // Top blade spike
        this.ctx.lineTo(b.x + 20, b.y + 20);
        this.ctx.lineTo(b.x, b.y + b.h / 2); // Center nose
        this.ctx.lineTo(b.x + 20, b.y + b.h - 20);
        this.ctx.lineTo(b.x + 10, b.y + b.h + 8); // Bottom blade spike
        this.ctx.lineTo(b.x + 40, b.y + b.h);
        this.ctx.lineTo(b.x + b.w, b.y + b.h - 15);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();

        // Cyan Energy Conduit Traces
        this.ctx.strokeStyle = b.coreColor;
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        this.ctx.moveTo(b.x + b.w - 15, b.y + b.h / 2);
        this.ctx.lineTo(b.x + 35, b.y + b.h / 2);
        this.ctx.moveTo(b.x + 45, b.y + 20);
        this.ctx.lineTo(b.x + 25, b.y + b.h / 2);
        this.ctx.lineTo(b.x + 45, b.y + b.h - 20);
        this.ctx.stroke();

        // 3 Rail Cannons
        this.ctx.fillStyle = b.secondaryColor;
        this.ctx.fillRect(b.x - 8, b.y + 14, 15, 4);
        this.ctx.fillRect(b.x - 14, b.y + b.h / 2 - 2.5, 18, 5);
        this.ctx.fillRect(b.x - 8, b.y + b.h - 18, 15, 4);

        // Rotating Quantum Singularity Core
        this.ctx.fillStyle = b.coreColor;
        this.ctx.beginPath();
        this.ctx.arc(b.x + 38, b.y + b.h / 2, 8, 0, Math.PI * 2);
        this.ctx.fill();

        // Orbital Ion Ring
        const ringRot = this.gameTime * 0.08;
        this.ctx.strokeStyle = b.coreColor;
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        this.ctx.ellipse(b.x + 38, b.y + b.h / 2, 14, 6, ringRot, 0, Math.PI * 2);
        this.ctx.stroke();

        // Void Thruster Trails
        this.ctx.fillStyle = b.color;
        const flameOffset = Math.sin(this.gameTime * 0.25) * 4;
        this.ctx.fillRect(b.x + b.w - 4, b.y + 22, 10 + flameOffset, 5);
        this.ctx.fillRect(b.x + b.w - 4, b.y + b.h / 2 - 3, 14 + flameOffset, 6);
        this.ctx.fillRect(b.x + b.w - 4, b.y + b.h - 27, 10 + flameOffset, 5);

      } else if (b.tier === 3) {
        // --- TIER 3: SOLAR DEVOURER ---
        this.ctx.fillStyle = b.hullColor || '#281b10';
        this.ctx.strokeStyle = b.color;
        this.ctx.lineWidth = 3;

        // Jagged Armored Battle Colossus
        this.ctx.beginPath();
        this.ctx.moveTo(b.x + b.w, b.y + 10);
        this.ctx.lineTo(b.x + 60, b.y - 6);
        this.ctx.lineTo(b.x + 45, b.y + 8);
        this.ctx.lineTo(b.x + 20, b.y + 14);
        this.ctx.lineTo(b.x, b.y + b.h / 2); // Wedge nose
        this.ctx.lineTo(b.x + 20, b.y + b.h - 14);
        this.ctx.lineTo(b.x + 45, b.y + b.h - 8);
        this.ctx.lineTo(b.x + 60, b.y + b.h + 6);
        this.ctx.lineTo(b.x + b.w, b.y + b.h - 10);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();

        // Inner Gold Chevron Armor Plates
        this.ctx.fillStyle = b.secondaryColor;
        this.ctx.beginPath();
        this.ctx.moveTo(b.x + 70, b.y + 16);
        this.ctx.lineTo(b.x + 40, b.y + b.h / 2);
        this.ctx.lineTo(b.x + 70, b.y + b.h - 16);
        this.ctx.lineTo(b.x + 58, b.y + b.h / 2);
        this.ctx.closePath();
        this.ctx.fill();

        // 4 Heavy Gun Batteries
        this.ctx.fillStyle = b.color;
        this.ctx.fillRect(b.x - 10, b.y + 12, 18, 5);
        this.ctx.fillRect(b.x - 12, b.y + 28, 16, 5);
        this.ctx.fillRect(b.x - 12, b.y + b.h - 33, 16, 5);
        this.ctx.fillRect(b.x - 10, b.y + b.h - 17, 18, 5);

        // Emerald Solar Reactor Core
        this.ctx.fillStyle = b.coreColor;
        this.ctx.beginPath();
        this.ctx.arc(b.x + 40, b.y + b.h / 2, 10, 0, Math.PI * 2);
        this.ctx.fill();

        // Solar Flare Pulsing Ring
        const flarePulse = Math.sin(this.gameTime * 0.15) * 4;
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(b.x + 40, b.y + b.h / 2, 13 + flarePulse, 0, Math.PI * 2);
        this.ctx.stroke();

        // Enrage Fire Aura if below 40%
        if (b.isEnraged) {
          this.ctx.strokeStyle = '#ff0055';
          this.ctx.lineWidth = 2;
          this.ctx.beginPath();
          this.ctx.arc(b.x + b.w / 2, b.y + b.h / 2, b.w * 0.55 + Math.sin(this.gameTime * 0.2) * 5, 0, Math.PI * 2);
          this.ctx.stroke();
        }

        // Scorching Solar Thrusters
        this.ctx.fillStyle = '#ffaa00';
        const flameOffset = Math.sin(this.gameTime * 0.28) * 5;
        this.ctx.fillRect(b.x + b.w - 5, b.y + 18, 12 + flameOffset, 6);
        this.ctx.fillRect(b.x + b.w - 2, b.y + b.h / 2 - 4, 16 + flameOffset, 8);
        this.ctx.fillRect(b.x + b.w - 5, b.y + b.h - 24, 12 + flameOffset, 6);

      } else {
        // --- TIER 4+: QUANTUM LEVIATHAN APEX ---
        this.ctx.fillStyle = b.hullColor || '#0c2130';
        this.ctx.strokeStyle = b.color;
        this.ctx.lineWidth = 3.5;

        // Pincer Mandible Forward Wings Framing Accelerator Cannon
        this.ctx.beginPath();
        this.ctx.moveTo(b.x + b.w, b.y + 12);
        this.ctx.lineTo(b.x + 65, b.y - 8);
        this.ctx.lineTo(b.x + 10, b.y - 12); // Upper mandible pincer tip
        this.ctx.lineTo(b.x + 25, b.y + 18);
        this.ctx.lineTo(b.x - 10, b.y + b.h / 2); // Center particle rail tip
        this.ctx.lineTo(b.x + 25, b.y + b.h - 18);
        this.ctx.lineTo(b.x + 10, b.y + b.h + 12); // Lower mandible pincer tip
        this.ctx.lineTo(b.x + 65, b.y + b.h + 8);
        this.ctx.lineTo(b.x + b.w, b.y + b.h - 12);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();

        // Prismatic Matrix Grid
        this.ctx.strokeStyle = b.secondaryColor;
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        this.ctx.moveTo(b.x + 85, b.y + 20);
        this.ctx.lineTo(b.x + 50, b.y + b.h / 2);
        this.ctx.lineTo(b.x + 85, b.y + b.h - 20);
        this.ctx.stroke();

        // 5 Gun Batteries
        this.ctx.fillStyle = b.color;
        this.ctx.fillRect(b.x - 10, b.y + 8, 16, 4);
        this.ctx.fillRect(b.x - 12, b.y + 24, 18, 4);
        this.ctx.fillRect(b.x - 18, b.y + b.h / 2 - 3, 22, 6); // Central accelerator
        this.ctx.fillRect(b.x - 12, b.y + b.h - 28, 18, 4);
        this.ctx.fillRect(b.x - 10, b.y + b.h - 12, 16, 4);

        // Crimson Dark Matter Singularity Core with Energy Arcs
        this.ctx.fillStyle = b.coreColor;
        this.ctx.beginPath();
        this.ctx.arc(b.x + 48, b.y + b.h / 2, 12, 0, Math.PI * 2);
        this.ctx.fill();

        // Lightning arc across mandibles
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(b.x + 12, b.y - 8);
        this.ctx.lineTo(b.x + 35 + Math.random() * 8, b.y + b.h / 2 + (Math.random() - 0.5) * 8);
        this.ctx.lineTo(b.x + 12, b.y + b.h + 8);
        this.ctx.stroke();

        // Quad Apex Engines
        this.ctx.fillStyle = '#00f0ff';
        const flameOffset = Math.sin(this.gameTime * 0.3) * 6;
        this.ctx.fillRect(b.x + b.w - 5, b.y + 14, 12 + flameOffset, 5);
        this.ctx.fillRect(b.x + b.w - 3, b.y + 32, 16 + flameOffset, 6);
        this.ctx.fillRect(b.x + b.w - 3, b.y + b.h - 38, 16 + flameOffset, 6);
        this.ctx.fillRect(b.x + b.w - 5, b.y + b.h - 19, 12 + flameOffset, 5);
      }

      // --- COMMON HUD OVERLAY: TIER BADGE & HEALTH BAR ---
      this.ctx.shadowBlur = 0;
      
      // Boss Name & Tier Header
      const bossLabel = `[T${b.tier}] ${b.name}${b.isEnraged ? ' 🔥' : ''}`;
      this.ctx.font = 'bold 11px monospace';
      const bossTextW = this.ctx.measureText(bossLabel).width;
      const barW = Math.max(b.w + 14, bossTextW + 14);
      const barX = Math.max(6, Math.min(this.width - barW - 6, (b.x + b.w / 2) - barW / 2));

      this.ctx.fillStyle = 'rgba(5, 8, 20, 0.88)';
      this.ctx.strokeStyle = b.color;
      this.ctx.lineWidth = 1.2;
      this.ctx.fillRect(barX, b.y - 38, barW, 16);
      this.ctx.strokeRect(barX, b.y - 38, barW, 16);

      this.ctx.fillStyle = b.color;
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(bossLabel, barX + barW / 2, b.y - 30);

      // Boss Health Bar
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
      this.ctx.fillRect(barX, b.y - 19, barW, 13);
      this.ctx.strokeStyle = b.color;
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(barX, b.y - 19, barW, 13);

      const hpPct = Math.max(0, b.hp / b.maxHp);
      this.ctx.fillStyle = hpPct > 0.5 ? (b.secondaryColor || '#00f0ff') : (hpPct > 0.25 ? '#ffaa00' : '#ff0055');
      this.ctx.fillRect(barX + 1, b.y - 18, (barW - 2) * hpPct, 11);

      // HP text overlay
      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = 'bold 10px monospace';
      this.ctx.fillText(`${Math.ceil(b.hp)}/${b.maxHp}`, barX + barW / 2, b.y - 12.5);

      this.ctx.restore();
    }

    // 5. Draw Collectibles (Quantum Relics, Rare Crystals & Energy Shards)
    this.collectibles.forEach((col, idx) => {
      this.ctx.save();
      const bobY = Math.sin(this.gameTime * 0.08 + idx * 1.5) * 2;
      const drawX = col.x;
      const drawY = col.y + bobY;

      if (col.type === 'quantum_relic') {
        // Glowing Mystery Quantum Relic Artifact Core (Neutral cyan/gold until server roll)
        const relicColor = '#00f0ff';

        // Ambient soft bloom ring
        this.ctx.fillStyle = 'rgba(255, 215, 0, 0.25)';
        this.ctx.beginPath();
        this.ctx.arc(drawX, drawY, col.radius + 6, 0, Math.PI * 2);
        this.ctx.fill();

        // Outer pulsing orbital ring
        this.ctx.strokeStyle = relicColor;
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(drawX, drawY, col.radius + 3 + Math.sin(this.gameTime * 0.15) * 2, 0, Math.PI * 2);
        this.ctx.stroke();

        // Secondary spinning counter-ring
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        this.ctx.lineWidth = 1.2;
        this.ctx.setLineDash([4, 4]);
        this.ctx.beginPath();
        this.ctx.arc(drawX, drawY, col.radius + 1, (this.gameTime * 0.04), (this.gameTime * 0.04) + Math.PI * 2);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        // High-tech 8-point faceted artifact matrix
        this.ctx.fillStyle = relicColor;
        this.ctx.beginPath();
        const pts = 8;
        for (let i = 0; i < pts * 2; i++) {
          const r = (i % 2 === 0) ? col.radius * 0.85 : col.radius * 0.45;
          const a = (i * Math.PI / pts) + (this.gameTime * 0.05);
          const px = drawX + Math.cos(a) * r;
          const py = drawY + Math.sin(a) * r;
          if (i === 0) this.ctx.moveTo(px, py);
          else this.ctx.lineTo(px, py);
        }
        this.ctx.closePath();
        this.ctx.fill();

        // Inner glowing core
        this.ctx.fillStyle = '#ffffff';
        this.ctx.beginPath();
        this.ctx.arc(drawX, drawY, col.radius * 0.35, 0, Math.PI * 2);
        this.ctx.fill();

      } else if (col.type === 'rare_crystal') {
        // --- Ultra-Rare Golden Star Crystal (+10 PGT - Zero shadowBlur) ---
        const rot = (this.gameTime * 0.03) + (drawX * 0.01);
        const pulse = Math.sin(this.gameTime * 0.15 + idx) * 2;
        const r = col.radius + pulse * 0.3;

        // Ambient golden bloom (clean layered alpha)
        this.ctx.fillStyle = 'rgba(255, 215, 0, 0.25)';
        this.ctx.beginPath();
        this.ctx.arc(drawX, drawY, r * 1.5, 0, Math.PI * 2);
        this.ctx.fill();

        // Golden 6-point prismatic diamond core
        this.ctx.save();
        this.ctx.translate(drawX, drawY);
        this.ctx.rotate(rot);

        // Faceted Hex-Star Geometry with alternating metallic lustres
        const pts = 6;
        for (let i = 0; i < pts * 2; i++) {
          const rad = (i % 2 === 0) ? r * 1.05 : r * 0.55;
          const a = (i * Math.PI / pts);
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;

          this.ctx.fillStyle = (i % 4 === 0) ? '#fff3a8' : (i % 4 === 1 ? '#ffcc00' : (i % 4 === 2 ? '#ff9900' : '#ffd700'));
          this.ctx.beginPath();
          this.ctx.moveTo(0, 0);
          this.ctx.lineTo(px, py);
          const nextA = ((i + 1) * Math.PI / pts);
          const nextRad = ((i + 1) % 2 === 0) ? r * 1.05 : r * 0.55;
          this.ctx.lineTo(Math.cos(nextA) * nextRad, Math.sin(nextA) * nextRad);
          this.ctx.closePath();
          this.ctx.fill();
        }

        // Crisp Golden Facet Outlines
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 1.4;
        this.ctx.beginPath();
        for (let i = 0; i < pts * 2; i++) {
          const rad = (i % 2 === 0) ? r * 1.05 : r * 0.55;
          const a = (i * Math.PI / pts);
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (i === 0) this.ctx.moveTo(px, py);
          else this.ctx.lineTo(px, py);
        }
        this.ctx.closePath();
        this.ctx.stroke();

        // Center radiant star sparkle
        this.ctx.fillStyle = '#ffffff';
        this.ctx.beginPath();
        this.ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.restore();

      } else {
        // --- Neon PGT Quantum Energy Shard (Faceted Prismatic Gem - Zero shadowBlur, Ultra-smooth) ---
        const rot = (this.gameTime * 0.035) + (drawX * 0.015);
        const pulse = Math.sin(this.gameTime * 0.12 + idx * 0.8) * 1.5;
        const r = col.radius + pulse * 0.3;

        // 1. Soft Ambient Energy Halo (Clean alpha circle without shadowBlur)
        this.ctx.fillStyle = 'rgba(0, 240, 255, 0.22)';
        this.ctx.beginPath();
        this.ctx.arc(drawX, drawY, r * 1.4, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.save();
        this.ctx.translate(drawX, drawY);
        this.ctx.rotate(rot);

        // 2. Faceted Crystalline Octahedral Shard
        const topY = -r * 1.35;
        const botY = r * 1.35;
        const midYTop = -r * 0.2;
        const midYBot = r * 0.2;
        const wOuter = r * 0.9;
        const wInner = r * 0.35;

        // Facet 1: Lower Left Deep Shadow (Deep Electric Indigo/Teal)
        this.ctx.fillStyle = '#0284c7';
        this.ctx.beginPath();
        this.ctx.moveTo(0, botY);
        this.ctx.lineTo(-wOuter, midYBot);
        this.ctx.lineTo(-wInner, midYTop);
        this.ctx.lineTo(0, midYTop);
        this.ctx.closePath();
        this.ctx.fill();

        // Facet 2: Lower Right Radiant Body (Vibrant Cyan)
        this.ctx.fillStyle = '#06b6d4';
        this.ctx.beginPath();
        this.ctx.moveTo(0, botY);
        this.ctx.lineTo(wOuter, midYBot);
        this.ctx.lineTo(wInner, midYTop);
        this.ctx.lineTo(0, midYTop);
        this.ctx.closePath();
        this.ctx.fill();

        // Facet 3: Upper Left Refraction Facet (Bright Neon Cyan)
        this.ctx.fillStyle = '#38bdf8';
        this.ctx.beginPath();
        this.ctx.moveTo(0, topY);
        this.ctx.lineTo(-wOuter, midYBot);
        this.ctx.lineTo(-wInner, midYTop);
        this.ctx.lineTo(0, midYTop);
        this.ctx.closePath();
        this.ctx.fill();

        // Facet 4: Upper Right Specular Highlight Facet (Luminous Light Cyan/White)
        this.ctx.fillStyle = '#e0f2fe';
        this.ctx.beginPath();
        this.ctx.moveTo(0, topY);
        this.ctx.lineTo(wOuter, midYBot);
        this.ctx.lineTo(wInner, midYTop);
        this.ctx.closePath();
        this.ctx.fill();

        // Facet 5: Center Diamond Core (Brilliant Pure Glow)
        this.ctx.fillStyle = '#67e8f9';
        this.ctx.beginPath();
        this.ctx.moveTo(0, topY);
        this.ctx.lineTo(wInner, midYTop);
        this.ctx.lineTo(0, midYBot);
        this.ctx.lineTo(-wInner, midYTop);
        this.ctx.closePath();
        this.ctx.fill();

        // Crisp Glowing Crystalline Wireframe Outline
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 1.0;
        this.ctx.beginPath();
        this.ctx.moveTo(0, topY);
        this.ctx.lineTo(wOuter, midYBot);
        this.ctx.lineTo(0, botY);
        this.ctx.lineTo(-wOuter, midYBot);
        this.ctx.closePath();
        this.ctx.stroke();

        // Internal Refraction Seam Lines
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        this.ctx.lineWidth = 0.8;
        this.ctx.beginPath();
        this.ctx.moveTo(0, topY);
        this.ctx.lineTo(0, botY);
        this.ctx.moveTo(-wOuter, midYBot);
        this.ctx.lineTo(wOuter, midYBot);
        this.ctx.stroke();

        // 3. Dynamic Specular Sparkle Glint
        const glintWave = Math.sin(this.gameTime * 0.16 + idx * 2.1);
        if (glintWave > 0.4) {
          const glintAlpha = (glintWave - 0.4) / 0.6;
          this.ctx.fillStyle = `rgba(255, 255, 255, ${glintAlpha})`;
          this.ctx.beginPath();
          this.ctx.arc(0, midYTop, 1.8, 0, Math.PI * 2);
          this.ctx.fill();
        }

        this.ctx.restore();
      }
      this.ctx.restore();
    });

    // 6. Draw Powerups (Shield Orbs, Chronos Time-Slow Clocks, & Triple Laser Tridents - Zero shadowBlur)
    this.powerups.forEach(pup => {
      this.ctx.save();
      const pupColor = pup.type === 'triple' ? '#ff00ff' : (pup.type === 'slow' ? '#00f0ff' : '#ffd700');
      
      // Soft ambient bloom ring
      this.ctx.fillStyle = pup.type === 'triple' ? 'rgba(255, 0, 255, 0.25)' : (pup.type === 'slow' ? 'rgba(0, 240, 255, 0.25)' : 'rgba(255, 215, 0, 0.25)');
      this.ctx.beginPath();
      this.ctx.arc(pup.x, pup.y, pup.radius + 3, 0, Math.PI * 2);
      this.ctx.fill();
      
      const pupTextX = Math.round(pup.x);
      const pupTextY = Math.round(pup.y);
      if (pup.type === 'slow') {
        // Chronos Time-Slow Orb (Cyan/Purple)
        this.ctx.fillStyle = '#00f0ff';
        this.ctx.beginPath();
        this.ctx.arc(pup.x, pup.y, pup.radius, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.fillStyle = '#050714';
        this.ctx.font = 'bold 13px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('⏱️', pupTextX, pupTextY);
      } else if (pup.type === 'triple') {
        // Triple-Laser Trident Badge (Neon Magenta)
        this.ctx.fillStyle = '#ff00ff';
        this.ctx.beginPath();
        this.ctx.arc(pup.x, pup.y, pup.radius, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 13px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('🔱', pupTextX, pupTextY);
      } else {
        // Shield Orb (Gold)
        this.ctx.fillStyle = '#ffd700';
        this.ctx.beginPath();
        this.ctx.arc(pup.x, pup.y, pup.radius, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.fillStyle = '#000';
        this.ctx.font = 'bold 13px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('🛡️', pupTextX, pupTextY);
      }
      
      this.ctx.restore();
    });

    // 7. Draw Upgraded Laser Gate Obstacles (Crisp High-Performance Plasma Rendering)
    this.obstacles.forEach(obs => {
      this.ctx.save();

      // 1. Outer Crimson Hazard Bloom (High-Performance Alpha Layering, zero shadowBlur)
      this.ctx.fillStyle = 'rgba(255, 0, 85, 0.22)';
      this.ctx.fillRect(obs.x - 2, obs.y + 6, obs.w + 4, obs.h - 12);

      // 2. Main Laser Beam Column
      this.ctx.fillStyle = '#ff0055';
      this.ctx.fillRect(obs.x + 3, obs.y + 7, obs.w - 6, obs.h - 14);

      // 3. Ultra-Bright Core Plasma Stream (White-Hot Center)
      this.ctx.fillStyle = '#ffffff';
      this.ctx.fillRect(obs.x + obs.w / 2 - 2, obs.y + 9, 4, obs.h - 18);

      // 4. Dynamic Electric Arcing Line
      const arcOffset = Math.sin(this.gameTime * 0.4 + obs.x * 0.1) * 3;
      this.ctx.fillStyle = '#00ffff';
      this.ctx.fillRect(obs.x + obs.w / 2 - 1 + arcOffset, obs.y + 11, 2, obs.h - 22);

      // 5. Top & Bottom Magnetic Containment Emitter Pylons
      [-1, 1].forEach(dir => {
        const pylonY = dir === -1 ? obs.y : (obs.y + obs.h - 10);
        
        // Dark Titanium Housing
        this.ctx.fillStyle = '#0f172a';
        this.ctx.strokeStyle = '#ff007f';
        this.ctx.lineWidth = 1.5;
        this.ctx.strokeRect(obs.x - 4, pylonY, obs.w + 8, 10);
        this.ctx.fillRect(obs.x - 4, pylonY, obs.w + 8, 10);

        // Glowing Magnetic Coil Core
        this.ctx.fillStyle = '#00f0ff';
        this.ctx.beginPath();
        this.ctx.arc(obs.x + obs.w / 2, pylonY + 5, 2.5, 0, Math.PI * 2);
        this.ctx.fill();
      });

      this.ctx.restore();
    });

    // 8. Draw Advanced Cyber-Stealth Interceptor Starship (with banking tilt & barrel roll)
    if (this.player) {
      this.ctx.save();
      this.ctx.translate(this.player.x, this.player.y);
      this.ctx.rotate(this.player.tilt || 0);

      // Post-shield-break invulnerability pulse ring & blink
      if ((this.player.invulnTimer || 0) > 0) {
        this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
        this.ctx.lineWidth = 2.0;
        this.ctx.beginPath();
        this.ctx.arc(0, 0, 22, 0, Math.PI * 2);
        this.ctx.stroke();
        if (Math.floor(this.gameTime / 4) % 2 === 0) {
          this.ctx.globalAlpha = 0.4;
        }
      }

      // Tactical Barrel Roll Matrix Rotation (3D roll spin)
      if (this.player.isDashing) {
        const rollAngle = this.player.dashRoll || 0;
        this.ctx.rotate(rollAngle);
        const squash = Math.cos(rollAngle);
        this.ctx.scale(1.0, 0.45 + Math.abs(squash) * 0.55);

        // Radiant Barrel Roll Energy Ring (Clean dual alpha rings, zero shadowBlur)
        this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
        this.ctx.lineWidth = 5.0;
        this.ctx.beginPath();
        this.ctx.arc(0, 0, 24, 0, Math.PI * 2);
        this.ctx.stroke();

        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 2.0;
        this.ctx.beginPath();
        this.ctx.arc(0, 0, 24, 0, Math.PI * 2);
        this.ctx.stroke();
      }

      if (this.nftShip && this.nftDna && window.PolyHangar && typeof window.PolyHangar.renderProceduralShip === 'function') {
        // Dynamic DNA-normalized scale: wide wings tuck in cleanly to match the 14px collision radius!
        const shipScale = this.nftShipScale || ((window.PolyHangar.getNormalizedShipScale)
          ? window.PolyHangar.getNormalizedShipScale(this.nftDna, 28.8, 59.4)
          : 0.38);

        // Subtle Rarity-Colored Atmospheric Underglow Halo matching the 14px core collision radius
        const isCelestialShip = Boolean(this.nftRarity && this.nftRarity.tier === 'Celestial');
        const prismHue = (this.gameTime * 5) % 360;
        const flameColor = isCelestialShip ? `hsl(${prismHue}, 95%, 68%)` : (this.nftRarity?.flame || '#00f0ff');
        const auraPulse = (isCelestialShip ? 0.22 : 0.16) + Math.sin(this.gameTime * 0.15) * 0.05;
        this.ctx.save();
        this.ctx.fillStyle = flameColor;
        this.ctx.globalAlpha = auraPulse;
        this.ctx.beginPath();
        this.ctx.arc(0, 0, isCelestialShip ? 25 : 23, 0, Math.PI * 2);
        this.ctx.fill();
        if (isCelestialShip) {
          this.ctx.globalAlpha = 0.55;
          this.ctx.strokeStyle = `hsl(${(prismHue + 120) % 360}, 95%, 72%)`;
          this.ctx.lineWidth = 1.4;
          this.ctx.beginPath();
          this.ctx.arc(0, 0, 27, this.gameTime * 0.06, this.gameTime * 0.06 + Math.PI * 1.35);
          this.ctx.stroke();
          this.ctx.strokeStyle = '#fde047';
          this.ctx.beginPath();
          this.ctx.arc(0, 0, 27, -this.gameTime * 0.06 + Math.PI, -this.gameTime * 0.06 + Math.PI * 1.9);
          this.ctx.stroke();
        }
        this.ctx.restore();

        // Render 100% Procedural Generative NFT Starship (Poss / Admin Alpha Flagship)
        window.PolyHangar.renderProceduralShip(this.ctx, 0, 0, this.nftDna, shipScale, 0, this.gameTime, true);
      } else {
        // --- A. Dynamic Neon Atmospheric Underglow Aura (Clean alpha fill, Zero Gradient Overhead) ---
        const auraPulse = 0.16 + Math.sin(this.gameTime * 0.15) * 0.05;
        this.ctx.fillStyle = `rgba(0, 240, 255, ${auraPulse})`;
        this.ctx.beginPath();
        this.ctx.arc(0, 0, 22, 0, Math.PI * 2);
        this.ctx.fill();

      // --- B. Dual Ion Thruster Afterburners (Zero Gradient Overhead) ---
      const isDash = this.player.isDashing;
      const engineYOffsets = [-6, 6];
      engineYOffsets.forEach(ey => {
        const flicker = Math.sin(this.gameTime * 0.4 + ey) * 3;
        const outerFlameLen = (isDash ? 28 : 14) + Math.random() * 8 + (this.player.weaponLevel > 0 ? 6 : 0);
        const innerFlameLen = outerFlameLen * 0.55;

        // 1. Outer Magenta/Violet Plasma Plume
        this.ctx.fillStyle = '#ff007f';
        this.ctx.beginPath();
        this.ctx.moveTo(-14, ey - 3.5);
        this.ctx.lineTo(-14 - outerFlameLen, ey + flicker * 0.3);
        this.ctx.lineTo(-14, ey + 3.5);
        this.ctx.closePath();
        this.ctx.fill();

        // 2. Inner White-Hot Cyan Plasma Spear
        this.ctx.fillStyle = '#00f0ff';
        this.ctx.beginPath();
        this.ctx.moveTo(-14, ey - 1.8);
        this.ctx.lineTo(-14 - innerFlameLen, ey);
        this.ctx.lineTo(-14, ey + 1.8);
        this.ctx.closePath();
        this.ctx.fill();

        // 3. Metallic Thruster Nozzle Rings
        this.ctx.fillStyle = '#0f172a';
        this.ctx.fillRect(-15, ey - 3.5, 3, 7);
        this.ctx.strokeStyle = '#00f0ff';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(-15, ey - 3.5, 3, 7);
      });

      // --- C. Swept Stealth Delta-Wings (Underlayer & Panels) ---
      // 1. Base Wing Structure
      this.ctx.fillStyle = '#071526';
      this.ctx.beginPath();
      this.ctx.moveTo(20, 0);       // Forward wing root
      this.ctx.lineTo(-10, -17);    // Top wingtip
      this.ctx.lineTo(-8, -9);      // Top wing trailing edge step
      this.ctx.lineTo(-14, -8);     // Top engine pod joint
      this.ctx.lineTo(-12, 0);      // Aft center spine
      this.ctx.lineTo(-14, 8);      // Bottom engine pod joint
      this.ctx.lineTo(-8, 9);       // Bottom wing trailing edge step
      this.ctx.lineTo(-10, 17);     // Bottom wingtip
      this.ctx.closePath();
      this.ctx.fill();

      // 2. Outer Wing Armor Plating (Midnight Cyan Stealth Armor - Zero Gradient)
      this.ctx.fillStyle = '#0e3a5d';

      // Top Wing Plating
      this.ctx.beginPath();
      this.ctx.moveTo(14, -2);
      this.ctx.lineTo(-9, -15);
      this.ctx.lineTo(-6, -8);
      this.ctx.lineTo(4, -3);
      this.ctx.closePath();
      this.ctx.fill();

      // Bottom Wing Plating
      this.ctx.beginPath();
      this.ctx.moveTo(14, 2);
      this.ctx.lineTo(-9, 15);
      this.ctx.lineTo(-6, 8);
      this.ctx.lineTo(4, 3);
      this.ctx.closePath();
      this.ctx.fill();

      // 3. Glowing Neon Leading-Edge Strips
      this.ctx.strokeStyle = '#00f0ff';
      this.ctx.lineWidth = 1.6;
      this.ctx.beginPath();
      this.ctx.moveTo(22, 0);
      this.ctx.lineTo(-10, -16);
      this.ctx.moveTo(22, 0);
      this.ctx.lineTo(-10, 16);
      this.ctx.stroke();

      // 4. White-Hot Energy Chamfers (Specular Edge Highlights)
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      this.ctx.lineWidth = 1.0;
      this.ctx.beginPath();
      this.ctx.moveTo(20, 0);
      this.ctx.lineTo(2, -10);
      this.ctx.moveTo(20, 0);
      this.ctx.lineTo(2, 10);
      this.ctx.stroke();

      // --- D. Forward Aerodynamic Canards ---
      this.ctx.fillStyle = '#00f0ff';
      this.ctx.beginPath();
      this.ctx.moveTo(12, 0);
      this.ctx.lineTo(3, -9);
      this.ctx.lineTo(1, -5);
      this.ctx.lineTo(8, -1);
      this.ctx.closePath();
      this.ctx.fill();

      this.ctx.beginPath();
      this.ctx.moveTo(12, 0);
      this.ctx.lineTo(3, 9);
      this.ctx.lineTo(1, 5);
      this.ctx.lineTo(8, 1);
      this.ctx.closePath();
      this.ctx.fill();

      // --- E. Central Fuselage Hull (Chiseled Stealth Body - Zero Gradient) ---
      this.ctx.fillStyle = '#0b2b48';
      this.ctx.beginPath();
      this.ctx.moveTo(26, 0);      // Needle nose tip
      this.ctx.lineTo(8, -5);      // Forward fuselage flank
      this.ctx.lineTo(-6, -6);     // Mid fuselage flank
      this.ctx.lineTo(-13, -3);    // Aft engine cowl
      this.ctx.lineTo(-13, 3);     // Aft engine cowl
      this.ctx.lineTo(-6, 6);      // Mid fuselage flank
      this.ctx.lineTo(8, 5);       // Forward fuselage flank
      this.ctx.closePath();
      this.ctx.fill();

      // Fuselage Crisp Perimeter Stroke
      this.ctx.strokeStyle = '#00f0ff';
      this.ctx.lineWidth = 1.2;
      this.ctx.stroke();

      // Dorsal Spine Energy Line
      this.ctx.strokeStyle = '#ffffff';
      this.ctx.lineWidth = 1.0;
      this.ctx.beginPath();
      this.ctx.moveTo(25, 0);
      this.ctx.lineTo(12, 0);
      this.ctx.stroke();

      // --- F. High-Tech Cockpit Canopy (Faceted Polarized Crystalline Glass) ---
      // Canopy Base Frame
      this.ctx.fillStyle = '#020617';
      this.ctx.beginPath();
      this.ctx.moveTo(13, 0);
      this.ctx.lineTo(3, -3.5);
      this.ctx.lineTo(-3, -3);
      this.ctx.lineTo(-6, 0);
      this.ctx.lineTo(-3, 3);
      this.ctx.lineTo(3, 3.5);
      this.ctx.closePath();
      this.ctx.fill();

      // Inner Luminous HUD Core (cached gradient instance to avoid 60/sec GC churn)
      if (!this._canopyGrad) {
        const canopyGrad = this.ctx.createLinearGradient(-3, 0, 11, 0);
        canopyGrad.addColorStop(0, '#0077b6');
        canopyGrad.addColorStop(0.6, '#00f0ff');
        canopyGrad.addColorStop(1, '#ffffff');
        this._canopyGrad = canopyGrad;
      }
      this.ctx.fillStyle = this._canopyGrad;
      this.ctx.beginPath();
      this.ctx.moveTo(11, 0);
      this.ctx.lineTo(2, -2.5);
      this.ctx.lineTo(-3, -2);
      this.ctx.lineTo(-5, 0);
      this.ctx.lineTo(-3, 2);
      this.ctx.lineTo(2, 2.5);
      this.ctx.closePath();
      this.ctx.fill();

      // Glass Glint Specular Streak
      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.moveTo(9, -0.5);
      this.ctx.lineTo(1, -2.2);
      this.ctx.lineTo(-2, -1.8);
      this.ctx.lineTo(3, -0.5);
      this.ctx.closePath();
      this.ctx.fill();

      // --- G. Wingtip Strobe Diodes & Plasma Emitters ---
      const strobeColor = (this.gameTime % 20 < 10) ? '#00f0ff' : '#ffffff';
      this.ctx.fillStyle = strobeColor;
      this.ctx.beginPath();
      this.ctx.arc(-9, -16, 1.8, 0, Math.PI * 2);
      this.ctx.arc(-9, 16, 1.8, 0, Math.PI * 2);
      this.ctx.fill();

      // Wingtip Muzzle Diodes
      this.ctx.fillStyle = '#ff007f';
      this.ctx.fillRect(-2, -8.5, 3, 1.5);
      this.ctx.fillRect(-2, 7, 3, 1.5);
      } // End default ship fallback

      // --- H. Weapon Overcharge Visuals (Quad Cannons & Missiles) ---
      if (this.player.tripleGun) {
        // Dual Plasma Capacitor Glow Rings on Wingroots
        const capGlow = 0.5 + Math.sin(this.gameTime * 0.3) * 0.4;
        this.ctx.fillStyle = `rgba(255, 0, 127, ${capGlow})`;
        this.ctx.beginPath();
        this.ctx.arc(-1, -7.5, 3.5, 0, Math.PI * 2);
        this.ctx.arc(-1, 7.5, 3.5, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = '#ffffff';
        this.ctx.beginPath();
        this.ctx.arc(-1, -7.5, 1.5, 0, Math.PI * 2);
        this.ctx.arc(-1, 7.5, 1.5, 0, Math.PI * 2);
        this.ctx.fill();
      }

      if (this.player.weaponLevel >= 2) {
        // High-Tech Seeking Missile Pods
        [-19, 15].forEach(podY => {
          // Pod Casing
          this.ctx.fillStyle = '#0f172a';
          this.ctx.fillRect(-8, podY, 14, 4);
          this.ctx.strokeStyle = '#ffaa00';
          this.ctx.lineWidth = 1;
          this.ctx.strokeRect(-8, podY, 14, 4);

          // Armed Warhead Tips
          this.ctx.fillStyle = '#ff0055';
          this.ctx.beginPath();
          this.ctx.moveTo(6, podY);
          this.ctx.lineTo(9, podY + 2);
          this.ctx.lineTo(6, podY + 4);
          this.ctx.closePath();
          this.ctx.fill();

          // Status Rail Indicator
          this.ctx.fillStyle = '#ffea00';
          this.ctx.fillRect(-5, podY + 1, 8, 2);
        });
      }

      // --- I. Active Forcefield Shield (Shimmering Hexagonal Grid & Dual Rings - Zero Gradient Overhead) ---
      if (this.player.shield) {
        const shieldPulse = Math.sin(this.gameTime * 0.12) * 2;
        const shieldRad = 24 + shieldPulse;

        // Outer Shimmer Aura (Clean Alpha)
        this.ctx.fillStyle = 'rgba(0, 240, 255, 0.2)';
        this.ctx.beginPath();
        this.ctx.arc(0, 0, shieldRad + 4, 0, Math.PI * 2);
        this.ctx.fill();

        // Dual Orbiting Rings
        this.ctx.strokeStyle = '#ffd700';
        this.ctx.lineWidth = 2.0;
        this.ctx.beginPath();
        this.ctx.arc(0, 0, shieldRad, 0, Math.PI * 2);
        this.ctx.stroke();

        this.ctx.strokeStyle = '#00f0ff';
        this.ctx.lineWidth = 1.0;
        this.ctx.beginPath();
        this.ctx.arc(0, 0, shieldRad - 3, 0, Math.PI * 2);
        this.ctx.stroke();

        // 6 Hexagonal Forcefield Nodes
        const hexAngle = (this.gameTime * 0.03);
        this.ctx.fillStyle = '#ffffff';
        for (let h = 0; h < 6; h++) {
          const a = hexAngle + (h * Math.PI / 3);
          const nx = Math.cos(a) * shieldRad;
          const ny = Math.sin(a) * shieldRad;
          this.ctx.beginPath();
          this.ctx.arc(nx, ny, 2, 0, Math.PI * 2);
          this.ctx.fill();
        }
      }

      this.ctx.restore();
    }

    // 8.8 Boss Incoming Countdown Banner (clears power-up badges cleanly)
    const hasActiveBadges = Boolean((this.player && (this.player.shield || this.player.tripleGun)) || this.slowMo);
    if (!this.boss && (this.gameTime - this.lastBossSpawnFrame >= 3000)) {
      const remainingSecs = Math.max(1, Math.ceil((3600 - (this.gameTime - this.lastBossSpawnFrame)) / 60));
      const nextTier = (this.bossEncounterCount || 0) + 1;
      if (!this._cachedNextBossArchetype || this._cachedNextBossTier !== nextTier) {
        this._cachedNextBossTier = nextTier;
        this._cachedNextBossArchetype = this.getBossArchetype(nextTier);
      }
      const nextArchetype = this._cachedNextBossArchetype;
      const bannerText = `⚠️ [TIER ${nextArchetype.tier}] ${nextArchetype.name} IN ${remainingSecs}s!`;
      this.ctx.save();
      this.ctx.font = '800 13px "Outfit", sans-serif';
      const tw = this.ctx.measureText(bannerText).width;
      const bw = Math.min(this.width - 24, tw + 28);
      const bh = 28;
      const bx = (this.width - bw) / 2;
      const by = hasActiveBadges ? 40 : 10;

      this.drawRoundedRect(this.ctx, bx, by, bw, bh, 8);
      this.ctx.fillStyle = nextArchetype.glowColor || 'rgba(255, 0, 85, 0.25)';
      this.ctx.fill();
      this.ctx.strokeStyle = nextArchetype.color || '#ff0055';
      this.ctx.lineWidth = 1.5;
      this.ctx.stroke();

      this.ctx.fillStyle = '#ffffff';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(bannerText, this.width / 2, by + bh / 2);
      this.ctx.restore();
    }

    // 8.9 Live Power-Up Active Timer Badges (HUD - Zero shadowBlur, cached text widths)
    let badgeX = 12;
    const badgeY = 10;
    const badgeHeight = 24;
    if (!this._hudWidthCache || this._hudWidthCacheCount > 64) {
      this._hudWidthCache = {};
      this._hudWidthCacheCount = 0;
    }

    // 1. Energy Shield / Celestial Aegis Timer Badge
    if (this.player && this.player.shield) {
      const isAegisOnly = Boolean(this.player.celestialAegis && (this.player.shieldTime || 0) <= 0);
      const shieldSecs = Math.max(1, Math.ceil((this.player.shieldTime || 0) / 60));
      this.ctx.save();
      this.ctx.fillStyle = isAegisOnly ? 'rgba(240, 171, 252, 0.22)' : 'rgba(255, 215, 0, 0.2)';
      this.ctx.strokeStyle = isAegisOnly ? '#f0abfc' : '#ffd700';
      this.ctx.lineWidth = 1.5;
      
      const label = isAegisOnly ? '🌌 CELESTIAL AEGIS' : `🛡️ SHIELD ${shieldSecs}s${this.player.celestialAegis ? ' +1' : ''}`;
      this.ctx.font = 'bold 12px "Outfit", system-ui, sans-serif';
      let textWidth = this._hudWidthCache[label];
      if (textWidth === undefined) {
        textWidth = this.ctx.measureText(label).width;
        this._hudWidthCache[label] = textWidth;
        this._hudWidthCacheCount++;
      }
      const pillWidth = textWidth + 16;

      this.drawRoundedRect(this.ctx, badgeX, badgeY, pillWidth, badgeHeight, 6);
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.fillStyle = '#ffd700';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(label, badgeX + 8, badgeY + badgeHeight / 2);
      this.ctx.restore();

      badgeX += pillWidth + 8;
    }

    // 2. Weapon Overcharge Timer Badge (Lvl 1 or Lvl 2)
    if (this.player && this.player.tripleGun) {
      const weaponSecs = Math.max(1, Math.ceil(this.player.tripleTime / 60));
      const isLvl2 = (this.player.weaponLevel || 0) >= 2;
      const glowColor = isLvl2 ? '#ffaa00' : '#00f0ff';
      const bgColor = isLvl2 ? 'rgba(255, 170, 0, 0.22)' : 'rgba(0, 240, 255, 0.2)';
      const label = isLvl2 ? `🚀 LVL 2 MISSILES ${weaponSecs}s` : `⚡ QUAD-LASER ${weaponSecs}s`;

      this.ctx.save();
      this.ctx.fillStyle = bgColor;
      this.ctx.strokeStyle = glowColor;
      this.ctx.lineWidth = 1.5;

      this.ctx.font = 'bold 12px "Outfit", system-ui, sans-serif';
      let textWidth = this._hudWidthCache[label];
      if (textWidth === undefined) {
        textWidth = this.ctx.measureText(label).width;
        this._hudWidthCache[label] = textWidth;
        this._hudWidthCacheCount++;
      }
      const pillWidth = textWidth + 16;

      this.drawRoundedRect(this.ctx, badgeX, badgeY, pillWidth, badgeHeight, 6);
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.fillStyle = glowColor;
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(label, badgeX + 8, badgeY + badgeHeight / 2);
      this.ctx.restore();

      badgeX += pillWidth + 8;
    }

    // 3. Chronos Warp Slow-Mo Timer Badge
    if (this.slowMo) {
      const slowSecs = Math.max(1, Math.ceil(this.slowMoTime / 60));
      this.ctx.save();
      this.ctx.fillStyle = 'rgba(189, 0, 255, 0.22)';
      this.ctx.strokeStyle = '#bd00ff';
      this.ctx.lineWidth = 1.5;

      const label = `⌛ WARP ${slowSecs}s`;
      this.ctx.font = 'bold 12px "Outfit", system-ui, sans-serif';
      let textWidth = this._hudWidthCache[label];
      if (textWidth === undefined) {
        textWidth = this.ctx.measureText(label).width;
        this._hudWidthCache[label] = textWidth;
        this._hudWidthCacheCount++;
      }
      const pillWidth = textWidth + 16;

      this.drawRoundedRect(this.ctx, badgeX, badgeY, pillWidth, badgeHeight, 6);
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.fillStyle = '#e879f9';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(label, badgeX + 8, badgeY + badgeHeight / 2);
      this.ctx.restore();
    }

    // 8.96 Tactical Dash Gauge & Touch Button (Bottom Right)
    if (this.player) {
      this.ctx.save();
      const btnW = 114;
      const btnH = 34;
      const btnX = this.width - btnW - 12;
      const btnY = this.height - btnH - 12;

      const isReady = (this.player.dashCooldown || 0) <= 0;
      const isDashing = this.player.isDashing;
      const coolPct = isReady ? 1.0 : 1.0 - ((this.player.dashCooldown || 0) / (this.player.dashMaxCooldown || 240));

      this.ctx.fillStyle = isReady ? 'rgba(0, 240, 255, 0.22)' : 'rgba(15, 23, 42, 0.8)';
      this.ctx.strokeStyle = isReady ? '#00f0ff' : 'rgba(255, 255, 255, 0.25)';
      this.ctx.lineWidth = isReady ? 2 : 1;

      this.drawRoundedRect(this.ctx, btnX, btnY, btnW, btnH, 6);
      this.ctx.fill();
      this.ctx.stroke();

      // Cooldown fill bar
      if (!isReady) {
        this.ctx.fillStyle = 'rgba(0, 240, 255, 0.4)';
        this.ctx.fillRect(btnX + 2, btnY + btnH - 4, (btnW - 4) * coolPct, 2.5);
      }

      this.ctx.fillStyle = isReady ? '#ffffff' : 'rgba(255, 255, 255, 0.6)';
      this.ctx.font = 'bold 12px "Outfit", system-ui, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      const secsLeft = Math.ceil((this.player.dashCooldown || 0) / 60);
      this.ctx.fillText(isDashing ? '🌀 ROLLING!' : (isReady ? '🌀 [SHIFT] DASH' : `⏳ DASH ${secsLeft}s`), btnX + btnW / 2, btnY + btnH / 2);
      this.ctx.restore();
    }

    // 9. Floating Text Animations (high-contrast outlined popups, collision-avoided in addFloatText)
    if (this.floatTexts && this.floatTexts.length > 0) {
      this.ctx.save();
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.lineJoin = 'round';
      for (let i = 0; i < this.floatTexts.length; i++) {
        const ft = this.floatTexts[i];
        if (ft.alpha <= 0) continue;
        this.ctx.globalAlpha = ft.alpha;
        this.ctx.font = `800 ${ft.fontSize || 17}px "Outfit", "Space Grotesk", sans-serif`;
        this.ctx.lineWidth = 4;
        this.ctx.strokeStyle = 'rgba(4, 8, 18, 0.92)';
        this.ctx.strokeText(ft.text, Math.round(ft.x), Math.round(ft.y));
        this.ctx.fillStyle = ft.color;
        this.ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      }
      this.ctx.restore();
    }

    // 10. Single-Slot Top Overwrite Notification Banner (transparent outlined text)
    if (this.notifications && this.notifications.length > 0) {
      const n = this.notifications[0];
      const elapsed = n.maxLife - n.life;
      const alpha = Math.max(0, Math.min(1, elapsed / 6, n.life / 16));
      if (alpha > 0) {
        const cy = Math.round(n.y !== null ? n.y : 18);
        this.ctx.save();
        this.ctx.globalAlpha = alpha;
        this.ctx.font = '800 14px "Outfit", "Space Grotesk", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.lineJoin = 'round';
        this.ctx.lineWidth = 3.5;
        this.ctx.strokeStyle = 'rgba(4, 8, 18, 0.94)';
        this.ctx.strokeText(n.text, this.width / 2, cy, this.width - 24);
        this.ctx.fillStyle = n.color;
        this.ctx.fillText(n.text, this.width / 2, cy, this.width - 24);
        this.ctx.restore();
      }
    }
  }
}

// Instantiate game context
let dodgeGame = null;
function initAstroDodgeInstance() {
  if (!window.dodgeGame) {
    dodgeGame = new NeonAstroDodge('game-canvas', 'game-ui-overlay');
    window.dodgeGame = dodgeGame;
  }
}
if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', initAstroDodgeInstance);
} else {
  initAstroDodgeInstance();
}
