// ============================================================================
// PolySpace Milky Way Galaxy & 3D Missions (Modular ES Orchestrator)
// Assets & prototype mixin modules live under ./polyspace/galaxy-*.js
// ============================================================================
import { PSG_CSS, PSG_HTML } from './polyspace/galaxy-assets.js?v=1.6.189';
import { galaxyDataMethods } from './polyspace/galaxy-data.js?v=1.6.189';
import { galaxyInputChatMethods } from './polyspace/galaxy-input-chat.js?v=1.6.189';
import { galaxyNavGiftsMethods } from './polyspace/galaxy-nav-gifts.js?v=1.6.189';
import { galaxyWorldBossMethods } from './polyspace/galaxy-world-boss.js?v=1.6.189';
import { galaxyStationsMethods } from './polyspace/galaxy-stations.js?v=1.6.189';
import { galaxyFleetRelayMethods } from './polyspace/galaxy-fleet-relay.js?v=1.6.189';
import { galaxyCombat3DMethods } from './polyspace/galaxy-combat-3d.js?v=1.6.189';
import { galaxyRenderer3DMethods } from './polyspace/galaxy-renderer-3d.js?v=1.6.189';
import { galaxyStarforgeMethods } from './polyspace/galaxy-starforge.js?v=1.6.189';

window.isPolySpaceGalaxyBetaTester = function() {
  // Public Launch: open to all PolySpace pilots
  return true;
};

class Plan023StandaloneDemo {
  constructor() {
    this.canvas = document.getElementById('demo-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.mode = 'galaxy'; // 'galaxy' | 'combat3d'

    // Sandbox Player Upgrades (1..50)
    this.shieldLevel = 15;
    this.turretLevel = 15;
    this.warpLevel = 15;

    // 2D Galaxy Camera & Coordinate Space (-10,000 .. +10,000)
    this.galaxyBound = 10000;
    this.camX = 0;
    this.camY = 0;
    this.camZoom = 1.0;
    this.isPanning = false;
    this.panStartX = 0;
    this.panStartY = 0;
    this.panOriginX = 0;
    this.panOriginY = 0;
    this.followShip2D = true;

    // Player 2D Flagship State — randomized orbital spawn around Outpost Hub so pilots don't stack on top of each other
    const spawnAngle = Math.random() * Math.PI * 2;
    const spawnRadius = 115 + Math.random() * 145;
    this.ship2D = {
      x: Math.round(Math.cos(spawnAngle) * spawnRadius),
      y: Math.round(Math.sin(spawnAngle) * spawnRadius),
      vx: 0,
      vy: 0,
      angle: spawnAngle + Math.PI / 2,
      targetX: null,
      targetY: null,
      trail: []
    };

    this.clearedSystems = new Set();
    this.selectedSystemId = 15;
    this.funLasers2D = [];
    this.funSparks2D = [];
    this.funLaserCd2D = 0;
    this.combatXpAllTime = 0;
    this.combatXpWeekly = 0;
    this.totalKills = 0;
    this.missionKills = 0;
    this.activeMissionSessionId = null;
    this.dailyMissionsCount = 0;
    this.dailyMissionsMax = 20;
    this.duelWins = 0;
    this.duelLosses = 0;
    this.duelDraws = 0;
    this.rankTab = 'power';
    this._lastOwnActivityAt = Date.now();

    this.initGalaxyData();
    this.initEvents();
    this.updateUpgrades();
    this.resize();
    window.addEventListener('resize', () => this.resize());

    this.lastFrameTime = performance.now();
    this.startLoop();
  }
}

Object.defineProperties(Plan023StandaloneDemo.prototype, galaxyDataMethods);
Object.defineProperties(Plan023StandaloneDemo.prototype, galaxyInputChatMethods);
Object.defineProperties(Plan023StandaloneDemo.prototype, galaxyNavGiftsMethods);
Object.defineProperties(Plan023StandaloneDemo.prototype, galaxyWorldBossMethods);
Object.defineProperties(Plan023StandaloneDemo.prototype, galaxyStationsMethods);
Object.defineProperties(Plan023StandaloneDemo.prototype, galaxyFleetRelayMethods);
Object.defineProperties(Plan023StandaloneDemo.prototype, galaxyCombat3DMethods);
Object.defineProperties(Plan023StandaloneDemo.prototype, galaxyRenderer3DMethods);
Object.defineProperties(Plan023StandaloneDemo.prototype, galaxyStarforgeMethods);

window.PolySpaceGalaxy = {
  instance: null,
  mount(hostEl) {
    if (!hostEl) hostEl = document.getElementById('space-galaxy-host');
    if (!hostEl) return;

    if (!document.getElementById('psg-style')) {
      const styleEl = document.createElement('style');
      styleEl.id = 'psg-style';
      styleEl.textContent = PSG_CSS;
      document.head.appendChild(styleEl);
    }

    if (!this.instance) {
      hostEl.innerHTML = '<div id="psg-root">' + PSG_HTML + '</div>';
      // Register passive touchstart/wheel stopPropagation on HUD overlays (avoids non-passive scroll-blocking violations)
      ['psg-left-shortcuts', 'psg-chat-panel'].forEach((oid) => {
        const oel = document.getElementById(oid);
        if (oel) {
          oel.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
          if (oid === 'psg-chat-panel') {
            oel.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
          }
        }
      });
      // Teleport modals to document.body so they NEVER clip inside the 320px radar box
      ['rank-modal', 'trade-modal', 'tactical-duel-modal', 'refinery-modal', 'moon-market-modal', 'hangar-station-modal', 'fleet-command-modal', 'ops-hub-modal'].forEach((mid) => {
        const el = document.getElementById(mid);
        if (el && el.parentElement !== document.body) {
          el.style.display = 'none';
          document.body.appendChild(el);
          el.addEventListener('click', (ev) => {
            if (ev.target === el) {
              if (mid === 'tactical-duel-modal' && window.PolySpaceGalaxy.instance) {
                window.PolySpaceGalaxy.instance.closeTacticalDuel();
              } else {
                el.style.display = 'none';
              }
            }
          });
        }
      });
      window.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape') {
          ['rank-modal', 'trade-modal', 'refinery-modal', 'moon-market-modal', 'hangar-station-modal', 'fleet-command-modal', 'ops-hub-modal'].forEach((mid) => {
            const el = document.getElementById(mid);
            if (el) el.style.display = 'none';
          });
          if (window.PolySpaceGalaxy.instance) window.PolySpaceGalaxy.instance.closeTacticalDuel();
        }
      });
      this.instance = new Plan023StandaloneDemo();
      this.instance.paused = false;
      this.instance.startLoop();
      this.instance.initGalaxyChatUI();
      this.instance.loadGalaxyChatHistory();
      this.instance.setFullscreen(false);
      this.instance.loadGalaxyProfileFromDB();
      this.instance.loadTradeBeaconsFromDB();
      this.instance.loadWorldBossFromDB();
      this.instance.connectRealtimeGalaxy();
      this.instance.pollMyDuels();
      setTimeout(() => { if (this.instance && !this.instance.paused) this.instance.scanForGalacticGifts(false); }, 900);
    } else {
      this.instance.paused = false;
      this.instance.startLoop();
      this.instance.updateUpgrades();
      this.instance.loadGalaxyProfileFromDB();
      this.instance.loadTradeBeaconsFromDB();
      this.instance.loadWorldBossFromDB();
      this.instance.connectRealtimeGalaxy();
      this.instance.pollMyDuels();
      setTimeout(() => { if (this.instance && !this.instance.paused) this.instance.scanForGalacticGifts(false); }, 900);
      if (this.instance.mode === 'galaxy') {
        this.instance.setFullscreen(false);
      }
    }
  },
  renderBackdropOnRadar(ctx, baseX, baseY, zoom) {
    const inst = this.instance;
    if (!inst || inst.paused || inst.mode !== 'galaxy' || inst._isFullscreen) return;
    ctx.save();
    ctx.translate(baseX, baseY);

    // 1. Milky Way Spiral Core Glow (clean deep-space indigo/cyan nebula, matches fullscreen)
    const coreGrad = ctx.createRadialGradient(0, 0, 40, 0, 0, 3200);
    coreGrad.addColorStop(0, 'rgba(56, 189, 248, 0.06)');
    coreGrad.addColorStop(0.18, 'rgba(99, 102, 241, 0.07)');
    coreGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.04)');
    coreGrad.addColorStop(1, 'rgba(2, 4, 10, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 3200, 0, Math.PI * 2);
    ctx.fill();

    // Concentric Galactic Rings + ±10,000 Sector Perimeter
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.09)';
    ctx.lineWidth = 1 / zoom;
    [280, 1000, 1800, 2600, 3200, 6000, 10000].forEach(r => {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    const B = inst.galaxyBound || 10000;
    const nwGap = 280;
    ctx.strokeStyle = 'rgba(255, 0, 85, 0.45)';
    ctx.lineWidth = 2.2 / zoom;
    ctx.setLineDash([28 / zoom, 18 / zoom]);
    ctx.beginPath();
    // Top edge (leaves a hidden 280u breach at the NW corner)
    ctx.moveTo(-B + nwGap, -B); ctx.lineTo(B, -B);
    // Right edge
    ctx.lineTo(B, B);
    // Bottom edge
    ctx.lineTo(-B, B);
    // Left edge (stops 280u short of the NW corner)
    ctx.lineTo(-B, -B + nwGap);
    ctx.stroke();
    ctx.setLineDash([]);
    // Subtle cyan anomaly flicker at the NW breach
    ctx.strokeStyle = `rgba(0, 240, 255, ${0.22 + 0.18 * Math.sin(Date.now() * 0.004)})`;
    ctx.lineWidth = 1.6 / zoom;
    ctx.beginPath();
    ctx.moveTo(-B + nwGap, -B);
    ctx.lineTo(-B, -B + nwGap);
    ctx.stroke();

    // Spiral & Outer Deep-Space Stars
    for (const st of inst.galaxyStars) {
      ctx.fillStyle = st.color;
      ctx.globalAlpha = st.alpha;
      ctx.fillRect(st.x, st.y, st.size * 1.5, st.size * 1.5);
    }
    ctx.globalAlpha = 1.0;
    ctx.restore();
  },
  renderOutpostHub(ctx, x, y, showCoords = false) {
    const fn = (this.instance && typeof this.instance.renderOutpostHub === 'function')
      ? this.instance.renderOutpostHub.bind(this.instance)
      : (Plan023StandaloneDemo && Plan023StandaloneDemo.prototype && Plan023StandaloneDemo.prototype.renderOutpostHub);
    if (typeof fn === 'function') {
      fn(ctx, x, y, Date.now(), showCoords);
      return true;
    }
    return false;
  },
  renderForegroundOnRadar(ctx, baseX, baseY, zoom) {
    const inst = this.instance;
    if (!inst || inst.paused || inst.mode !== 'galaxy' || inst._isFullscreen) return;
    ctx.save();
    ctx.translate(baseX, baseY);

    // 50 Solar Systems (Exact same 2× 3D-Shaded Procedural Planets as Fullscreen!)
    const nowPlanet = Date.now();
    for (const sys of inst.solarSystems) {
      inst.renderSolarSystemPlanet(ctx, sys, nowPlanet);
    }

    // Deep-Space Scanner Search Radius Rings & Discovered/Revealed Gifts on Embedded Radar
    inst.drawGiftScannerOverlay2D(ctx, zoom);
    inst.drawHiddenGifts2D(ctx, zoom);

    // Open Map Resource Trade Beacons
    if (inst.tradeBeacons) {
      const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 280);
      const bScale = Math.max(0.85, 1.05 / Math.sqrt(zoom));
      for (const tb of inst.tradeBeacons) {
        ctx.save();
        ctx.translate(tb.x, tb.y);
        ctx.strokeStyle = tb.isMine ? `rgba(0,240,255,${0.4 + pulse * 0.45})` : `rgba(0,255,136,${0.4 + pulse * 0.45})`;
        ctx.lineWidth = 2 / zoom;
        ctx.beginPath();
        ctx.arc(0, 0, (16 + pulse * 6) * bScale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = tb.isMine ? 'rgba(6,30,52,0.92)' : 'rgba(4,34,24,0.92)';
        ctx.strokeStyle = tb.isMine ? '#00f0ff' : '#00ff88';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 13 * bScale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = `${Math.round(13 * bScale)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🤝', 0, 1);
        ctx.restore();
      }
    }

    // Forge Prime (Refinery Planet) & Bazaar Moon (All Player Trades) + Aegis Shipyard (Hangar & Upgrades) + Fleet Mining Planets & Ships + Quantum Leviathan World Boss
    inst.drawTradeHub2D(ctx, zoom);
    inst.drawHangarStation2D(ctx, zoom);
    inst.drawHomePlanet2D(ctx, zoom);
    inst.drawStakingStation2D(ctx, zoom);
    inst.drawDuelArena2D(ctx, zoom);
    inst.drawStarforge2D(ctx, zoom);
    inst.drawOpsHub2D(ctx, zoom);
    inst.drawMiningFleet2D(ctx, zoom);
    inst.drawWorldBoss2D(ctx, zoom);

    // Other Live Pilots (renders their real on-chain NFT Starship if equipped!)
    if (inst.otherPilots) {
      const pScale = Math.max(0.75, 1.0 / Math.sqrt(zoom));
      for (const pl of inst.otherPilots) {
        ctx.save();
        ctx.translate(pl.x, pl.y);
        ctx.rotate(pl.angle);
        ctx.scale(pScale, pScale);
        const plMoving = Math.hypot((pl.targetX ?? pl.x) - pl.x, (pl.targetY ?? pl.y) - pl.y) > 4;
        if (!pl.isBot && pl.dna && window.PolyHangar && typeof window.PolyHangar.renderProceduralShip === 'function') {
          window.PolyHangar.renderProceduralShip(ctx, 0, 0, pl.dna, 0.30, 0, Date.now() / 300, plMoving);
        } else {
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = pl.color;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(13, 0); ctx.lineTo(-4, -10); ctx.lineTo(-9, -7); ctx.lineTo(-6, 0); ctx.lineTo(-9, 7); ctx.lineTo(-4, 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
        if (zoom > 0.22) {
          ctx.fillStyle = pl.color;
          ctx.font = `bold ${Math.max(9, Math.round(10 / Math.sqrt(zoom)))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(`🛸 ${pl.name}`, pl.x, pl.y - (pl.dna ? 22 : 14) * pScale);
        }
      }
    }

    // Player Waypoint + Real Equipped On-Chain NFT Flagship!
    const s = inst.ship2D;
    if (s.targetX !== null && s.targetY !== null) {
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.5 / zoom;
      ctx.setLineDash([6 / zoom, 6 / zoom]);
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.targetX, s.targetY);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Thruster Trail + Cosmetic 2D Fun Plasma Lasers on embedded radar
    for (const tr of s.trail) {
      const r = Math.max(1.2, tr.life * 4.2);
      ctx.fillStyle = `rgba(0, 240, 255, ${tr.life * 0.55})`;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    inst.renderFunLasers2D(ctx, zoom);

    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    const shipScale = Math.max(0.95, 1.3 / Math.sqrt(zoom));
    ctx.scale(shipScale, shipScale);
    const _psShip = (window.polySpace && typeof window.polySpace.getEquippedStarshipMultiplier === 'function')
      ? window.polySpace.getEquippedStarshipMultiplier() : null;
    if (_psShip && _psShip.ship && _psShip.ship.dna && window.PolyHangar && typeof window.PolyHangar.renderProceduralShip === 'function') {
      window.PolyHangar.renderProceduralShip(ctx, 0, 0, _psShip.ship.dna, 0.34, 0, Date.now() / 300, s.targetX !== null || Boolean(s._isManualThrust));
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(20, 0); ctx.lineTo(-10, -14); ctx.lineTo(-6, 0); ctx.lineTo(-10, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  },
  handleWorldClick(wx, wy, zoom) {
    const inst = this.instance;
    if (!inst || inst.paused || inst.mode !== 'galaxy') return;
    const oldZoom = inst.camZoom;
    inst.camZoom = zoom || oldZoom;
    // Reuse the exact galaxy click resolution against world coords (wx, wy)
    const B = inst.galaxyBound || 10000;
    for (const g of inst.hiddenGifts) {
      const distToShip = Math.hypot(inst.ship2D.x - g.x, inst.ship2D.y - g.y);
      const distClick = Math.hypot(wx - g.x, wy - g.y);
      if (distClick <= Math.max(46, 65 / inst.camZoom)) {
        if (g.claimed) {
          const gName = g.name || g.title || 'Galactic Cache';
          const gReward = Math.round(Number(g.reward_pgt || (g.isEasterEgg || g.is_easter_egg ? 1000 : 100)));
          inst.showToast(`✅ Discovered: ${gName} (+${gReward.toLocaleString()} PGT) at (${g.x}, ${g.y})`);
          return;
        }
        if (distToShip <= 320) {
          inst.claimGalacticGift(g);
          return;
        }
      }
    }
    if (inst.tradeBeacons) {
      for (const tb of inst.tradeBeacons) {
        if (Math.hypot(wx - tb.x, wy - tb.y) <= Math.max(44, 28 / inst.camZoom)) {
          inst.ship2D.targetX = tb.x;
          inst.ship2D.targetY = tb.y;
          inst.followShip2D = true;
          inst.openInspectTradeBeacon(tb);
          return;
        }
      }
    }
    if (inst.otherPilots) {
      let clickedPilot = null;
      for (const pl of inst.otherPilots) {
        if (Math.hypot(wx - pl.x, wy - pl.y) <= Math.max(42, 26 / inst.camZoom)) {
          clickedPilot = pl;
          break;
        }
      }
      if (clickedPilot) {
        const hasObjUnder = inst._hasInteractiveObjectAt(wx, wy);
        inst._overlapClickPreferObject = hasObjUnder ? !inst._overlapClickPreferObject : false;
        if (!hasObjUnder || !inst._overlapClickPreferObject) {
          inst.ship2D.targetX = Math.round(clickedPilot.x);
          inst.ship2D.targetY = Math.round(clickedPilot.y);
          inst.followShip2D = true;
          inst.showPilotHailCard(clickedPilot);
          return;
        }
      }
    }
    if (inst.tradeHub) {
      const moon = inst.getTradeMoonPos();
      if (Math.hypot(wx - moon.x, wy - moon.y) <= Math.max(inst.tradeHub.moonRadius + 18, 42 / inst.camZoom)) {
        inst.openMoonMarketModal();
        return;
      }
      if (Math.hypot(wx - inst.tradeHub.x, wy - inst.tradeHub.y) <= Math.max(inst.tradeHub.planetRadius + 18, 48 / inst.camZoom)) {
        inst.openRefineryModal();
        return;
      }
    }
    if (inst.hangarStation) {
      if (Math.hypot(wx - inst.hangarStation.x, wy - inst.hangarStation.y) <= Math.max(inst.hangarStation.planetRadius + 18, 48 / inst.camZoom)) {
        inst.openHangarStationModal();
        return;
      }
    }
    if (inst.opsHub) {
      if (Math.hypot(wx - inst.opsHub.x, wy - inst.opsHub.y) <= Math.max(inst.opsHub.radius + 18, 48 / inst.camZoom)) {
        inst.openOpsHubModal();
        return;
      }
    }
    if (inst.homePlanet) {
      if (Math.hypot(wx - inst.homePlanet.x, wy - inst.homePlanet.y) <= Math.max(inst.homePlanet.planetRadius + 18, 48 / inst.camZoom)) {
        inst.openMyShipStatsModal('stats');
        return;
      }
    }
    if (inst.stakingStation) {
      if (Math.hypot(wx - inst.stakingStation.x, wy - inst.stakingStation.y) <= Math.max(inst.stakingStation.planetRadius + 18, 48 / inst.camZoom)) {
        inst.openStakingStationModal();
        return;
      }
    }
    if (inst.duelArena) {
      if (Math.hypot(wx - inst.duelArena.x, wy - inst.duelArena.y) <= Math.max(inst.duelArena.planetRadius + 18, 48 / inst.camZoom)) {
        inst.openDuelArenaModal();
        return;
      }
    }
    if (inst.starforgeStation) {
      if (Math.hypot(wx - inst.starforgeStation.x, wy - inst.starforgeStation.y) <= Math.max(inst.starforgeStation.planetRadius + 18, 48 / inst.camZoom)) {
        inst.openStarforgeModal();
        return;
      }
    }
    if (inst.handleMiningFleetClick(wx, wy)) {
      return;
    }
    if (inst.worldBoss) {
      const wb = inst.worldBoss;
      const bRad = inst._getBossRadius();
      if (Math.hypot(wx - wb.x, wy - wb.y) <= Math.max(bRad + 26, 56 / inst.camZoom)) {
        const dShip = Math.hypot(inst.ship2D.x - wb.x, inst.ship2D.y - wb.y);
        const orbitDist = bRad + 145;
        if (dShip > orbitDist + 40) {
          const ang = Math.atan2(inst.ship2D.y - wb.y, inst.ship2D.x - wb.x);
          inst.ship2D.targetX = Math.round(wb.x + Math.cos(ang) * orbitDist);
          inst.ship2D.targetY = Math.round(wb.y + Math.sin(ang) * orbitDist);
          inst.followShip2D = true;
        }
        inst.showWorldBossCard();
        return;
      }
    }
    for (const sys of inst.solarSystems) {
      if (Math.hypot(wx - sys.x, wy - sys.y) <= Math.max(sys.radius + 14, 28 / inst.camZoom)) {
        inst.ship2D.targetX = sys.x;
        inst.ship2D.targetY = sys.y;
        inst.selectedSystemId = sys.id;
        inst.followShip2D = true;
        inst.showSystemBriefing(sys);
        return;
      }
    }
    const clamped = inst.clampGalaxyPos(Math.round(wx), Math.round(wy), inst.ship2D.x, inst.ship2D.y);
    inst.ship2D.targetX = clamped.x;
    inst.ship2D.targetY = clamped.y;
    inst.followShip2D = true;
  },
  handleWorldHover(wx, wy, zoom, clientX, clientY) {
    const inst = this.instance;
    if (!inst || inst.paused || inst.mode !== 'galaxy') return false;
    return inst.updateBossHoverTooltip(wx, wy, zoom, clientX, clientY);
  },
  hideBossHover() {
    if (this.instance) this.instance.hideBossHoverTooltip();
  },
  pause() {
    if (this.instance) {
      this.instance.paused = true;
      if (typeof this.instance.setFullscreen === 'function') {
        this.instance.setFullscreen(false);
      }
      if (typeof this.instance.closeTacticalDuel === 'function') {
        this.instance.closeTacticalDuel();
      }
    }
    const incBanner = document.getElementById('psg-incoming-duel-banner');
    if (incBanner) incBanner.style.display = 'none';
    const outBadge = document.getElementById('psg-outgoing-duel-badge');
    if (outBadge) outBadge.style.display = 'none';
  }
};
