// Auto-extracted from src/js/features/polyspace-galaxy.js (L8783-L11291)
class GalaxyCombat3DMixin {
  // --------------------------------------------------------------------------
  // 4. 3D SOLAR SYSTEM DOGFIGHT ENGINE (6-DOF Physics + 3D AI + 360° Mini-Radar)
  // --------------------------------------------------------------------------
  setFullscreen(enabled) {
    const root = document.getElementById('psg-root');
    const host = document.getElementById('space-galaxy-host');
    const vp = document.getElementById('psg-viewport');
    const dc = document.getElementById('demo-canvas');
    if (!root) return;
    this._isFullscreen = Boolean(enabled);
    if (enabled) {
      if (root.parentElement !== document.body) {
        document.body.appendChild(root);
      }
      root.classList.add('psg-fullscreen');
      root.style.position = 'fixed';
      root.style.inset = '0';
      root.style.width = '100vw';
      root.style.height = '100vh';
      root.style.zIndex = '99999';
      root.style.pointerEvents = 'auto';
      if (vp) { vp.style.background = '#02040a'; vp.style.pointerEvents = 'auto'; }
      if (dc) dc.style.display = 'block';
      document.body.style.overflow = 'hidden';
    } else {
      root.classList.remove('psg-fullscreen');
      root.style.position = '';
      root.style.inset = '';
      root.style.width = '';
      root.style.height = '';
      root.style.zIndex = '';
      root.style.pointerEvents = 'none';
      if (vp) { vp.style.background = 'transparent'; vp.style.pointerEvents = 'none'; }
      if (dc) dc.style.display = 'none';
      if (host && root.parentElement !== host) {
        host.appendChild(root);
      }
      document.body.style.overflow = '';
    }
    const fsBtn = document.getElementById('psg-btn-fullscreen');
    if (fsBtn) fsBtn.innerText = enabled ? '✕ Collapse' : '⛶ Expand';
    if (enabled) {
      if (window.polySpace && typeof window.polySpace._mapZoom === 'number') {
        this.camZoom = Math.max(0.06, Math.min(3.0, window.polySpace._mapZoom));
      }
      this._setGalaxyChatCollapsed(window.innerWidth <= 720);
    } else {
      this._setGalaxyChatCollapsed(true);
      if (window.polySpace && window.polySpace._canvasMode === 'galaxy' && typeof window.polySpace.setMapZoom === 'function') {
        window.polySpace.setMapZoom(this.camZoom);
      }
    }
    this.resize();
    setTimeout(() => this.resize(), 40);
  }

  switchMode(newMode) {
    const prevMode = this.mode;
    this.mode = newMode;
    const h2 = document.getElementById('hud-2d');
    const h3 = document.getElementById('hud-3d');
    if (h2) h2.style.display = newMode === 'galaxy' ? 'block' : 'none';
    if (h3) h3.style.display = newMode === 'combat3d' ? 'block' : 'none';
    const mm = document.getElementById('mission-modal');
    if (mm) mm.style.display = 'none';
    const root = document.getElementById('psg-root');
    if (root) {
      if (newMode === 'combat3d') {
        this._wasFullscreenBefore3D = root.classList.contains('psg-fullscreen');
        this.setFullscreen(true);
      } else {
        this.setFullscreen(Boolean(this._wasFullscreenBefore3D));
      }
    }
    if (window.sfx) {
      if (newMode === 'combat3d' && typeof window.sfx.startPolySpace3DAudio === 'function') {
        window.sfx.startPolySpace3DAudio();
      } else if (prevMode === 'combat3d' && newMode !== 'combat3d' && typeof window.sfx.stopPolySpace3DAudio === 'function') {
        window.sfx.stopPolySpace3DAudio(true);
      }
    }
  }

  toggleFullscreen() {
    const root = document.getElementById('psg-root');
    if (!root) return;
    const nextFs = !root.classList.contains('psg-fullscreen');
    this._wasFullscreenBefore3D = nextFs;
    this.setFullscreen(nextFs);
  }

  _escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  _getSupabaseAndPlayerId() {
    const sb = (window.polySpace && typeof window.polySpace.getSupabaseClient === 'function' && window.polySpace.getSupabaseClient())
      || window.supabaseClient
      || window.supabase
      || null;
    const st = (window.appState && window.appState.state) || window.PolyState || {};
    const pid = String(st.playerId || st.player_id || st.walletAddress || '').trim().toLowerCase();
    return { sb, pid };
  }

  async _hasAuthenticatedSession(sb, pid) {
    if (!sb || !pid || pid.startsWith('0xguest')) return false;
    try {
      if (sb.auth && typeof sb.auth.getSession === 'function') {
        const { data } = await sb.auth.getSession();
        return Boolean(data && data.session && data.session.access_token);
      }
    } catch (_) {}
    return false;
  }

  async loadGalaxyProfileFromDB() {
    const { sb, pid } = this._getSupabaseAndPlayerId();
    if (!(await this._hasAuthenticatedSession(sb, pid))) return;
    try {
      const { data, error } = await sb.rpc('get_polyspace_galaxy_profile', { p_player_id: pid });
      if (error || !data || !data.success) return;
      if (Array.isArray(data.cleared_systems)) {
        this.clearedSystems = new Set(data.cleared_systems.map(Number));
      }
      this.dailyMissionsCount = Number(data.daily_missions_count || 0);
      this.dailyMissionsMax = Number(data.daily_missions_max || 20);
      this.combatXpAllTime = Number(data.combat_xp_total || 0);
      this.combatXpWeekly = Number(data.combat_xp_weekly || 0);
      this.totalKills = Number(data.kills_total || 0);
      this.duelWins = Number(data.duel_wins || 0);
      if (typeof data.gifts_total_standard === 'number') {
        this.giftTotalStandard = data.gifts_total_standard;
      }
      if (Array.isArray(data.claimed_gifts)) {
        this._mergeClaimedGifts(data.claimed_gifts);
        this._updateGiftScanBadge(this.giftHint || this.giftScanHeat || 'cold', this.giftClaimedCount, this.giftTotalStandard);
      }
      if (window.polySpace && typeof window.polySpace.renderStarterChecklist === 'function') {
        window.polySpace.renderStarterChecklist();
      }
    } catch (err) {
      console.warn('[PolySpaceGalaxy] loadGalaxyProfileFromDB warning:', err);
    }
  }

  focusStarterSolarSystem() {
    if (this.mode !== 'galaxy') this.switchMode('galaxy');
    const sys = (this.solarSystems || []).find(s => !this.clearedSystems || !this.clearedSystems.has(s.id)) || (this.solarSystems && this.solarSystems[0]);
    if (!sys) return;
    this.selectedSystemId = sys.id;
    this.ship2D.targetX = sys.x;
    this.ship2D.targetY = sys.y;
    this.followShip2D = true;
    this.showSystemBriefing(sys);
    this.showToast(`⚔️ Targeted System #${sys.id} (${sys.name}) — click LAUNCH to start 3D combat!`);
  }

  getShipRarityBonuses() {
    const _psShip = (window.polySpace && typeof window.polySpace.getEquippedStarshipMultiplier === 'function')
      ? window.polySpace.getEquippedStarshipMultiplier() : null;
    const rarity = String((_psShip && _psShip.ship && _psShip.ship.rarity) || 'Pilot');
    const table = {
      Common:    { label: 'Common',    color: '#94a3b8', dmgMult: 1.04, shieldMult: 1.04, cdMult: 0.96, pct: 4 },
      Uncommon:  { label: 'Uncommon',  color: '#4ade80', dmgMult: 1.07, shieldMult: 1.07, cdMult: 0.93, pct: 7 },
      Rare:      { label: 'Rare',      color: '#38bdf8', dmgMult: 1.11, shieldMult: 1.11, cdMult: 0.90, pct: 11 },
      Epic:      { label: 'Epic',      color: '#c084fc', dmgMult: 1.15, shieldMult: 1.15, cdMult: 0.86, pct: 15 },
      Legendary: { label: 'Legendary', color: '#f59e0b', dmgMult: 1.20, shieldMult: 1.20, cdMult: 0.82, pct: 20 },
      Mythic:    { label: 'Mythic',    color: '#ffd700', dmgMult: 1.26, shieldMult: 1.26, cdMult: 0.78, pct: 26 },
      Celestial: { label: 'Celestial', color: '#f0abfc', dmgMult: 1.35, shieldMult: 1.35, cdMult: 0.72, pct: 35 }
    };
    return table[rarity] || { label: 'Pilot', color: '#94a3b8', dmgMult: 1.0, shieldMult: 1.0, cdMult: 1.0, pct: 0 };
  }

  getSectorTheme(sys) {
    const themes = [
      {
        id: 'asteroids',
        label: '🪨 Asteroid Belt',
        bossType: 'carrier',
        bgTop: '#030712',
        bgBot: '#0b1120',
        nebulaColor: 'rgba(56, 189, 248, 0.10)',
        dustColor: 'rgba(148, 163, 184, 0.5)',
        asteroidCount: 16,
        missileCdMult: 1.0,
        speedMult: 1.0,
        dropBonus: 0.05
      },
      {
        id: 'nebula',
        label: '🟣 Ion Nebula',
        bossType: 'twins',
        bgTop: '#0e041d',
        bgBot: '#1f0836',
        nebulaColor: 'rgba(192, 132, 252, 0.20)',
        dustColor: 'rgba(232, 121, 249, 0.55)',
        asteroidCount: 5,
        missileCdMult: 0.85,
        speedMult: 1.0,
        dropBonus: 0.0
      },
      {
        id: 'corona',
        label: '☀️ Solar Corona',
        bossType: 'siege',
        bgTop: '#160903',
        bgBot: '#291206',
        nebulaColor: 'rgba(251, 146, 60, 0.18)',
        dustColor: 'rgba(253, 224, 71, 0.55)',
        asteroidCount: 2,
        missileCdMult: 1.0,
        speedMult: 1.12,
        dropBonus: 0.0
      },
      {
        id: 'rift',
        label: '💠 Deep Void Rift',
        bossType: 'juggernaut',
        bgTop: '#020817',
        bgBot: '#041e33',
        nebulaColor: 'rgba(0, 240, 255, 0.16)',
        dustColor: 'rgba(0, 240, 255, 0.55)',
        asteroidCount: 9,
        missileCdMult: 0.82,
        speedMult: 1.05,
        dropBonus: 0.08
      }
    ];
    return themes[(sys ? sys.id : 1) % themes.length];
  }

  _createAsteroid3D(p, forwardBias = false) {
    const rad = 46 + Math.random() * 52;
    let x, y, z;
    if (forwardBias) {
      const dist = 480 + Math.random() * 1450;
      const ox = (Math.random() - 0.5) * 1150;
      const oy = (Math.random() - 0.5) * 780;
      x = p.pos.x + p.forward.x * dist + p.right.x * ox + p.up.x * oy;
      y = p.pos.y + p.forward.y * dist + p.right.y * ox + p.up.y * oy;
      z = p.pos.z + p.forward.z * dist + p.right.z * ox + p.up.z * oy;
    } else {
      // True 360-degree spherical shell around player so turning in ANY direction reveals asteroids!
      const dist = 520 + Math.random() * 1850;
      const theta = Math.random() * Math.PI * 2;
      const cosPhi = Math.random() * 2 - 1;
      const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
      x = p.pos.x + dist * sinPhi * Math.cos(theta);
      y = p.pos.y + dist * cosPhi;
      z = p.pos.z + dist * sinPhi * Math.sin(theta);
    }

    // Procedural 11-vertex irregular boulder silhouette + 3 shaded impact craters + glowing mineral veins
    const vCount = 11;
    const verts = [];
    for (let k = 0; k < vCount; k++) {
      verts.push(0.76 + Math.random() * 0.32);
    }
    const craters = [];
    const cCount = 2 + Math.floor(Math.random() * 2);
    for (let c = 0; c < cCount; c++) {
      const ca = Math.random() * Math.PI * 2;
      const cd = 0.16 + Math.random() * 0.36;
      craters.push({
        x: Math.cos(ca) * cd,
        y: Math.sin(ca) * cd,
        r: 0.14 + Math.random() * 0.14
      });
    }
    const isCrystal = !!(this.sectorTheme && this.sectorTheme.id === 'rift');
    const veinPalette = isCrystal
      ? ['#38bdf8', '#22d3ee', '#a855f7']
      : ['#f59e0b', '#38bdf8', '#c084fc', '#fb923c'];
    const veinColor = veinPalette[Math.floor(Math.random() * veinPalette.length)];
    const hasVeins = isCrystal || Math.random() < 0.65;

    const sysLvl = (this.activeSystem && this.activeSystem.level) ? this.activeSystem.level : 1;
    const scaledAstHp = Math.round((rad / 70) * (40 + Math.pow(sysLvl, 1.50) * 5.2));
    return {
      pos: { x, y, z },
      vel: {
        x: (Math.random() - 0.5) * 48,
        y: (Math.random() - 0.5) * 38,
        z: (Math.random() - 0.5) * 48
      },
      radius: rad,
      hp: scaledAstHp,
      maxHp: scaledAstHp,
      rot: Math.random() * Math.PI * 2,
      rotSpd: (Math.random() - 0.5) * 1.15,
      crystal: isCrystal,
      verts,
      craters,
      hasVeins,
      veinColor
    };
  }

  spawnSectorAsteroids3D() {
    this.asteroids3D = [];
    const baseCount = (this.sectorTheme && this.sectorTheme.asteroidCount) || 10;
    const p = this.player3D;
    if (!p) return;
    // Distinct asteroid density per planet series + per-run randomness
    const jitter = Math.floor(Math.random() * 5) - 2; // -2 .. +2
    const count = Math.max(4, baseCount * 2 + jitter);
    for (let i = 0; i < count; i++) {
      // Place first 40% ahead at close-mid range for immediate visibility, rest across full 360-degree sphere
      this.asteroids3D.push(this._createAsteroid3D(p, i < Math.ceil(count * 0.4)));
    }
  }

  spawnPowerup3D(pos, forceDrop = false) {
    const dropChance = forceDrop ? 1.0 : (0.18 + (((this.sectorTheme && this.sectorTheme.dropBonus) || 0) * 0.5));
    if (Math.random() > dropChance) return;
    const roll = Math.random();
    let kind = 'overcharge';
    if (this.player3D && this.player3D.shield < this.player3D.maxShield * 0.55 && roll < 0.42) {
      kind = 'shield';
    } else if (roll < 0.30) {
      kind = 'overcharge';
    } else if (roll < 0.58) {
      kind = 'shield';
    } else if (roll < 0.80) {
      kind = 'missile';
    } else {
      kind = 'warpslow';
    }
    const meta = {
      overcharge: { icon: '⚡', label: 'OVERCHARGE', color: '#ffd700' },
      shield:     { icon: '🛡️', label: 'SHIELD CELL', color: '#00ff88' },
      missile:    { icon: '🚀', label: 'MISSILE RELOAD', color: '#f97316' },
      warpslow:   { icon: '⏱️', label: 'WARP SLOW', color: '#38bdf8' }
    }[kind];
    this.powerups3D.push({
      kind,
      icon: meta.icon,
      label: meta.label,
      color: meta.color,
      pos: { x: pos.x, y: pos.y, z: pos.z },
      life: 14.0
    });
  }

  launch3DMission(systemId = 15) {
    this.updateUpgrades();
    const sys = this.solarSystems.find(s => s.id === systemId) || this.solarSystems[0];
    const avgGear = (this.shieldLevel + this.turretLevel) / 2;
    const reqAvg = Math.max(1, sys.level - 5);
    if (avgGear < reqAvg) {
      const avgLabel = Number.isInteger(avgGear) ? String(avgGear) : avgGear.toFixed(1);
      this.showToast(`🔒 System #${sys.id} requires Avg Level ${reqAvg} Shield & Turrets (yours: ${avgLabel}). Upgrade in Hangar!`);
      return;
    }
    this.isWeeklyRiftMission = false;
    this.activeSystem = sys;
    this.selectedSystemId = sys.id;
    this.missionKills = 0;
    this.missionAsteroidsDestroyed = 0;
    this.activeMissionSessionId = null;
    this.useKeyboardSteer = true; // Ignore stale pointer position until mouse actually moves
    this.switchMode('combat3d');

    // Start authoritative server-side mission session (non-blocking, authenticated only)
    const { sb, pid } = this._getSupabaseAndPlayerId();
    if (sb && pid) {
      this._hasAuthenticatedSession(sb, pid).then((isAuthed) => {
        if (!isAuthed) return;
        return sb.rpc('start_polyspace_solar_mission', {
          p_player_id: pid,
          p_system_id: sys.id
        }).then(({ data, error }) => {
          if (!error && data && data.success && data.session_id) {
            this.activeMissionSessionId = data.session_id;
          }
        });
      }).catch((e) => console.warn('[PolySpaceGalaxy] start_polyspace_solar_mission error:', e));
    }

    // Initialize 3D Player Ship with 6-DOF Orientation Basis Vectors + NFT Rarity & Sector Modifiers
    this.rarityBonus = this.getShipRarityBonuses();
    this.sectorTheme = this.getSectorTheme(sys);
    const maxShield = Math.round((380 + this.shieldLevel * 135 + Math.pow(this.shieldLevel, 1.45) * 12) * this.rarityBonus.shieldMult);
    const maxHull = Math.round((480 + this.shieldLevel * 75 + Math.pow(this.shieldLevel, 1.35) * 8) * this.rarityBonus.shieldMult);
    this.hullHitFlash = 0;
    this.shieldHitFlash = 0;
    this.screenShake = 0;
    this.hitmarker = null;
    this.damagePopups3D = [];
    this.lastRollTime = 0;
    this.rollCooldownMs = Math.round(4000 * this.rarityBonus.cdMult);
    this.rollDurationMs = 620;
    this.rollDir = 1;
    this.player3D = {
      pos: { x: 0, y: 0, z: 0 },
      vel: { x: 0, y: 0, z: 0 },
      forward: { x: 0, y: 0, z: 1 },
      up: { x: 0, y: 1, z: 0 },
      right: { x: 1, y: 0, z: 0 },
      pitchRate: 0,
      yawRate: 0,
      rollBank: 0,
      rollAnimAngle: 0,
      rollDir: 1,
      evadeTimer: 0,
      speed: Math.round(220 * this.sectorTheme.speedMult),
      shield: maxShield,
      maxShield: maxShield,
      hull: maxHull,
      maxHull: maxHull,
      lastHitTime: 0,
      lastFireTime: 0
    };

    // 3D Starfield Dust particles around the ship for speed sensation
    this.spaceDust3D = [];
    for (let i = 0; i < 220; i++) {
      this.spaceDust3D.push({
        x: (Math.random() - 0.5) * 3000,
        y: (Math.random() - 0.5) * 3000,
        z: (Math.random() - 0.5) * 3000
      });
    }

    this.lasers3D = [];
    this.missiles3D = [];
    this.enemyMissiles3D = [];
    this.powerups3D = [];
    this.overchargeTimer = 0;
    this.warpSlowTimer = 0;
    this.bossPhase2Triggered = false;
    this.lastMissileTime = 0;
    this.missileCooldownMs = Math.round(10000 * this.rarityBonus.cdMult * this.sectorTheme.missileCdMult);
    this.missileCamImpact = null;
    this.explosions3D = [];
    this.enemies3D = [];
    this.waveSpawnQueue = [];
    this.nextSpawnAt = 0;
    this.combatWave = 1;
    this.combatMaxWaves = 3;
    this.missionStartTime = performance.now();
    this.combatEnded = false;

    this.spawnSectorAsteroids3D();
    this.spawnCombatWave(1);
    this.update3DHUD();
    const rarityNote = this.rarityBonus.pct > 0 ? ` • ✨ ${this.rarityBonus.label} (+${this.rarityBonus.pct}%)` : '';
    this.showToast(`⚔️ System #${sys.id}: ${sys.name} (${this.sectorTheme.label}${rarityNote})`);
  }

  retry3DMission() {
    document.getElementById('mission-modal').style.display = 'none';
    if (this.isWeeklyRiftMission) {
      this.launchWeeklyRift3D();
    } else {
      this.launch3DMission(this.selectedSystemId);
    }
  }

  closeModalAndReturn() {
    document.getElementById('mission-modal').style.display = 'none';
    this.switchMode('galaxy');
  }

  spawnCombatWave(waveNum) {
    this.combatWave = waveNum;
    const sysLvl = this.activeSystem.level;

    // Enemy HP & Damage scale with Solar System Level (1..50) — tuned to balanced midpoint
    const baseEnemyHp = 85 + Math.pow(sysLvl, 1.54) * 14.5;
    const baseEnemyDmg = 13 + Math.pow(sysLvl, 1.36) * 2.35;
    const speedBonus = Math.min(60, sysLvl * 1.2);

    this.waveSpawnQueue = [];
    this.nextSpawnAt = performance.now(); // First ship warps in immediately; each subsequent ship every 1.0s

    const themeId = (this.sectorTheme && this.sectorTheme.id) || 'asteroids';
    const bossType = (this.sectorTheme && this.sectorTheme.bossType) || 'carrier';

    if (waveNum < 3) {
      // Ion Nebula = High-Count Swarm Rush (+20% tougher than initial pass, randomized count each try!)
      if (themeId === 'nebula') {
        const swarmCount = waveNum === 1
          ? (7 + Math.floor(Math.random() * 4))   // 7..10 ships
          : (12 + Math.floor(Math.random() * 5)); // 12..16 ships
        const hpM = waveNum === 1 ? 0.41 : 0.36;
        const dmgM = waveNum === 1 ? 0.53 : 0.46;
        for (let i = 0; i < swarmCount; i++) {
          const col = i % 3 === 0 ? '#e879f9' : '#34d399';
          const jitter = 0.92 + Math.random() * 0.16;
          this.waveSpawnQueue.push({
            id: `e_${waveNum}_${i}`,
            name: `⚡ Nebula Swarm ${i + 1}`,
            archetype: 'swarm',
            isBoss: false,
            hp: Math.round(baseEnemyHp * hpM * jitter),
            enemyShield: 0,
            maxEnemyShield: 0,
            dmg: Math.round(baseEnemyDmg * dmgM),
            speed: Math.round((205 + speedBonus + ((i % 4) * 8)) * (0.94 + Math.random() * 0.12)),
            radius: 30,
            color: col,
            dist: 2650 + (i % 4) * 240,
            spreadX: ((i % 5) - 2) * 320,
            spreadY: ((i % 3) - 1) * 210,
            flankSide: i % 2 === 0 ? 1 : -1,
            flankUp: ((i % 3) - 1) * 180,
            reengageDist: 2450 + (i % 3) * 240,
            spawnDelayMs: waveNum === 1 ? 320 : 250
          });
        }
      } else {
        // Mix distinct enemy archetypes per planet series & wave + slight per-run randomness!
        const seed = this.activeSystem.id + Math.floor(Math.random() * 4);
        const wave1Pools = themeId === 'corona'
          ? [['sniper', 'missile', 'fighter', 'sniper'], ['sniper', 'fighter', 'missile', 'swarm']]
          : themeId === 'rift'
            ? [['shielded', 'missile', 'shielded', 'fighter', 'swarm'], ['shielded', 'sniper', 'missile', 'fighter']]
            : [
                ['swarm', 'swarm', 'fighter', 'sniper'],
                ['fighter', 'missile', 'swarm', 'swarm'],
                ['shielded', 'fighter', 'swarm', 'sniper'],
                ['swarm', 'missile', 'fighter', 'shielded']
              ];
        const wave2Pools = themeId === 'corona'
          ? [['sniper', 'missile', 'sniper', 'fighter', 'missile'], ['missile', 'sniper', 'fighter', 'sniper', 'swarm']]
          : themeId === 'rift'
            ? [['shielded', 'shielded', 'missile', 'sniper', 'fighter', 'swarm'], ['shielded', 'missile', 'shielded', 'sniper', 'missile']]
            : [
                ['shielded', 'missile', 'sniper', 'fighter', 'swarm'],
                ['missile', 'shielded', 'swarm', 'swarm', 'sniper'],
                ['sniper', 'missile', 'shielded', 'fighter', 'missile'],
                ['shielded', 'sniper', 'missile', 'swarm', 'fighter']
              ];
        const baseRoster = waveNum === 1
          ? [...wave1Pools[seed % wave1Pools.length]]
          : [...wave2Pools[(seed + 1) % wave2Pools.length]];
        // Random +/- 1 ship count variation per attempt
        const deltaRoll = Math.random();
        if (deltaRoll < 0.30 && baseRoster.length > 3) {
          baseRoster.pop();
        } else if (deltaRoll > 0.68) {
          const extras = themeId === 'corona' ? ['sniper', 'missile'] : themeId === 'rift' ? ['shielded', 'swarm'] : ['swarm', 'fighter', 'missile'];
          baseRoster.push(extras[Math.floor(Math.random() * extras.length)]);
        }
        const roster = baseRoster;
        const count = roster.length;

        for (let i = 0; i < count; i++) {
          const arch = roster[i];
          const isWave2 = waveNum === 2;
          const cfg = {
            swarm:    { name: `⚡ Swarm Drone ${i + 1}`,     hpM: 0.56, dmgM: 0.72, spd: 210, rad: 30, col: '#34d399', shieldM: 0 },
            sniper:   { name: `🎯 Sniper Frigate ${i + 1}`,  hpM: 0.95, dmgM: 1.45, spd: 132, rad: 44, col: '#f43f5e', shieldM: 0 },
            shielded: { name: `🛡️ Shield Cruiser ${i + 1}`,  hpM: 1.05, dmgM: 1.05, spd: 138, rad: 48, col: '#38bdf8', shieldM: 0.65 },
            missile:  { name: `🚀 Missile Gunship ${i + 1}`, hpM: 1.15, dmgM: 1.15, spd: 145, rad: 46, col: '#f97316', shieldM: 0 },
            fighter:  { name: isWave2 ? `Heavy Raider β-${i + 1}` : `Scout Interceptor α-${i + 1}`, hpM: isWave2 ? 1.25 : 1.0, dmgM: isWave2 ? 1.1 : 1.0, spd: 155, rad: 42, col: isWave2 ? '#f59e0b' : '#ff0055', shieldM: 0 }
          }[arch];
          const jitter = 0.92 + Math.random() * 0.16;
          const hpVal = Math.round(baseEnemyHp * cfg.hpM * (isWave2 ? 1.15 : 1.0) * jitter);
          const maxEShield = cfg.shieldM > 0 ? Math.round(baseEnemyHp * cfg.shieldM * jitter) : 0;
          this.waveSpawnQueue.push({
            id: `e_${waveNum}_${i}`,
            name: cfg.name,
            archetype: arch,
            isBoss: false,
            hp: hpVal,
            enemyShield: maxEShield,
            maxEnemyShield: maxEShield,
            dmg: Math.round(baseEnemyDmg * cfg.dmgM),
            speed: Math.round((cfg.spd + speedBonus + (i * 6)) * (0.94 + Math.random() * 0.12)),
            radius: cfg.rad,
            color: cfg.col,
            dist: arch === 'sniper' ? 3550 : (3100 + (i % 3) * 260),
            spreadX: (i - (count - 1) / 2) * 340,
            spreadY: ((i % 2 === 0 ? 1 : -1) * 180),
            flankSide: i % 2 === 0 ? 1 : -1,
            flankUp: ((i % 3) - 1) * 170,
            reengageDist: arch === 'sniper' ? 3200 : (2750 + (i % 3) * 260)
          });
        }
      }
    } else {
      // Wave 3: Planet-Series-Specific Boss Encounters!
      const isFinalBoss = this.activeSystem.id === 50;
      this.bossPhase2Triggered = false;
      if (isFinalBoss) {
        this.waveSpawnQueue.push({
          id: 'boss_main',
          name: '👑 SINGULARITY LEVIATHAN MOTHERSHIP',
          archetype: 'boss',
          bossType: 'carrier',
          isBoss: true,
          isSingularityBoss: true,
          hp: Math.round(baseEnemyHp * 5.4),
          enemyShield: Math.round(baseEnemyHp * 1.6),
          maxEnemyShield: Math.round(baseEnemyHp * 1.6),
          dmg: Math.round(baseEnemyDmg * 1.75),
          speed: 118,
          radius: 172,
          color: '#ffd700',
          dist: 3900,
          spreadX: 0,
          spreadY: 90,
          flankSide: 1,
          flankUp: 160,
          reengageDist: 3400
        });
      } else if (bossType === 'twins') {
        // Ion Nebula: 2 Fast Flanking Twin Phantom Bosses (+20% tougher!)
        [-1, 1].forEach((side, idx) => {
          this.waveSpawnQueue.push({
            id: `boss_twin_${idx}`,
            name: idx === 0 ? `⚡ ${this.activeSystem.name} Phantom Alpha` : `⚡ ${this.activeSystem.name} Phantom Omega`,
            archetype: 'boss',
            bossType: 'twins',
            isBoss: true,
            isSingularityBoss: false,
            hp: Math.round(baseEnemyHp * 2.70),
            enemyShield: Math.round(baseEnemyHp * 0.55),
            maxEnemyShield: Math.round(baseEnemyHp * 0.55),
            dmg: Math.round(baseEnemyDmg * 1.20),
            speed: 176 + Math.min(35, sysLvl * 0.7),
            radius: 58,
            color: idx === 0 ? '#e879f9' : '#38bdf8',
            dist: 3200,
            spreadX: side * 520,
            spreadY: side * 120,
            flankSide: side,
            flankUp: side * 150,
            reengageDist: 2650,
            spawnDelayMs: 350
          });
        });
      } else if (bossType === 'carrier') {
        // Asteroid Belt: Slow Armored Carrier Mothership that launches Swarm Drones!
        this.waveSpawnQueue.push({
          id: 'boss_main',
          name: `👑 ${this.activeSystem.name} Carrier Mothership`,
          archetype: 'boss',
          bossType: 'carrier',
          isBoss: true,
          isSingularityBoss: false,
          hp: Math.round(baseEnemyHp * 4.2),
          enemyShield: Math.round(baseEnemyHp * 0.9),
          maxEnemyShield: Math.round(baseEnemyHp * 0.9),
          dmg: Math.round(baseEnemyDmg * 1.15),
          speed: 74 + Math.min(20, sysLvl * 0.4),
          radius: 115,
          color: '#f59e0b',
          dist: 3500,
          spreadX: 0,
          spreadY: 60,
          flankSide: 1,
          flankUp: 120,
          reengageDist: 2950
        });
      } else if (bossType === 'juggernaut') {
        // Deep Void Rift: Heavy Shield-Regenerating Void Juggernaut!
        this.waveSpawnQueue.push({
          id: 'boss_main',
          name: `💠 ${this.activeSystem.name} Void Juggernaut`,
          archetype: 'boss',
          bossType: 'juggernaut',
          isBoss: true,
          isSingularityBoss: false,
          hp: Math.round(baseEnemyHp * 3.5),
          enemyShield: Math.round(baseEnemyHp * 2.2),
          maxEnemyShield: Math.round(baseEnemyHp * 2.2),
          dmg: Math.round(baseEnemyDmg * 1.40),
          speed: 108 + Math.min(30, sysLvl * 0.6),
          radius: 94,
          color: '#00f0ff',
          dist: 3500,
          spreadX: 0,
          spreadY: 60,
          flankSide: 1,
          flankUp: 120,
          reengageDist: 3000
        });
      } else {
        // Solar Corona: Heavy Artillery Solar Siege Dreadnought (frequent Plasma Novas!)
        this.waveSpawnQueue.push({
          id: 'boss_main',
          name: `☀️ ${this.activeSystem.name} Solar Siege Dreadnought`,
          archetype: 'boss',
          bossType: 'siege',
          isBoss: true,
          isSingularityBoss: false,
          hp: Math.round(baseEnemyHp * 4.4),
          enemyShield: Math.round(baseEnemyHp * 1.0),
          maxEnemyShield: Math.round(baseEnemyHp * 1.0),
          dmg: Math.round(baseEnemyDmg * 1.45),
          speed: 96 + Math.min(28, sysLvl * 0.6),
          radius: 92,
          color: '#fb923c',
          dist: 3550,
          spreadX: 0,
          spreadY: 60,
          flankSide: 1,
          flankUp: 120,
          reengageDist: 3100
        });
      }
    }
  }

  processWaveSpawnQueue(now) {
    if (!this.waveSpawnQueue || this.waveSpawnQueue.length === 0) return;
    if (now < this.nextSpawnAt) return;

    const spec = this.waveSpawnQueue.shift();
    this.nextSpawnAt = now + (spec.spawnDelayMs || 1000);

    const p = this.player3D;
    const spawnPos = {
      x: p.pos.x + p.forward.x * spec.dist + p.right.x * spec.spreadX + p.up.x * spec.spreadY,
      y: p.pos.y + p.forward.y * spec.dist + p.right.y * spec.spreadX + p.up.y * spec.spreadY,
      z: p.pos.z + p.forward.z * spec.dist + p.right.z * spec.spreadX + p.up.z * spec.spreadY
    };

    this.enemies3D.push({
      id: spec.id,
      name: spec.name,
      archetype: spec.archetype || 'fighter',
      bossType: spec.bossType || null,
      isBoss: spec.isBoss,
      isSingularityBoss: !!spec.isSingularityBoss,
      pos: spawnPos,
      vel: { x: -p.forward.x * spec.speed, y: -p.forward.y * spec.speed, z: -p.forward.z * spec.speed },
      hp: spec.hp,
      maxHp: spec.hp,
      enemyShield: spec.enemyShield || 0,
      maxEnemyShield: spec.maxEnemyShield || 0,
      sniperCharge: 0,
      lastMissileAt: performance.now() - 2500,
      lastCarrierSpawnAt: performance.now() - 2000,
      lastHitAt: performance.now(),
      dmg: spec.dmg,
      speed: spec.speed,
      curSpeed: spec.speed,
      radius: spec.radius,
      color: spec.color,
      aiState: 'attack_pass',
      aiTimer: 0,
      flankSide: spec.flankSide,
      flankUp: spec.flankUp,
      reengageDist: spec.reengageDist,
      lastShot: now + 1100 + Math.random() * 1000
    });

    // Subtle warp-in flash at spawn point
    this.spawn3DExplosion(spawnPos, spec.isBoss ? '#c084fc' : '#00f0ff', spec.isBoss ? 26 : 10);
  }

  // Vector Math Helpers for 6-DOF 3D Flight
  vecNorm(v) {
    const len = Math.hypot(v.x, v.y, v.z) || 1;
    return { x: v.x / len, y: v.y / len, z: v.z / len };
  }
  vecCross(a, b) {
    return {
      x: a.y * b.z - a.z * b.y,
      y: a.z * b.x - a.x * b.z,
      z: a.x * b.y - a.y * b.x
    };
  }
  vecDot(a, b) {
    return a.x * b.x + a.y * b.y + a.z * b.z;
  }
  rotateBasis(v, axis, angle) {
    // Rodrigues' rotation formula
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const dot = this.vecDot(v, axis);
    const cross = this.vecCross(axis, v);
    return this.vecNorm({
      x: v.x * cos + cross.x * sin + axis.x * dot * (1 - cos),
      y: v.y * cos + cross.y * sin + axis.y * dot * (1 - cos),
      z: v.z * cos + cross.z * sin + axis.z * dot * (1 - cos)
    });
  }

  // Transform world 3D point into Player Ship's local Camera Space (x: right, y: up, z: forward depth)
  worldToShipLocal(worldPt) {
    const p = this.player3D;
    const dx = worldPt.x - p.pos.x;
    const dy = worldPt.y - p.pos.y;
    const dz = worldPt.z - p.pos.z;
    return {
      x: dx * p.right.x + dy * p.right.y + dz * p.right.z,
      y: dx * p.up.x + dy * p.up.y + dz * p.up.z,
      z: dx * p.forward.x + dy * p.forward.y + dz * p.forward.z
    };
  }

  // Web Audio 3D Starfighter Combat Synthesizer (respects global sfx mute toggle)
  playCombatSfx(type) {
    try {
      if (typeof window !== 'undefined' && window.sfx && window.sfx.enabled === false) return;
      let ctx = (typeof window !== 'undefined' && window.sfx && window.sfx.ctx) ? window.sfx.ctx : this._combatAudioCtx;
      if (!ctx && typeof window !== 'undefined') {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          ctx = new AudioCtx();
          this._combatAudioCtx = ctx;
        }
      }
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});

      const t = ctx.currentTime;
      const makeNoise = (dur, filterFreq, gainVal) => {
        const bufLen = Math.max(1, Math.floor(ctx.sampleRate * dur));
        const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const filt = ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(filterFreq, t);
        filt.frequency.exponentialRampToValueAtTime(120, t + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(gainVal, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        src.connect(filt);
        filt.connect(g);
        g.connect(ctx.destination);
        src.start(t);
      };

      if (type === 'laser') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(760 + Math.random() * 90, t);
        osc.frequency.exponentialRampToValueAtTime(210, t + 0.065);
        g.gain.setValueAtTime(0.032, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.07);
      } else if (type === 'hit') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1180, t);
        osc.frequency.exponentialRampToValueAtTime(640, t + 0.035);
        g.gain.setValueAtTime(0.035, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.04);
      } else if (type === 'crit') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1320, t);
        osc.frequency.setValueAtTime(1760, t + 0.03);
        g.gain.setValueAtTime(0.055, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.12);
      } else if (type === 'missile') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(980, t);
        osc.frequency.setValueAtTime(1320, t + 0.06);
        osc.frequency.exponentialRampToValueAtTime(340, t + 0.28);
        g.gain.setValueAtTime(0.045, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.29);
        makeNoise(0.32, 1600, 0.07);
      } else if (type === 'barrel_roll') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(280, t);
        osc.frequency.exponentialRampToValueAtTime(860, t + 0.18);
        osc.frequency.exponentialRampToValueAtTime(420, t + 0.42);
        g.gain.setValueAtTime(0.06, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.45);
        makeNoise(0.35, 2200, 0.055);
      } else if (type === 'shield_hit') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(420, t);
        osc.frequency.exponentialRampToValueAtTime(150, t + 0.12);
        g.gain.setValueAtTime(0.05, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.14);
      } else if (type === 'hull_hit') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(155, t);
        osc.frequency.exponentialRampToValueAtTime(42, t + 0.26);
        g.gain.setValueAtTime(0.14, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.29);
        makeNoise(0.24, 900, 0.12);
      } else if (type === 'explosion' || type === 'boss_explosion') {
        const isBoss = type === 'boss_explosion';
        const dur = isBoss ? 0.72 : 0.34;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(isBoss ? 120 : 160, t);
        osc.frequency.exponentialRampToValueAtTime(28, t + dur);
        g.gain.setValueAtTime(isBoss ? 0.16 : 0.09, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t); osc.stop(t + dur + 0.02);
        makeNoise(dur, isBoss ? 1400 : 1100, isBoss ? 0.15 : 0.09);
      } else if (type === 'boss_warp') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(92, t);
        osc.frequency.exponentialRampToValueAtTime(55, t + 0.65);
        g.gain.setValueAtTime(0.08, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.68);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.7);
      } else if (type === 'victory') {
        [392, 523.25, 659.25, 783.99].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t + idx * 0.09);
          g.gain.setValueAtTime(0.07, t + idx * 0.09);
          g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.09 + 0.25);
          osc.connect(g); g.connect(ctx.destination);
          osc.start(t + idx * 0.09); osc.stop(t + idx * 0.09 + 0.26);
        });
      } else if (type === 'defeat') {
        [260, 210, 155, 98].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, t + idx * 0.12);
          g.gain.setValueAtTime(0.06, t + idx * 0.12);
          g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.12 + 0.24);
          osc.connect(g); g.connect(ctx.destination);
          osc.start(t + idx * 0.12); osc.stop(t + idx * 0.12 + 0.25);
        });
      }
    } catch (e) {}
  }

  spawnDamagePopup3D(pos, text, color = '#ffffff', isBig = false) {
    if (!this.damagePopups3D) this.damagePopups3D = [];
    this.damagePopups3D.push({
      pos: { x: pos.x + (Math.random() - 0.5) * 30, y: pos.y + 20, z: pos.z },
      text,
      color,
      isBig,
      life: isBig ? 0.95 : 0.65,
      maxLife: isBig ? 0.95 : 0.65
    });
    if (this.damagePopups3D.length > 16) this.damagePopups3D.shift();
  }

  triggerBarrelRoll() {
    if (this.mode !== 'combat3d' || this.combatEnded || !this.player3D) return;
    const now = performance.now();
    const elapsed = now - (this.lastRollTime || 0);
    if (this.lastRollTime > 0 && elapsed < this.rollCooldownMs) {
      return;
    }
    this.lastRollTime = now;
    const p = this.player3D;
    let dir = this.rollDir;
    if (this.keys['KeyA'] || this.keys['ArrowLeft'] || (this.touchStick && this.touchStick.active && this.touchStick.nx < -0.15)) {
      dir = -1;
    } else if (this.keys['KeyD'] || this.keys['ArrowRight'] || (this.touchStick && this.touchStick.active && this.touchStick.nx > 0.15)) {
      dir = 1;
    } else {
      dir = -this.rollDir;
    }
    this.rollDir = dir;
    p.rollDir = dir;
    p.evadeTimer = this.rollDurationMs / 1000;
    p.rollAnimAngle = 0;
    this.screenShake = Math.max(this.screenShake || 0, 4);
    this.playCombatSfx('barrel_roll');

    // Barrel Roll breaks enemy missile lock & evades incoming homing missiles!
    if (this.enemyMissiles3D && this.enemyMissiles3D.length > 0) {
      let evaded = 0;
      for (let i = this.enemyMissiles3D.length - 1; i >= 0; i--) {
        const em = this.enemyMissiles3D[i];
        const dist = Math.hypot(em.pos.x - p.pos.x, em.pos.y - p.pos.y, em.pos.z - p.pos.z);
        if (dist < 1450) {
          this.spawn3DExplosion(em.pos, '#00f0ff', 14);
          this.enemyMissiles3D.splice(i, 1);
          evaded++;
        }
      }
      if (evaded > 0) {
        this.spawnDamagePopup3D(
          { x: p.pos.x + p.forward.x * 260, y: p.pos.y + p.up.y * 40, z: p.pos.z + p.forward.z * 260 },
          `💨 EVADED ${evaded} MISSILE${evaded > 1 ? 'S' : ''}!`,
          '#00ff88',
          true
        );
        this.showToast(`💨 BARREL ROLL EVADED ${evaded} INCOMING MISSILE${evaded > 1 ? 'S' : ''}!`);
      }
    }
  }

  firePlayerLasers() {
    const now = performance.now();
    const isOvercharged = (this.overchargeTimer || 0) > 0;
    const baseCooldown = Math.max(95, 230 - this.turretLevel * 2.5);
    const cooldown = isOvercharged ? Math.max(60, baseCooldown * 0.6) : baseCooldown;
    if (now - this.player3D.lastFireTime < cooldown) return;
    this.player3D.lastFireTime = now;

    const p = this.player3D;
    const rMult = (this.rarityBonus && this.rarityBonus.dmgMult) || 1.0;
    const dmgPerShot = Math.round((18 + Math.pow(this.turretLevel, 1.55) * 1.45) * rMult * (isOvercharged ? 1.35 : 1.0));
    const laserSpeed = 1850 + this.turretLevel * 12;

    // Aim gently toward mouse cursor (desktop mouse mode) or straight ahead (mobile touch & keyboard mode — no auto-aim)
    let aimDir;
    if (this.isTouchDevice || this.useKeyboardSteer) {
      aimDir = { x: p.forward.x, y: p.forward.y, z: p.forward.z };
    } else {
      const normMx = (this.mouseX - this.width / 2) / (this.width / 2);
      const normMy = -(this.mouseY - this.height / 2) / (this.height / 2);
      aimDir = this.vecNorm({
        x: p.forward.x + p.right.x * normMx * 0.38 + p.up.x * normMy * 0.38,
        y: p.forward.y + p.right.y * normMx * 0.38 + p.up.y * normMy * 0.38,
        z: p.forward.z + p.right.z * normMx * 0.38 + p.up.z * normMy * 0.38
      });
    }

    // Wing hardpoint offsets (Twin cannons or Quad cannons at Turret Lvl 25+)
    const offsets = this.turretLevel >= 25 ? [-28, -12, 12, 28] : [-18, 18];
    const perBoltDmg = dmgPerShot / offsets.length;
    const color = this.turretLevel >= 40 ? '#ffd700' : this.turretLevel >= 20 ? '#c084fc' : '#00f0ff';

    for (const offX of offsets) {
      this.lasers3D.push({
        isPlayer: true,
        pos: {
          x: p.pos.x + p.forward.x * 35 + p.right.x * offX - p.up.x * 8,
          y: p.pos.y + p.forward.y * 35 + p.right.y * offX - p.up.y * 8,
          z: p.pos.z + p.forward.z * 35 + p.right.z * offX - p.up.z * 8
        },
        vel: {
          x: aimDir.x * laserSpeed,
          y: aimDir.y * laserSpeed,
          z: aimDir.z * laserSpeed
        },
        dmg: perBoltDmg,
        color,
        life: 2.2
      });
    }
    this.playCombatSfx('laser');
  }

  isEnemyInFrontView(e) {
    if (!e || !e.pos) return false;
    const loc = this.worldToShipLocal(e.pos);
    if (loc.z <= 40) return false;
    const w = this.width || 960;
    const h = this.height || 540;
    const fov = (this.player3D && this.player3D.evadeTimer > 0) ? 515 : 560;
    const scale = fov / loc.z;
    const sx = (w * 0.5) + loc.x * scale;
    const sy = (h * 0.5) - loc.y * scale;
    return sx >= 16 && sx <= w - 16 && sy >= 16 && sy <= h - 16;
  }

  getMissileLockTarget() {
    if (!this.enemies3D || this.enemies3D.length === 0) return null;
    let bestFront = null;
    let bestFrontDist = Infinity;

    for (const e of this.enemies3D) {
      if (!this.isEnemyInFrontView(e)) continue;
      const loc = this.worldToShipLocal(e.pos);
      const dist = Math.hypot(loc.x, loc.y, loc.z);
      if (dist < bestFrontDist) {
        bestFrontDist = dist;
        bestFront = e;
      }
    }
    return bestFront;
  }

  fireHomingMissile() {
    if (this.mode !== 'combat3d' || this.combatEnded) return;
    const now = performance.now();
    const elapsed = now - (this.lastMissileTime || 0);
    if (this.lastMissileTime > 0 && elapsed < this.missileCooldownMs) {
      const rem = ((this.missileCooldownMs - elapsed) / 1000).toFixed(1);
      this.showToast(`⏳ Homing Missile recharging (${rem}s)...`);
      return;
    }
    const target = this.getMissileLockTarget();
    if (!target) {
      this.showToast('🎯 No hostile in front view — turn toward a ship to lock missile!');
      return;
    }

    this.lastMissileTime = now;
    const p = this.player3D;
    const rMult = (this.rarityBonus && this.rarityBonus.dmgMult) || 1.0;
    const baseShotDmg = Math.round((18 + Math.pow(this.turretLevel, 1.55) * 1.45) * rMult);
    const missileDmg = Math.round(baseShotDmg * 5.0);

    const isCelestial = !!(this.rarityBonus && this.rarityBonus.label === 'Celestial');
    const isMythic = !!(this.rarityBonus && this.rarityBonus.label === 'Mythic');
    const salvoTargets = [target];
    if (isCelestial) {
      const frontOthers = (this.enemies3D || []).filter(e => e.id !== target.id && this.isEnemyInFrontView(e));
      salvoTargets.push(frontOthers[0] || target);
      salvoTargets.push(frontOthers[1] || frontOthers[0] || target);
    } else if (isMythic) {
      const secondTarget = (this.enemies3D || []).find(e => e.id !== target.id && this.isEnemyInFrontView(e)) || target;
      salvoTargets.push(secondTarget);
    }

    const wingOffsets = salvoTargets.length === 3 ? [-32, 0, 32] : (salvoTargets.length === 2 ? [-28, 28] : [0]);
    const splayDirs = salvoTargets.length === 3 ? [-0.22, 0, 0.22] : (salvoTargets.length === 2 ? [-0.18, 0.18] : [0]);
    for (let k = 0; k < salvoTargets.length; k++) {
      const tgt = salvoTargets[k];
      const off = wingOffsets[k];
      const sp = splayDirs[k];
      this.missiles3D.push({
        pos: {
          x: p.pos.x + p.forward.x * 45 + p.right.x * off - p.up.x * 16,
          y: p.pos.y + p.forward.y * 45 + p.right.y * off - p.up.y * 16,
          z: p.pos.z + p.forward.z * 45 + p.right.z * off - p.up.z * 16
        },
        vel: {
          x: (p.forward.x + p.right.x * sp) * 680,
          y: (p.forward.y + p.right.y * sp) * 680,
          z: (p.forward.z + p.right.z * sp) * 680
        },
        speed: 1080,
        targetId: tgt.id,
        dmg: missileDmg,
        life: 8.0,
        trail: []
      });
    }
    this.missileCamImpact = null;
    this.screenShake = Math.max(this.screenShake || 0, isCelestial ? 6.2 : (isMythic ? 5.0 : 3.5));
    this.playCombatSfx('missile');
    this.showToast(isCelestial
      ? `🌌🚀🚀🚀 CELESTIAL TRIPLE SALVO LOCKED ON ${target.name.toUpperCase()}!`
      : (isMythic
        ? `🚀🚀 MYTHIC TWIN SALVO LOCKED ON ${target.name.toUpperCase()}!`
        : `🚀 HOMING MISSILE LOCKED ON ${target.name.toUpperCase()}!`));
  }

  applyDamageToEnemy3D(e, rawDmg, isMissile = false) {
    const now = performance.now();
    e.lastHitAt = now;
    if (e.invulnerableUntil && now < e.invulnerableUntil) {
      if (now - (e._lastShieldPopupAt || 0) > 650) {
        e._lastShieldPopupAt = now;
        const secLeft = Math.max(1, Math.ceil((e.invulnerableUntil - now) / 1000));
        this.spawnDamagePopup3D(e.pos, `🛡️ SHIELDED (${secLeft}s)`, '#38bdf8', true);
      }
      return;
    }
    let rem = rawDmg;
    if (e.enemyShield > 0) {
      const shieldDmg = isMissile ? Math.round(rem * 2.0) : rem;
      if (e.enemyShield >= shieldDmg) {
        e.enemyShield -= shieldDmg;
        rem = 0;
      } else {
        const absorbed = isMissile ? Math.round(e.enemyShield / 2.0) : e.enemyShield;
        e.enemyShield = 0;
        rem = Math.max(0, rem - absorbed);
        this.spawnDamagePopup3D(e.pos, '💥 SHIELD BROKEN!', '#38bdf8', true);
      }
    }
    if (rem > 0) e.hp -= rem;

    // Wave 3 Command Boss Phase 2 Overdrive at 50% HP (skip passive Rift Motherships)
    if (e.isBoss && !e.isRiftCarrier && !this.bossPhase2Triggered && e.hp > 0 && e.hp <= e.maxHp * 0.5) {
      this.bossPhase2Triggered = true;
      this.screenShake = Math.max(this.screenShake || 0, 12);
      this.spawn3DExplosion(e.pos, '#ffd700', 30);
      this.showToast('🔥 BOSS PHASE 2 OVERDRIVE! Escort drones & homing missile incoming!');
      this.launchEnemyHomingMissile(e);
      // Spawn 2 Swarm Escort Drones around the boss
      const p = this.player3D;
      const sysLvl = this.activeSystem ? this.activeSystem.level : 1;
      const baseHp = 105 + Math.pow(sysLvl, 1.68) * 16.5;
      const baseDmg = 16 + Math.pow(sysLvl, 1.48) * 3.0;
      for (let k = 0; k < 2; k++) {
        const side = k === 0 ? -1 : 1;
        this.enemies3D.push({
          id: `boss_escort_${Date.now()}_${k}`,
          name: `⚡ Boss Escort Drone ${k + 1}`,
          archetype: 'swarm',
          isBoss: false,
          isSingularityBoss: false,
          pos: {
            x: e.pos.x + (p ? p.right.x * side * 220 : side * 220),
            y: e.pos.y + (p ? p.up.y * 80 : 80),
            z: e.pos.z + (p ? p.right.z * side * 220 : 0)
          },
          vel: { x: e.vel.x, y: e.vel.y, z: e.vel.z },
          hp: Math.round(baseHp * 0.55),
          maxHp: Math.round(baseHp * 0.55),
          enemyShield: 0,
          maxEnemyShield: 0,
          sniperCharge: 0,
          lastMissileAt: performance.now(),
          dmg: Math.round(baseDmg * 0.7),
          speed: 215 + Math.min(60, sysLvl * 1.2),
          curSpeed: 215,
          radius: 30,
          color: '#34d399',
          aiState: 'attack_pass',
          aiTimer: 0,
          flankSide: side,
          flankUp: side * 120,
          reengageDist: 2600,
          lastShot: performance.now(),
          lastCollisionAt: 0
        });
      }
    }
    return e.hp <= 0;
  }

  launchEnemyHomingMissile(e) {
    const p = this.player3D;
    if (!p || !e) return;
    const toP = this.vecNorm({
      x: p.pos.x - e.pos.x,
      y: p.pos.y - e.pos.y,
      z: p.pos.z - e.pos.z
    });
    const mSpeed = e.isBoss ? 560 : 510;
    this.enemyMissiles3D.push({
      pos: { x: e.pos.x, y: e.pos.y, z: e.pos.z },
      vel: { x: toP.x * mSpeed, y: toP.y * mSpeed, z: toP.z * mSpeed },
      speed: mSpeed,
      dmg: Math.round(e.dmg * (e.isBoss ? 2.1 : 1.75)),
      life: 6.5,
      trail: []
    });
    this.playCombatSfx('missile');
  }

  updateCombat3D(dt) {
    if (this.combatEnded) return;
    const p = this.player3D;
    const now = performance.now();

    // 0. Process Staggered 1-by-1 Wave Spawning (1 ship per second)
    this.processWaveSpawnQueue(now);

    // 1. Pitch & Yaw Steering Controls (Virtual Touch Stick on mobile, Mouse + WASD/Arrows on desktop)
    let targetYaw = 0;
    let targetPitch = 0;

    if (this.touchStick && this.touchStick.active) {
      const shapeStick = (val) => {
        const dead = 0.12;
        const mag = Math.abs(val);
        if (mag <= dead) return 0;
        const norm = Math.min(1, (mag - dead) / (1 - dead));
        return Math.sign(val) * (norm * norm);
      };
      targetYaw += shapeStick(this.touchStick.nx) * 0.62;
      targetPitch -= shapeStick(this.touchStick.ny) * 0.58;
    } else if (!this.isTouchDevice && !this.useKeyboardSteer) {
      // Mouse flight deadzone near center
      const mxNorm = (this.mouseX - this.width / 2) / (this.width / 2);
      const myNorm = (this.mouseY - this.height / 2) / (this.height / 2);
      if (Math.abs(mxNorm) > 0.08) targetYaw += mxNorm * 1.45;
      if (Math.abs(myNorm) > 0.08) targetPitch -= myNorm * 1.35;
    }

    if (this.keys['KeyA'] || this.keys['ArrowLeft']) targetYaw -= 0.95;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) targetYaw += 0.95;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) targetPitch += 0.90;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) targetPitch -= 0.90;

    // Smooth angular inertia
    p.yawRate += (targetYaw - p.yawRate) * Math.min(1, dt * 8);
    p.pitchRate += (targetPitch - p.pitchRate) * Math.min(1, dt * 8);
    p.rollBank += (-p.yawRate * 0.48 - p.rollBank) * Math.min(1, dt * 7);

    // Rotate ship 3D basis vectors (right = up × forward, up = forward × right)
    if (Math.abs(p.yawRate) > 0.001) {
      p.forward = this.rotateBasis(p.forward, p.up, p.yawRate * dt);
      p.right = this.vecNorm(this.vecCross(p.up, p.forward));
    }
    if (Math.abs(p.pitchRate) > 0.001) {
      p.forward = this.rotateBasis(p.forward, p.right, -p.pitchRate * dt);
      p.up = this.vecNorm(this.vecCross(p.forward, p.right));
    }

    // 2. 3D Combat Cruise Speed + Barrel-Roll Evade Boost & 360° Spin
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 28);
    if (p.evadeTimer > 0) {
      p.evadeTimer = Math.max(0, p.evadeTimer - dt);
      const rollDurSec = (this.rollDurationMs || 550) / 1000;
      const progress = 1 - (p.evadeTimer / rollDurSec);
      p.rollAnimAngle = progress * Math.PI * 2 * (p.rollDir || 1);
      p.speed = 360;
      const strafe = 290 * (p.rollDir || 1) * Math.sin(progress * Math.PI);
      p.vel.x = p.forward.x * p.speed + p.right.x * strafe;
      p.vel.y = p.forward.y * p.speed + p.right.y * strafe;
      p.vel.z = p.forward.z * p.speed + p.right.z * strafe;
    } else {
      p.rollAnimAngle = 0;
      p.speed = 220;
      p.vel.x = p.forward.x * p.speed;
      p.vel.y = p.forward.y * p.speed;
      p.vel.z = p.forward.z * p.speed;
    }

    p.pos.x += p.vel.x * dt;
    p.pos.y += p.vel.y * dt;
    p.pos.z += p.vel.z * dt;

    // Wrap space dust particles inside a 3000x3000x3000 cube around the player ship
    for (const d of this.spaceDust3D) {
      if (d.x - p.pos.x > 1500) d.x -= 3000;
      else if (d.x - p.pos.x < -1500) d.x += 3000;
      if (d.y - p.pos.y > 1500) d.y -= 3000;
      else if (d.y - p.pos.y < -1500) d.y += 3000;
      if (d.z - p.pos.z > 1500) d.z -= 3000;
      else if (d.z - p.pos.z < -1500) d.z += 3000;
    }

    // 3. Always-On Smart Auto-Shoot (Desktop + Mobile) when any enemy or destructible asteroid is in front cone (L-Click also fires manually)
    let shouldAutoFire = false;
    if (this.enemies3D.length > 0) {
      for (const e of this.enemies3D) {
        const loc = this.worldToShipLocal(e.pos);
        if (loc.z > 40 && loc.z < 3000 && Math.abs(loc.x / loc.z) < 0.50 && Math.abs(loc.y / loc.z) < 0.50) {
          shouldAutoFire = true;
          break;
        }
      }
    }
    if (!shouldAutoFire && this.asteroids3D && this.asteroids3D.length > 0) {
      for (const ast of this.asteroids3D) {
        const loc = this.worldToShipLocal(ast.pos);
        if (loc.z > 45 && loc.z < 2200 && Math.abs(loc.x / loc.z) < 0.28 && Math.abs(loc.y / loc.z) < 0.28) {
          shouldAutoFire = true;
          break;
        }
      }
    }
    if (this.mouseDown || shouldAutoFire) {
      this.firePlayerLasers();
    }

    // 4. Shield Auto-Regeneration after 3.2s out of enemy fire & hit-flash decay
    if (this.hullHitFlash > 0) this.hullHitFlash = Math.max(0, this.hullHitFlash - dt * 1.6);
    if (this.shieldHitFlash > 0) this.shieldHitFlash = Math.max(0, this.shieldHitFlash - dt * 2.2);
    if (now - p.lastHitTime > 3200 && p.shield < p.maxShield) {
      const regenRate = 24 + this.shieldLevel * 11;
      p.shield = Math.min(p.maxShield, p.shield + regenRate * dt);
    }

    // 5. Update 3D Enemy AI
    // Loop: Face-to-Face Approach (ramming hazard if you fly straight in!) -> Brief Rear Flyby -> Wide Side Flank Overtake -> Curve Back Face-to-Face!
    const sysLvl = this.activeSystem ? this.activeSystem.level : 1;
    for (let i = this.enemies3D.length - 1; i >= 0; i--) {
      const e = this.enemies3D[i];
      const local = this.worldToShipLocal(e.pos); // local.z > 0 is in front of player, local.x is right
      e.behindTime = (local.z < 80) ? ((e.behindTime || 0) + dt) : 0;

      // Anti-softlock micro-warp failsafe: never allow an enemy, boss, or Rift Carrier to get stuck behind the player
      if (e.behindTime > 4.5 || local.z < -2600) {
        this.spawn3DExplosion(e.pos, e.isRiftCarrier ? '#e879f9' : '#00f0ff', 10);
        const warpDist = e.isRiftCarrier ? 1750 : (e.isBoss ? 2250 : 1850);
        const side = e.flankSide || (Math.random() < 0.5 ? -1 : 1);
        const upOff = (Math.random() - 0.5) * 260;
        e.pos.x = p.pos.x + p.forward.x * warpDist + p.right.x * (side * 420) + p.up.x * upOff;
        e.pos.y = p.pos.y + p.forward.y * warpDist + p.right.y * (side * 420) + p.up.y * upOff;
        e.pos.z = p.pos.z + p.forward.z * warpDist + p.right.z * (side * 420) + p.up.z * upOff;
        const vDir = e.isRiftCarrier ? p.forward : { x: -p.forward.x, y: -p.forward.y, z: -p.forward.z };
        e.curSpeed = e.isRiftCarrier ? p.speed : e.speed;
        e.vel.x = vDir.x * e.curSpeed;
        e.vel.y = vDir.y * e.curSpeed;
        e.vel.z = vDir.z * e.curSpeed;
        if (!e.isRiftCarrier) {
          e.aiState = 'attack_pass';
          e.aiTimer = 0;
        }
        e.behindTime = 0;
        this.spawn3DExplosion(e.pos, e.isRiftCarrier ? '#e879f9' : '#00f0ff', e.isBoss ? 22 : 12);
        continue;
      }

      const toPlayer = {
        x: p.pos.x - e.pos.x,
        y: p.pos.y - e.pos.y,
        z: p.pos.z - e.pos.z
      };
      const dist = Math.hypot(toPlayer.x, toPlayer.y, toPlayer.z) || 1;
      const dirToPlayer = { x: toPlayer.x / dist, y: toPlayer.y / dist, z: toPlayer.z / dist };
      const enemyHeading = this.vecNorm(e.vel.x || e.vel.y || e.vel.z ? e.vel : dirToPlayer);
      const facingDotPre = enemyHeading.x * dirToPlayer.x + enemyHeading.y * dirToPlayer.y + enemyHeading.z * dirToPlayer.z;

      let desiredDir = dirToPlayer;
      let targetEnemySpeed = e.speed;

      if (e.isRiftCarrier) {
        // Rift Mothership pacing: boost ahead if player flew past, otherwise fly in the same direction as the player
        if (local.z < 180) {
          const rSide = e.flankSide || 1;
          const rUp = (e.flankUp || 0) * 0.4;
          const frontTarget = {
            x: p.pos.x + p.forward.x * 1450 + p.right.x * (rSide * 320) + p.up.x * rUp,
            y: p.pos.y + p.forward.y * 1450 + p.right.y * (rSide * 320) + p.up.y * rUp,
            z: p.pos.z + p.forward.z * 1450 + p.right.z * (rSide * 320) + p.up.z * rUp
          };
          desiredDir = this.vecNorm({
            x: frontTarget.x - e.pos.x,
            y: frontTarget.y - e.pos.y,
            z: frontTarget.z - e.pos.z
          });
          targetEnemySpeed = p.speed + 360 + Math.min(600, Math.max(0, -local.z) * 0.65);
        } else {
          desiredDir = { x: p.forward.x, y: p.forward.y, z: p.forward.z };
          targetEnemySpeed = local.z < 1500 ? p.speed * 1.02 : p.speed * 0.94;
        }
      } else if (e.aiState === 'attack_pass') {
        // Face-to-face approach; escape to flank if stuck behind player so slow ships never tail-chase forever
        const breakOffDist = e.isSingularityBoss ? 340 : 215;
        if ((local.z < -40 && e.behindTime > 1.1) || local.z < -320) {
          e.aiState = 'flank_return';
          e.aiTimer = 5.5;
          e.flankSide = Math.abs(local.x) > 60 ? (local.x >= 0 ? 1 : -1) : (e.flankSide || 1);
          e.flankUp = (Math.random() - 0.5) * 340;
        } else if (dist < breakOffDist || (dist < 520 && facingDotPre < 0.05)) {
          e.aiState = 'pass_behind';
          e.aiTimer = 0.85;
          // Choose flank side away from current side or alternate for cinematic crossing passes
          if (Math.abs(local.x) > 80) {
            e.flankSide = local.x >= 0 ? 1 : -1;
          } else {
            e.flankSide = -e.flankSide;
          }
          e.flankUp = (Math.random() - 0.5) * 340;
        }
      } else if (e.aiState === 'pass_behind') {
        // Brief fly-past behind player while beginning to bank outward to the flank
        e.aiTimer -= dt;
        const bankTarget = {
          x: p.pos.x - p.forward.x * 450 + p.right.x * (e.flankSide * 620) + p.up.x * e.flankUp,
          y: p.pos.y - p.forward.y * 450 + p.right.y * (e.flankSide * 620) + p.up.y * e.flankUp,
          z: p.pos.z - p.forward.z * 450 + p.right.z * (e.flankSide * 620) + p.up.z * e.flankUp
        };
        desiredDir = this.vecNorm({
          x: bankTarget.x - e.pos.x,
          y: bankTarget.y - e.pos.y,
          z: bankTarget.z - e.pos.z
        });
        targetEnemySpeed = Math.max(e.speed * 1.4, p.speed * 0.9);
        if (e.aiTimer <= 0) {
          e.aiState = 'flank_return';
          e.aiTimer = 5.0;
        }
      } else if (e.aiState === 'flank_return') {
        // Turn around behind player and boost wide along the side to overtake into front hemisphere
        e.aiTimer -= dt;
        const flankWaypoint = {
          x: p.pos.x + p.forward.x * 1150 + p.right.x * (e.flankSide * 920) + p.up.x * e.flankUp,
          y: p.pos.y + p.forward.y * 1150 + p.right.y * (e.flankSide * 920) + p.up.y * e.flankUp,
          z: p.pos.z + p.forward.z * 1150 + p.right.z * (e.flankSide * 920) + p.up.z * e.flankUp
        };
        desiredDir = this.vecNorm({
          x: flankWaypoint.x - e.pos.x,
          y: flankWaypoint.y - e.pos.y,
          z: flankWaypoint.z - e.pos.z
        });
        // Strong catch-up boost faster than player so enemies never get stuck behind you
        const behindBonus = Math.min(700, Math.max(0, -local.z) * 0.7);
        targetEnemySpeed = Math.max(e.speed * 2.4, p.speed + 340 + behindBonus);
        if (local.z > 650 || (e.aiTimer <= 0 && local.z > 250)) {
          e.aiState = 'reengage_front';
          e.aiTimer = 4.5;
        }
      } else if (e.aiState === 'reengage_front') {
        // Sweep back ahead of the player to set up a fresh face-to-face attack run
        e.aiTimer -= dt;
        const frontWaypoint = {
          x: p.pos.x + p.forward.x * e.reengageDist + p.right.x * (e.flankSide * 300) + p.up.x * (e.flankUp * 0.6),
          y: p.pos.y + p.forward.y * e.reengageDist + p.right.y * (e.flankSide * 300) + p.up.y * (e.flankUp * 0.6),
          z: p.pos.z + p.forward.z * e.reengageDist + p.right.z * (e.flankSide * 300) + p.up.z * (e.flankUp * 0.6)
        };
        desiredDir = this.vecNorm({
          x: frontWaypoint.x - e.pos.x,
          y: frontWaypoint.y - e.pos.y,
          z: frontWaypoint.z - e.pos.z
        });
        const behindBonus = Math.min(650, Math.max(0, -local.z) * 0.65);
        targetEnemySpeed = Math.max(e.speed * 2.1, p.speed + 260 + behindBonus);
        if (local.z > 1650 || (e.aiTimer <= 0 && local.z > 450)) {
          e.aiState = 'attack_pass';
        } else if (e.aiTimer <= 0 && local.z <= 450) {
          e.aiState = 'flank_return';
          e.aiTimer = 4.5;
        }
      }

      const isCatchingUpFromBehind = (local.z < 220) && (e.aiState === 'flank_return' || e.aiState === 'reengage_front' || e.isRiftCarrier);
      const curDir = this.vecNorm(e.vel.x || e.vel.y || e.vel.z ? e.vel : desiredDir);
      const turnRate = isCatchingUpFromBehind ? 5.5 : (e.aiState === 'attack_pass' ? (e.isBoss ? 1.5 : 2.2) : (e.isBoss ? 3.2 : 4.2));
      const newDir = this.vecNorm({
        x: curDir.x + (desiredDir.x - curDir.x) * Math.min(1, dt * turnRate),
        y: curDir.y + (desiredDir.y - curDir.y) * Math.min(1, dt * turnRate),
        z: curDir.z + (desiredDir.z - curDir.z) * Math.min(1, dt * turnRate)
      });

      e.curSpeed = (e.curSpeed || e.speed) + (targetEnemySpeed - (e.curSpeed || e.speed)) * Math.min(1, dt * 3.5);
      e.vel.x = newDir.x * e.curSpeed;
      e.vel.y = newDir.y * e.curSpeed;
      e.vel.z = newDir.z * e.curSpeed;

      const eDt = ((this.warpSlowTimer || 0) > 0 && !isCatchingUpFromBehind) ? dt * 0.48 : dt;
      e.pos.x += e.vel.x * eDt;
      e.pos.y += e.vel.y * eDt;
      e.pos.z += e.vel.z * eDt;

      // Shielded Cruiser & Boss slow shield regen
      if (e.maxEnemyShield > 0 && e.enemyShield > 0 && e.enemyShield < e.maxEnemyShield) {
        e.enemyShield = Math.min(e.maxEnemyShield, e.enemyShield + e.maxEnemyShield * 0.04 * eDt);
      }

      // Direct Ship-to-Ship Collision -> Bypasses Shield and damages HULL directly! (Evaded during Barrel Roll)
      const postDist = Math.hypot(p.pos.x - e.pos.x, p.pos.y - e.pos.y, p.pos.z - e.pos.z);
      if (p.evadeTimer <= 0 && postDist <= (e.radius + 34) && now - (e.lastCollisionAt || 0) > 1200) {
        e.lastCollisionAt = now;
        const collisionHullDmg = Math.round(p.maxHull * (e.isBoss ? 0.24 : 0.14) + e.dmg * 0.35);
        p.hull = Math.max(0, p.hull - collisionHullDmg);
        p.lastHitTime = now;
        this.hullHitFlash = 0.65;
        this.screenShake = Math.max(this.screenShake || 0, 15);
        this.playCombatSfx('hull_hit');
        this.spawn3DExplosion(e.pos, '#ff3300', 22);
        this.showToast(`💥 HULL COLLISION! -${collisionHullDmg.toLocaleString()} HULL!`);

        // Knock enemy into break-off pass and inflict minor ramming damage to enemy (blocked if invulnerable)
        if (!e.isRiftCarrier) {
          e.aiState = 'pass_behind';
          e.aiTimer = 0.9;
        }
        if (!(e.invulnerableUntil && now < e.invulnerableUntil)) {
          e.hp -= Math.round(e.maxHp * 0.12);
        }
        if (e.hp <= 0) {
          const killXp = (e.isBoss ? 50 : (e.color === '#f59e0b' ? 15 : 10)) * this.activeSystem.level;
          this.awardCombatXp(killXp, true);
          this._recordCodexKill(e);
          this.spawn3DExplosion(e.pos, e.color, e.isBoss ? 45 : 22);
          this.enemies3D.splice(i, 1);
          this.checkWaveProgression();
        }

        if (p.hull <= 0) {
          this.end3DMission(false);
          return;
        }
        continue;
      }

      // Enemy Archetype Weapons: fire when player is in the enemy's front hemisphere (even if player turned 180°)
      const enemyFacingDot = newDir.x * dirToPlayer.x + newDir.y * dirToPlayer.y + newDir.z * dirToPlayer.z;
      if (e.archetype === 'sniper' && e.aiState === 'attack_pass' && enemyFacingDot > 0.55 && dist > 240 && dist < 3200) {
        e.sniperCharge = (e.sniperCharge || 0) + eDt;
        if (e.sniperCharge >= 1.35) {
          e.sniperCharge = 0;
          e.lastShot = now;
          const railSpeed = 1650 + sysLvl * 8;
          const aimDir = this.vecNorm({ x: p.pos.x - e.pos.x, y: p.pos.y - e.pos.y, z: p.pos.z - e.pos.z });
          this.lasers3D.push({
            isPlayer: false,
            pos: { x: e.pos.x, y: e.pos.y, z: e.pos.z },
            vel: { x: aimDir.x * railSpeed, y: aimDir.y * railSpeed, z: aimDir.z * railSpeed },
            dmg: Math.round(e.dmg * 1.45),
            color: '#ff2d78',
            life: 2.6
          });
        }
      } else {
        e.sniperCharge = 0;
      }

      // Weekly Black Hole Rift Passive Motherships: DO NOT FIRE, release 1 easy swarm ship every 5s until dead
      if (e.isRiftCarrier) {
        if (now - (e.lastCarrierSpawnAt || 0) >= 5000) {
          const activeSwarm = this.enemies3D.filter(en => !en.isRiftCarrier).length;
          if (activeSwarm < 12) {
            e.lastCarrierSpawnAt = now;
            this._spawnRiftSwarmShip(e.pos, 0);
          }
        }
        continue;
      }

      // Boss-Type Special Mechanics: Carrier Drone Launch & Void Juggernaut Shield Regen
      if (e.isBoss && e.bossType === 'carrier' && now - (e.lastCarrierSpawnAt || 0) > 7500) {
        const activeDrones = this.enemies3D.filter(en => !en.isBoss).length;
        if (activeDrones < 4) {
          e.lastCarrierSpawnAt = now;
          const baseHp = 85 + Math.pow(sysLvl, 1.54) * 14.5;
          const baseDmg = 13 + Math.pow(sysLvl, 1.36) * 2.35;
          const toSpawn = Math.min(2, 4 - activeDrones);
          for (let dIdx = 0; dIdx < toSpawn; dIdx++) {
            const side = dIdx === 0 ? -1 : 1;
            const dPos = {
              x: e.pos.x + p.right.x * (side * (e.radius + 45)),
              y: e.pos.y + p.up.y * (side * 30),
              z: e.pos.z + p.right.z * (side * (e.radius + 45))
            };
            this.enemies3D.push({
              id: `carrier_drone_${now}_${dIdx}`,
              name: '⚡ Carrier Drone',
              archetype: 'swarm',
              bossType: null,
              isBoss: false,
              isSingularityBoss: false,
              pos: dPos,
              vel: { x: dirToPlayer.x * 200, y: dirToPlayer.y * 200, z: dirToPlayer.z * 200 },
              hp: Math.round(baseHp * 0.28),
              maxHp: Math.round(baseHp * 0.28),
              enemyShield: 0,
              maxEnemyShield: 0,
              sniperCharge: 0,
              lastMissileAt: now,
              lastHitAt: now,
              dmg: Math.round(baseDmg * 0.38),
              speed: 205 + Math.min(50, sysLvl),
              curSpeed: 205,
              radius: 28,
              color: '#34d399',
              aiState: 'attack_pass',
              aiTimer: 0,
              flankSide: side,
              flankUp: side * 140,
              reengageDist: 2350,
              lastShot: now + 900
            });
            this.spawn3DExplosion(dPos, '#34d399', 8);
          }
          this.showToast('🚀 CARRIER LAUNCHED DRONE ESCORTS!');
        }
      }
      if (e.isBoss && e.bossType === 'juggernaut' && e.maxEnemyShield > 0 && e.enemyShield < e.maxEnemyShield && now - (e.lastHitAt || 0) > 2500) {
        e.enemyShield = Math.min(e.maxEnemyShield, e.enemyShield + e.maxEnemyShield * 0.04 * dt);
      }

      // Command Boss Telegraphed Plasma Nova (1.7s charge -> 5-bolt radial fan, evadable with Barrel Roll!)
      if (e.isBoss && (sysLvl >= 10 || e.bossType === 'siege')) {
        const novaCd = e.bossType === 'siege'
          ? (this.bossPhase2Triggered ? 4800 : 6400)
          : (this.bossPhase2Triggered ? 7800 : 10200);
        if ((e.bossNovaCharge || 0) > 0) {
          e.bossNovaCharge += dt;
          if (e.bossNovaCharge >= 1.7) {
            e.bossNovaCharge = 0;
            e.lastNovaAt = now;
            const novaSpeed = 880 + sysLvl * 5;
            const aimDir = this.vecNorm({
              x: p.pos.x - e.pos.x,
              y: p.pos.y - e.pos.y,
              z: p.pos.z - e.pos.z
            });
            [-0.24, -0.12, 0, 0.12, 0.24].forEach((ang) => {
              const shotDir = ang === 0 ? aimDir : this.rotateBasis(aimDir, p.up, ang);
              this.lasers3D.push({
                isPlayer: false,
                pos: { x: e.pos.x, y: e.pos.y, z: e.pos.z },
                vel: { x: shotDir.x * novaSpeed, y: shotDir.y * novaSpeed, z: shotDir.z * novaSpeed },
                dmg: Math.round(e.dmg * 0.85),
                color: '#ffd700',
                life: 3.0
              });
            });
            this.spawn3DExplosion(e.pos, '#c084fc', 14);
            this.playCombatSfx('missile');
          }
        } else if (e.aiState === 'attack_pass' && enemyFacingDot > 0.45 && dist > 200 && dist < 2600 && now - (e.lastNovaAt || 0) > novaCd) {
          e.bossNovaCharge = 0.01;
          this.showToast('⚡ BOSS CHARGING PLASMA NOVA — ROLL [SHIFT / 🌀]!');
        }
      }

      // Missile Gunship & Command Boss launch Homing Missiles (Roll to evade!)
      const missileCd = e.isBoss ? (this.bossPhase2Triggered ? 5200 : 7400) : 7200;
      if ((e.archetype === 'missile' || e.isBoss) && e.aiState === 'attack_pass' && enemyFacingDot > 0.45 && dist > 300 && dist < 2700 && now - (e.lastMissileAt || 0) > missileCd) {
        e.lastMissileAt = now;
        this.launchEnemyHomingMissile(e);
      }

      const fireCd = e.isBoss
        ? Math.max(620, 920 - sysLvl * 6)
        : Math.max(850, 1400 - sysLvl * 10);
      if (e.archetype !== 'sniper' && e.aiState === 'attack_pass' && enemyFacingDot > 0.5 && dist > 180 && dist < 2450 && now - e.lastShot > fireCd) {
        e.lastShot = now;
        const boltSpeed = 980 + sysLvl * 6;
        const leadTime = Math.min(1.1, dist / boltSpeed) * 0.35;
        const aimTarget = {
          x: p.pos.x + p.vel.x * leadTime,
          y: p.pos.y + p.vel.y * leadTime,
          z: p.pos.z + p.vel.z * leadTime
        };
        const leadDir = this.vecNorm({
          x: aimTarget.x - e.pos.x,
          y: aimTarget.y - e.pos.y,
          z: aimTarget.z - e.pos.z
        });
        const spreadOffsets = e.isSingularityBoss
          ? [-0.19, -0.095, 0, 0.095, 0.19]
          : (e.isBoss ? [-0.12, 0, 0.12] : [0]);
        for (const ang of spreadOffsets) {
          const shotDir = ang === 0 ? leadDir : this.rotateBasis(leadDir, p.up, ang);
          this.lasers3D.push({
            isPlayer: false,
            pos: { x: e.pos.x, y: e.pos.y, z: e.pos.z },
            vel: {
              x: shotDir.x * boltSpeed,
              y: shotDir.y * boltSpeed,
              z: shotDir.z * boltSpeed
            },
            dmg: e.isBoss && ang !== 0 ? Math.round(e.dmg * 0.55) : e.dmg,
            color: e.isSingularityBoss ? (ang === 0 ? '#ffd700' : '#00f0ff') : (e.isBoss ? '#c084fc' : '#ff0055'),
            life: 2.8
          });
        }
      }
    }

    // Decay active 3D power-up timers
    if ((this.overchargeTimer || 0) > 0) this.overchargeTimer = Math.max(0, this.overchargeTimer - dt);
    if ((this.warpSlowTimer || 0) > 0) this.warpSlowTimer = Math.max(0, this.warpSlowTimer - dt);

    // 6. Update 3D Lasers & Hit Detection
    for (let i = this.lasers3D.length - 1; i >= 0; i--) {
      const l = this.lasers3D[i];
      const lDt = (!l.isPlayer && (this.warpSlowTimer || 0) > 0) ? dt * 0.48 : dt;
      l.pos.x += l.vel.x * lDt;
      l.pos.y += l.vel.y * lDt;
      l.pos.z += l.vel.z * lDt;
      l.life -= dt;

      if (l.life <= 0) {
        this.lasers3D.splice(i, 1);
        continue;
      }

      if (l.isPlayer) {
        // Check collision against 3D enemies
        let hit = false;
        for (let j = this.enemies3D.length - 1; j >= 0; j--) {
          const e = this.enemies3D[j];
          const d = Math.hypot(l.pos.x - e.pos.x, l.pos.y - e.pos.y, l.pos.z - e.pos.z);
          if (d <= e.radius + 18) {
            const isCrit = Math.random() < 0.12;
            const dealt = isCrit ? Math.round(l.dmg * 1.5) : l.dmg;
            const killed = this.applyDamageToEnemy3D(e, dealt, false);
            hit = true;
            this.hitmarker = { time: now, isCrit, isKill: killed };
            this.spawn3DExplosion(l.pos, isCrit ? '#ffd700' : l.color, isCrit ? 9 : 6);
            if (isCrit && !killed) {
              this.spawnDamagePopup3D(e.pos, `⚡${Math.round(dealt)}`, '#ffd700', false);
            }
            if (killed) {
              const killXp = (e.isBoss ? 50 : (e.color === '#f59e0b' ? 15 : 10)) * this.activeSystem.level;
              this.awardCombatXp(killXp, true);
              this._recordCodexKill(e);
              this.spawn3DExplosion(e.pos, e.color, e.isBoss ? 45 : 22);
              this.spawnDamagePopup3D(e.pos, e.isBoss ? '👑 BOSS DOWN!' : '💥 KILL!', '#00ff88', true);
              this.screenShake = Math.max(this.screenShake || 0, e.isBoss ? 14 : 6);
              this.playCombatSfx(e.isBoss ? 'boss_explosion' : 'explosion');
              if (!e.isBoss) this.spawnPowerup3D(e.pos, false);
              this.enemies3D.splice(j, 1);
              this.checkWaveProgression();
            } else {
              this.playCombatSfx(isCrit ? 'crit' : 'hit');
            }
            break;
          }
        }
        // Check player laser hits against destructible Sector Asteroids
        if (!hit && this.asteroids3D && this.asteroids3D.length > 0) {
          for (let a = this.asteroids3D.length - 1; a >= 0; a--) {
            const ast = this.asteroids3D[a];
            if (Math.hypot(l.pos.x - ast.pos.x, l.pos.y - ast.pos.y, l.pos.z - ast.pos.z) <= ast.radius + 16) {
              ast.hp -= l.dmg;
              hit = true;
              this.spawn3DExplosion(l.pos, ast.crystal ? '#00f0ff' : '#94a3b8', 5);
              if (ast.hp <= 0) {
                this.missionAsteroidsDestroyed = (this.missionAsteroidsDestroyed || 0) + 1;
                this.spawn3DExplosion(ast.pos, ast.crystal ? '#38bdf8' : '#f59e0b', 18);
                this.spawnDamagePopup3D(ast.pos, '+0.1 PGT', '#ffd700', false);
                if (Math.random() < 0.16) this.spawnPowerup3D(ast.pos, true);
                this.asteroids3D.splice(a, 1);
              }
              break;
            }
          }
        }
        if (hit) this.lasers3D.splice(i, 1);
      } else {
        // Asteroids physically block enemy lasers (use rocks as cover in Asteroid Belt!)
        let blockedByRock = false;
        if (this.asteroids3D && this.asteroids3D.length > 0) {
          for (let a = this.asteroids3D.length - 1; a >= 0; a--) {
            const ast = this.asteroids3D[a];
            if (Math.hypot(l.pos.x - ast.pos.x, l.pos.y - ast.pos.y, l.pos.z - ast.pos.z) <= ast.radius + 14) {
              this.spawn3DExplosion(l.pos, '#94a3b8', 4);
              this.lasers3D.splice(i, 1);
              blockedByRock = true;
              break;
            }
          }
        }
        if (blockedByRock) continue;

        // Check collision against Player Ship (Evaded during Barrel Roll)
        if (p.evadeTimer > 0) continue;
        const dPlayer = Math.hypot(l.pos.x - p.pos.x, l.pos.y - p.pos.y, l.pos.z - p.pos.z);
        if (dPlayer <= 44) {
          p.lastHitTime = now;
          if (p.shield >= l.dmg) {
            p.shield -= l.dmg;
            this.shieldHitFlash = Math.max(this.shieldHitFlash || 0, 0.28);
            this.screenShake = Math.max(this.screenShake || 0, 5);
            this.playCombatSfx('shield_hit');
          } else {
            const rem = l.dmg - p.shield;
            p.shield = 0;
            p.hull = Math.max(0, p.hull - rem);
            this.hullHitFlash = Math.max(this.hullHitFlash || 0, 0.42);
            this.screenShake = Math.max(this.screenShake || 0, 8.5);
            this.playCombatSfx('hull_hit');
          }
          this.lasers3D.splice(i, 1);
          if (p.hull <= 0) {
            this.end3DMission(false);
            return;
          }
        }
      }
    }

    // 6b. Update Auto-Lock Homing Missiles
    for (let i = this.missiles3D.length - 1; i >= 0; i--) {
      const m = this.missiles3D[i];
      m.life -= dt;
      if (m.life <= 0) {
        this.missiles3D.splice(i, 1);
        continue;
      }

      // Track locked target (re-acquire only an alive enemy ahead of the missile if original target died)
      let target = this.enemies3D.find(e => e.id === m.targetId);
      if (!target && this.enemies3D.length > 0) {
        const curDir = this.vecNorm(m.vel);
        let bestAhead = null;
        let bestAheadDist = Infinity;
        for (const cand of this.enemies3D) {
          const dx = cand.pos.x - m.pos.x;
          const dy = cand.pos.y - m.pos.y;
          const dz = cand.pos.z - m.pos.z;
          const d = Math.hypot(dx, dy, dz) || 1;
          const dot = (dx * curDir.x + dy * curDir.y + dz * curDir.z) / d;
          if (dot > 0.25 && d < bestAheadDist) {
            bestAheadDist = d;
            bestAhead = cand;
          }
        }
        if (bestAhead) {
          target = bestAhead;
          m.targetId = bestAhead.id;
        }
      }

      if (target) {
        const toT = {
          x: target.pos.x - m.pos.x,
          y: target.pos.y - m.pos.y,
          z: target.pos.z - m.pos.z
        };
        const distToT = Math.hypot(toT.x, toT.y, toT.z) || 1;
        const desiredDir = { x: toT.x / distToT, y: toT.y / distToT, z: toT.z / distToT };
        const curDir = this.vecNorm(m.vel);
        const steer = Math.min(1, dt * 8.5);
        const newDir = this.vecNorm({
          x: curDir.x + (desiredDir.x - curDir.x) * steer,
          y: curDir.y + (desiredDir.y - curDir.y) * steer,
          z: curDir.z + (desiredDir.z - curDir.z) * steer
        });
        m.vel.x = newDir.x * m.speed;
        m.vel.y = newDir.y * m.speed;
        m.vel.z = newDir.z * m.speed;
      }

      m.trail.push({ x: m.pos.x, y: m.pos.y, z: m.pos.z });
      if (m.trail.length > 22) m.trail.shift();

      m.pos.x += m.vel.x * dt;
      m.pos.y += m.vel.y * dt;
      m.pos.z += m.vel.z * dt;

      // Check Impact
      let detonated = false;
      for (let j = this.enemies3D.length - 1; j >= 0; j--) {
        const e = this.enemies3D[j];
        const d = Math.hypot(m.pos.x - e.pos.x, m.pos.y - e.pos.y, m.pos.z - e.pos.z);
        if (d <= e.radius + 38) {
          const killed = this.applyDamageToEnemy3D(e, m.dmg, true);
          detonated = true;
          this.hitmarker = { time: now, isCrit: true, isKill: killed };
          this.screenShake = Math.max(this.screenShake || 0, (killed && e.isBoss) ? 16 : 9);
          this.playCombatSfx((killed && e.isBoss) ? 'boss_explosion' : 'explosion');
          this.spawnDamagePopup3D(e.pos, `🚀 -${m.dmg.toLocaleString()}`, '#ffd700', true);
          this.spawn3DExplosion(e.pos, '#ffd700', 28);
          this.spawn3DExplosion(e.pos, e.color, killed ? (e.isBoss ? 55 : 32) : 14);
          this.missileCamImpact = {
            time: now,
            targetName: e.name,
            killed,
            dmg: m.dmg
          };
          if (killed) {
            const killXp = (e.isBoss ? 50 : (e.color === '#f59e0b' ? 15 : 10)) * this.activeSystem.level;
            this.awardCombatXp(killXp, true);
            this._recordCodexKill(e);
            if (!e.isBoss) this.spawnPowerup3D(e.pos, false);
            this.enemies3D.splice(j, 1);
            this.checkWaveProgression();
          }
          break;
        }
      }
      if (detonated) {
        this.missiles3D.splice(i, 1);
      }
    }

    // 6c. Update Incoming Enemy Homing Missiles (Roll to Evade!)
    if (this.enemyMissiles3D && this.enemyMissiles3D.length > 0) {
      const emDt = (this.warpSlowTimer || 0) > 0 ? dt * 0.48 : dt;
      for (let i = this.enemyMissiles3D.length - 1; i >= 0; i--) {
        const em = this.enemyMissiles3D[i];
        em.life -= dt;
        if (em.life <= 0) {
          this.enemyMissiles3D.splice(i, 1);
          continue;
        }
        const toP = { x: p.pos.x - em.pos.x, y: p.pos.y - em.pos.y, z: p.pos.z - em.pos.z };
        const distP = Math.hypot(toP.x, toP.y, toP.z) || 1;
        const des = { x: toP.x / distP, y: toP.y / distP, z: toP.z / distP };
        const cur = this.vecNorm(em.vel);
        const steer = Math.min(1, emDt * 3.4);
        const nd = this.vecNorm({
          x: cur.x + (des.x - cur.x) * steer,
          y: cur.y + (des.y - cur.y) * steer,
          z: cur.z + (des.z - cur.z) * steer
        });
        em.vel.x = nd.x * em.speed;
        em.vel.y = nd.y * em.speed;
        em.vel.z = nd.z * em.speed;
        em.trail.push({ x: em.pos.x, y: em.pos.y, z: em.pos.z });
        if (em.trail.length > 16) em.trail.shift();
        em.pos.x += em.vel.x * emDt;
        em.pos.y += em.vel.y * emDt;
        em.pos.z += em.vel.z * emDt;

        if (distP <= 68) {
          if (p.evadeTimer > 0) {
            this.spawn3DExplosion(em.pos, '#00f0ff', 14);
            this.enemyMissiles3D.splice(i, 1);
            continue;
          }
          p.lastHitTime = now;
          if (p.shield >= em.dmg) {
            p.shield -= em.dmg;
            this.shieldHitFlash = Math.max(this.shieldHitFlash || 0, 0.45);
            this.playCombatSfx('shield_hit');
          } else {
            const rem = em.dmg - p.shield;
            p.shield = 0;
            p.hull = Math.max(0, p.hull - rem);
            this.hullHitFlash = Math.max(this.hullHitFlash || 0, 0.65);
            this.playCombatSfx('hull_hit');
          }
          this.screenShake = Math.max(this.screenShake || 0, 14);
          this.spawn3DExplosion(em.pos, '#ff0055', 24);
          this.showToast(`💥 HIT BY ENEMY MISSILE! (-${em.dmg.toLocaleString()} DMG — Roll to evade!)`);
          this.enemyMissiles3D.splice(i, 1);
          if (p.hull <= 0) {
            this.end3DMission(false);
            return;
          }
        }
      }
    }

    // 6d. Update Sector Asteroids (Drift + 360-Degree Dynamic Wrap + Ship Collision)
    if (this.asteroids3D && this.asteroids3D.length > 0) {
      let aheadCount = 0;
      for (let i = this.asteroids3D.length - 1; i >= 0; i--) {
        const ast = this.asteroids3D[i];
        ast.pos.x += ast.vel.x * dt;
        ast.pos.y += ast.vel.y * dt;
        ast.pos.z += ast.vel.z * dt;
        ast.rot += ast.rotSpd * dt;
        const dx = ast.pos.x - p.pos.x;
        const dy = ast.pos.y - p.pos.y;
        const dz = ast.pos.z - p.pos.z;
        const dP = Math.hypot(dx, dy, dz);
        const fwdDot = dx * p.forward.x + dy * p.forward.y + dz * p.forward.z;
        if (fwdDot > 200 && dP < 2900) aheadCount++;

        if (dP > 3100) {
          // Wrap far asteroids smoothly into the player's current heading cone
          const dist = 1900 + Math.random() * 950;
          const ox = (Math.random() - 0.5) * 2200;
          const oy = (Math.random() - 0.5) * 1400;
          ast.pos.x = p.pos.x + p.forward.x * dist + p.right.x * ox + p.up.x * oy;
          ast.pos.y = p.pos.y + p.forward.y * dist + p.right.y * ox + p.up.y * oy;
          ast.pos.z = p.pos.z + p.forward.z * dist + p.right.z * ox + p.up.z * oy;
          ast.hp = ast.maxHp;
        } else if (p.evadeTimer <= 0 && dP <= ast.radius + 54) {
          const dmg = Math.round(p.maxShield * 0.50);
          p.lastHitTime = now;
          if (p.shield >= dmg) {
            p.shield -= dmg;
            this.shieldHitFlash = Math.max(this.shieldHitFlash || 0, 0.55);
          } else {
            p.hull = Math.max(0, p.hull - (dmg - p.shield));
            p.shield = 0;
            this.hullHitFlash = Math.max(this.hullHitFlash || 0, 0.70);
          }
          this.screenShake = Math.max(this.screenShake || 0, 14);
          this.spawn3DExplosion(ast.pos, '#f59e0b', 24);
          this.showToast('🪨 ASTEROID IMPACT! (-50% Shield — Roll [SHIFT] to evade!)');
          this.asteroids3D.splice(i, 1);
          if (p.hull <= 0) { this.end3DMission(false); return; }
        }
      }
      // When player turns into an empty direction, recycle far-behind rocks ahead so the field never vanishes
      if (aheadCount < 5) {
        for (const ast of this.asteroids3D) {
          const dx = ast.pos.x - p.pos.x;
          const dy = ast.pos.y - p.pos.y;
          const dz = ast.pos.z - p.pos.z;
          const fwdDot = dx * p.forward.x + dy * p.forward.y + dz * p.forward.z;
          if (fwdDot < -600) {
            const dist = 1650 + Math.random() * 1100;
            const ox = (Math.random() - 0.5) * 2100;
            const oy = (Math.random() - 0.5) * 1350;
            ast.pos.x = p.pos.x + p.forward.x * dist + p.right.x * ox + p.up.x * oy;
            ast.pos.y = p.pos.y + p.forward.y * dist + p.right.y * ox + p.up.y * oy;
            ast.pos.z = p.pos.z + p.forward.z * dist + p.right.z * ox + p.up.z * oy;
            ast.hp = ast.maxHp;
            aheadCount++;
            if (aheadCount >= 7) break;
          }
        }
      }
    }

    // 6e. Update 3D Power-Up Orbs (Magnet Pull + Collect!)
    if (this.powerups3D && this.powerups3D.length > 0) {
      for (let i = this.powerups3D.length - 1; i >= 0; i--) {
        const pu = this.powerups3D[i];
        pu.life -= dt;
        if (pu.life <= 0) {
          this.powerups3D.splice(i, 1);
          continue;
        }
        const dx = p.pos.x - pu.pos.x;
        const dy = p.pos.y - pu.pos.y;
        const dz = p.pos.z - pu.pos.z;
        const dist = Math.hypot(dx, dy, dz) || 1;
        if (dist < 460) {
          const pull = 520 * dt;
          pu.pos.x += (dx / dist) * pull;
          pu.pos.y += (dy / dist) * pull;
          pu.pos.z += (dz / dist) * pull;
        }
        if (dist < 165) {
          if (pu.kind === 'overcharge') {
            this.overchargeTimer = 8.0;
            this.showToast('⚡ OVERCHARGE (8s): Rapid-Fire +35% Turret Damage!');
          } else if (pu.kind === 'shield') {
            p.shield = Math.min(p.maxShield, p.shield + Math.round(p.maxShield * 0.35));
            p.hull = Math.min(p.maxHull, p.hull + Math.round(p.maxHull * 0.15));
            this.showToast('🛡️ SHIELD CELL: +35% Shield & +15% Hull Restored!');
          } else if (pu.kind === 'missile') {
            this.lastMissileTime = 0;
            this.showToast('🚀 MISSILE RELOAD: Homing Missile READY!');
          } else if (pu.kind === 'warpslow') {
            this.warpSlowTimer = 5.0;
            this.showToast('⏱️ WARP SLOW (5s): Hostiles slowed to 48%!');
          }
          this.playCombatSfx('crit');
          this.spawn3DExplosion(pu.pos, pu.color, 14);
          this.powerups3D.splice(i, 1);
        }
      }
    }

    // 7. Update 3D Particle Explosions & Damage Popups
    for (let i = this.explosions3D.length - 1; i >= 0; i--) {
      const ex = this.explosions3D[i];
      ex.pos.x += ex.vel.x * dt;
      ex.pos.y += ex.vel.y * dt;
      ex.pos.z += ex.vel.z * dt;
      ex.life -= dt * 1.4;
      if (ex.life <= 0) this.explosions3D.splice(i, 1);
    }
    if (this.damagePopups3D) {
      for (let i = this.damagePopups3D.length - 1; i >= 0; i--) {
        const dp = this.damagePopups3D[i];
        dp.pos.y += 85 * dt;
        dp.life -= dt;
        if (dp.life <= 0) this.damagePopups3D.splice(i, 1);
      }
    }

    this.update3DHUD();
  }

  spawn3DExplosion(pos, color, count = 18) {
    for (let i = 0; i < count; i++) {
      this.explosions3D.push({
        pos: { x: pos.x, y: pos.y, z: pos.z },
        vel: {
          x: (Math.random() - 0.5) * 420,
          y: (Math.random() - 0.5) * 420,
          z: (Math.random() - 0.5) * 420
        },
        color,
        life: 1.0
      });
    }
  }

  checkWaveProgression() {
    if (this.isWeeklyRiftMission) {
      const aliveCarriers = this.enemies3D.filter(en => en.isRiftCarrier).length;
      const destroyedNow = Math.max(0, (this.riftTotalCarriers || 2) - aliveCarriers);
      if (destroyedNow > (this.riftCarriersDestroyed || 0)) {
        this.riftCarriersDestroyed = destroyedNow;
        if (aliveCarriers > 0) {
          this.showToast(`💥 RIFT MOTHERSHIP DESTROYED (${destroyedNow}/${this.riftTotalCarriers})! ${aliveCarriers} remaining!`);
        }
      }
      if (aliveCarriers === 0) {
        for (const sw of this.enemies3D) {
          this.spawn3DExplosion(sw.pos, sw.color || '#a855f7', 12);
        }
        this.enemies3D = [];
        this.end3DMission(true);
      }
      return;
    }
    if (this.enemies3D.length > 0 || (this.waveSpawnQueue && this.waveSpawnQueue.length > 0)) return;
    if (this.combatWave < this.combatMaxWaves) {
      const nextWave = this.combatWave + 1;
      if (nextWave === 3) {
        this.playCombatSfx('boss_warp');
        this.screenShake = Math.max(this.screenShake || 0, 8);
      }
      this.showToast(nextWave === 3 ? '🚨 WARNING: SOLAR SYSTEM COMMAND BOSS WARPING IN!' : `⚡ Wave ${this.combatWave} Cleared! Enemy Reinforcements Jumping In!`);
      this.spawnCombatWave(nextWave);
    } else {
      this.end3DMission(true);
    }
  }

  async end3DMission(victory) {
    this.combatEnded = true;
    this.playCombatSfx(victory ? 'victory' : 'defeat');
    const sys = this.activeSystem;
    const modal = document.getElementById('mission-modal');
    modal.style.display = 'flex';

    // Weekly Black Hole Rift Mission Settlement
    if (this.isWeeklyRiftMission) {
      const bh = this.weeklyBlackHole || this.generateWeeklyBlackHole();
      const durationSec = Math.max(1, Math.round((performance.now() - (this.missionStartTime || performance.now())) / 1000));
      const carriersDown = victory ? (this.riftTotalCarriers || bh.carrierCount || 2) : (this.riftCarriersDestroyed || 0);
      document.getElementById('modal-icon').innerText = victory ? '🌀' : '💥';
      document.getElementById('modal-title').innerText = victory ? 'WEEKLY BLACK HOLE COLLAPSED!' : 'RIFT SORTIE FAILED';
      document.getElementById('modal-title').style.color = victory ? '#00ff88' : '#ff4d88';
      document.getElementById('modal-desc').innerText = victory
        ? `You destroyed all ${carriersDown} Rift Motherships inside ${bh.name} (${bh.weekKey})! Verifying rewards...`
        : `Your ship was overwhelmed in ${bh.name}. Destroyed ${carriersDown}/${this.riftTotalCarriers || bh.carrierCount} Motherships & ${this.missionKills || 0} swarm ships.`;

      const lootEl = document.getElementById('modal-loot');
      lootEl.innerHTML = '⏳ Verifying Weekly Rift rewards with server...';
      const { sb, pid } = this._getSupabaseAndPlayerId();
      if (sb && pid) {
        try {
          const { data: res, error } = await sb.rpc('complete_polyspace_weekly_rift', {
            p_player_id: pid,
            p_victory: !!victory,
            p_kills: Math.max(0, this.missionKills || 0),
            p_carriers_destroyed: carriersDown,
            p_duration_sec: durationSec
          });
          if (!error && res && res.success) {
            const parts = [];
            if (res.is_first_weekly_clear) {
              parts.push(`🌀 <strong>WEEKLY FIRST CLEAR BOUNTY:</strong> <span style="color:#ffd700;">+${Number(res.weekly_bounty_pgt || 500).toLocaleString()} PGT</span> &amp; <span style="color:#38bdf8;">+${Number(res.weekly_bounty_iron || 100000).toLocaleString()} Iron</span>`);
            } else if (victory) {
              parts.push(`✓ Weekly Bounty already claimed for ${res.week_key || bh.weekKey}`);
            }
            if (Number(res.kill_pgt || 0) > 0) parts.push(`💰 Kill Payout: <strong style="color:#00ff88;">+${Number(res.kill_pgt).toFixed(2)} PGT</strong>`);
            if (Number(res.xp_gained || 0) > 0) parts.push(`⭐ Combat XP: <strong style="color:#c084fc;">+${Number(res.xp_gained).toLocaleString()} XP</strong>`);
            lootEl.innerHTML = parts.length ? parts.join('<br/>') : 'Combat logged (Daily mission cap reached or 0 kills).';

            // Sync local state
            if (window.appState && res.new_balance !== undefined && res.new_balance !== null) {
              window.appState.update({ balancePgt: Number(res.new_balance) });
            }
            const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState);
            if (ps) {
              if (res.new_iron !== undefined && res.new_iron !== null) ps.iron = Number(res.new_iron);
              if (res.is_first_weekly_clear) {
                ps.weeklyRiftClearedWeek = res.week_key || bh.weekKey;
                ps.weeklyRiftClears = Number(res.weekly_rift_clears || (ps.weeklyRiftClears || 0) + 1);
              }
              if (window.polySpace && typeof window.polySpace.updateUI === 'function') window.polySpace.updateUI();
            }
            if (res.is_first_weekly_clear && typeof this.broadcastGalaxyActivity === 'function') {
              const _pilotName = (window.appState && window.appState.state && window.appState.state.username) || 'Ace Pilot';
              this.broadcastGalaxyActivity('weekly_rift', `🌀 ${_pilotName} collapsed Weekly Black Hole "${bh.name}" (+500 PGT & +100k Iron)!`, { x: bh.x, y: bh.y }, '#a855f7');
            }
          } else {
            lootEl.textContent = res?.error || error?.message || 'Could not verify rewards.';
            lootEl.style.color = '#fda4af';
          }
        } catch (err) {
          lootEl.textContent = err?.message || 'Network error while verifying rewards.';
          lootEl.style.color = '#fda4af';
        }
      } else {
        lootEl.innerHTML = 'Sign in to claim the Weekly Rift Bounty (500 PGT + 100,000 Iron) & Combat XP.';
      }
      return;
    }

    if (victory) {
      const alreadyCleared = this.clearedSystems.has(sys.id);
      this.clearedSystems.add(sys.id);
      document.getElementById('modal-icon').innerText = sys.id === 50 ? '👑' : '🏆';
      document.getElementById('modal-title').innerText = alreadyCleared
        ? `SYSTEM #${sys.id} REPLAY CLEARED!`
        : (sys.id === 50 ? 'SYSTEM #50 CONQUERED!' : `SYSTEM #${sys.id} CLEARED!`);
      document.getElementById('modal-title').style.color = '#00ff88';
      document.getElementById('modal-desc').innerText = alreadyCleared
        ? `Great flying in ${sys.name} (Lvl ${sys.level})! Verifying combat rewards on server...`
        : `You destroyed all hostile squadrons and the Command Boss in ${sys.name} (Lvl ${sys.level})! Verifying rewards...`;

      const lootEl = document.getElementById('modal-loot');
      lootEl.innerHTML = '⏳ Verifying mission rewards with Polygon Gaming server...';

      const { sb, pid } = this._getSupabaseAndPlayerId();
      const killsToReport = Math.max(1, Math.min(10, this.missionKills || 10));
      const asteroidsToReport = Math.max(0, Math.min(30, this.missionAsteroidsDestroyed || 0));

      if (sb && pid && this.activeMissionSessionId) {
        try {
          const { data: res, error } = await sb.rpc('complete_polyspace_solar_mission', {
            p_player_id: pid,
            p_session_id: this.activeMissionSessionId,
            p_system_id: sys.id,
            p_kills: killsToReport,
            p_victory: true,
            p_asteroids: asteroidsToReport
          });
          this.activeMissionSessionId = null;

          if (!error && res && res.success) {
            if (Array.isArray(res.cleared_systems)) {
              this.clearedSystems = new Set(res.cleared_systems.map(Number));
            }
            this.dailyMissionsCount = Number(res.daily_missions_count || 0);
            this.dailyMissionsMax = Number(res.daily_missions_max || 20);
            this.combatXpAllTime = Number(res.combat_xp_total || this.combatXpAllTime);
            this.combatXpWeekly = Number(res.combat_xp_weekly || this.combatXpWeekly);
            this.totalKills = Number(res.kills_total || this.totalKills);

            // Sync authoritative balance & space_state back into appState & PolySpace
            if (window.appState && typeof window.appState.update === 'function') {
              const patch = {};
              if (res.new_balance !== undefined && res.new_balance !== null) {
                patch.balancePgt = parseFloat(parseFloat(res.new_balance).toFixed(2));
              }
              if (res.new_space_state && typeof res.new_space_state === 'object') {
                patch.spaceState = res.new_space_state;
              }
              if (res.nft_awarded) {
                const existingCrates = Array.isArray(window.appState.state?.crateNfts)
                  ? [...window.appState.state.crateNfts]
                  : [];
                if (!existingCrates.includes('nft_singularity_conqueror')) {
                  existingCrates.push('nft_singularity_conqueror');
                }
                patch.crateNfts = existingCrates;
              }
              window.appState.update(patch);
              if (typeof window.appState.syncUI === 'function') window.appState.syncUI();
              if (res.nft_awarded) {
                if (typeof window.renderNftInventory === 'function') window.renderNftInventory();
                if (typeof window.renderNftMarketplace === 'function') window.renderNftMarketplace();
              }
            }
            if (window.polySpace && typeof window.polySpace.syncCloudSpaceState === 'function') {
              window.polySpace.syncCloudSpaceState(true);
            }

            const fcPgt = Number(res.first_clear_pgt || 0);
            const kPgt = Number(res.kill_pgt || 0);
            const astPgt = Number(res.asteroid_pgt || 0);
            const astCount = Number(res.asteroids || 0);
            const kRate = Number(res.kill_rate || 1);
            const rIron = Number(res.reward_iron || 0);
            const rTit = Number(res.reward_tit || 0);
            const xpGain = Number(res.xp_gained || 0);

            const parts = [];
            if (res.is_first_clear && fcPgt > 0) parts.push(`💰 +${fcPgt.toLocaleString()} PGT (First-Clear)`);
            if (kPgt > 0) parts.push(`🎯 +${kPgt.toLocaleString()} Kill PGT (${res.kills}×${kRate})`);
            else parts.push(`🎯 Daily Kill PGT cap reached (${this.dailyMissionsCount}/${this.dailyMissionsMax})`);
            if (astPgt > 0) parts.push(`🪨 +${astPgt.toFixed(1)} Asteroid PGT (${astCount}×0.1)`);
            if (rIron > 0 || rTit > 0) parts.push(`🪨 +${rIron.toLocaleString()} Iron • 💎 +${rTit.toLocaleString()} Tit`);
            parts.push(`⭐ +${xpGain.toLocaleString()} Combat XP`);
            if (res.nft_awarded) parts.push(`<br/>👑 +1 EXCLUSIVE SINGULARITY CONQUEROR NFT CREDITED!`);

            document.getElementById('modal-desc').innerText = res.is_first_clear
              ? `Victory verified! System #${sys.id} (${sys.name}) conquered!`
              : `Replay verified! Daily kill missions: ${this.dailyMissionsCount}/${this.dailyMissionsMax}`;
            lootEl.innerHTML = parts.join(' • ');
            const _pilotName = ((window.appState && window.appState.state && window.appState.state.username) || pid.slice(0, 8));
            const _totPgt = fcPgt + kPgt;
            const _pgtTag = _totPgt > 0 ? ` (+${_totPgt.toLocaleString()} PGT)` : '';
            if (res.nft_awarded) {
              this.broadcastGalaxyActivity('mission_nft', `👑 ${_pilotName} conquered System #${sys.id} (${sys.name}) & won SINGULARITY CONQUEROR NFT!`, { x: sys.x, y: sys.y }, '#ffd700');
            } else if (res.is_first_clear) {
              this.broadcastGalaxyActivity('mission_clear', `⚔️ ${_pilotName} conquered System #${sys.id} ${sys.name}${_pgtTag}`, { x: sys.x, y: sys.y }, '#c084fc');
            }
            if (window.polySpace && typeof window.polySpace.renderStarterChecklist === 'function') {
              window.polySpace.renderStarterChecklist();
            }
            return;
          } else {
            const errMsg = (res && res.error) || (error && error.message) || 'Verification failed.';
            document.getElementById('modal-desc').innerText = `System #${sys.id} cleared, but server verification returned an error.`;
            lootEl.innerText = `⚠️ ${errMsg}`;
            return;
          }
        } catch (e) {
          console.warn('[PolySpaceGalaxy] complete_polyspace_solar_mission exception:', e);
          lootEl.innerHTML = '⚠️ Network error verifying rewards. Please try again.';
          return;
        }
      }

      // Fallback display if offline/disconnected
      const killRate = sys.level >= 26 ? 2 : 1;
      const killPgt = killsToReport * killRate;
      lootEl.innerHTML = alreadyCleared
        ? `✅ Replay Clear (Offline) • +${killPgt.toLocaleString()} PGT preview`
        : `💰 +${sys.rewardPgt.toLocaleString()} PGT preview (Connect account to claim on-chain/DB rewards)`;
    } else {
      const killsToReport = Math.max(0, Math.min(10, this.missionKills || 0));
      const asteroidsToReport = Math.max(0, Math.min(30, this.missionAsteroidsDestroyed || 0));
      const sessionId = this.activeMissionSessionId;
      this.activeMissionSessionId = null;

      document.getElementById('modal-icon').innerText = '💥';
      document.getElementById('modal-title').innerText = 'SHIP DESTROYED!';
      document.getElementById('modal-title').style.color = '#ff0055';
      document.getElementById('modal-desc').innerText =
        `System #${sys.id} (Lvl ${sys.level}) firepower overwhelmed your shields! Upgrade your Quantum Shield & Plasma Turrets closer to Level ${sys.level} and try again.`;
      const lootEl = document.getElementById('modal-loot');

      const { sb, pid } = this._getSupabaseAndPlayerId();
      let salvageErr = '';
      if (sb && pid && sessionId && (killsToReport > 0 || asteroidsToReport > 0)) {
        lootEl.innerHTML = '⏳ Salvaging PGT from destroyed ships &amp; asteroids...';
        try {
          const { data: res, error } = await sb.rpc('complete_polyspace_solar_mission', {
            p_player_id: pid,
            p_session_id: sessionId,
            p_system_id: sys.id,
            p_kills: killsToReport,
            p_victory: false,
            p_asteroids: asteroidsToReport
          });
          if (!error && res && res.success) {
            this.dailyMissionsCount = Number(res.daily_missions_count || this.dailyMissionsCount || 0);
            this.dailyMissionsMax = Number(res.daily_missions_max || 20);
            this.combatXpAllTime = Number(res.combat_xp_total || this.combatXpAllTime || 0);
            this.combatXpWeekly = Number(res.combat_xp_weekly || this.combatXpWeekly || 0);
            this.totalKills = Number(res.kills_total || this.totalKills || 0);
            if (window.appState && typeof window.appState.update === 'function' && res.new_balance !== undefined && res.new_balance !== null) {
              window.appState.update({ balancePgt: parseFloat(parseFloat(res.new_balance).toFixed(2)) });
              if (typeof window.appState.syncUI === 'function') window.appState.syncUI();
            }
            const kPgt = Number(res.kill_pgt || 0);
            const astPgt = Number(res.asteroid_pgt || 0);
            const totSalvaged = Number(res.total_pgt || 0);
            const xpGain = Number(res.xp_gained || 0);
            const parts = [];
            if (totSalvaged > 0) parts.push(`💰 +${totSalvaged.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })} PGT Salvaged`);
            if (kPgt > 0) parts.push(`🎯 ${res.kills} Ships (+${kPgt} PGT)`);
            else if (Number(res.kills || 0) > 0) parts.push(`🎯 ${res.kills} Ships (Daily Kill cap ${this.dailyMissionsCount}/${this.dailyMissionsMax})`);
            if (astPgt > 0) parts.push(`🪨 ${res.asteroids} Asteroids (+${astPgt.toFixed(1)} PGT)`);
            if (xpGain > 0) parts.push(`⭐ +${xpGain.toLocaleString()} Combat XP`);
            lootEl.innerHTML = parts.length > 0
              ? parts.join(' • ')
              : '⚠️ Daily Kill cap reached — 0 PGT salvaged. Upgrade Shield &amp; Turrets!';
            return;
          }
          salvageErr = (res && res.error) || (error && error.message) || 'Salvage verification failed';
        } catch (e) {
          console.warn('[PolySpaceGalaxy] defeat salvage RPC error:', e);
          salvageErr = e && e.message ? e.message : 'Salvage network error';
        }
      } else if (sb && pid && !sessionId) {
        salvageErr = 'Mission session not initialized';
      }

      const previewAst = +(asteroidsToReport * 0.1).toFixed(1);
      if (killsToReport > 0 || previewAst > 0) {
        lootEl.innerText = (sb && pid)
          ? `⚠️ Salvaged ${killsToReport} ships & ${asteroidsToReport} asteroids (${salvageErr || 'could not credit PGT'})`
          : `⚠️ Salvaged ${killsToReport} ships & ${asteroidsToReport} asteroids (connect account to claim PGT)`;
      } else {
        lootEl.innerText = '⚠️ 0 PGT — Destroy enemy ships or asteroids to salvage PGT!';
      }
    }
  }

  update3DHUD() {
    const p = this.player3D;
    const sys = this.activeSystem;
    if (!p || !sys) return;

    if (this.isWeeklyRiftMission) {
      const bh = this.weeklyBlackHole || {};
      const aliveCarriers = this.enemies3D.filter(en => en.isRiftCarrier).length;
      const totalCarriers = this.riftTotalCarriers || bh.carrierCount || 2;
      const shieldLeftSec = this.riftShieldUntil ? Math.max(0, Math.ceil((this.riftShieldUntil - performance.now()) / 1000)) : 0;
      if (shieldLeftSec === 0 && !this.riftShieldDropAnnounced && this.riftShieldUntil) {
        this.riftShieldDropAnnounced = true;
        this.showToast('⚡ MOTHERSHIP SHIELDS DOWN — OPEN FIRE!');
      }
      document.getElementById('hud3d-system-name').innerText = `🌀 ${bh.name || 'Weekly Rift'}`;
      document.getElementById('hud3d-wave').innerText = shieldLeftSec > 0
        ? `🛡️ Shield ${shieldLeftSec}s • 🛸 ${aliveCarriers}/${totalCarriers}`
        : `🛸 Motherships ${aliveCarriers}/${totalCarriers}`;
    } else {
      document.getElementById('hud3d-system-name').innerText = `#${sys.id} ${sys.name} (Lv ${sys.level})`;
      document.getElementById('hud3d-wave').innerText =
        this.combatWave === 3 ? 'Wave 3/3 • 👑 BOSS' : `Wave ${this.combatWave}/3`;
    }
    const remHostiles = this.enemies3D.length + (this.waveSpawnQueue ? this.waveSpawnQueue.length : 0);
    document.getElementById('hud3d-enemies').innerText = `${remHostiles} Hostile${remHostiles === 1 ? '' : 's'}`;

    const elapsedSec = Math.floor((performance.now() - this.missionStartTime) / 1000);
    const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
    const secs = String(elapsedSec % 60).padStart(2, '0');
    document.getElementById('hud3d-timer').innerText = `${mins}:${secs}`;

    const salvageEl = document.getElementById('hud3d-salvage');
    if (salvageEl) {
      const kills = this.isWeeklyRiftMission ? Math.min(80, this.missionKills || 0) : Math.min(10, this.missionKills || 0);
      const asts = Math.min(30, this.missionAsteroidsDestroyed || 0);
      const killRate = this.isWeeklyRiftMission ? 1 : (sys.level >= 26 ? 2 : 1);
      const underDailyCap = (this.dailyMissionsCount || 0) < (this.dailyMissionsMax || 20);
      const livePgt = (underDailyCap ? kills * killRate : 0) + (this.isWeeklyRiftMission ? 0 : asts * 0.1);
      salvageEl.innerText = this.isWeeklyRiftMission
        ? `💥 ${kills} kills • 💰 +${livePgt.toFixed(1)} PGT`
        : `🪨 ${asts} • 💰 +${livePgt.toFixed(1)} PGT`;
    }

    const sPct = Math.max(0, Math.min(100, (p.shield / p.maxShield) * 100));
    const hPct = Math.max(0, Math.min(100, (p.hull / p.maxHull) * 100));
    document.getElementById('hud3d-shield-txt').innerText = `${Math.round(p.shield).toLocaleString()} / ${p.maxShield.toLocaleString()}`;
    document.getElementById('hud3d-shield-bar').style.width = `${sPct}%`;
    document.getElementById('hud3d-hull-txt').innerText = `${Math.round(p.hull).toLocaleString()} / ${p.maxHull.toLocaleString()}`;
    document.getElementById('hud3d-hull-bar').style.width = `${hPct}%`;

    const dmgPerShot = Math.round(18 + Math.pow(this.turretLevel, 1.55) * 1.45);
    document.getElementById('hud3d-weapon-name').innerText =
      this.turretLevel >= 25 ? '☄️ QUAD SINGULARITY TURRETS' : '☄️ TWIN PLASMA TURRETS';
    document.getElementById('hud3d-dps-txt').innerText = `${dmgPerShot} DMG/shot`;

    // Homing Missile Cooldown Indicator
    const now = performance.now();
    const elapsed = this.lastMissileTime > 0 ? (now - this.lastMissileTime) : this.missileCooldownMs;
    const pct = Math.max(0, Math.min(100, (elapsed / this.missileCooldownMs) * 100));
    const ready = pct >= 100;
    const mTxt = document.getElementById('hud3d-missile-txt');
    const mBar = document.getElementById('hud3d-missile-bar');
    const mBtn = document.getElementById('btn-fire-missile');
    if (mTxt && mBar) {
      mTxt.innerText = ready ? 'READY' : `${((this.missileCooldownMs - elapsed) / 1000).toFixed(1)}s`;
      mTxt.style.color = ready ? '#00ff88' : '#ffd700';
      mBar.style.width = `${pct}%`;
      mBar.style.background = ready
        ? 'linear-gradient(90deg, #059669, #00ff88)'
        : 'linear-gradient(90deg, #b45309, #ffd700)';
    }
    if (mBtn) {
      mBtn.disabled = !ready || this.enemies3D.length === 0;
      mBtn.style.opacity = ready ? '1' : '0.45';
    }
    const mobMLbl = document.getElementById('mobile-missile-lbl');
    const mobMBtn = document.getElementById('btn-mobile-missile');
    if (mobMLbl) {
      mobMLbl.innerText = ready ? 'READY' : `${((this.missileCooldownMs - elapsed) / 1000).toFixed(1)}s`;
      mobMLbl.style.color = ready ? '#00ff88' : '#ffd700';
    }
    if (mobMBtn) {
      mobMBtn.style.opacity = ready ? '1' : '0.48';
    }

    // Barrel Roll Evade Cooldown Indicator
    const rElapsed = this.lastRollTime > 0 ? (now - this.lastRollTime) : (this.rollCooldownMs || 4000);
    const rReady = rElapsed >= (this.rollCooldownMs || 4000);
    const rRem = Math.max(0, ((this.rollCooldownMs || 4000) - rElapsed) / 1000).toFixed(1);
    const rBtn = document.getElementById('btn-barrel-roll');
    if (rBtn) {
      rBtn.disabled = !rReady;
      rBtn.style.opacity = rReady ? '1' : '0.45';
      rBtn.innerText = rReady ? '🌀 ROLL' : `🌀 ${rRem}s`;
    }
    const mobRLbl = document.getElementById('mobile-roll-lbl');
    const mobRBtn = document.getElementById('btn-mobile-roll');
    if (mobRLbl) {
      mobRLbl.innerText = rReady ? 'ROLL' : `${rRem}s`;
      mobRLbl.style.color = rReady ? '#00f0ff' : '#94a3b8';
    }
    if (mobRBtn) {
      mobRBtn.style.opacity = rReady ? '1' : '0.48';
    }
  }

}

const descriptors = Object.getOwnPropertyDescriptors(GalaxyCombat3DMixin.prototype);
delete descriptors.constructor;
export const galaxyCombat3DMethods = descriptors;
