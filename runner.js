// ==============================================================================
// CYBER RUNNER - HIGH-VELOCITY 3-LANE SYNTHWAVE INFINITE RUNNER (PLAN-013)
// ==============================================================================
// Features:
//   - 3-Lane pseudo-3D perspective canvas engine with smooth lateral interpolation
//   - Jump over low barriers, slide under high laser grids, switch lanes to dodge walls
//   - Collect PGT Tokens and Quantum Shards
//   - Continuous uncapped speed escalation curve reaching supersonic speeds (>250 km/h)
//     testing reflexes to the physiological human limit without artificial time walls
//   - Complete authoritative Supabase Arcade Session & Turnstile sentinel integration
//   - Web Audio API retro synthesizer sound effects
//   - Keyboard & mobile touch swipe gesture controls
// ==============================================================================

class CyberRunnerGame {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.animationId = null;
    this.isRunning = false;
    this.isPaused = false;
    this.sessionRelicsDroppedCount = 0;

    // Session & Anti-Cheat
    this.sessionId = null;
    this.startTime = 0;
    this.gameTime = 0; // In seconds
    this.lastFrameTime = 0;

    // Scoring & Collectibles
    this.score = 0;
    this.distance = 0;
    this.bonusTokensCollected = 0; // PGT Coins
    this.bonusItemsCollected = 0;  // Quantum Shards
    this.trickScore = 0;           // Bonus points from jumping over barriers & sliding under lasers
    this.vaultCount = 0;
    this.slideCount = 0;
    this.trickStreak = 0;
    this.lastTrickTime = 0;
    this.speed = 10;
    this.baseSpeed = 10;
    this.maxSpeed = 36; // Terminal velocity reached at 150s

    // Player State
    // Lanes: -1 (Left), 0 (Center), 1 (Right)
    this.currentLane = 0;
    this.targetLane = 0;
    this.laneX = 0; // Current rendered X (-1 to 1)
    this.laneWidth = 135; // Virtual world units
    this.renderWidth = 640;
    this.renderHeight = 360;
    this.renderScaleX = 1;
    this.renderScaleY = 1;

    this.y = 0; // Vertical offset from ground (jumping)
    this.velocityY = 0;
    this.gravity = -0.80;
    this.jumpForce = 10.2;
    this.isJumping = false;
    this.jumpBufferTimer = 0;

    this.isSliding = false;
    this.slideTimer = 0;
    this.pendingSlide = false;
    this.slideDuration = 0.65; // Seconds

    // Synthwave Environment Starfield
    this.stars = [];
    for (let i = 0; i < 85; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random() * 0.34,
        size: 0.6 + Math.random() * 1.35,
        color: ['#ffffff', '#e0f7ff', '#00f0ff', '#ff99cc', '#ffd700'][Math.floor(Math.random() * 5)],
        phase: Math.random() * Math.PI * 2,
        speed: 1.2 + Math.random() * 2.4
      });
    }

    // Distant Flying Hover-Traffic Light Streaks
    this.skyTraffic = [];
    const trafficColors = ['#00f0ff', '#ff2a85', '#ffd700', '#a855f7', '#ffffff'];
    for (let i = 0; i < 10; i++) {
      const dir = Math.random() < 0.5 ? 1 : -1;
      this.skyTraffic.push({
        x: Math.random(),
        y: 0.14 + Math.random() * 0.19,
        dir,
        speed: 0.028 + Math.random() * 0.055,
        len: 10 + Math.random() * 18,
        color: trafficColors[Math.floor(Math.random() * trafficColors.length)],
        alpha: 0.35 + Math.random() * 0.45
      });
    }

    // World Entities
    this.obstacles = [];
    this.collectibles = [];
    this.particles = [];
    this.groundGridOffset = 0;
    this.pylonOffset = 0;
    this.nextSpawnZ = 150;
    this.spawnInterval = 320;

    // In-Run Power-ups & Shield Mechanics
    this.hasShield = false;
    this.invulnerableTimer = 0;
    this.magnetTimer = 0;
    this.overdriveTimer = 0;
    this.lastPowerupTime = 0;
    this.lastCoinSpawnTime = -20;

    // Floating Text Popups, Notifications, Afterimages & Cyber Scenery
    this.floatingTexts = [];
    this.notifications = [];
    this.afterimages = [];
    this._ghostTimer = 0;
    this.buildings = [];
    this.initBuildings();

    // Visual FX
    this.screenShake = 0;
    this.glitchIntensity = 0;
    this._bgCanvas = null;
    this._bgW = 0;
    this._bgH = 0;
    this._bgScale = 2;

    // Audio Context (Synthesizer)
    this.audioCtx = null;

    // Touch gesture tracking
    this.touchStartX = 0;
    this.touchStartY = 0;
    this.touchStartTime = 0;

    this.boundResize = () => this.resize();
    window.addEventListener('resize', this.boundResize);
    this.bindInputs();
  }

  // --- Cyber Scenery Procedural Initialization ---
  createBuilding(side, z) {
    const palettes = [
      { accent: '#00f0ff', secondary: '#e0f7ff', bodyTop: '#11162e', bodyBot: '#060816' },
      { accent: '#ff2a85', secondary: '#ffd1e6', bodyTop: '#1e0e2c', bodyBot: '#090414' },
      { accent: '#a855f7', secondary: '#ead6ff', bodyTop: '#180f30', bodyBot: '#080416' },
      { accent: '#ffb700', secondary: '#ffe69a', bodyTop: '#1c1526', bodyBot: '#080512' },
      { accent: '#00ff9d', secondary: '#d8fff0', bodyTop: '#0d1a28', bodyBot: '#050a14' }
    ];
    const pal = palettes[Math.floor(Math.random() * palettes.length)];
    const styles = ['spire', 'stepped', 'holo_tower', 'slanted'];
    const winStyles = ['grid', 'bands', 'strips'];
    const signPool = ['PGT', 'NEO', 'CYB', 'POLY', 'GRID', 'APEX', 'SYNC', 'VOID'];
    const style = styles[Math.floor(Math.random() * styles.length)];
    return {
      side,
      lane: side * (2.35 + Math.random() * 2.4),
      z,
      w: 76 + Math.random() * 52,
      h: 165 + Math.random() * 225,
      depth: 95 + Math.random() * 50,
      seed: Math.floor(Math.random() * 10000),
      style,
      windowStyle: winStyles[Math.floor(Math.random() * winStyles.length)],
      accentColor: pal.accent,
      secondaryColor: pal.secondary,
      bodyTop: pal.bodyTop,
      bodyBot: pal.bodyBot,
      windowCols: 3 + Math.floor(Math.random() * 4),
      windowRows: 7 + Math.floor(Math.random() * 8),
      hasAntenna: style === 'spire' || Math.random() < 0.45,
      hasRoofBeacon: Math.random() < 0.7,
      signText: (style === 'holo_tower' || Math.random() < 0.32)
        ? signPool[Math.floor(Math.random() * signPool.length)]
        : null
    };
  }

  initBuildings() {
    this.buildings = [];
    // 22 Neon Cyber Skyscrapers (11 left, 11 right, staggered outside +/-1.55 guardrails)
    for (let i = 0; i < 11; i++) {
      this.buildings.push(this.createBuilding(-1, 90 + i * 205 + Math.random() * 75));
      this.buildings.push(this.createBuilding(1, 140 + i * 205 + Math.random() * 75));
    }
  }

  // --- Audio Engine ---
  initAudio() {
    if (!this.audioCtx) {
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
          this.audioCtx = new AudioContextClass();
        }
      } catch (e) {}
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
  }

  playSfx(type) {
    if (typeof window !== 'undefined' && window.sfx && window.sfx.enabled === false) return;
    if (!this.audioCtx) return;
    try {
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      if (type === 'jump') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(580, now + 0.18);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
      } else if (type === 'slide') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.linearRampToValueAtTime(140, now + 0.22);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === 'lane') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(660, now + 0.05);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === 'coin') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.setValueAtTime(1320, now + 0.08);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.22);
      } else if (type === 'shard') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1100, now);
        osc.frequency.setValueAtTime(1650, now + 0.06);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.18);
      } else if (type === 'shield_up') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
        osc.frequency.exponentialRampToValueAtTime(1320, now + 0.25);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
      } else if (type === 'shield_break') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.linearRampToValueAtTime(120, now + 0.28);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
      } else if (type === 'magnet') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(330, now);
        osc.frequency.linearRampToValueAtTime(660, now + 0.15);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === 'overdrive') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(720, now + 0.3);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
      } else if (type === 'trick') {
        const pitchShift = Math.min(6, (this.trickStreak || 1) - 1) * 60;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(587.33 + pitchShift, now);
        osc.frequency.setValueAtTime(880 + pitchShift, now + 0.05);
        osc.frequency.setValueAtTime(1174.66 + pitchShift, now + 0.10);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.22);
      } else if (type === 'crash') {
        // White noise burst
        const bufferSize = this.audioCtx.sampleRate * 0.4;
        const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
        const output = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }
        const whiteNoise = this.audioCtx.createBufferSource();
        whiteNoise.buffer = buffer;
        const filter = this.audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1200, now);
        filter.frequency.linearRampToValueAtTime(80, now + 0.4);
        whiteNoise.connect(filter);
        filter.connect(gain);
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
        whiteNoise.start(now);
        whiteNoise.stop(now + 0.4);
      }
    } catch (e) {}
  }

  // --- Initialization & Resizing ---
  init() {
    this.canvas = document.getElementById('runner-canvas');
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.resize();
  }

  resize() {
    if (!this.canvas) return;
    const container = this.canvas.parentElement;
    const rect = container ? container.getBoundingClientRect() : this.canvas.getBoundingClientRect();
    const aspect = 9 / 16;

    const isFullscreen = document.body.classList.contains('game-fullscreen-open') ||
      document.getElementById('game-window-container')?.classList.contains('fullscreen-active');

    let w, h;
    if (isFullscreen) {
      const availW = Math.max(320, window.innerWidth - 16);
      const availH = Math.max(200, window.innerHeight - 140);
      w = Math.min(availW, Math.round(availH * (16 / 9)));
      h = Math.min(availH, Math.round(w * aspect));
    } else {
      w = Math.round(rect.width || 640);
      h = Math.round(w * aspect);
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2.0);
    this.canvas.width = Math.max(640, Math.round(w * dpr));
    this.canvas.height = Math.max(360, Math.round(h * dpr));
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';

    // Lock internal gameplay coordinate space to 640x360 (16:9) for identical track proportions everywhere
    this.renderWidth = 640;
    this.renderHeight = 360;
    this.laneWidth = 135;
    this.renderScaleX = this.canvas.width / this.renderWidth;
    this.renderScaleY = this.canvas.height / this.renderHeight;
    if (this.ctx) {
      this.ctx.setTransform(this.renderScaleX, 0, 0, this.renderScaleY, 0, 0);
    }
    if (this.isRunning) {
      this.render();
    }
  }

  // --- Input Binding ---
  bindInputs() {
    window.addEventListener('keydown', (e) => {
      if (!this.isRunning || this.isPaused) return;
      if (!e || e.isTrusted !== true) {
        if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Runner', 'untrusted_keyboard_input');
        return;
      }
      const activeTag = document.activeElement && document.activeElement.tagName ? document.activeElement.tagName.toLowerCase() : '';
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select' || (document.activeElement && document.activeElement.isContentEditable)) return;
      const code = e.code || '';
      const key = e.key || '';
      if (code === 'ArrowLeft' || key === 'ArrowLeft' || code === 'KeyA' || key.toLowerCase() === 'a') {
        e.preventDefault();
        this.moveLane(-1);
      } else if (code === 'ArrowRight' || key === 'ArrowRight' || code === 'KeyD' || key.toLowerCase() === 'd') {
        e.preventDefault();
        this.moveLane(1);
      } else if (code === 'ArrowUp' || key === 'ArrowUp' || code === 'KeyW' || key.toLowerCase() === 'w' || code === 'Space' || key === ' ') {
        e.preventDefault();
        this.jump();
      } else if (code === 'ArrowDown' || key === 'ArrowDown' || code === 'KeyS' || key.toLowerCase() === 's') {
        e.preventDefault();
        this.slide();
      }
    });

    // Fullscreen Mobile Touch Swipe Gestures (Anywhere on Screen)
    this.touchStartX = 0;
    this.touchStartY = 0;
    this.touchStartTime = 0;
    this.touchHandled = false;

    const isRunnerActive = () => {
      const panel = document.getElementById('panel-game-runner');
      return Boolean(this.isRunning && !this.isPaused && panel && panel.style.display !== 'none' && !panel.classList.contains('game-panel-hidden'));
    };

    const isInteractiveTarget = (target) => {
      return Boolean(target && target.closest && target.closest('button, a, .btn-secondary, .btn-play-game, #runner-controls-hud, .game-overlay'));
    };

    window.addEventListener('touchstart', (e) => {
      if (!isRunnerActive() || !e.touches || e.touches.length === 0) return;
      if (!e || e.isTrusted !== true) {
        if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Runner', 'untrusted_touch_input');
        return;
      }
      if (isInteractiveTarget(e.target)) return;
      this.touchStartX = e.touches[0].clientX;
      this.touchStartY = e.touches[0].clientY;
      this.touchStartTime = Date.now();
      this.touchHandled = false;
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (!isRunnerActive() || !e.touches || e.touches.length === 0) return;
      if (!e || e.isTrusted !== true) {
        if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Runner', 'untrusted_touch_input');
        return;
      }
      if (isInteractiveTarget(e.target)) return;
      if (this.touchHandled) return;

      const dx = e.touches[0].clientX - this.touchStartX;
      const dy = e.touches[0].clientY - this.touchStartY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      // Fast immediate response threshold: 24px
      if (Math.max(absX, absY) >= 24) {
        if (e.cancelable) e.preventDefault();
        this.touchHandled = true;
        if (absX > absY) {
          if (dx > 0) this.moveLane(1);
          else this.moveLane(-1);
        } else {
          if (dy < 0) this.jump();
          else this.slide();
        }
      }
    }, { passive: false });

    window.addEventListener('touchend', (e) => {
      if (!isRunnerActive() || !e.changedTouches || e.changedTouches.length === 0) return;
      if (!e || e.isTrusted !== true) {
        if (window.antiBot) window.antiBot.reportSuspiciousActivity('Cyber Runner', 'untrusted_touch_input');
        return;
      }
      if (isInteractiveTarget(e.target)) return;
      if (this.touchHandled) {
        this.touchHandled = false;
        return;
      }

      const dx = e.changedTouches[0].clientX - this.touchStartX;
      const dy = e.changedTouches[0].clientY - this.touchStartY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (Math.max(absX, absY) >= 20) {
        if (absX > absY) {
          if (dx > 0) this.moveLane(1);
          else this.moveLane(-1);
        } else {
          if (dy < 0) this.jump();
          else this.slide();
        }
      }
      this.touchHandled = false;
    }, { passive: true });

    window.addEventListener('touchcancel', () => {
      this.touchHandled = false;
    }, { passive: true });
  }

  moveLane(dir) {
    const next = Math.max(-1, Math.min(1, this.targetLane + dir));
    if (next !== this.targetLane) {
      this.spawnAfterimage(this.overdriveTimer > 0 ? '#ff007f' : '#00f0ff');
      this.targetLane = next;
      this.playSfx('lane');
      this.createTrailParticles(8, '#00f0ff');
    }
  }

  jump() {
    if (this.isJumping) {
      this.jumpBufferTimer = 0.18;
      return;
    }
    this.pendingSlide = false;
    this.spawnAfterimage('#ff007f');
    this.isJumping = true;
    this.velocityY = this.jumpForce;
    this.isSliding = false;
    this.playSfx('jump');
    this.createTrailParticles(12, '#ff007f');
  }

  slide() {
    if (this.isJumping) {
      // Fast fall & queue a full-duration slide on touchdown
      this.velocityY = Math.min(this.velocityY, -16);
      this.pendingSlide = true;
    }
    this.isSliding = true;
    this.slideTimer = this.slideDuration;
    this.playSfx('slide');
    this.createTrailParticles(10, '#ffd700');
  }

  spawnAfterimage(color = '#00f0ff') {
    const p = this.getPlayerScreenPos();
    if (!this.afterimages) this.afterimages = [];
    this.afterimages.push({
      x: p.x,
      y: p.y,
      factor: p.factor,
      isSliding: this.isSliding,
      tilt: (this.targetLane - this.laneX) * 0.18,
      color,
      life: 0.22,
      maxLife: 0.22
    });
    if (this.afterimages.length > 6) this.afterimages.shift();
  }

  async start() {
    // Test Mode Guard
    const conf = window.appState?.state?.gamePayoutSettings?.runner;
    if (conf && conf.test_mode === true) {
      const isTester = (typeof window.isWhitelistedGameTester === 'function') ? window.isWhitelistedGameTester() : false;
      if (!isTester) {
        if (typeof window.triggerToast === 'function') {
          window.triggerToast("🧪 Cyber Runner is currently in private test mode.", "warning");
        }
        return;
      }
    }

    if (this.isStarting) return;
    this.isStarting = true;

    this.initAudio();
    this.init();

    // Check Turnstile & Request Server Session
    let sessId = null;
    try {
      if (typeof window.startArcadeSession === 'function') {
        sessId = await window.startArcadeSession('runner');
      }
    } catch (e) {
      console.warn("[CyberRunner] startArcadeSession error:", e);
    } finally {
      this.isStarting = false;
    }

    if (!sessId && window.appState?.isPlayerConnected?.()) {
      return; // Server rejected session creation
    }

    this.sessionId = sessId;

    // Reset State
    this.score = 0;
    this.distance = 0;
    this.bonusTokensCollected = 0;
    this.bonusItemsCollected = 0;
    this.trickScore = 0;
    this.vaultCount = 0;
    this.slideCount = 0;
    this.trickStreak = 0;
    this.lastTrickTime = 0;
    this.speed = this.baseSpeed;
    this.currentLane = 0;
    this.targetLane = 0;
    this.laneX = 0;
    this.y = 0;
    this.velocityY = 0;
    this.isJumping = false;
    this.jumpBufferTimer = 0;
    this.isSliding = false;
    this.slideTimer = 0;
    this.pendingSlide = false;
    this.pylonOffset = 0;
    this.obstacles = [];
    this.collectibles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.notifications = [];
    this.afterimages = [];
    this._ghostTimer = 0;
    this.hasShield = false;
    this.invulnerableTimer = 0;
    this.magnetTimer = 0;
    this.overdriveTimer = 0;
    this.lastPowerupTime = 0;
    this.lastCoinSpawnTime = -20;
    this.initBuildings();

    // Check Rare Shield NFT Perk (Equips 1 free shield on start!)
    if (window.PolyState && window.PolyState.state && window.PolyState.state.user) {
      const user = window.PolyState.state.user;
      const allNfts = [...(user.owned_nfts || []), ...(user.crate_nfts || [])];
      if (allNfts.includes('nft_rare_shield')) {
        this.hasShield = true;
        setTimeout(() => {
          this.addNotification('🛡️ NFT SHIELD ENGAGED!', '#00f0ff', 'shield');
        }, 400);
      }
    }

    this.nextSpawnZ = 150;
    this.screenShake = 0;
    this.glitchIntensity = 0;

    this.startTime = Date.now();
    this.gameTime = 0;
    this.lastFrameTime = performance.now();
    this.isPaused = false;
    this.sessionRelicsDroppedCount = 0;
    this.isRunning = true;

    // UI Updates
    const startScreen = document.getElementById('runner-start-screen');
    const gameoverScreen = document.getElementById('runner-gameover-screen');
    const controlsHud = document.getElementById('runner-controls-hud');
    if (startScreen) startScreen.style.display = 'none';
    if (gameoverScreen) gameoverScreen.style.display = 'none';
    if (controlsHud) controlsHud.style.display = 'flex';
    this.updateHUD();

    if (this.animationId) cancelAnimationFrame(this.animationId);
    this.loop(performance.now());
  }

  addNotification(text, color = '#ffffff', key = null) {
    if (!this.notifications) this.notifications = [];
    if (key) {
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
    if (this.notifications.length > 3) {
      this.notifications.shift();
    }
  }

  addFloatingText(text, x, y, color = '#ffd700', scale = 1.0) {
    if (!this.floatingTexts) this.floatingTexts = [];
    const fontSize = Math.round(18 * scale);
    let textWidth = text.length * fontSize * 0.6;
    if (this.ctx) {
      this.ctx.save();
      this.ctx.font = `800 ${fontSize}px "Outfit", "Segoe UI", sans-serif`;
      textWidth = this.ctx.measureText(text).width;
      this.ctx.restore();
    }

    const halfW = textWidth / 2 + 10;
    const clampedX = Math.max(halfW, Math.min(this.renderWidth - halfW, x));
    let clampedY = Math.max(48, Math.min(this.renderHeight - 24, y));

    for (let iter = 0; iter < 8; iter++) {
      let collided = null;
      for (let i = 0; i < this.floatingTexts.length; i++) {
        const ft = this.floatingTexts[i];
        const minDX = ((ft.width || 50) + textWidth) * 0.5 + 8;
        const minDY = Math.max(ft.fontSize || 18, fontSize) + 6;
        if (Math.abs(ft.x - clampedX) < minDX && Math.abs(ft.y - clampedY) < minDY) {
          collided = ft;
          break;
        }
      }
      if (!collided) break;
      const step = Math.max(collided.fontSize || 18, fontSize) + 7;
      if (clampedY - step >= 48) {
        clampedY -= step;
      } else {
        clampedY += step;
      }
      clampedY = Math.max(42, Math.min(this.renderHeight - 20, clampedY));
    }

    this.floatingTexts.push({
      text,
      x: clampedX,
      y: clampedY,
      vy: -48,
      color,
      scale,
      fontSize,
      width: textWidth,
      life: 1.1,
      maxLife: 1.1
    });
  }

  stop() {
    this.isRunning = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  // --- Main Game Loop (60Hz Frame Paced) ---
  loop(timestamp) {
    if (!this.isRunning) return;

    const elapsedMs = timestamp - this.lastFrameTime;
    // Cap at ~62 FPS on 120Hz/144Hz monitors so GPU isn't overloaded
    if (elapsedMs < 15.5) {
      this.animationId = requestAnimationFrame((t) => this.loop(t));
      return;
    }

    const dt = Math.min(elapsedMs / 1000, 0.05);
    this.lastFrameTime = timestamp;

    if (!this.isPaused) {
      this.update(dt);
    }
    this.render();

    this.animationId = requestAnimationFrame((t) => this.loop(t));
  }

  // --- Update & Anti-Cheat Survival Curve ---
  update(dt) {
    this.gameTime += dt;
    const effectiveSpeed = this.speed + (this.overdriveTimer > 0 ? 6 : 0);
    this.distance += effectiveSpeed * dt * 4;
    this.score = Math.floor(this.distance + (this.bonusTokensCollected * 100) + (this.bonusItemsCollected * 50) + this.trickScore);

    // Continuous Speed Escalation Curve (Uncapped Infinite Acceleration):
    // 0-40s:    10 -> 15 (40-60 km/h) — Smooth warm-up
    // 40-80s:   15 -> 22 (60-88 km/h) — Engaging rhythmic pace
    // 80-120s:  22 -> 32 (88-128 km/h) — High speed reflexes
    // 120-160s: 32 -> 46 (128-184 km/h) — Hyperdrive intensity
    // 160-200s: 46 -> 65 (184-260 km/h) — Hypersonic terminal velocity
    // 200s+:    65 -> +0.55/sec (Supersonic Cyber Storm — physiological reaction limit)
    if (this.gameTime < 40) {
      this.speed = 10 + (this.gameTime / 40) * 5;
    } else if (this.gameTime < 80) {
      this.speed = 15 + ((this.gameTime - 40) / 40) * 7;
    } else if (this.gameTime < 120) {
      this.speed = 22 + ((this.gameTime - 80) / 40) * 10;
    } else if (this.gameTime < 160) {
      this.speed = 32 + ((this.gameTime - 120) / 40) * 14;
    } else if (this.gameTime < 200) {
      this.speed = 46 + ((this.gameTime - 160) / 40) * 19;
      this.glitchIntensity = Math.min(0.6, ((this.gameTime - 160) / 40) * 0.6);
    } else {
      this.speed = 65 + (this.gameTime - 200) * 0.55;
      this.glitchIntensity = Math.min(1.0, 0.6 + (this.gameTime - 200) * 0.02);
    }

    // Power-up Timers & Buffs
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer -= dt;
    }
    if (this.magnetTimer > 0) {
      this.magnetTimer = Math.max(0, this.magnetTimer - dt);
      // Magnet Attraction Physics: pull items in range [40, 500] toward player
      for (const item of this.collectibles) {
        if (item.z >= 40 && item.z <= 500) {
          const pull = Math.min(1, dt * 5.8);
          item.lane += (this.laneX - item.lane) * pull;
          item.y += (this.y - item.y) * pull;
        }
      }
    }
    if (this.overdriveTimer > 0) {
      this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
    }

    // Scenery Buildings & Hover-Traffic Update
    this.buildings.forEach(b => {
      b.z -= effectiveSpeed * dt * 60;
      if (b.z < 25) {
        Object.assign(b, this.createBuilding(b.side, 2150 + Math.random() * 320));
      }
    });
    if (this.skyTraffic) {
      for (let i = 0; i < this.skyTraffic.length; i++) {
        const t = this.skyTraffic[i];
        t.x += t.dir * t.speed * dt;
        if (t.dir > 0 && t.x > 1.12) t.x = -0.12;
        else if (t.dir < 0 && t.x < -0.12) t.x = 1.12;
      }
    }

    // Floating Text FX Update
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.vy *= 0.96;
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }

    // Stacked Top Notification Banners Update (non-overlapping vertical slots)
    if (!this.notifications) this.notifications = [];
    for (let i = this.notifications.length - 1; i >= 0; i--) {
      const n = this.notifications[i];
      n.life -= dt;
      if (n.life <= 0) this.notifications.splice(i, 1);
    }
    for (let idx = 0; idx < this.notifications.length; idx++) {
      const n = this.notifications[idx];
      const targetY = 24 + idx * 31;
      if (n.y === null) n.y = targetY - 8;
      n.y += (targetY - n.y) * Math.min(1, 16 * dt);
    }

    // Cyber-Ghost Afterimage Update & Overdrive Spawning
    if (!this.afterimages) this.afterimages = [];
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }
    if (this.overdriveTimer > 0) {
      this._ghostTimer = (this._ghostTimer || 0) + dt;
      if (this._ghostTimer >= 0.065) {
        this._ghostTimer = 0;
        this.spawnAfterimage(Math.floor(this.gameTime * 15) % 2 === 0 ? '#ff0055' : '#00f0ff');
      }
    } else {
      this._ghostTimer = 0;
    }

    // Smooth lateral movement towards target lane
    this.laneX += (this.targetLane - this.laneX) * Math.min(1, dt * 14);

    // Jump Physics & Input Buffering
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dt;
    }

    if (this.isJumping) {
      this.y += this.velocityY * dt * 40;
      this.velocityY += this.gravity * dt * 40;
      if (this.y <= 0) {
        this.y = 0;
        this.velocityY = 0;
        this.isJumping = false;
        this.createTrailParticles(6, '#00f0ff');
        if (this.pendingSlide) {
          this.pendingSlide = false;
          this.isSliding = true;
          this.slideTimer = this.slideDuration;
          this.createTrailParticles(10, '#ffd700');
        } else if (this.jumpBufferTimer > 0) {
          this.jumpBufferTimer = 0;
          this.jump();
        }
      }
    }

    // Slide Physics
    if (this.isSliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) {
        this.isSliding = false;
      }
    }

    // Screen Shake decay
    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 25);
    }

    // Ground Grid & Trackside Pylon Animation
    this.groundGridOffset = (this.groundGridOffset + effectiveSpeed * dt * 80) % 40;
    this.pylonOffset = (this.pylonOffset + effectiveSpeed * dt * 80) % 160;

    // Entity Spawning
    this.updateSpawning(dt);

    // Update Obstacles & Collision Check
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      const prevZ = obs.z;
      obs.z -= effectiveSpeed * dt * 60;

      // Obstacle collision check: trigger when obstacle reaches player depth (z ~ 100)
      if (!obs.cleared) {
        // Tight, accurate contact zone at player depth [80, 100] or crossing z = 100
        const inZone = (prevZ >= 100 && obs.z <= 100) || (obs.z <= 100 && obs.z >= 80);
        if (inZone) {
          if (this.checkCollision(obs)) {
            if (obs.type === 'singularity_wall') {
              this.gameOver();
              return;
            }

            if (this.invulnerableTimer > 0) {
              // Grace period / recovery blink: pass through safely
              obs.cleared = true;
            } else if (this.hasShield) {
              // Energy Shield absorbs collision!
              this.hasShield = false;
              this.invulnerableTimer = 1.4; // 1.4s recovery invulnerability
              obs.cleared = true;
              this.screenShake = 16;
              this.playSfx('shield_break');
              this.createExplosionParticles(this.getPlayerScreenPos(), '#00f0ff', 30);
              this.addNotification('🛡️ SHIELD SHATTERED!', '#ff007f', 'shield_break');
            } else {
              this.gameOver();
              return;
            }
          } else {
            // Obstacle was successfully evaded
            obs.cleared = true;

            // Award trick bonus points for daring vaults over low barriers and slides under high lasers!
            const laneDiff = Math.abs(this.laneX - obs.lane);
            if (laneDiff <= 0.52) {
              const now = performance.now();
              if (now - this.lastTrickTime < 2500) {
                this.trickStreak++;
              } else {
                this.trickStreak = 1;
              }
              this.lastTrickTime = now;

              const isOverdrive = this.overdriveTimer > 0;
              const streakBonus = Math.min(4, Math.max(0, this.trickStreak - 1)) * 25;
              const baseTrickPts = 75 + streakBonus;
              const bonusPts = Math.min(250, isOverdrive ? baseTrickPts * 2 : baseTrickPts);

              this.trickScore += bonusPts;
              this.score = Math.floor(this.distance + (this.bonusTokensCollected * 100) + (this.bonusItemsCollected * 50) + this.trickScore);

              const pPos = this.getPlayerScreenPos();
              const streakText = this.trickStreak > 1 ? ` x${this.trickStreak}` : '';

              if (obs.type === 'lowBarrier') {
                this.vaultCount++;
                const badge = isOverdrive ? `⚡ 2X VAULT${streakText}! +${bonusPts}` : `⚡ VAULT${streakText}! +${bonusPts}`;
                this.addFloatingText(badge, pPos.x, pPos.y - 35, '#00f0ff', 1.25);
                this.playSfx('trick');
                this.createExplosionParticles(pPos, '#00f0ff', 16);
              } else if (obs.type === 'highLaser') {
                this.slideCount++;
                const badge = isOverdrive ? `🌀 2X SLIDE${streakText}! +${bonusPts}` : `🌀 SLIDE${streakText}! +${bonusPts}`;
                this.addFloatingText(badge, pPos.x, pPos.y - 25, '#ffd700', 1.25);
                this.playSfx('trick');
                this.createExplosionParticles(pPos, '#ffd700', 16);
              }
            }
          }
        }
      }

      // Remove passed obstacles
      if (obs.z < 20) {
        this.obstacles.splice(i, 1);
      }
    }

    // Update Collectibles & Power-up Pickups
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const item = this.collectibles[i];
      item.z -= effectiveSpeed * dt * 60;

      // Pickup Detection
      if (item.z >= 60 && item.z <= 140) {
        const laneDiff = Math.abs(this.laneX - item.lane);
        const yDiff = Math.abs(this.y - item.y);
        if (laneDiff < 0.55 && yDiff < 50) {
          const sPos = this.getScreenPos(item.lane, item.z, item.y);
          if (item.type === 'coin') {
            const yieldCount = this.overdriveTimer > 0 ? 2 : 1;
            this.bonusTokensCollected = Math.min(20, this.bonusTokensCollected + yieldCount);
            this.playSfx('coin');
            this.createExplosionParticles(sPos, '#ffd700', 16);
            const coinText = this.overdriveTimer > 0 ? '🪙 +10 PGT COINS (2X!)' : '🪙 +5 PGT COIN!';
            this.addNotification(coinText, '#ffd700', 'coin');
          } else if (item.type === 'shard') {
            const yieldCount = this.overdriveTimer > 0 ? 2 : 1;
            this.bonusItemsCollected = Math.min(50, this.bonusItemsCollected + yieldCount);
            this.playSfx('shard');
            this.createExplosionParticles(sPos, '#00f0ff', 10);
            this.addFloatingText(this.overdriveTimer > 0 ? '+100 ✨ (2X!)' : '+50 ✨', sPos.x, sPos.y, '#00f0ff', 1.0);
          } else if (item.type === 'shield') {
            this.hasShield = true;
            this.playSfx('shield_up');
            this.createExplosionParticles(sPos, '#00f0ff', 20);
            this.addNotification('🛡️ SHIELD ACTIVE!', '#00f0ff', 'shield');
          } else if (item.type === 'magnet') {
            this.magnetTimer = 8.0;
            this.playSfx('magnet');
            this.createExplosionParticles(sPos, '#ffd700', 20);
            this.addNotification('⚡ MAGNET ACTIVE!', '#ffd700', 'magnet');
          } else if (item.type === 'overdrive') {
            this.overdriveTimer = 5.5;
            this.playSfx('overdrive');
            this.createExplosionParticles(sPos, '#ff0055', 24);
            this.addNotification('🔥 2X OVERDRIVE!', '#ff0055', 'overdrive');
          }
          this.collectibles.splice(i, 1);
          continue;
        }
      }

      if (item.z < 20) {
        this.collectibles.splice(i, 1);
      }
    }

    // Update Particles (in-place compaction)
    let pWrite = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life > 0) this.particles[pWrite++] = p;
    }
    this.particles.length = pWrite;

    // Regular runner thruster particles
    if (Math.random() < 0.45) {
      this.createTrailParticles(1, this.overdriveTimer > 0 ? '#ff007f' : '#00f0ff');
    }

    if (!this._hudTick || this._hudTick >= 8) {
      this._hudTick = 0;
      this.updateHUD();
    } else {
      this._hudTick++;
    }
  }

  // --- Entity Spawning Engine ---
  updateSpawning(dt) {
    const effectiveSpeed = this.speed + (this.overdriveTimer > 0 ? 6 : 0);
    this.nextSpawnZ -= effectiveSpeed * dt * 60;
    if (this.nextSpawnZ <= 0) {
      // Dynamic wave interval: smoothly scales from 0.95s (intro) down to 0.38s (hypersonic storm)
      const waveIntervalSec = Math.max(0.38, 0.95 - (this.gameTime / 180) * 0.52);
      this.nextSpawnZ = Math.max(180, effectiveSpeed * 60 * waveIntervalSec);
      this.spawnWave();
    }
  }

  spawnWave() {
    // Season 2 Quantum Relic Drop Check (1 per session)
    if ((this.sessionRelicsDroppedCount || 0) < 1) {
      const relicMult = (typeof window.getRelicSpawnMultiplier === 'function') ? window.getRelicSpawnMultiplier() : 1.0;
      if (Math.random() < 0.002 * relicMult) {
        this.sessionRelicsDroppedCount = 1;
        if (typeof window.triggerRelicCelebration === 'function') {
          window.triggerRelicCelebration({
            id: 'relic_runner_sneakers',
            name: 'Neon Sneakers',
            rarity: 'rare',
            season: 2,
            gameName: 'Cyber Runner',
            image: 'metadata/images/relics/relic_runner_sneakers.jpg',
            sessionId: this.sessionId
          });
        }
      }
    }

    const lanes = [-1, 0, 1];
    const availableLanes = [...lanes];
    // Spawn far down the track (1800 -> 2500 Z) using strictly monotonic base speed
    // so players get ~2x-2.9x more advance visibility without overdrive spacing compression
    const spawnZ = Math.min(2500, Math.round(1800 + Math.max(0, this.speed - 15) * 18));

    // Check if we should spawn a rare Power-Up (Shield, Magnet, Overdrive)
    let powerupType = null;
    if ((this.gameTime - this.lastPowerupTime >= 13.0) && Math.random() < 0.65) {
      const powerups = ['magnet', 'overdrive'];
      if (!this.hasShield) powerups.push('shield');
      powerupType = powerups[Math.floor(Math.random() * powerups.length)];
      this.lastPowerupTime = this.gameTime;
    }

    // Rare 5 PGT Bonus Coin cooldown (every 35s+, ~35% chance)
    let canSpawnCoin = (this.gameTime - this.lastCoinSpawnTime >= 35.0) && (Math.random() < 0.35);

    // Difficulty pattern based on game time
    if (this.gameTime < 45) {
      // Single lane obstacle, 1 collectible or powerup lane
      const obsLane = availableLanes.splice(Math.floor(Math.random() * availableLanes.length), 1)[0];
      const type = Math.random() < 0.6 ? 'lowBarrier' : 'highLaser';
      this.obstacles.push({ type, lane: obsLane, z: spawnZ });

      if (powerupType && availableLanes.length > 0) {
        const pLane = availableLanes.splice(Math.floor(Math.random() * availableLanes.length), 1)[0];
        this.collectibles.push({ type: powerupType, lane: pLane, z: spawnZ, y: 10 });
      }

      if (availableLanes.length > 0 && Math.random() < 0.7) {
        const itemLane = availableLanes[0];
        let itemType = 'shard';
        if (canSpawnCoin) {
          itemType = 'coin';
          this.lastCoinSpawnTime = this.gameTime;
          canSpawnCoin = false;
        }
        this.collectibles.push({ type: itemType, lane: itemLane, z: spawnZ, y: type === 'lowBarrier' ? 10 : 0 });
      }
    } else if (this.gameTime < 95) {
      // 1 or 2 lane obstacles
      const count = Math.random() < 0.5 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        if (availableLanes.length === 0) break;
        const obsLane = availableLanes.splice(Math.floor(Math.random() * availableLanes.length), 1)[0];
        const type = Math.random() < 0.45 ? 'lowBarrier' : (Math.random() < 0.8 ? 'highLaser' : 'fullWall');
        this.obstacles.push({ type, lane: obsLane, z: spawnZ });
      }

      if (availableLanes.length > 0) {
        const itemLane = availableLanes[0];
        if (powerupType) {
          this.collectibles.push({ type: powerupType, lane: itemLane, z: spawnZ, y: 12 });
        } else if (Math.random() < 0.65) {
          let itemType = 'shard';
          if (canSpawnCoin) {
            itemType = 'coin';
            this.lastCoinSpawnTime = this.gameTime;
            canSpawnCoin = false;
          }
          this.collectibles.push({ type: itemType, lane: itemLane, z: spawnZ, y: 12 });
        }
      }
    } else if (this.gameTime < 145) {
      // 2 lane obstacles (must choose the 1 open lane or jump/slide correctly)
      const freeLane = lanes[Math.floor(Math.random() * lanes.length)];
      for (const l of lanes) {
        if (l === freeLane) {
          if (powerupType) {
            this.collectibles.push({ type: powerupType, lane: l, z: spawnZ, y: 10 });
          } else if (Math.random() < 0.8) {
            let itemType = 'shard';
            if (canSpawnCoin) {
              itemType = 'coin';
              this.lastCoinSpawnTime = this.gameTime;
              canSpawnCoin = false;
            }
            this.collectibles.push({ type: itemType, lane: l, z: spawnZ, y: 10 });
          }
        } else {
          const type = Math.random() < 0.4 ? 'lowBarrier' : (Math.random() < 0.7 ? 'highLaser' : 'fullWall');
          this.obstacles.push({ type, lane: l, z: spawnZ });
        }
      }
    } else {
      // Overdrive: fast complex patterns across lanes
      const freeLane = lanes[Math.floor(Math.random() * lanes.length)];
      for (const l of lanes) {
        if (l === freeLane) {
          if (powerupType && Math.random() < 0.45) {
            this.collectibles.push({ type: powerupType, lane: l, z: spawnZ, y: 10 });
          } else if (canSpawnCoin) {
            this.collectibles.push({ type: 'coin', lane: l, z: spawnZ, y: 10 });
            this.lastCoinSpawnTime = this.gameTime;
            canSpawnCoin = false;
          } else {
            // Require rapid reaction: slide under laser or jump road barrier in the open lane
            const skillObs = Math.random() < 0.5 ? 'highLaser' : 'lowBarrier';
            this.obstacles.push({ type: skillObs, lane: l, z: spawnZ });
          }
        } else {
          this.obstacles.push({ type: 'fullWall', lane: l, z: spawnZ });
        }
      }
    }
  }

  // --- Collision Detection ---
  checkCollision(obs) {
    if (obs.cleared) return false;

    // Singularity Wall covers all lanes and all heights
    if (obs.type === 'singularity_wall') {
      return true;
    }

    const laneDiff = Math.abs(this.laneX - obs.lane);
    if (laneDiff > 0.52) return false; // In a different lane

    if (obs.type === 'lowBarrier') {
      // Must jump over: if player y >= 16, safe!
      return this.y < 16;
    } else if (obs.type === 'highLaser') {
      // Must slide under: if player is sliding and stays low under bottom clearance (y <= 12), safe!
      return !this.isSliding || this.y > 12;
    } else if (obs.type === 'fullWall') {
      // Cannot jump or slide through full wall!
      return true;
    }
    return false;
  }

  // --- Particles ---
  createTrailParticles(count, color) {
    const pPos = this.getPlayerScreenPos();
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: pPos.x + (Math.random() - 0.5) * 20,
        y: pPos.y + 10,
        vx: (Math.random() - 0.5) * 40,
        vy: 20 + Math.random() * 40,
        color: color,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        size: 3 + Math.random() * 4
      });
    }
  }

  createExplosionParticles(pos, color, count = 16) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 120;
      this.particles.push({
        x: pos.x,
        y: pos.y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        color: color,
        life: 0.4 + Math.random() * 0.3,
        maxLife: 0.7,
        size: 4 + Math.random() * 4
      });
    }
  }

  // --- Perspective Coordinate Projection ---
  getScreenPos(lane, z, y = 0) {
    const w = this.renderWidth;
    const h = this.renderHeight;
    const vanishX = w / 2;
    const vanishY = h * 0.36;

    // Perspective depth scale factor: at player depth z = 100, factor = 1.0
    const factor = 100 / Math.max(10, z);
    // Lowered player anchor to foreground lower-third (0.81 height)
    const playerGroundY = h * 0.81;
    const laneWidth = this.laneWidth || 135;

    const screenX = vanishX + (lane * laneWidth) * factor;
    const screenY = vanishY + (playerGroundY - vanishY) * factor - (y * factor);

    return { x: screenX, y: screenY, factor };
  }

  getPlayerScreenPos() {
    return this.getScreenPos(this.laneX, 100, this.y);
  }

  _buildBackdrop(w, h) {
    const scale = this._bgScale || 2;
    if (!this._bgCanvas) this._bgCanvas = document.createElement('canvas');
    this._bgCanvas.width = Math.round(w * scale);
    this._bgCanvas.height = Math.round(h * scale);
    this._bgW = w;
    this._bgH = h;
    const bctx = this._bgCanvas.getContext('2d');
    bctx.setTransform(scale, 0, 0, scale, 0, 0);

    const horizonY = h * 0.36;

    // 1. Rich Synthwave Twilight Sky
    const skyGrad = bctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#03010a');
    skyGrad.addColorStop(0.32, '#0c0622');
    skyGrad.addColorStop(0.62, '#1e0a3c');
    skyGrad.addColorStop(0.84, '#3d0e52');
    skyGrad.addColorStop(1, '#6e145c');
    bctx.fillStyle = skyGrad;
    bctx.fillRect(0, 0, w, h);

    // Subtle atmospheric nebula clouds
    const nebulas = [
      { x: w * 0.22, y: h * 0.14, r: w * 0.28, color: 'rgba(139, 92, 246, 0.14)' },
      { x: w * 0.78, y: h * 0.16, r: w * 0.26, color: 'rgba(0, 240, 255, 0.08)' },
      { x: w * 0.50, y: h * 0.28, r: w * 0.34, color: 'rgba(255, 42, 133, 0.12)' }
    ];
    for (let i = 0; i < nebulas.length; i++) {
      const nb = nebulas[i];
      const ng = bctx.createRadialGradient(nb.x, nb.y, 4, nb.x, nb.y, nb.r);
      ng.addColorStop(0, nb.color);
      ng.addColorStop(1, 'rgba(0, 0, 0, 0)');
      bctx.fillStyle = ng;
      bctx.fillRect(0, 0, w, horizonY + 12);
    }

    // 2. Retro-Futuristic Cyber Sun on Horizon
    const sunX = w / 2;
    const sunY = horizonY;
    const sunRad = Math.min(w, h) * 0.21;

    const outerHalo = bctx.createRadialGradient(sunX, sunY, sunRad * 0.25, sunX, sunY, sunRad * 1.9);
    outerHalo.addColorStop(0, 'rgba(255, 90, 140, 0.48)');
    outerHalo.addColorStop(0.38, 'rgba(255, 42, 133, 0.24)');
    outerHalo.addColorStop(0.72, 'rgba(139, 92, 246, 0.08)');
    outerHalo.addColorStop(1, 'rgba(255, 0, 127, 0)');
    bctx.fillStyle = outerHalo;
    bctx.beginPath();
    bctx.arc(sunX, sunY, sunRad * 1.9, 0, Math.PI * 2);
    bctx.fill();

    // Inner bright solar disc
    const sunGrad = bctx.createLinearGradient(sunX, sunY - sunRad, sunX, sunY);
    sunGrad.addColorStop(0, '#fff099');
    sunGrad.addColorStop(0.32, '#ff9900');
    sunGrad.addColorStop(0.72, '#ff2a85');
    sunGrad.addColorStop(1, '#c4007a');

    bctx.save();
    bctx.beginPath();
    bctx.arc(sunX, sunY, sunRad, Math.PI, 0);
    bctx.closePath();
    bctx.clip();
    bctx.fillStyle = sunGrad;
    bctx.fillRect(sunX - sunRad, sunY - sunRad, sunRad * 2, sunRad);

    // Synthwave horizontal scanlines blended with matching sky gradient
    const sliceGrad = bctx.createLinearGradient(0, sunY - sunRad, 0, sunY);
    sliceGrad.addColorStop(0, '#1e0a3c');
    sliceGrad.addColorStop(0.55, '#3d0e52');
    sliceGrad.addColorStop(1, '#6e145c');
    bctx.fillStyle = sliceGrad;
    let currY = sunY - sunRad * 0.54;
    let gap = 5.5;
    let lineH = 1.1;
    while (currY < sunY) {
      bctx.fillRect(sunX - sunRad - 4, currY, (sunRad + 4) * 2, lineH);
      currY += gap + lineH;
      gap += 1.05;
      lineH += 0.58;
    }
    bctx.restore();

    // Soft bright sun rim highlight
    bctx.strokeStyle = 'rgba(255, 232, 160, 0.35)';
    bctx.lineWidth = 1.2;
    bctx.beginPath();
    bctx.arc(sunX, sunY, sunRad, Math.PI, 0);
    bctx.stroke();

    // 3. Layered Distant Mountain Ranges (Far & Near)
    const drawRidge = (pts, fillStyle, strokeStyle, lw) => {
      bctx.beginPath();
      bctx.moveTo(pts[0][0], sunY);
      for (let i = 0; i < pts.length; i++) {
        bctx.lineTo(pts[i][0], sunY - pts[i][1]);
      }
      bctx.lineTo(pts[pts.length - 1][0], sunY);
      bctx.closePath();
      bctx.fillStyle = fillStyle;
      bctx.fill();
      if (strokeStyle) {
        bctx.strokeStyle = strokeStyle;
        bctx.lineWidth = lw;
        bctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          if (i === 0) bctx.moveTo(pts[i][0], sunY - pts[i][1]);
          else bctx.lineTo(pts[i][0], sunY - pts[i][1]);
        }
        bctx.stroke();
      }
    };

    // Far ridge (soft indigo-violet)
    drawRidge([
      [0, 14], [w * 0.08, 30], [w * 0.17, 21], [w * 0.28, 42], [w * 0.37, 22], [w * 0.44, 8], [w * 0.48, 0]
    ], '#15082e', 'rgba(168, 85, 247, 0.35)', 1.0);
    drawRidge([
      [w * 0.52, 0], [w * 0.58, 12], [w * 0.67, 36], [w * 0.77, 46], [w * 0.87, 25], [w * 0.94, 32], [w, 16]
    ], '#15082e', 'rgba(168, 85, 247, 0.35)', 1.0);

    // Near jagged ridge (deep obsidian with magenta outline & cyan facet highlights)
    const leftNear = [
      [0, 4], [w * 0.06, 22], [w * 0.13, 12], [w * 0.21, 34], [w * 0.29, 17], [w * 0.36, 26], [w * 0.44, 2]
    ];
    const rightNear = [
      [w * 0.56, 2], [w * 0.64, 20], [w * 0.72, 37], [w * 0.81, 15], [w * 0.89, 29], [w * 0.96, 14], [w, 6]
    ];
    drawRidge(leftNear, '#0b031a', 'rgba(255, 42, 133, 0.65)', 1.2);
    drawRidge(rightNear, '#0b031a', 'rgba(255, 42, 133, 0.65)', 1.2);

    // Crystalline mountain facet shading
    const facets = [
      { apex: [w * 0.21, sunY - 34], left: [w * 0.16, sunY], right: [w * 0.25, sunY] },
      { apex: [w * 0.36, sunY - 26], left: [w * 0.32, sunY], right: [w * 0.40, sunY] },
      { apex: [w * 0.72, sunY - 37], left: [w * 0.68, sunY], right: [w * 0.77, sunY] },
      { apex: [w * 0.89, sunY - 29], left: [w * 0.85, sunY], right: [w * 0.93, sunY] }
    ];
    for (let i = 0; i < facets.length; i++) {
      const f = facets[i];
      bctx.fillStyle = 'rgba(0, 240, 255, 0.08)';
      bctx.beginPath();
      bctx.moveTo(f.apex[0], f.apex[1]);
      bctx.lineTo(f.left[0], f.left[1]);
      bctx.lineTo(f.apex[0], sunY);
      bctx.closePath();
      bctx.fill();
      bctx.strokeStyle = 'rgba(0, 240, 255, 0.32)';
      bctx.lineWidth = 0.8;
      bctx.beginPath();
      bctx.moveTo(f.apex[0], f.apex[1]);
      bctx.lineTo(f.apex[0] - 2, sunY);
      bctx.stroke();
    }

    // 4. Distant Neon Megacity Horizon Skyline (42 deterministic towers, dipped around center sun)
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const skylineCount = 42;
    const towerColors = ['#00f0ff', '#ff2a85', '#ffd700', '#a855f7'];
    for (let i = 0; i < skylineCount; i++) {
      const tx = (i / skylineCount) * w + (rand() - 0.5) * 6;
      const distFromCenter = Math.abs((tx + 6) - sunX) / (w * 0.5);
      // Dip skyline in the center so the cyber sun remains dramatic & unobstructed
      const centerDip = Math.min(1, Math.max(0.28, (distFromCenter - 0.05) * 1.6));
      const tw = 9 + rand() * 14;
      const th = (12 + rand() * 34) * centerDip;
      const ty = sunY - th;

      bctx.fillStyle = distFromCenter < 0.3 ? '#110626' : '#090319';
      bctx.fillRect(tx, ty, tw, th);

      // Subtle rooftop rim highlight
      const accent = towerColors[Math.floor(rand() * towerColors.length)];
      bctx.fillStyle = accent;
      bctx.globalAlpha = 0.38;
      bctx.fillRect(tx, ty, tw, 1.1);
      bctx.globalAlpha = 1;

      // Occasional spire antenna
      if (rand() < 0.36 && th > 16) {
        const spX = tx + tw * (0.3 + rand() * 0.4);
        const spH = 4 + rand() * 9;
        bctx.strokeStyle = 'rgba(200, 180, 255, 0.38)';
        bctx.lineWidth = 0.7;
        bctx.beginPath();
        bctx.moveTo(spX, ty);
        bctx.lineTo(spX, ty - spH);
        bctx.stroke();
        bctx.fillStyle = rand() < 0.5 ? '#ff2a85' : '#00f0ff';
        bctx.globalAlpha = 0.7;
        bctx.fillRect(spX - 0.7, ty - spH - 0.7, 1.4, 1.4);
        bctx.globalAlpha = 1;
      }

      // Pinpoint distant window clusters
      const cols = Math.max(1, Math.floor((tw - 3) / 3.2));
      const rows = Math.max(1, Math.floor((th - 4) / 3.6));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (rand() < 0.38) {
            bctx.fillStyle = rand() < 0.7 ? accent : '#ffe8a3';
            bctx.globalAlpha = 0.25 + rand() * 0.45;
            bctx.fillRect(tx + 2 + c * 3.1, ty + 3 + r * 3.5, 1.4, 1.5);
          }
        }
      }
      bctx.globalAlpha = 1;
    }

    // Horizon Neon City Light-Pollution Haze
    const horizonHaze = bctx.createLinearGradient(0, sunY - 20, 0, sunY + 26);
    horizonHaze.addColorStop(0, 'rgba(255, 42, 133, 0)');
    horizonHaze.addColorStop(0.42, 'rgba(255, 42, 133, 0.34)');
    horizonHaze.addColorStop(0.56, 'rgba(0, 240, 255, 0.16)');
    horizonHaze.addColorStop(1, 'rgba(0, 240, 255, 0)');
    bctx.fillStyle = horizonHaze;
    bctx.fillRect(0, sunY - 20, w, 46);

    // 5. Enhanced 3D Perspective Ground Plane
    const groundY = horizonY;
    const floorGrad = bctx.createLinearGradient(0, groundY, 0, h);
    floorGrad.addColorStop(0, '#14062b');
    floorGrad.addColorStop(0.22, '#0d0420');
    floorGrad.addColorStop(0.65, '#070214');
    floorGrad.addColorStop(1, '#04010a');
    bctx.fillStyle = floorGrad;
    bctx.fillRect(0, groundY, w, h - groundY);

    // Center highway horizon reflection sheen
    const reflGrad = bctx.createLinearGradient(0, groundY, 0, h * 0.72);
    reflGrad.addColorStop(0, 'rgba(255, 42, 133, 0.22)');
    reflGrad.addColorStop(0.35, 'rgba(139, 92, 246, 0.08)');
    reflGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    bctx.fillStyle = reflGrad;
    bctx.beginPath();
    bctx.moveTo(w * 0.44, groundY);
    bctx.lineTo(w * 0.56, groundY);
    bctx.lineTo(w * 0.78, h * 0.72);
    bctx.lineTo(w * 0.22, h * 0.72);
    bctx.closePath();
    bctx.fill();

    // Faint receding city-sector radial gridlines flanking the highway
    bctx.strokeStyle = 'rgba(168, 85, 247, 0.12)';
    bctx.lineWidth = 0.8;
    bctx.beginPath();
    const outerLanes = [-2.2, -3.2, -4.4, -6.0, 2.2, 3.2, 4.4, 6.0];
    for (let i = 0; i < outerLanes.length; i++) {
      const topP = this.getScreenPos(outerLanes[i], 3000, 0);
      const botP = this.getScreenPos(outerLanes[i], 25, 0);
      bctx.moveTo(topP.x, topP.y);
      bctx.lineTo(botP.x, botP.y);
    }
    bctx.stroke();

    // Crisp horizon seam glow line
    const seamGrad = bctx.createLinearGradient(0, 0, w, 0);
    seamGrad.addColorStop(0, 'rgba(0, 240, 255, 0.12)');
    seamGrad.addColorStop(0.28, 'rgba(255, 42, 133, 0.55)');
    seamGrad.addColorStop(0.5, 'rgba(255, 215, 0, 0.65)');
    seamGrad.addColorStop(0.72, 'rgba(255, 42, 133, 0.55)');
    seamGrad.addColorStop(1, 'rgba(0, 240, 255, 0.12)');
    bctx.fillStyle = seamGrad;
    bctx.fillRect(0, groundY - 0.5, w, 1.4);
  }

  // --- Rendering Engine ---
  render() {
    const ctx = this.ctx;
    const w = this.renderWidth;
    const h = this.renderHeight;
    if (!ctx || !w || !h) return;

    if (!this._bgCanvas || this._bgW !== w || this._bgH !== h) {
      this._buildBackdrop(w, h);
    }

    ctx.save();
    ctx.setTransform(this.renderScaleX || 1, 0, 0, this.renderScaleY || 1, 0, 0);

    // Screen Shake Offset
    if (this.screenShake > 0) {
      const sx = (Math.random() - 0.5) * this.screenShake;
      const sy = (Math.random() - 0.5) * this.screenShake;
      ctx.translate(sx, sy);
    }

    // 1. Blit 2x HiDPI Cached Sky, Sun, Mountains, Distant Skyline & Floor
    ctx.drawImage(this._bgCanvas, 0, 0, w, h);

    // Sweeping City Searchlights (translucent cones rising from behind skyline, zero shadowBlur)
    const horizonY = h * 0.36;
    const beams = [
      { x: w * 0.16, sway: 0.24, speed: 0.42, phase: 0.3, color: '0, 240, 255', alpha: 0.055 },
      { x: w * 0.83, sway: 0.22, speed: 0.37, phase: 2.1, color: '255, 42, 133', alpha: 0.05 },
      { x: w * 0.34, sway: 0.16, speed: 0.29, phase: 4.0, color: '168, 85, 247', alpha: 0.04 }
    ];
    for (let i = 0; i < beams.length; i++) {
      const bm = beams[i];
      const ang = -Math.PI / 2 + Math.sin(this.gameTime * bm.speed + bm.phase) * bm.sway;
      const len = h * 0.44;
      const topX = bm.x + Math.cos(ang) * len;
      const topY = horizonY + Math.sin(ang) * len;
      const spread = 24;
      const bg = ctx.createLinearGradient(bm.x, horizonY, topX, topY);
      bg.addColorStop(0, `rgba(${bm.color}, ${bm.alpha})`);
      bg.addColorStop(1, `rgba(${bm.color}, 0)`);
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(bm.x - 2, horizonY);
      ctx.lineTo(topX - spread, topY);
      ctx.lineTo(topX + spread, topY);
      ctx.lineTo(bm.x + 2, horizonY);
      ctx.closePath();
      ctx.fill();
    }

    // Dynamic Speed-Tier Atmosphere Glow (zero shadowBlur)
    if (this.overdriveTimer > 0 || this.gameTime >= 80) {
      const pulse = 0.8 + 0.2 * Math.sin(this.gameTime * 3);
      let tintRgb = '0, 240, 255';
      let tintAlpha = 0.08;
      if (this.overdriveTimer > 0) {
        tintRgb = '255, 0, 85';
        tintAlpha = 0.14;
      } else if (this.gameTime >= 120) {
        tintRgb = '255, 42, 133';
        tintAlpha = 0.10;
      }
      const atmoGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 55);
      atmoGrad.addColorStop(0, `rgba(${tintRgb}, ${tintAlpha * pulse * 0.45})`);
      atmoGrad.addColorStop(0.65, `rgba(${tintRgb}, ${tintAlpha * pulse})`);
      atmoGrad.addColorStop(1, `rgba(${tintRgb}, 0)`);
      ctx.fillStyle = atmoGrad;
      ctx.fillRect(0, 0, w, horizonY + 55);
    }

    // Twinkling Starfield (Zero shadowBlur, subtle + glint on largest stars)
    if (this.stars && this.stars.length) {
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        const twinkle = 0.32 + 0.68 * Math.sin(this.gameTime * s.speed + s.phase);
        const sx = s.x * w;
        const sy = s.y * h;
        ctx.globalAlpha = Math.max(0.08, twinkle);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
        ctx.fill();
        if (s.size > 1.55 && twinkle > 0.72) {
          const gl = s.size * 2.4;
          ctx.fillRect(sx - gl, sy - 0.35, gl * 2, 0.7);
          ctx.fillRect(sx - 0.35, sy - gl, 0.7, gl * 2);
        }
      }
      ctx.globalAlpha = 1;
    }

    // Distant Flying Hover-Traffic Light Streaks
    if (this.skyTraffic && this.skyTraffic.length) {
      for (let i = 0; i < this.skyTraffic.length; i++) {
        const t = this.skyTraffic[i];
        const tx = t.x * w;
        const ty = t.y * h;
        const tailX = tx - t.dir * t.len;
        const tg = ctx.createLinearGradient(tx, ty, tailX, ty);
        tg.addColorStop(0, t.color);
        tg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.globalAlpha = t.alpha;
        ctx.fillStyle = tg;
        ctx.fillRect(Math.min(tx, tailX), ty - 0.6, t.len, 1.3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(tx - 0.8, ty - 0.8, 1.6, 1.6);
      }
      ctx.globalAlpha = 1;
    }

    // 2B. Cyber Scenery Skyscrapers (Flanking the track beyond guardrails)
    this.renderBuildings(ctx);

    // Outer Guardrails / Track Boundaries (Zero-shadowBlur double glow pass)
    for (let sIdx = 0; sIdx < 2; sIdx++) {
      const side = sIdx === 0 ? -1.55 : 1.55;
      const topP = this.getScreenPos(side, 3000, 0);
      const botP = this.getScreenPos(side, 25, 0);
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(topP.x, topP.y);
      ctx.lineTo(botP.x, botP.y);
      ctx.stroke();

      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(topP.x, topP.y);
      ctx.lineTo(botP.x, botP.y);
      ctx.stroke();
    }

    // Trackside Neon Guardrail Pylons / Light Posts (far-to-near, zero shadowBlur)
    const pylonStart = 1600 - (this.pylonOffset % 160);
    for (let pz = pylonStart; pz >= 30; pz -= 160) {
      if (pz > 1600) continue;
      const pIdx = Math.round((pz + this.pylonOffset) / 160);
      const isAlt = (pIdx % 2) === 0;
      const capColor = this.overdriveTimer > 0 ? '#ff0055' : (isAlt ? '#00f0ff' : '#ff2a85');
      const haloColor = this.overdriveTimer > 0 ? 'rgba(255, 0, 85, 0.28)' : (isAlt ? 'rgba(0, 240, 255, 0.26)' : 'rgba(255, 42, 133, 0.26)');
      for (let sIdx = 0; sIdx < 2; sIdx++) {
        const side = sIdx === 0 ? -1.58 : 1.58;
        const bp = this.getScreenPos(side, pz, 0);
        const pf = bp.factor;
        if (pf < 0.05) continue;
        const postW = Math.max(1.2, 3.2 * pf);
        const postH = 30 * pf;
        const capR = Math.max(1.2, 3.2 * pf);

        ctx.fillStyle = '#120a24';
        ctx.fillRect(bp.x - postW / 2, bp.y - postH, postW, postH);

        ctx.fillStyle = haloColor;
        ctx.beginPath();
        ctx.arc(bp.x, bp.y - postH, capR * 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = capColor;
        ctx.beginPath();
        ctx.arc(bp.x, bp.y - postH, capR, 0, Math.PI * 2);
        ctx.fill();

        // Guardrail light reflection dot
        ctx.fillStyle = haloColor;
        ctx.fillRect(bp.x - postW * 1.4, bp.y - 1.5, postW * 2.8, Math.max(1, 2.5 * pf));
      }
    }

    // Active Target-Lane Floor Glow
    const laneLeftTop = this.getScreenPos(this.targetLane - 0.48, 1600, 0);
    const laneRightTop = this.getScreenPos(this.targetLane + 0.48, 1600, 0);
    const laneLeftBot = this.getScreenPos(this.targetLane - 0.48, 25, 0);
    const laneRightBot = this.getScreenPos(this.targetLane + 0.48, 25, 0);
    const activeLaneGrad = ctx.createLinearGradient(0, laneLeftTop.y, 0, laneLeftBot.y);
    if (this.overdriveTimer > 0) {
      activeLaneGrad.addColorStop(0, 'rgba(255, 0, 85, 0)');
      activeLaneGrad.addColorStop(1, 'rgba(255, 0, 85, 0.09)');
    } else {
      activeLaneGrad.addColorStop(0, 'rgba(0, 240, 255, 0)');
      activeLaneGrad.addColorStop(1, 'rgba(0, 240, 255, 0.075)');
    }
    ctx.fillStyle = activeLaneGrad;
    ctx.beginPath();
    ctx.moveTo(laneLeftTop.x, laneLeftTop.y);
    ctx.lineTo(laneRightTop.x, laneRightTop.y);
    ctx.lineTo(laneRightBot.x, laneRightBot.y);
    ctx.lineTo(laneLeftBot.x, laneLeftBot.y);
    ctx.closePath();
    ctx.fill();

    // Inner Lane Lines (-0.5, 0.5)
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    [-0.5, 0.5].forEach(side => {
      const topP = this.getScreenPos(side, 3000, 0);
      const botP = this.getScreenPos(side, 25, 0);
      ctx.moveTo(topP.x, topP.y);
      ctx.lineTo(botP.x, botP.y);
    });
    ctx.stroke();

    // Horizontal Moving Perspective Gridlines (Zero shadowBlur)
    for (let z = 25 + (this.groundGridOffset % 40); z < 2600; z += 40) {
      const left = this.getScreenPos(-1.55, z, 0);
      const right = this.getScreenPos(1.55, z, 0);
      const alpha = Math.min(0.65, Math.max(0.08, 120 / z));
      ctx.strokeStyle = `rgba(255, 0, 127, ${alpha})`;
      ctx.lineWidth = Math.max(0.8, Math.min(2.5, 80 / z));
      ctx.beginPath();
      ctx.moveTo(left.x, left.y);
      ctx.lineTo(right.x, right.y);
      ctx.stroke();
    }

    // Animated Glossy Lane Chevrons streaming toward camera
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let cz = 40 + (this.pylonOffset % 160); cz < 1600; cz += 160) {
      const alpha = Math.min(0.24, Math.max(0.03, 75 / cz));
      ctx.strokeStyle = this.overdriveTimer > 0
        ? `rgba(255, 0, 85, ${alpha})`
        : `rgba(0, 240, 255, ${alpha})`;
      ctx.lineWidth = Math.max(0.9, Math.min(2.4, 90 / cz));
      ctx.beginPath();
      for (let lane = -1; lane <= 1; lane++) {
        const tip = this.getScreenPos(lane, Math.max(25, cz - 28), 0);
        const wingL = this.getScreenPos(lane - 0.24, cz, 0);
        const wingR = this.getScreenPos(lane + 0.24, cz, 0);
        ctx.moveTo(wingL.x, wingL.y);
        ctx.lineTo(tip.x, tip.y);
        ctx.lineTo(wingR.x, wingR.y);
      }
      ctx.stroke();
    }

    // 3. Render Collectibles & Power-Ups (Sorted Far to Near, zero shadowBlur for mobile FPS)
    this.collectibles.sort((a, b) => b.z - a.z);
    this.collectibles.forEach(item => {
      const p = this.getScreenPos(item.lane, item.z, item.y);
      const size = 26 * p.factor;
      if (size < 1.1) return;

      // Soft colored floor reflection under collectible
      const gp = this.getScreenPos(item.lane, item.z, 0);
      const reflColor = (item.type === 'coin' || item.type === 'magnet')
        ? 'rgba(255, 215, 0, 0.22)'
        : (item.type === 'overdrive' ? 'rgba(255, 0, 85, 0.24)' : 'rgba(0, 240, 255, 0.22)');
      ctx.fillStyle = reflColor;
      ctx.beginPath();
      ctx.ellipse(gp.x, gp.y, size * 0.95, Math.max(1.5, size * 0.26), 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(p.x, p.y);

      if (item.type === 'coin') {
        // --- 3D ROTATING GOLD PGT TOKEN ---
        const spinAngle = this.gameTime * 4.5 + item.z * 0.03;
        const cosSpin = Math.cos(spinAngle);
        const scaleX = Math.abs(cosSpin);

        ctx.save();
        // Lightweight alpha outer corona halo
        ctx.fillStyle = 'rgba(255, 215, 0, 0.20)';
        ctx.beginPath();
        ctx.arc(0, 0, size * 1.38, 0, Math.PI * 2);
        ctx.fill();

        // 3D Rim / Thickness when viewed at an angle
        if (scaleX > 0.12) {
          const rimOffset = (cosSpin >= 0 ? 1 : -1) * (1 - scaleX) * 3.5 * p.factor;
          ctx.fillStyle = '#b8860b';
          ctx.beginPath();
          ctx.ellipse(rimOffset, 0, Math.max(0.8, size * scaleX), size, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Coin Outer Bevel Ring with Metallic Gradient
        const coinGrad = ctx.createLinearGradient(-size * scaleX, -size, size * scaleX, size);
        coinGrad.addColorStop(0, '#ffe875');
        coinGrad.addColorStop(0.3, '#ffd700');
        coinGrad.addColorStop(0.7, '#ff9900');
        coinGrad.addColorStop(1, '#b8860b');

        ctx.fillStyle = coinGrad;
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.max(0.8, size * scaleX), size, 0, 0, Math.PI * 2);
        ctx.fill();

        // Inner Recessed Coin Chamber (Embossed look)
        if (scaleX > 0.22) {
          const innerR = size * 0.78;
          const innerGrad = ctx.createRadialGradient(0, 0, innerR * 0.2, 0, 0, innerR);
          innerGrad.addColorStop(0, '#fff4a3');
          innerGrad.addColorStop(0.55, '#ffd700');
          innerGrad.addColorStop(1, '#d48800');

          ctx.fillStyle = innerGrad;
          ctx.beginPath();
          ctx.ellipse(0, 0, Math.max(0.8, innerR * scaleX), innerR, 0, 0, Math.PI * 2);
          ctx.fill();

          // Stylized Embossed 5 PGT
          ctx.save();
          ctx.scale(scaleX, 1);
          ctx.font = `900 ${Math.max(8, Math.floor(size * 1.1))}px "Segoe UI", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          // Emboss shadow
          ctx.fillStyle = '#5c3700';
          ctx.fillText('5', 0.6 * p.factor, 0.6 * p.factor);
          // Highlight
          ctx.fillStyle = '#ffffff';
          ctx.fillText('5', 0, 0);
          ctx.restore();

          // Specular Glint Spark
          const glintPhase = (this.gameTime * 3 + item.z * 0.05) % (Math.PI * 2);
          if (glintPhase < 0.65) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.beginPath();
            ctx.arc(-size * 0.35 * scaleX, -size * 0.35, 2.5 * p.factor, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();

      } else if (item.type === 'shard') {
        // --- FACETED CYAN QUANTUM SHARD ---
        const bob = Math.sin(this.gameTime * 6 + item.z * 0.04) * 3 * p.factor;
        const spin = this.gameTime * 3 + item.z * 0.02;
        const scaleX = Math.abs(Math.sin(spin)) * 0.35 + 0.65;

        ctx.save();
        ctx.translate(0, bob);

        const w2 = size * 0.85 * scaleX;
        const h2 = size * 1.35;

        // Lightweight alpha diamond halo
        ctx.fillStyle = 'rgba(0, 240, 255, 0.22)';
        ctx.beginPath();
        ctx.moveTo(0, -h2 * 1.28);
        ctx.lineTo(w2 * 1.45, 0);
        ctx.lineTo(0, h2 * 1.28);
        ctx.lineTo(-w2 * 1.45, 0);
        ctx.closePath();
        ctx.fill();

        // Top-left facet
        ctx.fillStyle = '#bbfaff';
        ctx.beginPath();
        ctx.moveTo(0, -h2);
        ctx.lineTo(-w2, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();

        // Top-right facet (Bright specular shine)
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, -h2);
        ctx.lineTo(w2, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();

        // Bottom-left facet
        ctx.fillStyle = '#00c8e6';
        ctx.beginPath();
        ctx.moveTo(-w2, 0);
        ctx.lineTo(0, h2);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();

        // Bottom-right facet (Deep neon cyan)
        ctx.fillStyle = '#008ba3';
        ctx.beginPath();
        ctx.moveTo(w2, 0);
        ctx.lineTo(0, h2);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();

        // Core glowing energy axis
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4 * p.factor;
        ctx.beginPath();
        ctx.moveTo(0, -h2);
        ctx.lineTo(0, h2);
        ctx.stroke();

        ctx.restore();

      } else if (item.type === 'shield') {
        // --- ROTATING 3D NEON ENERGY SHIELD MEDALLION ---
        const bob = Math.sin(this.gameTime * 5.5 + item.z * 0.04) * 4 * p.factor;
        const spin = this.gameTime * 3.5 + item.z * 0.03;
        const scaleX = Math.abs(Math.sin(spin)) * 0.4 + 0.6;

        ctx.save();
        ctx.translate(0, bob);
        ctx.scale(scaleX, 1);

        // Lightweight alpha halo
        ctx.fillStyle = 'rgba(0, 240, 255, 0.22)';
        ctx.beginPath();
        ctx.arc(0, 0, size * 1.45, 0, Math.PI * 2);
        ctx.fill();

        // Outer Hexagonal Crest
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2.5 * p.factor;
        ctx.fillStyle = 'rgba(0, 240, 255, 0.28)';
        ctx.beginPath();
        for (let a = 0; a < 6; a++) {
          const angle = a * Math.PI / 3;
          const hx = Math.cos(angle) * (size * 1.05);
          const hy = Math.sin(angle) * (size * 1.05);
          if (a === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Procedural Vector Shield Emblem
        const sW = size * 0.42;
        const sH = size * 0.52;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, -sH);
        ctx.lineTo(sW, -sH * 0.5);
        ctx.lineTo(sW, sH * 0.1);
        ctx.quadraticCurveTo(sW * 0.8, sH * 0.7, 0, sH);
        ctx.quadraticCurveTo(-sW * 0.8, sH * 0.7, -sW, sH * 0.1);
        ctx.lineTo(-sW, -sH * 0.5);
        ctx.closePath();
        ctx.fill();
        // Inner blue cross
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(-sW * 0.18, -sH * 0.6, sW * 0.36, sH * 1.2);
        ctx.fillRect(-sW * 0.6, -sH * 0.18, sW * 1.2, sH * 0.36);
        ctx.restore();

      } else if (item.type === 'magnet') {
        // --- PULSING ELECTROMAGNETIC ATTRACTOR ---
        const bob = Math.sin(this.gameTime * 5.0 + item.z * 0.04) * 4 * p.factor;
        ctx.save();
        ctx.translate(0, bob);

        // Lightweight alpha halo
        ctx.fillStyle = 'rgba(255, 215, 0, 0.20)';
        ctx.beginPath();
        ctx.arc(0, 0, size * 1.4, 0, Math.PI * 2);
        ctx.fill();

        // Expanding electromagnetic aura ring
        const ringProg = ((this.gameTime * 2.8 + item.z * 0.03) % 1);
        ctx.strokeStyle = `rgba(255, 215, 0, ${1 - ringProg})`;
        ctx.lineWidth = 1.6 * p.factor;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(3, ringProg * size * 1.6), 0, Math.PI * 2);
        ctx.stroke();

        // Golden Attractor Core
        ctx.fillStyle = 'rgba(255, 215, 0, 0.3)';
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 2.2 * p.factor;
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.95, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Procedural Vector Horseshoe Magnet
        const mW = size * 0.36;
        const mH = size * 0.42;
        const legW = Math.max(2, size * 0.22);
        ctx.lineWidth = legW;
        ctx.strokeStyle = '#ff1744';
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.arc(0, 0, mW, 0, Math.PI);
        ctx.lineTo(-mW, -mH);
        ctx.moveTo(mW, 0);
        ctx.lineTo(mW, -mH);
        ctx.stroke();
        // Silver magnetic poles
        ctx.strokeStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-mW, -mH);
        ctx.lineTo(-mW, -mH + size * 0.18);
        ctx.moveTo(mW, -mH);
        ctx.lineTo(mW, -mH + size * 0.18);
        ctx.stroke();
        ctx.restore();

      } else if (item.type === 'overdrive') {
        // --- FIERY CYBER TURBO CRYSTAL ---
        const bob = Math.sin(this.gameTime * 6.5 + item.z * 0.04) * 4 * p.factor;
        ctx.save();
        ctx.translate(0, bob);

        // Lightweight alpha diamond halo
        ctx.fillStyle = 'rgba(255, 0, 85, 0.24)';
        ctx.beginPath();
        ctx.moveTo(0, -size * 1.6);
        ctx.lineTo(size * 1.32, 0);
        ctx.lineTo(0, size * 1.6);
        ctx.lineTo(-size * 1.32, 0);
        ctx.closePath();
        ctx.fill();

        // Diamond Overdrive Badge
        ctx.fillStyle = 'rgba(255, 0, 85, 0.35)';
        ctx.strokeStyle = '#ff0055';
        ctx.lineWidth = 2.5 * p.factor;
        ctx.beginPath();
        ctx.moveTo(0, -size * 1.25);
        ctx.lineTo(size * 0.95, 0);
        ctx.lineTo(0, size * 1.25);
        ctx.lineTo(-size * 0.95, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Procedural Vector Lightning Bolt
        const bH = size * 0.45;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-size * 0.12, -bH);
        ctx.lineTo(size * 0.22, -bH);
        ctx.lineTo(size * 0.04, -size * 0.05);
        ctx.lineTo(size * 0.32, -size * 0.05);
        ctx.lineTo(-size * 0.22, bH);
        ctx.lineTo(-size * 0.04, size * 0.06);
        ctx.lineTo(-size * 0.26, size * 0.06);
        ctx.closePath();
        ctx.fill();

        // High-contrast 2X label below bolt
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 ${Math.max(8, Math.floor(size * 0.72))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('2X', 0, size * 0.62);
        ctx.restore();
      }

      ctx.restore();
    });

    // 3B. Render Magnet Lightning Arcs (if magnet is active)
    if (this.magnetTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#00f0ff';
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 8;
      ctx.lineWidth = 1.8;
      const pPos = this.getPlayerScreenPos();
      this.collectibles.forEach(item => {
        if (item.z >= 60 && item.z <= 420) {
          const iPos = this.getScreenPos(item.lane, item.z, item.y);
          this.drawLightning(ctx, pPos.x, pPos.y - 20, iPos.x, iPos.y);
        }
      });
      ctx.restore();
    }

    // 4. Render Obstacles (Sorted Far to Near)
    this.obstacles.sort((a, b) => b.z - a.z);
    this.obstacles.forEach(obs => {
      if (obs.type === 'singularity_wall') {
        // Unavoidable Terminal Firewall
        const p = this.getScreenPos(0, obs.z, 0);
        const wallW = w * 1.2;
        const wallH = h * 0.9;
        ctx.save();
        ctx.fillStyle = 'rgba(255, 0, 50, 0.85)';
        ctx.shadowColor = '#ff0033';
        ctx.shadowBlur = 35;
        ctx.fillRect((w - wallW) / 2, p.y - wallH, wallW, wallH);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.strokeRect((w - wallW) / 2, p.y - wallH, wallW, wallH);
        ctx.restore();
        return;
      }

      const p = this.getScreenPos(obs.lane, obs.z, 0);
      const factor = p.factor;
      const baseW = 100 * factor;

      ctx.save();
      ctx.translate(p.x, p.y);
      // Smooth horizon fade-in so distant obstacles emerge crisply (~0.55 at spawn, 1.0 by z <= 2200)
      ctx.globalAlpha = Math.min(1, Math.max(0.55, (2650 - obs.z) / 450));

      if (obs.type === 'lowBarrier') {
        // --- LOW ROAD HURDLE (JUMP OVER) ---
        const bH = 28 * factor;
        const railH = Math.max(1.5, 3 * factor);
        ctx.fillStyle = '#ff2a00';
        ctx.fillRect(-baseW / 2, -bH, baseW, bH);
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = Math.max(1.0, 2 * factor);
        ctx.strokeRect(-baseW / 2, -bH, baseW, bH);

        // Warning Hazard Stripes
        ctx.fillStyle = '#000';
        for (let x = -baseW / 2 + 6 * factor; x < baseW / 2; x += 14 * factor) {
          ctx.fillRect(x, -bH, 5 * factor, bH);
        }

        // Top Neon Amber Rail
        ctx.fillStyle = '#ffd700';
        ctx.fillRect(-baseW / 2, -bH - railH, baseW, railH);

        // Warm amber glossy ground reflection
        const bRefl = ctx.createLinearGradient(0, 0, 0, 14 * factor);
        bRefl.addColorStop(0, 'rgba(255, 180, 0, 0.26)');
        bRefl.addColorStop(1, 'rgba(255, 180, 0, 0)');
        ctx.fillStyle = bRefl;
        ctx.fillRect(-baseW * 0.48, 0, baseW * 0.96, 14 * factor);

      } else if (obs.type === 'highLaser') {
        // --- CALIBRATED OVERHEAD ELECTRIC LASER FENCE (SLIDE UNDER) ---
        // Twice smaller: calibrated from ground clearance (-22) up to -70
        const gateTop = -70 * factor;
        const gateBottom = -22 * factor; // Clear opening for sliding underneath
        const gateH = gateBottom - gateTop;
        const pylonW = 9 * factor;
        const pylonLeft = -baseW * 0.62;
        const pylonRight = baseW * 0.62 - pylonW;
        const spanW = baseW * 1.24;

        ctx.save();

        // 1. Heavy Industrial Side Pylons (Ground y=0 up to gateTop)
        ctx.fillStyle = '#180628';
        ctx.fillRect(pylonLeft, gateTop - 4 * factor, pylonW, -gateTop + 4 * factor);
        ctx.fillRect(pylonRight, gateTop - 4 * factor, pylonW, -gateTop + 4 * factor);

        // Pylon Neon Violet Edge Trim
        ctx.strokeStyle = '#d000ff';
        ctx.lineWidth = 1.4 * factor;
        ctx.strokeRect(pylonLeft, gateTop - 4 * factor, pylonW, -gateTop + 4 * factor);
        ctx.strokeRect(pylonRight, gateTop - 4 * factor, pylonW, -gateTop + 4 * factor);

        // Pylon Pulsing Energy Coils
        ctx.fillStyle = '#ff00ff';
        [-34, -54].forEach(cy => {
          ctx.fillRect(pylonLeft - 1.5 * factor, cy * factor, pylonW + 3 * factor, 5 * factor);
          ctx.fillRect(pylonRight - 1.5 * factor, cy * factor, pylonW + 3 * factor, 5 * factor);
        });

        // 2. High-Voltage Electric Forcefield Barrier (Fills from -22 up to -70)
        const fieldGrad = ctx.createLinearGradient(0, gateTop, 0, gateBottom);
        fieldGrad.addColorStop(0, 'rgba(208, 0, 255, 0.45)');
        fieldGrad.addColorStop(0.5, 'rgba(255, 0, 127, 0.35)');
        fieldGrad.addColorStop(1, 'rgba(208, 0, 255, 0.5)');
        ctx.fillStyle = fieldGrad;
        ctx.fillRect(pylonLeft + pylonW, gateTop, spanW - pylonW * 2, gateH);

        // Electric Hazard Grid Mesh
        ctx.strokeStyle = 'rgba(255, 0, 255, 0.3)';
        ctx.lineWidth = Math.max(0.5, 1.0 * factor);
        ctx.beginPath();
        for (let gx = pylonLeft + pylonW + 15 * factor; gx < pylonRight; gx += 20 * factor) {
          ctx.moveTo(gx, gateTop);
          ctx.lineTo(gx, gateBottom);
        }
        for (let gy = gateTop + 16 * factor; gy < gateBottom; gy += 16 * factor) {
          ctx.moveTo(pylonLeft + pylonW, gy);
          ctx.lineTo(pylonRight, gy);
        }
        ctx.stroke();

        // 3. Glowing Multi-Tier Horizontal Laser Beams
        const beamH = Math.max(1.4, 4 * factor);
        [-34, -54].forEach(beamLvl => {
          const by = beamLvl * factor;
          ctx.fillStyle = 'rgba(255, 0, 255, 0.35)';
          ctx.fillRect(pylonLeft + pylonW, by - beamH * 0.9, spanW - pylonW * 2, beamH * 1.8);
          ctx.fillStyle = '#ff00ff';
          ctx.fillRect(pylonLeft + pylonW, by - beamH * 0.5, spanW - pylonW * 2, beamH);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(pylonLeft + pylonW, by - beamH * 0.25, spanW - pylonW * 2, beamH * 0.5);
        });

        // 4. Overhead Structural Crossbar with Hazard Beacons (No text)
        ctx.fillStyle = '#2b0945';
        ctx.fillRect(pylonLeft, gateTop - 7 * factor, spanW, 7 * factor);
        ctx.strokeStyle = '#ff00ff';
        ctx.lineWidth = 1.4 * factor;
        ctx.strokeRect(pylonLeft, gateTop - 7 * factor, spanW, 7 * factor);

        // Overhead Hazard Beacon Nodes
        ctx.fillStyle = '#ffd700';
        [-spanW * 0.28, 0, spanW * 0.28].forEach(bx => {
          ctx.beginPath();
          ctx.arc(bx, gateTop - 3.5 * factor, 2.5 * factor, 0, Math.PI * 2);
          ctx.fill();
        });

        // 5. Ground Clearance Laser Projection (Brightened cyan slide cue)
        const groundGlow = ctx.createLinearGradient(0, gateBottom, 0, 0);
        groundGlow.addColorStop(0, 'rgba(0, 240, 255, 0.38)');
        groundGlow.addColorStop(1, 'rgba(0, 240, 255, 0.0)');
        ctx.fillStyle = groundGlow;
        ctx.fillRect(pylonLeft + pylonW, gateBottom, spanW - pylonW * 2, -gateBottom);

        ctx.restore();
      } else if (obs.type === 'fullWall') {
        // --- REINFORCED HEAVY CYBER BLAST WALL (IMPASSABLE: MUST SWITCH LANE) ---
        const wallH = 110 * factor;
        const wallW = baseW * 1.15;
        const halfW = wallW / 2;
        const pylonW = Math.max(2.0, 10 * factor);

        ctx.save();

        // 1. Heavy Industrial Steel Columns (Left & Right Anchors)
        ctx.fillStyle = '#240826';
        ctx.fillRect(-halfW, -wallH, pylonW, wallH);
        ctx.fillRect(halfW - pylonW, -wallH, pylonW, wallH);

        ctx.strokeStyle = '#ff2a6d';
        ctx.lineWidth = Math.max(1.0, 1.8 * factor);
        ctx.strokeRect(-halfW, -wallH, pylonW, wallH);
        ctx.strokeRect(halfW - pylonW, -wallH, pylonW, wallH);

        // 2. High-Contrast Crimson Armored Center Barrier Face (visible at 2500Z)
        const faceX = -halfW + pylonW;
        const faceW = wallW - pylonW * 2;
        const faceGrad = ctx.createLinearGradient(0, -wallH, 0, 0);
        faceGrad.addColorStop(0, 'rgba(195, 16, 72, 0.92)');
        faceGrad.addColorStop(0.5, 'rgba(115, 8, 48, 0.88)');
        faceGrad.addColorStop(1, 'rgba(215, 20, 82, 0.96)');
        ctx.fillStyle = faceGrad;
        ctx.fillRect(faceX, -wallH, faceW, wallH);

        ctx.strokeStyle = '#ff3377';
        ctx.lineWidth = Math.max(1.2, 2.2 * factor);
        ctx.strokeRect(faceX, -wallH, faceW, wallH);

        // 3. Diagonal Warning Hazard Cross-Trusses (Reinforced X-Brace)
        ctx.strokeStyle = 'rgba(255, 120, 60, 0.78)';
        ctx.lineWidth = Math.max(1.0, 5 * factor);
        ctx.beginPath();
        ctx.moveTo(faceX, 0);
        ctx.lineTo(faceX + faceW, -wallH);
        ctx.moveTo(faceX + faceW, 0);
        ctx.lineTo(faceX, -wallH);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.lineWidth = Math.max(0.8, 1.6 * factor);
        ctx.beginPath();
        ctx.moveTo(faceX, 0);
        ctx.lineTo(faceX + faceW, -wallH);
        ctx.moveTo(faceX + faceW, 0);
        ctx.lineTo(faceX, -wallH);
        ctx.stroke();

        // 4. Procedural Crimson/White Hazard X-Plate (Unmistakably a wall, never looks like a gold coin)
        const signY = -wallH * 0.50;
        const signR = 19 * factor;
        if (signR >= 2.0) {
          ctx.save();
          ctx.translate(0, signY);

          ctx.fillStyle = '#ff0044';
          ctx.fillRect(-signR, -signR, signR * 2, signR * 2);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1.0, 1.8 * factor);
          ctx.strokeRect(-signR, -signR, signR * 2, signR * 2);

          // Bold white 'X' inside hazard plate
          const xPad = signR * 0.55;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1.2, 3.2 * factor);
          ctx.beginPath();
          ctx.moveTo(-xPad, -xPad);
          ctx.lineTo(xPad, xPad);
          ctx.moveTo(xPad, -xPad);
          ctx.lineTo(-xPad, xPad);
          ctx.stroke();
          ctx.restore();
        }

        // 6. Overhead Strobe Warning Lights
        const strobePulse = (Math.sin(this.gameTime * 10) + 1) * 0.5;
        const beaconColor = strobePulse > 0.4 ? '#ff2a6d' : '#ff7799';
        ctx.fillStyle = beaconColor;

        // Top structural cap rail
        const capH = Math.max(1.5, 4 * factor);
        ctx.fillRect(-halfW, -wallH - capH, wallW, capH);

        // Top Corner & Center Warning Beacons
        const beaconR = Math.max(1.2, 3.5 * factor);
        [-halfW + pylonW / 2, 0, halfW - pylonW / 2].forEach(bx => {
          ctx.beginPath();
          ctx.arc(bx, -wallH - capH - beaconR * 0.4, beaconR, 0, Math.PI * 2);
          ctx.fill();
        });

        // Subtle crimson glossy ground reflection
        const wRefl = ctx.createLinearGradient(0, 0, 0, 16 * factor);
        wRefl.addColorStop(0, 'rgba(255, 0, 68, 0.26)');
        wRefl.addColorStop(1, 'rgba(255, 0, 68, 0)');
        ctx.fillStyle = wRefl;
        ctx.fillRect(-halfW, 0, wallW, 16 * factor);

        ctx.restore();
      }
      ctx.restore();
    });

    // 4B. Render Radial Perspective Speed Lines (scales with speed & Overdrive)
    if (this.overdriveTimer > 0 || this.speed >= 25) {
      const speedIntensity = this.overdriveTimer > 0 ? 1.0 : Math.min(0.65, (this.speed - 25) / 35);
      const vpX = w / 2;
      const vpY = h * 0.36;
      const lineCount = 14;
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < lineCount; i++) {
        const angle = (i / lineCount) * Math.PI * 2 + 0.19;
        const cycle = (this.gameTime * (this.overdriveTimer > 0 ? 3.2 : 2.1) + i * 0.37) % 1;
        const rStart = 120 + (i % 3) * 35 + cycle * 150;
        const rEnd = rStart + 45 + (i % 2) * 30 + cycle * 20;
        const isHot = this.overdriveTimer > 0 && (i % 2 === 0);
        ctx.strokeStyle = isHot ? 'rgba(255, 0, 85, 1)' : 'rgba(0, 240, 255, 1)';
        ctx.globalAlpha = speedIntensity * Math.sin(cycle * Math.PI) * 0.55;
        ctx.lineWidth = this.overdriveTimer > 0 ? 2.2 : 1.6;
        ctx.beginPath();
        ctx.moveTo(vpX + Math.cos(angle) * rStart, vpY + Math.sin(angle) * rStart * 0.68);
        ctx.lineTo(vpX + Math.cos(angle) * rEnd, vpY + Math.sin(angle) * rEnd * 0.68);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5. Render Cyber-Ghost Afterimages & Player Character
    this.renderAfterimages(ctx);
    this.renderPlayer(ctx);

    // 6. Render Particles (zero shadowBlur for 60 FPS performance)
    ctx.shadowBlur = 0;
    this.particles.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1.0;

    // 7. Cyber Storm Glitch FX (Phase 5 terminal difficulty)
    if (this.glitchIntensity > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 0, 85, ${0.12 * this.glitchIntensity})`;
      for (let i = 0; i < 4; i++) {
        const gh = Math.random() * 20 + 5;
        const gy = Math.random() * h;
        ctx.fillRect(0, gy, w, gh);
      }
      ctx.restore();
    }

    // 8. Render Floating Score Popups & Stacked Top Notification Banners
    this.renderFloatingTexts(ctx);
    this.renderNotifications(ctx);

    // 9. Render On-Canvas Active Power-Up Badges
    this.renderPowerupBadges(ctx);

    ctx.restore();
  }

  drawRoundRect(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, Math.max(0, r));
    } else {
      ctx.rect(x, y, w, h);
    }
  }

  // --- Render Player Character (Cyberpunk Runner) ---
  renderPlayer(ctx) {
    const p = this.getPlayerScreenPos();
    const factor = p.factor;
    const bodyW = 36 * factor;
    const bodyH = (this.isSliding ? 22 : 48) * factor;

    // Ground position for shadow (stays anchored on track below jumping runner)
    const groundP = this.getScreenPos(this.laneX, 100, 0);
    const shadowScale = Math.max(0.3, 1.0 - (this.y / 90));

    // 1. Dynamic Drop Shadow on Ground
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${0.55 * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(groundP.x, groundP.y, bodyW * 0.85 * shadowScale, 6 * factor * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Runner Character Model
    ctx.save();
    ctx.translate(p.x, p.y);

    // Invulnerability Blinking Strobe (Recovery after shield break)
    if (this.invulnerableTimer > 0 && Math.floor(this.gameTime * 22) % 2 === 0) {
      ctx.globalAlpha = 0.35;
    }

    // Dynamic Lateral Banking / Leaning into lane changes
    const tilt = (this.targetLane - this.laneX) * 0.18;
    ctx.rotate(tilt);

    // Stride & Run Cycle
    const runFreq = 14 + this.speed * 0.35;
    const isGrounded = !this.isJumping && !this.isSliding;
    const runBob = isGrounded ? Math.sin(this.gameTime * runFreq * 2) * 2.2 * factor : 0;
    const stride = isGrounded ? Math.sin(this.gameTime * runFreq) : 0;

    ctx.translate(0, runBob);

    if (this.isSliding) {
      // --- SLIDING CYBER RUNNER ---
      const slideW = bodyW * 1.5;
      const slideH = 18 * factor;

      // Friction ground sparks
      ctx.save();
      ctx.fillStyle = '#ffd700';
      ctx.shadowColor = '#ffd700';
      ctx.shadowBlur = 8;
      for (let i = 0; i < 3; i++) {
        ctx.fillRect(-slideW * 0.5 + Math.random() * slideW, -2 + Math.random() * 3, 4 * factor, 2);
      }
      ctx.restore();

      // Jet exhaust firing backward
      ctx.save();
      ctx.fillStyle = '#00f0ff';
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(-slideW * 0.45, -slideH * 0.5);
      ctx.lineTo(-slideW * 0.8, -slideH * 0.5);
      ctx.lineTo(-slideW * 0.45, -slideH * 0.2);
      ctx.fill();
      ctx.restore();

      // Cybernetic Streamlined Body Shell
      ctx.save();
      const slideGrad = ctx.createLinearGradient(-slideW / 2, 0, slideW / 2, 0);
      slideGrad.addColorStop(0, '#101426');
      slideGrad.addColorStop(0.5, '#1d2645');
      slideGrad.addColorStop(1, '#00f0ff');
      ctx.fillStyle = slideGrad;
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      this.drawRoundRect(ctx, -slideW / 2, -slideH, slideW, slideH, 6 * factor);
      ctx.fill();

      // Front Energy Wedge Skidplate
      ctx.fillStyle = '#ff007f';
      ctx.shadowColor = '#ff007f';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(slideW * 0.35, -slideH);
      ctx.lineTo(slideW * 0.55, -slideH * 0.5);
      ctx.lineTo(slideW * 0.35, 0);
      ctx.closePath();
      ctx.fill();

      // Low Visor Glow
      ctx.fillStyle = '#ff007f';
      ctx.fillRect(-slideW * 0.1, -slideH * 0.75, slideW * 0.4, 4 * factor);
      ctx.restore();

    } else {
      // --- STANDING / RUNNING / JUMPING CYBER RUNNER ---

      // 1. Dual Jet Thrusters (Mounted on Back)
      const thrusterW = 6 * factor;
      const thrusterH = 16 * factor;
      const thrusterY = -bodyH * 0.7;

      // Jet nozzles
      ctx.fillStyle = '#1c2136';
      ctx.fillRect(-bodyW * 0.4, thrusterY, thrusterW, thrusterH);
      ctx.fillRect(bodyW * 0.4 - thrusterW, thrusterY, thrusterW, thrusterH);

      // Jet Flames
      if (this.overdriveTimer > 0) {
        // Massive Overdrive Turbo Flame
        const turboLen = (30 + Math.random() * 18) * factor;
        const turboGrad = ctx.createLinearGradient(0, thrusterY + thrusterH, 0, thrusterY + thrusterH + turboLen);
        turboGrad.addColorStop(0, '#ffffff');
        turboGrad.addColorStop(0.2, '#00f0ff');
        turboGrad.addColorStop(0.65, '#ff0055');
        turboGrad.addColorStop(1, 'rgba(255, 0, 85, 0)');

        ctx.save();
        ctx.fillStyle = turboGrad;
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 24;

        // Left turbo flame
        ctx.beginPath();
        ctx.moveTo(-bodyW * 0.4, thrusterY + thrusterH);
        ctx.lineTo(-bodyW * 0.4 + thrusterW / 2, thrusterY + thrusterH + turboLen);
        ctx.lineTo(-bodyW * 0.4 + thrusterW, thrusterY + thrusterH);
        ctx.fill();

        // Right turbo flame
        ctx.beginPath();
        ctx.moveTo(bodyW * 0.4 - thrusterW, thrusterY + thrusterH);
        ctx.lineTo(bodyW * 0.4 - thrusterW / 2, thrusterY + thrusterH + turboLen);
        ctx.lineTo(bodyW * 0.4, thrusterY + thrusterH);
        ctx.fill();
        ctx.restore();
      } else if (this.isJumping) {
        // High-energy jumping rocket boost
        const flameLen = (22 + Math.random() * 12) * factor;
        const flameGrad = ctx.createLinearGradient(0, thrusterY + thrusterH, 0, thrusterY + thrusterH + flameLen);
        flameGrad.addColorStop(0, '#ffffff');
        flameGrad.addColorStop(0.3, '#ff0055');
        flameGrad.addColorStop(0.8, '#ff9900');
        flameGrad.addColorStop(1, 'rgba(255, 0, 85, 0)');

        ctx.save();
        ctx.fillStyle = flameGrad;
        ctx.shadowColor = '#ff0055';
        ctx.shadowBlur = 18;

        // Left flame
        ctx.beginPath();
        ctx.moveTo(-bodyW * 0.4, thrusterY + thrusterH);
        ctx.lineTo(-bodyW * 0.4 + thrusterW / 2, thrusterY + thrusterH + flameLen);
        ctx.lineTo(-bodyW * 0.4 + thrusterW, thrusterY + thrusterH);
        ctx.fill();

        // Right flame
        ctx.beginPath();
        ctx.moveTo(bodyW * 0.4 - thrusterW, thrusterY + thrusterH);
        ctx.lineTo(bodyW * 0.4 - thrusterW / 2, thrusterY + thrusterH + flameLen);
        ctx.lineTo(bodyW * 0.4, thrusterY + thrusterH);
        ctx.fill();
        ctx.restore();
      } else {
        // Subtle plasma trail when sprinting
        const flameLen = (7 + Math.sin(this.gameTime * 25) * 3) * factor;
        ctx.save();
        ctx.fillStyle = '#00f0ff';
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 10;
        ctx.fillRect(-bodyW * 0.4 + 1, thrusterY + thrusterH, thrusterW - 2, flameLen);
        ctx.fillRect(bodyW * 0.4 - thrusterW + 1, thrusterY + thrusterH, thrusterW - 2, flameLen);
        ctx.restore();
      }

      // 2. Articulated Legs & Boots
      const legW = 6.5 * factor;
      const legH = 17 * factor;
      const hipY = -legH;

      if (this.isJumping) {
        // Airborne jump tuck pose: knees bent backward
        ctx.save();
        ctx.fillStyle = '#161b2e';
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 1.2 * factor;

        // Left tucked leg
        ctx.beginPath();
        ctx.moveTo(-bodyW * 0.28, hipY);
        ctx.lineTo(-bodyW * 0.4, hipY + legH * 0.5);
        ctx.lineTo(-bodyW * 0.2, hipY + legH * 0.9);
        ctx.stroke();

        // Right tucked leg
        ctx.beginPath();
        ctx.moveTo(bodyW * 0.28, hipY);
        ctx.lineTo(bodyW * 0.4, hipY + legH * 0.5);
        ctx.lineTo(bodyW * 0.2, hipY + legH * 0.9);
        ctx.stroke();

        // Neon cyber boots
        ctx.fillStyle = '#00f0ff';
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 8;
        ctx.fillRect(-bodyW * 0.32, hipY + legH * 0.85, 8 * factor, 4 * factor);
        ctx.fillRect(bodyW * 0.15, hipY + legH * 0.85, 8 * factor, 4 * factor);
        ctx.restore();
      } else {
        // Running stride pose
        const leftLegOffset = stride * 7 * factor;
        const rightLegOffset = -stride * 7 * factor;

        // Left Leg
        ctx.save();
        ctx.fillStyle = '#181e33';
        ctx.fillRect(-bodyW * 0.32, hipY, legW, legH + leftLegOffset * 0.4);
        // Left cyber boot with neon sole
        ctx.fillStyle = '#2a3454';
        ctx.fillRect(-bodyW * 0.34, hipY + legH + leftLegOffset * 0.4 - 4 * factor, legW + 3 * factor, 4 * factor);
        ctx.fillStyle = '#00f0ff';
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 6;
        ctx.fillRect(-bodyW * 0.34, hipY + legH + leftLegOffset * 0.4 - 1.5 * factor, legW + 3 * factor, 2 * factor);
        ctx.restore();

        // Right Leg
        ctx.save();
        ctx.fillStyle = '#181e33';
        ctx.fillRect(bodyW * 0.32 - legW, hipY, legW, legH + rightLegOffset * 0.4);
        // Right cyber boot with neon sole
        ctx.fillStyle = '#2a3454';
        ctx.fillRect(bodyW * 0.32 - legW - 1.5 * factor, hipY + legH + rightLegOffset * 0.4 - 4 * factor, legW + 3 * factor, 4 * factor);
        ctx.fillStyle = '#00f0ff';
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 6;
        ctx.fillRect(bodyW * 0.32 - legW - 1.5 * factor, hipY + legH + rightLegOffset * 0.4 - 1.5 * factor, legW + 3 * factor, 2 * factor);
        ctx.restore();
      }

      // 3. Torso Armor & Cybernetics
      const torsoY = -bodyH * 0.76;
      const torsoH = bodyH * 0.44;
      const torsoW = bodyW * 0.82;

      ctx.save();
      // Dark carbon armor plate
      const torsoGrad = ctx.createLinearGradient(-torsoW / 2, torsoY, torsoW / 2, torsoY + torsoH);
      torsoGrad.addColorStop(0, '#12182b');
      torsoGrad.addColorStop(0.5, '#1e2845');
      torsoGrad.addColorStop(1, '#0e1424');
      ctx.fillStyle = torsoGrad;
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      this.drawRoundRect(ctx, -torsoW / 2, torsoY, torsoW, torsoH, 5 * factor);
      ctx.fill();

      // Neon Armor Trim Lines
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.2 * factor;
      ctx.stroke();

      // Shoulder Pauldrons
      ctx.fillStyle = '#283659';
      ctx.beginPath();
      this.drawRoundRect(ctx, -bodyW * 0.52, torsoY - 2 * factor, 7 * factor, 10 * factor, 2 * factor);
      this.drawRoundRect(ctx, bodyW * 0.52 - 7 * factor, torsoY - 2 * factor, 7 * factor, 10 * factor, 2 * factor);
      ctx.fill();

      // Central PGT Reactor Core
      const coreY = torsoY + torsoH * 0.48;
      const corePulse = 0.8 + 0.2 * Math.sin(this.gameTime * 8);
      ctx.fillStyle = '#00f0ff';
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 14 * corePulse;
      ctx.beginPath();
      ctx.arc(0, coreY, 5 * factor * corePulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, coreY, 2.5 * factor, 0, Math.PI * 2);
      ctx.fill();

      // PGT Chest Emblem / Glow Circuit
      ctx.strokeStyle = 'rgba(255, 0, 127, 0.7)';
      ctx.lineWidth = 1 * factor;
      ctx.beginPath();
      ctx.moveTo(-torsoW * 0.35, torsoY + 4 * factor);
      ctx.lineTo(0, coreY);
      ctx.lineTo(torsoW * 0.35, torsoY + 4 * factor);
      ctx.stroke();
      ctx.restore();

      // 4. Cyber Helmet & Visor
      const headY = -bodyH * 0.98;
      const headW = bodyW * 0.62;
      const headH = bodyH * 0.26;

      ctx.save();
      // Helmet Silhouette
      ctx.fillStyle = '#0f1424';
      ctx.shadowColor = '#ff007f';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      this.drawRoundRect(ctx, -headW / 2, headY, headW, headH, 5 * factor);
      ctx.fill();

      // Helmet Rear Fin / Crest
      ctx.fillStyle = '#1c243d';
      ctx.beginPath();
      ctx.moveTo(-2 * factor, headY - 3 * factor);
      ctx.lineTo(2 * factor, headY - 3 * factor);
      ctx.lineTo(4 * factor, headY);
      ctx.lineTo(-4 * factor, headY);
      ctx.closePath();
      ctx.fill();

      // Glowing Neon Visor (magenta synthwave visor with specular glint)
      const visorW = headW * 0.85;
      const visorH = headH * 0.42;
      const visorY = headY + headH * 0.32;

      ctx.fillStyle = '#ff007f';
      ctx.shadowColor = '#ff007f';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      this.drawRoundRect(ctx, -visorW / 2, visorY, visorW, visorH, 3 * factor);
      ctx.fill();

      // Visor Specular Reflection Streak
      const glintX = Math.sin(this.gameTime * 3) * (visorW * 0.3);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.fillRect(glintX - 2 * factor, visorY + 1 * factor, 4 * factor, visorH - 2 * factor);

      ctx.restore();
    }

    // 5. Active Energy Shield Forcefield Bubble (Surrounds entire character)
    if (this.hasShield) {
      ctx.save();
      const shieldRadius = Math.max(bodyW, bodyH) * 0.82;
      const pulse = 0.9 + 0.1 * Math.sin(this.gameTime * 6);

      // Outer forcefield glow
      ctx.strokeStyle = `rgba(0, 240, 255, ${0.85 * pulse})`;
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 18 * pulse;
      ctx.lineWidth = 2.5 * factor;
      ctx.beginPath();
      ctx.ellipse(0, -bodyH * 0.45, shieldRadius, shieldRadius * 1.08, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Translucent interior
      ctx.fillStyle = `rgba(0, 240, 255, ${0.12 * pulse})`;
      ctx.fill();

      // Rotating energy nodes
      for (let i = 0; i < 3; i++) {
        const nodeAngle = this.gameTime * 3.5 + (i * Math.PI * 2 / 3);
        const nx = Math.cos(nodeAngle) * shieldRadius;
        const ny = -bodyH * 0.45 + Math.sin(nodeAngle) * (shieldRadius * 1.08);
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(nx, ny, 3.2 * factor, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // --- Rendering Helpers ---
  drawLightning(ctx, x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    const steps = 4;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const lx = x1 + (x2 - x1) * t + (Math.random() - 0.5) * 16;
      const ly = y1 + (y2 - y1) * t + (Math.random() - 0.5) * 16;
      ctx.lineTo(lx, ly);
    }
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  renderBuildings(ctx) {
    if (!this.buildings || this.buildings.length === 0) return;
    const w = this.renderWidth;
    this.buildings.sort((a, b) => b.z - a.z);

    for (let idx = 0; idx < this.buildings.length; idx++) {
      const b = this.buildings[idx];
      const pFront = this.getScreenPos(b.lane, b.z, 0);
      const factor = pFront.factor;
      if (factor < 0.032) continue;

      const bw = b.w * factor;
      const bh = b.h * factor;
      if (pFront.x + bw < -40 || pFront.x - bw > w + 40) continue;

      // Smooth atmospheric distance fade-in (no horizon popping)
      const distAlpha = Math.min(1, Math.max(0, (factor - 0.032) / 0.09));
      const pBack = this.getScreenPos(b.lane, b.z + (b.depth || 110), 0);
      const backFactor = pBack.factor;
      const bwBack = b.w * backFactor;
      const bhBack = b.h * backFactor;

      const side = b.side || (b.lane < 0 ? -1 : 1);
      const fLeft = pFront.x - bw / 2;
      const fRight = pFront.x + bw / 2;
      const fTop = pFront.y - bh;
      const fBot = pFront.y;

      // Inner track-facing 3D side wall corner
      const innerFrontX = side < 0 ? fRight : fLeft;
      const innerBackX = side < 0 ? (pBack.x + bwBack / 2) : (pBack.x - bwBack / 2);
      const bTop = pBack.y - bhBack;
      const bBot = pBack.y;

      ctx.save();
      ctx.globalAlpha = distAlpha;

      // Soft neon ground light puddle beneath close buildings
      if (factor > 0.22) {
        const glowX = innerFrontX;
        const gRad = Math.min(80, bw * 0.65);
        const puddle = ctx.createRadialGradient(glowX, fBot, 2, glowX, fBot, gRad);
        puddle.addColorStop(0, b.accentColor);
        puddle.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.save();
        ctx.globalAlpha = distAlpha * Math.min(0.16, (factor - 0.22) * 0.22);
        ctx.fillStyle = puddle;
        ctx.beginPath();
        ctx.ellipse(glowX, fBot, gRad, Math.max(4, gRad * 0.2), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 1. 3D Extruded Inner Side Wall
      ctx.fillStyle = '#060412';
      ctx.beginPath();
      ctx.moveTo(innerFrontX, fTop);
      ctx.lineTo(innerBackX, bTop);
      ctx.lineTo(innerBackX, bBot);
      ctx.lineTo(innerFrontX, fBot);
      ctx.closePath();
      ctx.fill();

      // Perspective floor accent strips along the 3D side wall
      if (factor > 0.12) {
        const sideLines = Math.min(7, Math.max(4, Math.floor(b.windowRows / 2)));
        ctx.strokeStyle = b.accentColor;
        ctx.lineWidth = Math.max(0.7, 1.1 * factor);
        ctx.globalAlpha = distAlpha * 0.24;
        ctx.beginPath();
        for (let r = 1; r <= sideLines; r++) {
          const frac = r / (sideLines + 1);
          const lyF = fTop + bh * frac;
          const lyB = bTop + bhBack * frac;
          ctx.moveTo(innerFrontX, lyF);
          ctx.lineTo(innerBackX, lyB);
        }
        ctx.stroke();
        ctx.globalAlpha = distAlpha;
      }

      // Subtle vertical rim glow on the far corner of the side wall
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
      ctx.lineWidth = Math.max(0.6, 0.9 * factor);
      ctx.beginPath();
      ctx.moveTo(innerBackX, bTop);
      ctx.lineTo(innerBackX, bBot);
      ctx.stroke();

      // 2. Front Facade (Gradient Body + Architectural Styles)
      const faceGrad = ctx.createLinearGradient(0, fTop, 0, fBot);
      faceGrad.addColorStop(0, b.bodyTop || '#11162e');
      faceGrad.addColorStop(1, b.bodyBot || '#060816');
      ctx.fillStyle = faceGrad;

      if (b.style === 'slanted') {
        const slant = Math.min(bh * 0.22, bw * 0.28);
        const topLeftY = side < 0 ? fTop + slant : fTop;
        const topRightY = side < 0 ? fTop : fTop + slant;
        ctx.beginPath();
        ctx.moveTo(fLeft, topLeftY);
        ctx.lineTo(fRight, topRightY);
        ctx.lineTo(fRight, fBot);
        ctx.lineTo(fLeft, fBot);
        ctx.closePath();
        ctx.fill();

        // Neon slanted roof trim
        ctx.strokeStyle = b.accentColor;
        ctx.lineWidth = Math.max(1, 2.0 * factor);
        ctx.beginPath();
        ctx.moveTo(fLeft, topLeftY);
        ctx.lineTo(fRight, topRightY);
        ctx.stroke();
      } else {
        ctx.fillRect(fLeft, fTop, bw, bh);

        // Stepped upper crown tier
        if (b.style === 'stepped') {
          const tierW = bw * 0.62;
          const tierH = bh * 0.17;
          const tierX = pFront.x - tierW / 2;
          const tierY = fTop - tierH;
          ctx.fillStyle = b.bodyTop || '#161433';
          ctx.fillRect(tierX, tierY, tierW, tierH);
          // Side step edge
          ctx.fillStyle = b.accentColor;
          ctx.fillRect(tierX, tierY, tierW, Math.max(1.2, 2.2 * factor));
          ctx.fillStyle = b.accentColor;
          ctx.globalAlpha = distAlpha * 0.6;
          ctx.fillRect(fLeft, fTop, bw, Math.max(1, 1.8 * factor));
          ctx.globalAlpha = distAlpha;
        } else {
          // Flat crown neon bar
          ctx.fillStyle = b.accentColor;
          ctx.fillRect(fLeft, fTop, bw, Math.max(1.2, 2.2 * factor));
        }
      }

      // Vertical neon edge strip along the track-facing corner (sleek, not boxy!)
      ctx.fillStyle = b.accentColor;
      const edgeW = Math.max(1, 2.2 * factor);
      ctx.fillRect(side < 0 ? (fRight - edgeW) : fLeft, fTop, edgeW, bh);

      // Subtle architectural floor dividers on front facade
      if (factor > 0.16) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        const divCount = Math.min(8, b.windowRows);
        for (let r = 1; r < divCount; r++) {
          ctx.fillRect(fLeft + 1, fTop + (bh * r) / divCount, bw - 2, Math.max(0.6, 1 * factor));
        }
      }

      // 3. Deterministic Non-Flickering Illuminated Windows (seeded ONLY by b.seed!)
      if (factor > 0.065) {
        const seed = b.seed || 1;
        const hash = (r, c) => ((r * 37 + c * 17 + seed) * 2654435761 >>> 0) % 100;
        const padX = bw * 0.12;
        const padTop = b.style === 'slanted' ? bh * 0.24 : bh * 0.11;
        const areaW = bw - padX * 2;
        const areaH = bh - padTop - bh * 0.08;

        if (b.windowStyle === 'bands') {
          const rows = Math.max(5, Math.min(12, b.windowRows));
          const rowStep = areaH / rows;
          const stripH = Math.max(1.1, rowStep * 0.38);
          for (let r = 0; r < rows; r++) {
            const hVal = hash(r, 1);
            if (hVal < 66) {
              ctx.fillStyle = (hVal % 5 === 0) ? (b.secondaryColor || '#fff') : b.accentColor;
              ctx.globalAlpha = distAlpha * (hVal < 22 ? 0.85 : 0.42);
              const wy = fTop + padTop + r * rowStep;
              ctx.fillRect(fLeft + padX, wy, areaW, stripH);
              if (factor > 0.16) {
                ctx.fillStyle = 'rgba(6, 4, 18, 0.55)';
                const mullions = Math.max(2, b.windowCols - 1);
                for (let m = 1; m <= mullions; m++) {
                  ctx.fillRect(fLeft + padX + (areaW * m) / (mullions + 1), wy, Math.max(0.8, 1.2 * factor), stripH);
                }
              }
            }
          }
        } else if (b.windowStyle === 'strips') {
          const cols = Math.max(3, b.windowCols);
          const colStep = areaW / cols;
          const stripW = Math.max(1.2, colStep * 0.34);
          for (let c = 0; c < cols; c++) {
            const hVal = hash(3, c);
            if (hVal < 78) {
              ctx.fillStyle = (hVal % 3 === 0) ? (b.secondaryColor || '#fff') : b.accentColor;
              ctx.globalAlpha = distAlpha * (hVal < 30 ? 0.78 : 0.38);
              ctx.fillRect(fLeft + padX + c * colStep + (colStep - stripW) * 0.5, fTop + padTop, stripW, areaH);
            }
          }
        } else {
          // Classic multi-tone office grid
          const cols = b.windowCols;
          const rows = b.windowRows;
          const cellW = areaW / cols;
          const cellH = areaH / rows;
          const winW = Math.max(1.1, cellW * 0.62);
          const winH = Math.max(1.4, cellH * 0.52);
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const hVal = hash(r, c);
              if (hVal < 58) {
                if (hVal < 12) {
                  ctx.fillStyle = b.secondaryColor || '#ffe8a3';
                  ctx.globalAlpha = distAlpha * 0.9;
                } else if (hVal < 34) {
                  ctx.fillStyle = b.accentColor;
                  ctx.globalAlpha = distAlpha * 0.72;
                } else {
                  ctx.fillStyle = b.accentColor;
                  ctx.globalAlpha = distAlpha * 0.30;
                }
                const wx = fLeft + padX + c * cellW + (cellW - winW) * 0.5;
                const wy = fTop + padTop + r * cellH + (cellH - winH) * 0.5;
                ctx.fillRect(wx, wy, winW, winH);
              } else if (factor > 0.16) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
                ctx.globalAlpha = distAlpha;
                const wx = fLeft + padX + c * cellW + (cellW - winW) * 0.5;
                const wy = fTop + padTop + r * cellH + (cellH - winH) * 0.5;
                ctx.fillRect(wx, wy, winW, winH);
              }
            }
          }
        }
        ctx.globalAlpha = distAlpha;
      }

      // 4. Rooftop Spires, Dual Fins, Aviation Beacons & Holo-Signs
      const roofTopY = b.style === 'stepped' ? (fTop - bh * 0.17) : fTop;
      if (b.style === 'spire') {
        const finW = Math.max(1.5, 4 * factor);
        const finH = 12 * factor;
        ctx.fillStyle = b.bodyTop || '#11162e';
        ctx.fillRect(pFront.x - bw * 0.22 - finW / 2, roofTopY - finH, finW, finH);
        ctx.fillRect(pFront.x + bw * 0.22 - finW / 2, roofTopY - finH, finW, finH);
      }

      if (b.hasAntenna) {
        const antH = (b.style === 'spire' ? 42 : 26) * factor;
        ctx.strokeStyle = 'rgba(230, 240, 255, 0.78)';
        ctx.lineWidth = Math.max(0.8, 1.3 * factor);
        ctx.beginPath();
        ctx.moveTo(pFront.x, roofTopY);
        ctx.lineTo(pFront.x, roofTopY - antH);
        ctx.stroke();

        const blink = Math.sin(this.gameTime * 5 + (b.seed % 10)) > 0;
        if (blink) {
          ctx.fillStyle = 'rgba(255, 42, 133, 0.35)';
          ctx.beginPath();
          ctx.arc(pFront.x, roofTopY - antH, Math.max(2, 5.5 * factor), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ff2a85';
          ctx.beginPath();
          ctx.arc(pFront.x, roofTopY - antH, Math.max(1, 2.3 * factor), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (b.hasRoofBeacon && factor > 0.1) {
        const blink = Math.sin(this.gameTime * 3.8 + (b.seed % 7)) > 0.2;
        if (blink) {
          ctx.fillStyle = b.accentColor;
          ctx.beginPath();
          ctx.arc(innerFrontX, roofTopY - 1.5 * factor, Math.max(1.2, 2.4 * factor), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Holographic Vertical Neon Sign Panel
      if (b.signText && factor > 0.11) {
        const signW = Math.max(12, 28 * factor);
        const signH = Math.max(10, 22 * factor);
        const signX = side < 0 ? (fRight + 2 * factor) : (fLeft - signW - 2 * factor);
        const signY = fTop + bh * 0.18;
        ctx.fillStyle = 'rgba(6, 4, 20, 0.78)';
        ctx.fillRect(signX, signY, signW, signH);
        ctx.strokeStyle = b.accentColor;
        ctx.lineWidth = Math.max(0.8, 1.3 * factor);
        ctx.strokeRect(signX, signY, signW, signH);
        if (factor > 0.18) {
          ctx.fillStyle = b.secondaryColor || '#fff';
          ctx.font = `900 ${Math.max(6, Math.round(9.5 * factor))}px "Segoe UI", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(b.signText, signX + signW / 2, signY + signH / 2);
        }
      }

      // 5. Distant Atmospheric Horizon Mist Tint
      if (factor < 0.16) {
        const hazeAlpha = Math.min(0.55, (0.16 - factor) * 4.2);
        ctx.fillStyle = `rgba(74, 14, 78, ${hazeAlpha})`;
        ctx.fillRect(fLeft, fTop, bw, bh);
      }

      ctx.restore();
    }
  }

  renderAfterimages(ctx) {
    if (!this.afterimages || this.afterimages.length === 0) return;
    ctx.save();
    for (let i = 0; i < this.afterimages.length; i++) {
      const g = this.afterimages[i];
      const alpha = Math.max(0, (g.life / g.maxLife) * 0.34);
      if (alpha <= 0) continue;
      const f = g.factor || 1;
      const bw = 36 * f;
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.tilt || 0);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = g.color;
      if (g.isSliding) {
        const sw = bw * 1.45;
        const sh = 17 * f;
        ctx.beginPath();
        this.drawRoundRect(ctx, -sw / 2, -sh, sw, sh, 6 * f);
        ctx.fill();
      } else {
        const bh = 48 * f;
        const tw = bw * 0.8;
        ctx.beginPath();
        this.drawRoundRect(ctx, -tw / 2, -bh * 0.76, tw, bh * 0.48, 5 * f);
        ctx.fill();
        const hw = bw * 0.6;
        ctx.beginPath();
        this.drawRoundRect(ctx, -hw / 2, -bh * 0.98, hw, bh * 0.25, 5 * f);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  renderFloatingTexts(ctx) {
    if (!this.floatingTexts || this.floatingTexts.length === 0) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (let i = 0; i < this.floatingTexts.length; i++) {
      const ft = this.floatingTexts[i];
      const alpha = Math.max(0, Math.min(1, ft.life / (ft.maxLife * 0.45)));
      if (alpha <= 0) continue;
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${ft.fontSize || Math.round(18 * ft.scale)}px "Outfit", "Segoe UI", sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(4, 8, 18, 0.92)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  renderNotifications(ctx) {
    if (!this.notifications || this.notifications.length === 0) return;
    const w = this.renderWidth;
    ctx.save();
    ctx.font = '800 15px "Outfit", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < this.notifications.length; i++) {
      const n = this.notifications[i];
      const elapsed = n.maxLife - n.life;
      const alpha = Math.max(0, Math.min(1, elapsed / 0.12, n.life / 0.35));
      if (alpha <= 0) continue;
      const tw = ctx.measureText(n.text).width;
      const pillW = Math.min(w - 24, tw + 26);
      const pillH = 26;
      const px = (w - pillW) / 2;
      const cy = n.y !== null ? n.y : (24 + i * 31);
      const py = cy - pillH / 2;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      this.drawRoundRect(ctx, px, py, pillW, pillH, pillH / 2);
      ctx.fillStyle = 'rgba(6, 10, 20, 0.88)';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = n.color;
      ctx.stroke();

      ctx.fillStyle = n.color;
      ctx.fillText(n.text, w / 2, cy + 0.5);
      ctx.restore();
    }
    ctx.restore();
  }

  renderPowerupBadges(ctx) {
    const badges = [];
    if (this.hasShield) {
      badges.push({
        label: '🛡️ SHIELD READY',
        color: '#00f0ff',
        tint: 'rgba(0, 240, 255, 0.18)',
        pct: null
      });
    }
    if (this.magnetTimer > 0) {
      badges.push({
        label: `⚡ MAGNET ${this.magnetTimer.toFixed(1)}s`,
        color: '#ffd700',
        tint: 'rgba(255, 215, 0, 0.18)',
        pct: Math.max(0, Math.min(1, this.magnetTimer / 8.0))
      });
    }
    if (this.overdriveTimer > 0) {
      badges.push({
        label: `🔥 TURBO 2X ${this.overdriveTimer.toFixed(1)}s`,
        color: '#ff0055',
        tint: 'rgba(255, 0, 85, 0.22)',
        pct: Math.max(0, Math.min(1, this.overdriveTimer / 5.5))
      });
    }
    if (badges.length === 0) return;

    const badgeX = 14;
    let badgeY = 14;
    const badgeH = 26;
    const spacing = 32;

    ctx.save();
    ctx.font = '800 12px "Outfit", "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < badges.length; i++) {
      const b = badges[i];
      const bw = Math.max(124, ctx.measureText(b.label).width + 20);

      ctx.beginPath();
      this.drawRoundRect(ctx, badgeX, badgeY, bw, badgeH, 6);
      ctx.fillStyle = 'rgba(6, 10, 20, 0.82)';
      ctx.fill();
      ctx.fillStyle = b.tint;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = b.color;
      ctx.stroke();

      if (b.pct !== null) {
        ctx.fillStyle = b.color;
        ctx.fillRect(badgeX + 4, badgeY + badgeH - 4.5, (bw - 8) * b.pct, 2.5);
      }

      ctx.fillStyle = b.color;
      ctx.fillText(b.label, badgeX + 10, badgeY + badgeH / 2 - 0.5);
      badgeY += spacing;
    }

    ctx.restore();
  }

  // --- HUD Updates (Cached DOM refs + dirty checks) ---
  updateHUD() {
    if (!this._scoreEl) this._scoreEl = document.getElementById('runner-score-val');
    if (!this._distEl) this._distEl = document.getElementById('runner-dist-val');
    if (!this._timeEl) this._timeEl = document.getElementById('runner-time-val');
    if (!this._tokensEl) this._tokensEl = document.getElementById('runner-tokens-val');
    if (!this._speedEl) this._speedEl = document.getElementById('runner-speed-val');

    const scoreFloor = Math.floor(this.score);
    if (this._scoreEl && this._lastScore !== scoreFloor) {
      this._scoreEl.innerText = scoreFloor.toLocaleString();
      this._lastScore = scoreFloor;
    }
    const distFloor = Math.floor(this.distance);
    if (this._distEl && this._lastDist !== distFloor) {
      this._distEl.innerText = `${distFloor}m`;
      this._lastDist = distFloor;
    }
    const tokenKey = `${this.bonusTokensCollected}:${this.bonusItemsCollected}`;
    if (this._tokensEl && this._lastTokenKey !== tokenKey) {
      this._tokensEl.innerText = `🪙 ${this.bonusTokensCollected} (${this.bonusTokensCollected * 5} PGT) • ✨ ${this.bonusItemsCollected}`;
      this._lastTokenKey = tokenKey;
    }
    const kmh = Math.floor(this.speed * 4);
    if (this._speedEl && this._lastKmh !== kmh) {
      this._speedEl.innerText = `${kmh} km/h`;
      this._lastKmh = kmh;
    }

    const elapsed = Math.floor(this.gameTime);
    if (this._timeEl && this._lastElapsed !== elapsed) {
      this._lastElapsed = elapsed;
      const mins = Math.floor(elapsed / 60);
      const secs = (elapsed % 60).toString().padStart(2, '0');
      this._timeEl.innerText = `${mins}:${secs}`;
      if (this.gameTime >= 120) {
        this._timeEl.style.color = 'var(--color-danger)';
      } else if (this.gameTime >= 60) {
        this._timeEl.style.color = 'var(--color-warning)';
      } else {
        this._timeEl.style.color = 'var(--color-accent)';
      }
    }
  }

  // --- Game Over & Session Finalization ---
  async gameOver() {
    if (!this.isRunning) return;
    this.isRunning = false;
    if (this.animationId) cancelAnimationFrame(this.animationId);

    this.playSfx('crash');
    this.createExplosionParticles(this.getPlayerScreenPos(), '#ff0033', 35);
    this.render();

    // Trigger daily quest progression ("Play 3 Arcade Games")
    if (typeof window.trackQuestProgress === 'function') {
      window.trackQuestProgress('arcade', 1);
    }

    const cleanScore = Math.floor(this.score);
    const finalTokens = Math.min(25, this.bonusTokensCollected);
    const finalShards = Math.min(50, this.bonusItemsCollected);

    // Multipliers
    const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' && window.appState.isPlayerConnected();
    const multis = (window.appState && typeof window.appState.getMultipliers === 'function') ? window.appState.getMultipliers() : {};
    const nftPct = multis ? (multis.nftGameMultiplier || 0) : 0;
    const nftMult = Math.max(1.0, Math.min(10.0, 1 + (nftPct / 100)));

    // Hard 500k pts score ceiling check
    if (cleanScore > 500000) {
      if (window.antiBot && typeof window.antiBot.reportSuspiciousActivity === 'function') {
        window.antiBot.reportSuspiciousActivity('Cyber Runner', 'score_limit_500k_exceeded', { score: cleanScore });
      }
      if (window.endArcadeSession && this.sessionId) {
        window.endArcadeSession(this.sessionId, cleanScore, finalShards, finalTokens, nftMult).catch(() => {});
      }
      window.lastArcadeResult = { game: 'runner', title: 'Cyber Runner', score: cleanScore, pgt: 0 };
      const gameoverScreen = document.getElementById('runner-gameover-screen');
      const finalScoreEl = document.getElementById('runner-final-score');
      const finalPgtEl = document.getElementById('runner-final-pgt');
      const multBreakdownEl = document.getElementById('runner-mult-breakdown');
      const highscoreText = document.getElementById('runner-highscore-text');
      if (finalScoreEl) finalScoreEl.innerText = cleanScore.toLocaleString();
      if (finalPgtEl) finalPgtEl.innerHTML = `<span style="color:var(--color-danger);">+0.00 PGT (Limit Exceeded)</span>`;
      if (multBreakdownEl) multBreakdownEl.innerHTML = `<span style="color:var(--color-danger); font-weight:700;">⚠️ Maximum Score Limit (500,000) Exceeded</span>`;
      if (highscoreText) highscoreText.style.display = 'none';
      if (gameoverScreen) {
        gameoverScreen.style.removeProperty('display');
        gameoverScreen.style.display = 'flex';
      }
      return;
    }
    const isApex = !!(multis && (multis.isApexUnlocked || multis.isSeason1ApexUnlocked));
    const relicMult = isApex ? 1.5 : 1.0;
    const isVip = window.appState && typeof window.appState.isVipActive === 'function' && window.appState.isVipActive();
    const vipLevel = (window.appState && typeof window.appState.getVipLevel === 'function') ? window.appState.getVipLevel() : (isVip ? 2 : 0);
    const vipMult = isVip ? (vipLevel >= 2 ? 2.0 : 1.5) : 1.0;
    const isAmb = !!(window.appState && window.appState.state && window.appState.state.isAmbassador);
    const ambMult = isAmb ? 2.0 : 1.0;
    const featuredMult = (typeof window.getFeaturedMultiplierForGame === 'function') ? window.getFeaturedMultiplierForGame('runner') : 1.0;
    const playerMult = nftMult * relicMult * vipMult * ambMult * featuredMult;

    const globalEarnMult = (window.appState && window.appState.state && (window.appState.state.globalEarnMultiplier !== undefined || window.appState.state.globalArcadeEarnMultiplier !== undefined))
      ? Number(window.appState.state.globalEarnMultiplier !== undefined ? window.appState.state.globalEarnMultiplier : window.appState.state.globalArcadeEarnMultiplier)
      : 1.0;

    // Strict 112.50 PGT Base Cap (-25% calibrated from 150.00 PGT)
    const rawBase = Math.min(112.5, ((((cleanScore / 2000.0) + (finalShards * 0.04)) * 5.0) * 0.525) * globalEarnMult);
    const tokenPgt = finalTokens * 5.0;
    const calculatedPgt = parseFloat((rawBase * playerMult).toFixed(2));
    const finalPgt = cleanScore > 0 ? Math.min(1500.0, Math.max(0.01, parseFloat((calculatedPgt + tokenPgt).toFixed(2)))) : 0;

    // Local Highscore Check
    const prevHigh = (window.appState && window.appState.state) ? (window.appState.state.runnerHighScore || 0) : 0;
    const isNewHigh = cleanScore > prevHigh;

    if (window.appState && window.appState.state) {
      window.appState.state.runnerHighScore = Math.max(cleanScore, prevHigh);
      window.appState.state.alltimeRunnerHighScore = Math.max(cleanScore, window.appState.state.alltimeRunnerHighScore || 0);
      window.appState.save();
    }

    // Authoritative Server Session Settlement via Supabase RPC
    let verifiedPgt = this.sessionId ? finalPgt : (isPlayerConnected ? 0.0 : finalPgt);
    let isHarvestDisabled = false;
    let isDailyLimitReached = false;

    if (window.endArcadeSession && this.sessionId) {
      try {
        const res = await window.endArcadeSession(this.sessionId, cleanScore, finalShards, finalTokens, nftMult);
        if (res && (res.payout !== undefined || res.payout_pgt !== undefined || res.success)) {
          verifiedPgt = parseFloat(res.payout !== undefined ? res.payout : (res.payout_pgt !== undefined ? res.payout_pgt : 0));
          if (res.harvest_enabled === false) isHarvestDisabled = true;
          if (res.daily_limit_reached) isDailyLimitReached = true;
        }
      } catch (err) {
        console.warn("[CyberRunner] endArcadeSession failed:", err);
      }
    }

    // Refresh Leaderboard & Profile Scorecards
    if (typeof window.loadRunnerLeaderboard === 'function') {
      window.loadRunnerLeaderboard();
    }
    if (typeof window.syncProfileView === 'function') {
      window.syncProfileView();
    }

    if (isPlayerConnected && typeof window.sendDiscordEarnAnnouncement === 'function' && verifiedPgt > 0) {
      window.sendDiscordEarnAnnouncement('Cyber Runner', cleanScore, verifiedPgt);
    } else if (isPlayerConnected && typeof window.sendDiscordHighScore === 'function' && verifiedPgt > 0) {
      window.sendDiscordHighScore('Cyber Runner', cleanScore, verifiedPgt);
    }

    if (window.appState && typeof window.appState.addActivity === 'function' && verifiedPgt > 0) {
      window.appState.addActivity('You', `sprinted ${Math.floor(this.distance)}m in Cyber Runner (${cleanScore.toLocaleString()} pts)`, `+${verifiedPgt.toFixed(2)} PGT`);
    }

    window.lastArcadeResult = {
      game: 'Cyber Runner',
      title: 'Cyber Runner',
      score: cleanScore,
      pgt: isPlayerConnected ? verifiedPgt : 0
    };
    if (isNewHigh && cleanScore > 0 && typeof window.triggerConfetti === 'function') {
      window.triggerConfetti();
    }

    // Render Game Over Screen Overlay
    const gameoverScreen = document.getElementById('runner-gameover-screen');
    const finalScoreEl = document.getElementById('runner-final-score');
    const finalDistEl = document.getElementById('runner-final-dist');
    const finalPgtEl = document.getElementById('runner-final-pgt');
    const multBreakdownEl = document.getElementById('runner-mult-breakdown');
    const highscoreText = document.getElementById('runner-highscore-text');
    const limitWarning = document.getElementById('runner-limit-warning');
    const controlsHud = document.getElementById('runner-controls-hud');

    if (controlsHud) controlsHud.style.display = 'none';
    if (finalScoreEl) finalScoreEl.innerText = cleanScore.toLocaleString();
    if (finalDistEl) finalDistEl.innerText = `${Math.floor(this.distance)}m (${Math.floor(this.gameTime)}s)`;

    const finalTricksEl = document.getElementById('runner-final-tricks');
    if (finalTricksEl) {
      finalTricksEl.innerHTML = `⚡ Acrobatics: <strong style="color:#00f0ff;">${this.vaultCount} Vaults</strong> • <strong style="color:#ffd700;">${this.slideCount} Slides</strong> (<span style="color:var(--color-success);">+${this.trickScore.toLocaleString()} pts</span>)<br><span style="color:#ffd700;">🪙 Rare Coins: <strong>${this.bonusTokensCollected} (${this.bonusTokensCollected * 5} PGT)</strong></span> • <span style="color:#00f0ff;">✨ Shards: <strong>${this.bonusItemsCollected}</strong></span>`;
    }

    const gamePgt = Math.max(0, verifiedPgt - tokenPgt);
    const verifiedBase = (playerMult > 0 && verifiedPgt > 0) ? (gamePgt / playerMult) : rawBase;
    const maxPlays = (window.appState && window.appState.state && window.appState.state.maxDailyPlaysPerGame) ? window.appState.state.maxDailyPlaysPerGame : 25;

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

    if (finalPgtEl) {
      finalPgtEl.innerHTML = payoutDisplay;
    }

    const vipBadgeStr = (isVip ? (vipLevel >= 2 ? ' 🔥 <span style="color:var(--color-warning); font-size:0.8rem;">(Gold VIP 2.0x)</span>' : ' 🥈 <span style="color:#c0c0c0; font-size:0.8rem;">(Silver VIP 1.5x)</span>') : '') + 
      (isAmb ? ' 🎖️ <span style="color:var(--color-warning); font-size:0.8rem;">(Amb 2.0x)</span>' : '') +
      (isApex ? ' 🏺 <span style="color:#ffd700; font-size:0.8rem;">(Relics 1.5x)</span>' : '') +
      (featuredMult > 1.0 ? ' ⭐ <span style="color:#00ff88; font-size:0.8rem;">(Featured +10%)</span>' : '');

    if (multBreakdownEl) {
      multBreakdownEl.innerHTML = `Base: <strong style="color:#fff;">${verifiedBase.toFixed(2)} PGT</strong> • Multiplier: <strong style="color:var(--color-secondary);">${playerMult.toFixed(2)}x</strong> (${nftPct}% NFT${vipBadgeStr})`;
    }

    if (highscoreText) {
      highscoreText.style.display = isNewHigh && cleanScore > 0 ? 'block' : 'none';
    }

    if (limitWarning) {
      if (isDailyLimitReached) {
        limitWarning.innerText = "⚠️ Daily arcade plays reached. Highscore recorded!";
        limitWarning.style.display = 'block';
      } else {
        limitWarning.style.display = 'none';
      }
    }

    if (gameoverScreen) {
      gameoverScreen.style.removeProperty('display');
      gameoverScreen.style.display = 'flex';
    }
  }
}

// Global Single Instance
window.cyberRunner = new CyberRunnerGame();
window.startCyberRunner = () => {
  if (window.cyberRunner) window.cyberRunner.start();
};
