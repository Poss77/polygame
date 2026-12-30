// Auto-extracted from src/js/features/polyspace-galaxy.js (L84-L955)
class GalaxyDataMixin {
  // --------------------------------------------------------------------------
  // 1. MILKY WAY SPIRAL GALAXY & 50 SOLAR SYSTEMS GENERATOR
  // --------------------------------------------------------------------------
  initGalaxyData() {
    // Generate 1,400 procedural Milky Way spiral arm stars + dust clouds
    this.galaxyStars = [];
    const arms = 4;
    for (let i = 0; i < 1400; i++) {
      const arm = i % arms;
      const distFrac = Math.pow(Math.random(), 0.72); // 0..1 from galactic center
      const radius = 140 + distFrac * 3100;
      const spiralTwist = distFrac * 4.2;
      const baseAngle = (arm * (Math.PI * 2 / arms)) + spiralTwist;
      const scatter = (Math.random() - 0.5) * (0.48 + (1 - distFrac) * 0.45);
      const angle = baseAngle + scatter;

      const colors = ['#38bdf8', '#a855f7', '#f472b6', '#fde047', '#ffffff', '#818cf8'];
      this.galaxyStars.push({
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
        size: 0.7 + Math.random() * 1.9,
        color: colors[i % colors.length],
        alpha: 0.25 + Math.random() * 0.65
      });
    }

    // Outer Frontier Deep-Space Stars scattered out to ±10,000
    const outerColors = ['#94a3b8', '#38bdf8', '#a855f7', '#ffffff', '#64748b'];
    for (let i = 0; i < 450; i++) {
      this.galaxyStars.push({
        x: (Math.random() * 2 - 1) * this.galaxyBound,
        y: (Math.random() * 2 - 1) * this.galaxyBound,
        size: 0.9 + Math.random() * 1.8,
        color: outerColors[i % outerColors.length],
        alpha: 0.18 + Math.random() * 0.45
      });
    }

    // Inner Core 6 Original Idle Mining Nodes (Unchanged in center around Outpost Hub)
    this.innerDestinations = [
      { type: 'asteroids', name: '🪨 Asteroids (15m)', x: -120, y: -110, color: '#38bdf8' },
      { type: 'nebula',    name: '🪐 Nebula (2h)',     x: -140, y: 115,  color: '#a855f7' },
      { type: 'void',      name: '🌌 Deep Void (8h)',  x: 0,    y: 155,  color: '#f59e0b' },
      { type: 'sector9',   name: '🛸 Sector 9 (24h)',  x: 130,  y: -110, color: '#ff0055' },
      { type: 'deepspace', name: '🚀 Deep Space (3d)', x: 165,  y: 10,   color: '#00ffff' },
      { type: 'odyssey',   name: '🌌 Odyssey (7d)',    x: 135,  y: 130,  color: '#ffea00' }
    ];

    // 50 Outer Solar Systems distributed along the 4 spiral arms from radius 420 to 3050
    const sysNames = [
      'Alpha Centauri', 'Barnard Star', 'Wolf 359', 'Lalande', 'Sirius Prime',
      'Luyten Gate', 'Ross 154', 'Epsilon Eridani', 'Lacaille', 'Procyon Rim',
      'Cygnus X-1', 'Tau Ceti', 'Groombridge', 'Kapteyn Rift', 'Vega Prime',
      'Altair Forge', 'Fomalhaut', 'Deneb Citadel', 'Pollux Bastion', 'Castor Outpost',
      'Rigel Vortex', 'Betelgeuse Rim', 'Aldebaran', 'Spica Core', 'Antares Nebula',
      'Arcturus Gate', 'Regulus Station', 'Canopus Drift', 'Achernar', 'Bellatrix',
      'Alnilam Trench', 'Alnitak Spire', 'Mintaka', 'Saiph Abyss', 'Polaris Bastion',
      'Mirfak Crown', 'Algol Shadow', 'Hamal Reach', 'Diphda', 'Mirach',
      'Alpheratz', 'Markab Void', 'Scheat', 'Algenib', 'Enif Spire',
      'Sadalmelik', 'Sadalsuud', 'Albireo Core', 'Garnet Horizon', 'Aethelgard Singularity'
    ];

    this.solarSystems = [];
    for (let i = 1; i <= 50; i++) {
      const frac = (i - 1) / 49;
      const armIdx = (i - 1) % 4;
      const r = 420 + frac * 2600;
      const theta = (armIdx * (Math.PI / 2)) + frac * 3.8 + ((i % 2 === 0 ? 1 : -1) * 0.14);
      const sx = Math.round(Math.cos(theta) * r);
      const sy = Math.round(Math.sin(theta) * r);

      let color = '#00ff88';
      if (i > 40) color = '#ff0055';
      else if (i > 30) color = '#c084fc';
      else if (i > 20) color = '#f59e0b';
      else if (i > 10) color = '#38bdf8';

      const rewardPgt = i === 50 ? 50000 : Math.floor(32 * Math.pow(1.14, i - 1));

      this.solarSystems.push({
        id: i,
        name: sysNames[i - 1] || `Sector-${i}`,
        level: i,
        x: sx,
        y: sy,
        color,
        radius: i === 50 ? 36 : (i % 10 === 0 ? 28 : 20),
        rewardPgt,
        hasNft: i === 50
      });
    }

    // Phase 3: Server-authoritative Hidden Coordinate Gifts (materialized ONLY when scanned within <= 260 units)
    this.hiddenGifts = [];
    this.giftScanHeat = 'cold';
    this.giftHint = 'cold';
    this.giftClaimedCount = 0;
    this.giftTotalStandard = 10;
    this.giftRemainingCount = 10;
    this.giftScanRadii = { lock: 260, hot: 1150, warm: 2900 };
    this.lastGiftScan = null;      // { x, y, heat, radius, at }
    this.giftScanHistory = [];     // Up to 3 recent scan rings for visual triangulation
    this._giftScanPulse = null;    // { x, y, maxRadius, heat, startAt, duration }
    this._giftScanOverlayUntil = 0; // Show scanner radius rings only after manual scanner click
    this._lastGiftPingAt = 0;
    this._lastGiftPingX = 0;
    this._lastGiftPingY = 0;
    this._giftScanInFlight = false;
    this._breachNotified = false;
    this.voidBound = 12200; // Secret Deep Void space beyond the NW corner breach of ±10,000

    // Live Pilots (Supabase Realtime Presence) + 1 Calm Sparring Bot
    this.selectedPilot = null;
    this.selectedBeacon = null;
    this.duelMyAttacks = ['RIGHT', 'TOP', 'RIGHT'];
    this.duelMyDefenses = ['LEFT', 'LEFT', 'LEFT'];
    this.duelAnimId = null;
    this.livePresenceChannel = null;
    this._lastPresencePushAt = 0;
    this._lastPresenceX = 0;
    this._lastPresenceY = 0;
    this.pendingIncomingDuel = null;
    this.pendingOutgoingDuel = null;
    this.acceptingDuelId = null;
    this._waitingDuelId = null;
    this._waitingDuelExpiresAt = 0;
    this._waitingDuelOpponent = '';
    this._waitingDuelWager = 0;
    this._waitingDuelTimer = null;
    this._playedDuelIds = (() => {
      try {
        const raw = localStorage.getItem('psg_played_duel_ids');
        const parsed = raw ? JSON.parse(raw) : [];
        return new Set(Array.isArray(parsed) ? parsed.slice(-50).map(String) : []);
      } catch (e) {
        return new Set();
      }
    })();
    this.initOtherPilots();

    // Live Open Map Trade Beacons (loaded from Supabase)
    this.tradeBeacons = [];

    // Weekly Cosmic World Boss: Quantum Leviathan on the 2D Galaxy Map at (3000, 3000)
    this.worldBoss = {
      x: 3000,
      y: 3000,
      radius: 82,
      level: 1,
      hp: 5000000,
      maxHp: 5000000,
      poolPgt: 10000,
      topHunters: [],
      totalWeeklyDmg: 0,
      loaded: false
    };
    this.bossVfx = {
      beams: [],
      shockwaves: [],
      sparks: [],
      popups: [],
      pendingSalvos: [],
      hitFlash: 0,
      recoilX: 0,
      recoilY: 0
    };
    this._isStrikingWorldBoss2D = false;

    // Forge Prime (Ore Refinery Planet) + Orbiting Bazaar Moon (Galaxy-Wide Player Trade Exchange)
    this.tradeHub = {
      x: -1120,
      y: -360,
      planetRadius: 62,
      moonOrbit: 155,
      moonRadius: 30,
      moonSpeed: 0.14
    };

    // Aegis Shipyard (Hangar & Defense Upgrade Station Planet)
    this.hangarStation = {
      x: 360,
      y: -1100,
      planetRadius: 62
    };

    // Vanguard Relay (Deep-Space Operations & Outpost Hub — Poke, Raid & Anomaly Scan)
    this.opsHub = {
      x: 1120,
      y: 360,
      radius: 58
    };

    // Terra Command (Home Planet — Personal PolySpace Stats & 3D Mission Enemy Ship Codex)
    this.homePlanet = {
      x: -360,
      y: 1100,
      planetRadius: 62
    };

    // Vault Citadel (Staking Station — PGT Vault & All 4 PolySpace Ores Staking)
    this.stakingStation = {
      x: 1220,
      y: -1020,
      planetRadius: 60
    };

    // Colosseum Prime (Open Duel Arena Planet — 24h Open Challenges & Equalized Stats)
    this.duelArena = {
      x: -1220,
      y: 1020,
      planetRadius: 62
    };
    this.openDuels = [];
    this.openDuelCount = 0;
    this.myOpenDuel = null;
    this.myOpenDuels = [];
    this.duelHistory = [];
    this.arenaFeed = [];

    // Starforge Prime (Starship Mint 1x/5x/10x, Incinerator Burn & Celestial Fusion Planet)
    this.starforgeStation = {
      x: 300,
      y: 700,
      planetRadius: 64
    };
    this._starforgeTab = 'mint';
    this._starforgeMintQty = 1;
    this._starforgeSelectedBurnIds = new Set();
    this._starforgeMixedCores = { rare: 0, epic: 0, legendary: 0, mythic: 0 };
    this._starforgeStatus = null;
    this._starforgeRevealedShips = null;
    this._starforgeLastBurnSummary = null;
    this._postingOpenDuel = false;
    this._duelArenaTab = 'open';

    // Auto-Generated Weekly Black Hole Rift (rotates every Monday 00:00 UTC)
    this.weeklyBlackHole = this.generateWeeklyBlackHole();

    // 2D Neon Thruster Flight Trail & Toggleable Corner Minimap
    this.ship2DTrail = [];
    this.minimapOpen = (() => {
      try {
        const v = localStorage.getItem('psg_minimap_open');
        return v === null ? (typeof window !== 'undefined' ? window.innerWidth >= 768 : true) : v === '1';
      } catch (e) {
        return true;
      }
    })();

    // 6 Fleet Mining Destination Planets around Outpost Hub (0,0) — all visible on 1 screen,
    // with long missions (3d / 7d) placed ~1.5x further out than short missions (15m)
    this.miningPlanets = [
      { type: 'asteroids', name: 'Asteroids',  icon: '🪨', durationLabel: '15m', x: -145, y: -120, radius: 16, color: '#38bdf8', coreColor: '#bae6fd', darkColor: '#0c4a6e' },
      { type: 'nebula',    name: 'Nebula',     icon: '🪐', durationLabel: '2h',  x: -175, y: 120,  radius: 18, color: '#a855f7', coreColor: '#e9d5ff', darkColor: '#3b0764' },
      { type: 'void',      name: 'Deep Void',  icon: '🌌', durationLabel: '8h',  x: -10,  y: 225,  radius: 20, color: '#f59e0b', coreColor: '#fde68a', darkColor: '#451a03' },
      { type: 'sector9',   name: 'Sector 9',   icon: '🛸', durationLabel: '24h', x: 175,  y: -160, radius: 21, color: '#ff0055', coreColor: '#fda4af', darkColor: '#4c0519' },
      { type: 'deepspace', name: 'Deep Space', icon: '🚀', durationLabel: '3d',  x: 265,  y: 18,   radius: 23, color: '#00ffff', coreColor: '#cffafe', darkColor: '#083344' },
      { type: 'odyssey',   name: 'Odyssey',    icon: '🌠', durationLabel: '7d',  x: 215,  y: 195,  radius: 25, color: '#ffea00', coreColor: '#fef08a', darkColor: '#422006' }
    ];
    this._fleetClaimJitterSeed = Math.random();
  }

  initOtherPilots() {
    // 1 Calm Sparring Bot near the Outpost Hub (idles quietly, hops occasionally, accepts 0 PGT friendly duels)
    this.sparringBot = {
      id: 'bot_sentinel',
      playerId: 'bot_sentinel',
      isBot: true,
      name: '🤖 Sentinel Bot',
      rarity: 'Sparring',
      color: '#38bdf8',
      shield: 12,
      turret: 12,
      x: 215,
      y: -145,
      angle: 2.4,
      speed: 75,
      targetX: 215,
      targetY: -145,
      nextHopAt: performance.now() + 26000,
      nearHub: true,
      trail: []
    };
    this.otherPilots = [this.sparringBot];
  }

  _assetKeyToLabel(key) {
    const map = {
      iron: '🪨 Iron Ore',
      titanium: '⚙️ Titanium Alloy',
      quantum: '💎 Quantum Crystals',
      pgtOre: '☄️ Rare PGT Ore'
    };
    return map[key] || key;
  }

  _assetLabelToKey(val) {
    const v = String(val || '').toLowerCase();
    if (v.includes('iron')) return 'iron';
    if (v.includes('titanium')) return 'titanium';
    if (v.includes('quantum')) return 'quantum';
    if (v.includes('pgt')) return 'pgtOre';
    return 'iron';
  }

  async loadTradeBeaconsFromDB() {
    const { sb, pid } = this._getSupabaseAndPlayerId();
    if (!sb) return;
    try {
      const { data, error } = await sb.rpc('list_polyspace_trade_beacons');
      if (error || !data || !data.success || !Array.isArray(data.beacons)) return;
      this.tradeBeacons = data.beacons.map((b) => ({
        id: b.id,
        sellerId: String(b.seller_id || '').toLowerCase(),
        seller: b.seller_name || 'Pilot',
        isMine: Boolean(pid && String(b.seller_id || '').toLowerCase() === pid),
        x: Number(b.x || 0),
        y: Number(b.y || 0),
        offerKey: b.offer_asset,
        offerAmt: Number(b.offer_amount || 0),
        offerAsset: this._assetKeyToLabel(b.offer_asset),
        wantKey: b.want_asset,
        wantAmt: Number(b.want_amount || 0),
        wantAsset: this._assetKeyToLabel(b.want_asset)
      }));
    } catch (err) {
      console.warn('[PolySpaceGalaxy] loadTradeBeaconsFromDB warning:', err);
    }
  }

  _markOwnActivity() {
    this._lastOwnActivityAt = Date.now();
  }

  _isPilotAfk(pl) {
    if (!pl || pl.isBot) return false;
    return (Date.now() - (pl.lastMovedAt || pl.lastSeenAt || 0)) >= 60000;
  }

  _upsertRemotePilot(p, fromPresence = false) {
    if (!p || !p.player_id) return;
    const { pid } = this._getSupabaseAndPlayerId();
    const key = String(p.player_id).trim().toLowerCase();
    if (!key || key === pid) return;
    this._remotePilotMap = this._remotePilotMap || new Map();
    const prev = this._remotePilotMap.get(key);
    const now = Date.now();
    const payloadTs = Number(p.ts || 0);

    // Never let a stale presence sync snapshot overwrite a fresher pilot_pos broadcast
    if (fromPresence && prev) {
      if (payloadTs && prev.lastPayloadTs && payloadTs <= prev.lastPayloadTs) {
        prev.lastSeenAt = now;
        return;
      }
      if (!payloadTs && (now - (prev.lastBroadcastAt || 0)) < 12000) {
        prev.lastSeenAt = now;
        return;
      }
    }

    const tx = Number(p.x || 0);
    const ty = Number(p.y || 0);
    const moved = !prev || Math.hypot(tx - (prev.targetX ?? prev.x ?? 0), ty - (prev.targetY ?? prev.y ?? 0)) > 2;
    const idleMs = Number(p.idle_ms);
    const hasIdleMs = p.idle_ms !== undefined && p.idle_ms !== null && Number.isFinite(idleMs);
    const reportedMovedAt = hasIdleMs ? Math.max(0, now - Math.max(0, idleMs)) : null;
    let lastMovedAt = prev ? (prev.lastMovedAt || prev.lastSeenAt || now) : now;
    if (reportedMovedAt !== null) {
      lastMovedAt = moved && idleMs >= 60000 ? now : reportedMovedAt;
    } else if (moved) {
      lastMovedAt = now;
    }

    const entry = {
      id: key,
      playerId: key,
      isBot: false,
      name: p.username || (prev && prev.name) || 'Pilot',
      rarity: p.rarity || (prev && prev.rarity) || 'Pilot',
      color: p.rarity === 'Celestial' ? '#f0abfc' : (p.rarity === 'Mythic' ? '#ffd700' : (p.rarity === 'Legendary' ? '#c084fc' : '#00ff88')),
      shield: Number(p.shield || (prev && prev.shield) || 1),
      turret: Number(p.turret || (prev && prev.turret) || 1),
      dna: p.dna || (prev && prev.dna) || null,
      x: prev ? prev.x : tx,
      y: prev ? prev.y : ty,
      targetX: tx,
      targetY: ty,
      angle: Number(p.angle ?? (prev ? prev.angle : 0)),
      speed: 360,
      trail: prev ? prev.trail : [],
      lastSeenAt: now,
      lastMovedAt,
      lastPayloadTs: payloadTs || (prev ? prev.lastPayloadTs : now),
      lastBroadcastAt: fromPresence ? (prev ? prev.lastBroadcastAt : 0) : now
    };
    this._remotePilotMap.set(key, entry);
    this._rebuildOtherPilotsList();
  }

  _rebuildOtherPilotsList() {
    const now = Date.now();
    this._remotePilotMap = this._remotePilotMap || new Map();
    const presenceKeys = new Set();
    if (this.livePresenceChannel && typeof this.livePresenceChannel.presenceState === 'function') {
      try {
        const pState = this.livePresenceChannel.presenceState() || {};
        Object.keys(pState).forEach((pk) => {
          if (pk) presenceKeys.add(String(pk).trim().toLowerCase());
        });
      } catch (_) {}
    }
    const liveList = [this.sparringBot];
    const onlineNames = [];
    for (const [k, pl] of this._remotePilotMap.entries()) {
      if (!presenceKeys.has(k) && (now - (pl.lastSeenAt || 0) > 55000)) {
        this._remotePilotMap.delete(k);
        continue;
      }
      liveList.push(pl);
      onlineNames.push(this._isPilotAfk(pl) ? `${pl.name} (AFK)` : pl.name);
    }
    this.otherPilots = liveList;
    const onlineEl = document.getElementById('psg-chat-online');
    if (onlineEl) {
      const count = 1 + onlineNames.length;
      onlineEl.innerText = `${count}`;
      onlineEl.title = onlineNames.length > 0
        ? `${count} pilots online: You, ${onlineNames.join(', ')}`
        : '1 pilot online in Galaxy';
    }
  }

  _buildMyPilotPayload() {
    const { pid } = this._getSupabaseAndPlayerId();
    const st = (window.appState && window.appState.state) || {};
    const myName = st.username || (pid.length > 10 ? `${pid.slice(0, 6)}…${pid.slice(-4)}` : pid);
    const _psShip = (window.polySpace && typeof window.polySpace.getEquippedStarshipMultiplier === 'function')
      ? window.polySpace.getEquippedStarshipMultiplier() : null;
    return {
      player_id: pid,
      username: myName,
      x: Math.round(this.ship2D.x),
      y: Math.round(this.ship2D.y),
      angle: Number(this.ship2D.angle.toFixed(2)),
      shield: this.shieldLevel,
      turret: this.turretLevel,
      dna: (_psShip && _psShip.ship && _psShip.ship.dna) || null,
      rarity: (_psShip && _psShip.ship && _psShip.ship.rarity) || 'Pilot',
      idle_ms: Math.max(0, Date.now() - (this._lastOwnActivityAt || Date.now())),
      ts: Date.now()
    };
  }

  connectRealtimeGalaxy() {
    const { sb, pid } = this._getSupabaseAndPlayerId();
    if (!sb || !pid || typeof sb.channel !== 'function') return;
    if (this.livePresenceChannel) return;

    this._remotePilotMap = this._remotePilotMap || new Map();
    this._realtimeSubscribed = false;

    const ch = sb.channel('polyspace-galaxy-live', {
      config: { broadcast: { self: false }, presence: { key: pid } }
    });

    ch.on('presence', { event: 'sync' }, () => {
      const state = ch.presenceState() || {};
      Object.keys(state).forEach((key) => {
        if (key.toLowerCase() === pid) return;
        const entries = state[key];
        if (!entries || !entries.length) return;
        const p = entries[entries.length - 1];
        this._upsertRemotePilot({ ...p, player_id: p.player_id || key }, true);
      });
      this._rebuildOtherPilotsList();
    });

    ch.on('presence', { event: 'leave' }, ({ key }) => {
      if (key && this._remotePilotMap) {
        this._remotePilotMap.delete(String(key).trim().toLowerCase());
        this._rebuildOtherPilotsList();
      }
    });

    ch.on('broadcast', { event: 'pilot_pos' }, (msg) => {
      if (msg && msg.payload) {
        this._upsertRemotePilot(msg.payload);
      }
    });

    ch.on('broadcast', { event: 'galaxy_chat' }, (msg) => {
      if (msg && msg.payload) {
        this._onIncomingGalaxyChat(msg.payload);
      }
    });

    ch.on('broadcast', { event: 'galaxy_activity' }, (msg) => {
      if (msg && msg.payload) {
        this._onIncomingGalaxyActivity(msg.payload);
      }
    });

    ch.on('broadcast', { event: 'boss_strike' }, (msg) => {
      const p = msg && msg.payload;
      if (!p || String(p.playerId || '').toLowerCase() === pid) return;
      if (typeof p.boss_current_hp === 'number') {
        this.syncWorldBossState(p);
      }
      this.spawnBossStrikeVfx(
        Number(p.fromX ?? 2750),
        Number(p.fromY ?? 2750),
        Math.max(1, Math.min(10, Number(p.strikes || 1))),
        Number(p.damage || 0),
        Number(p.crits || 0),
        p.username || 'Pilot'
      );
    });

    ch.on('broadcast', { event: 'beacon_updated' }, () => {
      this.loadTradeBeaconsFromDB();
      if (window.polySpace && typeof window.polySpace.syncCloudSpaceState === 'function') {
        window.polySpace.syncCloudSpaceState(true);
      }
      this._lastDisplayedOres = null;
    });
    ch.on('broadcast', { event: 'duel_challenge' }, (msg) => {
      if (!this._isPolySpaceVisible()) return;
      if (msg && msg.payload && String(msg.payload.opponent_id || '').toLowerCase() === pid) {
        this.pollMyDuels();
      }
    });
    ch.on('broadcast', { event: 'duel_resolved' }, (msg) => {
      if (!this._isPolySpaceVisible()) return;
      if (msg && msg.payload && (String(msg.payload.p1Id || '').toLowerCase() === pid || String(msg.payload.p2Id || '').toLowerCase() === pid)) {
        this.pollMyDuels();
      }
    });
    ch.on('broadcast', { event: 'open_duel_update' }, () => {
      if (!this._isPolySpaceVisible()) return;
      this.pollMyDuels();
      const arenaModal = document.getElementById('duel-arena-modal');
      if (arenaModal && arenaModal.style.display === 'flex' && typeof this.loadOpenDuelsFromDB === 'function') {
        this.loadOpenDuelsFromDB(false);
      }
    });

    ch.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        this._realtimeSubscribed = true;
        this._lastPresencePushAt = performance.now();
        this._lastBroadcastPosAt = performance.now();
        this._lastPresenceX = Math.round(this.ship2D.x);
        this._lastPresenceY = Math.round(this.ship2D.y);
        const payload = this._buildMyPilotPayload();
        try { await ch.track(payload); } catch (_) {}
        try { await ch.send({ type: 'broadcast', event: 'pilot_pos', payload }); } catch (_) {}
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        this._realtimeSubscribed = false;
        if (this.livePresenceChannel === ch) {
          try { sb.removeChannel(ch); } catch (_) {}
          this.livePresenceChannel = null;
          clearTimeout(this._rtReconnectTimer);
          this._rtReconnectTimer = setTimeout(() => {
            if (!this.paused) this.connectRealtimeGalaxy();
          }, 4000);
        }
      }
    });
    this.livePresenceChannel = ch;

    if (!this._presenceHeartbeatTimer) {
      this._presenceHeartbeatTimer = setInterval(() => {
        const isHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
        if (!isHidden && !this.paused && this._realtimeSubscribed && this.livePresenceChannel) {
          const payload = this._buildMyPilotPayload();
          this.livePresenceChannel.send({ type: 'broadcast', event: 'pilot_pos', payload }).catch(() => {});
          this._rebuildOtherPilotsList();
        }
      }, 20000);
    }

    if (!this._socialPollTimer) {
      this._socialPollTimer = setInterval(() => {
        if (this.paused || this.mode !== 'galaxy') return;
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
        const nowMs = Date.now();
        const hasActiveDuel = Boolean(this._waitingDuelId || this.pendingIncomingDuel);
        const isAfk = (nowMs - (this._lastOwnActivityAt || nowMs)) > 180000;
        if (hasActiveDuel) {
          this._lastDuelPollAt = nowMs;
          this.pollMyDuels();
        } else if (!isAfk && (nowMs - (this._lastDuelPollAt || 0) >= 45000)) {
          this._lastDuelPollAt = nowMs;
          this.pollMyDuels();
        }
      }, 15000);
    }
    if (!this._beaconPollTimer) {
      this._beaconPollTimer = setInterval(() => {
        if (this.paused || this.mode !== 'galaxy') return;
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
        if ((Date.now() - (this._lastOwnActivityAt || Date.now())) > 180000) return;
        this.loadTradeBeaconsFromDB();
      }, 90000);
    }

    if (!this._visibilityListenerBound && typeof document !== 'undefined') {
      this._visibilityListenerBound = true;
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible' || this.paused || this.mode !== 'galaxy') return;
        this._markOwnActivity();
        const nowMs = Date.now();
        if ((nowMs - (this._lastVisRefreshAt || 0)) > 5000) {
          this._lastVisRefreshAt = nowMs;
          if (this._realtimeSubscribed && this.livePresenceChannel) {
            const payload = this._buildMyPilotPayload();
            this.livePresenceChannel.send({ type: 'broadcast', event: 'pilot_pos', payload }).catch(() => {});
            this._rebuildOtherPilotsList();
          }
          this._lastDuelPollAt = nowMs;
          this.pollMyDuels();
          this.loadTradeBeaconsFromDB();
        }
      });
    }
  }

  pushPresenceIfMoved(force = false) {
    if (!this.livePresenceChannel || !this._realtimeSubscribed) return;
    const now = performance.now();
    const sx = Math.round(this.ship2D.x);
    const sy = Math.round(this.ship2D.y);
    const moved = Math.hypot(sx - this._lastPresenceX, sy - this._lastPresenceY);
    if (!force && moved < 6) return;

    // Fast broadcast every 450ms for smooth real-time movement
    if (force || now - (this._lastBroadcastPosAt || 0) >= 450) {
      this._lastBroadcastPosAt = now;
      this._lastPresenceX = sx;
      this._lastPresenceY = sy;
      const payload = this._buildMyPilotPayload();
      this.livePresenceChannel.send({ type: 'broadcast', event: 'pilot_pos', payload }).catch(() => {});
      // Also refresh Presence track every 3.5s
      if (force || now - (this._lastPresencePushAt || 0) >= 3500) {
        this._lastPresencePushAt = now;
        this.livePresenceChannel.track(payload).catch(() => {});
      }
    }
  }

  _markDuelPlayed(duelId) {
    if (!duelId) return;
    const key = String(duelId);
    if (!this._playedDuelIds) this._playedDuelIds = new Set();
    this._playedDuelIds.add(key);
    try {
      const list = Array.from(this._playedDuelIds).slice(-50);
      this._playedDuelIds = new Set(list);
      localStorage.setItem('psg_played_duel_ids', JSON.stringify(list));
    } catch (e) {}
  }

  _isPolySpaceVisible() {
    if (this.paused) return false;
    if (typeof document === 'undefined') return false;
    if (typeof window.isAnyArcadeGamePlaying === 'function' && window.isAnyArcadeGamePlaying()) return false;
    const spaceView = document.getElementById('view-space');
    if (spaceView && !spaceView.classList.contains('active') && !this._isFullscreen) return false;
    return true;
  }

  async pollMyDuels() {
    if (!this._isPolySpaceVisible()) {
      const el = document.getElementById('psg-incoming-duel-banner');
      if (el) el.style.display = 'none';
      return;
    }
    const { sb, pid } = this._getSupabaseAndPlayerId();
    if (!(await this._hasAuthenticatedSession(sb, pid))) return;
    try {
      const { data, error } = await sb.rpc('get_my_polyspace_duels', { p_player_id: pid });
      if (error || !data || !data.success) return;

      if (!this._isPolySpaceVisible()) return;

      if (data.stats) {
        this.duelWins = Number(data.stats.wins || 0);
        this.duelLosses = Number(data.stats.losses || 0);
        this.duelDraws = Number(data.stats.draws || 0);
      }
      this.openDuelCount = Number(data.open_duel_count || 0);
      window._psgOpenDuelCount = this.openDuelCount;
      if (typeof window.updateSpaceNavBadge === 'function') window.updateSpaceNavBadge();
      this.myOpenDuels = Array.isArray(data.my_open_duels)
        ? data.my_open_duels
        : (data.my_open_duel ? [data.my_open_duel] : []);
      this.myOpenDuel = this.myOpenDuels[0] || null;

      // 1. Incoming 60s challenge banner
      const inc = Array.isArray(data.incoming) && data.incoming.length > 0 ? data.incoming[0] : null;
      if (inc && inc.id !== this._lastIncomingDuelId) {
        this._lastIncomingDuelId = inc.id;
        if (window.sfx && window.sfx.playPowerUp) window.sfx.playPowerUp();
        this.showToast(`⚔️ DUEL CHALLENGE from ${inc.challenger_name} (${Number(inc.wager_pgt || 0)} PGT)!`);
      } else if (!inc) {
        this._lastIncomingDuelId = null;
      }
      this.pendingIncomingDuel = inc;
      this.renderIncomingDuelBanner();

      // 2. Outgoing pending status
      const out = Array.isArray(data.outgoing) && data.outgoing.length > 0 ? data.outgoing[0] : null;
      this.pendingOutgoingDuel = out;
      if (out && out.id) {
        this._waitingDuelId = out.id;
        this._waitingDuelOpponent = out.opponent_name || this._waitingDuelOpponent || 'Opponent';
        this._waitingDuelWager = Number(out.wager_pgt || 0);
        if (out.expires_at) {
          this._waitingDuelExpiresAt = new Date(out.expires_at).getTime();
        }
        this._startWaitingDuelTimer();
      } else if (this._waitingDuelId && (!Array.isArray(data.recent) || !data.recent.some(d => d.id === this._waitingDuelId))) {
        this._stopWaitingDuelTimer();
      }

      // 3. Recently completed duels
      //    - 24h Open Arena duels: non-intrusive toast only (watch replay in Colosseum Prime -> My History)
      //    - 60s direct duels: live synchronized playback
      if (Array.isArray(data.recent)) {
        for (const d of data.recent) {
          if (d.status === 'completed' && d.battle_log && !this._playedDuelIds.has(String(d.id))) {
            this._markDuelPlayed(d.id);
            if (this._waitingDuelId === d.id) {
              this._waitingDuelId = null;
              this._stopWaitingDuelTimer();
            }
            const isOpenDuel = Boolean(d.is_open || (d.battle_log && d.battle_log.isOpen));
            if (isOpenDuel) {
              const log = d.battle_log || {};
              const pidLow = String(pid || '').toLowerCase();
              const p1Low = String(log.p1Id || '').toLowerCase();
              const oppName = (pidLow === p1Low ? log.p2Name : log.p1Name) || 'Opponent';
              const wLow = String(log.winnerId || '').toLowerCase();
              const wager = Number(log.wager || 0);
              const payout = Number(log.payout || 0);
              const outcomeTxt = !log.winnerId
                ? `🤝 Draw vs ${oppName}`
                : (wLow === pidLow
                    ? `🏆 Won vs ${oppName}${wager > 0 ? ` (+${payout} PGT)` : ''}`
                    : `💀 Lost vs ${oppName}${wager > 0 ? ` (-${wager} PGT)` : ''}`);
              this.showToast(`⚔️ Open Arena: ${outcomeTxt} — watch replay in Colosseum Prime → My History`);
            } else {
              this.playServerDuelLog(d.battle_log, false);
            }
            const arenaModal = document.getElementById('duel-arena-modal');
            if (arenaModal && arenaModal.style.display === 'flex' && typeof this.loadOpenDuelsFromDB === 'function') {
              this.loadOpenDuelsFromDB(false);
            }
            if (window.appState && typeof window.appState.syncUI === 'function') window.appState.syncUI();
            if (!isOpenDuel) break;
          } else if ((d.status === 'declined' || d.status === 'expired') && this._waitingDuelId === d.id) {
            this._waitingDuelId = null;
            this._stopWaitingDuelTimer();
            this.showToast(d.status === 'expired' ? '⏱️ Duel challenge expired (60s) — wager refunded!' : '❌ Opponent declined the duel — wager refunded!');
            this.closeTacticalDuel();
            if (window.polySpace && typeof window.polySpace.syncCloudSpaceState === 'function') window.polySpace.syncCloudSpaceState(true);
          }
        }
      }
    } catch (err) {
      console.warn('[PolySpaceGalaxy] pollMyDuels warning:', err);
    }
  }

  renderIncomingDuelBanner() {
    let el = document.getElementById('psg-incoming-duel-banner');
    if (!this._isPolySpaceVisible()) {
      if (el) el.style.display = 'none';
      return;
    }
    const inc = this.pendingIncomingDuel;
    if (!inc) {
      if (el) el.style.display = 'none';
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = 'psg-incoming-duel-banner';
      el.style.cssText = 'position:fixed; top:56px; left:50%; transform:translateX(-50%); z-index:100000025; background:rgba(12,18,38,0.97); border:2px solid #ff0055; border-radius:10px; padding:8px 14px; display:flex; align-items:center; gap:10px; color:#fff; font-size:0.8rem; font-weight:800; box-shadow:0 0 28px rgba(255,0,85,0.55); max-width:94vw; flex-wrap:wrap; justify-content:center;';
      document.body.appendChild(el);
    }
    const remSec = Math.max(0, Math.ceil((new Date(inc.expires_at).getTime() - Date.now()) / 1000));
    if (remSec <= 0) {
      el.style.display = 'none';
      el.dataset.duelId = '';
      return;
    }
    el.style.display = 'flex';
    if (el.dataset.duelId !== String(inc.id)) {
      el.dataset.duelId = String(inc.id);
      el.onmousedown = (e) => e.stopPropagation();
      const safeName = this._escapeHtml(inc.challenger_name);
      el.innerHTML = `
        <span>⚔️ <strong style="color:#ff4d79;">${safeName}</strong> challenges you (${Number(inc.wager_pgt || 0)} PGT • 5% fee)</span>
        <button type="button" style="background:linear-gradient(135deg,#00ff88,#059669); color:#000; border:none; border-radius:6px; padding:4px 10px; font-weight:900; cursor:pointer;" onclick="event.stopPropagation(); window.PolySpaceGalaxy.instance.openAcceptIncomingDuel()">✅ Accept (<span id="psg-duel-rem-sec">${remSec}</span>s)</button>
        <button type="button" style="background:rgba(255,0,85,0.25); color:#ff94b4; border:1px solid #ff0055; border-radius:6px; padding:4px 8px; font-weight:800; cursor:pointer;" onclick="event.stopPropagation(); window.PolySpaceGalaxy.instance.declineIncomingDuel()">✕</button>
      `;
    } else {
      const secEl = document.getElementById('psg-duel-rem-sec');
      if (secEl && secEl.textContent !== String(remSec)) {
        secEl.textContent = String(remSec);
      }
    }
  }

  openAcceptIncomingDuel() {
    const inc = this.pendingIncomingDuel;
    if (!inc) return;
    this._postingOpenDuel = false;
    this.acceptingDuelId = inc.id;
    this.selectedPilot = {
      id: inc.challenger_id,
      playerId: inc.challenger_id,
      isBot: false,
      name: inc.challenger_name,
      rarity: 'Live Pilot',
      shield: 15,
      turret: 15
    };
    const banner = document.getElementById('psg-incoming-duel-banner');
    if (banner) banner.style.display = 'none';
    document.getElementById('duel-title').innerText = `⚔️ ACCEPT DUEL vs. ${inc.challenger_name.toUpperCase()} (${Number(inc.wager_pgt || 0)} PGT • Equal 1,000 HP)`;
    const wagerSel = document.getElementById('duel-wager');
    if (wagerSel) {
      wagerSel.value = String(Number(inc.wager_pgt || 0));
      wagerSel.disabled = true;
    }
    const submitBtn = document.getElementById('btn-duel-submit');
    if (submitBtn) submitBtn.innerText = '🔥 LOCK & ACCEPT DUEL';
    document.getElementById('duel-setup-phase').style.display = 'block';
    document.getElementById('duel-playback-phase').style.display = 'none';
    document.getElementById('tactical-duel-modal').style.display = 'flex';
    this.renderDuelSelector();
  }

  _startWaitingDuelTimer() {
    if (this._waitingDuelTimer) {
      clearInterval(this._waitingDuelTimer);
      this._waitingDuelTimer = null;
    }
    this._updateWaitingDuelCountdown();
    this._waitingDuelTimer = setInterval(() => {
      this._updateWaitingDuelCountdown();
    }, 250);
  }

  _stopWaitingDuelTimer() {
    if (this._waitingDuelTimer) {
      clearInterval(this._waitingDuelTimer);
      this._waitingDuelTimer = null;
    }
    const badge = document.getElementById('psg-outgoing-duel-badge');
    if (badge) badge.style.display = 'none';
  }

  _updateWaitingDuelCountdown() {
    if (!this._waitingDuelId || !this._waitingDuelExpiresAt) {
      this._stopWaitingDuelTimer();
      return;
    }
    const remMs = Math.max(0, this._waitingDuelExpiresAt - Date.now());
    const remSec = Math.ceil(remMs / 1000);
    const pct = Math.max(0, Math.min(100, (remMs / 60000) * 100));
    const secEl = document.getElementById('duel-wait-rem-sec');
    if (secEl) secEl.textContent = String(remSec);
    const barEl = document.getElementById('duel-wait-bar');
    if (barEl) {
      barEl.style.width = `${pct}%`;
      barEl.style.background = remSec <= 15
        ? 'linear-gradient(90deg, #ef4444, #f97316)'
        : 'linear-gradient(90deg, #00f0ff, #38bdf8)';
    }

    // If user closed the modal while waiting, show a tiny floating countdown pill so they don't lose track
    const modal = document.getElementById('tactical-duel-modal');
    const modalOpen = modal && modal.style.display !== 'none';
    let badge = document.getElementById('psg-outgoing-duel-badge');
    if (!modalOpen && remSec > 0) {
      if (!badge) {
        badge = document.createElement('div');
        badge.id = 'psg-outgoing-duel-badge';
        badge.style.cssText = 'position:fixed; top:56px; left:50%; transform:translateX(-50%); z-index:100000024; background:rgba(12,18,38,0.96); border:1.5px solid #00f0ff; border-radius:10px; padding:7px 12px; display:flex; align-items:center; gap:9px; color:#fff; font-size:0.78rem; font-weight:800; box-shadow:0 0 20px rgba(0,240,255,0.35); max-width:94vw; flex-wrap:wrap; justify-content:center;';
        document.body.appendChild(badge);
      }
      badge.style.display = 'flex';
      const safeName = this._escapeHtml(this._waitingDuelOpponent || 'Opponent');
      badge.innerHTML = `
        <span>⏳ Waiting for <strong style="color:#00f0ff;">${safeName}</strong> (<span style="color:${remSec <= 15 ? '#ff4d79' : '#ffd700'}; font-variant-numeric:tabular-nums;">${remSec}s</span>)</span>
        <button type="button" style="background:rgba(255,0,85,0.22); color:#ff94b4; border:1px solid #ff0055; border-radius:6px; padding:3px 8px; font-weight:800; font-size:0.72rem; cursor:pointer;" onclick="event.stopPropagation(); window.PolySpaceGalaxy.instance.cancelOutgoingDuel()">Cancel &amp; Refund</button>
      `;
    } else if (badge) {
      badge.style.display = 'none';
    }

    if (remMs <= 0) {
      if (this._waitingDuelTimer) {
        clearInterval(this._waitingDuelTimer);
        this._waitingDuelTimer = null;
      }
      // Immediately trigger server expiry check & wager refund
      this.pollMyDuels();
    }
  }

  async cancelOutgoingDuel() {
    const duelId = this._waitingDuelId;
    if (!duelId) return;
    const { sb, pid } = this._getSupabaseAndPlayerId();
    if (!sb || !pid) return;
    try {
      const { data, error } = await sb.rpc('cancel_or_decline_polyspace_duel', {
        p_player_id: pid,
        p_duel_id: duelId
      });
      if (error || !data || !data.success) {
        this.showToast(`⚠️ ${(data && data.error) || (error && error.message) || 'Could not cancel duel.'}`);
        this.pollMyDuels();
        return;
      }
      this._waitingDuelId = null;
      this._waitingDuelExpiresAt = 0;
      this._stopWaitingDuelTimer();
      this.pendingOutgoingDuel = null;
      const refunded = Number(data.refunded_pgt || 0);
      if (this.livePresenceChannel) {
        this.livePresenceChannel.send({ type: 'broadcast', event: 'duel_resolved', payload: { p1Id: pid } });
      }
      this.closeTacticalDuel();
      this.showToast(refunded > 0
        ? `↩️ Duel cancelled — ${refunded.toLocaleString()} PGT refunded!`
        : '↩️ Duel cancelled.');
      if (typeof this.loadGalaxyProfileFromDB === 'function') this.loadGalaxyProfileFromDB();
      if (window.appState && typeof window.appState.syncUI === 'function') window.appState.syncUI();
      if (window.polySpace && typeof window.polySpace.syncCloudSpaceState === 'function') window.polySpace.syncCloudSpaceState(true);
    } catch (err) {
      console.warn('[PolySpaceGalaxy] cancelOutgoingDuel warning:', err);
      this.showToast('⚠️ Failed to cancel duel — please retry.');
    }
  }

  async declineIncomingDuel() {
    const inc = this.pendingIncomingDuel;
    if (!inc) return;
    const { sb, pid } = this._getSupabaseAndPlayerId();
    this.pendingIncomingDuel = null;
    this.renderIncomingDuelBanner();
    if (!sb || !pid) return;
    await sb.rpc('cancel_or_decline_polyspace_duel', { p_player_id: pid, p_duel_id: inc.id });
    if (this.livePresenceChannel) {
      this.livePresenceChannel.send({ type: 'broadcast', event: 'duel_resolved', payload: { p1Id: inc.challenger_id, p2Id: pid } });
    }
    this.showToast('❌ Duel declined.');
  }

  playServerDuelLog(log, isReplay = false) {
    if (!log || !Array.isArray(log.rounds)) return;
    if (!isReplay && !this._isPolySpaceVisible()) return;
    const { pid } = this._getSupabaseAndPlayerId();
    const p1IdLow = String(log.p1Id || '').toLowerCase();
    const p2IdLow = String(log.p2Id || '').toLowerCase();
    const pidLow = String(pid || '').toLowerCase();
    const isSpectator = Boolean(pidLow !== p1IdLow && pidLow !== p2IdLow);
    const iAmP1 = isSpectator ? true : (p1IdLow === pidLow);

    const p1Display = String((iAmP1 ? log.p1Name : log.p2Name) || 'PILOT 1').toUpperCase();
    const p2Display = String((iAmP1 ? log.p2Name : log.p1Name) || 'PILOT 2').toUpperCase();
    const leftLabel = isSpectator ? p1Display : 'YOUR FLAGSHIP';
    const myMaxHp = Math.max(1, Number((iAmP1 ? log.p1MaxHp : log.p2MaxHp) || 1000));
    const rivalMaxHp = Math.max(1, Number((iAmP1 ? log.p2MaxHp : log.p1MaxHp) || 1000));

    let curP1 = myMaxHp;
    let curP2 = rivalMaxHp;
    const rounds = log.rounds.map((r) => {
      const startP1 = curP1;
      const startP2 = curP2;
      const endP1 = iAmP1 ? r.p1HpAfter : r.p2HpAfter;
      const endP2 = iAmP1 ? r.p2HpAfter : r.p1HpAfter;
      curP1 = endP1;
      curP2 = endP2;
      return {
        num: r.round,
        p1Atk: iAmP1 ? r.p1Atk : r.p2Atk,
        p1Def: iAmP1 ? r.p1Def : r.p2Def,
        p2Atk: iAmP1 ? r.p2Atk : r.p1Atk,
        p2Def: iAmP1 ? r.p2Def : r.p1Def,
        p1BlockedByP2: iAmP1 ? r.p2Blocked : r.p1Blocked,
        p2BlockedByP1: iAmP1 ? r.p1Blocked : r.p2Blocked,
        dmgToP2: iAmP1 ? r.p1Dmg : r.p2Dmg,
        dmgToP1: iAmP1 ? r.p2Dmg : r.p1Dmg,
        startP1, startP2, endP1, endP2
      };
    });

    const winnerLow = String(log.winnerId || '').toLowerCase();
    const winner = !log.winnerId ? 'draw' : (isSpectator ? (winnerLow === p1IdLow ? 'p1' : 'p2') : (winnerLow === pidLow ? 'p1' : 'p2'));
    const titlePrefix = isReplay ? '🎬 REPLAY: ' : '⚔️ ';
    document.getElementById('duel-title').innerText = isSpectator
      ? `${titlePrefix}${p1Display} vs. ${p2Display}`
      : `${titlePrefix}YOU vs. ${p2Display}`;
    document.getElementById('duel-setup-phase').style.display = 'none';
    document.getElementById('duel-playback-phase').style.display = 'block';
    document.getElementById('duel-result-actions').style.display = 'none';
    const p1NameEl = document.getElementById('duel-p1-name');
    if (p1NameEl) p1NameEl.innerText = leftLabel;
    document.getElementById('duel-p2-name').innerText = p2Display;
    document.getElementById('duel-log-box').innerHTML = `⚡ Server-verified 3-round battle (Pot: ${Number(log.wager || 0) * 2} PGT • 5% fee: ${Number(log.fee || 0)} PGT)...`;
    document.getElementById('tactical-duel-modal').style.display = 'flex';

    this.duelSim = {
      rival: { name: p2Display, color: '#ff2d78', shield: 12, turret: 12 },
      p1Name: isSpectator ? p1Display : 'You',
      p2Name: p2Display,
      isSpectator,
      isServerDuel: true,
      isOpen: Boolean(log.isOpen),
      isReplay: Boolean(isReplay),
      rounds, myMaxHp, rivalMaxHp,
      wager: Number(log.wager || 0),
      fee: Number(log.fee || 0),
      payout: Number(log.payout || 0),
      winner,
      startTime: performance.now(),
      roundDuration: 3400,
      lastLoggedRound: -1,
      finished: false
    };
    if (this.duelAnimId) {
      cancelAnimationFrame(this.duelAnimId);
      this.duelAnimId = null;
    }
    const tick = (now) => {
      this.animateDuelFrame(now);
      if (this.duelSim && !this.duelSim.finished) {
        this.duelAnimId = requestAnimationFrame(tick);
      }
    };
    this.duelAnimId = requestAnimationFrame(tick);
  }

}

const descriptors = Object.getOwnPropertyDescriptors(GalaxyDataMixin.prototype);
delete descriptors.constructor;
export const galaxyDataMethods = descriptors;
