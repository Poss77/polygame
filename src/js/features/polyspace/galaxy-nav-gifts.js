// Auto-extracted from src/js/features/polyspace-galaxy.js (L1720-L3069)
class GalaxyNavGiftsMixin {
  // --------------------------------------------------------------------------
  // 3. 2D MILKY WAY NAVIGATION LOGIC
  // --------------------------------------------------------------------------
  screenToWorld(sx, sy) {
    return {
      x: (sx - this.width / 2) / this.camZoom + this.camX,
      y: (sy - this.height / 2) / this.camZoom + this.camY
    };
  }

  worldToScreen(wx, wy) {
    return {
      x: (wx - this.camX) * this.camZoom + this.width / 2,
      y: (wy - this.camY) * this.camZoom + this.height / 2
    };
  }

  handleGalaxyClick(sx, sy) {
    if (this._handleMinimapClick(sx, sy)) return;
    const world = this.screenToWorld(sx, sy);

    // Check if clicked on an unlocked/revealed or discovered Hidden Gift (Server-Verified Claim)
    for (const g of this.hiddenGifts) {
      const distToShip = Math.hypot(this.ship2D.x - g.x, this.ship2D.y - g.y);
      const distClick = Math.hypot(world.x - g.x, world.y - g.y);
      if (distClick <= Math.max(48, 65 / this.camZoom)) {
        if (g.claimed) {
          const gName = g.name || g.title || 'Galactic Cache';
          const gReward = Math.round(Number(g.reward_pgt || (g.isEasterEgg || g.is_easter_egg ? 1000 : 100)));
          this.showToast(`✅ Discovered: ${gName} (+${gReward.toLocaleString()} PGT) at (${g.x}, ${g.y})`);
          return;
        }
        if (distToShip <= 320) {
          this.claimGalacticGift(g);
        } else {
          this.ship2D.targetX = g.x;
          this.ship2D.targetY = g.y;
          this.followShip2D = true;
          this.showToast(`🛸 Flying closer to ${g.name || g.title || 'Hidden Cache'} (${Math.round(distToShip)}u away)...`);
        }
        return;
      }
    }

    // Check if clicked on an Open Map Trade Beacon
    if (this.tradeBeacons) {
      for (const tb of this.tradeBeacons) {
        const d = Math.hypot(world.x - tb.x, world.y - tb.y);
        if (d <= Math.max(44, 28 / this.camZoom)) {
          this.ship2D.targetX = tb.x;
          this.ship2D.targetY = tb.y;
          this.followShip2D = true;
          this.openInspectTradeBeacon(tb);
          return;
        }
      }
    }

    // Check if clicked on the floating harvestable PGT Token near Outpost Hub (0, 0) (highest priority)
    if (window.polySpace && window.polySpace._radarPgtCoinSpawned && window.polySpace._radarPgtTokenNormalized) {
      const { angle, dist } = window.polySpace._radarPgtTokenNormalized;
      const tokX = Math.cos(angle) * dist;
      const tokY = Math.sin(angle) * dist + Math.sin(Date.now() / 320) * 3.5;
      if (Math.hypot(world.x - tokX, world.y - tokY) <= Math.max(26, 26 / this.camZoom)) {
        if (typeof window.polySpace.handleRadarCoinClick === 'function') {
          window.polySpace.handleRadarCoinClick();
        } else if (typeof window.polySpace.claimRadarPgtHarvest === 'function') {
          window.polySpace.claimRadarPgtHarvest(false);
        }
        return;
      }
    }

    // Check if clicked on our own Flagship (opens full PolySpace Stats modal; alternates cleanly if parked over an object)
    const dOwnShip = Math.hypot(world.x - this.ship2D.x, world.y - this.ship2D.y);
    if (dOwnShip <= Math.max(30, 24 / this.camZoom)) {
      const hasObjUnder = this._hasInteractiveObjectAt(world.x, world.y);
      if (hasObjUnder) {
        this._ownShipOverlapPreferObject = !this._ownShipOverlapPreferObject;
      } else {
        this._ownShipOverlapPreferObject = false;
      }
      if (!hasObjUnder || !this._ownShipOverlapPreferObject) {
        this.openMyShipStatsModal();
        return;
      }
    }

    // Check if clicked near another Player Ship (for Trade or Tactical Duel)
    let clickedPilot = null;
    if (this.otherPilots) {
      for (const pl of this.otherPilots) {
        const d = Math.hypot(world.x - pl.x, world.y - pl.y);
        if (d <= Math.max(42, 26 / this.camZoom)) {
          clickedPilot = pl;
          break;
        }
      }
    }
    if (clickedPilot) {
      const hasObjUnder = this._hasInteractiveObjectAt(world.x, world.y);
      if (hasObjUnder) {
        this._overlapClickPreferObject = !this._overlapClickPreferObject;
      } else {
        this._overlapClickPreferObject = false;
      }
      if (!hasObjUnder || !this._overlapClickPreferObject) {
        this.ship2D.targetX = Math.round(clickedPilot.x);
        this.ship2D.targetY = Math.round(clickedPilot.y);
        this.followShip2D = true;
        this.showPilotHailCard(clickedPilot);
        return;
      }
    }

    // Check if clicked on Bazaar Moon (All Player Trades) or Forge Prime (Ore Refinery Planet)
    if (this.tradeHub) {
      const moon = this.getTradeMoonPos();
      if (Math.hypot(world.x - moon.x, world.y - moon.y) <= Math.max(this.tradeHub.moonRadius + 18, 42 / this.camZoom)) {
        this.openMoonMarketModal();
        return;
      }
      if (Math.hypot(world.x - this.tradeHub.x, world.y - this.tradeHub.y) <= Math.max(this.tradeHub.planetRadius + 18, 48 / this.camZoom)) {
        this.openRefineryModal();
        return;
      }
    }

    // Check if clicked on Aegis Shipyard (Hangar & Defense Upgrade Station Planet)
    if (this.hangarStation) {
      if (Math.hypot(world.x - this.hangarStation.x, world.y - this.hangarStation.y) <= Math.max(this.hangarStation.planetRadius + 18, 48 / this.camZoom)) {
        this.openHangarStationModal();
        return;
      }
    }

    // Check if clicked on Vanguard Relay (Deep-Space Operations & Outpost Hub)
    if (this.opsHub) {
      if (Math.hypot(world.x - this.opsHub.x, world.y - this.opsHub.y) <= Math.max(this.opsHub.radius + 18, 48 / this.camZoom)) {
        this.openOpsHubModal();
        return;
      }
    }

    // Check if clicked on Terra Command (Home Planet — Stats & Enemy Ship Codex)
    if (this.homePlanet) {
      if (Math.hypot(world.x - this.homePlanet.x, world.y - this.homePlanet.y) <= Math.max(this.homePlanet.planetRadius + 18, 48 / this.camZoom)) {
        this.openMyShipStatsModal('stats');
        return;
      }
    }

    // Check if clicked on Vault Citadel (Staking Station — PGT & Ore Staking)
    if (this.stakingStation) {
      if (Math.hypot(world.x - this.stakingStation.x, world.y - this.stakingStation.y) <= Math.max(this.stakingStation.planetRadius + 18, 48 / this.camZoom)) {
        this.openStakingStationModal();
        return;
      }
    }

    // Check if clicked on Colosseum Prime (Open Duel Arena — 24h Equalized PvP Challenges)
    if (this.duelArena) {
      if (Math.hypot(world.x - this.duelArena.x, world.y - this.duelArena.y) <= Math.max(this.duelArena.planetRadius + 18, 48 / this.camZoom)) {
        this.openDuelArenaModal();
        return;
      }
    }

    // Check if clicked on Starforge Prime (Starship Mint 1x/5x/10x, Burn & Celestial Fusion)
    if (this.starforgeStation) {
      if (Math.hypot(world.x - this.starforgeStation.x, world.y - this.starforgeStation.y) <= Math.max(this.starforgeStation.planetRadius + 18, 48 / this.camZoom)) {
        this.openStarforgeModal();
        return;
      }
    }

    // Check if clicked on the Weekly Black Hole Rift
    if (this.weeklyBlackHole) {
      const bh = this.weeklyBlackHole;
      if (Math.hypot(world.x - bh.x, world.y - bh.y) <= Math.max(bh.radius + 24, 54 / this.camZoom)) {
        const dShip = Math.hypot(this.ship2D.x - bh.x, this.ship2D.y - bh.y);
        if (dShip > bh.radius + 170) {
          const ang = Math.atan2(this.ship2D.y - bh.y, this.ship2D.x - bh.x);
          this.ship2D.targetX = Math.round(bh.x + Math.cos(ang) * (bh.radius + 135));
          this.ship2D.targetY = Math.round(bh.y + Math.sin(ang) * (bh.radius + 135));
          this.followShip2D = true;
        }
        this.openWeeklyBlackHoleModal();
        return;
      }
    }

    // Check if clicked on an orbiting Fleet Claim Pod, a Mining Destination Planet, or the (0,0) Fleet Command Hub
    if (this.handleMiningFleetClick(world.x, world.y)) {
      return;
    }

    // Check if clicked on the Quantum Leviathan World Boss at (3000, 3000)
    if (this.worldBoss) {
      const wb = this.worldBoss;
      const bRad = this._getBossRadius();
      const dBoss = Math.hypot(world.x - wb.x, world.y - wb.y);
      if (dBoss <= Math.max(bRad + 26, 56 / this.camZoom)) {
        const dShip = Math.hypot(this.ship2D.x - wb.x, this.ship2D.y - wb.y);
        const orbitDist = bRad + 145;
        if (dShip > orbitDist + 40) {
          const ang = Math.atan2(this.ship2D.y - wb.y, this.ship2D.x - wb.x);
          this.ship2D.targetX = Math.round(wb.x + Math.cos(ang) * orbitDist);
          this.ship2D.targetY = Math.round(wb.y + Math.sin(ang) * orbitDist);
          this.followShip2D = true;
        }
        this.showWorldBossCard();
        return;
      }
    }

    // Check if clicked near one of the 50 Solar Systems
    let clickedSys = null;
    for (const sys of this.solarSystems) {
      const d = Math.hypot(world.x - sys.x, world.y - sys.y);
      if (d <= Math.max(sys.radius + 14, 28 / this.camZoom)) {
        clickedSys = sys;
        break;
      }
    }

    if (clickedSys) {
      this.ship2D.targetX = clickedSys.x;
      this.ship2D.targetY = clickedSys.y;
      this.selectedSystemId = clickedSys.id;
      this.followShip2D = true;
      this.showSystemBriefing(clickedSys);
    } else {
      const clamped = this.clampGalaxyPos(Math.round(world.x), Math.round(world.y), this.ship2D.x, this.ship2D.y);
      this.ship2D.targetX = clamped.x;
      this.ship2D.targetY = clamped.y;
      this.followShip2D = true;
    }
  }

  _hasInteractiveObjectAt(wx, wy) {
    const z = this.camZoom || 1;
    if (this.tradeHub) {
      const moon = this.getTradeMoonPos();
      if (Math.hypot(wx - moon.x, wy - moon.y) <= Math.max(this.tradeHub.moonRadius + 18, 42 / z)) return true;
      if (Math.hypot(wx - this.tradeHub.x, wy - this.tradeHub.y) <= Math.max(this.tradeHub.planetRadius + 18, 48 / z)) return true;
    }
    if (this.hangarStation && Math.hypot(wx - this.hangarStation.x, wy - this.hangarStation.y) <= Math.max(this.hangarStation.planetRadius + 18, 48 / z)) return true;
    if (this.opsHub && Math.hypot(wx - this.opsHub.x, wy - this.opsHub.y) <= Math.max(this.opsHub.radius + 18, 48 / z)) return true;
    if (this.homePlanet && Math.hypot(wx - this.homePlanet.x, wy - this.homePlanet.y) <= Math.max(this.homePlanet.planetRadius + 18, 48 / z)) return true;
    if (this.stakingStation && Math.hypot(wx - this.stakingStation.x, wy - this.stakingStation.y) <= Math.max(this.stakingStation.planetRadius + 18, 48 / z)) return true;
    if (this.duelArena && Math.hypot(wx - this.duelArena.x, wy - this.duelArena.y) <= Math.max(this.duelArena.planetRadius + 18, 48 / z)) return true;
    if (this.starforgeStation && Math.hypot(wx - this.starforgeStation.x, wy - this.starforgeStation.y) <= Math.max(this.starforgeStation.planetRadius + 18, 48 / z)) return true;
    if (this.weeklyBlackHole && Math.hypot(wx - this.weeklyBlackHole.x, wy - this.weeklyBlackHole.y) <= Math.max(this.weeklyBlackHole.radius + 24, 54 / z)) return true;
    if (Math.hypot(wx, wy) <= Math.max(58, 44 / z)) return true;
    if (this.miningPlanets) {
      for (const p of this.miningPlanets) {
        if (Math.hypot(wx - p.x, wy - p.y) <= Math.max(p.radius + 18, 28 / z)) return true;
      }
    }
    if (this.worldBoss && Math.hypot(wx - this.worldBoss.x, wy - this.worldBoss.y) <= Math.max(this._getBossRadius() + 26, 56 / z)) return true;
    if (this.solarSystems) {
      for (const sys of this.solarSystems) {
        if (Math.hypot(wx - sys.x, wy - sys.y) <= Math.max(sys.radius + 14, 28 / z)) return true;
      }
    }
    return false;
  }

  showSystemBriefing(sys) {
    const hail = document.getElementById('pilot-hail-card');
    if (hail) hail.style.display = 'none';
    const bossCard = document.getElementById('boss-raid-card');
    if (bossCard) bossCard.style.display = 'none';
    const card = document.getElementById('system-briefing-card');
    if (!card) return;
    card.style.display = 'block';
    document.getElementById('brief-sys-title').innerText = `${sys.id === 50 ? '👑' : '☀️'} #${sys.id} ${sys.name}`;
    const avgGear = (this.shieldLevel + this.turretLevel) / 2;
    const reqAvg = Math.max(1, sys.level - 5);
    const avgLabel = Number.isInteger(avgGear) ? String(avgGear) : avgGear.toFixed(1);
    const isLocked = avgGear < reqAvg;
    const isHard = !isLocked && sys.level > avgGear + 2;
    const lvlEl = document.getElementById('brief-sys-lvl');
    if (isLocked) {
      lvlEl.innerText = `🔒 Req Avg ${reqAvg}`;
      lvlEl.title = `Requires Avg Level ${reqAvg} Quantum Shield & Plasma Turrets (Yours: ${avgLabel})`;
      lvlEl.style.color = '#ff4d79';
      lvlEl.style.borderColor = '#ff0055';
    } else {
      lvlEl.innerText = `Lvl ${sys.level}${isHard ? ' ⚠️' : ''}`;
      lvlEl.title = `Your Avg Combat Gear: Lvl ${avgLabel} (Can engage up to +5 levels above avg)`;
      lvlEl.style.color = isHard ? '#f59e0b' : '#00ff88';
      lvlEl.style.borderColor = isHard ? '#f59e0b' : '#00ff88';
    }

    const engageBtn = document.getElementById('btn-engage-system');
    if (engageBtn) {
      engageBtn.style.opacity = isLocked ? '0.6' : '1';
      engageBtn.innerText = isLocked ? `🔒 AVG ${reqAvg}` : '⚔️ LAUNCH';
      engageBtn.title = isLocked
        ? `Upgrade Quantum Shield & Plasma Turrets to Avg Level ${reqAvg} (yours: ${avgLabel})`
        : `Launch 3D Battle in System #${sys.id}`;
    }

    const alreadyCleared = this.clearedSystems.has(sys.id);
    const killRate = sys.level >= 26 ? 2 : 1;
    document.getElementById('brief-sys-desc').innerText = alreadyCleared
      ? `✅ +${killRate} PGT/kill`
      : `+${sys.rewardPgt.toLocaleString()} PGT${sys.hasNft ? ' + 👑 NFT' : ''}`;
  }

  flyToSystem(id) {
    const sys = this.solarSystems.find(s => s.id === id);
    if (!sys) return;
    if (this.mode !== 'galaxy') this.switchMode('galaxy');
    this.selectedSystemId = sys.id;
    this.ship2D.targetX = sys.x;
    this.ship2D.targetY = sys.y;
    this.followShip2D = true;
    this.showSystemBriefing(sys);
    this.showToast(`🧭 Autopilot engaged to System #${sys.id}: ${sys.name} (X: ${sys.x}, Y: ${sys.y})`);
  }

  // --------------------------------------------------------------------------
  // 3B. PHASE 3: HIDDEN COORDINATE GIFTS + NW CORNER BREACH EASTER EGG
  // --------------------------------------------------------------------------
  clampGalaxyPos(nx, ny, curX, curY) {
    const B = this.galaxyBound || 10000;
    const VB = this.voidBound || 12200;
    const cx = typeof curX === 'number' ? curX : this.ship2D.x;
    const cy = typeof curY === 'number' ? curY : this.ship2D.y;
    // Secret Northwest Corner Breach: ships inside the NW corner (x <= -9720 && y <= -9720)
    // or already outside the ±10,000 rim can slip into Deep Void Space (-12,200 .. -9,600)
    const alreadyInVoid = cx < -B || cy < -B;
    const atNwBreach = (cx <= -9720 && cy <= -9720) && (nx <= -9650 && ny <= -9650);
    if (alreadyInVoid || atNwBreach) {
      // Inside Deep Void Space: allow movement in the NW void quadrant and re-entry through the breach
      const clampedX = Math.max(-VB, Math.min(B, nx));
      const clampedY = Math.max(-VB, Math.min(B, ny));
      // Prevent clipping back across the solid rim far from the NW corner
      if ((clampedX < -B || clampedY < -B) && !(clampedX <= -9600 && clampedY <= -9600)) {
        return {
          x: Math.max(-B, Math.min(B, clampedX)),
          y: Math.max(-B, Math.min(B, clampedY))
        };
      }
      return { x: clampedX, y: clampedY };
    }
    return {
      x: Math.max(-B, Math.min(B, nx)),
      y: Math.max(-B, Math.min(B, ny))
    };
  }

  _normalizeGiftEntry(item, claimedOverride = null) {
    if (!item || !item.id) return null;
    const isEgg = !!(item.is_easter_egg || item.isEasterEgg);
    const label = item.name || item.title || 'Galactic Cache';
    const claimed = claimedOverride !== null ? Boolean(claimedOverride) : Boolean(item.claimed);
    return {
      id: item.id,
      x: Number(item.x),
      y: Number(item.y),
      name: label,
      title: label,
      reward_pgt: Number(item.reward_pgt || (isEgg ? 1000 : 100)),
      is_easter_egg: isEgg,
      isEasterEgg: isEgg,
      claimed,
      claimed_at: item.claimed_at || null
    };
  }

  _mergeClaimedGifts(claimedList) {
    if (!Array.isArray(claimedList) || claimedList.length === 0) return;
    for (const raw of claimedList) {
      const normalized = this._normalizeGiftEntry(raw, true);
      if (!normalized) continue;
      const existing = this.hiddenGifts.find(g => g.id === normalized.id);
      if (existing) {
        existing.x = normalized.x;
        existing.y = normalized.y;
        existing.name = normalized.name;
        existing.title = normalized.title;
        existing.reward_pgt = normalized.reward_pgt;
        existing.is_easter_egg = normalized.is_easter_egg;
        existing.isEasterEgg = normalized.isEasterEgg;
        existing.claimed = true;
        existing.claimed_at = normalized.claimed_at || existing.claimed_at;
      } else {
        this.hiddenGifts.push(normalized);
      }
    }
    const stdClaimed = this.hiddenGifts.filter(g => g.claimed && !g.isEasterEgg && !g.is_easter_egg).length;
    if (stdClaimed > (this.giftClaimedCount ?? 0)) {
      this.giftClaimedCount = stdClaimed;
    }
    const total = this.giftTotalStandard ?? 10;
    this.giftRemainingCount = Math.max(0, total - (this.giftClaimedCount ?? 0));
  }

  _getGiftScanTheme(heat) {
    const radii = this.giftScanRadii || { lock: 260, hot: 1150, warm: 2900 };
    if (heat === 'locked') {
      return {
        stroke: '#fbbf24',
        strokeRgb: '251, 191, 36',
        fill: 'rgba(251, 191, 36, 0.08)',
        radius: radii.lock || 260,
        label: `🎁 SIGNAL LOCKED — ${radii.lock || 260}u`
      };
    }
    if (heat === 'hot') {
      return {
        stroke: '#ff4d79',
        strokeRgb: '255, 77, 121',
        fill: 'rgba(255, 77, 121, 0.065)',
        radius: radii.hot || 1150,
        label: `🔥 HOT SIGNAL — CACHE WITHIN ${(radii.hot || 1150).toLocaleString()}u`
      };
    }
    if (heat === 'warm') {
      return {
        stroke: '#f59e0b',
        strokeRgb: '245, 158, 11',
        fill: 'rgba(245, 158, 11, 0.045)',
        radius: radii.warm || 2900,
        label: `📡 WARM SIGNAL — CACHE WITHIN ${(radii.warm || 2900).toLocaleString()}u`
      };
    }
    return {
      stroke: '#38bdf8',
      strokeRgb: '56, 189, 248',
      fill: 'rgba(56, 189, 248, 0.018)',
      radius: radii.warm || 2900,
      label: `❄️ COLD — NO CACHE WITHIN ${(radii.warm || 2900).toLocaleString()}u`
    };
  }

  drawGiftScannerOverlay2D(ctx, zoom) {
    const z = Math.max(0.04, zoom || this.camZoom || 1);
    const now = Date.now();
    const remaining = (this._giftScanOverlayUntil || 0) - now;
    if (remaining <= 0 && !this._giftScanPulse) {
      if (this.giftScanHistory && this.giftScanHistory.length > 0) {
        this.giftScanHistory = [];
      }
      if (this.lastGiftScan) {
        this.lastGiftScan = null;
      }
      return;
    }
    const fade = remaining > 0 ? Math.min(1, remaining / 3000) : 0;
    const radii = this.giftScanRadii || { lock: 260, hot: 1150, warm: 2900 };
    const history = Array.isArray(this.giftScanHistory) ? this.giftScanHistory : [];

    // 1. Historical & Active Deep-Space Scanner Ping Rings (visual triangulation!)
    if (fade > 0) {
      for (let i = 0; i < history.length; i++) {
        const entry = history[i];
        if (!entry || !entry.radius) continue;
        const isLatest = i === history.length - 1;
        const theme = this._getGiftScanTheme(entry.heat);
        const alpha = (isLatest ? 0.82 : (i === history.length - 2 ? 0.34 : 0.20));

        ctx.save();
        ctx.globalAlpha = fade;
        if (isLatest) {
          ctx.fillStyle = theme.fill;
          ctx.beginPath();
          ctx.arc(entry.x, entry.y, entry.radius, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.strokeStyle = `rgba(${theme.strokeRgb}, ${alpha})`;
        ctx.lineWidth = (isLatest ? 2.2 : 1.4) / z;
        const dashUnit = Math.max(10, 14 / z);
        ctx.setLineDash(isLatest ? [dashUnit, dashUnit * 0.65] : [dashUnit * 0.7, dashUnit * 0.9]);
        if (isLatest) {
          ctx.lineDashOffset = -(now * 0.025) / z;
        }
        ctx.beginPath();
        ctx.arc(entry.x, entry.y, entry.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Origin crosshair marker so triangulation center is always clear
        const crossSz = Math.max(8, 10 / z);
        ctx.strokeStyle = `rgba(${theme.strokeRgb}, ${isLatest ? 0.7 : 0.35})`;
        ctx.lineWidth = 1.3 / z;
        ctx.beginPath();
        ctx.moveTo(entry.x - crossSz, entry.y); ctx.lineTo(entry.x + crossSz, entry.y);
        ctx.moveTo(entry.x, entry.y - crossSz); ctx.lineTo(entry.x, entry.y + crossSz);
        ctx.stroke();

        if (isLatest) {
          // Subtle inner 260u lock-range reference if signal is hot
          if (entry.heat === 'hot' && radii.lock < entry.radius) {
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.22)';
            ctx.lineWidth = 1.1 / z;
            ctx.setLineDash([5 / z, 7 / z]);
            ctx.beginPath();
            ctx.arc(entry.x, entry.y, radii.lock, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Zoom-adaptive pill label anchored cleanly above the top edge of the ring
          const fontSize = Math.max(10, Math.round(11 / z));
          const labelY = entry.y - entry.radius - Math.max(14, 14 / z);
          ctx.font = `800 ${fontSize}px sans-serif`;
          const textW = ctx.measureText(theme.label).width;
          const padX = Math.max(8, 8 / z);
          const padY = Math.max(4, 4 / z);
          const boxW = textW + padX * 2;
          const boxH = fontSize + padY * 2;

          ctx.fillStyle = 'rgba(6, 12, 28, 0.88)';
          ctx.strokeStyle = `rgba(${theme.strokeRgb}, 0.75)`;
          ctx.lineWidth = 1.2 / z;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(entry.x - boxW / 2, labelY - boxH / 2, boxW, boxH, Math.max(5, 5 / z));
          else ctx.rect(entry.x - boxW / 2, labelY - boxH / 2, boxW, boxH);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = theme.stroke;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(theme.label, entry.x, labelY + 0.5 / z);
        }
        ctx.restore();
      }
    }

    // 2. Expanding Sonar Pulse Animation on Manual Ping
    if (this._giftScanPulse) {
      const elapsed = now - this._giftScanPulse.startAt;
      const dur = this._giftScanPulse.duration || 1100;
      if (elapsed >= dur) {
        this._giftScanPulse = null;
      } else {
        const p = Math.max(0, Math.min(1, elapsed / dur));
        const eased = 1 - Math.pow(1 - p, 3);
        const pulseR = Math.max(20, this._giftScanPulse.maxRadius * eased);
        const theme = this._getGiftScanTheme(this._giftScanPulse.heat);
        ctx.save();
        ctx.strokeStyle = `rgba(${theme.strokeRgb}, ${(1 - p) * 0.75})`;
        ctx.lineWidth = Math.max(1.5, (3.2 * (1 - p)) / z);
        ctx.beginPath();
        ctx.arc(this._giftScanPulse.x, this._giftScanPulse.y, pulseR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. Live Ship Discovery / Lock-On Radius Ring (only visible while scanner overlay is active)
    if (fade > 0 && this.ship2D) {
      const curTheme = this._getGiftScanTheme(this.giftHint || this.giftScanHeat || 'cold');
      const shipRingAlpha = (this.giftHint === 'hot' || this.giftHint === 'locked') ? 0.42 : (this.giftHint === 'warm' ? 0.28 : 0.18);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.strokeStyle = `rgba(${curTheme.strokeRgb}, ${shipRingAlpha})`;
      ctx.lineWidth = 1.3 / z;
      ctx.setLineDash([4 / z, 5 / z]);
      ctx.beginPath();
      ctx.arc(this.ship2D.x, this.ship2D.y, radii.lock || 260, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  drawHiddenGifts2D(ctx, zoom) {
    if (!Array.isArray(this.hiddenGifts) || this.hiddenGifts.length === 0) return;
    const z = Math.max(0.04, zoom || this.camZoom || 1);
    const now = Date.now();
    const scale = Math.max(0.85, 1.05 / Math.sqrt(z));

    for (const g of this.hiddenGifts) {
      if (!g || !Number.isFinite(Number(g.x)) || !Number.isFinite(Number(g.y))) continue;
      const isEgg = !!(g.isEasterEgg || g.is_easter_egg);
      const label = g.name || g.title || 'Galactic Cache';

      ctx.save();
      if (g.claimed) {
        // Discovered / Claimed Cache: always visible across the entire map!
        const r = (isEgg ? 16 : 13) * scale;
        ctx.fillStyle = isEgg ? 'rgba(168, 85, 247, 0.22)' : 'rgba(16, 185, 129, 0.20)';
        ctx.strokeStyle = isEgg ? '#c084fc' : '#34d399';
        ctx.lineWidth = 1.8 / z;
        ctx.beginPath();
        ctx.arc(g.x, g.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = `${Math.round(12 * scale)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isEgg ? '👑' : '✅', g.x, g.y + 0.5);

        if (z >= 0.14) {
          const fontSize = Math.max(9, Math.round(10 * scale));
          ctx.font = `700 ${fontSize}px sans-serif`;
          ctx.fillStyle = isEgg ? '#e9d5ff' : '#6ee7b7';
          ctx.textBaseline = 'alphabetic';
          const rewardTag = z >= 0.28 && g.reward_pgt ? ` (+${Math.round(g.reward_pgt)} PGT)` : '';
          ctx.fillText(`✅ ${label}${rewardTag}`, g.x, g.y - r - 6 * scale);
        }
      } else {
        // Revealed Unclaimed Cache (within lock range during session)
        const pulse = Math.sin(now / 180) * 3;
        const r = ((isEgg ? 22 : 17) + pulse) * scale;
        ctx.strokeStyle = isEgg ? '#c084fc' : '#ffd700';
        ctx.fillStyle = isEgg ? 'rgba(192, 132, 252, 0.32)' : 'rgba(255, 215, 0, 0.28)';
        ctx.lineWidth = (isEgg ? 2.8 : 2.2) / z;
        ctx.beginPath();
        ctx.arc(g.x, g.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = `${Math.round(15 * scale)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isEgg ? '👑' : '🎁', g.x, g.y + 1);

        ctx.font = `bold ${Math.max(10, Math.round(11 * scale))}px sans-serif`;
        ctx.fillStyle = isEgg ? '#fde047' : '#ffd700';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(`${isEgg ? '👑' : '🎁'} ${label} — CLICK TO CLAIM!`, g.x, g.y - r - 7 * scale);
      }
      ctx.restore();
    }
  }

  _updateGiftScanBadge(heat, claimedCount, totalStandard) {
    const badge = document.getElementById('gift-scan-badge');
    const btn = document.getElementById('btn-gift-scan');
    if (!badge) return;
    const claimed = typeof claimedCount === 'number' ? claimedCount : (this.giftClaimedCount ?? 0);
    const total = typeof totalStandard === 'number' ? totalStandard : (this.giftTotalStandard ?? 10);
    const progress = `${claimed}/${total}`;
    const radii = this.giftScanRadii || { lock: 260, hot: 1150, warm: 2900 };
    if (heat === 'locked') {
      badge.style.display = 'inline-flex';
      badge.style.color = '#fbbf24';
      badge.innerText = `🎁 FOUND!`;
    } else if (heat === 'hot') {
      badge.style.display = 'inline-flex';
      badge.style.color = '#ff4d79';
      badge.innerText = `🔥 HOT ${progress}`;
    } else if (heat === 'warm') {
      badge.style.display = 'inline-flex';
      badge.style.color = '#f59e0b';
      badge.innerText = `WARM ${progress}`;
    } else {
      badge.style.display = 'inline-flex';
      badge.style.color = '#67e8f9';
      badge.innerText = `❄️ ${progress}`;
    }
    if (btn) {
      const statusLine = heat === 'locked'
        ? `Current: 🎁 SIGNAL LOCKED within ${radii.lock}u`
        : (heat === 'hot'
          ? `Current: 🔥 HOT within ${radii.hot.toLocaleString()}u`
          : (heat === 'warm'
            ? `Current: 📡 WARM within ${radii.warm.toLocaleString()}u`
            : `Current: ❄️ COLD (clear within ${radii.warm.toLocaleString()}u)`));
      btn.title = `Deep-Space Cache Scanner (${progress} Discovered)\n${statusLine}\n• ❄️ COLD: >${radii.warm.toLocaleString()}u away\n• 📡 WARM: within ${radii.warm.toLocaleString()}u ring\n• 🔥 HOT: within ${radii.hot.toLocaleString()}u ring\n• 🎁 LOCKED: within ${radii.lock}u ring (reveals on map!)\nDiscovered caches remain visible with ✅ on map & radar.`;
    }
  }

  async scanForGalacticGifts(isManual = false) {
    if (this._giftScanInFlight) return;
    const { sb, pid } = this._getSupabaseAndPlayerId();
    if (!sb || !pid) {
      if (isManual) this.showToast('⚠️ Sign in to scan for Galactic Caches!');
      return;
    }
    const now = Date.now();
    if (isManual && now - this._lastGiftPingAt < 1600) {
      if (Array.isArray(this.giftScanHistory) && this.giftScanHistory.length > 0) {
        this._giftScanOverlayUntil = now + 25000;
      }
      const wait = Math.ceil((1600 - (now - this._lastGiftPingAt)) / 1000);
      this.showToast(`📡 Deep-Space Scanner recharging (${wait}s)...`);
      return;
    }

    if (!(await this._hasAuthenticatedSession(sb, pid))) {
      if (isManual) this.showToast('⚠️ Connect your account to scan for Galactic Caches.');
      return;
    }

    const pingX = Math.round(this.ship2D.x);
    const pingY = Math.round(this.ship2D.y);
    this._giftScanInFlight = true;
    this._lastGiftPingAt = Date.now();
    this._lastGiftPingX = pingX;
    this._lastGiftPingY = pingY;

    const badge = document.getElementById('gift-scan-badge');
    const prevBadgeText = badge ? badge.innerText : '';
    if (badge && isManual) badge.innerText = 'SCAN...';

    try {
      const { data, error } = await sb.rpc('ping_galactic_coordinates', {
        p_player_id: pid,
        p_x: pingX,
        p_y: pingY
      });
      if (error) {
        if (badge && isManual) badge.innerText = prevBadgeText || '❄️ 0/10';
        if (isManual) this.showToast('⚠️ Scanner offline: ' + (error.message || 'RPC error'));
        return;
      }
      if (!data || data.success === false) {
        if (badge && isManual) badge.innerText = prevBadgeText || '❄️ 0/10';
        if (isManual) this.showToast('⚠️ ' + (data?.error || 'Scanner error'));
        return;
      }
      if (data.rate_limited) {
        if (badge && isManual) badge.innerText = prevBadgeText || '❄️ 0/10';
        if (isManual) this.showToast('📡 Scanner cooling down — try again in 2s.');
        return;
      }

      if (typeof data.lock_radius === 'number' || typeof data.hot_radius === 'number' || typeof data.warm_radius === 'number') {
        this.giftScanRadii = {
          lock: Number(data.lock_radius || 260),
          hot: Number(data.hot_radius || 1150),
          warm: Number(data.warm_radius || 2900)
        };
      }

      if (Array.isArray(data.claimed_gifts)) {
        this._mergeClaimedGifts(data.claimed_gifts);
      }

      const claimedCount = typeof data.claimed_count === 'number' ? data.claimed_count : (this.giftClaimedCount ?? 0);
      const totalStandard = typeof data.total_standard === 'number' ? data.total_standard : (this.giftTotalStandard ?? 10);
      this.giftClaimedCount = claimedCount;
      this.giftTotalStandard = totalStandard;
      this.giftRemainingCount = Math.max(0, totalStandard - claimedCount);
      const heat = data.heat || 'cold';
      this.giftScanHeat = heat;
      this.giftHint = heat;

      if (isManual) {
        const theme = this._getGiftScanTheme(heat);
        const scanEntry = {
          x: pingX,
          y: pingY,
          heat,
          radius: theme.radius,
          at: Date.now()
        };
        this.lastGiftScan = scanEntry;
        this._giftScanOverlayUntil = Date.now() + 25000;
        this._giftScanPulse = {
          x: pingX,
          y: pingY,
          maxRadius: theme.radius,
          heat,
          startAt: Date.now(),
          duration: 1100
        };
        if (!Array.isArray(this.giftScanHistory)) this.giftScanHistory = [];
        const prevEntry = this.giftScanHistory[this.giftScanHistory.length - 1];
        if (prevEntry && Math.hypot(prevEntry.x - pingX, prevEntry.y - pingY) < 40) {
          this.giftScanHistory[this.giftScanHistory.length - 1] = scanEntry;
        } else {
          this.giftScanHistory.push(scanEntry);
          if (this.giftScanHistory.length > 3) this.giftScanHistory.shift();
        }
      }

      let newlyRevealed = null;
      if (data.locked_gift && data.locked_gift.id) {
        const normalized = this._normalizeGiftEntry(data.locked_gift, false);
        if (normalized) {
          const existing = this.hiddenGifts.find(g => g.id === normalized.id);
          if (existing) {
            existing.name = normalized.name;
            existing.title = normalized.title;
            existing.is_easter_egg = normalized.is_easter_egg;
            existing.isEasterEgg = normalized.isEasterEgg;
          } else {
            newlyRevealed = normalized;
            this.hiddenGifts.push(newlyRevealed);
          }
        }
      }

      this._updateGiftScanBadge(heat, claimedCount, totalStandard);

      if (newlyRevealed) {
        if (newlyRevealed.is_easter_egg) {
          this.showToast(`👑 ANOMALY LOCKED! ${newlyRevealed.title} detected — click the 👑 cache to claim +1,000 PGT!`);
        } else {
          this.showToast(`🎁 SIGNAL LOCKED! ${newlyRevealed.title} revealed on map — click the 🎁 to claim!`);
        }
      } else if (isManual) {
        const radii = this.giftScanRadii || { lock: 260, hot: 1150, warm: 2900 };
        if (heat === 'locked') {
          this.showToast(`🎁 Hidden Cache locked within ${radii.lock}u! Click the glowing 🎁 on the map to claim.`);
        } else if (heat === 'hot') {
          this.showToast(`🔥 HOT SIGNAL! Search inside the red ${radii.hot.toLocaleString()}u circle around (${pingX}, ${pingY})!`);
        } else if (heat === 'warm') {
          this.showToast(`📡 WARM SIGNAL! Search inside the amber ${radii.warm.toLocaleString()}u circle around (${pingX}, ${pingY})!`);
        } else {
          this.showToast(`❄️ Cold sector — no cache inside the ${radii.warm.toLocaleString()}u ring (${this.giftRemainingCount} of ${totalStandard} remaining).`);
        }
      }
    } catch (err) {
      console.warn('[PolySpaceGalaxy] scanForGalacticGifts error:', err);
      if (badge && isManual) badge.innerText = prevBadgeText || '❄️ 0/10';
      if (isManual) this.showToast('⚠️ Scanner interference — please retry.');
    } finally {
      this._giftScanInFlight = false;
    }
  }

  async claimGalacticGift(g) {
    if (!g || g.claimed || this._giftClaimInFlight) return;
    const { sb, pid } = this._getSupabaseAndPlayerId();
    if (!sb || !pid) {
      this.showToast('⚠️ Sign in to claim Galactic Caches!');
      return;
    }
    this._giftClaimInFlight = true;
    try {
      const { data, error } = await sb.rpc('claim_polyspace_coordinate_gift', {
        p_player_id: pid,
        p_gift_id: g.id,
        p_x: Math.round(this.ship2D.x),
        p_y: Math.round(this.ship2D.y)
      });
      if (error) {
        this.showToast('⚠️ Claim failed: ' + (error.message || 'Server error'));
        return;
      }
      if (!data || (!data.success && !data.ok)) {
        const msg = data?.error || 'Unable to claim cache.';
        if (msg.toLowerCase().includes('already claimed')) g.claimed = true;
        this.showToast(`⚠️ ${msg}`);
        return;
      }
      g.claimed = true;
      const reward = Number(data.reward_pgt || g.reward_pgt || 0);
      const giftName = data.gift_name || g.name || g.title || 'HIDDEN CACHE';
      g.reward_pgt = reward;
      g.name = giftName;
      g.title = giftName;
      g.claimed_at = new Date().toISOString();
      this.giftScanHistory = [];
      this.lastGiftScan = null;
      this._giftScanOverlayUntil = 0;
      if (!g.is_easter_egg && !g.isEasterEgg) {
        this.giftClaimedCount = (this.giftClaimedCount ?? 0) + 1;
        const total = this.giftTotalStandard ?? 10;
        this.giftRemainingCount = Math.max(0, total - this.giftClaimedCount);
        this._updateGiftScanBadge('cold', this.giftClaimedCount, total);
      }
      setTimeout(() => { if (!this.paused) this.scanForGalacticGifts(false); }, 1700);
      if (typeof data.new_balance === 'number') {
        if (window.appState && window.appState.state) {
          window.appState.state.balance_pgt = data.new_balance;
          window.appState.state.balancePgt = data.new_balance;
        }
        if (window.PolyState) {
          window.PolyState.balancePgt = data.new_balance;
          window.PolyState.balance_pgt = data.new_balance;
        }
        if (typeof window.updateHeaderBalance === 'function') window.updateHeaderBalance();
      }
      if (typeof this._updateGalaxyPgtHud === 'function') {
        this._updateGalaxyPgtHud();
      }
      const stName = ((window.appState && window.appState.state && window.appState.state.username) || (pid ? pid.slice(0, 8) : 'Pilot'));
      if (g.is_easter_egg || data.is_easter_egg) {
        this.showToast(`👑 BEYOND-THE-RIM VAULT UNLOCKED! +${reward.toLocaleString()} PGT credited!`, 6000);
        this.broadcastGalaxyActivity('gift', `👑 ${stName} unlocked a Beyond-the-Rim Vault (+${reward.toLocaleString()} PGT)!`, { x: g.x, y: g.y }, '#ffd700');
      } else {
        this.showToast(`🎁 ${giftName} CLAIMED! +${reward.toLocaleString()} PGT credited!`, 4500);
        this.broadcastGalaxyActivity('gift', `🎁 ${stName} found ${giftName} (+${reward.toLocaleString()} PGT)`, { x: g.x, y: g.y }, '#fde047');
      }
    } catch (err) {
      console.warn('[PolySpaceGalaxy] claimGalacticGift error:', err);
      this.showToast('⚠️ Claim request failed — please retry.');
    } finally {
      this._giftClaimInFlight = false;
    }
  }

  flyToGiftHint() {
    this.scanForGalacticGifts(true);
  }

  flyToInputCoords() {
    const gx = parseInt(document.getElementById('input-gx').value, 10);
    const gy = parseInt(document.getElementById('input-gy').value, 10);
    const B = this.galaxyBound;
    if (isNaN(gx) || isNaN(gy)) {
      this.showToast(`⚠️ Enter X and Y coordinates (-${B} to +${B}) first!`);
      return;
    }
    const clamped = this.clampGalaxyPos(gx, gy, this.ship2D.x, this.ship2D.y);
    this.ship2D.targetX = clamped.x;
    this.ship2D.targetY = clamped.y;
    this.followShip2D = true;
    this.showToast(`🚀 Autopilot engaged to X: ${this.ship2D.targetX}, Y: ${this.ship2D.targetY}`);
  }

  shareLocation() {
    const x = Math.round(this.ship2D.x);
    const y = Math.round(this.ship2D.y);
    const shareStr = `🛸 Meet me in PolySpace Milky Way at coordinates [X: ${x >= 0 ? '+' + x : x}, Y: ${y >= 0 ? '+' + y : y}]! https://polygongaming.io/?tab=space&gx=${x}&gy=${y}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareStr).catch(() => {});
    }
    this.showToast(`📋 Copied to clipboard: "${shareStr}"`);
  }

  toggleShortcutsDrawer() {
    const dock = document.getElementById('psg-left-shortcuts');
    if (!dock) return;
    const isOpen = dock.classList.toggle('psg-drawer-open');
    const btn = document.getElementById('btn-hud-shortcuts-drawer');
    if (btn) btn.title = isOpen ? 'Hide shortcut labels' : 'Show shortcut labels';
  }

  closeShortcutsDrawer() {
    const dock = document.getElementById('psg-left-shortcuts');
    if (dock) dock.classList.remove('psg-drawer-open');
    const btn = document.getElementById('btn-hud-shortcuts-drawer');
    if (btn) btn.title = 'Show shortcut labels';
  }

  centerOnShip() {
    this.followShip2D = true;
  }

  flyToNearestPilot() {
    if (!this.otherPilots || this.otherPilots.length === 0) return;
    if (this.mode !== 'galaxy') this.switchMode('galaxy');
    let best = this.otherPilots[0];
    let bestD = Infinity;
    for (const pl of this.otherPilots) {
      const d = Math.hypot(pl.x - this.ship2D.x, pl.y - this.ship2D.y);
      if (d < bestD) { bestD = d; best = pl; }
    }
    this.ship2D.targetX = Math.round(best.x);
    this.ship2D.targetY = Math.round(best.y);
    this.followShip2D = true;
    this.showPilotHailCard(best);
    this.showToast(`📡 Hailing pilot ${best.name} (${Math.round(bestD)}u away)...`);
  }

  showPilotHailCard(pilot) {
    this.selectedPilot = pilot;
    const sysCard = document.getElementById('system-briefing-card');
    if (sysCard) sysCard.style.display = 'none';
    const bossCard = document.getElementById('boss-raid-card');
    if (bossCard) bossCard.style.display = 'none';
    const card = document.getElementById('pilot-hail-card');
    if (!card) return;
    card.style.display = 'block';
    document.getElementById('hail-pilot-name').innerText = this._isPilotAfk(pilot)
      ? `💤 ${pilot.name} (AFK)`
      : `🛸 ${pilot.name}`;
    const rar = document.getElementById('hail-pilot-rarity');
    rar.innerText = pilot.rarity.toUpperCase();
    rar.style.color = pilot.color;
    rar.style.borderColor = pilot.color;
    document.getElementById('hail-pilot-stats').innerText = `🛡️${pilot.shield} ☄️${pilot.turret}`;
  }

  openMyShipStatsModal(tab = 'stats') {
    this._homePlanetTab = tab || this._homePlanetTab || 'stats';
    let modal = document.getElementById('my-ship-stats-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'my-ship-stats-modal';
      modal.style.cssText = 'position:fixed; inset:0; background:rgba(2,6,18,0.82); backdrop-filter:blur(6px); z-index:100000025; display:none; align-items:center; justify-content:center; padding:12px;';
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeMyShipStatsModal();
      });
      modal.innerHTML = `
        <div style="width:min(540px, 95vw); max-height:90vh; overflow-y:auto; background:linear-gradient(160deg, rgba(10,18,40,0.98), rgba(4,9,24,0.98)); border:1px solid rgba(52,211,153,0.45); border-radius:14px; padding:16px; color:#f8fafc; box-shadow:0 0 36px rgba(16,185,129,0.22);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px;">
            <div>
              <div style="font-size:0.66rem; font-weight:900; color:#34d399; letter-spacing:1px; text-transform:uppercase;">🌍 TERRA COMMAND • HOME PLANET</div>
              <h3 id="my-ship-stats-title" style="margin:2px 0 0 0; font-size:1.05rem; color:#fff;">🛸 Pilot Flagship Stats</h3>
            </div>
            <button type="button" onclick="window.PolySpaceGalaxy.instance.closeMyShipStatsModal()" style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.2); color:#fff; border-radius:8px; padding:4px 10px; font-weight:800; cursor:pointer;">✕</button>
          </div>
          <div id="home-planet-tabs" style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:12px;"></div>
          <div id="my-ship-stats-body"></div>
        </div>
      `;
      document.body.appendChild(modal);
    }

    const activeTab = this._homePlanetTab;
    const tabsEl = document.getElementById('home-planet-tabs');
    if (tabsEl) {
      const isStats = activeTab === 'stats';
      tabsEl.innerHTML = `
        <button type="button" onclick="window.PolySpaceGalaxy.instance.openMyShipStatsModal('stats')" style="padding:7px 10px; border-radius:8px; font-size:0.76rem; font-weight:800; cursor:pointer; border:1px solid ${isStats ? '#34d399' : 'rgba(255,255,255,0.14)'}; background:${isStats ? 'rgba(16,185,129,0.22)' : 'rgba(15,23,42,0.7)'}; color:${isStats ? '#34d399' : '#94a3b8'};">📊 My Stats</button>
        <button type="button" onclick="window.PolySpaceGalaxy.instance.openMyShipStatsModal('codex')" style="padding:7px 10px; border-radius:8px; font-size:0.76rem; font-weight:800; cursor:pointer; border:1px solid ${!isStats ? '#c084fc' : 'rgba(255,255,255,0.14)'}; background:${!isStats ? 'rgba(192,132,252,0.22)' : 'rgba(15,23,42,0.7)'}; color:${!isStats ? '#c084fc' : '#94a3b8'};">👾 Enemy Ship Codex</button>
      `;
    }

    this.updateUpgrades();
    const ps = (window.polySpace && window.polySpace.state) ? window.polySpace.state : {};
    const st = (window.appState && window.appState.state) || {};
    const username = st.username || 'Pilot';
    const rarity = this.getShipRarityBonuses ? this.getShipRarityBonuses() : { label: 'Pilot', color: '#94a3b8', pct: 0 };
    const equippedShip = (window.polySpace && typeof window.polySpace.getEquippedStarshipMultiplier === 'function')
      ? window.polySpace.getEquippedStarshipMultiplier() : null;
    const shipName = (equippedShip && equippedShip.ship && (equippedShip.ship.name || `Starship #${equippedShip.ship.tokenId || ''}`)) || 'Standard Starfighter';
    const titleEl = document.getElementById('my-ship-stats-title');
    if (titleEl) titleEl.innerText = `🛸 ${username} • ${shipName}`;

    const bodyEl = document.getElementById('my-ship-stats-body');
    if (bodyEl && activeTab === 'codex') {
      const clearedCount = this.clearedSystems ? this.clearedSystems.size : 0;
      const totalKills = Number(this.totalKills || 0);
      const hasCombat = totalKills > 0 || clearedCount > 0;
      const hasClearedTheme = (themeKey) => {
        if (!this.clearedSystems || this.clearedSystems.size === 0) return false;
        for (const sid of this.clearedSystems) {
          if (sid === 50 && themeKey === 'final') return true;
          const mod = (sid - 1) % 4;
          if (themeKey === 'belt' && mod === 0) return true;
          if (themeKey === 'nebula' && mod === 1) return true;
          if (themeKey === 'corona' && mod === 2) return true;
          if (themeKey === 'rift' && mod === 3) return true;
        }
        return false;
      };

      const codexKills = this._getCodexKillsMap();
      const combatShips = [
        { key: 'scout_interceptor', icon: '🚀', name: 'Scout Interceptor', tag: 'Wave 1 • All Sectors', color: '#ff0055', stats: 'HP 1.0× · DMG 1.0× · Fast', desc: 'Agile frontline fighter that conducts sweeping laser attack passes.', seen: hasCombat || (codexKills.scout_interceptor || 0) > 0, kills: codexKills.scout_interceptor || 0, mesh: { isBoss: false, isSingularityBoss: false, bossType: null, archetype: 'fighter', color: '#ff0055', radius: 66 } },
        { key: 'heavy_raider', icon: '⚔️', name: 'Heavy Raider', tag: 'Wave 2 • All Sectors', color: '#f59e0b', stats: 'HP 1.25× · DMG 1.1× · Medium', desc: 'Reinforced assault hull with heavier armor and sustained burst fire.', seen: hasCombat || (codexKills.heavy_raider || 0) > 0, kills: codexKills.heavy_raider || 0, mesh: { isBoss: false, isSingularityBoss: false, bossType: null, archetype: 'fighter', color: '#f59e0b', radius: 68 } },
        { key: 'swarm', icon: '⚡', name: 'Swarm Drone / Nebula Swarm', tag: 'Waves 1–2 • Ion Nebula & All', color: '#34d399', stats: 'HP 0.56× · DMG 0.72× · Very Fast', desc: 'High-speed flanking pack; Ion Nebula sectors unleash 7–16 ship swarms.', seen: hasCombat || (codexKills.swarm || 0) > 0, kills: codexKills.swarm || 0, mesh: { isBoss: false, isSingularityBoss: false, bossType: null, archetype: 'swarm', color: '#34d399', radius: 58 } },
        { key: 'sniper', icon: '🎯', name: 'Sniper Frigate', tag: 'Waves 1–2 • Solar Corona & All', color: '#f43f5e', stats: 'HP 0.95× · DMG 1.45× · Long Range', desc: 'Holds distance to charge a high-damage railgun beam. Strafe when locked!', seen: hasCombat || (codexKills.sniper || 0) > 0, kills: codexKills.sniper || 0, mesh: { isBoss: false, isSingularityBoss: false, bossType: null, archetype: 'sniper', color: '#f43f5e', radius: 66 } },
        { key: 'shielded', icon: '🛡️', name: 'Shield Cruiser', tag: 'Waves 1–2 • Deep Void & All', color: '#38bdf8', stats: 'HP 1.05× · Shield +65% · Medium', desc: 'Protected by an energy barrier that must be depleted before hull damage.', seen: hasCombat || (codexKills.shielded || 0) > 0, kills: codexKills.shielded || 0, mesh: { isBoss: false, isSingularityBoss: false, bossType: null, archetype: 'shielded', color: '#38bdf8', radius: 68, hasShield: true } },
        { key: 'missile', icon: '🚀', name: 'Missile Gunship', tag: 'Waves 1–2 • All Sectors', color: '#f97316', stats: 'HP 1.15× · DMG 1.15× · Ordnance', desc: 'Fires tracking plasma missiles; shoot them down or boost laterally.', seen: hasCombat || (codexKills.missile || 0) > 0, kills: codexKills.missile || 0, mesh: { isBoss: false, isSingularityBoss: false, bossType: null, archetype: 'missile', color: '#f97316', radius: 68 } }
      ];

      const bossShips = [
        { key: 'boss_carrier', icon: '👑', name: 'Carrier Mothership', tag: 'Wave 3 Boss • Asteroid Belt', color: '#f59e0b', stats: 'HP 4.2× · Shield 0.9× · Spawner', desc: 'Heavily armored twin-bay mothership that deploys Swarm Drone escorts.', seen: hasClearedTheme('belt') || clearedCount >= 1 || (codexKills.boss_carrier || 0) > 0, kills: codexKills.boss_carrier || 0, mesh: { isBoss: true, isSingularityBoss: false, bossType: 'carrier', archetype: 'boss', color: '#f59e0b', radius: 58, hasShield: true } },
        { key: 'boss_twins', icon: '⚡', name: 'Twin Phantom Aces (Alpha & Omega)', tag: 'Wave 3 Bosses • Ion Nebula', color: '#e879f9', stats: '2× Bosses · HP 2.7× ea · Fast', desc: 'Dual forward-swept interceptors that flank simultaneously at high speed.', seen: hasClearedTheme('nebula') || clearedCount >= 2 || (codexKills.boss_twins || 0) > 0, kills: codexKills.boss_twins || 0, mesh: { isBoss: true, isSingularityBoss: false, bossType: 'twins', archetype: 'boss', color: '#e879f9', radius: 60 } },
        { key: 'boss_siege', icon: '☀️', name: 'Solar Siege Dreadnought', tag: 'Wave 3 Boss • Solar Corona', color: '#fb923c', stats: 'HP 4.4× · DMG 1.45× · Nova', desc: 'Artillery flagship unleashing frequent Plasma Novas and heavy volleys.', seen: hasClearedTheme('corona') || clearedCount >= 3 || (codexKills.boss_siege || 0) > 0, kills: codexKills.boss_siege || 0, mesh: { isBoss: true, isSingularityBoss: false, bossType: 'siege', archetype: 'boss', color: '#fb923c', radius: 62 } },
        { key: 'boss_juggernaut', icon: '💠', name: 'Void Juggernaut', tag: 'Wave 3 Boss • Deep Void Rift', color: '#00f0ff', stats: 'HP 3.5× · Shield 2.2× · Regen', desc: 'Octahedral fortress with massive regenerating energy shields.', seen: hasClearedTheme('rift') || clearedCount >= 4 || (codexKills.boss_juggernaut || 0) > 0, kills: codexKills.boss_juggernaut || 0, mesh: { isBoss: true, isSingularityBoss: false, bossType: 'juggernaut', archetype: 'boss', color: '#00f0ff', radius: 66, hasShield: true } },
        { key: 'boss_singularity', icon: '👑', name: 'Singularity Leviathan Mothership', tag: 'System #50 Final Boss', color: '#ffd700', stats: 'HP 5.4× · Shield 1.6× · Phase 2', desc: 'Colossal Imperial flagship with Phase 2 overdrive, drone bays & 50,000 PGT bounty.', seen: hasClearedTheme('final') || (codexKills.boss_singularity || 0) > 0, kills: codexKills.boss_singularity || 0, mesh: { isBoss: true, isSingularityBoss: true, bossType: 'carrier', archetype: 'boss', color: '#ffd700', radius: 50, hasShield: true } }
      ];

      const allShips = [...combatShips, ...bossShips];
      this._codexShips = allShips;
      if (this._codexSelectedIdx === undefined || this._codexSelectedIdx < 0 || this._codexSelectedIdx >= allShips.length) {
        this._codexSelectedIdx = 0;
      }
      const selShip = allShips[this._codexSelectedIdx];

      const renderCard = (s, idx) => {
        const isSel = idx === this._codexSelectedIdx;
        return `
          <div onclick="window.PolySpaceGalaxy.instance.selectCodexShip(${idx})" style="background:${isSel ? 'rgba(30,41,59,0.96)' : 'rgba(15,23,42,0.82)'}; border:1px solid ${isSel ? s.color : (s.seen ? s.color + '44' : 'rgba(255,255,255,0.08)')}; box-shadow:${isSel ? `0 0 14px ${s.color}33` : 'none'}; border-radius:9px; padding:7px 10px; display:flex; flex-direction:column; gap:2px; cursor:pointer; transition:border-color 0.15s;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
              <span style="font-size:0.78rem; font-weight:800; color:${s.color};">${s.icon} ${s.name}</span>
              <div style="display:flex; align-items:center; gap:4px;">
                ${s.kills > 0 ? `<span style="font-size:0.6rem; font-weight:800; padding:2px 6px; border-radius:999px; background:rgba(255,77,121,0.16); color:#ff4d79;">💥 ${s.kills.toLocaleString()}</span>` : ''}
                <span style="font-size:0.6rem; font-weight:800; padding:2px 6px; border-radius:999px; background:${s.seen ? 'rgba(16,185,129,0.16)' : 'rgba(148,163,184,0.14)'}; color:${s.seen ? '#34d399' : '#94a3b8'};">${s.seen ? '✓ Encountered' : 'Uncharted'}</span>
              </div>
            </div>
            <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:4px; font-size:0.65rem; color:#94a3b8;">
              <span>${s.tag}</span>
              <span style="color:#cbd5e1; font-family:monospace;">${s.stats}</span>
            </div>
          </div>
        `;
      };

      const totalSeen = allShips.filter(x => x.seen).length;
      bodyEl.innerHTML = `
        <div style="position:relative; background:radial-gradient(circle at 50% 45%, rgba(16,32,68,0.95), rgba(3,7,18,0.98)); border:1px solid ${selShip.color}66; border-radius:12px; overflow:hidden; margin-bottom:10px;">
          <canvas id="codex-3d-canvas" width="500" height="210" style="display:block; width:100%; height:200px; cursor:grab; touch-action:none;"></canvas>
          <div style="position:absolute; top:8px; left:10px; font-size:0.64rem; font-weight:800; color:#94a3b8; background:rgba(2,6,18,0.7); padding:3px 7px; border-radius:6px; pointer-events:none;">🔄 Drag to Rotate 3D</div>
          <div style="position:absolute; top:8px; right:10px; font-size:0.64rem; font-weight:800; color:#34d399; background:rgba(2,6,18,0.7); padding:3px 7px; border-radius:6px; pointer-events:none;">📖 ${totalSeen} / ${allShips.length} Logged</div>
          <div id="codex-3d-caption" style="padding:8px 11px; background:rgba(2,6,18,0.78); border-top:1px solid rgba(255,255,255,0.08);">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:2px;">
              <strong style="font-size:0.86rem; color:${selShip.color};">${selShip.icon} ${selShip.name}${selShip.kills > 0 ? ` <span style="color:#ff4d79; font-size:0.72rem;">(💥 ${selShip.kills.toLocaleString()} kills)</span>` : ''}</strong>
              <span style="font-size:0.66rem; font-family:monospace; color:#cbd5e1;">${selShip.stats}</span>
            </div>
            <div style="font-size:0.71rem; color:#cbd5e1; line-height:1.35;">${selShip.desc}</div>
          </div>
        </div>
        <div style="font-size:0.67rem; font-weight:900; color:#38bdf8; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:5px;">🚀 Combat Vessels (Waves 1–2) — Click to Inspect 3D</div>
        <div style="display:flex; flex-direction:column; gap:5px; margin-bottom:10px;">
          ${combatShips.map((s, i) => renderCard(s, i)).join('')}
        </div>
        <div style="font-size:0.67rem; font-weight:900; color:#ffd700; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:5px;">👑 Sector Bosses (Wave 3) — Click to Inspect 3D</div>
        <div style="display:flex; flex-direction:column; gap:5px;">
          ${bossShips.map((s, i) => renderCard(s, combatShips.length + i)).join('')}
        </div>
      `;
      modal.style.display = 'flex';
      this._startCodex3D(selShip);
      return;
    }

    this._stopCodex3D();

    if (window.polySpace && typeof window.polySpace.calculateFleetPower === 'function') {
      window.polySpace.calculateFleetPower();
    }
    const fleetPower = Math.round(Number(ps.fleetPower || 0));
    const maxSlots = Math.min(5, 3 + Math.floor((this.warpLevel || 1) / 10));
    const activeExps = Array.isArray(ps.expeditions) ? ps.expeditions.length : 0;
    const clearedCount = this.clearedSystems ? this.clearedSystems.size : 0;
    const aceRank = typeof this.getPilotRank === 'function'
      ? this.getPilotRank(this.combatXpAllTime || 0)
      : { title: 'Pilot', color: '#38bdf8' };

    const w = Number(this.duelWins || 0);
    const l = Number(this.duelLosses || 0);
    const d = Number(this.duelDraws || 0);
    const duelTotal = w + l + d;
    const winPct = duelTotal > 0 ? Math.round((w / duelTotal) * 100) : 0;

    const iron = Math.floor(Number(ps.iron || 0));
    const tit = Math.floor(Number(ps.titanium || 0));
    const quant = Math.floor(Number(ps.quantum || 0));
    const pgtOre = Math.floor(Number(ps.pgtOre || 0));
    const balPgt = Number(st.balancePgt || 0);

    if (bodyEl) {
      bodyEl.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px; background:rgba(0,240,255,0.07); border:1px solid rgba(0,240,255,0.22); border-radius:9px; padding:8px 10px; margin-bottom:10px; font-size:0.74rem;">
          <span><strong style="color:${rarity.color};">✨ ${this._escapeHtml(rarity.label)}</strong>${rarity.pct > 0 ? ` (+${rarity.pct}% 3D Stats)` : ''}</span>
          <span>Rank: <strong style="color:${aceRank.color || '#ffd700'};">${this._escapeHtml(aceRank.title || 'Pilot')}</strong></span>
          <span>⚡ Fleet Power: <strong style="color:#00ff88;">${fleetPower.toLocaleString()}</strong></span>
        </div>

        <div style="font-size:0.68rem; font-weight:900; color:#38bdf8; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:5px;">🛠️ Ship Modules &amp; Fleet</div>
        <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:6px; margin-bottom:10px; text-align:center;">
          <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:7px 4px;">
            <div style="font-size:0.64rem; color:#94a3b8;">🛡️ Shield</div>
            <strong style="font-size:0.9rem; color:#38bdf8;">Lv.${this.shieldLevel}</strong>
          </div>
          <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:7px 4px;">
            <div style="font-size:0.64rem; color:#94a3b8;">☄️ Turrets</div>
            <strong style="font-size:0.9rem; color:#f97316;">Lv.${this.turretLevel}</strong>
          </div>
          <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:7px 4px;">
            <div style="font-size:0.64rem; color:#94a3b8;">⚡ Warp</div>
            <strong style="font-size:0.9rem; color:#c084fc;">Lv.${this.warpLevel}</strong>
          </div>
          <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:7px 4px;">
            <div style="font-size:0.64rem; color:#94a3b8;">🚀 Fleet</div>
            <strong style="font-size:0.9rem; color:#00ff88;">${activeExps}/${maxSlots}</strong>
          </div>
        </div>

        <div style="font-size:0.68rem; font-weight:900; color:#c084fc; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:5px;">⚔️ 3D Combat &amp; PvP Duels</div>
        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px; margin-bottom:8px; text-align:center;">
          <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:7px 4px;">
            <div style="font-size:0.64rem; color:#94a3b8;">🌌 Cleared</div>
            <strong style="font-size:0.88rem; color:#ffd700;">${clearedCount} / 50</strong>
          </div>
          <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:7px 4px;">
            <div style="font-size:0.64rem; color:#94a3b8;">🎯 Daily 3D</div>
            <strong style="font-size:0.88rem; color:#38bdf8;">${this.dailyMissionsCount || 0} / ${this.dailyMissionsMax || 20}</strong>
          </div>
          <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:7px 4px;">
            <div style="font-size:0.64rem; color:#94a3b8;">💥 Total Kills</div>
            <strong style="font-size:0.88rem; color:#ff4d79;">${Number(this.totalKills || 0).toLocaleString()}</strong>
          </div>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; background:rgba(15,23,42,0.75); border:1px solid rgba(255,255,255,0.08); border-radius:8px; padding:7px 10px; margin-bottom:10px; font-size:0.74rem;">
          <span>⭐ XP: <strong style="color:#ffd700;">${Number(this.combatXpWeekly || 0).toLocaleString()}</strong> wk / <strong>${Number(this.combatXpAllTime || 0).toLocaleString()}</strong> all</span>
          <span>⚔️ Duels: <strong style="color:#00ff88;">${w}W</strong> · <strong style="color:#ff4d79;">${l}L</strong> · <strong style="color:#ffd700;">${d}D</strong>${duelTotal > 0 ? ` <span style="color:#38bdf8;">(${winPct}%)</span>` : ''}</span>
        </div>

        <div style="font-size:0.68rem; font-weight:900; color:#fbbf24; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:5px;">📦 Cargo &amp; Resources</div>
        <div style="display:grid; grid-template-columns:repeat(5, 1fr); gap:5px; margin-bottom:12px; text-align:center; font-size:0.72rem;">
          <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.08); border-radius:7px; padding:6px 2px;">
            <div style="font-size:0.62rem; color:#94a3b8;">🪨 Iron</div>
            <strong>${iron.toLocaleString()}</strong>
          </div>
          <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.08); border-radius:7px; padding:6px 2px;">
            <div style="font-size:0.62rem; color:#94a3b8;">⚙️ Tit.</div>
            <strong style="color:#38bdf8;">${tit.toLocaleString()}</strong>
          </div>
          <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.08); border-radius:7px; padding:6px 2px;">
            <div style="font-size:0.62rem; color:#94a3b8;">💎 Quant.</div>
            <strong style="color:#c084fc;">${quant.toLocaleString()}</strong>
          </div>
          <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.08); border-radius:7px; padding:6px 2px;">
            <div style="font-size:0.62rem; color:#94a3b8;">☄️ Ore</div>
            <strong style="color:#fbbf24;">${pgtOre.toLocaleString()}</strong>
          </div>
          <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.08); border-radius:7px; padding:6px 2px;">
            <div style="font-size:0.62rem; color:#94a3b8;">💰 PGT</div>
            <strong style="color:#00ff88;">${Math.floor(balPgt).toLocaleString()}</strong>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px;">
          <button type="button" onclick="window.PolySpaceGalaxy.instance.closeMyShipStatsModal(); window.PolySpaceGalaxy.instance.openHangarStationModal();" style="background:rgba(56,189,248,0.16); border:1px solid #38bdf8; color:#38bdf8; border-radius:8px; padding:7px; font-size:0.74rem; font-weight:800; cursor:pointer;">🛠️ Shipyard</button>
          <button type="button" onclick="window.PolySpaceGalaxy.instance.closeMyShipStatsModal(); window.PolySpaceGalaxy.instance.openFleetCommandModal();" style="background:rgba(0,255,136,0.16); border:1px solid #00ff88; color:#00ff88; border-radius:8px; padding:7px; font-size:0.74rem; font-weight:800; cursor:pointer;">🚀 Fleet</button>
          <button type="button" onclick="window.PolySpaceGalaxy.instance.closeMyShipStatsModal(); window.PolySpaceGalaxy.instance.openRankLeaderboard();" style="background:rgba(255,215,0,0.16); border:1px solid #ffd700; color:#ffd700; border-radius:8px; padding:7px; font-size:0.74rem; font-weight:800; cursor:pointer;">🏆 Ranks</button>
        </div>
      `;
    }
    modal.style.display = 'flex';
  }

  selectCodexShip(idx) {
    this._codexSelectedIdx = idx;
    this.openMyShipStatsModal('codex');
  }

  _stopCodex3D() {
    if (this._codex3dRaf) {
      cancelAnimationFrame(this._codex3dRaf);
      this._codex3dRaf = null;
    }
  }

  _startCodex3D(ship) {
    this._stopCodex3D();
    const canvas = document.getElementById('codex-3d-canvas');
    if (!canvas || !ship || !ship.mesh) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (this._codexYaw === undefined) this._codexYaw = 0.68;
    if (this._codexPitch === undefined) this._codexPitch = 0.28;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onDown = (clientX, clientY) => {
      dragging = true;
      lastX = clientX;
      lastY = clientY;
      canvas.style.cursor = 'grabbing';
    };
    const onMove = (clientX, clientY) => {
      if (!dragging) return;
      const dx = clientX - lastX;
      const dy = clientY - lastY;
      lastX = clientX;
      lastY = clientY;
      this._codexYaw += dx * 0.012;
      this._codexPitch = Math.max(-1.15, Math.min(1.15, this._codexPitch + dy * 0.01));
    };
    const onUp = () => {
      dragging = false;
      canvas.style.cursor = 'grab';
    };

    canvas.onpointerdown = (ev) => {
      try { canvas.setPointerCapture(ev.pointerId); } catch (_) {}
      onDown(ev.clientX, ev.clientY);
    };
    canvas.onpointermove = (ev) => onMove(ev.clientX, ev.clientY);
    canvas.onpointerup = onUp;
    canvas.onpointercancel = onUp;

    const mockEnemy = {
      pos: { x: 0, y: 0, z: 0 },
      vel: { x: 0, y: 0, z: 1 },
      radius: ship.mesh.radius || 64,
      color: ship.mesh.color || ship.color,
      archetype: ship.mesh.archetype || 'fighter',
      bossType: ship.mesh.bossType || null,
      isBoss: !!ship.mesh.isBoss,
      isSingularityBoss: !!ship.mesh.isSingularityBoss
    };

    const renderFrame = (nowMs) => {
      const modal = document.getElementById('my-ship-stats-modal');
      if (!modal || modal.style.display === 'none' || !document.body.contains(canvas)) {
        this._codex3dRaf = null;
        return;
      }

      if (!dragging) this._codexYaw += 0.0085;

      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2 - 4;
      ctx.clearRect(0, 0, w, h);

      // Hologram floor glow ring
      ctx.save();
      const glow = ctx.createRadialGradient(cx, cy + 56, 8, cx, cy + 56, 130);
      glow.addColorStop(0, `${ship.color}38`);
      glow.addColorStop(0.6, `${ship.color}12`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 56, 135, 32, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `${ship.color}44`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 56, 108, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy + 56, 66, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // True 3D camera orbit transform around origin
      const cyaw = Math.cos(this._codexYaw);
      const syaw = Math.sin(this._codexYaw);
      const cpitch = Math.cos(this._codexPitch);
      const spitch = Math.sin(this._codexPitch);
      const camDist = 275;

      const toCamLocal = (p) => {
        // Yaw around Y
        const x1 = p.x * cyaw - p.z * syaw;
        const z1 = p.x * syaw + p.z * cyaw;
        // Pitch around X
        const y2 = p.y * cpitch - z1 * spitch;
        const z2 = p.y * spitch + z1 * cpitch;
        return { x: x1, y: y2, z: z2 + camDist };
      };

      this.renderEnemyMesh3D(ctx, mockEnemy, toCamLocal, 340, cx, cy, nowMs);

      // Optional translucent energy shield shell for shielded vessels
      if (ship.mesh.hasShield) {
        ctx.save();
        const pulse = 0.22 + 0.08 * Math.sin(nowMs / 320);
        ctx.strokeStyle = ship.mesh.isSingularityBoss ? `rgba(255, 215, 0, ${pulse + 0.12})` : `rgba(56, 189, 248, ${pulse + 0.14})`;
        ctx.fillStyle = ship.mesh.isSingularityBoss ? `rgba(255, 215, 0, ${pulse * 0.25})` : `rgba(56, 189, 248, ${pulse * 0.28})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, 86, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      this._codex3dRaf = requestAnimationFrame(renderFrame);
    };

    this._codex3dRaf = requestAnimationFrame(renderFrame);
  }

  closeMyShipStatsModal() {
    this._stopCodex3D();
    const modal = document.getElementById('my-ship-stats-modal');
    if (modal) modal.style.display = 'none';
  }

}

const descriptors = Object.getOwnPropertyDescriptors(GalaxyNavGiftsMixin.prototype);
delete descriptors.constructor;
export const galaxyNavGiftsMethods = descriptors;
