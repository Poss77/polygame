// ==============================================================================
// POLYGAME: CYBER SKEET ARCADE ENGINE
// Infinite Survival Shooting Gallery with 3 Hearts, Gyroscope & Keyboard Aiming,
// 1x-10x Combo Multipliers, Retro Toy Laser SFX, and 3 Shifting Backgrounds.
// ==============================================================================

import { appState } from './src/js/core/state.js';
import { sfx } from './src/js/core/audio.js';
import { triggerConfetti } from './src/js/utils/confetti.js';

export class CyberSkeetEngine {
  constructor() {
    this.canvas = document.getElementById('skeet-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    
    // Core State
    this.state = 'IDLE'; // IDLE, PLAYING, GAMEOVER
    this.isPaused = false;
    this.sessionRelicsDroppedCount = 0;
    this.sessionId = null;
    this.isStarting = false;
    this.animationFrameId = null;
    this.lastTime = 0;
    
    // Survival & Progression
    this.lives = 3;
    this.maxLives = 3;
    this.score = 0;
    this.claysHit = 0;
    this.shotsFired = 0;
    this.consecutiveHits = 0;
    this.comboMultiplier = 1;
    this.highestCombo = 1;
    this.bonusTokens = 0;
    this.survivalTime = 0; // seconds elapsed
    this.stage = 1; // 1: Sunset, 2: Neo-Tokyo, 3: Cosmic Storm
    
    // Power-Up Timers
    this.slowmoTimer = 0;   // 10s Slow-Mo
    this.scatterTimer = 0;  // 10s Triple Scatter Shot
    
    // Aiming & Crosshair
    this.crosshairX = 400;
    this.crosshairY = 250;
    this.targetCrosshairX = 400;
    this.targetCrosshairY = 250;
    this.crosshairRadius = 18;
    this.crosshairColor = '#00f0ff';
    
    // Keyboard Controls
    this.keys = {
      ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false,
      KeyW: false, KeyS: false, KeyA: false, KeyD: false,
      Space: false, Enter: false
    };
    
    // Gyroscope / Device Orientation
    this.gyroEnabled = false;
    this.centerGamma = 0; // Left-Right baseline
    this.centerBeta = 45; // Forward-Back baseline
    this.currentGamma = 0;
    this.currentBeta = 45;
    this.gyroSensitivity = 16.0;
    this.hasRequestedGyro = false;
    
    // Game Entities
    this.clays = [];
    this.particles = [];
    this.floatingTexts = [];
    this.notifications = [];
    this.muzzleFlashes = [];
    this.shotTracers = [];
    this.hitmarkers = [];
    this.crosshairRecoil = 0;
    
    // Spawning Mechanics
    this.spawnTimer = 0;
    this.spawnInterval = 2.0; // seconds between spawns
    
    // Screen Effects
    this.screenShake = 0;
    this.damageFlash = 0;

    // Mobile Touch & Swipe Tracking
    this.activeTouches = new Map();
    this.touchSwipeSensitivity = 1.35;

    // Anti-Bot & Input Trust Tracking
    this._lastTrustedInputTime = 0;
    
    this.initEvents();
  }

  get isPlaying() {
    return this.state === 'PLAYING';
  }

  // --- Input & Sensor Event Listeners ---
  initEvents() {
    if (!this.canvas) return;

    // Window Resize / Resolution Adaptation
    window.addEventListener('resize', () => this.resizeCanvas());
    this.resizeCanvas();

    // 1. Mouse Aim & Click (Direct 1:1 desktop cursor lock across playable window with cached rect)
    let _cachedCanvasRect = null;
    let _lastRectTime = 0;
    const getCachedCanvasRect = () => {
      const now = performance.now();
      if (!_cachedCanvasRect || now - _lastRectTime > 250) {
        _cachedCanvasRect = this.canvas.getBoundingClientRect();
        _lastRectTime = now;
      }
      return _cachedCanvasRect;
    };
    window.addEventListener('resize', () => { _cachedCanvasRect = null; });

    const syncMouseCrosshair = (e) => {
      if (this.state !== 'PLAYING' || !this.canvas) return;
      if (!e || e.isTrusted !== true) {
        if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Skeet', 'untrusted_mouse_input');
        return;
      }
      this._lastTrustedInputTime = Date.now();
      const rect = getCachedCanvasRect();
      if (!rect.width || !rect.height) return;

      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      const targetX = (e.clientX - rect.left) * scaleX;
      const targetY = (e.clientY - rect.top) * scaleY;

      this.targetCrosshairX = Math.max(15, Math.min(this.canvas.width - 15, targetX));
      this.targetCrosshairY = Math.max(15, Math.min(this.canvas.height - 15, targetY));

      // Direct 1:1 sync for desktop cursor (0 lag, exact vertical and horizontal cursor lock)
      this.crosshairX = this.targetCrosshairX;
      this.crosshairY = this.targetCrosshairY;
    };

    window.addEventListener('mousemove', (e) => {
      if (this.state !== 'PLAYING' || this.isPaused) return;
      if (!e || e.isTrusted !== true) {
        if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Skeet', 'untrusted_mouse_input');
        return;
      }
      const panel = document.getElementById('panel-game-skeet');
      if (!panel || panel.style.display === 'none') return;
      syncMouseCrosshair(e);
    });

    window.addEventListener('mousedown', (e) => {
      if (e.button === 0 && this.state === 'PLAYING' && !this.isPaused) {
        if (!e || e.isTrusted !== true) {
          if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Skeet', 'untrusted_mouse_input');
          return;
        }
        this._lastTrustedInputTime = Date.now();
        const panel = document.getElementById('panel-game-skeet');
        if (!panel || panel.style.display === 'none') return;
        // Ignore clicks on interactive UI buttons or modal dialogs
        if (e.target && (e.target.tagName === 'BUTTON' || e.target.closest('button') || e.target.closest('.modal-content') || e.target.closest('#quantum-relic-discovery-overlay') || e.target.closest('#global-jackpot-celebration-overlay') || e.target.closest('#skeet-overlay-gameover') || e.target.closest('.btn-fullscreen-close'))) {
          return;
        }
        syncMouseCrosshair(e);
        this.fireShot();
      }
    });

    // 2. Global Touch & Swipe Controls (Works anywhere on screen & outside canvas window)
    window.addEventListener('touchstart', (e) => {
      if (this.state !== 'PLAYING' || this.isPaused) return;
      if (!e || e.isTrusted !== true) {
        if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Skeet', 'untrusted_touch_input');
        return;
      }
      this._lastTrustedInputTime = Date.now();
      const panel = document.getElementById('panel-game-skeet');
      if (!panel || panel.style.display === 'none') return;

      // Ignore touches on interactive UI buttons or modal dialogs
      if (e.target && (e.target.tagName === 'BUTTON' || e.target.closest('button') || e.target.closest('.modal-content') || e.target.closest('#quantum-relic-discovery-overlay') || e.target.closest('#global-jackpot-celebration-overlay') || e.target.closest('#skeet-overlay-gameover'))) {
        return;
      }

      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        this.activeTouches.set(touch.identifier, {
          startX: touch.clientX,
          startY: touch.clientY,
          lastX: touch.clientX,
          lastY: touch.clientY,
          startTime: Date.now(),
          totalDist: 0
        });
      }

      if (e.cancelable) e.preventDefault();
    }, { passive: false });

    window.addEventListener('touchmove', (e) => {
      if (this.state !== 'PLAYING' || this.isPaused) return;
      if (!e || e.isTrusted !== true) {
        if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Skeet', 'untrusted_touch_input');
        return;
      }
      this._lastTrustedInputTime = Date.now();

      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / (rect.width || 800);
      const scaleY = this.canvas.height / (rect.height || 450);

      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        const tData = this.activeTouches.get(touch.identifier);
        if (tData) {
          const dx = touch.clientX - tData.lastX;
          const dy = touch.clientY - tData.lastY;
          tData.totalDist += Math.hypot(dx, dy);
          tData.lastX = touch.clientX;
          tData.lastY = touch.clientY;

          if (!this.gyroEnabled) {
            // Smooth relative swipe steering: moves the target crosshair without teleporting
            this.targetCrosshairX = Math.max(15, Math.min(this.canvas.width - 15, this.targetCrosshairX + dx * scaleX * this.touchSwipeSensitivity));
            this.targetCrosshairY = Math.max(15, Math.min(this.canvas.height - 15, this.targetCrosshairY + dy * scaleY * this.touchSwipeSensitivity));
            this.crosshairX = this.targetCrosshairX;
            this.crosshairY = this.targetCrosshairY;
          }
        }
      }

      if (e.cancelable) e.preventDefault();
    }, { passive: false });

    window.addEventListener('touchend', (e) => {
      if (this.state !== 'PLAYING' || this.isPaused) return;
      if (!e || e.isTrusted !== true) {
        if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Skeet', 'untrusted_touch_input');
        return;
      }
      this._lastTrustedInputTime = Date.now();

      // Ignore touches on interactive UI buttons
      if (e.target && (e.target.tagName === 'BUTTON' || e.target.closest('button') || e.target.closest('.modal-content') || e.target.closest('#quantum-relic-discovery-overlay') || e.target.closest('#global-jackpot-celebration-overlay') || e.target.closest('#skeet-overlay-gameover'))) {
        return;
      }

      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        const tData = this.activeTouches.get(touch.identifier);
        if (tData) {
          this.activeTouches.delete(touch.identifier);
          // Release to Shoot: Fires blaster directly at the current target crosshair upon finger lift-off!
          this.fireShot();
        }
      }
    });

    window.addEventListener('touchcancel', (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        this.activeTouches.delete(e.changedTouches[i].identifier);
      }
    });

    // 3. Keyboard Aim & Fire
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyS', 'KeyA', 'KeyD', 'Enter'].includes(e.code)) {
        if (this.state !== 'PLAYING' || this.isPaused) return;
        e.preventDefault();
        if (!e || e.isTrusted !== true) {
          if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Skeet', 'untrusted_keyboard_input');
          return;
        }
        this._lastTrustedInputTime = Date.now();
        this.keys[e.code] = true;
        if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
          this.fireShot();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      if (this.keys.hasOwnProperty(e.code)) {
        this.keys[e.code] = false;
      }
    });

    // 4. Device Orientation / Gyroscope
    if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientation', (e) => this.handleDeviceOrientation(e));
    }
  }

  resizeCanvas() {
    if (!this.canvas) return;
    const parent = this.canvas.parentElement; // #container-skeet
    if (!parent) return;
    const panel = parent.parentElement; // #panel-game-skeet
    if (!panel || panel.style.display === 'none') return;

    const isFullscreen = document.body.classList.contains('game-fullscreen-open') || document.getElementById('game-window-container')?.classList.contains('fullscreen-active');
    
    let fitW, fitH;
    if (isFullscreen) {
      // Calculate available space in fullscreen (leaving margin for HUD)
      const maxW = Math.max(320, window.innerWidth - 16);
      const maxH = Math.max(200, window.innerHeight - 140);
      fitW = maxW;
      fitH = Math.round(fitW * (9 / 16));
      if (fitH > maxH) {
        fitH = maxH;
        fitW = Math.round(fitH * (16 / 9));
      }

      // Explicitly lock #container-skeet to the exact 16:9 dimensions in fullscreen
      parent.style.setProperty('width', `${fitW}px`, 'important');
      parent.style.setProperty('height', `${fitH}px`, 'important');
      parent.style.setProperty('max-width', `${fitW}px`, 'important');
      parent.style.setProperty('max-height', `${fitH}px`, 'important');
      parent.style.setProperty('padding', '0px', 'important');
      parent.style.setProperty('overflow', 'hidden', 'important');
      parent.style.setProperty('display', 'block', 'important');
    } else {
      parent.style.removeProperty('width');
      parent.style.removeProperty('height');
      parent.style.removeProperty('max-height');
      parent.style.setProperty('max-width', '800px', 'important');
      parent.style.setProperty('padding', '0px', 'important');
      parent.style.setProperty('overflow', 'hidden', 'important');
      parent.style.setProperty('display', 'block', 'important');

      const panel = parent.parentElement;
      const availW = panel ? panel.clientWidth : (parent.clientWidth || 800);
      fitW = Math.min(800, Math.max(320, availW || 800));
      fitH = Math.round(fitW * (9 / 16));
    }

    // Reset canvas element style so it smoothly fills 100% of the 16:9 container with 0 distortion
    this.canvas.style.setProperty('object-fit', 'fill', 'important');
    this.canvas.style.setProperty('width', '100%', 'important');
    this.canvas.style.setProperty('height', '100%', 'important');
    this.canvas.style.setProperty('max-width', '100%', 'important');
    this.canvas.style.setProperty('max-height', '100%', 'important');
    this.canvas.style.setProperty('padding', '0px', 'important');
    this.canvas.style.setProperty('margin', '0px', 'important');
    this.canvas.style.setProperty('display', 'block', 'important');

    // Buffer dimensions strictly locked to 800x450 (16:9) for identical hitbox & target scale everywhere
    const bufW = 800;
    const bufH = 450;

    if (this.canvas.width !== bufW || this.canvas.height !== bufH) {
      this.canvas.width = bufW;
      this.canvas.height = bufH;
      this.crosshairX = bufW / 2;
      this.crosshairY = bufH / 2;
      this.targetCrosshairX = this.crosshairX;
      this.targetCrosshairY = this.crosshairY;
    }
  }

  // --- Gyroscope Motion Aiming ---
  handleDeviceOrientation(e) {
    if (!this.gyroEnabled || e.gamma === null || e.beta === null) return;
    this.currentGamma = e.gamma;
    this.currentBeta = e.beta;

    const deltaX = (this.currentGamma - this.centerGamma) * this.gyroSensitivity;
    const deltaY = (this.currentBeta - this.centerBeta) * this.gyroSensitivity;

    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;

    this.targetCrosshairX = Math.max(20, Math.min(this.canvas.width - 20, centerX + deltaX));
    this.targetCrosshairY = Math.max(20, Math.min(this.canvas.height - 20, centerY + deltaY));
  }

  recenterGyro() {
    this.centerGamma = this.currentGamma;
    this.centerBeta = this.currentBeta;
    this.targetCrosshairX = this.canvas.width / 2;
    this.targetCrosshairY = this.canvas.height / 2;
    this.crosshairX = this.targetCrosshairX;
    this.crosshairY = this.targetCrosshairY;
    if (window.triggerToast) window.triggerToast('🎯 Gyroscope Recentered!', 'info');
  }

  async requestGyroPermission() {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const response = await DeviceOrientationEvent.requestPermission();
        if (response === 'granted') {
          this.gyroEnabled = true;
          this.recenterGyro();
          this.updateGyroButtonUI();
          return true;
        }
      } catch (err) {
        console.warn('[CyberSkeet] Gyro permission error:', err);
      }
    } else if (window.DeviceOrientationEvent) {
      this.gyroEnabled = true;
      this.recenterGyro();
      this.updateGyroButtonUI();
      return true;
    }
    return false;
  }

  toggleGyro() {
    if (!this.gyroEnabled) {
      this.requestGyroPermission().then(granted => {
        if (!granted && window.triggerToast) {
          window.triggerToast('Motion sensors unavailable on this device', 'warning');
        }
      });
    } else {
      this.gyroEnabled = false;
      this.updateGyroButtonUI();
      if (window.triggerToast) window.triggerToast('Gyroscope aim disabled', 'info');
    }
  }

  updateGyroButtonUI() {
    const btn = document.getElementById('skeet-btn-gyro');
    if (btn) {
      if (this.gyroEnabled) {
        btn.innerHTML = '🎯 Motion Aim: ON';
        btn.style.background = 'var(--color-accent)';
        btn.style.color = '#000';
      } else {
        btn.innerHTML = '📱 Motion Aim: OFF';
        btn.style.background = 'rgba(0, 240, 255, 0.15)';
        btn.style.color = 'var(--color-accent)';
      }
    }
  }

  // --- Start & Session Lifecycle ---
  async startGame() {
    if (this.isStarting) return;
    this.isStarting = true;

    // Reset Game State
    this.isPaused = false;
    this.sessionRelicsDroppedCount = 0;
    this.lives = 3;
    this.score = 0;
    this.claysHit = 0;
    this.shotsFired = 0;
    this.consecutiveHits = 0;
    this.comboMultiplier = 1;
    this.highestCombo = 1;
    this.bonusTokens = 0;
    this.survivalTime = 0;
    this.stage = 1;
    this.slowmoTimer = 0;
    this.scatterTimer = 0;
    this.clays = [];
    this.particles = [];
    this.floatingTexts = [];
    this.notifications = [];
    this.muzzleFlashes = [];
    this.shotTracers = [];
    this.hitmarkers = [];
    this.crosshairRecoil = 0;
    this.spawnTimer = 0.5;
    this.spawnInterval = 2.0;
    this.screenShake = 0;
    this.damageFlash = 0;

    this.resizeCanvas();
    this.crosshairX = this.canvas.width / 2;
    this.crosshairY = this.canvas.height / 2;
    this.targetCrosshairX = this.crosshairX;
    this.targetCrosshairY = this.crosshairY;

    // Prevent mobile browser gesture scrolling while playing
    try {
      document.body.style.touchAction = 'none';
      document.body.style.userSelect = 'none';
      if (document.documentElement) document.documentElement.style.touchAction = 'none';
    } catch (e) {}

    // UI Updates
    const startOverlay = document.getElementById('skeet-overlay-start');
    const gameOverOverlay = document.getElementById('skeet-overlay-gameover');
    const hudEl = document.getElementById('skeet-hud');
    const touchpadEl = document.getElementById('skeet-touchpad');
    if (startOverlay) startOverlay.style.display = 'none';
    if (gameOverOverlay) gameOverOverlay.style.display = 'none';
    if (hudEl) hudEl.style.display = 'flex';
    if (touchpadEl) touchpadEl.style.display = 'flex';

    this.updateHUD();

    // Authenticated Anti-Cheat Session
    this.sessionId = null;
    if (window.startArcadeSession) {
      try {
        this.sessionId = await window.startArcadeSession('Cyber Skeet');
      } catch (err) {
        console.warn('[CyberSkeet] startArcadeSession error:', err);
      }
    }

    this.state = 'PLAYING';
    this.isStarting = false;
    this.lastTime = performance.now();

    if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);
    this.animationFrameId = requestAnimationFrame((t) => this.gameLoop(t));
  }

  // --- Game Loop ---
  gameLoop(timestamp) {
    if (this.state !== 'PLAYING') return;

    const dt = Math.min(0.1, (timestamp - this.lastTime) / 1000);
    this.lastTime = timestamp;

    if (!this.isPaused) {
      this.update(dt);
    }
    this.render();

    this.animationFrameId = requestAnimationFrame((t) => this.gameLoop(t));
  }

  // --- Update Simulation ---
  update(dt) {
    this.survivalTime += dt;

    // Stage Background Progression
    if (this.survivalTime < 60) {
      this.stage = 1; // Sunset Neon Range
    } else if (this.survivalTime < 120) {
      this.stage = 2; // Midnight Neo-Tokyo
    } else {
      this.stage = 3; // Cosmic Quantum Storm
    }

    // Power-Up Buff Timers
    if (this.slowmoTimer > 0) this.slowmoTimer = Math.max(0, this.slowmoTimer - dt);
    if (this.scatterTimer > 0) this.scatterTimer = Math.max(0, this.scatterTimer - dt);

    // Dynamic Speed & Spawn Interval Ramp
    // Time dilation factor when Slow-Mo is active
    const timeScale = (this.slowmoTimer > 0) ? 0.5 : 1.0;
    const effectiveDt = dt * timeScale;

    // Acceleration multiplier scaling indefinitely with survival time
    const speedMult = (1.0 + (this.survivalTime / 60.0) * 0.45) * timeScale;
    this.spawnInterval = Math.max(0.65, 2.2 - (this.survivalTime * 0.015));

    // Keyboard Aim Movement
    let kbActive = false;
    const kbSpeed = 480 * dt;
    if (this.keys.ArrowUp || this.keys.KeyW) { this.targetCrosshairY -= kbSpeed; kbActive = true; }
    if (this.keys.ArrowDown || this.keys.KeyS) { this.targetCrosshairY += kbSpeed; kbActive = true; }
    if (this.keys.ArrowLeft || this.keys.KeyA) { this.targetCrosshairX -= kbSpeed; kbActive = true; }
    if (this.keys.ArrowRight || this.keys.KeyD) { this.targetCrosshairX += kbSpeed; kbActive = true; }

    this.targetCrosshairX = Math.max(15, Math.min(this.canvas.width - 15, this.targetCrosshairX));
    this.targetCrosshairY = Math.max(15, Math.min(this.canvas.height - 15, this.targetCrosshairY));

    // Smooth Crosshair Interpolation ONLY when keyboard or gyro is steering (preserves crisp 1:1 desktop mouse aiming)
    if (kbActive || this.gyroEnabled) {
      this.crosshairX += (this.targetCrosshairX - this.crosshairX) * Math.min(1.0, 18.0 * dt);
      this.crosshairY += (this.targetCrosshairY - this.crosshairY) * Math.min(1.0, 18.0 * dt);
    }

    // Spawning Clays
    this.spawnTimer -= effectiveDt;
    if (this.spawnTimer <= 0) {
      this.spawnClayBatch();
      this.spawnTimer = this.spawnInterval;
    }

    // Update Clays with 2x Faster High-Velocity Skeet Trajectories
    const w = this.canvas.width;
    const h = this.canvas.height;
    const gravity = 380; // px / sec^2 scaled for 2x faster ballistic arcs

    for (let i = this.clays.length - 1; i >= 0; i--) {
      const c = this.clays[i];
      if (!c.trail) c.trail = [];
      c.trail.push({ x: c.x, y: c.y });
      if (c.trail.length > 7) c.trail.shift();
      c.vy += gravity * effectiveDt;
      c.x += c.vx * speedMult * effectiveDt;
      c.y += c.vy * speedMult * effectiveDt;
      c.rotation += c.rotSpeed * effectiveDt;
      c.age += dt;

      // Check if Clay Escaped (crossed fully to opposite side or fell below lower threshold)
      const hasEscaped = (c.age > 0.6) && (
                         (c.y > h + 45 && c.vy > 0) || 
                         (c.vx > 0 && c.x > w + 45) || 
                         (c.vx < 0 && c.x < -45));
      if (hasEscaped) {
        this.clays.splice(i, 1);
        // If an ordinary target clay escapes unhit -> Lose 1 Heart
        if (c.isTarget && !c.isHazard) {
          this.loseHeart('Target Escaped!');
        }
      }
    }

    // Update Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt; // gravity
      p.rotation += p.rotSpeed * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    // Update Floating Text Indicators
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    // Update Stacked Top Notifications (non-overlapping vertical slots)
    for (let i = this.notifications.length - 1; i >= 0; i--) {
      const n = this.notifications[i];
      n.life -= dt;
      if (n.life <= 0) this.notifications.splice(i, 1);
    }
    const startY = 26;
    const slotStep = 38;
    for (let idx = 0; idx < this.notifications.length; idx++) {
      const n = this.notifications[idx];
      const targetY = startY + idx * slotStep;
      if (n.y === null) n.y = targetY - 10;
      n.y += (targetY - n.y) * Math.min(1, 16 * dt);
    }

    // Update Muzzle Flashes
    for (let i = this.muzzleFlashes.length - 1; i >= 0; i--) {
      this.muzzleFlashes[i].life -= dt;
      if (this.muzzleFlashes[i].life <= 0) this.muzzleFlashes.splice(i, 1);
    }

    // Update Shot Tracers & Hitmarkers
    for (let i = this.shotTracers.length - 1; i >= 0; i--) {
      this.shotTracers[i].life -= dt;
      if (this.shotTracers[i].life <= 0) this.shotTracers.splice(i, 1);
    }
    for (let i = this.hitmarkers.length - 1; i >= 0; i--) {
      this.hitmarkers[i].life -= dt;
      if (this.hitmarkers[i].life <= 0) this.hitmarkers.splice(i, 1);
    }

    // Decay Crosshair Recoil, Screen Shake & Damage Flash
    this.crosshairRecoil = Math.max(0, (this.crosshairRecoil || 0) - 42 * dt);
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - 25 * dt);
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - 3 * dt);

    if (!this._hudTick || this._hudTick >= 6) {
      this._hudTick = 0;
      this.updateHUD();
    } else {
      this._hudTick++;
    }
  }

  // --- Spawning Target Clays (Strict Separation for Hazard Drones & Crossing Trajectories) ---
  spawnClayBatch() {
    const w = this.canvas.width;
    const h = this.canvas.height;
    sfx.playSkeetTrapLaunch();

    // Determine Spawn Pattern (Single, Double Cross, or Triple depending on survival time)
    let count = 1;
    if (this.survivalTime > 25 && Math.random() < 0.45) count = 2;
    if (this.survivalTime > 60 && Math.random() < 0.35) count = 3;

    // Check if any hazard drone is currently active on screen
    const activeHazard = this.clays.find(c => c.isHazard);

    // 1. Generate types for each item in the batch (Limit: Max 1 Hazard Drone per batch)
    const items = [];
    let hasHazardInBatch = false;

    for (let i = 0; i < count; i++) {
      const roll = Math.random();
      let type = 'STANDARD';
      let radius = 28;
      let color = '#00f0ff';
      let points = 100;
      let isHazard = false;
      let isTarget = true;

      // Allow at most 1 Hazard Drone per batch, and only if no active hazard is already flying
      if (!hasHazardInBatch && !activeHazard && roll < 0.22 && this.survivalTime > 25) {
        // 🟥 Glitch Hazard Drone (Avoid!)
        type = 'HAZARD';
        radius = 24;
        color = '#ff0055';
        points = -150;
        isHazard = true;
        hasHazardInBatch = true;
      } else if (roll < 0.08) {
        // ❤️ Nano-Med Drone (Restores 1 Heart)
        type = 'HEALTH';
        radius = 24;
        color = '#00ff66';
        points = 150;
      } else if (roll < 0.18) {
        // ⏱️ Chrono Freeze Drone (Slow-Mo 10s)
        type = 'SLOWMO';
        radius = 23;
        color = '#38bdf8';
        points = 200;
      } else if (roll < 0.28) {
        // 💥 Mega Scatter Blaster Core (10s Triple Blast)
        type = 'SCATTER';
        radius = 23;
        color = '#ffaa00';
        points = 200;
      } else if (roll < 0.40) {
        // 🟪 Quantum EMP Clay (Explodes nearby clays)
        type = 'EMP';
        radius = 25;
        color = '#c084fc';
        points = 500;
      } else if (roll < 0.55) {
        // 🟨 Hyper Golden Clay
        type = 'GOLDEN';
        radius = 20;
        color = '#ffd700';
        points = 250;
      }

      items.push({ type, radius, color, points, isHazard, isTarget });
    }

    // 2. Assign Launch Origins (CRITICAL: Skeet & Hazard Drone NEVER share the same launch site)
    const hazardSide = Math.random() > 0.5; // true = Left, false = Right
    const primaryNonHazardSide = Math.random() > 0.5;

    items.forEach((item, i) => {
      let fromLeft;
      if (hasHazardInBatch) {
        if (item.isHazard) {
          // Hazard Drone gets dedicated launch site
          fromLeft = hazardSide;
        } else {
          // Target skeets MUST launch from the OPPOSITE trap
          fromLeft = !hazardSide;
        }
      } else {
        // No hazard in batch: crossing doubles (Left vs Right) or staggered triples
        fromLeft = (i === 0) ? primaryNonHazardSide : (i === 1 ? !primaryNonHazardSide : (Math.random() > 0.5));
      }

      // Start near lower edges
      const startX = fromLeft ? -25 : (w + 25);
      const startY = h * (0.58 + Math.random() * 0.16) + (i * 12);

      // Target exits on the opposite side across the entire screen
      const endX = fromLeft ? (w + 35) : -35;

      // Flight Duration (Hazard drones have distinct pacing)
      const baseDuration = item.isHazard ? (1.75 + Math.random() * 0.35) : (1.60 + Math.random() * 0.35);
      const vx = (endX - startX) / baseDuration;

      // Apex Height: guaranteed to remain comfortably inside the visible upper half of the firing range
      const apexOffset = item.isHazard ? 30 : (i * 18);
      // Keep apex strictly between 24% and 36% from top so clays are easily targetable and never hit ceiling
      const apexY = Math.max(h * 0.22, h * (0.24 + Math.random() * 0.10) + apexOffset);
      const deltaY = Math.max(80, Math.min(h * 0.50, startY - apexY));

      // Initial upward vy normalized by currentSpeedMult:
      // In update(dt), c.y += c.vy * speedMult * dt, while c.vy += gravity * dt.
      // Therefore, the physical apex delta is: (c.vy^2 * speedMult) / (2 * gravity).
      // Dividing vy by sqrt(currentSpeedMult) perfectly stabilizes the apex height across Level 1, 2, and 3,
      // preventing clays from rocketing off-screen in high-speed stages while producing a sportier, flatter aerodynamic arc!
      const currentSpeedMult = Math.max(1.0, 1.0 + (this.survivalTime / 60.0) * 0.45);
      const gravityVal = 380;
      const rawVy = - Math.sqrt((2 * gravityVal * deltaY) / currentSpeedMult);
      // Defensively cap upward velocity so launch angle never exceeds 45 degrees
      const maxUpwardVy = 310;
      const vy = Math.max(-maxUpwardVy, rawVy);

      this.clays.push({
        type: item.type,
        x: startX,
        y: startY,
        vx,
        vy,
        radius: item.radius,
        color: item.color,
        points: item.points,
        isHazard: item.isHazard,
        isTarget: item.isTarget,
        rotation: 0,
        rotSpeed: (Math.random() - 0.5) * 8.0,
        age: 0,
        trail: []
      });
    });
  }

  // --- Firing Blaster ---
  fireShot() {
    if (this.state !== 'PLAYING' || this.isPaused) return;

    // Anti-Bot: Verify that a genuine trusted hardware input occurred recently (< 450ms)
    const timeSinceTrusted = Date.now() - (this._lastTrustedInputTime || 0);
    if (timeSinceTrusted > 450) {
      if (window.antiBot) {
        window.antiBot.reportSuspiciousActivity('Cyber Skeet', 'direct_function_call', { timeSinceTrusted });
      }
      return;
    }

    // Anti-Bot: Detect zero-jitter fixed-interval autoclicker macros
    if (window.antiBot && !window.antiBot.trackActionTiming()) {
      window.antiBot.reportSuspiciousActivity('Cyber Skeet', 'autoclicker_timing_detected');
      return;
    }

    this.shotsFired++;
    sfx.playToyBlasterShot();

    // Crosshair Recoil & Neon Laser Tracer(s)
    this.crosshairRecoil = this.scatterTimer > 0 ? 10 : 7;
    const tracerColor = this.scatterTimer > 0 ? '#ffaa00' : '#00f0ff';
    const originX = this.canvas.width / 2;
    const originY = this.canvas.height + 6;
    this.shotTracers.push({
      x1: originX, y1: originY,
      x2: this.crosshairX, y2: this.crosshairY,
      color: tracerColor,
      width: this.scatterTimer > 0 ? 4.2 : 2.8,
      life: 0.11,
      maxLife: 0.11
    });
    if (this.scatterTimer > 0) {
      for (const offset of [-20, 20]) {
        this.shotTracers.push({
          x1: originX, y1: originY,
          x2: this.crosshairX + offset, y2: this.crosshairY - 6,
          color: '#ffaa00',
          width: 2.2,
          life: 0.1,
          maxLife: 0.1
        });
      }
    }

    // Muzzle Flash Effect
    this.muzzleFlashes.push({
      x: this.crosshairX,
      y: this.crosshairY,
      radius: this.scatterTimer > 0 ? 32 : 22,
      color: tracerColor,
      life: 0.08
    });

    let hitAny = false;
    const shotRadius = (this.scatterTimer > 0) ? 54 : 26;

    // Check Shot Hits against Clays (collects all intersecting clays)
    const hits = [];
    for (let i = this.clays.length - 1; i >= 0; i--) {
      const c = this.clays[i];
      const dist = Math.hypot(c.x - this.crosshairX, c.y - this.crosshairY);

      if (dist <= c.radius + shotRadius) {
        hits.push(c);
      }
    }

    if (hits.length > 0) {
      hitAny = true;
      let hmColor = '#00f0ff';
      if (hits.every(h => h.isHazard)) hmColor = '#ff0055';
      else if (hits.some(h => h.type === 'GOLDEN')) hmColor = '#ffd700';
      else if (hits.some(h => h.type === 'HEALTH')) hmColor = '#00ff66';
      else if (hits.some(h => h.type === 'EMP')) hmColor = '#c084fc';
      else if (hits.some(h => h.type === 'SCATTER')) hmColor = '#ffaa00';
      else if (hits.some(h => h.type === 'SLOWMO')) hmColor = '#38bdf8';
      this.hitmarkers.push({
        x: this.crosshairX,
        y: this.crosshairY,
        color: hmColor,
        life: 0.18,
        maxLife: 0.18
      });

      // Shatter all intersecting clays (allows clean simultaneous kills on crossing doubles!)
      for (const clay of hits) {
        const currentIndex = this.clays.indexOf(clay);
        if (currentIndex !== -1) {
          this.handleClayHit(clay, currentIndex);
        }
      }
    }

    if (!hitAny) {
      // Missed shot: Reset combo streak
      if (this.consecutiveHits > 0) {
        this.consecutiveHits = 0;
        this.comboMultiplier = 1;
        this.addNotification('STREAK LOST!', '#ff4444', 'streak_lost');
      }
    }
  }

  // --- Clay Hit Resolution ---
  handleClayHit(clay, index) {
    this.clays.splice(index, 1);
    this.claysHit++;

    // 1. Hazard Drone Hit -> Lose Heart & Penalize
    if (clay.isHazard) {
      this.loseHeart('HAZARD HIT! 💥');
      this.score = Math.max(0, this.score + clay.points);
      this.addFloatingText(`${clay.points} PTS`, clay.x, clay.y - 20, '#ff0055', 1.1);
      this.createClayDebris(clay, '#ff0055');
      return;
    }

    // 2. Advance Combo Streak (+1x per 3 consecutive hits, up to 10x)
    this.consecutiveHits++;
    const oldMult = this.comboMultiplier;
    this.comboMultiplier = Math.min(10, 1 + Math.floor(this.consecutiveHits / 3));
    if (this.comboMultiplier > this.highestCombo) this.highestCombo = this.comboMultiplier;

    if (this.comboMultiplier > oldMult) {
      sfx.playComboChime(this.comboMultiplier);
      this.addNotification(`🔥 COMBO ${this.comboMultiplier}x!`, '#ffd700', 'combo');
    }

    // 3. Award Points with Multiplier
    const earnedPoints = clay.points * this.comboMultiplier;
    this.score += earnedPoints;
    sfx.playClayShatter(clay.type !== 'STANDARD');

    // 4. Power-Up & Special Clay Effects
    if (clay.type === 'HEALTH') {
      if (this.lives < this.maxLives) {
        this.lives++;
        sfx.playHeartGain();
        this.addNotification('❤️ +1 HEART!', '#00ff66', 'health');
        this.addFloatingText(`+${earnedPoints}`, clay.x, clay.y - 20, '#00ff66');
      } else {
        this.score += 300;
        this.addNotification('❤️ FULL HP • +300 BONUS!', '#00ff66', 'health_full');
        this.addFloatingText(`+${earnedPoints + 300}`, clay.x, clay.y - 20, '#00ff66');
      }
    } else if (clay.type === 'SLOWMO') {
      this.slowmoTimer = 10.0;
      sfx.playPowerupSlowmo();
      this.addNotification('⏱️ CHRONO FREEZE (10s)!', '#38bdf8', 'slowmo');
      this.addFloatingText(`+${earnedPoints}`, clay.x, clay.y - 20, '#38bdf8');
    } else if (clay.type === 'SCATTER') {
      this.scatterTimer = 10.0;
      sfx.playPowerupScatter();
      this.addNotification('💥 SCATTER BLASTER (10s)!', '#ffaa00', 'scatter');
      this.addFloatingText(`+${earnedPoints}`, clay.x, clay.y - 20, '#ffaa00');
    } else if (clay.type === 'EMP') {
      this.triggerEmpExplosion(clay.x, clay.y);
      this.addNotification('⚡ EMP SHOCKWAVE!', '#c084fc', 'emp');
      this.addFloatingText(`+${earnedPoints}`, clay.x, clay.y - 20, '#c084fc', 1.15);
    } else if (clay.type === 'GOLDEN') {
      if (Math.random() < 0.35) {
        this.bonusTokens++;
        this.addNotification('🪙 +5 PGT BONUS TOKEN!', '#ffd700', 'bonus_token');
        this.addFloatingText(`+${earnedPoints}`, clay.x, clay.y - 20, '#ffd700', 1.15);
      } else {
        this.addFloatingText(`+${earnedPoints}`, clay.x, clay.y - 20, '#ffd700', 1.15);
      }
    } else {
      this.addFloatingText(`+${earnedPoints}`, clay.x, clay.y - 20, '#00f0ff');
    }

    // 5. Shatter Physics Particle Explosion
    this.createClayDebris(clay, clay.color);

    // 6. Season 2 Quantum Relic Drop Check (1 per session)
    if ((this.sessionRelicsDroppedCount || 0) < 1) {
      const relicMult = (typeof window.getRelicSpawnMultiplier === 'function') ? window.getRelicSpawnMultiplier() : 1.0;
      if (Math.random() < 0.008 * relicMult) {
        this.sessionRelicsDroppedCount = 1;
        if (typeof window.triggerRelicCelebration === 'function') {
          window.triggerRelicCelebration({
            id: 'relic_skeet_clay',
            name: 'Clay Skeet',
            rarity: 'rare',
            season: 2,
            gameName: 'Cyber Skeet',
            image: 'metadata/images/relics/relic_skeet_clay.jpg',
            sessionId: this.sessionId
          });
        }
      }
    }
  }

  // --- EMP Chain Reaction ---
  triggerEmpExplosion(x, y) {
    this.screenShake = 12;
    const empRadius = 180;

    // Shockwave particle ring
    for (let i = 0; i < 30; i++) {
      const angle = (i / 30) * Math.PI * 2;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * 320,
        vy: Math.sin(angle) * 320,
        radius: 3.5,
        color: '#c084fc',
        life: 0.45,
        maxLife: 0.45,
        rotation: 0,
        rotSpeed: 0
      });
    }

    // Shatter all clays in EMP radius
    for (let i = this.clays.length - 1; i >= 0; i--) {
      const c = this.clays[i];
      const dist = Math.hypot(c.x - x, c.y - y);
      if (dist <= empRadius) {
        this.clays.splice(i, 1);
        this.claysHit++;
        this.score += (c.isHazard ? 50 : c.points) * this.comboMultiplier;
        this.createClayDebris(c, c.color);
      }
    }
  }

  // --- Shatter Particle Debris ---
  createClayDebris(clay, color) {
    const fragmentCount = 18;
    for (let i = 0; i < fragmentCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 80 + Math.random() * 220;
      this.particles.push({
        x: clay.x,
        y: clay.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        radius: 2.5 + Math.random() * 4.5,
        color: color,
        life: 0.5 + Math.random() * 0.4,
        maxLife: 0.9,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 12.0
      });
    }
  }

  // --- Heart Loss & Game Over ---
  loseHeart(reason = '') {
    if (this.state !== 'PLAYING') return;
    this.lives = Math.max(0, this.lives - 1);
    this.consecutiveHits = 0;
    this.comboMultiplier = 1;
    this.damageFlash = 0.35;
    this.screenShake = 10;
    sfx.playHeartLost();

    if (reason) {
      this.addNotification(`💔 ${reason}`, '#ff4444', `heart:${reason}`);
    }

    if (this.lives <= 0) {
      this.gameOver();
    }
  }

  addNotification(text, color = '#ffffff', key = null) {
    if (key === 'combo') {
      const existingCombo = this.notifications.find(n => n.key === 'combo');
      if (existingCombo) {
        existingCombo.text = text;
        existingCombo.baseText = text;
        existingCombo.color = color;
        existingCombo.life = existingCombo.maxLife;
        existingCombo.count = 1;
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
      life: 1.75,
      maxLife: 1.75,
      y: null
    });

    if (this.notifications.length > 4) {
      this.notifications.shift();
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

  renderNotifications(ctx, w) {
    if (!this.notifications || this.notifications.length === 0) return;

    ctx.save();
    ctx.font = `800 20px 'Space Grotesk', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < this.notifications.length; i++) {
      const n = this.notifications[i];
      const elapsed = n.maxLife - n.life;
      const alpha = Math.max(0, Math.min(1, elapsed / 0.12, n.life / 0.35));
      if (alpha <= 0) continue;

      const tw = ctx.measureText(n.text).width;
      const pillW = Math.min(w - 32, tw + 34);
      const pillH = 32;
      const px = (w - pillW) / 2;
      const cy = n.y !== null ? n.y : (26 + i * 38);
      const py = cy - pillH / 2;

      ctx.save();
      ctx.globalAlpha = alpha;

      this.drawRoundedRect(ctx, px, py, pillW, pillH, pillH / 2);
      ctx.fillStyle = 'rgba(6, 10, 20, 0.88)';
      ctx.fill();
      ctx.lineWidth = 1.75;
      ctx.strokeStyle = n.color;
      ctx.shadowColor = n.color;
      ctx.shadowBlur = 10;
      ctx.stroke();

      ctx.shadowBlur = 4;
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, w / 2, cy + 0.5);

      ctx.restore();
    }

    ctx.restore();
  }

  addFloatingText(text, x, y, color = '#fff', scale = 1.0) {
    const fontSize = Math.round(24 * scale);
    let textWidth = text.length * fontSize * 0.6;
    if (this.ctx) {
      this.ctx.save();
      this.ctx.font = `800 ${fontSize}px 'Space Grotesk', sans-serif`;
      textWidth = this.ctx.measureText(text).width;
      this.ctx.restore();
    }

    const halfW = textWidth / 2 + 16;
    const clampedX = Math.max(halfW, Math.min(this.canvas.width - halfW, x));
    let clampedY = Math.max(58, Math.min(this.canvas.height - 28, y));

    for (let iter = 0; iter < 8; iter++) {
      let collided = null;
      for (let i = 0; i < this.floatingTexts.length; i++) {
        const ft = this.floatingTexts[i];
        const minDX = ((ft.width || 60) + textWidth) * 0.5 + 12;
        const minDY = Math.max(ft.fontSize || 24, fontSize) + 8;
        if (Math.abs(ft.x - clampedX) < minDX && Math.abs(ft.y - clampedY) < minDY) {
          collided = ft;
          break;
        }
      }
      if (!collided) break;
      const step = Math.max(collided.fontSize || 24, fontSize) + 10;
      if (clampedY - step >= 58) {
        clampedY -= step;
      } else {
        clampedY += step;
      }
      clampedY = Math.max(44, Math.min(this.canvas.height - 24, clampedY));
    }

    this.floatingTexts.push({
      text,
      x: clampedX,
      y: clampedY,
      vy: -45,
      color,
      scale,
      fontSize,
      width: textWidth,
      life: 1.1,
      maxLife: 1.1
    });
  }

  // --- Game Over & Payout ---
  async gameOver() {
    if (this.state !== 'PLAYING') return;
    this.state = 'GAMEOVER';
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    const multis = (window.appState && typeof window.appState.getMultipliers === 'function') ? window.appState.getMultipliers() : null;
    const nftPct = multis ? (multis.nftGameMultiplier || 0) : 0;
    const nftMult = 1 + (nftPct / 100);
    const isVip = (window.appState && typeof window.appState.isVipActive === 'function') && window.appState.isVipActive();
    const vipLevel = (window.appState && typeof window.appState.getVipLevel === 'function') ? window.appState.getVipLevel() : (isVip ? 2 : 0);
    const vipMult = isVip ? (vipLevel >= 2 ? 2.0 : 1.5) : 1.0;
    const isAmb = (window.appState && window.appState.state && window.appState.state.isAmbassador);
    const ambMult = isAmb ? 2.0 : 1.0;
    const relicMult = (multis && (multis.isApexUnlocked || multis.isSeason1ApexUnlocked)) ? 1.5 : 1.0;
    const featuredMult = (typeof window.getFeaturedMultiplierForGame === 'function') ? window.getFeaturedMultiplierForGame('skeet') : 1.0;
    const playerMult = nftMult * vipMult * ambMult * relicMult * featuredMult;

    const cleanScore = Math.floor(this.score);

    // Hard 500k pts score ceiling check
    if (cleanScore > 500000) {
      if (window.antiBot && typeof window.antiBot.reportSuspiciousActivity === 'function') {
        window.antiBot.reportSuspiciousActivity('Cyber Skeet', 'score_limit_500k_exceeded', { score: cleanScore });
      }
      if (window.endArcadeSession && this.sessionId) {
        window.endArcadeSession(this.sessionId, cleanScore, this.claysHit, Math.min(this.bonusTokens || 0, 20), nftMult).catch(() => {});
      }
      const gameOverOverlay = document.getElementById('skeet-overlay-gameover');
      const finalScoreEl = document.getElementById('skeet-res-score');
      const finalPgtEl = document.getElementById('skeet-res-payout');
      const multBreakdownEl = document.getElementById('skeet-mult-breakdown');
      const highscoreText = document.getElementById('skeet-highscore-text');

      if (finalScoreEl) finalScoreEl.innerText = cleanScore.toLocaleString();
      if (finalPgtEl) finalPgtEl.innerHTML = `<span style="color:var(--color-danger);">+0.00 PGT (Limit Exceeded)</span>`;
      if (multBreakdownEl) multBreakdownEl.innerHTML = `<span style="color:var(--color-danger); font-weight:700;">⚠️ Maximum Score Limit (500,000) Exceeded</span>`;
      if (highscoreText) highscoreText.style.display = 'none';
      window.lastArcadeResult = { game: 'Cyber Skeet', title: 'Cyber Skeet', score: cleanScore, pgt: 0 };
      if (gameOverOverlay) {
        gameOverOverlay.classList.remove('hidden');
        gameOverOverlay.style.display = 'flex';
      }
      return;
    }

    const globalEarnMult = (window.appState && window.appState.state && window.appState.state.globalEarnMultiplier !== undefined) ? Number(window.appState.state.globalEarnMultiplier) : 1.0;
    // Strict 125.00 PGT Base Cap for high-scoring Cyber Skeet
    const rawBase = Math.min(62.50, (((cleanScore / 2000.0) + (this.claysHit * 0.05)) * 0.50) * globalEarnMult);
    // Strict 100.00 PGT Bonus Token Cap
    const tokenPgt = Math.min((this.bonusTokens || 0) * 5.0, 100.0);
    const calculatedPgt = parseFloat((rawBase * playerMult).toFixed(2));
    // Strict 1500.00 PGT Catastrophe Cap
    const finalPgt = cleanScore > 0 ? Math.min(1500.0, Math.max(0.01, parseFloat((calculatedPgt + tokenPgt).toFixed(2)))) : 0;

    let isNewHigh = (window.appState && cleanScore > (window.appState.state.skeetHighScore || 0));
    const isPlayerConnected = (window.appState && typeof window.appState.isPlayerConnected === 'function') ? window.appState.isPlayerConnected() : false;
    let verifiedPgt = this.sessionId ? finalPgt : (isPlayerConnected ? 0.0 : finalPgt);

    // Complete Server-Verified Session Payout
    let limitReached = false;
    let isHarvestDisabled = false;
    let serverTokenPgt = tokenPgt;
    if (window.endArcadeSession && this.sessionId) {
      try {
        const res = await window.endArcadeSession(this.sessionId, cleanScore, this.claysHit, Math.min(this.bonusTokens || 0, 20), nftMult);
        if (res && (res.payout !== undefined || res.payout_pgt !== undefined || res.success)) {
          const serverPayout = parseFloat(res.payout !== undefined ? res.payout : (res.payout_pgt !== undefined ? res.payout_pgt : 0));
          if (res.bonus_token_pgt !== undefined) {
            serverTokenPgt = parseFloat(res.bonus_token_pgt);
          }
          if (res.harvest_enabled === false) {
            isHarvestDisabled = true;
            verifiedPgt = 0.0;
          } else {
            // Authoritative server-verified payout (strictly bounded by 125 base & 1,000 total)
            verifiedPgt = serverPayout >= 0 ? serverPayout : finalPgt;
          }
          if (res.is_new_high) isNewHigh = true;
          if (res.daily_limit_reached || res.limit_reached) limitReached = true;
        } else if (res && (res.daily_limit_reached || res.limit_reached || (res.error && res.error.includes('limit')))) {
          limitReached = true;
          verifiedPgt = 0.0;
        }
      } catch (err) {
        console.warn('[CyberSkeet] endArcadeSession exception:', err);
      }
    }

    if (isNewHigh && window.appState) {
      window.appState.update({
        skeetHighScore: cleanScore,
        alltimeSkeetHighScore: Math.max(window.appState.state.alltimeSkeetHighScore || 0, cleanScore)
      });
      if (typeof triggerConfetti === 'function') triggerConfetti();
    }

    // Submit High Score to Database
    if (window.submitArcadeHighScore && cleanScore > 0) {
      window.submitArcadeHighScore('skeet', cleanScore);
    }

    if (window.trackQuestProgress) {
      window.trackQuestProgress('arcade', 1);
    }

    window.lastArcadeResult = {
      game: 'Cyber Skeet',
      title: 'Cyber Skeet',
      score: cleanScore,
      pgt: isPlayerConnected ? verifiedPgt : 0
    };

    // Render Game Over Overlay
    const startOverlay = document.getElementById('skeet-overlay-start');
    const gameOverOverlay = document.getElementById('skeet-overlay-gameover');
    const finalScoreEl = document.getElementById('skeet-res-score');
    const finalAccEl = document.getElementById('skeet-res-accuracy');
    const finalComboEl = document.getElementById('skeet-res-combo');
    const finalPgtEl = document.getElementById('skeet-res-payout');
    const multBreakdownEl = document.getElementById('skeet-mult-breakdown');
    const highscoreText = document.getElementById('skeet-highscore-text');
    const limitBox = document.getElementById('skeet-limit-warning');

    const accuracy = this.shotsFired > 0 ? Math.round((this.claysHit / this.shotsFired) * 100) : 0;
    const gamePgt = Math.max(0, verifiedPgt - serverTokenPgt);
    const verifiedBase = (playerMult > 0 && verifiedPgt > 0) ? (gamePgt / playerMult) : rawBase;
    const maxPlays = (window.appState && window.appState.state && window.appState.state.maxDailyPlaysPerGame) ? window.appState.state.maxDailyPlaysPerGame : 25;
    
    let payoutDisplay = `+${verifiedPgt.toFixed(2)} PGT`;
    if (isHarvestDisabled) {
      payoutDisplay = `+0.00 PGT <span style="display:block; color:var(--color-danger); font-size:0.75rem; margin-top:2px;">🚫 In-Game Harvest Paused by Admin</span>`;
    } else if (limitReached) {
      payoutDisplay = `+0.00 PGT <span style="display:block; color:var(--color-warning); font-size:0.75rem; margin-top:2px;">⚠️ Daily Limit (${maxPlays}/${maxPlays} plays) • Rewards Paused</span>`;
    } else if (isPlayerConnected && !this.sessionId && cleanScore > 0) {
      payoutDisplay = `+0.00 PGT <span style="display:block; color:var(--color-warning); font-size:0.75rem; margin-top:2px;">⚠️ Session Not Verified • Rewards Paused</span>`;
    } else if (!isPlayerConnected) {
      payoutDisplay = (window.getGuestPayoutCtaHtml)
        ? window.getGuestPayoutCtaHtml(verifiedPgt)
        : `<span style="color:var(--text-dim); font-size:1.1rem;">Sign in to Earn PGT</span>`;
    } else if (serverTokenPgt > 0 && verifiedPgt > 0) {
      payoutDisplay = `+${gamePgt.toFixed(2)} PGT <span style="color:var(--color-warning); font-size:0.9em; font-weight:700;">+ ${serverTokenPgt.toFixed(0)} PGT Bonus</span>`;
    }

    if (finalScoreEl) finalScoreEl.innerText = cleanScore.toLocaleString();
    if (finalAccEl) finalAccEl.innerText = `${accuracy}% (${this.claysHit}/${this.shotsFired})`;
    if (finalComboEl) finalComboEl.innerText = `${this.highestCombo}x Multiplier`;
    if (finalPgtEl) finalPgtEl.innerHTML = payoutDisplay;

    const vipBadgeStr = (isVip ? (vipLevel >= 2 ? ' 🔥 <span style="color:var(--color-warning); font-size:0.8rem;">(Gold VIP 2.0x)</span>' : ' 🥈 <span style="color:#c0c0c0; font-size:0.8rem;">(Silver VIP 1.5x)</span>') : '') +
      (isAmb ? ' 🎖️ <span style="color:var(--color-warning); font-size:0.8rem;">(Ambassador 2.0x)</span>' : '') +
      ((multis && (multis.isApexUnlocked || multis.isSeason1ApexUnlocked)) ? ' 🏺 <span style="color:#ffd700; font-size:0.8rem;">(Relics 1.5x)</span>' : '') +
      (featuredMult > 1.0 ? ' ⭐ <span style="color:#00ff88; font-size:0.8rem;">(Featured +10%)</span>' : '');
    if (multBreakdownEl) {
      multBreakdownEl.innerHTML = `Base: ${verifiedBase.toFixed(2)} PGT • Multiplier: <strong style="color:var(--color-secondary);">${playerMult.toFixed(2)}x</strong> (${nftPct}% NFT${vipBadgeStr})`;
    }

    if (highscoreText) {
      highscoreText.style.display = isNewHigh ? 'block' : 'none';
    }

    if (limitBox) {
      if (isPlayerConnected && limitReached) {
        limitBox.style.display = 'block';
        limitBox.innerText = `⚠️ Daily Limit (${maxPlays}/${maxPlays} plays) • Rewards Paused`;
      } else if (isPlayerConnected && !this.sessionId && cleanScore > 0) {
        limitBox.style.display = 'block';
        limitBox.innerText = `⚠️ Session Not Verified • Rewards Paused`;
      } else {
        limitBox.style.display = 'none';
      }
    }

    if (startOverlay) startOverlay.style.display = 'none';
    if (gameOverOverlay) gameOverOverlay.style.display = 'flex';

    // Restore browser touch & scroll behavior
    try {
      document.body.style.touchAction = '';
      document.body.style.userSelect = '';
      if (document.documentElement) document.documentElement.style.touchAction = '';
    } catch (e) {}

    if (window.appState && window.appState.addActivity) {
      window.appState.addActivity('You', `shattered ${this.claysHit} target clays in Cyber Skeet (${cleanScore.toLocaleString()} pts)`, `+${verifiedPgt.toFixed(2)} PGT`);
    }

    if (isPlayerConnected && typeof window.sendDiscordEarnAnnouncement === 'function') {
      window.sendDiscordEarnAnnouncement('Cyber Skeet', cleanScore, verifiedPgt);
    } else if (isPlayerConnected && typeof window.sendDiscordHighScore === 'function') {
      window.sendDiscordHighScore('Cyber Skeet', cleanScore, verifiedPgt);
    }
  }

  stop() {
    this.state = 'IDLE';
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    const startOverlay = document.getElementById('skeet-overlay-start');
    const gameOverOverlay = document.getElementById('skeet-overlay-gameover');
    const panel = document.getElementById('panel-game-skeet');
    const hudEl = document.getElementById('skeet-hud');
    const touchpadEl = document.getElementById('skeet-touchpad');
    const isSkeetActive = panel && panel.style.display !== 'none';
    if (startOverlay) startOverlay.style.display = isSkeetActive ? 'flex' : 'none';
    if (gameOverOverlay) gameOverOverlay.style.display = 'none';
    if (hudEl) hudEl.style.display = isSkeetActive ? 'flex' : 'none';
    if (touchpadEl) touchpadEl.style.display = isSkeetActive ? 'flex' : 'none';

    // Restore browser touch & scroll behavior
    try {
      document.body.style.touchAction = '';
      document.body.style.userSelect = '';
      if (document.documentElement) document.documentElement.style.touchAction = '';
    } catch (e) {}
  }

  // --- HUD Rendering (Cached DOM refs + dirty checks) ---
  updateHUD() {
    if (!this._heartsEl) this._heartsEl = document.getElementById('skeet-hud-hearts');
    if (this._heartsEl && this._lastLives !== this.lives) {
      this._lastLives = this.lives;
      let heartsStr = '';
      for (let i = 0; i < this.maxLives; i++) {
        heartsStr += (i < this.lives) ? '❤️ ' : '🖤 ';
      }
      this._heartsEl.innerText = heartsStr.trim();
    }

    // Score & Multiplier
    if (!this._scoreEl) this._scoreEl = document.getElementById('skeet-hud-score');
    const scoreFloor = Math.floor(this.score);
    if (this._scoreEl && this._lastScore !== scoreFloor) {
      this._lastScore = scoreFloor;
      this._scoreEl.innerText = scoreFloor.toLocaleString();
    }

    if (!this._comboEl) this._comboEl = document.getElementById('skeet-hud-combo');
    if (this._comboEl && this._lastCombo !== this.comboMultiplier) {
      this._lastCombo = this.comboMultiplier;
      this._comboEl.innerText = `${this.comboMultiplier}x COMBO`;
      this._comboEl.style.color = this.comboMultiplier >= 7 ? '#ff0055' : (this.comboMultiplier >= 4 ? '#ffaa00' : '#00f0ff');
    }

    // Buff Badges
    if (!this._buffEl) this._buffEl = document.getElementById('skeet-hud-buffs');
    if (this._buffEl) {
      const slowSec = this.slowmoTimer > 0 ? Math.ceil(this.slowmoTimer) : 0;
      const scatSec = this.scatterTimer > 0 ? Math.ceil(this.scatterTimer) : 0;
      const buffKey = `${slowSec}:${scatSec}`;
      if (this._lastBuffKey !== buffKey) {
        this._lastBuffKey = buffKey;
        let buffs = [];
        if (slowSec > 0) buffs.push(`⏱️ SLOW-MO ${slowSec}s`);
        if (scatSec > 0) buffs.push(`💥 SCATTER ${scatSec}s`);
        this._buffEl.innerHTML = buffs.map(b => `<span style="background:rgba(0,240,255,0.2); border:1px solid #00f0ff; padding:3px 10px; border-radius:10px; font-size:0.85rem; font-weight:800; color:#00f0ff;">${b}</span>`).join(' ');
      }
    }
  }

  // --- Canvas Rendering Pipeline ---
  render() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.save();

    // Apply Screen Shake
    if (this.screenShake > 0) {
      const sx = (Math.random() - 0.5) * this.screenShake;
      const sy = (Math.random() - 0.5) * this.screenShake;
      ctx.translate(sx, sy);
    }

    // 1. Draw 3 Dynamic Stage Backgrounds
    this.renderStageBackground(ctx, w, h);

    // 2. Draw Clays (with tapered motion trails behind them)
    this.clays.forEach(clay => {
      this.renderClayTrail(ctx, clay);
      this.renderClay(ctx, clay);
    });

    // 3. Draw Neon Shot Tracers
    this.shotTracers.forEach(tr => {
      const alpha = Math.max(0, tr.life / tr.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tr.x1, tr.y1);
      ctx.lineTo(tr.x2, tr.y2);
      ctx.strokeStyle = tr.color;
      ctx.shadowColor = tr.color;
      ctx.shadowBlur = 12;
      ctx.lineWidth = tr.width;
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.shadowBlur = 0;
      ctx.lineWidth = tr.width * 0.42;
      ctx.stroke();
      ctx.restore();
    });

    // 4. Draw Muzzle Flashes
    this.muzzleFlashes.forEach(mf => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(mf.x, mf.y, mf.radius, 0, Math.PI * 2);
      ctx.fillStyle = mf.color;
      ctx.shadowColor = mf.color;
      ctx.shadowBlur = 20;
      ctx.globalAlpha = mf.life / 0.08;
      ctx.fill();
      ctx.restore();
    });

    // 5. Draw Particles
    this.particles.forEach(p => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillRect(-p.radius, -p.radius, p.radius * 2, p.radius * 2);
      ctx.restore();
    });

    // 6. Draw Crosshair
    this.renderCrosshair(ctx);

    // 6b. Draw Hitmarker Flashes
    this.hitmarkers.forEach(hm => {
      const progress = 1 - (hm.life / hm.maxLife);
      const alpha = Math.max(0, hm.life / hm.maxLife);
      const inner = 6 + progress * 4;
      const outer = 15 + progress * 7;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = hm.color;
      ctx.shadowColor = hm.color;
      ctx.shadowBlur = 8;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hm.x - outer, hm.y - outer); ctx.lineTo(hm.x - inner, hm.y - inner);
      ctx.moveTo(hm.x + outer, hm.y - outer); ctx.lineTo(hm.x + inner, hm.y - inner);
      ctx.moveTo(hm.x - outer, hm.y + outer); ctx.lineTo(hm.x - inner, hm.y + inner);
      ctx.moveTo(hm.x + outer, hm.y + outer); ctx.lineTo(hm.x + inner, hm.y + inner);
      ctx.stroke();
      ctx.restore();
    });

    // 6. Draw Floating Text (high-contrast outlined score popups)
    this.floatingTexts.forEach(ft => {
      ctx.save();
      ctx.font = `800 ${ft.fontSize || Math.round(24 * ft.scale)}px 'Space Grotesk', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / (ft.maxLife * 0.45)));
      ctx.lineWidth = 4.5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(4, 8, 18, 0.92)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.shadowColor = ft.color;
      ctx.shadowBlur = 6;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });

    // 7. Draw Stacked Top Notification Banners
    this.renderNotifications(ctx, w);

    // 8. Damage Flash Overlay
    if (this.damageFlash > 0) {
      ctx.fillStyle = `rgba(255, 0, 85, ${Math.min(0.45, this.damageFlash)})`;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  // --- Stage Background Renderer ---
  renderStageBackground(ctx, w, h) {
    if (this.stage === 1) {
      // Stage 1: Sunset Neon Firing Range (Magenta/Purple Horizon)
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#130424');
      grad.addColorStop(0.55, '#4a0e4e');
      grad.addColorStop(0.85, '#8b1e68');
      grad.addColorStop(1, '#ff5500');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Glowing Synthwave Sun
      ctx.save();
      const sunGrad = ctx.createRadialGradient(w/2, h*0.75, 10, w/2, h*0.75, 90);
      sunGrad.addColorStop(0, '#fffb00');
      sunGrad.addColorStop(0.5, '#ff0077');
      sunGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(w/2, h*0.75, 90, Math.PI, 0);
      ctx.fill();
      ctx.restore();

    } else if (this.stage === 2) {
      // Stage 2: Midnight Neo-Tokyo (Deep Electric Blue & Auroras)
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#030712');
      grad.addColorStop(0.5, '#0c1a30');
      grad.addColorStop(0.85, '#023e8a');
      grad.addColorStop(1, '#00f0ff');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Distant Neon Grid Lines
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.15)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, h * 0.65);
        ctx.lineTo(x * 1.4 - w * 0.2, h);
        ctx.stroke();
      }
      ctx.restore();

    } else {
      // Stage 3: Cosmic Quantum Storm (Nebula Crimson & Lightning)
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#000000');
      grad.addColorStop(0.4, '#2e0854');
      grad.addColorStop(0.8, '#581c87');
      grad.addColorStop(1, '#be185d');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Cosmic Dust Stars
      ctx.save();
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 20; i++) {
        const sx = (Math.sin(i * 99 + this.survivalTime * 0.2) * 0.5 + 0.5) * w;
        const sy = (Math.cos(i * 33 + this.survivalTime * 0.3) * 0.5 + 0.5) * (h * 0.7);
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.restore();
    }

    // Subtle Firing Range Horizon Line (Clean, seamless sky gradient)
    ctx.save();
    ctx.strokeStyle = (this.stage === 1) ? 'rgba(255, 85, 0, 0.6)' : (this.stage === 2 ? 'rgba(0, 240, 255, 0.6)' : 'rgba(236, 72, 153, 0.6)');
    ctx.lineWidth = 2;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.92);
    ctx.lineTo(w, h * 0.92);
    ctx.stroke();
    ctx.restore();
  }

  // --- Clay Motion Trail Renderer ---
  renderClayTrail(ctx, c) {
    if (!c.trail || c.trail.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = c.color;
    const len = c.trail.length;
    const baseWidth = c.type === 'GOLDEN' ? 8 : 6;
    for (let i = 0; i < len; i++) {
      const p1 = c.trail[i];
      const p2 = (i === len - 1) ? { x: c.x, y: c.y } : c.trail[i + 1];
      const t = (i + 1) / len;
      ctx.globalAlpha = t * 0.42;
      ctx.lineWidth = Math.max(1.5, t * baseWidth);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- Target Clay Renderer (Flat Side-View Aerodynamic Saucer) ---
  renderClay(ctx, c) {
    // 1. If it's a Hazard Drone, render distinct spiked danger mine
    if (c.isHazard || c.type === 'HAZARD') {
      this.renderHazardDrone(ctx, c);
      return;
    }

    ctx.save();
    ctx.translate(c.x, c.y);

    // Aerodynamic flight tilt: aligns flat disc with ballistic trajectory curve
    const flightAngle = Math.atan2(c.vy * 0.35, c.vx);
    ctx.rotate(flightAngle);

    ctx.shadowColor = c.color;
    ctx.shadowBlur = 14;

    const rx = c.radius;
    const ry = c.radius * 0.22; // Sleek flat side-view profile

    // 1. Under-Rim 3D Shading Depth
    ctx.beginPath();
    ctx.ellipse(0, 2.2, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fill();

    // 2. Main Aerodynamic Saucer Disc Body
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = c.color;
    ctx.fill();

    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // 3. Inner Ridge & Cyber Grooves
    ctx.beginPath();
    ctx.ellipse(0, -0.6, rx * 0.68, ry * 0.55, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = c.color;
    ctx.stroke();

    // 4. Center Core Glow Dome
    ctx.beginPath();
    ctx.ellipse(0, -1.2, rx * 0.32, ry * 0.45, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.restore();

    // 5. Upright Floating Badges for Special Clays & Sparkle Glint for Golden Clays
    const specialIcons = {
      HEALTH: '❤️',
      SLOWMO: '⏱️',
      SCATTER: '💥',
      EMP: '⚡'
    };
    const icon = specialIcons[c.type];
    if (icon) {
      const bx = c.x;
      const by = c.y - c.radius * 0.68;
      ctx.save();
      ctx.beginPath();
      ctx.arc(bx, by, 12, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(6, 10, 20, 0.86)';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = c.color;
      ctx.shadowColor = c.color;
      ctx.shadowBlur = 8;
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(icon, bx, by + 0.5);
      ctx.restore();
    } else if (c.type === 'GOLDEN') {
      const sx = c.x + Math.cos(c.age * 5.5) * (c.radius * 0.45);
      const sy = c.y - c.radius * 0.5;
      const arm = 6 + Math.sin(c.age * 11) * 2.5;
      const waist = arm * 0.28;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.fillStyle = '#fff9d6';
      ctx.shadowColor = '#ffd700';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(0, -arm);
      ctx.lineTo(waist, -waist);
      ctx.lineTo(arm, 0);
      ctx.lineTo(waist, waist);
      ctx.lineTo(0, arm);
      ctx.lineTo(-waist, waist);
      ctx.lineTo(-arm, 0);
      ctx.lineTo(-waist, -waist);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // --- Distinct Spiked Hazard Glitch Drone (Do NOT Shoot!) ---
  renderHazardDrone(ctx, c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rotation * 1.8); // Rapid spinning danger rotation

    const r = c.radius;

    // 1. Pulsing Crimson Danger Hex Energy Shield
    const pulse = 1.0 + Math.sin(c.age * 9) * 0.15;
    ctx.save();
    ctx.scale(pulse, pulse);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const hx = Math.cos(angle) * (r * 1.2);
      const hy = Math.sin(angle) * (r * 1.2);
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.strokeStyle = '#ff0055';
    ctx.shadowColor = '#ff0055';
    ctx.shadowBlur = 20;
    ctx.lineWidth = 2.5;
    ctx.fillStyle = 'rgba(255, 0, 85, 0.22)';
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 2. Aggressive 4-Pointed Spiked Mechanical Drone Core
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.35);
    ctx.lineTo(r * 0.35, -r * 0.35);
    ctx.lineTo(r * 1.35, 0);
    ctx.lineTo(r * 0.35, r * 0.35);
    ctx.lineTo(0, r * 1.35);
    ctx.lineTo(-r * 0.35, r * 0.35);
    ctx.lineTo(-r * 1.35, 0);
    ctx.lineTo(-r * 0.35, -r * 0.35);
    ctx.closePath();
    ctx.fillStyle = '#1c040a';
    ctx.fill();
    ctx.strokeStyle = '#ff0055';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // 3. Inner Warning Diamond with Neon Red Glow
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.7);
    ctx.lineTo(r * 0.7, 0);
    ctx.lineTo(0, r * 0.7);
    ctx.lineTo(-r * 0.7, 0);
    ctx.closePath();
    ctx.fillStyle = '#ff0055';
    ctx.fill();

    // 4. Center Danger Skull Indicator
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('☠️', 0, 0);

    // 5. Corner Yellow Beacon Strobes
    const corners = [
      { x: 0, y: -r * 1.2 },
      { x: r * 1.2, y: 0 },
      { x: 0, y: r * 1.2 },
      { x: -r * 1.2, y: 0 }
    ];
    corners.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#ffff00';
      ctx.shadowColor = '#ffff00';
      ctx.shadowBlur = 8;
      ctx.fill();
    });

    ctx.restore();
  }

  // --- Crosshair Renderer ---
  renderCrosshair(ctx) {
    const x = this.crosshairX;
    const y = this.crosshairY;
    const r = ((this.scatterTimer > 0) ? 28 : this.crosshairRadius) + (this.crosshairRecoil || 0);
    const color = (this.scatterTimer > 0) ? '#ffaa00' : (this.slowmoTimer > 0 ? '#38bdf8' : this.crosshairColor);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2;

    // Outer Circle
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();

    // Reticle Cross lines
    const lineLen = 8;
    ctx.beginPath();
    ctx.moveTo(x - r - lineLen, y); ctx.lineTo(x - r + 3, y);
    ctx.moveTo(x + r - 3, y); ctx.lineTo(x + r + lineLen, y);
    ctx.moveTo(x, y - r - lineLen); ctx.lineTo(x, y - r + 3);
    ctx.moveTo(x, y + r - 3); ctx.lineTo(x, y + r + lineLen);
    ctx.stroke();

    // Center Dot
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

    ctx.restore();
  }
}

// Global Singleton Initializer
export let skeetEngine = null;

export function initCyberSkeet() {
  if (!skeetEngine) {
    skeetEngine = new CyberSkeetEngine();
    window.skeetEngine = skeetEngine;
  }
  return skeetEngine;
}
window.initCyberSkeet = initCyberSkeet;

window.startCyberSkeet = function() {
  const engine = initCyberSkeet();
  if (engine) engine.startGame();
};

window.recenterSkeetGyro = function() {
  if (window.skeetEngine) window.skeetEngine.recenterGyro();
};

window.toggleSkeetGyro = function() {
  if (window.skeetEngine) window.skeetEngine.toggleGyro();
};
