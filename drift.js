// ==========================================
// CYBER DRIFT - SYNTHWAVE RACER MINI-GAME
// ==========================================

class CyberDriftGame {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.animationId = null;
    this.isRunning = false;
    this.isPaused = false;

    this.score = 0;
    this.distance = 0;
    this.orbsCollected = 0;
    this.shield = 100;
    this.speed = 0;
    this.maxSpeed = 16;
    this.gameTime = 0;
    this.startTime = 0;

    // Player Car properties
    this.playerX = 0; // -1 (left) to 1 (right)
    this.playerTargetX = 0;
    this.carTilt = 0;
    this.steeringSpeed = 0.045; // Calibrated 1.7x faster mobile steering
    this.lastFrameTime = 0;

    // Cached DOM Elements (Eliminates 60fps DOM thrashing)
    this.scoreEl = null;
    this.distEl = null;
    this.orbsEl = null;
    this.shieldEl = null;
    this.btnNitro = null;
    this.lastScore = -1;
    this.lastDist = -1;
    this.lastKmh = -1;
    this.lastOrbs = -1;
    this.lastShield = -1;
    this.lastNitroSecs = -1;

    // Game Entities
    this.roadOffset = 0;
    this.curveOffset = 0;
    this.targetCurve = 0;
    this.obstacles = [];
    this.orbs = [];
    this.boostPads = [];
    this.particles = [];

    // Inputs
    this.keys = { left: false, right: false, nitro: false };

    // Nitro Boost
    this.nitroTimer = 0;
    this.isNitro = false;

    // Purely visual scenery, trails & feedback flashes
    this.stars = [];
    this.mountains = [];
    this.cityBuildings = [];
    this.driftTrails = [];
    this.speedLines = [];
    this.damageFlash = 0;
    this.shieldFlash = 0;
    this.nitroFlash = 0;

    this.boundResize = () => this.resize();
    window.addEventListener('resize', this.boundResize);
    this.initScenery();
    this.bindEvents();
  }

  initScenery() {
    // 1. Twinkling Stars
    this.stars = [];
    for (let i = 0; i < 45; i++) {
      this.stars.push({
        xNorm: Math.random(),
        yNorm: 0.03 + Math.random() * 0.83,
        size: Math.random() < 0.25 ? 2 : (Math.random() < 0.65 ? 1.5 : 1),
        phase: Math.random() * Math.PI * 2,
        speed: 1.5 + Math.random() * 2.5
      });
    }

    // 2. Deterministic Jagged Synthwave Mountain Ridge (dips in center to frame the sun)
    this.mountains = [];
    const segs = 28;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const xNorm = -0.35 + t * 1.7;
      const distFromCenter = Math.abs(xNorm - 0.5);
      const flankScale = Math.min(1.0, Math.pow(distFromCenter * 1.55, 1.35));
      const jag = (Math.sin(i * 2.1) * 0.5 + 0.5) * 0.6 + (Math.cos(i * 4.7) * 0.5 + 0.5) * 0.4;
      const hNorm = 0.03 + flankScale * (0.14 + jag * 0.24);
      this.mountains.push({ xNorm, hNorm });
    }

    // 3. Parallax Neon City Skyline (shorter towers near center so sun shines cleanly)
    this.cityBuildings = [];
    const tints = ['#00f0ff', '#ff007f', '#ffaa00'];
    let bx = -0.25;
    let bIdx = 0;
    while (bx < 1.25 && bIdx < 28) {
      const seed = Math.abs(Math.sin((bIdx + 1) * 12.9898) * 43758.5453) % 1;
      const wNorm = 0.028 + seed * 0.032;
      const centerX = bx + wNorm / 2;
      const dist = Math.abs(centerX - 0.5);
      const maxH = dist < 0.14 ? 0.065 : (dist < 0.28 ? 0.14 : 0.23);
      const hNorm = 0.035 + ((seed * 7.3) % 1) * maxH;
      const windows = [];
      const cols = Math.max(2, Math.floor(wNorm * 110));
      const rows = Math.max(2, Math.floor(hNorm * 62));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const wSeed = Math.abs(Math.sin((bIdx * 31 + r * 17 + c * 13) * 1.37));
          if (wSeed > 0.68) {
            windows.push({
              cx: (c + 0.5) / cols,
              cy: (r + 0.5) / rows,
              color: tints[(bIdx + r + c) % tints.length]
            });
          }
        }
      }
      this.cityBuildings.push({ xNorm: bx, wNorm, hNorm, windows, accent: tints[bIdx % 2] });
      bx += wNorm + 0.008 + (seed * 0.018);
      bIdx++;
    }

    // 4. Radial High-Speed Warp Lines
    this.speedLines = [];
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? 0 : Math.PI;
      const spread = ((Math.floor(i / 2) / 6.0) - 0.5) * 1.55;
      this.speedLines.push({
        angle: side + spread,
        phase: Math.random(),
        speed: 1.4 + Math.random() * 1.2,
        len: 32 + Math.random() * 44
      });
    }
  }

  init() {
    this.canvas = document.getElementById('drift-canvas');
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    
    // Cache DOM HUD references once on init
    this.scoreEl = document.getElementById('drift-score-val');
    this.distEl = document.getElementById('drift-dist-val');
    this.orbsEl = document.getElementById('drift-orbs-val');
    this.shieldEl = document.getElementById('drift-shield-bar');
    this.btnNitro = document.getElementById('drift-btn-nitro');

    this.resize();
    this.resetGame();
  }

  resize() {
    if (!this.canvas) return;
    const container = this.canvas.parentElement;
    const rect = container ? container.getBoundingClientRect() : this.canvas.getBoundingClientRect();
    const arcadeAspect = 400 / 640; // Authentic 16:10 arcade ratio

    let w = Math.round(rect.width || 640);
    let h = Math.round(w * arcadeAspect);

    const isFullscreen = document.body.classList.contains('game-fullscreen-open') || document.getElementById('game-window-container')?.classList.contains('fullscreen-active');
    if (isFullscreen) {
      const maxH = Math.round(window.innerHeight * 0.82);
      if (h > maxH) {
        h = maxH;
        w = Math.round(h / arcadeAspect);
      }
    }

    const dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2.0);
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.scale(dpr, dpr);
    this.width = w;
    this.height = h;
  }

  bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (!this.isRunning || this.isPaused) return;
      if (!e || e.isTrusted !== true) {
        if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Drift', 'untrusted_keyboard_input');
        return;
      }
      if (!e.key || typeof e.key !== 'string') return;
      const k = e.key.toLowerCase();
      if ([' ', 'spacebar', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k) || [' ', 'Spacebar'].includes(e.key)) {
        e.preventDefault();
      }
      if (document.activeElement && typeof document.activeElement.blur === 'function' && document.activeElement !== document.body) {
        document.activeElement.blur();
      }
      if (e.key === 'ArrowLeft' || k === 'a') this.keys.left = true;
      if (e.key === 'ArrowRight' || k === 'd') this.keys.right = true;
      if (e.key === ' ' || e.key === 'Spacebar' || e.key === 'ArrowUp' || k === 'w') {
        if (!e.repeat) this.triggerNitro();
        this.keys.nitro = true;
      }
    });

    window.addEventListener('keyup', (e) => {
      if (!e || !e.key || typeof e.key !== 'string') return;
      const k = e.key.toLowerCase();
      if ([' ', 'spacebar', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k) || [' ', 'Spacebar'].includes(e.key)) {
        if (this.isRunning) e.preventDefault();
      }
      if (e.key === 'ArrowLeft' || k === 'a') this.keys.left = false;
      if (e.key === 'ArrowRight' || k === 'd') this.keys.right = false;
      if (e.key === ' ' || e.key === 'Spacebar' || e.key === 'ArrowUp' || k === 'w') this.keys.nitro = false;
    });

    // Mobile Touch Controls
    const btnLeft = document.getElementById('drift-btn-left');
    const btnRight = document.getElementById('drift-btn-right');
    const btnNitro = document.getElementById('drift-btn-nitro');

    if (btnLeft) {
      btnLeft.addEventListener('touchstart', (e) => { 
        if (!e || e.isTrusted !== true) {
          if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Drift', 'untrusted_touch_input');
          return;
        }
        e.preventDefault(); 
        this.playerTargetX = Math.max(-0.85, this.playerTargetX - 0.075);
        this.keys.left = true; 
      });
      btnLeft.addEventListener('touchend', (e) => { e.preventDefault(); this.keys.left = false; });
      btnLeft.addEventListener('touchcancel', (e) => { e.preventDefault(); this.keys.left = false; });
      btnLeft.addEventListener('mousedown', () => { 
        this.playerTargetX = Math.max(-0.85, this.playerTargetX - 0.075);
        this.keys.left = true; 
      });
      btnLeft.addEventListener('mouseup', () => { this.keys.left = false; });
      btnLeft.addEventListener('mouseleave', () => { this.keys.left = false; });
    }

    if (btnRight) {
      btnRight.addEventListener('touchstart', (e) => { 
        if (!e || e.isTrusted !== true) {
          if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Drift', 'untrusted_touch_input');
          return;
        }
        e.preventDefault(); 
        this.playerTargetX = Math.min(0.85, this.playerTargetX + 0.075);
        this.keys.right = true; 
      });
      btnRight.addEventListener('touchend', (e) => { e.preventDefault(); this.keys.right = false; });
      btnRight.addEventListener('touchcancel', (e) => { e.preventDefault(); this.keys.right = false; });
      btnRight.addEventListener('mousedown', (e) => { 
        if (!e || e.isTrusted !== true) {
          if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Drift', 'untrusted_mouse_input');
          return;
        }
        this.playerTargetX = Math.min(0.85, this.playerTargetX + 0.075);
        this.keys.right = true; 
      });
      btnRight.addEventListener('mouseup', () => { this.keys.right = false; });
      btnRight.addEventListener('mouseleave', () => { this.keys.right = false; });
    }

    if (btnNitro) {
      btnNitro.addEventListener('touchstart', (e) => { 
        if (!e || e.isTrusted !== true) {
          if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Drift', 'untrusted_touch_input');
          return;
        }
        e.preventDefault(); 
        this.triggerNitro(); 
      });
      btnNitro.addEventListener('mousedown', (e) => { 
        if (!e || e.isTrusted !== true) {
          if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Drift', 'untrusted_mouse_input');
          return;
        }
        this.triggerNitro(); 
      });
    }

    const containerEl = document.getElementById('game-window-container') || this.canvas;

    const handleDriftTouchStart = (e) => {
      if (!this.isRunning || this.isPaused || !e.touches || e.touches.length === 0) return;
      if (!e || e.isTrusted !== true) {
        if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Drift', 'untrusted_touch_input');
        return;
      }
      if (e.target.closest('#drift-controls-hud') || e.target.closest('.btn-fullscreen-close') || e.target.closest('button')) return;
      e.preventDefault();
      
      const touchX = e.touches[0].clientX;
      const rect = this.canvas ? this.canvas.getBoundingClientRect() : containerEl.getBoundingClientRect();
      const canvasWidth = rect.width || window.innerWidth;
      const relX = (touchX - rect.left) / canvasWidth;
      
      if (relX < 0.5) {
        this.playerTargetX = Math.max(-0.85, this.playerTargetX - 0.075);
        this.keys.left = true;
        this.keys.right = false;
      } else {
        this.playerTargetX = Math.min(0.85, this.playerTargetX + 0.075);
        this.keys.right = true;
        this.keys.left = false;
      }
    };

    const handleDriftTouchMove = (e) => {
      if (!this.isRunning || this.isPaused || !e.touches || e.touches.length === 0) return;
      if (e.target.closest('#drift-controls-hud') || e.target.closest('.btn-fullscreen-close') || e.target.closest('button')) return;
      e.preventDefault();
      
      const touchX = e.touches[0].clientX;
      const rect = this.canvas ? this.canvas.getBoundingClientRect() : containerEl.getBoundingClientRect();
      const canvasWidth = rect.width || window.innerWidth;
      const relX = (touchX - rect.left) / canvasWidth;
      
      if (relX < 0.5) {
        this.keys.left = true;
        this.keys.right = false;
      } else {
        this.keys.right = true;
        this.keys.left = false;
      }
    };

    containerEl.addEventListener('touchstart', handleDriftTouchStart, { passive: false });
    containerEl.addEventListener('touchmove', handleDriftTouchMove, { passive: false });
    containerEl.addEventListener('touchend', (e) => {
      if (!this.isRunning) return;
      if (e.target.closest('#drift-controls-hud')) return;
      this.keys.left = false;
      this.keys.right = false;
    });
    containerEl.addEventListener('touchcancel', (e) => {
      if (!this.isRunning) return;
      this.keys.left = false;
      this.keys.right = false;
    });
  }

  triggerNitro() {
    if (this.nitroCooldown <= 0) {
      this.nitroTimer = 120; // 2 seconds super boost
      this.nitroCooldown = 600; // 10 seconds cooldown (600 frames at 60fps)
      this.isNitro = true;
      this.nitroFlash = 14;
      if (window.sfx && window.sfx.playPowerUp) window.sfx.playPowerUp();
    }
  }

  resetGame() {
    this.score = 0;
    this.isPaused = false;
    this.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || (window.innerWidth <= 768);
    this.distance = 0;
    this.orbsCollected = 0;
    this.shield = 100;
    this.minBaseSpeed = this.isMobile ? 3.5 : 6.0;
    this.speed = this.minBaseSpeed;
    this.steeringSpeed = this.isMobile ? 0.075 : 0.048; // High-response rapid mobile steering
    this.playerX = 0;
    this.playerTargetX = 0;
    this.roadOffset = 0;
    this.curveOffset = 0;
    this.targetCurve = 0;
    this.obstacles = [];
    this.orbs = [];
    this.boostPads = [];
    this.particles = [];
    this.popups = [];
    this.driftTrails = [];
    this.damageFlash = 0;
    this.shieldFlash = 0;
    this.nitroFlash = 0;
    this.nitroTimer = 0;
    this.nitroCooldown = 0;
    this.invincibleTimer = 0; // 2s post-hit invincibility frames (120 frames at 60fps)
    this.isNitro = false;
    this.gameTime = 0;
    this.startTime = Date.now();
    this.lastFrameTime = performance.now();

    // Reset HUD cache state
    this.lastScore = -1;
    this.lastDist = -1;
    this.lastKmh = -1;
    this.lastOrbs = -1;
    this.lastShield = -1;
    this.lastNitroSecs = -1;

    this.updateHUD();
  }

  addPopup(text, color = '#00f0ff') {
    const w = this.width || 600;
    const h = this.height || 400;
    let textWidth = text.length * 10;
    if (this.ctx) {
      this.ctx.save();
      this.ctx.font = '800 17px "Outfit", "Space Grotesk", sans-serif';
      textWidth = this.ctx.measureText(text).width;
      this.ctx.restore();
    }
    const halfW = textWidth / 2;
    const baseX = w / 2 + (Math.random() - 0.5) * 48;
    const clampedX = Math.max(halfW + 12, Math.min(w - halfW - 12, baseX));
    let clampedY = h - 115;

    for (let iter = 0; iter < 6; iter++) {
      let collided = false;
      for (let i = 0; i < this.popups.length; i++) {
        const p = this.popups[i];
        const minDX = ((p.width || 60) + textWidth) * 0.5 + 10;
        if (Math.abs(p.x - clampedX) < minDX && Math.abs(p.y - clampedY) < 22) {
          collided = true;
          break;
        }
      }
      if (!collided) break;
      clampedY -= 24;
    }

    if (this.popups.length >= 10) {
      this.popups.shift();
    }

    this.popups.push({
      text: text,
      color: color,
      x: clampedX,
      y: Math.max(36, clampedY),
      width: textWidth,
      alpha: 1.0
    });
  }

  async start() {
    if (this._isStarting) return;
    this._isStarting = true;

    let sessId = null;
    try {
      if (window.startArcadeSession) {
        sessId = await window.startArcadeSession('Cyber Drift');
      }
    } catch (e) {
      console.warn('[CyberDrift] startArcadeSession error:', e);
    } finally {
      this._isStarting = false;
    }

    if (!sessId && window.appState?.isPlayerConnected?.()) {
      return;
    }

    this.init();
    this.resetGame();
    this.isRunning = true;
    
    const startScreen = document.getElementById('drift-start-screen');
    const gameoverScreen = document.getElementById('drift-gameover-screen');
    const controlsHud = document.getElementById('drift-controls-hud');
    if (startScreen) startScreen.style.display = 'none';
    if (gameoverScreen) gameoverScreen.style.display = 'none';
    if (controlsHud) controlsHud.style.display = 'flex';

    this.bonusTokensCollected = 0;
    this.sessionId = sessId;
    this.sessionRelicsDroppedCount = 0;

    if (this.animationId) cancelAnimationFrame(this.animationId);
    this.lastFrameTime = performance.now();
    this.animationId = requestAnimationFrame((ts) => this.loop(ts));
  }

  loop(timestamp) {
    if (!this.isRunning) return;

    if (this.isPaused) {
      this.lastFrameTime = timestamp || performance.now();
      this.animationId = requestAnimationFrame((ts) => this.loop(ts));
      return;
    }

    const now = timestamp || performance.now();
    const rawDt = this.lastFrameTime ? (now - this.lastFrameTime) / 16.666 : 1.0;
    this.lastFrameTime = now;
    // Bound dt between 0.1 and 2.0 to prevent jumpy physics spikes and keep high-Hz monitors at 60Hz speed
    const dt = Math.min(2.0, Math.max(0.1, rawDt));

    this.update(dt);
    this.render();

    this.animationId = requestAnimationFrame((ts) => this.loop(ts));
  }

  update(dt = 1.0) {
    // Accumulate active play time only (prevents background/pause speed exploit while keeping speed uncapped)
    this.gameTime += dt / 60;

    // Handle Steering (1.7x faster on mobile)
    if (this.keys.left) this.playerTargetX -= this.steeringSpeed * dt;
    if (this.keys.right) this.playerTargetX += this.steeringSpeed * dt;

    // Clamp player position
    this.playerTargetX = Math.max(-0.85, Math.min(0.85, this.playerTargetX));
    const lateralSpeed = this.playerTargetX - this.playerX;
    const lerpRate = this.isMobile ? 0.45 : 0.32;
    this.playerX += lateralSpeed * Math.min(1.0, lerpRate * dt);

    // Dynamic 3D banking tilt based on steering lateral velocity
    const targetTilt = Math.max(-0.16, Math.min(0.16, lateralSpeed * 0.55));
    this.carTilt = (this.carTilt || 0) + (targetTilt - (this.carTilt || 0)) * Math.min(1.0, 0.25 * dt);

    // Handle Nitro Cooldown, Invincibility Timer & Visual Flashes
    if (this.nitroCooldown > 0) this.nitroCooldown -= dt;
    if (this.invincibleTimer > 0) this.invincibleTimer -= dt;
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt);
    if (this.shieldFlash > 0) this.shieldFlash = Math.max(0, this.shieldFlash - dt);
    if (this.nitroFlash > 0) this.nitroFlash = Math.max(0, this.nitroFlash - dt);

    // Progressive Speed Acceleration Over Time (+1.56 speed every 10s of survival)
    const minBase = this.isMobile ? 3.5 : 6.0;
    const calculatedBase = minBase + (this.gameTime * 0.156);

    const roadBottomWidth = Math.min(this.width * (this.isMobile ? 0.94 : 0.85), this.height * (this.isMobile ? 1.45 : 1.30));
    const roadTopWidth = roadBottomWidth * 0.12;
    const roadTopX = this.width / 2 + this.curveOffset * (roadBottomWidth * 0.18);
    const roadBottomX = this.width / 2;

    const playerP = 0.82;
    const horizonY = this.height * 0.45;
    const playerPy = horizonY + playerP * playerP * (this.height - horizonY);
    const pw = roadTopWidth + playerP * (roadBottomWidth - roadTopWidth);
    const playerPx = (roadTopX + playerP * (roadBottomX - roadTopX)) + this.playerX * (pw * 0.45);

    // Handle Nitro Boost
    if (this.nitroTimer > 0) {
      this.nitroTimer -= dt;
      this.speed = calculatedBase + 12.0;
      this.isNitro = true;
      if (Math.random() < 0.6) {
        this.addParticle(playerPx, playerPy, '#00f0ff');
      }
    } else {
      this.isNitro = false;
      this.speed = calculatedBase;
      // Shoulder friction/drag penalty when riding the far outer edges
      if (Math.abs(this.playerX) > 0.78) {
        this.speed *= 0.82;
      }
    }

    // Visual Drift / Taillight Ribbon Trails & Hard-Bank Sparks
    for (let i = this.driftTrails.length - 1; i >= 0; i--) {
      const t = this.driftTrails[i];
      t.y += this.speed * 0.36 * dt;
      t.alpha -= 0.065 * dt;
      if (t.alpha <= 0) this.driftTrails.splice(i, 1);
    }
    if (Math.abs(this.carTilt || 0) > 0.035 || this.isNitro) {
      const pCarW = pw * (this.isMobile ? 0.170 : 0.155);
      const maxTrails = this.isMobile ? 14 : 24;
      if (this.driftTrails.length >= maxTrails) this.driftTrails.shift();
      this.driftTrails.push({
        lx: playerPx - pCarW * 0.42,
        rx: playerPx + pCarW * 0.42,
        y: playerPy - 2,
        color: this.isNitro ? '#00f0ff' : '#ff007f',
        alpha: this.isNitro ? 0.85 : 0.65
      });
      if (Math.abs(this.carTilt || 0) > 0.075 && Math.random() < (this.isMobile ? 0.3 : 0.5)) {
        const sparkSide = this.carTilt > 0 ? -1 : 1;
        this.addParticle(
          playerPx + sparkSide * (pCarW * 0.46),
          playerPy - 1,
          this.isNitro ? '#00f0ff' : '#ffaa00'
        );
      }
    }

    // Update Nitro HUD Button text (Cached & throttled)
    if (this.btnNitro) {
      if (this.nitroCooldown > 0) {
        const secs = Math.ceil(this.nitroCooldown / 60);
        if (this.lastNitroSecs !== secs) {
          this.btnNitro.innerText = `NOS (${secs}s)`;
          this.btnNitro.style.opacity = '0.5';
          this.btnNitro.style.pointerEvents = 'none';
          this.lastNitroSecs = secs;
        }
      } else if (this.lastNitroSecs !== 0) {
        this.btnNitro.innerText = `⚡ NITRO (SPACE)`;
        this.btnNitro.style.opacity = '1.0';
        this.btnNitro.style.pointerEvents = 'auto';
        this.lastNitroSecs = 0;
      }
    }

    // Distance & Score progression
    this.distance += this.speed * 0.1 * dt;
    this.score = Math.floor(this.distance * 10 + this.orbsCollected * 150);

    // Road Animation
    this.roadOffset += this.speed * 0.05 * dt;
    
    // Curving road algorithm
    if (Math.random() < 0.015 * dt) {
      this.targetCurve = (Math.random() - 0.5) * 1.5;
    }
    this.curveOffset += (this.targetCurve - this.curveOffset) * Math.min(1.0, 0.05 * dt);

    // Dynamic Speed-Scaled Traffic Spawning (Prevents road from emptying at high speeds)
    const speedRatio = Math.max(1.0, this.speed / 4.5);
    const obstacleSpawnChance = Math.min(0.095, 0.022 * speedRatio) * dt;
    const pickupSpawnChance = Math.min(0.08, 0.020 * speedRatio) * dt;

    // Spawn Obstacles (Rival Cyber Supercars & Roadside Hazard Posts)
    if (Math.random() < obstacleSpawnChance) {
      const isPylon = Math.random() < 0.28;
      let spawnX;
      let obsType;
      let obsColor;
      let obsStyle = null;

      if (isPylon) {
        // Roadside Hazard Posts on outer shoulders
        spawnX = Math.random() < 0.5 ? (-0.76 - Math.random() * 0.10) : (0.76 + Math.random() * 0.10);
        obsType = 'pylon';
        obsColor = '#ffaa00';
      } else {
        // Rival Cyber Supercars across the highway lanes
        spawnX = (Math.random() - 0.5) * 1.48;
        const palette = ['#ff0055', '#ffaa00', '#00ff66', '#bd00ff', '#ff3300', '#ffd700', '#38bdf8', '#e11d48'];
        obsColor = palette[Math.floor(Math.random() * palette.length)];
        obsType = 'racer';
        const styles = ['coupe', 'hypercar', 'interceptor'];
        obsStyle = styles[Math.floor(Math.random() * styles.length)];
      }

      this.obstacles.push({
        x: spawnX,
        z: 1.0,
        speed: 0.008 + Math.random() * 0.005,
        type: obsType,
        color: obsColor,
        style: obsStyle
      });
    }

    // Spawn Pickups (Score Orbs: 92%, Nitro: 4%, Shield Repair: 3%, PGT Coin: 0.9%, Quantum Relic: 0.10%)
    if (Math.random() < pickupSpawnChance) {
      const rand = Math.random();
      let type = 'orb';
      let relicMeta = null;

      const relicMult = (typeof window !== 'undefined' && typeof window.getRelicSpawnMultiplier === 'function') ? window.getRelicSpawnMultiplier() : 1.0;
      // Anti-Cheat Hard Cap: Strictly max 1 relic drop per game session across all modes
      if ((this.sessionRelicsDroppedCount || 0) < 1 && rand < (0.0010 * relicMult)) {
        this.sessionRelicsDroppedCount = (this.sessionRelicsDroppedCount || 0) + 1;
        // Quantum Relic Drop (~0.10% base / doubled with Relic Seeker)
        type = 'quantum_relic';
        const relicRand = Math.random();
        const mythicCut = relicMult > 1 ? 0.04 : 0.02;
        const legendaryCut = relicMult > 1 ? 0.30 : 0.15;
        const epicCut = relicMult > 1 ? 0.65 : 0.50;
        relicMeta = { id: 'relic_drift_chronometer', name: 'Neon Tachometer', rarity: 'rare', color: '#00f0ff' };
        if (relicRand < mythicCut) {
          relicMeta = Math.random() < 0.5
            ? { id: 'relic_apex_singularity', name: 'Quantum Singularity Core', rarity: 'mythic', color: '#ff0055' }
            : { id: 'relic_apex_genesis', name: 'Genesis Matrix', rarity: 'mythic', color: '#ff0055' };
        } else if (relicRand < legendaryCut) {
          relicMeta = { id: 'relic_drift_overdrive', name: 'Apex Supercharger', rarity: 'legendary', color: '#ffd700' };
        } else if (relicRand < epicCut) {
          relicMeta = { id: 'relic_drift_capacitor', name: 'Flux Capacitor', rarity: 'epic', color: '#bd00ff' };
        }
      } else if (rand < 0.01) {
        type = 'pgt_coin';           // 1% chance (Ultra-rare PGT coin)
      } else if (rand < 0.04) {
        type = 'shield_repair';      // 3% chance (Rare Shield Repair)
      } else if (rand < 0.08) {
        type = 'nitro_refill';       // 4% chance (Nitro Canister)
      }

      this.orbs.push({
        x: (Math.random() - 0.5) * 1.5,
        z: 1.0,
        type: type,
        relicMeta: relicMeta
      });
    }

    // Decay Screen Shake
    if (this.screenShake > 0) this.screenShake -= dt;
    // Hitbox depth thresholds aligned with player position at Z = 0.18 (playerP = 0.82)
    const hitZMax = 0.22;
    const hitZMin = 0.14;

    // Update Obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      let obs = this.obstacles[i];
      const prevZ = obs.z;
      obs.z -= (this.speed * 0.0012 * dt);

      // Swept-segment Z collision prevents high-speed/low-FPS tunneling
      if (prevZ >= hitZMin && obs.z <= hitZMax) {
        const dx = Math.abs(obs.x - this.playerX);
        const hitLimit = this.isMobile ? 0.175 : 0.165;
        if (dx < hitLimit) {
          const obsPx = (roadTopX + playerP * (roadBottomX - roadTopX)) + obs.x * (pw * 0.45);
          if (this.isNitro) {
            // Invincible nitro smash!
            if (window.sfx && window.sfx.playCoin) window.sfx.playCoin();
            this.addParticleBurst(obsPx, playerPy - 20, '#00f0ff');
            this.addPopup("💥 SMASH! +100", "#00f0ff");
          } else if (this.invincibleTimer <= 0) {
            // Damage + Trigger 2-second Invincibility (120 frames)
            this.shield -= 25;
            this.invincibleTimer = 120;
            this.screenShake = 14;
            this.damageFlash = 18;
            if (window.sfx && window.sfx.playError) window.sfx.playError();
            this.addParticleBurst(playerPx, playerPy, '#ff0055');
            this.addPopup("🛡️ RECOVERY SHIELD (2s)", "#00f0ff");
          } else {
            // Currently invincible: obstacle passes through cleanly
            this.obstacles.splice(i, 1);
            continue;
          }
          this.obstacles.splice(i, 1);
          if (this.shield <= 0) {
            this.gameOver();
            return;
          }
          continue;
        }
      }

      if (obs.z <= -0.1) this.obstacles.splice(i, 1);
    }

    // Update Highway Pickups
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      let orb = this.orbs[i];
      const prevZ = orb.z;
      orb.z -= (this.speed * 0.0012 * dt);

      // Swept-segment Z pickup prevents high-speed/low-FPS tunneling
      if (prevZ >= hitZMin && orb.z <= hitZMax) {
        const dx = Math.abs(orb.x - this.playerX);
        const collectLimit = this.isMobile ? 0.28 : 0.25;
        if (dx < collectLimit) {
          const orbPx = (roadTopX + playerP * (roadBottomX - roadTopX)) + orb.x * (pw * 0.45);
          if (orb.type === 'quantum_relic' && orb.relicMeta) {
            // 🏺 QUANTUM RELIC HARVEST (+1 In-Game Relic)
            this.score += 1000;
            if (window.sfx && window.sfx.playPowerUp) window.sfx.playPowerUp();
            this.addParticleBurst(orbPx, playerPy, '#00f0ff');
            if (typeof window.triggerRelicCelebration === 'function') {
              window.triggerRelicCelebration({
                id: orb.relicMeta.id,
                name: orb.relicMeta.name,
                rarity: orb.relicMeta.rarity,
                gameName: 'Cyber Drift',
                image: `metadata/images/relics/${orb.relicMeta.id}.jpg`,
                sessionId: this.sessionId
              });
            } else {
              // in-game toast removed
              if (window.appState && window.appState.state) {
                const currentRelics = { ...(window.appState.state.relics || {}) };
                const prev = currentRelics[orb.relicMeta.id] || { unminted: 0, onchain: 0, total: 0, token_ids: [] };
                currentRelics[orb.relicMeta.id] = {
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
                    p_relic_id: orb.relicMeta.id,
                    p_amount: 1
                  }).catch(e => console.warn("[Relic Harvest Sync]", e));
                }
              }
            }

          } else if (orb.type === 'shield_repair') {
            // 🛡️ SHIELD REPAIR CELL (+25 Shield)
            this.shield = Math.min(100, this.shield + 25);
            this.shieldFlash = 14;
            if (window.sfx && window.sfx.playPowerUp) window.sfx.playPowerUp();
            this.addParticleBurst(orbPx, playerPy, '#00ff66');
            this.addPopup("🛡️ +25 SHIELD", "#00ff66");

          } else if (orb.type === 'pgt_coin') {
            // 🪙 PGT BONUS COIN (+5 PGT at game over)
            this.bonusTokensCollected = (this.bonusTokensCollected || 0) + 1;
            if (window.sfx && window.sfx.playCoin) window.sfx.playCoin();
            this.addParticleBurst(orbPx, playerPy, '#ffd700');
            this.addPopup("🪙 +5 PGT BONUS!", "#ffd700");

          } else if (orb.type === 'nitro_refill') {
            // ⚡ INSTANT NITRO REFILL (Refills tank/cooldown for manual player activation)
            this.nitroCooldown = 0;
            if (window.sfx && window.sfx.playPowerUp) window.sfx.playPowerUp();
            this.addParticleBurst(orbPx, playerPy, '#ffee00');
            this.addPopup("⚡ NITRO REFILLED!", "#ffee00");

          } else {
            // Standard Score Orb (+100 Score)
            this.orbsCollected++;
            this.score += 100;
            if (window.sfx && window.sfx.playCoin) window.sfx.playCoin();
            this.addParticleBurst(orbPx, playerPy, '#00f0ff');
            this.addPopup("+100", "#00f0ff");
          }
          this.orbs.splice(i, 1);
          continue;
        }
      }

      if (orb.z <= -0.1) this.orbs.splice(i, 1);
    }

    // Update Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      let p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha -= 0.03 * dt;
      if (p.alpha <= 0) this.particles.splice(i, 1);
    }

    if (!this._hudTick || this._hudTick >= 6) {
      this._hudTick = 0;
      this.updateHUD();
    } else {
      this._hudTick++;
    }
  }

  addParticle(x, y, color) {
    const maxParticles = this.isMobile ? 35 : 75;
    if (this.particles.length >= maxParticles) {
      this.particles.shift();
    }
    this.particles.push({
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 3,
      vy: Math.random() * 3 + 2,
      alpha: 1.0,
      color: color,
      size: Math.random() * 4 + 2
    });
  }

  addParticleBurst(x, y, color) {
    const count = this.isMobile ? 8 : 14;
    const maxParticles = this.isMobile ? 35 : 75;
    while (this.particles.length + count > maxParticles && this.particles.length > 0) {
      this.particles.shift();
    }
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.5) * 10,
        alpha: 1.0,
        color: color,
        size: Math.random() * 6 + 3
      });
    }
  }

  updateHUD() {
    if (this.scoreEl && this.lastScore !== this.score) {
      this.scoreEl.innerText = this.score;
      this.lastScore = this.score;
    }
    const currentKmh = Math.floor(this.speed * 18);
    const distFloor = Math.floor(this.distance);
    if (this.distEl && (this.lastDist !== distFloor || this.lastKmh !== currentKmh)) {
      this.distEl.innerText = `${distFloor}m (${currentKmh} KM/H)`;
      this.lastDist = distFloor;
      this.lastKmh = currentKmh;
    }
    if (this.orbsEl && this.lastOrbs !== this.orbsCollected) {
      this.orbsEl.innerText = this.orbsCollected;
      this.lastOrbs = this.orbsCollected;
    }
    if (this.shieldEl && this.lastShield !== this.shield) {
      this.shieldEl.style.width = `${Math.max(0, this.shield)}%`;
      this.shieldEl.style.backgroundColor = this.shield < 30 ? 'var(--color-danger)' : 'var(--color-primary)';
      this.lastShield = this.shield;
    }
  }

  render() {
    const w = this.width;
    const h = this.height;
    const horizonY = h * 0.45;

    this.ctx.clearRect(0, 0, w, h);

    this.ctx.save();

    // Apply Camera Screen Shake on Impact
    if (this.screenShake > 0) {
      const shakeX = (Math.random() - 0.5) * this.screenShake;
      const shakeY = (Math.random() - 0.5) * this.screenShake;
      this.ctx.translate(shakeX, shakeY);
    }

    // 1. Render 4-Stop Synthwave Sky Gradient
    const skyGrad = this.ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#070212');
    skyGrad.addColorStop(0.42, '#1e0a3b');
    skyGrad.addColorStop(0.78, '#581154');
    skyGrad.addColorStop(1, '#9d174d');
    this.ctx.fillStyle = skyGrad;
    this.ctx.fillRect(0, 0, w, horizonY);

    // 1b. Twinkling Upper Sky Stars
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.gameTime * s.speed + s.phase));
      this.ctx.globalAlpha = twinkle;
      this.ctx.fillStyle = (i % 4 === 0) ? '#a5f3fc' : ((i % 7 === 0) ? '#fbcfe8' : '#ffffff');
      this.ctx.fillRect(s.xNorm * w, s.yNorm * horizonY, s.size, s.size);
    }
    this.ctx.globalAlpha = 1.0;

    // 2. Render Synthwave Sun
    const sunRadius = Math.round(Math.min(w * (this.isMobile ? 0.16 : 0.12), h * (this.isMobile ? 0.20 : 0.15)));
    const sunX = w / 2 + this.curveOffset * 50;
    const sunY = horizonY - 12;
    const sunGrad = this.ctx.createLinearGradient(0, sunY - sunRadius, 0, sunY + sunRadius);
    sunGrad.addColorStop(0, '#ffea00');
    sunGrad.addColorStop(0.48, '#ff007f');
    sunGrad.addColorStop(1, '#7900ff');

    // Outer corona glow
    this.ctx.fillStyle = 'rgba(255, 0, 127, 0.14)';
    this.ctx.beginPath();
    this.ctx.arc(sunX, sunY, sunRadius * 1.48, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.fillStyle = 'rgba(255, 0, 127, 0.24)';
    this.ctx.beginPath();
    this.ctx.arc(sunX, sunY, sunRadius * 1.20, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.beginPath();
    this.ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
    this.ctx.fillStyle = sunGrad;
    this.ctx.fill();

    // Sun Horizontal Cut Lines
    this.ctx.fillStyle = '#3b0c4f';
    for (let i = 0; i < 6; i++) {
      const lineY = sunY + i * (sunRadius * 0.155);
      this.ctx.fillRect(sunX - sunRadius - 4, lineY, sunRadius * 2 + 8, 1.8 + i * 0.6);
    }

    // 2b. Parallax Wireframe Synthwave Mountains
    if (this.mountains.length > 1) {
      const mShift = -this.curveOffset * 55;
      this.ctx.beginPath();
      this.ctx.moveTo(this.mountains[0].xNorm * w + mShift, horizonY);
      for (let i = 0; i < this.mountains.length; i++) {
        const m = this.mountains[i];
        this.ctx.lineTo(m.xNorm * w + mShift, horizonY - m.hNorm * horizonY * 1.15);
      }
      this.ctx.lineTo(this.mountains[this.mountains.length - 1].xNorm * w + mShift, horizonY);
      this.ctx.closePath();
      this.ctx.fillStyle = '#130628';
      this.ctx.fill();

      // Glowing magenta mountain ridge stroke
      this.ctx.strokeStyle = 'rgba(255, 0, 170, 0.55)';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      for (let i = 0; i < this.mountains.length; i++) {
        const m = this.mountains[i];
        const mx = m.xNorm * w + mShift;
        const my = horizonY - m.hNorm * horizonY * 1.15;
        if (i === 0) this.ctx.moveTo(mx, my);
        else this.ctx.lineTo(mx, my);
      }
      this.ctx.stroke();

      // Subtle wireframe crease lines inside peaks
      this.ctx.strokeStyle = 'rgba(255, 0, 170, 0.16)';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      for (let i = 1; i < this.mountains.length - 1; i += 2) {
        const m = this.mountains[i];
        const mx = m.xNorm * w + mShift;
        const my = horizonY - m.hNorm * horizonY * 1.15;
        this.ctx.moveTo(mx, my);
        this.ctx.lineTo(mx + (i % 4 === 1 ? 14 : -14), horizonY);
      }
      this.ctx.stroke();
    }

    // 2c. Parallax Neon Cyber City Skyline
    if (this.cityBuildings.length > 0) {
      const cShift = -this.curveOffset * 75;
      for (let i = 0; i < this.cityBuildings.length; i++) {
        const b = this.cityBuildings[i];
        const bx = b.xNorm * w + cShift;
        const bw = b.wNorm * w;
        if (bx + bw < -10 || bx > w + 10) continue;
        const bh = b.hNorm * horizonY * 1.15;
        const by = horizonY - bh;

        this.ctx.fillStyle = '#0b041a';
        this.ctx.fillRect(bx, by, bw, bh);
        this.ctx.strokeStyle = b.accent === '#00f0ff' ? 'rgba(0, 240, 255, 0.25)' : 'rgba(255, 0, 127, 0.25)';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(bx, horizonY);
        this.ctx.lineTo(bx, by);
        this.ctx.lineTo(bx + bw, by);
        this.ctx.lineTo(bx + bw, horizonY);
        this.ctx.stroke();

        // Deterministic lit skyline windows
        const winSize = this.isMobile ? 1.5 : 2;
        for (let wi = 0; wi < b.windows.length; wi++) {
          const win = b.windows[wi];
          this.ctx.globalAlpha = 0.65;
          this.ctx.fillStyle = win.color;
          this.ctx.fillRect(bx + win.cx * bw - winSize / 2, by + win.cy * bh, winSize, winSize);
        }
        this.ctx.globalAlpha = 1.0;
      }
    }

    // 3. Outrun Ground Plane & Off-Road Perspective Terrain Grid
    const groundGrad = this.ctx.createLinearGradient(0, horizonY, 0, h);
    groundGrad.addColorStop(0, '#120526');
    groundGrad.addColorStop(1, '#06020e');
    this.ctx.fillStyle = groundGrad;
    this.ctx.fillRect(0, horizonY, w, h - horizonY);

    // Compute Road Perspective Geometry (Height-calibrated arcade proportions)
    const roadBottomWidth = Math.min(w * (this.isMobile ? 0.94 : 0.85), h * (this.isMobile ? 1.45 : 1.30));
    const roadTopWidth = roadBottomWidth * 0.12;
    const roadTopX = w / 2 + this.curveOffset * (roadBottomWidth * 0.18);
    const roadBottomX = w / 2;

    // Off-road horizontal perspective lines
    const numLines = 15;
    const offsetFrac = this.roadOffset % 1;
    this.ctx.strokeStyle = 'rgba(255, 0, 200, 0.20)';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    for (let i = 0; i < numLines; i++) {
      const p = (i + offsetFrac) / numLines;
      const py = horizonY + p * p * (h - horizonY);
      this.ctx.moveTo(0, py);
      this.ctx.lineTo(w, py);
    }
    this.ctx.stroke();

    // Off-road radiating longitude grid lines
    this.ctx.strokeStyle = 'rgba(255, 0, 200, 0.22)';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    for (let side = -1; side <= 1; side += 2) {
      for (let g = 1; g <= 5; g++) {
        const topEdgeX = roadTopX + side * (roadTopWidth * 0.5 + g * roadTopWidth * 0.65);
        const botEdgeX = roadBottomX + side * (roadBottomWidth * 0.5 + g * roadBottomWidth * 0.65);
        this.ctx.moveTo(topEdgeX, horizonY);
        this.ctx.lineTo(botEdgeX, h);
      }
    }
    this.ctx.stroke();

    // Subtle Horizon Glow Line
    this.ctx.fillStyle = 'rgba(255, 0, 140, 0.35)';
    this.ctx.fillRect(0, horizonY - 2, w, 4);
    this.ctx.fillStyle = 'rgba(255, 190, 230, 0.55)';
    this.ctx.fillRect(0, horizonY - 0.5, w, 1);

    // 3b. Render Highway Asphalt Surface
    const asphaltGrad = this.ctx.createLinearGradient(0, horizonY, 0, h);
    asphaltGrad.addColorStop(0, '#170b2f');
    asphaltGrad.addColorStop(1, '#0b0519');
    this.ctx.fillStyle = asphaltGrad;
    this.ctx.beginPath();
    this.ctx.moveTo(roadTopX - roadTopWidth / 2, horizonY);
    this.ctx.lineTo(roadTopX + roadTopWidth / 2, horizonY);
    this.ctx.lineTo(roadBottomX + roadBottomWidth / 2, h);
    this.ctx.lineTo(roadBottomX - roadBottomWidth / 2, h);
    this.ctx.closePath();
    this.ctx.fill();

    // Shimmering Sunset Reflection down center asphalt
    const refGrad = this.ctx.createLinearGradient(0, horizonY, 0, h);
    refGrad.addColorStop(0, 'rgba(255, 0, 127, 0.14)');
    refGrad.addColorStop(0.65, 'rgba(255, 0, 127, 0.04)');
    refGrad.addColorStop(1, 'rgba(255, 0, 127, 0)');
    this.ctx.fillStyle = refGrad;
    this.ctx.beginPath();
    this.ctx.moveTo(roadTopX - roadTopWidth * 0.22, horizonY);
    this.ctx.lineTo(roadTopX + roadTopWidth * 0.22, horizonY);
    this.ctx.lineTo(roadBottomX + roadBottomWidth * 0.18, h);
    this.ctx.lineTo(roadBottomX - roadBottomWidth * 0.18, h);
    this.ctx.closePath();
    this.ctx.fill();

    // 3c. Alternating Neon Rumble Kerbs Along Road Shoulders
    for (let i = 0; i < numLines; i++) {
      const p0 = Math.max(0, (i + offsetFrac) / numLines);
      const p1 = Math.min(1, (i + 1 + offsetFrac) / numLines);
      if (p1 <= p0) continue;
      const py0 = horizonY + p0 * p0 * (h - horizonY);
      const py1 = horizonY + p1 * p1 * (h - horizonY);
      const pw0 = roadTopWidth + p0 * (roadBottomWidth - roadTopWidth);
      const pw1 = roadTopWidth + p1 * (roadBottomWidth - roadTopWidth);
      const cx0 = roadTopX + p0 * (roadBottomX - roadTopX);
      const cx1 = roadTopX + p1 * (roadBottomX - roadTopX);
      const kerbW0 = Math.max(1.5, pw0 * 0.032);
      const kerbW1 = Math.max(2, pw1 * 0.032);

      const stripeIdx = (Math.floor(this.roadOffset) - i + 1000) % 2;
      this.ctx.fillStyle = stripeIdx === 0 ? 'rgba(255, 0, 127, 0.78)' : '#1c0b36';

      // Left kerb
      this.ctx.beginPath();
      this.ctx.moveTo(cx0 - pw0 / 2 - kerbW0, py0);
      this.ctx.lineTo(cx0 - pw0 / 2, py0);
      this.ctx.lineTo(cx1 - pw1 / 2, py1);
      this.ctx.lineTo(cx1 - pw1 / 2 - kerbW1, py1);
      this.ctx.closePath();
      this.ctx.fill();

      // Right kerb
      this.ctx.beginPath();
      this.ctx.moveTo(cx0 + pw0 / 2, py0);
      this.ctx.lineTo(cx0 + pw0 / 2 + kerbW0, py0);
      this.ctx.lineTo(cx1 + pw1 / 2 + kerbW1, py1);
      this.ctx.lineTo(cx1 + pw1 / 2, py1);
      this.ctx.closePath();
      this.ctx.fill();
    }

    // Road Glowing Neon Edges (Layered Alpha Strokes)
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.28)';
    this.ctx.lineWidth = 7;
    this.ctx.beginPath();
    this.ctx.moveTo(roadTopX - roadTopWidth / 2, horizonY);
    this.ctx.lineTo(roadBottomX - roadBottomWidth / 2, h);
    this.ctx.moveTo(roadTopX + roadTopWidth / 2, horizonY);
    this.ctx.lineTo(roadBottomX + roadBottomWidth / 2, h);
    this.ctx.stroke();

    this.ctx.strokeStyle = '#00f0ff';
    this.ctx.lineWidth = 2.5;
    this.ctx.beginPath();
    this.ctx.moveTo(roadTopX - roadTopWidth / 2, horizonY);
    this.ctx.lineTo(roadBottomX - roadBottomWidth / 2, h);
    this.ctx.moveTo(roadTopX + roadTopWidth / 2, horizonY);
    this.ctx.lineTo(roadBottomX + roadBottomWidth / 2, h);
    this.ctx.stroke();

    // Horizontal Asphalt Cross-Lines
    this.ctx.strokeStyle = 'rgba(255, 0, 255, 0.28)';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    for (let i = 0; i < numLines; i++) {
      const p = (i + offsetFrac) / numLines;
      const py = horizonY + p * p * (h - horizonY);
      const pwLine = roadTopWidth + p * (roadBottomWidth - roadTopWidth);
      const cxLine = roadTopX + p * (roadBottomX - roadTopX);
      this.ctx.moveTo(cxLine - pwLine / 2, py);
      this.ctx.lineTo(cxLine + pwLine / 2, py);
    }
    this.ctx.stroke();

    // 3d. Dashed Perspective Lane Dividers (3-lane highway feel)
    for (let i = 0; i < numLines; i++) {
      if ((Math.floor(this.roadOffset) - i + 1000) % 2 !== 0) continue;
      const p0 = Math.max(0, (i + offsetFrac) / numLines);
      const p1 = Math.min(1, (i + 0.58 + offsetFrac) / numLines);
      if (p1 <= p0) continue;
      const py0 = horizonY + p0 * p0 * (h - horizonY);
      const py1 = horizonY + p1 * p1 * (h - horizonY);
      const pw0 = roadTopWidth + p0 * (roadBottomWidth - roadTopWidth);
      const pw1 = roadTopWidth + p1 * (roadBottomWidth - roadTopWidth);
      const cx0 = roadTopX + p0 * (roadBottomX - roadTopX);
      const cx1 = roadTopX + p1 * (roadBottomX - roadTopX);

      this.ctx.strokeStyle = `rgba(0, 240, 255, ${0.18 + p0 * 0.42})`;
      this.ctx.lineWidth = Math.max(1, p1 * 2.8);
      this.ctx.beginPath();
      this.ctx.moveTo(cx0 - pw0 * 0.165, py0);
      this.ctx.lineTo(cx1 - pw1 * 0.165, py1);
      this.ctx.moveTo(cx0 + pw0 * 0.165, py0);
      this.ctx.lineTo(cx1 + pw1 * 0.165, py1);
      this.ctx.stroke();
    }

    // 3e. Passing Roadside Neon Light Poles
    const numPoles = 8;
    const poleFrac = (this.roadOffset * 0.5) % 1;
    for (let i = 0; i < numPoles; i++) {
      const p = (i + poleFrac) / numPoles;
      if (p < 0.04 || p > 1.0) continue;
      const py = horizonY + p * p * (h - horizonY);
      const pwPole = roadTopWidth + p * (roadBottomWidth - roadTopWidth);
      const cxPole = roadTopX + p * (roadBottomX - roadTopX);
      const poleH = p * h * 0.28;
      const poleW = Math.max(1.5, p * 4.5);
      const armLen = p * 18;
      const isCyan = (Math.floor(this.roadOffset * 0.5) - i + 1000) % 2 === 0;
      const lampColor = isCyan ? '#00f0ff' : '#ff007f';

      for (let side = -1; side <= 1; side += 2) {
        const pxBase = cxPole + side * (pwPole * 0.60);
        this.ctx.fillStyle = '#140829';
        this.ctx.fillRect(pxBase - poleW / 2, py - poleH, poleW, poleH);
        this.ctx.fillRect(
          side < 0 ? pxBase : pxBase - armLen,
          py - poleH,
          armLen,
          Math.max(1.2, poleW * 0.6)
        );
        // Glowing lamp bar + soft halo
        const lampX = side < 0 ? pxBase + armLen * 0.35 : pxBase - armLen * 0.95;
        this.ctx.fillStyle = isCyan ? 'rgba(0, 240, 255, 0.22)' : 'rgba(255, 0, 127, 0.22)';
        this.ctx.fillRect(lampX - 2, py - poleH - 2, armLen * 0.65 + 4, Math.max(3, poleW * 1.1) + 4);
        this.ctx.fillStyle = lampColor;
        this.ctx.fillRect(lampX, py - poleH, armLen * 0.65, Math.max(1.8, poleW * 0.7));
      }
    }

    // Precompute Player Screen Position (used by headlights, drift trails & car draw)
    const rivalScale = this.isMobile ? 0.150 : 0.145;
    const playerScale = this.isMobile ? 0.170 : 0.155;
    const playerP = 0.82;
    const playerPy = horizonY + playerP * playerP * (h - horizonY);
    const pw = roadTopWidth + playerP * (roadBottomWidth - roadTopWidth);
    const playerPx = (roadTopX + playerP * (roadBottomX - roadTopX)) + this.playerX * (pw * 0.45);
    const pCarW = pw * playerScale;
    const pCarH = pCarW * 0.52;

    // 3f. Player Headlight Cones Projected Ahead on Asphalt
    const steerSkew = (this.carTilt || 0) * 90;
    const coneLen = h * 0.20;
    const hlColor = this.isNitro ? 'rgba(0, 240, 255, 0.16)' : 'rgba(224, 242, 254, 0.11)';
    const hlGrad = this.ctx.createLinearGradient(0, playerPy - pCarH * 0.4, 0, playerPy - coneLen);
    hlGrad.addColorStop(0, hlColor);
    hlGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
    this.ctx.fillStyle = hlGrad;
    for (let side = -1; side <= 1; side += 2) {
      const hx = playerPx + side * (pCarW * 0.28);
      const hy = playerPy - pCarH * 0.45;
      this.ctx.beginPath();
      this.ctx.moveTo(hx - 3, hy);
      this.ctx.lineTo(hx + 3, hy);
      this.ctx.lineTo(hx + steerSkew + side * 6 + 18, hy - coneLen);
      this.ctx.lineTo(hx + steerSkew + side * 6 - 18, hy - coneLen);
      this.ctx.closePath();
      this.ctx.fill();
    }

    // 4. Depth-Sorted Far-to-Near Entities (All Pickups & Obstacles)
    const renderEntities = [];
    for (let i = 0; i < this.orbs.length; i++) {
      const orb = this.orbs[i];
      if (orb.z >= 0 && orb.z <= 1) renderEntities.push({ kind: 'orb', z: orb.z, data: orb });
    }
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      if (obs.z >= 0 && obs.z <= 1) renderEntities.push({ kind: 'obs', z: obs.z, data: obs });
    }
    renderEntities.sort((a, b) => b.z - a.z);

    for (let i = 0; i < renderEntities.length; i++) {
      const entry = renderEntities[i];
      const item = entry.data;
      const p = 1.0 - item.z;
      const py = horizonY + p * p * (h - horizonY);
      const pwEnt = roadTopWidth + p * (roadBottomWidth - roadTopWidth);
      const px = (roadTopX + p * (roadBottomX - roadTopX)) + item.x * (pwEnt * 0.45);

      if (entry.kind === 'orb') {
        const size = Math.max(this.isMobile ? 12 : 7, pwEnt * (this.isMobile ? 0.058 : 0.042));
        const bob = Math.sin(this.gameTime * 6 + item.x * 5) * Math.max(1.5, size * 0.26);
        const cy = py - size - bob;

        // Ground Contact Shadow & Colored Asphalt Reflection
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
        this.ctx.beginPath();
        this.ctx.ellipse(px, py + 1, size * 0.9, Math.max(2, size * 0.28), 0, 0, Math.PI * 2);
        this.ctx.fill();

        let reflColor = 'rgba(0, 240, 255, 0.22)';
        if (item.type === 'shield_repair') reflColor = 'rgba(0, 255, 102, 0.22)';
        else if (item.type === 'pgt_coin' || item.type === 'quantum_relic') reflColor = 'rgba(255, 215, 0, 0.25)';
        else if (item.type === 'nitro_refill') reflColor = 'rgba(255, 238, 0, 0.22)';
        this.ctx.fillStyle = reflColor;
        this.ctx.beginPath();
        this.ctx.ellipse(px, py + 1, size * 1.25, Math.max(2.5, size * 0.36), 0, 0, Math.PI * 2);
        this.ctx.fill();

        if (item.type === 'quantum_relic') {
          this.ctx.fillStyle = 'rgba(255, 215, 0, 0.25)';
          this.ctx.beginPath();
          this.ctx.arc(px, cy - size * 0.2, size * 1.6, 0, Math.PI * 2);
          this.ctx.fill();

          this.ctx.fillStyle = '#00f0ff';
          this.ctx.strokeStyle = '#ffffff';
          this.ctx.lineWidth = 2;
          this.ctx.beginPath();
          this.ctx.arc(px, cy - size * 0.2, size * 1.2, 0, Math.PI * 2);
          this.ctx.fill();
          this.ctx.stroke();

          this.ctx.fillStyle = '#000000';
          this.ctx.font = `bold ${Math.max(this.isMobile ? 14 : 10, Math.floor(size * 1.05))}px sans-serif`;
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText('🏺', px, cy - size * 0.2);
        } else if (item.type === 'shield_repair') {
          this.ctx.fillStyle = 'rgba(0, 255, 102, 0.22)';
          this.ctx.fillRect(px - size * 1.0, cy - size * 0.9, size * 2.0, size * 1.8);
          this.ctx.fillStyle = '#00ff66';
          this.ctx.fillRect(px - size * 0.8, cy - size * 0.7, size * 1.6, size * 1.4);
          this.ctx.fillStyle = '#ffffff';
          this.ctx.font = `bold ${Math.max(this.isMobile ? 13 : 9, Math.floor(size))}px sans-serif`;
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText('🛡️', px, cy);
        } else if (item.type === 'pgt_coin') {
          this.ctx.fillStyle = 'rgba(255, 215, 0, 0.24)';
          this.ctx.beginPath();
          this.ctx.arc(px, cy, size * 1.4, 0, Math.PI * 2);
          this.ctx.fill();
          this.ctx.fillStyle = '#ffd700';
          this.ctx.beginPath();
          this.ctx.arc(px, cy, size * 1.05, 0, Math.PI * 2);
          this.ctx.fill();
          this.ctx.fillStyle = '#000000';
          this.ctx.font = `bold ${Math.max(this.isMobile ? 13 : 9, Math.floor(size))}px sans-serif`;
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText('🪙', px, cy);
        } else if (item.type === 'nitro_refill') {
          this.ctx.fillStyle = 'rgba(255, 238, 0, 0.22)';
          this.ctx.beginPath();
          this.ctx.arc(px, cy, size * 1.35, 0, Math.PI * 2);
          this.ctx.fill();
          this.ctx.fillStyle = '#ffee00';
          this.ctx.beginPath();
          this.ctx.arc(px, cy, size, 0, Math.PI * 2);
          this.ctx.fill();
          this.ctx.fillStyle = '#000000';
          this.ctx.font = `bold ${Math.max(this.isMobile ? 13 : 9, Math.floor(size))}px sans-serif`;
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText('⚡', px, cy);
        } else {
          this.ctx.fillStyle = 'rgba(0, 240, 255, 0.25)';
          this.ctx.beginPath();
          this.ctx.arc(px, cy, size * 1.35, 0, Math.PI * 2);
          this.ctx.fill();
          this.ctx.fillStyle = '#00f0ff';
          this.ctx.beginPath();
          this.ctx.arc(px, cy, size, 0, Math.PI * 2);
          this.ctx.fill();
          this.ctx.fillStyle = '#ffffff';
          this.ctx.beginPath();
          this.ctx.arc(px, cy, size * 0.45, 0, Math.PI * 2);
          this.ctx.fill();
        }
      } else {
        if (item.type === 'pylon') {
          const fW = Math.max(this.isMobile ? 13 : 8, pwEnt * (this.isMobile ? 0.075 : 0.055));
          const fH = fW * 1.35;

          // Ground Contact Shadow
          this.ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
          this.ctx.beginPath();
          this.ctx.ellipse(px, py + 2, fW * 0.65, Math.max(2, 4 * p), 0, 0, Math.PI * 2);
          this.ctx.fill();

          // Support Post Body
          this.ctx.fillStyle = '#ffaa00';
          this.ctx.fillRect(px - fW / 2, py - fH, fW, fH);

          // Warning Hazard Chevrons / Stripes
          this.ctx.fillStyle = '#0f051d';
          this.ctx.fillRect(px - fW / 2, py - fH * 0.72, fW, fH * 0.20);
          this.ctx.fillRect(px - fW / 2, py - fH * 0.32, fW, fH * 0.20);

          // Top Pulsing Hazard Beacon
          const strobePulse = Math.sin(Date.now() * 0.012) > 0;
          this.ctx.fillStyle = strobePulse ? '#ffffff' : '#ff0055';
          this.ctx.fillRect(px - fW * 0.35, py - fH - 4 * p, fW * 0.7, Math.max(2, 4 * p));
        } else {
          const carW = pwEnt * rivalScale;
          const carH = carW * 0.52;
          this.drawCyberSupercar(
            px, py, carW, carH,
            item.color || '#ffaa00',
            this.curveOffset * 0.05,
            false,
            item.style || 'hypercar'
          );
        }
      }
    }

    // 5. Render Neon Taillight / Tire Drift Ribbon Trails
    if (this.driftTrails.length > 1) {
      this.ctx.save();
      this.ctx.lineCap = 'round';
      for (let i = 1; i < this.driftTrails.length; i++) {
        const a = this.driftTrails[i - 1];
        const b = this.driftTrails[i];
        const alpha = Math.max(0, Math.min(a.alpha, b.alpha));
        if (alpha <= 0) continue;

        // Outer neon ribbon
        this.ctx.globalAlpha = alpha * 0.45;
        this.ctx.strokeStyle = b.color;
        this.ctx.lineWidth = Math.max(2, alpha * 9);
        this.ctx.beginPath();
        this.ctx.moveTo(a.lx, a.y);
        this.ctx.lineTo(b.lx, b.y);
        this.ctx.moveTo(a.rx, a.y);
        this.ctx.lineTo(b.rx, b.y);
        this.ctx.stroke();

        // Bright inner core
        this.ctx.globalAlpha = alpha * 0.85;
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = Math.max(1, alpha * 2.5);
        this.ctx.beginPath();
        this.ctx.moveTo(a.lx, a.y);
        this.ctx.lineTo(b.lx, b.y);
        this.ctx.moveTo(a.rx, a.y);
        this.ctx.lineTo(b.rx, b.y);
        this.ctx.stroke();
      }
      this.ctx.restore();
    }

    // 6. Render Particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      this.ctx.globalAlpha = Math.max(0, p.alpha);
      this.ctx.fillStyle = p.color;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    }
    this.ctx.globalAlpha = 1.0;

    // 7. Render Player Cyber Supercar
    this.ctx.save();
    if (this.invincibleTimer > 0) {
      this.ctx.globalAlpha = Math.floor(Date.now() / 60) % 2 === 0 ? 0.35 : 1.0;
    }
    const carThemeColor = this.isNitro ? '#00f0ff' : '#ff007f';
    this.drawCyberSupercar(playerPx, playerPy, pCarW, pCarH, carThemeColor, this.carTilt || 0, this.isNitro, 'player');

    // Protective Invincibility Shield Aura Ring (Layered Alpha Ring)
    if (this.invincibleTimer > 0) {
      this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
      this.ctx.lineWidth = 6;
      this.ctx.beginPath();
      this.ctx.ellipse(playerPx, playerPy - pCarH * 0.5, pCarW * 0.74, pCarH * 0.88, 0, 0, Math.PI * 2);
      this.ctx.stroke();

      this.ctx.strokeStyle = '#00f0ff';
      this.ctx.lineWidth = 2.5;
      this.ctx.beginPath();
      this.ctx.ellipse(playerPx, playerPy - pCarH * 0.5, pCarW * 0.72, pCarH * 0.85, 0, 0, Math.PI * 2);
      this.ctx.stroke();
    }
    this.ctx.restore(); // Player car

    // 8. Radial High-Speed Warp Lines (ramping with speed & Nitro)
    if (this.speed > 9.5 || this.isNitro) {
      const intensity = this.isNitro ? 1.0 : Math.min(0.75, (this.speed - 9.5) / 14.0);
      const originX = w / 2;
      const originY = horizonY;
      this.ctx.save();
      this.ctx.lineCap = 'round';
      for (let i = 0; i < this.speedLines.length; i++) {
        const sl = this.speedLines[i];
        const prog = (sl.phase + this.gameTime * sl.speed * (this.isNitro ? 2.4 : 1.0)) % 1.0;
        const r0 = w * (0.20 + prog * 0.42);
        const r1 = r0 + sl.len * (0.6 + intensity * 0.9);
        const alpha = Math.sin(prog * Math.PI) * intensity * (this.isNitro ? 0.58 : 0.34);
        if (alpha <= 0.02) continue;

        this.ctx.globalAlpha = alpha;
        this.ctx.strokeStyle = this.isNitro ? '#00f0ff' : (i % 2 === 0 ? '#a5f3fc' : '#f472b6');
        this.ctx.lineWidth = this.isNitro ? 2.2 : 1.4;
        this.ctx.beginPath();
        this.ctx.moveTo(originX + Math.cos(sl.angle) * r0, originY + Math.sin(sl.angle) * r0 * 0.7);
        this.ctx.lineTo(originX + Math.cos(sl.angle) * r1, originY + Math.sin(sl.angle) * r1 * 0.7);
        this.ctx.stroke();
      }
      this.ctx.restore();
    }

    // 9. Edge Vignettes (Nitro Boost, Damage Flash, Shield Repair, Low Shield Pulse)
    if (this.nitroFlash > 0 || this.isNitro) {
      const nAlpha = this.isNitro ? 0.22 : (this.nitroFlash / 14) * 0.28;
      this.ctx.strokeStyle = `rgba(0, 240, 255, ${nAlpha})`;
      this.ctx.lineWidth = 10;
      this.ctx.strokeRect(0, 0, w, h);
    }
    if (this.shieldFlash > 0) {
      const sAlpha = (this.shieldFlash / 14) * 0.45;
      this.ctx.strokeStyle = `rgba(0, 255, 102, ${sAlpha})`;
      this.ctx.lineWidth = 10;
      this.ctx.strokeRect(0, 0, w, h);
    }
    if (this.damageFlash > 0) {
      const dAlpha = (this.damageFlash / 18) * 0.55;
      this.ctx.fillStyle = `rgba(255, 0, 85, ${dAlpha * 0.35})`;
      this.ctx.fillRect(0, 0, w, h);
      this.ctx.strokeStyle = `rgba(255, 0, 85, ${dAlpha})`;
      this.ctx.lineWidth = 12;
      this.ctx.strokeRect(0, 0, w, h);
    } else if (this.isRunning && this.shield > 0 && this.shield <= 25) {
      const pulse = 0.22 + 0.22 * (0.5 + 0.5 * Math.sin(this.gameTime * 8));
      this.ctx.strokeStyle = `rgba(255, 0, 85, ${pulse})`;
      this.ctx.lineWidth = 8;
      this.ctx.strokeRect(0, 0, w, h);
    }

    // 10. Render High-Contrast Outlined Floating Popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.y -= 1.15;
      p.alpha -= 0.02;
      if (p.alpha <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      this.ctx.save();
      this.ctx.globalAlpha = Math.max(0, p.alpha);
      this.ctx.font = '800 17px "Outfit", "Space Grotesk", sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.lineJoin = 'round';
      this.ctx.lineWidth = 4;
      this.ctx.strokeStyle = 'rgba(4, 8, 18, 0.94)';
      this.ctx.strokeText(p.text, Math.round(p.x), Math.round(p.y));
      this.ctx.fillStyle = p.color;
      this.ctx.fillText(p.text, Math.round(p.x), Math.round(p.y));
      this.ctx.restore();
    }

    this.ctx.restore(); // Screen shake outer save
  }

  // Render High-Detail Cyber Supercar (4 styles: player, hypercar, coupe, interceptor — zero shadowBlur)
  drawCyberSupercar(x, y, w, h, themeColor, tilt = 0, isNitro = false, style = 'player') {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    if (tilt) ctx.rotate(tilt);

    const isPlayer = style === 'player';
    const isCoupe = style === 'coupe';
    const isInterceptor = style === 'interceptor';
    const accent = isNitro ? '#00f0ff' : themeColor;

    // A. Ground Contact Shadow + Layered Neon Underglow + Rear Light Asphalt Reflection
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.beginPath();
    ctx.ellipse(0, 2, w * 0.60, Math.max(3, h * 0.20), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isNitro ? 'rgba(0, 240, 255, 0.42)' : accent + '48';
    ctx.beginPath();
    ctx.ellipse(0, 4, w * 0.68, Math.max(3.5, h * 0.24), 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle asphalt taillight reflection behind bumper
    ctx.fillStyle = isNitro ? 'rgba(0, 240, 255, 0.22)' : accent + '26';
    ctx.beginPath();
    ctx.ellipse(0, Math.max(6, h * 0.22), w * 0.46, Math.max(3, h * 0.20), 0, 0, Math.PI * 2);
    ctx.fill();

    // B. Wide Racing Slicks with Neon Rim Accent
    const tireW = w * 0.145;
    const tireH = h * 0.50;
    ctx.fillStyle = '#07070c';
    ctx.fillRect(-w * 0.54, -tireH + h * 0.06, tireW, tireH);
    ctx.fillRect(w * 0.54 - tireW, -tireH + h * 0.06, tireW, tireH);
    ctx.fillStyle = accent + '88';
    ctx.fillRect(-w * 0.54, -tireH * 0.55, Math.max(1, w * 0.018), tireH * 0.42);
    ctx.fillRect(w * 0.54 - Math.max(1, w * 0.018), -tireH * 0.55, Math.max(1, w * 0.018), tireH * 0.42);

    // C. Carbon Rear Diffuser with Vertical Aero Strakes
    ctx.fillStyle = '#0b0516';
    ctx.beginPath();
    ctx.moveTo(-w * 0.46, h * 0.02);
    ctx.lineTo(-w * 0.40, -h * 0.28);
    ctx.lineTo(w * 0.40, -h * 0.28);
    ctx.lineTo(w * 0.46, h * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#251540';
    const strakeW = Math.max(1, w * 0.022);
    for (let s = -1.5; s <= 1.5; s += 1) {
      ctx.fillRect(s * w * 0.14 - strakeW / 2, -h * 0.22, strakeW, h * 0.23);
    }

    // D. Sculpted Multi-Faceted Metallic Body
    const chassisGrad = ctx.createLinearGradient(0, -h, 0, 0);
    if (isNitro) {
      chassisGrad.addColorStop(0, '#67e8f9');
      chassisGrad.addColorStop(0.35, '#00c8ff');
      chassisGrad.addColorStop(0.75, '#0369a1');
      chassisGrad.addColorStop(1, '#082f49');
    } else if (isInterceptor) {
      chassisGrad.addColorStop(0, '#334155');
      chassisGrad.addColorStop(0.42, '#1e1b4b');
      chassisGrad.addColorStop(1, '#09090b');
    } else {
      chassisGrad.addColorStop(0, accent);
      chassisGrad.addColorStop(0.48, '#581c87');
      chassisGrad.addColorStop(1, '#140624');
    }

    ctx.fillStyle = chassisGrad;
    ctx.beginPath();
    if (isCoupe) {
      // Boxier Outrun Countach widebody silhouette
      ctx.moveTo(-w * 0.50, -h * 0.06);
      ctx.lineTo(-w * 0.49, -h * 0.52);
      ctx.lineTo(-w * 0.34, -h * 0.88);
      ctx.lineTo(w * 0.34, -h * 0.88);
      ctx.lineTo(w * 0.49, -h * 0.52);
      ctx.lineTo(w * 0.50, -h * 0.06);
    } else {
      // Sleek sculpted hypercar / player / interceptor wedge
      ctx.moveTo(-w * 0.49, -h * 0.08);
      ctx.lineTo(-w * 0.47, -h * 0.50);
      ctx.lineTo(-w * 0.32, -h * 0.94);
      ctx.lineTo(w * 0.32, -h * 0.94);
      ctx.lineTo(w * 0.47, -h * 0.50);
      ctx.lineTo(w * 0.49, -h * 0.08);
    }
    ctx.closePath();
    ctx.fill();

    // Shoulder specular highlight ridge
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = Math.max(1, w * 0.016);
    ctx.beginPath();
    ctx.moveTo(-w * 0.44, -h * 0.49);
    ctx.lineTo(-w * 0.18, -h * 0.52);
    ctx.moveTo(w * 0.18, -h * 0.52);
    ctx.lineTo(w * 0.44, -h * 0.49);
    ctx.stroke();

    // Side air-intake vents with faint glow
    ctx.fillStyle = '#07030f';
    ctx.fillRect(-w * 0.44, -h * 0.29, w * 0.11, h * 0.14);
    ctx.fillRect(w * 0.33, -h * 0.29, w * 0.11, h * 0.14);
    ctx.fillStyle = accent + '70';
    ctx.fillRect(-w * 0.42, -h * 0.26, w * 0.07, Math.max(1, h * 0.035));
    ctx.fillRect(w * 0.35, -h * 0.26, w * 0.07, Math.max(1, h * 0.035));

    // E. Fastback Glass Canopy + Diagonal Reflection + Louvers
    const winTop = isCoupe ? -h * 0.82 : -h * 0.88;
    const winBot = -h * 0.52;
    ctx.fillStyle = '#05020d';
    ctx.beginPath();
    ctx.moveTo(-w * 0.26, winTop);
    ctx.lineTo(w * 0.26, winTop);
    ctx.lineTo(w * 0.34, winBot);
    ctx.lineTo(-w * 0.34, winBot);
    ctx.closePath();
    ctx.fill();

    // Diagonal glass sheen
    ctx.fillStyle = 'rgba(165, 243, 252, 0.16)';
    ctx.beginPath();
    ctx.moveTo(-w * 0.20, winTop);
    ctx.lineTo(-w * 0.04, winTop);
    ctx.lineTo(-w * 0.14, winBot);
    ctx.lineTo(-w * 0.28, winBot);
    ctx.closePath();
    ctx.fill();

    // Cyber Window Louvers
    const louverCount = isCoupe ? 4 : 3;
    ctx.strokeStyle = isNitro ? 'rgba(0, 240, 255, 0.55)' : 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = Math.max(1, w * 0.017);
    for (let l = 1; l <= louverCount; l++) {
      const ly = winTop + (winBot - winTop) * (l / (louverCount + 1));
      const lw = w * (0.25 + l * 0.018);
      ctx.beginPath();
      ctx.moveTo(-lw, ly);
      ctx.lineTo(lw, ly);
      ctx.stroke();
    }

    // F. Taillight Signature (varies by style)
    if (isCoupe) {
      // Twin boxy Outrun square/rectangular clusters
      ctx.fillStyle = accent + '55';
      ctx.fillRect(-w * 0.45, -h * 0.43, w * 0.25, h * 0.16);
      ctx.fillRect(w * 0.20, -h * 0.43, w * 0.25, h * 0.16);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-w * 0.42, -h * 0.40, w * 0.08, h * 0.10);
      ctx.fillRect(-w * 0.31, -h * 0.40, w * 0.08, h * 0.10);
      ctx.fillRect(w * 0.23, -h * 0.40, w * 0.08, h * 0.10);
      ctx.fillRect(w * 0.34, -h * 0.40, w * 0.08, h * 0.10);
    } else if (isInterceptor) {
      // Enforcer twin crimson/amber strips + pulsing roof lightbar
      ctx.fillStyle = 'rgba(255, 0, 85, 0.55)';
      ctx.fillRect(-w * 0.44, -h * 0.41, w * 0.88, Math.max(2.5, h * 0.13));
      ctx.fillStyle = '#ff0055';
      ctx.fillRect(-w * 0.40, -h * 0.38, w * 0.24, Math.max(1.8, h * 0.07));
      ctx.fillRect(w * 0.16, -h * 0.38, w * 0.24, Math.max(1.8, h * 0.07));
      const sirenRed = Math.floor(Date.now() / 160) % 2 === 0;
      ctx.fillStyle = sirenRed ? '#ff0055' : '#00f0ff';
      ctx.fillRect(-w * 0.18, -h * 0.99, w * 0.17, Math.max(2, h * 0.08));
      ctx.fillStyle = sirenRed ? '#00f0ff' : '#ff0055';
      ctx.fillRect(w * 0.01, -h * 0.99, w * 0.17, Math.max(2, h * 0.08));
    } else {
      // Player & Hypercar: full-width recessed infinity LED lightbar + corner chevrons
      ctx.fillStyle = isNitro ? 'rgba(0, 240, 255, 0.48)' : accent + '55';
      ctx.fillRect(-w * 0.45, -h * 0.42, w * 0.90, Math.max(3, h * 0.16));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-w * 0.41, -h * 0.37, w * 0.82, Math.max(1.8, h * 0.075));
      ctx.fillStyle = isNitro ? '#38bdf8' : accent;
      ctx.fillRect(-w * 0.41, -h * 0.39, w * 0.18, Math.max(1.5, h * 0.11));
      ctx.fillRect(w * 0.23, -h * 0.39, w * 0.18, Math.max(1.5, h * 0.11));
    }

    // Player Glowing Center License Plate ("PGT")
    if (isPlayer && w >= 42) {
      const plateW = w * 0.24;
      const plateH = Math.max(6, h * 0.18);
      ctx.fillStyle = '#060a14';
      ctx.strokeStyle = isNitro ? '#00f0ff' : '#ffd700';
      ctx.lineWidth = 1;
      ctx.fillRect(-plateW / 2, -h * 0.24, plateW, plateH);
      ctx.strokeRect(-plateW / 2, -h * 0.24, plateW, plateH);
      ctx.fillStyle = isNitro ? '#00f0ff' : '#ffd700';
      ctx.font = `900 ${Math.max(5, Math.floor(plateH * 0.72))}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PGT', 0, -h * 0.24 + plateH / 2 + 0.5);
    }

    // G. Spoiler / GT Wing (Ducktail for Coupe, Swan-neck GT Wing for Player/Hypercar/Interceptor)
    if (isCoupe) {
      ctx.fillStyle = accent;
      ctx.fillRect(-w * 0.44, -h * 0.90, w * 0.88, Math.max(2, h * 0.07));
    } else {
      const wingY = -h * 1.06;
      const wingH = Math.max(2, h * 0.10);
      ctx.fillStyle = '#140a2a';
      ctx.fillRect(-w * 0.18, -h * 1.02, Math.max(2, w * 0.04), h * 0.13);
      ctx.fillRect(w * 0.14, -h * 1.02, Math.max(2, w * 0.04), h * 0.13);
      ctx.fillStyle = '#0a0418';
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(1, w * 0.02);
      ctx.fillRect(-w * 0.46, wingY, w * 0.92, wingH);
      ctx.strokeRect(-w * 0.46, wingY, w * 0.92, wingH);
      // Glowing vertical endplates
      ctx.fillStyle = accent;
      ctx.fillRect(-w * 0.48, wingY - wingH * 0.25, Math.max(1.8, w * 0.028), wingH * 1.55);
      ctx.fillRect(w * 0.48 - Math.max(1.8, w * 0.028), wingY - wingH * 0.25, Math.max(1.8, w * 0.028), wingH * 1.55);
    }

    // H. Dual Recessed Exhaust Tips & Multi-Layer Afterburner Plumes
    const flameBaseY = -h * 0.06;
    const flameLength = isNitro
      ? (18 + Math.random() * 11)
      : ((isPlayer ? 5.5 : 3.5) + Math.random() * 4) * (w / 60);
    const outerFlame = isNitro ? '#00f0ff' : '#ff5500';
    const midFlame = isNitro ? '#38bdf8' : '#ffaa00';

    for (let side = -1; side <= 1; side += 2) {
      const ex = side * w * 0.24;
      const tipW = w * 0.06;
      // Exhaust ring
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(ex - tipW / 2, flameBaseY - h * 0.06, tipW, Math.max(2, h * 0.08));
      // Outer flame cone
      ctx.fillStyle = outerFlame;
      ctx.beginPath();
      ctx.moveTo(ex - tipW * 0.55, flameBaseY);
      ctx.lineTo(ex + tipW * 0.55, flameBaseY);
      ctx.lineTo(ex, flameBaseY + flameLength);
      ctx.closePath();
      ctx.fill();
      // Mid flame cone
      ctx.fillStyle = midFlame;
      ctx.beginPath();
      ctx.moveTo(ex - tipW * 0.35, flameBaseY);
      ctx.lineTo(ex + tipW * 0.35, flameBaseY);
      ctx.lineTo(ex, flameBaseY + flameLength * 0.68);
      ctx.closePath();
      ctx.fill();
      // White-hot shock diamond core during Nitro
      if (isNitro) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(ex - tipW * 0.22, flameBaseY);
        ctx.lineTo(ex + tipW * 0.22, flameBaseY);
        ctx.lineTo(ex, flameBaseY + flameLength * 0.45);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.restore();
  }

  async gameOver() {
    if (!this.isRunning) return;
    if (window.trackQuestProgress) window.trackQuestProgress('games', 1);
    this.isRunning = false;
    if (this.animationId) cancelAnimationFrame(this.animationId);

    const multis = window.appState ? window.appState.getMultipliers() : null;
    const nftPct = multis ? (multis.nftGameMultiplier || 0) : 0;
    const nftMult = 1 + (nftPct / 100);
    const isVip = window.appState && typeof window.appState.isVipActive === 'function' && window.appState.isVipActive();
    const vipLevel = (window.appState && typeof window.appState.getVipLevel === 'function') ? window.appState.getVipLevel() : (isVip ? 2 : 0);
    const vipMult = isVip ? (vipLevel >= 2 ? 2.0 : 1.5) : 1.0;
    const isAmb = window.appState && window.appState.state && window.appState.state.isAmbassador;
    const ambMult = isAmb ? 2.0 : 1.0;
    const relicMult = (multis && multis.isApexUnlocked) ? 1.5 : 1.0;
    const featuredMult = (typeof window.getFeaturedMultiplierForGame === 'function') ? window.getFeaturedMultiplierForGame('drift') : 1.0;
    const playerMult = nftMult * vipMult * ambMult * relicMult * featuredMult;

    const cleanScore = Math.floor(this.score || 0);

    // Hard 500k pts score ceiling check
    if (cleanScore > 500000) {
      if (window.antiBot && typeof window.antiBot.reportSuspiciousActivity === 'function') {
        window.antiBot.reportSuspiciousActivity('Cyber Drift', 'score_limit_500k_exceeded', { score: cleanScore });
      }
      if (window.endArcadeSession && this.sessionId) {
        window.endArcadeSession(this.sessionId, cleanScore, this.orbsCollected, Math.min(this.bonusTokensCollected || 0, 20), nftMult).catch(() => {});
      }
      const gameoverScreen = document.getElementById('drift-gameover-screen');
      const finalScoreEl = document.getElementById('drift-final-score');
      const finalPgtEl = document.getElementById('drift-final-pgt');
      const multBreakdownEl = document.getElementById('drift-mult-breakdown');
      const highscoreText = document.getElementById('drift-highscore-text');

      if (finalScoreEl) finalScoreEl.innerText = cleanScore;
      if (finalPgtEl) finalPgtEl.innerHTML = `<span style="color:var(--color-danger);">+0.00 PGT (Limit Exceeded)</span>`;
      if (multBreakdownEl) multBreakdownEl.innerHTML = `<span style="color:var(--color-danger); font-weight:700;">⚠️ Maximum Score Limit (500,000) Exceeded</span>`;
      if (highscoreText) highscoreText.style.display = 'none';
      if (gameoverScreen) {
        gameoverScreen.classList.remove('hidden');
        gameoverScreen.style.display = 'flex';
      }
      return;
    }

    const globalEarnMult = (window.appState && window.appState.state && window.appState.state.globalEarnMultiplier !== undefined) ? Number(window.appState.state.globalEarnMultiplier) : 1.0;
    // Strict 75.00 PGT Base Cap
    const rawBase = Math.min(75.0, (((cleanScore / 2500.0) + (this.orbsCollected * 0.04)) * 0.70) * globalEarnMult);
    const calculatedPgt = parseFloat((rawBase * playerMult).toFixed(2));
    // Strict 100.00 PGT Bonus Token Cap
    const tokenPgt = Math.min((this.bonusTokensCollected || 0) * 5.0, 100.0);
    // Strict 1500.00 PGT Catastrophe Cap
    const finalPgt = cleanScore > 0 ? Math.min(1500.0, Math.max(0.01, parseFloat((calculatedPgt + tokenPgt).toFixed(2)))) : 0;

    const isPlayerConnected = (window.appState && typeof window.appState.isPlayerConnected === 'function') ? window.appState.isPlayerConnected() : false;
    let verifiedPgt = this.sessionId ? finalPgt : (isPlayerConnected ? 0.0 : finalPgt);
    let isHarvestDisabled = false;
    let isDailyLimitReached = false;
    if (window.endArcadeSession && this.sessionId) {
      const res = await window.endArcadeSession(this.sessionId, cleanScore, this.orbsCollected, Math.min(this.bonusTokensCollected || 0, 20), nftMult);
      if (res && (res.payout !== undefined || res.payout_pgt !== undefined || res.success)) {
        verifiedPgt = parseFloat(res.payout !== undefined ? res.payout : (res.payout_pgt !== undefined ? res.payout_pgt : 0));
        if (res.harvest_enabled === false) isHarvestDisabled = true;
        if (res.daily_limit_reached) isDailyLimitReached = true;
      } else if (res && (res.daily_limit_reached || (res.error && res.error.includes('limit')))) {
        verifiedPgt = 0.0;
        isDailyLimitReached = true;
      }
    }

    const gameoverScreen = document.getElementById('drift-gameover-screen');
    const finalScoreEl = document.getElementById('drift-final-score');
    const finalPgtEl = document.getElementById('drift-final-pgt');
    const multBreakdownEl = document.getElementById('drift-mult-breakdown');
    const highscoreText = document.getElementById('drift-highscore-text');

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

    if (finalScoreEl) finalScoreEl.innerText = cleanScore;
    if (finalPgtEl) finalPgtEl.innerHTML = payoutDisplay;
    const vipBadgeStr = (isVip ? (vipLevel >= 2 ? ' 🔥 <span style="color:var(--color-warning); font-size:0.8rem;">(Gold VIP 2.0x)</span>' : ' 🥈 <span style="color:#c0c0c0; font-size:0.8rem;">(Silver VIP 1.5x)</span>') : '') + 
      (isAmb ? ' 🎖️ <span style="color:var(--color-warning); font-size:0.8rem;">(Ambassador 2.0x)</span>' : '') +
      (multis && multis.isApexUnlocked ? ' 🏺 <span style="color:#ffd700; font-size:0.8rem;">(Relics 1.5x)</span>' : '') +
      (featuredMult > 1.0 ? ' ⭐ <span style="color:#00ff88; font-size:0.8rem;">(Featured +10%)</span>' : '');
    const verifiedBase = (playerMult > 0 && verifiedPgt > 0) ? (gamePgt / playerMult) : rawBase;
    if (multBreakdownEl) multBreakdownEl.innerHTML = `Base: ${verifiedBase.toFixed(2)} PGT • Multiplier: <strong style="color:var(--color-secondary);">${playerMult.toFixed(2)}x</strong> (${nftPct}% NFT${vipBadgeStr})`;

    let currentHigh = (window.appState && window.appState.state) ? (window.appState.state.driftHighScore || 0) : 0;
    const isNewHigh = cleanScore > currentHigh;
    if (isNewHigh && window.appState) {
      window.appState.update({ driftHighScore: cleanScore });
      if (highscoreText) highscoreText.style.display = 'block';
      if (cleanScore > 0 && typeof window.triggerConfetti === 'function') {
        window.triggerConfetti();
      }
    } else {
      if (highscoreText) highscoreText.style.display = 'none';
    }

    if (window.submitHighScoreToDB && cleanScore > 0) {
      window.submitHighScoreToDB('drift', cleanScore);
    }

    if (isPlayerConnected && typeof window.sendDiscordEarnAnnouncement === 'function' && verifiedPgt > 0) {
      window.sendDiscordEarnAnnouncement('Cyber Drift', cleanScore, verifiedPgt);
    } else if (isPlayerConnected && typeof window.sendDiscordHighScore === 'function' && verifiedPgt > 0) {
      window.sendDiscordHighScore('Cyber Drift', cleanScore, verifiedPgt);
    }

    if (window.appState && window.appState.addActivity) {
      window.appState.addActivity('You', `drifted ${Math.floor(this.distance)}m in Cyber Drift`, `+${verifiedPgt.toFixed(2)} PGT`);
    }

    window.lastArcadeResult = {
      game: 'drift',
      title: 'Cyber Drift',
      score: cleanScore,
      pgt: verifiedPgt
    };

    if (gameoverScreen) gameoverScreen.style.display = 'flex';
    const controlsHud = document.getElementById('drift-controls-hud');
    if (controlsHud) controlsHud.style.display = 'none';
  }

  stop() {
    this.isRunning = false;
    this.isPaused = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
    this.resetGame();
    const startScreen = document.getElementById('drift-start-screen');
    const gameoverScreen = document.getElementById('drift-gameover-screen');
    const controlsHud = document.getElementById('drift-controls-hud');
    if (startScreen) startScreen.style.display = 'flex';
    if (gameoverScreen) gameoverScreen.style.display = 'none';
    if (controlsHud) controlsHud.style.display = 'none';
  }
}

// Global instance initialization
window.cyberDrift = new CyberDriftGame();

window.startCyberDrift = function() {
  window.cyberDrift.start();
};

window.stopCyberDrift = function() {
  if (window.cyberDrift) window.cyberDrift.stop();
};
