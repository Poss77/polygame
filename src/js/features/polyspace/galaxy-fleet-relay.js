// Auto-extracted from src/js/features/polyspace-galaxy.js (L6338-L8782)
class GalaxyFleetRelayMixin {
  // --------------------------------------------------------------------------
  // 3F. FLEET MINING PLANETS, LIVE FLIGHT CORRIDORS & ANTI-CLICKER CLAIM PODS
  // --------------------------------------------------------------------------
  // 3E. VANGUARD RELAY (DEEP-SPACE OPERATIONS & OUTPOST HUB)
  // --------------------------------------------------------------------------
  getDailyOpsStatus() {
    const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
    const todayStr = new Date().toISOString().split('T')[0];
    const pokeReady = !(ps.lastPokeDate && ps.lastPokeDate >= todayStr);
    const raidReady = !(ps.lastRaidDate && ps.lastRaidDate >= todayStr);
    const now = Date.now();
    const lastScan = Number(ps.lastAnomalyScanTime || 0);
    const cooldownMs = 6 * 60 * 60 * 1000;
    const elapsed = now - lastScan;
    const anomalyReady = elapsed >= cooldownMs;
    let anomalyRemText = 'Ready';
    if (!anomalyReady) {
      const remSecs = Math.ceil((cooldownMs - elapsed) / 1000);
      const hrs = Math.floor(remSecs / 3600);
      const mins = Math.floor((remSecs % 3600) / 60);
      const secs = remSecs % 60;
      anomalyRemText = `${hrs}h ${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
    }
    const readyCount = (pokeReady ? 1 : 0) + (raidReady ? 1 : 0) + (anomalyReady ? 1 : 0);
    return { pokeReady, raidReady, anomalyReady, anomalyRemText, readyCount };
  }

  flyToOpsHub(openModalNow = false) {
    if (this.mode !== 'galaxy') this.switchMode('galaxy');
    const oh = this.opsHub || { x: 1120, y: 360, radius: 58 };
    const ang = Math.atan2(this.ship2D.y - oh.y, this.ship2D.x - oh.x);
    this.ship2D.targetX = Math.round(oh.x + Math.cos(ang) * 145);
    this.ship2D.targetY = Math.round(oh.y + Math.sin(ang) * 145);
    this.followShip2D = true;
    if (openModalNow) {
      this.openOpsHubModal();
    } else {
      this.showToast(`📡 Autopilot locked onto Vanguard Relay (${oh.x}, ${oh.y})!`);
    }
  }

  openOpsHubModal() {
    this.renderOpsHubModal();
    const modal = document.getElementById('ops-hub-modal');
    if (modal) modal.style.display = 'flex';
  }

  renderOpsHubModal() {
    const body = document.getElementById('ops-hub-body');
    if (!body) return;
    const ops = this.getDailyOpsStatus();
    const busyPoke = !!(window.polySpace && window.polySpace._isPokingOutpost);
    const busyRaid = !!(window.polySpace && window.polySpace._isRaidingOutpost);
    const busyScan = !!(window.polySpace && window.polySpace._isScanningAnomaly);

    const outcomeHtml = this._lastOpsOutcome
      ? `<div style="margin-bottom:10px; padding:8px 10px; border-radius:8px; background:rgba(0,240,255,0.12); border:1px solid rgba(0,240,255,0.45); color:#e0f2fe; font-size:0.78rem; font-weight:800; line-height:1.35;">${this._escapeHtml(this._lastOpsOutcome)}</div>`
      : '';

    body.innerHTML = `
      ${this._renderHubOreBarHtml()}
      ${outcomeHtml}
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; font-size:0.75rem;">
        <span style="color:#94a3b8;">Execute daily deep-space recon, raids &amp; anomaly scans directly from orbit.</span>
        <span style="font-weight:900; padding:2px 8px; border-radius:99px; background:${ops.readyCount > 0 ? 'rgba(245,158,11,0.22)' : 'rgba(148,163,184,0.12)'}; border:1px solid ${ops.readyCount > 0 ? '#f59e0b' : 'rgba(148,163,184,0.35)'}; color:${ops.readyCount > 0 ? '#fde047' : '#94a3b8'}; white-space:nowrap;">
          ${ops.readyCount > 0 ? `⚡ ${ops.readyCount} READY` : '✓ ALL ON CD'}
        </span>
      </div>
      <div style="display:flex; flex-direction:column; gap:8px;">
        <button type="button" class="btn" ${(!ops.pokeReady || busyPoke) ? 'disabled' : ''} onclick="window.PolySpaceGalaxy.instance.triggerDailyOp('poke')" style="width:100%; justify-content:space-between; padding:10px 12px; font-size:0.8rem; border-color:${ops.pokeReady ? '#00ff88' : 'rgba(148,163,184,0.3)'}; background:${ops.pokeReady ? 'rgba(0,255,136,0.18)' : 'rgba(15,23,42,0.7)'}; color:${ops.pokeReady ? '#a7f3d0' : '#94a3b8'}; opacity:${ops.pokeReady ? '1' : '0.6'}; cursor:${ops.pokeReady ? 'pointer' : 'not-allowed'};">
          <span>🤝 Poke Allied Outpost (+Shield &amp; Bonus Loot)</span>
          <span style="font-size:0.7rem; font-weight:900;">${ops.pokeReady ? 'READY' : '00:00 UTC'}</span>
        </button>
        <button type="button" class="btn" ${(!ops.raidReady || busyRaid) ? 'disabled' : ''} onclick="window.PolySpaceGalaxy.instance.triggerDailyOp('raid')" style="width:100%; justify-content:space-between; padding:10px 12px; font-size:0.8rem; border-color:${ops.raidReady ? '#ff4d79' : 'rgba(148,163,184,0.3)'}; background:${ops.raidReady ? 'rgba(255,0,85,0.22)' : 'rgba(15,23,42,0.7)'}; color:${ops.raidReady ? '#fda4af' : '#94a3b8'}; opacity:${ops.raidReady ? '1' : '0.6'}; cursor:${ops.raidReady ? 'pointer' : 'not-allowed'};">
          <span>🎯 Launch Outpost Raid (Steal Minerals)</span>
          <span style="font-size:0.7rem; font-weight:900;">${ops.raidReady ? 'READY' : '00:00 UTC'}</span>
        </button>
        <button type="button" class="btn" ${(!ops.anomalyReady || busyScan) ? 'disabled' : ''} onclick="window.PolySpaceGalaxy.instance.triggerDailyOp('anomaly')" style="width:100%; justify-content:space-between; padding:10px 12px; font-size:0.8rem; border-color:${ops.anomalyReady ? '#00f0ff' : 'rgba(148,163,184,0.3)'}; background:${ops.anomalyReady ? 'rgba(0,240,255,0.18)' : 'rgba(15,23,42,0.7)'}; color:${ops.anomalyReady ? '#67e8f9' : '#94a3b8'}; opacity:${ops.anomalyReady ? '1' : '0.6'}; cursor:${ops.anomalyReady ? 'pointer' : 'not-allowed'};">
          <span>🌌 Pulse-Scan Deep-Space Anomaly</span>
          <span style="font-size:0.7rem; font-weight:900; font-family:monospace;">${ops.anomalyReady ? 'READY' : ops.anomalyRemText}</span>
        </button>
      </div>
    `;
  }

  async triggerDailyOp(opKey) {
    let capturedMsg = null;
    const origToast = window.triggerToast;
    if (opKey !== 'raid' && typeof origToast === 'function') {
      window.triggerToast = (msg, type) => {
        capturedMsg = msg;
        origToast(msg, type);
      };
    }
    try {
      if (opKey === 'poke' && window.polySpace && typeof window.polySpace.pokeFriendlyBase === 'function') {
        await window.polySpace.pokeFriendlyBase();
      } else if (opKey === 'raid') {
        const opsModal = document.getElementById('ops-hub-modal');
        if (opsModal) opsModal.style.display = 'none';
        if (window.polySpace && typeof window.polySpace.openSectorTacticalRadar === 'function') {
          window.polySpace.openSectorTacticalRadar();
        } else if (typeof window.launchSpaceRaid === 'function') {
          window.launchSpaceRaid();
        }
        return;
      } else if (opKey === 'anomaly') {
        if (window.polySpace && typeof window.polySpace.scanAnomaly === 'function') {
          await window.polySpace.scanAnomaly();
        } else if (typeof window.scanSpaceAnomaly === 'function') {
          await window.scanSpaceAnomaly();
        }
      }
    } catch (err) {
      console.warn('[PolySpaceGalaxy] triggerDailyOp error:', err);
    } finally {
      if (opKey !== 'raid' && typeof origToast === 'function') {
        window.triggerToast = origToast;
      }
      if (capturedMsg) {
        this._lastOpsOutcome = capturedMsg;
        this.showToast(capturedMsg, 5000);
      }
      this._lastFleetBadgeSync = 0;
      this.renderOpsHubModal();
      setTimeout(() => {
        const modal = document.getElementById('ops-hub-modal');
        if (modal && modal.style.display === 'flex') this.renderOpsHubModal();
      }, 600);
    }
  }

  drawOpsHub2D(ctx, zoom = 1) {
    const oh = this.opsHub;
    if (!oh) return;
    const t = performance.now() / 1000;
    const uiScale = Math.max(0.85, 1.0 / Math.sqrt(Math.max(0.2, zoom)));
    const ops = this.getDailyOpsStatus();
    const hasReady = ops.readyCount > 0;

    ctx.save();

    // 1. Expanding Radar Pulse Wave from Vanguard Relay
    const pulsePhase = (t * 0.55) % 1;
    const pulseR = oh.radius * (1.1 + pulsePhase * 1.45);
    ctx.strokeStyle = hasReady
      ? `rgba(251, 191, 36, ${(1 - pulsePhase) * 0.55})`
      : `rgba(56, 189, 248, ${(1 - pulsePhase) * 0.32})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(oh.x, oh.y, pulseR, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Ambient Amber/Cyan Comms Aura
    const aura = ctx.createRadialGradient(oh.x, oh.y, oh.radius * 0.2, oh.x, oh.y, oh.radius * 2.0);
    aura.addColorStop(0, hasReady ? 'rgba(245, 158, 11, 0.30)' : 'rgba(56, 189, 248, 0.18)');
    aura.addColorStop(0.6, 'rgba(245, 158, 11, 0.08)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(oh.x, oh.y, oh.radius * 2.0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Rotating Twin Radar Dish Arms
    ctx.save();
    ctx.translate(oh.x, oh.y);
    ctx.rotate(-t * 0.38);
    const armLen = oh.radius * 1.38;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-armLen, 0);
    ctx.lineTo(armLen, 0);
    ctx.moveTo(0, -armLen * 0.85);
    ctx.lineTo(0, armLen * 0.85);
    ctx.stroke();

    // Dish tips with blinking beacons
    const blink = 0.55 + 0.45 * Math.sin(t * 5.2);
    const tips = [[-armLen, 0], [armLen, 0], [0, -armLen * 0.85], [0, armLen * 0.85]];
    tips.forEach(([tx, ty], i) => {
      ctx.fillStyle = (i % 2 === 0) ? `rgba(251, 191, 36, ${blink})` : `rgba(0, 240, 255, ${blink})`;
      ctx.beginPath();
      ctx.arc(tx, ty, 4.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // 4. Octagonal Orbital Relay Core Chassis
    ctx.save();
    ctx.translate(oh.x, oh.y);
    const r = oh.radius * 0.82;
    const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.35, '#d97706');
    grad.addColorStop(0.78, '#1e293b');
    grad.addColorStop(1, '#020617');
    ctx.fillStyle = grad;
    ctx.strokeStyle = hasReady ? '#fbbf24' : '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center Antenna Emblem
    ctx.font = `bold ${Math.round(24)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('📡', 0, 1);
    ctx.restore();

    // 5. Label & Ready Badge
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `900 ${Math.round(13 * uiScale)}px system-ui, sans-serif`;
    ctx.fillStyle = '#fde047';
    ctx.fillText('📡 VANGUARD RELAY', oh.x, oh.y + oh.radius + 10 * uiScale);
    ctx.font = `700 ${Math.round(10 * uiScale)}px system-ui, sans-serif`;
    ctx.fillStyle = hasReady ? '#00ff88' : '#94a3b8';
    ctx.fillText(hasReady ? `⚡ ${ops.readyCount} DAILY OPS READY — CLICK` : 'Deep-Space Ops & Outpost Hub', oh.x, oh.y + oh.radius + 26 * uiScale);

    ctx.restore();
  }

  // --------------------------------------------------------------------------
  getMiningPlanetByType(type) {
    return (this.miningPlanets || []).find(p => p.type === type) || (this.miningPlanets && this.miningPlanets[0]) || null;
  }

  getOrbitingClaimPodPos(cx, cy, orbitRadius, seedIdx = 0, speed = 0.82, nowMs = performance.now()) {
    const ang = (nowMs / 1000) * speed + seedIdx * 2.15 + 0.4;
    return {
      x: cx + Math.cos(ang) * orbitRadius,
      y: cy + Math.sin(ang) * orbitRadius,
      angle: ang
    };
  }

  handleMiningFleetClick(wx, wy) {
    const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
    const exps = Array.isArray(ps.expeditions) ? ps.expeditions : [];
    const now = Date.now();
    const nowMs = performance.now();
    const readyExps = exps.filter(e => now >= Number(e.endTime || 0));

    // 1. Check orbiting Claim All pod around Outpost Command Hub (0, 0)
    if (readyExps.length > 0) {
      const hubPod = this.getOrbitingClaimPodPos(0, 0, 78, 0, 0.72, nowMs);
      if (Math.hypot(wx - hubPod.x, wy - hubPod.y) <= Math.max(24, 26 / this.camZoom)) {
        if (readyExps.length === 1) {
          this.claimFleetFromModal(readyExps[0].id);
        } else {
          this.claimAllFleetFromModal();
        }
        return true;
      }
    }

    // 2. Check orbiting Claim Loot pods around Mining Planets (anti-clicker moving targets!)
    for (let i = 0; i < readyExps.length; i++) {
      const exp = readyExps[i];
      const planet = this.getMiningPlanetByType(exp.type);
      if (!planet) continue;
      const pod = this.getOrbitingClaimPodPos(planet.x, planet.y, planet.radius + 22, i + 1, 0.88, nowMs);
      if (Math.hypot(wx - pod.x, wy - pod.y) <= Math.max(22, 24 / this.camZoom)) {
        this.claimFleetFromModal(exp.id);
        return true;
      }
    }

    // 3. Check click on any of the 6 Mining Destination Planets
    for (const p of (this.miningPlanets || [])) {
      if (Math.hypot(wx - p.x, wy - p.y) <= Math.max(p.radius + 16, 40 / this.camZoom)) {
        this.openFleetCommandModal(p.type);
        return true;
      }
    }

    // 4. Check click on Central Outpost Command Hub (0, 0)
    if (Math.hypot(wx, wy) <= Math.max(54, 46 / this.camZoom)) {
      this.openFleetCommandModal(null);
      return true;
    }

    return false;
  }

  openFleetCommandModal(focusType = null) {
    this._fleetFocusType = focusType || null;
    // Re-randomize anti-clicker claim button slot every time the modal opens
    this._fleetClaimJitterSeed = Math.random();
    this.renderFleetCommandModal();
    const modal = document.getElementById('fleet-command-modal');
    if (modal) modal.style.display = 'flex';
  }

  renderFleetCommandModal() {
    const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
    const balPgt = Number((window.appState && window.appState.state && window.appState.state.balancePgt) || 0);
    const bar = document.getElementById('fleet-command-ore-bar');
    if (bar) {
      bar.innerHTML = `
        <div style="color:#cbd5e1;">🪨 <strong>${Math.floor(Number(ps.iron || 0)).toLocaleString()}</strong></div>
        <div style="color:#38bdf8;">⚙️ <strong>${Math.floor(Number(ps.titanium || 0)).toLocaleString()}</strong></div>
        <div style="color:#c084fc;">💎 <strong>${Math.floor(Number(ps.quantum || 0)).toLocaleString()}</strong></div>
        <div style="color:#fde047;">☄️ <strong>${Math.floor(Number(ps.pgtOre || 0)).toLocaleString()}</strong></div>
        <div style="color:#00ff88;">💰 <strong>${balPgt.toLocaleString(undefined, { maximumFractionDigits: 2 })} PGT</strong></div>
      `;
    }

    const body = document.getElementById('fleet-command-body');
    if (!body) return;

    const exps = Array.isArray(ps.expeditions) ? ps.expeditions : [];
    const warpLvl = Math.max(1, Number(ps.warpLevel || 1));
    const maxSlots = Math.min(5, 3 + Math.floor(warpLvl / 10));
    const availableSlots = Math.max(0, maxSlots - exps.length);
    const now = Date.now();
    const readyExps = exps.filter(e => now >= Number(e.endTime || 0));

    // Update HUD button badge too
    const hudBtn = document.getElementById('btn-hud-fleet-cmd');
    if (hudBtn) {
      const iconEl = hudBtn.querySelector('.psg-sc-icon');
      if (readyExps.length > 0) {
        if (iconEl) iconEl.textContent = `🛰️${readyExps.length}`;
        else hudBtn.innerHTML = `🛰️${readyExps.length}`;
        hudBtn.style.background = 'rgba(0,255,136,0.28)';
        hudBtn.style.boxShadow = '0 0 10px rgba(0,255,136,0.65)';
      } else {
        if (iconEl) iconEl.textContent = '🛰️';
        else hudBtn.innerHTML = '🛰️';
        hudBtn.style.background = '';
        hudBtn.style.boxShadow = '';
      }
    }

    const fmtLeft = (ms) => {
      const s = Math.max(0, Math.ceil(ms / 1000));
      const d = Math.floor(s / 86400);
      const h = Math.floor((s % 86400) / 3600);
      const m = Math.floor((s % 3600) / 60);
      const sec = s % 60;
      if (d > 0) return `${d}d ${h}h ${m}m`;
      if (h > 0) return `${h}h ${m}m ${sec}s`;
      return `${m}m ${sec}s`;
    };

    // Anti-clicker randomized alignment (Left / Center / Right + jitter) per open/claim
    const alignChoices = ['flex-start', 'center', 'flex-end'];
    const seed = this._fleetClaimJitterSeed || 0.37;
    const claimAllAlign = alignChoices[Math.floor(seed * 3) % 3];
    const claimAllPad = Math.round((seed * 24) % 18);

    let activeHtml = '';
    if (readyExps.length > 1) {
      activeHtml += `
        <div style="display:flex; justify-content:${claimAllAlign}; padding:0 ${claimAllPad}px; margin-bottom:10px;">
          <button type="button" class="btn" style="padding:7px 14px; font-size:0.78rem; font-weight:900; border-color:#00ff88; color:#000; background:linear-gradient(135deg,#00ff88,#059669); box-shadow:0 0 14px rgba(0,255,136,0.45); cursor:pointer;" onclick="window.PolySpaceGalaxy.instance.claimAllFleetFromModal()">
            🎁 CLAIM ALL READY (${readyExps.length})
          </button>
        </div>
      `;
    }

    if (exps.length === 0) {
      activeHtml += `<div style="text-align:center; padding:12px; color:#94a3b8; font-size:0.76rem; background:rgba(15,23,42,0.55); border-radius:8px; margin-bottom:12px;">All ${maxSlots} fleet slots are docked at Hub (0, 0). Launch a mission below!</div>`;
    } else {
      activeHtml += `<div style="display:flex; flex-direction:column; gap:7px; margin-bottom:12px;">` + exps.map((exp, idx) => {
        const planet = this.getMiningPlanetByType(exp.type);
        const icon = planet ? planet.icon : '🪐';
        const endMs = Number(exp.endTime || 0);
        const startMs = Number(exp.startTime || (endMs - 900000));
        const isReady = now >= endMs;
        const pct = isReady ? 100 : Math.max(2, Math.min(99, Math.round(((now - startMs) / Math.max(1, endMs - startMs)) * 100)));
        const safeId = this._escapeHtml(exp.id);
        const rowAlign = alignChoices[Math.floor(((seed * 17 + idx * 7) % 3))];
        const rowShift = Math.round(((seed * 41 + idx * 13) % 16));
        if (isReady) {
          return `
            <div style="background:rgba(0,255,136,0.10); border:1px solid #00ff88; border-radius:8px; padding:8px 10px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:6px;">
                <span style="font-size:0.8rem; font-weight:800; color:#00ff88;">${icon} ${this._escapeHtml(exp.name || 'Expedition')} — Returned!</span>
                <span style="font-size:0.68rem; color:#6ee7b7; font-weight:800;">100%</span>
              </div>
              <div style="display:flex; justify-content:${rowAlign}; padding:0 ${rowShift}px;">
                <button type="button" class="btn" style="padding:5px 12px; font-size:0.74rem; font-weight:900; border-color:#00ff88; color:#000; background:#00ff88; cursor:pointer;" onclick="window.PolySpaceGalaxy.instance.claimFleetFromModal('${safeId}')">
                  🎁 CLAIM LOOT
                </button>
              </div>
            </div>
          `;
        }
        const boostControl = !exp.hasBoosted
          ? `<button type="button" class="btn" style="padding:2px 7px; font-size:0.68rem; font-weight:900; border:none; color:#000; background:linear-gradient(135deg,#00f0ff,#bd00ff); box-shadow:0 0 8px rgba(0,240,255,0.4); cursor:pointer;" onclick="window.PolySpaceGalaxy.instance.boostFleetFromModal('${safeId}')" title="Align hyperdrive harmonic rings for -10% to -35% flight duration!">⚡ Boost</button>`
          : exp.boostMissed
            ? `<span style="background:rgba(255,68,68,0.15); color:#ff5555; border:1px solid rgba(255,68,68,0.35); font-size:0.65rem; font-weight:700; padding:1px 6px; border-radius:4px;" title="Hyperdrive calibration timed out">⚡ Missed</span>`
            : `<span style="background:rgba(0,255,102,0.15); color:#00ff66; border:1px solid rgba(0,255,102,0.3); font-size:0.65rem; font-weight:700; padding:1px 6px; border-radius:4px;" title="Hyperdrive speed calibration active">⚡ ${exp.boostPct ? `-${exp.boostPct}%` : 'Boosted'}</span>`;
        return `
          <div style="background:rgba(15,23,42,0.75); border:1px solid rgba(56,189,248,0.28); border-radius:8px; padding:8px 10px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:5px; font-size:0.78rem;">
              <span style="font-weight:700; color:#e2e8f0;">${icon} ${this._escapeHtml(exp.name || 'Expedition')}</span>
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <span style="color:#38bdf8; font-weight:800; font-family:monospace;">⏳ ${fmtLeft(endMs - now)}</span>
                ${boostControl}
              </div>
            </div>
            <div style="height:5px; background:rgba(255,255,255,0.08); border-radius:3px; overflow:hidden;">
              <div style="width:${pct}%; height:100%; background:linear-gradient(90deg,#00f0ff,#38bdf8);"></div>
            </div>
          </div>
        `;
      }).join('') + `</div>`;
    }

    // Order destinations: focused planet first if user clicked one on the map
    const orderedPlanets = [...(this.miningPlanets || [])].sort((a, b) => {
      if (this._fleetFocusType && a.type === this._fleetFocusType) return -1;
      if (this._fleetFocusType && b.type === this._fleetFocusType) return 1;
      return 0;
    });

    const baseDurMap = {
      asteroids: 15 * 60 * 1000,
      nebula:    2 * 60 * 60 * 1000,
      void:      8 * 60 * 60 * 1000,
      sector9:   24 * 60 * 60 * 1000,
      deepspace: 72 * 60 * 60 * 1000,
      odyssey:   168 * 60 * 60 * 1000
    };
    const fleetWarpLvl = Math.max(1, Number((ps && ps.warpLevel) || this.warpLevel || 1));
    const warpSpeedMult = 1 + ((fleetWarpLvl - 1) * 0.05);
    const fmtBoostedDur = (ms) => {
      const totalSec = Math.max(60, Math.round(ms / 1000));
      const days = Math.floor(totalSec / 86400);
      const hrs = Math.floor((totalSec % 86400) / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;
      if (days > 0) return hrs > 0 ? `${days}d ${hrs}h` : `${days}d`;
      if (hrs > 0) return `${hrs}h${String(mins).padStart(2, '0')}`;
      return secs > 0 ? `${mins}m${String(secs).padStart(2, '0')}s` : `${mins}m`;
    };

    const launchCardsHtml = orderedPlanets.map((p) => {
      const isFocused = this._fleetFocusType === p.type;
      const baseMs = baseDurMap[p.type] || (15 * 60 * 1000);
      const boostedMs = Math.max(60000, Math.round(baseMs / warpSpeedMult));
      const durHtml = fleetWarpLvl > 1
        ? `⏱ ${p.durationLabel} <span style="color:#00ff88;">(${fmtBoostedDur(boostedMs)})</span>`
        : `⏱ ${p.durationLabel}`;
      const disabledAttr = availableSlots <= 0 ? 'disabled' : '';
      const opacityStyle = availableSlots <= 0 ? 'opacity:0.45; cursor:not-allowed;' : 'cursor:pointer;';
      return `
        <div style="background:${isFocused ? 'rgba(0,240,255,0.12)' : 'rgba(15,23,42,0.78)'}; border:1px solid ${isFocused ? p.color : 'rgba(255,255,255,0.12)'}; border-radius:9px; padding:9px 10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
            <strong style="font-size:0.82rem; color:${p.color};">${p.icon} ${p.name}</strong>
            <span style="font-size:0.68rem; color:#94a3b8; font-weight:700;">${durHtml}</span>
          </div>
          <div style="display:flex; gap:6px; margin-top:6px;">
            <button type="button" class="btn" ${disabledAttr} style="flex:1; padding:5px 8px; font-size:0.72rem; font-weight:800; border-color:${p.color}; color:${p.color}; background:rgba(255,255,255,0.05); ${opacityStyle}" onclick="window.PolySpaceGalaxy.instance.launchFleetFromModal('${p.type}', 1)">
              🚀 Launch 1x
            </button>
            ${availableSlots > 1 ? `
              <button type="button" class="btn" style="padding:5px 10px; font-size:0.72rem; font-weight:900; border-color:#00ff88; color:#000; background:#00ff88; cursor:pointer;" onclick="window.PolySpaceGalaxy.instance.launchFleetFromModal('${p.type}', ${availableSlots})">
                🚀 ALL (${availableSlots})
              </button>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');

    body.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:7px;">
        <div style="font-size:0.72rem; font-weight:900; color:#00ff88; text-transform:uppercase; letter-spacing:0.6px;">📡 Active Fleet (${exps.length} / ${maxSlots} Slots)</div>
        <div style="font-size:0.68rem; color:#94a3b8;">Tip: Click orbiting 🎁 pods on the map to claim!</div>
      </div>
      ${activeHtml}
      <div style="font-size:0.72rem; font-weight:900; color:#38bdf8; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:7px;">🚀 Launch New Expeditions (${availableSlots} Free)</div>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(230px, 1fr)); gap:8px;">
        ${launchCardsHtml}
      </div>
    `;
  }

  async launchFleetFromModal(type, count = 1) {
    if (this._isFleetModalBusy) return;
    this._isFleetModalBusy = true;
    try {
      if (window.polySpace && typeof window.polySpace.startOfflineExpedition === 'function') {
        await window.polySpace.startOfflineExpedition(type, count);
      } else {
        this.showToast('⚠️ Fleet dispatch unavailable right now.');
        return;
      }
      this._fleetClaimJitterSeed = Math.random();
      this.renderFleetCommandModal();
    } finally {
      this._isFleetModalBusy = false;
    }
  }

  async claimFleetFromModal(expId) {
    if (this._isFleetModalBusy) return;
    this._isFleetModalBusy = true;
    try {
      if (window.polySpace && typeof window.polySpace.claimExpeditionLoot === 'function') {
        await window.polySpace.claimExpeditionLoot(expId);
      } else {
        this.showToast('⚠️ Claim unavailable right now.');
        return;
      }
      this._lastDisplayedOres = null;
      this._fleetClaimJitterSeed = Math.random();
      this.renderFleetCommandModal();
    } finally {
      this._isFleetModalBusy = false;
    }
  }

  async claimAllFleetFromModal() {
    if (this._isFleetModalBusy) return;
    this._isFleetModalBusy = true;
    try {
      if (window.polySpace && typeof window.polySpace.claimAllExpeditions === 'function') {
        await window.polySpace.claimAllExpeditions();
      } else {
        this.showToast('⚠️ Batch claim unavailable right now.');
        return;
      }
      this._lastDisplayedOres = null;
      this._fleetClaimJitterSeed = Math.random();
      this.renderFleetCommandModal();
    } finally {
      this._isFleetModalBusy = false;
    }
  }

  boostFleetFromModal(expId) {
    if (!expId) return;
    if (window.polySpace && typeof window.polySpace.openHyperdriveCalibration === 'function') {
      window.polySpace.openHyperdriveCalibration(expId);
    } else {
      this.showToast('⚠️ Hyperdrive calibration unavailable right now.');
    }
  }

  drawMiningFleet2D(ctx, zoom = 1) {
    const planets = this.miningPlanets || [];
    if (planets.length === 0) return;
    const now = Date.now();
    const nowMs = performance.now();
    const t = nowMs / 1000;
    const uiScale = Math.max(0.85, 1.0 / Math.sqrt(Math.max(0.2, zoom)));

    const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
    const exps = Array.isArray(ps.expeditions) ? ps.expeditions : [];
    const readyExps = exps.filter(e => now >= Number(e.endTime || 0));

    // Keep HUD 🛰️ & 📡 shortcut badges synced + flashing when ready (~1x/sec)
    if (!this._lastFleetBadgeSync || (nowMs - this._lastFleetBadgeSync) > 1000) {
      this._lastFleetBadgeSync = nowMs;
      const maxSlots = (window.polySpace && typeof window.polySpace.getMaxExpeditionSlots === 'function')
        ? window.polySpace.getMaxExpeditionSlots()
        : 3;
      const hasOpenSlot = exps.length < maxSlots;
      const hudBtn = document.getElementById('btn-hud-fleet-cmd');
      if (hudBtn) {
        const hudIcon = hudBtn.querySelector('.psg-sc-icon');
        if (readyExps.length > 0) {
          if (hudIcon) hudIcon.textContent = `🛰️${readyExps.length}`;
          else hudBtn.innerHTML = `🛰️${readyExps.length}`;
          hudBtn.classList.add('psg-shortcut-ready-green');
        } else if (hasOpenSlot) {
          if (hudIcon) hudIcon.textContent = '🛰️';
          else hudBtn.innerHTML = '🛰️';
          hudBtn.classList.add('psg-shortcut-ready-green');
        } else {
          if (hudIcon) hudIcon.textContent = '🛰️';
          else hudBtn.innerHTML = '🛰️';
          hudBtn.classList.remove('psg-shortcut-ready-green');
          hudBtn.style.background = '';
          hudBtn.style.boxShadow = '';
        }
      }
      const opsBtn = document.getElementById('btn-hud-ops-hub');
      if (opsBtn && typeof this.getDailyOpsStatus === 'function') {
        const opsIcon = opsBtn.querySelector('.psg-sc-icon');
        const ops = this.getDailyOpsStatus();
        if (ops.readyCount > 0) {
          if (opsIcon) opsIcon.textContent = `📡${ops.readyCount}`;
          else opsBtn.innerHTML = `📡${ops.readyCount}`;
          opsBtn.classList.add('psg-shortcut-ready-amber');
        } else {
          if (opsIcon) opsIcon.textContent = '📡';
          else opsBtn.innerHTML = '📡';
          opsBtn.classList.remove('psg-shortcut-ready-amber');
        }
      }
      const arenaBtn = document.getElementById('btn-hud-duel-arena');
      if (arenaBtn) {
        const arenaIcon = arenaBtn.querySelector('.psg-sc-icon');
        const openCnt = Number(this.openDuelCount || 0);
        if (openCnt > 0) {
          if (arenaIcon) arenaIcon.textContent = `⚔️${openCnt}`;
          else arenaBtn.innerHTML = `⚔️${openCnt}`;
          arenaBtn.classList.add('psg-shortcut-ready-amber');
        } else {
          if (arenaIcon) arenaIcon.textContent = '⚔️';
          else arenaBtn.innerHTML = '⚔️';
          arenaBtn.classList.remove('psg-shortcut-ready-amber');
        }
      }
    }

    ctx.save();

    // 1. Render Active Flight Corridors & Animated Ships from Hub (0,0) -> Target Mining Planet
    exps.forEach((exp, idx) => {
      const p = this.getMiningPlanetByType(exp.type);
      if (!p) return;
      const endMs = Number(exp.endTime || 0);
      const startMs = Number(exp.startTime || (endMs - 900000));
      const isReady = now >= endMs;
      const progress = isReady ? 1 : Math.max(0.03, Math.min(0.97, (now - startMs) / Math.max(1, endMs - startMs)));

      // Dotted trajectory corridor
      ctx.strokeStyle = isReady ? 'rgba(0, 255, 136, 0.45)' : 'rgba(0, 240, 255, 0.28)';
      ctx.lineWidth = (isReady ? 2.0 : 1.4) / Math.sqrt(Math.max(0.2, zoom));
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.setLineDash([]);

      if (!isReady) {
        // Animated ship flying along the corridor (with slight perpendicular lane offset if multiple ships share route)
        const ang = Math.atan2(p.y, p.x);
        const laneOff = ((idx % 3) - 1) * 14;
        const sx = p.x * progress - Math.sin(ang) * laneOff;
        const sy = p.y * progress + Math.cos(ang) * laneOff;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-6, -6);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-6, 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#e2e8f0';
        ctx.font = `800 ${Math.round(9.5 * uiScale)}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(`${Math.round(progress * 100)}%`, sx, sy - 11 * uiScale);
      }
    });

    // 2. Render all 6 Mining Destination Planets
    for (const p of planets) {
      const aura = ctx.createRadialGradient(p.x, p.y, p.radius * 0.25, p.x, p.y, p.radius * 1.9);
      aura.addColorStop(0, p.color + '44');
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(p.x, p.y);
      const grad = ctx.createRadialGradient(-p.radius * 0.3, -p.radius * 0.3, p.radius * 0.12, 0, 0, p.radius);
      grad.addColorStop(0, p.coreColor);
      grad.addColorStop(0.45, p.color);
      grad.addColorStop(1, p.darkColor);
      ctx.fillStyle = grad;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = `bold ${Math.round(p.radius * 0.65)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.icon, 0, 1);
      ctx.restore();

      // Planet Label
      ctx.fillStyle = p.coreColor;
      ctx.font = `900 ${Math.round(10.5 * uiScale)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`${p.icon} ${p.name} (${p.durationLabel})`, p.x, p.y - p.radius - 10 * uiScale);
    }

    // 3. Render Orbiting Anti-Clicker 🎁 CLAIM Loot Pods around each ready destination planet
    const pulse = 0.5 + 0.5 * Math.sin(t * 4.2);
    readyExps.forEach((exp, idx) => {
      const p = this.getMiningPlanetByType(exp.type);
      if (!p) return;
      const pod = this.getOrbitingClaimPodPos(p.x, p.y, p.radius + 22, idx + 1, 0.88, nowMs);

      ctx.save();
      ctx.translate(pod.x, pod.y);
      ctx.fillStyle = 'rgba(0, 255, 136, 0.25)';
      ctx.strokeStyle = '#00ff88';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, 13 + pulse * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🎁', 0, 1);
      ctx.restore();

      ctx.fillStyle = '#00ff88';
      ctx.font = `900 ${Math.round(9 * uiScale)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('CLAIM', pod.x, pod.y - 16 * uiScale);
    });

    // 4. Render Orbiting Anti-Clicker 🎁 READY Pod around Central Outpost Hub (0, 0) when any mission is ready
    if (readyExps.length > 0) {
      const hubPod = this.getOrbitingClaimPodPos(0, 0, 78, 0, 0.72, nowMs);
      ctx.strokeStyle = 'rgba(0, 255, 136, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, 78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.save();
      ctx.translate(hubPod.x, hubPod.y);
      ctx.fillStyle = 'rgba(0, 255, 136, 0.32)';
      ctx.strokeStyle = '#00ff88';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 16 + pulse * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🎁', 0, 1);
      ctx.restore();

      ctx.fillStyle = '#00ff88';
      ctx.font = `900 ${Math.round(9.5 * uiScale)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`CLAIM ${readyExps.length > 1 ? `ALL (${readyExps.length})` : 'LOOT'}`, hubPod.x, hubPod.y - 20 * uiScale);
    }

    ctx.restore();
  }

  drawFloatingRadarPgtToken2D(ctx) {
    const ps = window.polySpace;
    if (!ps || !ps._radarPgtCoinSpawned || !ps._radarPgtTokenNormalized) return;
    const { angle, dist } = ps._radarPgtTokenNormalized;
    const tokenX = Math.cos(angle) * dist;
    const bobY = Math.sin(Date.now() / 320) * 3.5;
    const tokenY = Math.sin(angle) * dist + bobY;

    ctx.save();
    ctx.translate(tokenX, tokenY);

    // 1. Pulsing Outer Aura
    const pulse = 16 + Math.sin(Date.now() / 200) * 3;
    const auraGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, pulse + 6);
    auraGrad.addColorStop(0, 'rgba(0, 240, 255, 0.45)');
    auraGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.3)');
    auraGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, 0, pulse + 6, 0, Math.PI * 2);
    ctx.fill();

    // 2. Rotating Hologram Ring
    const rot = (Date.now() / 1500) % (Math.PI * 2);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 7, rot, 0, Math.PI * 2);
    ctx.stroke();

    // 3. Official Circular PGT Token
    const tokenRadius = 13;
    if (ps._pgtTokenImg && ps._pgtTokenImg.complete && ps._pgtTokenImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, tokenRadius, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(ps._pgtTokenImg, -tokenRadius, -tokenRadius, tokenRadius * 2, tokenRadius * 2);
      ctx.restore();
    } else {
      ctx.fillStyle = '#7c3aed';
      ctx.beginPath();
      ctx.arc(0, 0, tokenRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PGT', 0, 0);
    }

    // 4. Neon Cyan Glow Border
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 1.8;
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(0, 0, tokenRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.restore();
  }

  openTacticalDuel() {
    if (!this.selectedPilot) return;
    this._postingOpenDuel = false;
    this.acceptingDuelId = null;
    if (this.duelAnimId) {
      cancelAnimationFrame(this.duelAnimId);
      this.duelAnimId = null;
    }
    const isBot = Boolean(this.selectedPilot.isBot);
    document.getElementById('duel-title').innerText = isBot
      ? `🤖 SPARRING vs. ${this.selectedPilot.name.toUpperCase()} (0 PGT • Equal 1,000 HP)`
      : `⚔️ CHALLENGE ${this.selectedPilot.name.toUpperCase()} (60s • Equal 1,000 HP • 5% Fee)`;
    const wagerSel = document.getElementById('duel-wager');
    if (wagerSel) {
      if (isBot) {
        wagerSel.value = '0';
        wagerSel.disabled = true;
      } else {
        wagerSel.disabled = false;
      }
    }
    const submitBtn = document.getElementById('btn-duel-submit');
    if (submitBtn) submitBtn.innerText = isBot ? '🔥 LOCK & FIGHT BOT' : '🔥 LOCK & SEND 60s DUEL';
    document.getElementById('duel-setup-phase').style.display = 'block';
    document.getElementById('duel-playback-phase').style.display = 'none';
    document.getElementById('tactical-duel-modal').style.display = 'flex';
    this.renderDuelSelector();
  }

  closeTacticalDuel() {
    this._postingOpenDuel = false;
    this._duelSubmitInFlight = false;
    if (this.duelAnimId) {
      cancelAnimationFrame(this.duelAnimId);
      this.duelAnimId = null;
    }
    document.getElementById('tactical-duel-modal').style.display = 'none';
  }

  setDuelMove(kind, roundIdx, dir) {
    if (kind === 'atk') this.duelMyAttacks[roundIdx] = dir;
    else this.duelMyDefenses[roundIdx] = dir;
    this.renderDuelSelector();
  }

  randomizeDuelMoves() {
    const dirs = ['LEFT', 'TOP', 'RIGHT'];
    for (let r = 0; r < 3; r++) {
      this.duelMyAttacks[r] = dirs[Math.floor(Math.random() * 3)];
      this.duelMyDefenses[r] = dirs[Math.floor(Math.random() * 3)];
    }
    this.renderDuelSelector();
  }

  renderDuelSelector() {
    const wrap = document.getElementById('duel-rounds-selector');
    if (!wrap) return;
    const dirs = [
      { id: 'LEFT', label: '⬅️ LEFT' },
      { id: 'TOP', label: '⬆️ TOP' },
      { id: 'RIGHT', label: '➡️ RIGHT' }
    ];
    const w = Number(this.duelWins || 0);
    const l = Number(this.duelLosses || 0);
    const d = Number(this.duelDraws || 0);
    const total = w + l + d;
    const winPct = total > 0 ? Math.round((w / total) * 100) : 0;
    let html = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; background:rgba(0,240,255,0.06); border:1px solid rgba(0,240,255,0.22); border-radius:8px; padding:6px 10px; margin-bottom:2px; font-size:0.72rem;">
        <span style="color:#94a3b8; font-weight:800; text-transform:uppercase; letter-spacing:0.4px;">⚔️ Your PvP Duel Record</span>
        <span style="display:flex; align-items:center; gap:8px; font-weight:800;">
          <span style="color:#00ff88;">🏆 ${w}W</span>
          <span style="color:#ff4d79;">💀 ${l}L</span>
          <span style="color:#ffd700;">🤝 ${d}D</span>
          ${total > 0 ? `<span style="color:#38bdf8;">(${winPct}%)</span>` : ''}
        </span>
      </div>`;
    for (let r = 0; r < 3; r++) {
      html += `
        <div style="display:grid; grid-template-columns:68px 1fr; align-items:center; gap:10px; background:rgba(15,23,42,0.75); border:1px solid rgba(255,255,255,0.08); border-radius:8px; padding:8px 10px;">
          <span style="font-size:0.74rem; font-weight:900; color:var(--gold);">ROUND ${r + 1}</span>
          <div style="display:flex; flex-direction:column; gap:6px;">
            <div style="display:grid; grid-template-columns:34px 1fr; align-items:center; gap:6px;">
              <span style="font-size:0.68rem; color:#ff4d79; font-weight:800;">ATK:</span>
              <div class="vec-group" style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px;">
                ${dirs.map(d => `<button class="vec-btn ${this.duelMyAttacks[r] === d.id ? 'atk-active' : ''}" onclick="window.PolySpaceGalaxy.instance.setDuelMove('atk', ${r}, '${d.id}')">${d.label}</button>`).join('')}
              </div>
            </div>
            <div style="display:grid; grid-template-columns:34px 1fr; align-items:center; gap:6px;">
              <span style="font-size:0.68rem; color:var(--cyan); font-weight:800;">DEF:</span>
              <div class="vec-group" style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px;">
                ${dirs.map(d => `<button class="vec-btn ${this.duelMyDefenses[r] === d.id ? 'def-active' : ''}" onclick="window.PolySpaceGalaxy.instance.setDuelMove('def', ${r}, '${d.id}')">${d.label}</button>`).join('')}
              </div>
            </div>
          </div>
        </div>`;
    }
    wrap.innerHTML = html;
  }

  async startTacticalDuelPlayback() {
    // 0. Open Arena (24h public challenge at Colosseum Prime)
    if (this._postingOpenDuel) {
      if (this._duelSubmitInFlight) return;
      this._duelSubmitInFlight = true;
      try {
        const { sb, pid } = this._getSupabaseAndPlayerId();
        if (!(await this._hasAuthenticatedSession(sb, pid))) {
          this.showToast('⚠️ Sign in to post an Open Arena duel.');
          return;
        }
        const wager = parseInt(document.getElementById('duel-wager').value, 10) || 0;
        const { data, error } = await sb.rpc('create_polyspace_open_duel', {
          p_player_id: pid,
          p_wager_pgt: wager,
          p_attacks: this.duelMyAttacks,
          p_defenses: this.duelMyDefenses
        });
        if (error || !data || !data.success) {
          this.showToast(`❌ ${(data && data.error) || (error && error.message) || 'Could not post Open Arena duel.'}`);
          if (typeof this._showDuelArenaStatus === 'function') {
            this._showDuelArenaStatus((data && data.error) || (error && error.message) || 'Could not post Open Arena duel.', 'error');
          }
          return;
        }
        this._postingOpenDuel = false;
        if (data.new_balance !== undefined && window.appState) {
          window.appState.update({ balancePgt: parseFloat(parseFloat(data.new_balance).toFixed(2)) });
          if (typeof window.appState.syncUI === 'function') window.appState.syncUI();
        }
        const postedEntry = { id: data.duel_id, wager_pgt: wager, expires_at: data.expires_at };
        this.myOpenDuel = postedEntry;
        if (!Array.isArray(this.myOpenDuels)) this.myOpenDuels = [];
        this.myOpenDuels.unshift(postedEntry);
        if (this.livePresenceChannel) {
          this.livePresenceChannel.send({ type: 'broadcast', event: 'open_duel_update', payload: { duel_id: data.duel_id } });
        }
        this.closeTacticalDuel();
        this.showToast(`⚔️ 24h Open Arena duel posted (${wager} PGT)! Anyone can accept it at Colosseum Prime.`);
        if (typeof this.openDuelArenaModal === 'function') {
          await this.openDuelArenaModal('open');
          if (typeof this._showDuelArenaStatus === 'function') {
            this._showDuelArenaStatus(`✅ Posted! Waiting up to 24h for a challenger (${wager} PGT escrowed).`, 'success');
          }
        }
      } finally {
        this._duelSubmitInFlight = false;
      }
      return;
    }

    const rival = this.selectedPilot;
    if (!rival) return;

    // 1. Live PvP: Accepting an incoming 60s challenge OR a 24h Open Arena challenge
    if (this.acceptingDuelId) {
      const duelId = this.acceptingDuelId;
      this.acceptingDuelId = null;
      const { sb, pid } = this._getSupabaseAndPlayerId();
      const { data, error } = await sb.rpc('accept_polyspace_duel', {
        p_player_id: pid,
        p_duel_id: duelId,
        p_attacks: this.duelMyAttacks,
        p_defenses: this.duelMyDefenses
      });
      if (error || !data || !data.success) {
        this.showToast(`❌ ${(data && data.error) || (error && error.message) || 'Could not accept duel.'}`);
        this.closeTacticalDuel();
        if (typeof this.loadOpenDuelsFromDB === 'function') {
          const arenaModal = document.getElementById('duel-arena-modal');
          if (arenaModal && arenaModal.style.display === 'flex') this.loadOpenDuelsFromDB(false);
        }
        return;
      }
      if (data.new_balance !== undefined && window.appState) {
        window.appState.update({ balancePgt: parseFloat(parseFloat(data.new_balance).toFixed(2)) });
        if (typeof window.appState.syncUI === 'function') window.appState.syncUI();
      }
      if (typeof this._markDuelPlayed === 'function') this._markDuelPlayed(duelId);
      else this._playedDuelIds.add(String(duelId));
      if (this.livePresenceChannel && data.battle_log) {
        this.livePresenceChannel.send({ type: 'broadcast', event: 'duel_resolved', payload: { p1Id: data.battle_log.p1Id, p2Id: data.battle_log.p2Id } });
        if (data.battle_log.isOpen) {
          this.livePresenceChannel.send({ type: 'broadcast', event: 'open_duel_update', payload: { duel_id: duelId } });
        }
      }
      const arenaModal = document.getElementById('duel-arena-modal');
      if (arenaModal && arenaModal.style.display === 'flex' && typeof this.loadOpenDuelsFromDB === 'function') {
        this.loadOpenDuelsFromDB(false);
      } else if (data.battle_log && data.battle_log.isOpen) {
        this.openDuelCount = Math.max(0, Number(this.openDuelCount || 0) - 1);
        window._psgOpenDuelCount = this.openDuelCount;
        if (typeof window.updateSpaceNavBadge === 'function') window.updateSpaceNavBadge(false);
      }
      this.playServerDuelLog(data.battle_log, false);
      return;
    }

    // 2. Live PvP: Sending a 60-second challenge to a real online pilot
    if (!rival.isBot) {
      const { sb, pid } = this._getSupabaseAndPlayerId();
      const wager = parseInt(document.getElementById('duel-wager').value, 10) || 0;
      const { data, error } = await sb.rpc('create_polyspace_duel', {
        p_player_id: pid,
        p_opponent_id: rival.playerId || rival.id,
        p_wager_pgt: wager,
        p_attacks: this.duelMyAttacks,
        p_defenses: this.duelMyDefenses
      });
      if (error || !data || !data.success) {
        this.showToast(`❌ ${(data && data.error) || (error && error.message) || 'Could not send challenge.'}`);
        return;
      }
      if (data.new_balance !== undefined && window.appState) {
        window.appState.update({ balancePgt: parseFloat(parseFloat(data.new_balance).toFixed(2)) });
        if (typeof window.appState.syncUI === 'function') window.appState.syncUI();
      }
      this._waitingDuelId = data.duel_id;
      this._waitingDuelOpponent = rival.name;
      this._waitingDuelWager = wager;
      this._waitingDuelExpiresAt = data.expires_at ? new Date(data.expires_at).getTime() : (Date.now() + 60000);
      if (this.livePresenceChannel) {
        this.livePresenceChannel.send({ type: 'broadcast', event: 'duel_challenge', payload: { duel_id: data.duel_id, opponent_id: rival.playerId || rival.id } });
      }
      document.getElementById('duel-setup-phase').style.display = 'none';
      document.getElementById('duel-playback-phase').style.display = 'block';
      document.getElementById('duel-result-actions').style.display = 'none';
      document.getElementById('duel-p2-name').innerText = rival.name.toUpperCase();
      document.getElementById('duel-log-box').innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
          <span>⏳ <strong>Challenge sent to ${this._escapeHtml(rival.name)}!</strong> Waiting <strong style="color:#ffd700; font-variant-numeric:tabular-nums;"><span id="duel-wait-rem-sec">60</span>s</strong> to accept.</span>
          <button type="button" onclick="window.PolySpaceGalaxy.instance.cancelOutgoingDuel()" style="background:rgba(255,0,85,0.22); color:#ff94b4; border:1px solid #ff0055; border-radius:6px; padding:4px 10px; font-weight:800; font-size:0.72rem; cursor:pointer;">Cancel &amp; Refund</button>
        </div>
        <div style="width:100%; height:6px; background:rgba(255,255,255,0.08); border-radius:999px; overflow:hidden; margin-bottom:6px;">
          <div id="duel-wait-bar" style="width:100%; height:100%; background:linear-gradient(90deg, #00f0ff, #38bdf8); transition:width 0.25s linear;"></div>
        </div>
        <div style="font-size:0.7rem; color:#94a3b8;">${wager} PGT escrowed (5% fee on win). Closing this window keeps the challenge active until the timer hits 0s or you cancel.</div>
      `;
      this._startWaitingDuelTimer();
      this.showToast(`⚔️ Duel challenge sent to ${rival.name} (60s to accept)!`);
      return;
    }

    // 3. Calm Sparring Bot (0 PGT Friendly Practice Duel)
    const dirs = ['LEFT', 'TOP', 'RIGHT'];
    const rivalAtks = [0, 1, 2].map(() => dirs[Math.floor(Math.random() * 3)]);
    const rivalDefs = [0, 1, 2].map(() => dirs[Math.floor(Math.random() * 3)]);

    const myMaxHp = 1000;
    const rivalMaxHp = 1000;
    const myBaseDmg = 340;
    const rivalBaseDmg = 340;

    const rounds = [];
    let p1Hp = myMaxHp;
    let p2Hp = rivalMaxHp;
    for (let r = 0; r < 3; r++) {
      const p1Atk = this.duelMyAttacks[r];
      const p1Def = this.duelMyDefenses[r];
      const p2Atk = rivalAtks[r];
      const p2Def = rivalDefs[r];

      const p1BlockedByP2 = (p1Atk === p2Def);
      const p2BlockedByP1 = (p2Atk === p1Def);

      const dmgToP2 = p1BlockedByP2 ? (90 + Math.floor(Math.random() * 25)) : (320 + Math.floor(Math.random() * 41));
      const dmgToP1 = p2BlockedByP1 ? (90 + Math.floor(Math.random() * 25)) : (320 + Math.floor(Math.random() * 41));

      const startP1 = p1Hp;
      const startP2 = p2Hp;
      p2Hp = Math.max(0, p2Hp - dmgToP2);
      p1Hp = Math.max(0, p1Hp - dmgToP1);

      rounds.push({
        num: r + 1,
        p1Atk, p1Def, p2Atk, p2Def,
        p1BlockedByP2, p2BlockedByP1,
        dmgToP2, dmgToP1,
        startP1, startP2,
        endP1: p1Hp, endP2: p2Hp
      });
    }

    const wager = 0;
    const winner = p1Hp > p2Hp ? 'p1' : (p2Hp > p1Hp ? 'p2' : 'draw');

    document.getElementById('duel-setup-phase').style.display = 'none';
    document.getElementById('duel-playback-phase').style.display = 'block';
    document.getElementById('duel-result-actions').style.display = 'none';
    const p1NameEl = document.getElementById('duel-p1-name');
    if (p1NameEl) p1NameEl.innerText = 'YOUR FLAGSHIP';
    document.getElementById('duel-p2-name').innerText = rival.name.toUpperCase();
    document.getElementById('duel-log-box').innerHTML = '⚡ Initializing tactical battle simulation...';

    this.duelSim = {
      rival,
      rounds,
      myMaxHp,
      rivalMaxHp,
      wager,
      winner,
      startTime: performance.now(),
      roundDuration: 3400, // 3 rounds × 3.4s = ~10.2s clear tactical playback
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

  animateDuelFrame(now) {
    const sim = this.duelSim;
    if (!sim || !Array.isArray(sim.rounds) || sim.rounds.length === 0) return;
    const canvas = document.getElementById('duel-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    const elapsed = Math.max(0, now - sim.startTime);
    const totalDur = sim.roundDuration * sim.rounds.length;
    const rIdx = Math.max(0, Math.min(sim.rounds.length - 1, Math.floor(elapsed / sim.roundDuration)));
    const rProg = Math.max(0, Math.min(1, (elapsed - rIdx * sim.roundDuration) / sim.roundDuration));
    const rd = sim.rounds[rIdx];
    if (!rd) return;

    const dirIcon = (dir) => (dir === 'LEFT' ? '⬅️' : (dir === 'TOP' ? '⬆️' : '➡️'));
    const dirLabel = (dir) => (dir === 'LEFT' ? '◀ LEFT' : (dir === 'TOP' ? '▲ TOP' : 'RIGHT ▶'));
    const laneX = (dir) => (dir === 'LEFT' ? 178 : (dir === 'TOP' ? 285 : 392));
    const hashSeed = (n) => {
      const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
    const drawRoundedRect = (x, y, rw, rh, rad) => {
      const r = Math.min(rad, rw / 2, rh / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + rw - r, y);
      ctx.quadraticCurveTo(x + rw, y, x + rw, y + r);
      ctx.lineTo(x + rw, y + rh - r);
      ctx.quadraticCurveTo(x + rw, y + rh, x + rw - r, y + rh);
      ctx.lineTo(x + r, y + rh);
      ctx.quadraticCurveTo(x, y + rh, x, y + rh - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };
    const truncLabel = (txt, maxLen) => {
      const str = String(txt || '').trim();
      return str.length > maxLen ? `${str.slice(0, maxLen - 1)}…` : str;
    };

    const impactAt = 0.56;
    const isImpacted = rProg >= impactAt;

    // Update HP bars at impact moment
    const curP1 = isImpacted ? rd.endP1 : rd.startP1;
    const curP2 = isImpacted ? rd.endP2 : rd.startP2;
    const p1HpTxt = document.getElementById('duel-p1-hp-txt');
    const p1HpBar = document.getElementById('duel-p1-hp-bar');
    const p2HpTxt = document.getElementById('duel-p2-hp-txt');
    const p2HpBar = document.getElementById('duel-p2-hp-bar');
    const roundBadge = document.getElementById('duel-round-badge');
    if (p1HpTxt) p1HpTxt.innerText = `${curP1} / ${sim.myMaxHp}`;
    if (p1HpBar) p1HpBar.style.width = `${(curP1 / sim.myMaxHp) * 100}%`;
    if (p2HpTxt) p2HpTxt.innerText = `${curP2} / ${sim.rivalMaxHp}`;
    if (p2HpBar) p2HpBar.style.width = `${(curP2 / sim.rivalMaxHp) * 100}%`;
    if (roundBadge) {
      roundBadge.innerText = elapsed >= totalDur
        ? (sim.isSpectator
            ? (sim.winner === 'p1' ? `🏆 ${sim.p1Name || 'P1'} WINS` : sim.winner === 'p2' ? `🏆 ${sim.p2Name || 'P2'} WINS` : '🤝 DRAW')
            : (sim.winner === 'p1' ? '🏆 VICTORY' : sim.winner === 'p2' ? '💀 DEFEAT' : '🤝 DRAW'))
        : `ROUND ${rd.num} / 3`;
    }

    // Update round text log once per round impact
    if (isImpacted && sim.lastLoggedRound < rIdx) {
      sim.lastLoggedRound = rIdx;
      const lines = [];
      const p1Lbl = sim.isSpectator ? this._escapeHtml(sim.p1Name || 'P1') : 'You';
      const p2Lbl = sim.isSpectator ? this._escapeHtml(sim.p2Name || 'P2') : 'Rival';
      const p2DefLbl = sim.isSpectator ? `${p2Lbl} DEF` : 'DEF';
      const p1DefLbl = sim.isSpectator ? `${p1Lbl} DEF` : 'your DEF';
      for (let k = 0; k <= rIdx; k++) {
        const rk = sim.rounds[k];
        const myRes = rk.p1BlockedByP2 ? `🛡️ Blocked (-${rk.dmgToP2})` : `💥 HIT (-${rk.dmgToP2})`;
        const rvRes = rk.p2BlockedByP1 ? `🛡️ Blocked (-${rk.dmgToP1})` : `💥 HIT (-${rk.dmgToP1})`;
        lines.push(`<strong>R${rk.num}:</strong> ${p1Lbl} ATK <b>${dirIcon(rk.p1Atk)} ${rk.p1Atk}</b> vs ${p2DefLbl} <b>${dirIcon(rk.p2Def)} ${rk.p2Def}</b> → ${myRes} | ${p2Lbl} ATK <b>${dirIcon(rk.p2Atk)} ${rk.p2Atk}</b> vs ${p1DefLbl} <b>${dirIcon(rk.p1Def)} ${rk.p1Def}</b> → ${rvRes}`);
      }
      const logBox = document.getElementById('duel-log-box');
      if (logBox) logBox.innerHTML = lines.join('<br/>');
    }

    const p1Color = '#00f0ff';
    const rivalColor = (sim.rival && sim.rival.color) || '#ff2d78';

    // Subtle screen shake on direct hit impact
    const shake = (rProg >= impactAt && rProg <= 0.78 && (!rd.p1BlockedByP2 || !rd.p2BlockedByP1))
      ? (Math.random() - 0.5) * 5 : 0;

    ctx.save();
    ctx.translate(shake, shake * 0.7);

    // 1. Deep Space Arena Background + Dual Nebula Glows
    ctx.fillStyle = '#030816';
    ctx.fillRect(-10, -10, w + 20, h + 20);

    const topNebula = ctx.createRadialGradient(285, 36, 12, 285, 36, 210);
    topNebula.addColorStop(0, `${rivalColor}28`);
    topNebula.addColorStop(1, 'rgba(3,8,22,0)');
    ctx.fillStyle = topNebula;
    ctx.fillRect(0, 0, w, h);

    const botNebula = ctx.createRadialGradient(285, h - 36, 12, 285, h - 36, 210);
    botNebula.addColorStop(0, 'rgba(0,240,255,0.16)');
    botNebula.addColorStop(1, 'rgba(3,8,22,0)');
    ctx.fillStyle = botNebula;
    ctx.fillRect(0, 0, w, h);

    // 2-layer deterministic parallax starfield
    for (let i = 0; i < 46; i++) {
      const layer = i % 2 === 0 ? 1 : 0.45;
      const sx = hashSeed(i * 3.1 + 1) * w;
      const sy = ((hashSeed(i * 5.7 + 2) * h) + elapsed * 0.012 * layer) % h;
      const sz = layer > 0.7 ? 1.8 : 1.1;
      ctx.fillStyle = i % 5 === 0 ? 'rgba(0,240,255,0.45)' : (i % 7 === 0 ? 'rgba(255,77,121,0.38)' : 'rgba(255,255,255,0.28)');
      ctx.fillRect(sx, sy, sz, sz);
    }

    // 2. Three Physical Vertical Tactical Lanes (LEFT | TOP | RIGHT)
    const lanes = ['LEFT', 'TOP', 'RIGHT'];
    const laneW = 92;
    const laneTop = 14;
    const laneH = h - 28;
    const midY = h / 2;

    // Arena center frame divider glow
    ctx.save();
    ctx.strokeStyle = 'rgba(148,163,184,0.12)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(124, midY);
    ctx.lineTo(446, midY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    lanes.forEach((lane) => {
      const cx = laneX(lane);
      const lx = cx - laneW / 2;
      const p1AtkHere = rd.p1Atk === lane;
      const p2AtkHere = rd.p2Atk === lane;
      const p1DefHere = rd.p1Def === lane;
      const p2DefHere = rd.p2Def === lane;
      const atkActive = rProg < 0.78 && (p1AtkHere || p2AtkHere);
      const contested = atkActive && p1AtkHere && p2AtkHere;

      ctx.save();
      drawRoundedRect(lx, laneTop, laneW, laneH, 8);
      if (contested) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.085)';
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.50)';
      } else if (atkActive && p1AtkHere) {
        ctx.fillStyle = 'rgba(0, 240, 255, 0.07)';
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.42)';
      } else if (atkActive && p2AtkHere) {
        ctx.fillStyle = 'rgba(255, 45, 120, 0.075)';
        ctx.strokeStyle = `${rivalColor}6e`;
      } else {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      }
      ctx.lineWidth = atkActive ? 1.6 : 1;
      ctx.fill();
      ctx.stroke();

      // Vertical center guide rail inside each lane
      ctx.strokeStyle = contested
        ? 'rgba(250, 204, 21, 0.25)'
        : (atkActive ? 'rgba(226, 232, 240, 0.18)' : 'rgba(148, 163, 184, 0.08)');
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(cx, laneTop + 10);
      ctx.lineTo(cx, laneTop + laneH - 10);
      ctx.stroke();
      ctx.setLineDash([]);

      // Crisp midfield lane badge pill (◀ LEFT / ▲ TOP / RIGHT ▶)
      const isLit = atkActive || p1DefHere || p2DefHere;
      const pillW = 68;
      const pillH = 20;
      drawRoundedRect(cx - pillW / 2, midY - pillH / 2, pillW, pillH, 10);
      if (contested) {
        ctx.fillStyle = 'rgba(66, 32, 6, 0.92)';
        ctx.strokeStyle = '#facc15';
      } else if (atkActive && p1AtkHere) {
        ctx.fillStyle = 'rgba(8, 47, 73, 0.92)';
        ctx.strokeStyle = p1Color;
      } else if (atkActive && p2AtkHere) {
        ctx.fillStyle = 'rgba(76, 5, 25, 0.92)';
        ctx.strokeStyle = rivalColor;
      } else if (p1DefHere || p2DefHere) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = p1DefHere ? 'rgba(0,240,255,0.55)' : `${rivalColor}88`;
      } else {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
      }
      ctx.lineWidth = isLit ? 1.5 : 1;
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = contested
        ? '#fde047'
        : (atkActive ? '#ffffff' : (isLit ? '#e2e8f0' : '#64748b'));
      ctx.font = 'bold 9.5px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(dirLabel(lane), cx, midY + 0.5);
      ctx.restore();
    });

    // 3. Left & Right Per-Ship Tactical Move HUD Cards
    const drawHudCard = (x, headerTitle, posTag, color, atkDir, defDir, defMatched, dmgTaken, wasBlocked) => {
      const cardY = 14;
      const cardW = 104;
      const cardH = h - 28;
      ctx.save();
      drawRoundedRect(x, cardY, cardW, cardH, 10);
      ctx.fillStyle = 'rgba(6, 12, 28, 0.86)';
      ctx.strokeStyle = `${color}66`;
      ctx.lineWidth = 1.4;
      ctx.fill();
      ctx.stroke();

      // Top accent strip
      drawRoundedRect(x + 1, cardY + 1, cardW - 2, 4, 3);
      ctx.fillStyle = color;
      ctx.fill();

      // Header
      ctx.fillStyle = color;
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(truncLabel(headerTitle, 13), x + cardW / 2, cardY + 13);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 8px monospace';
      ctx.fillText(posTag, x + cardW / 2, cardY + 28);

      // ATK Box
      const atkY = cardY + 52;
      drawRoundedRect(x + 8, atkY, cardW - 16, 48, 7);
      ctx.fillStyle = 'rgba(255, 77, 121, 0.09)';
      ctx.strokeStyle = 'rgba(255, 77, 121, 0.42)';
      ctx.lineWidth = 1;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fda4af';
      ctx.font = 'bold 8.5px monospace';
      ctx.fillText('⚔️ ATK', x + cardW / 2, atkY + 7);
      drawRoundedRect(x + 14, atkY + 22, cardW - 28, 20, 6);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = '#ff4d79';
      ctx.lineWidth = 1.2;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText(dirLabel(atkDir), x + cardW / 2, atkY + 32.5);

      // DEF Box (lights up emerald/cyan when blocking!)
      const defY = cardY + 112;
      const showMatched = isImpacted && defMatched;
      drawRoundedRect(x + 8, defY, cardW - 16, 56, 7);
      ctx.fillStyle = showMatched ? 'rgba(0, 255, 136, 0.16)' : 'rgba(0, 240, 255, 0.08)';
      ctx.strokeStyle = showMatched ? '#00ff88' : 'rgba(0, 240, 255, 0.4)';
      ctx.lineWidth = showMatched ? 1.8 : 1;
      ctx.fill();
      ctx.stroke();
      ctx.textBaseline = 'top';
      ctx.fillStyle = showMatched ? '#6ee7b7' : '#7dd3fc';
      ctx.font = 'bold 8.5px monospace';
      ctx.fillText('🛡️ DEF', x + cardW / 2, defY + 7);
      drawRoundedRect(x + 14, defY + 22, cardW - 28, 20, 6);
      ctx.fillStyle = showMatched ? 'rgba(6, 78, 59, 0.95)' : 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = showMatched ? '#00ff88' : '#00f0ff';
      ctx.lineWidth = 1.2;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText(dirLabel(defDir), x + cardW / 2, defY + 32.5);
      if (showMatched) {
        ctx.fillStyle = '#00ff88';
        ctx.font = 'bold 7.5px monospace';
        ctx.fillText('BLOCKED!', x + cardW / 2, defY + 49);
      }

      // Impact Result Footer
      const resY = cardY + 184;
      drawRoundedRect(x + 8, resY, cardW - 16, 46, 7);
      if (isImpacted) {
        ctx.fillStyle = wasBlocked ? 'rgba(14, 165, 233, 0.16)' : 'rgba(225, 29, 72, 0.18)';
        ctx.strokeStyle = wasBlocked ? '#38bdf8' : '#ff4d79';
        ctx.lineWidth = 1.4;
        ctx.fill();
        ctx.stroke();
        ctx.textBaseline = 'top';
        ctx.fillStyle = wasBlocked ? '#7dd3fc' : '#fda4af';
        ctx.font = 'bold 8px monospace';
        ctx.fillText(wasBlocked ? '🛡️ DEFLECTED' : '💥 HULL HIT', x + cardW / 2, resY + 8);
        ctx.fillStyle = wasBlocked ? '#38bdf8' : '#ff6b8b';
        ctx.font = 'bold 14px monospace';
        ctx.fillText(`-${dmgTaken}`, x + cardW / 2, resY + 22);
      } else {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1;
        ctx.fill();
        ctx.stroke();
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 8.5px monospace';
        ctx.fillText(rProg < 0.18 ? '🎯 LOCKING...' : '⚡ INCOMING', x + cardW / 2, resY + 23);
      }
      ctx.restore();
    };

    const p1CardTitle = sim.isSpectator ? (sim.p1Name || 'PILOT 1') : 'YOUR MOVES';
    const p2CardTitle = sim.isSpectator ? (sim.p2Name || 'PILOT 2') : 'RIVAL MOVES';
    drawHudCard(8, p1CardTitle, '▲ BOTTOM SHIP', p1Color, rd.p1Atk, rd.p1Def, rd.p2BlockedByP1, rd.dmgToP1, rd.p2BlockedByP1);
    drawHudCard(w - 112, p2CardTitle, '▼ TOP SHIP', rivalColor, rd.p2Atk, rd.p2Def, rd.p1BlockedByP2, rd.dmgToP2, rd.p1BlockedByP2);

    // 4. Vertical Face-Off Ship Coordinates & Recoil
    const sway = Math.sin(elapsed / 420) * 3.5;
    const hitT = isImpacted ? Math.min(1, (rProg - impactAt) / 0.28) : 0;
    const p1Recoil = (isImpacted && rProg <= 0.84 && !rd.p2BlockedByP1) ? Math.sin(hitT * Math.PI) * 10 : 0;
    const p2Recoil = (isImpacted && rProg <= 0.84 && !rd.p1BlockedByP2) ? Math.sin(hitT * Math.PI) * 10 : 0;

    const p2x = 285 + sway;
    const p2y = 40 - p2Recoil;
    const p1x = 285 - sway;
    const p1y = 230 + p1Recoil;
    const p2ShieldY = 82;
    const p1ShieldY = 188;

    // 5. Three Aligned Shield Bays per Ship
    const drawShieldBays = (shieldY, facingUp, defDir, color, blocked) => {
      lanes.forEach((lane) => {
        const bx = laneX(lane);
        const isDef = lane === defDir;
        ctx.save();
        if (!isDef) {
          // Subtle dashed bracket for unshielded bay
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          if (facingUp) ctx.arc(bx, shieldY + 26, 36, -Math.PI * 0.72, -Math.PI * 0.28);
          else ctx.arc(bx, shieldY - 26, 36, Math.PI * 0.28, Math.PI * 0.72);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          const isBlockFlash = blocked && isImpacted;
          const imp = isBlockFlash ? Math.min(1, (rProg - impactAt) / 0.44) : 0;
          const arcCy = facingUp ? shieldY + 28 : shieldY - 28;
          const arcR = 39 + (isBlockFlash ? Math.sin(imp * Math.PI) * 4 : 0);
          const sAng = facingUp ? -Math.PI * 0.76 : Math.PI * 0.24;
          const eAng = facingUp ? -Math.PI * 0.24 : Math.PI * 0.76;

          // Translucent plasma barrier band
          ctx.beginPath();
          ctx.arc(bx, arcCy, arcR, sAng, eAng);
          ctx.arc(bx, arcCy, arcR - 9, eAng, sAng, true);
          ctx.closePath();
          ctx.fillStyle = isBlockFlash ? 'rgba(255,255,255,0.38)' : `${color}2b`;
          ctx.fill();

          // Outer glowing shield arc
          ctx.strokeStyle = isBlockFlash ? '#ffffff' : color;
          ctx.lineWidth = isBlockFlash ? 4.8 : 3.2;
          ctx.shadowColor = isBlockFlash ? '#38bdf8' : color;
          ctx.shadowBlur = isBlockFlash ? 20 : 12;
          ctx.beginPath();
          ctx.arc(bx, arcCy, arcR, sAng, eAng);
          ctx.stroke();

          // White hot inner rim
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = isBlockFlash ? 0.95 : 0.55;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(bx, arcCy, arcR - 3.5, sAng + 0.08, eAng - 0.08);
          ctx.stroke();
          ctx.globalAlpha = 1;

          // Segmented energy ticks
          ctx.shadowBlur = 0;
          ctx.strokeStyle = isBlockFlash ? '#e0f2fe' : `${color}bb`;
          ctx.lineWidth = 1.2;
          for (let ti = 1; ti <= 3; ti++) {
            const ta = sAng + ((eAng - sAng) * ti) / 4;
            ctx.beginPath();
            ctx.moveTo(bx + Math.cos(ta) * (arcR - 8), arcCy + Math.sin(ta) * (arcR - 8));
            ctx.lineTo(bx + Math.cos(ta) * (arcR + 1), arcCy + Math.sin(ta) * (arcR + 1));
            ctx.stroke();
          }

          // Crisp 🛡️ DEF tag
          ctx.fillStyle = isBlockFlash ? '#ffffff' : (facingUp ? '#7dd3fc' : '#fda4af');
          ctx.font = 'bold 8.5px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🛡️ DEF', bx, facingUp ? shieldY + 6 : shieldY - 6);

          // Expanding deflection shockwave + deterministic ricochet sparks
          if (isBlockFlash) {
            ctx.globalAlpha = Math.max(0, 1 - imp);
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(bx, shieldY + (facingUp ? -6 : 6), 8 + imp * 26, 0, Math.PI * 2);
            ctx.stroke();

            for (let si = 0; si < 10; si++) {
              const spread = (si / 9 - 0.5) * Math.PI * 0.9;
              const ang = (facingUp ? -Math.PI / 2 : Math.PI / 2) + spread;
              const dist = 10 + imp * (22 + hashSeed(rIdx * 31 + si * 7) * 20);
              const px = bx + Math.cos(ang) * dist;
              const py = (shieldY + (facingUp ? -6 : 6)) + Math.sin(ang) * dist;
              ctx.strokeStyle = si % 2 === 0 ? '#ffffff' : '#38bdf8';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(px - Math.cos(ang) * 7, py - Math.sin(ang) * 7);
              ctx.stroke();
            }
          }
        }
        ctx.restore();
      });
    };

    drawShieldBays(p1ShieldY, true, rd.p1Def, p1Color, rd.p2BlockedByP1);
    drawShieldBays(p2ShieldY, false, rd.p2Def, rivalColor, rd.p1BlockedByP2);

    // 6. Detailed Top-Down Sci-Fi Starships
    const drawDuelShip = (x, y, facingUp, primaryColor, hitFlashAlpha) => {
      ctx.save();
      ctx.translate(x, y);
      if (!facingUp) ctx.rotate(Math.PI);

      // Dual pulsing ion thruster flames behind the rear
      const flameH = 11 + Math.sin(elapsed / 45) * 4;
      [-8, 8].forEach((tx) => {
        const fg = ctx.createLinearGradient(tx, 16, tx, 16 + flameH + 5);
        fg.addColorStop(0, '#ffffff');
        fg.addColorStop(0.35, primaryColor);
        fg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(tx - 3.5, 16);
        ctx.lineTo(tx, 16 + flameH + 5);
        ctx.lineTo(tx + 3.5, 16);
        ctx.closePath();
        ctx.fill();
      });

      // Wing cannon pods
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 1.4;
      ctx.fillRect(-25, 0, 5, 12);
      ctx.strokeRect(-25, 0, 5, 12);
      ctx.fillRect(20, 0, 5, 12);
      ctx.strokeRect(20, 0, 5, 12);

      // Main swept-wing hull
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 2.1;
      ctx.shadowColor = primaryColor;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(8, -8);
      ctx.lineTo(28, 8);
      ctx.lineTo(22, 16);
      ctx.lineTo(10, 12);
      ctx.lineTo(6, 17);
      ctx.lineTo(-6, 17);
      ctx.lineTo(-10, 12);
      ctx.lineTo(-22, 16);
      ctx.lineTo(-28, 8);
      ctx.lineTo(-8, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Inner metallic ridge lines
      ctx.strokeStyle = `${primaryColor}66`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(0, 14);
      ctx.moveTo(-16, 10);
      ctx.lineTo(-6, -4);
      ctx.moveTo(16, 10);
      ctx.lineTo(6, -4);
      ctx.stroke();

      // Glowing Gold Cockpit Canopy
      ctx.fillStyle = '#ffd700';
      ctx.shadowColor = '#ffd700';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.ellipse(0, -6, 3.6, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Direct-hit hull flash overlay
      if (hitFlashAlpha > 0.02) {
        ctx.globalAlpha = hitFlashAlpha;
        ctx.fillStyle = '#ffe4c4';
        ctx.beginPath();
        ctx.moveTo(0, -26);
        ctx.lineTo(8, -8);
        ctx.lineTo(28, 8);
        ctx.lineTo(22, 16);
        ctx.lineTo(6, 17);
        ctx.lineTo(-6, 17);
        ctx.lineTo(-22, 16);
        ctx.lineTo(-28, 8);
        ctx.lineTo(-8, -8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    };

    const flashDecay = (isImpacted && rProg <= 0.78) ? Math.max(0, 1 - (rProg - impactAt) / 0.22) * 0.85 : 0;
    const p1Flash = !rd.p2BlockedByP1 ? flashDecay : 0;
    const p2Flash = !rd.p1BlockedByP2 ? flashDecay : 0;

    drawDuelShip(p1x, p1y, true, p1Color, p1Flash);
    drawDuelShip(p2x, p2y, false, rivalColor, p2Flash);

    // 7. Three-Phase Volley Choreography (Lock-On → Flight → Impact & Damage Popups)
    const evalQuad = (t, p0x, p0y, p1cx, p1cy, p2ex, p2ey) => {
      const omt = 1 - t;
      return {
        x: omt * omt * p0x + 2 * omt * t * p1cx + t * t * p2ex,
        y: omt * omt * p0y + 2 * omt * t * p1cy + t * t * p2ey
      };
    };

    const sameLane = rd.p1Atk === rd.p2Atk;
    const drawVolley = (sx, sy, tx, ty, atkDir, color, blocked, shieldY, dmg, laneOffset, seedBase, isGoingUp) => {
      const ctrlX = laneX(atkDir) + laneOffset;
      const ctrlY = midY;
      const endX = blocked ? (laneX(atkDir) + laneOffset * 0.35) : tx;
      const endY = blocked ? (shieldY + (isGoingUp ? 4 : -4)) : ty;

      // Phase A: Lock-On (0.00 -> 0.18)
      if (rProg < 0.18) {
        const lp = rProg / 0.18;
        ctx.save();
        // Faint dashed laser guide line
        ctx.strokeStyle = `${color}55`;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Pulsing muzzle charge sphere at nose
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5 + lp * 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Pulsing target-lock reticle at chosen lane center
        const retR = 22 - lp * 7;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.45 + Math.sin(lp * Math.PI * 3) * 0.3;
        ctx.beginPath();
        ctx.arc(ctrlX, ctrlY, retR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ctrlX - retR - 4, ctrlY);
        ctx.lineTo(ctrlX - retR + 4, ctrlY);
        ctx.moveTo(ctrlX + retR - 4, ctrlY);
        ctx.lineTo(ctrlX + retR + 4, ctrlY);
        ctx.moveTo(ctrlX, ctrlY - retR - 4);
        ctx.lineTo(ctrlX, ctrlY - retR + 4);
        ctx.moveTo(ctrlX, ctrlY + retR - 4);
        ctx.lineTo(ctrlX, ctrlY + retR + 4);
        ctx.stroke();
        ctx.restore();
      }

      // Phase B: Volley Flight (0.18 -> 0.56)
      if (rProg >= 0.18 && rProg <= impactAt + 0.02) {
        const ft = Math.max(0, Math.min(1, (rProg - 0.18) / (impactAt - 0.18)));

        // Subtle trajectory arc behind shot
        ctx.save();
        ctx.strokeStyle = `${color}40`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
        ctx.stroke();
        ctx.setLineDash([]);

        // 6-step tapered glowing plasma comet tail
        for (let k = 6; k >= 1; k--) {
          const tt = Math.max(0, ft - k * 0.042);
          const pt = evalQuad(tt, sx, sy, ctrlX, ctrlY, endX, endY);
          const frac = 1 - k / 7;
          ctx.globalAlpha = frac * 0.58;
          ctx.fillStyle = k <= 2 ? '#ffffff' : color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.8 + frac * 5.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Head position & flight tangent for chevron arrow
        const head = evalQuad(ft, sx, sy, ctrlX, ctrlY, endX, endY);
        const prev = evalQuad(Math.max(0, ft - 0.025), sx, sy, ctrlX, ctrlY, endX, endY);
        const ang = Math.atan2(head.y - prev.y, head.x - prev.x);

        ctx.translate(head.x, head.y);
        ctx.rotate(ang);
        ctx.shadowColor = color;
        ctx.shadowBlur = 16;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-6, -6.5);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-6, 6.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(1, 0, 3.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Phase C: Impact Explosion / Deflection & Floating Damage (0.56 -> 1.00)
      if (isImpacted) {
        const imp = Math.min(1, (rProg - impactAt) / (1 - impactAt));
        ctx.save();
        if (!blocked) {
          // Direct hit fiery bloom + shockwave ring
          ctx.globalAlpha = Math.max(0, 1 - imp);
          const blast = ctx.createRadialGradient(endX, endY, 2, endX, endY, 12 + imp * 34);
          blast.addColorStop(0, '#ffffff');
          blast.addColorStop(0.35, '#fde047');
          blast.addColorStop(0.7, '#f97316');
          blast.addColorStop(1, 'rgba(239,68,68,0)');
          ctx.fillStyle = blast;
          ctx.beginPath();
          ctx.arc(endX, endY, 12 + imp * 34, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(endX, endY, 8 + imp * 38, 0, Math.PI * 2);
          ctx.stroke();

          // 14 deterministic radial spark streaks
          for (let si = 0; si < 14; si++) {
            const ang = (si / 14) * Math.PI * 2 + hashSeed(seedBase + si * 3) * 0.35;
            const speed = 26 + hashSeed(seedBase + si * 11) * 28;
            const dist = 6 + imp * speed;
            const px = endX + Math.cos(ang) * dist;
            const py = endY + Math.sin(ang) * dist;
            ctx.strokeStyle = si % 3 === 0 ? '#ffffff' : (si % 2 === 0 ? '#fde047' : '#f97316');
            ctx.lineWidth = 2.1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px - Math.cos(ang) * 8, py - Math.sin(ang) * 8);
            ctx.stroke();
          }
        } else {
          // Blocked cyan energy burst at shield impact point
          ctx.globalAlpha = Math.max(0, 1 - imp);
          const sGlow = ctx.createRadialGradient(endX, endY, 2, endX, endY, 10 + imp * 22);
          sGlow.addColorStop(0, '#ffffff');
          sGlow.addColorStop(0.45, '#38bdf8');
          sGlow.addColorStop(1, 'rgba(0,240,255,0)');
          ctx.fillStyle = sGlow;
          ctx.beginPath();
          ctx.arc(endX, endY, 10 + imp * 22, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Bold Outlined Floating Damage Number
        ctx.save();
        const floatFade = imp < 0.78 ? 1 : Math.max(0, (1 - imp) / 0.22);
        const riseDir = isGoingUp ? 1 : -1;
        const textX = Math.max(158, Math.min(412, endX));
        const textY = Math.max(24, Math.min(h - 22, endY + riseDir * (14 + imp * 24)));
        const dmgTxt = blocked ? `🛡️ -${dmg} BLOCKED` : `💥 -${dmg}`;
        ctx.globalAlpha = floatFade;
        ctx.font = blocked ? 'bold 11.5px monospace' : 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(2, 6, 23, 0.94)';
        ctx.strokeText(dmgTxt, textX, textY);
        ctx.fillStyle = blocked ? '#7dd3fc' : '#fde047';
        ctx.fillText(dmgTxt, textX, textY);
        ctx.restore();
      }
    };

    // P1 fires UP at P2; P2 fires DOWN at P1
    drawVolley(
      p1x, p1y - 25,
      p2x, p2y + 4,
      rd.p1Atk, p1Color, rd.p1BlockedByP2,
      p2ShieldY, rd.dmgToP2,
      sameLane ? -11 : 0, rIdx * 101 + 17, true
    );
    drawVolley(
      p2x, p2y + 25,
      p1x, p1y - 4,
      rd.p2Atk, rivalColor, rd.p2BlockedByP1,
      p1ShieldY, rd.dmgToP1,
      sameLane ? 11 : 0, rIdx * 101 + 59, false
    );

    // 8. Final Victory / Defeat / Draw Banner Overlay
    if (elapsed >= totalDur) {
      if (!sim.finished && !sim.isServerDuel && !sim.isReplay) {
        if (sim.winner === 'p1') {
          this.duelWins += 1;
          const duelXp = 150;
          this.awardCombatXp(duelXp, false);
        } else if (sim.winner === 'p2') {
          this.duelLosses += 1;
        } else {
          this.duelDraws += 1;
        }
      }
      sim.finished = true;

      const accent = sim.isSpectator
        ? (sim.winner === 'draw' ? '#ffd700' : '#00ff88')
        : (sim.winner === 'p1' ? '#00ff88' : (sim.winner === 'p2' ? '#ff4d79' : '#ffd700'));
      ctx.fillStyle = 'rgba(2, 6, 18, 0.80)';
      ctx.fillRect(0, h / 2 - 38, w, 76);
      ctx.fillStyle = accent;
      ctx.fillRect(0, h / 2 - 38, w, 2.5);
      ctx.fillRect(0, h / 2 + 35.5, w, 2.5);

      ctx.fillStyle = accent;
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const potWin = sim.payout ? Number(sim.payout) : Math.round(sim.wager * 1.9);
      const msg = sim.isSpectator
        ? (sim.winner === 'draw'
            ? '🤝 TACTICAL DRAW! Stakes Refunded'
            : `🏆 ${sim.winner === 'p1' ? (sim.p1Name || 'P1') : (sim.p2Name || 'P2')} WINS!${sim.wager > 0 ? ` (+${potWin} PGT)` : ''}`)
        : (sim.winner === 'p1'
            ? `🏆 VICTORY! ${sim.wager > 0 ? `+${potWin} PGT Won (5% Fee)` : 'Honor Earned!'}`
            : (sim.winner === 'p2' ? `💀 DEFEAT! ${sim.rival.name} outmaneuvered your fleet` : '🤝 TACTICAL DRAW! Stakes Refunded'));
      ctx.fillText(msg, w / 2, h / 2 + 1, w - 24);

      const rematchBtn = document.getElementById('btn-duel-rematch');
      const backArenaBtn = document.getElementById('btn-duel-back-arena');
      const showArenaReturn = Boolean(sim.isOpen || sim.isReplay);
      if (rematchBtn) rematchBtn.style.display = showArenaReturn ? 'none' : 'inline-flex';
      if (backArenaBtn) backArenaBtn.style.display = showArenaReturn ? 'inline-flex' : 'none';
      const resultActions = document.getElementById('duel-result-actions');
      if (resultActions) resultActions.style.display = 'flex';
    }

    ctx.restore();
  }

  fireFunLaser2D() {
    const s = this.ship2D;
    if (!s) return;
    this.funLaserCd2D = 0.12;
    const cos = Math.cos(s.angle);
    const sin = Math.sin(s.angle);
    const px = -sin;
    const py = cos;
    const boltSpeed = 1150;
    const noseDist = 18;
    const wingOffset = 7;

    for (const side of [-1, 1]) {
      const bx = s.x + cos * noseDist + px * wingOffset * side;
      const by = s.y + sin * noseDist + py * wingOffset * side;
      this.funLasers2D.push({
        x: bx,
        y: by,
        vx: cos * boltSpeed + (s.vx || 0) * 0.25,
        vy: sin * boltSpeed + (s.vy || 0) * 0.25,
        angle: s.angle,
        life: 0.75,
        maxLife: 0.75,
        color: side === -1 ? '#00f0ff' : '#ff4d94'
      });
      this.funSparks2D.push({
        x: bx,
        y: by,
        vx: cos * 140 + (Math.random() - 0.5) * 90,
        vy: sin * 140 + (Math.random() - 0.5) * 90,
        life: 0.18,
        maxLife: 0.18,
        color: '#ffffff'
      });
    }
    if (this.funLasers2D.length > 80) this.funLasers2D.splice(0, this.funLasers2D.length - 80);
  }

  renderFunLasers2D(ctx, zoom) {
    const invZ = 1 / Math.max(0.25, Math.sqrt(zoom || 1));
    if (this.funLasers2D && this.funLasers2D.length) {
      ctx.save();
      ctx.lineCap = 'round';
      for (const b of this.funLasers2D) {
        const alpha = Math.max(0, Math.min(1, b.life / b.maxLife));
        const len = 18 * invZ;
        const tx = b.x - Math.cos(b.angle) * len;
        const ty = b.y - Math.sin(b.angle) * len;
        ctx.strokeStyle = b.color;
        ctx.globalAlpha = alpha * 0.9;
        ctx.lineWidth = 3.2 * invZ;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 1.4 * invZ;
        ctx.beginPath();
        ctx.moveTo(b.x - Math.cos(b.angle) * len * 0.45, b.y - Math.sin(b.angle) * len * 0.45);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (this.funSparks2D && this.funSparks2D.length) {
      ctx.save();
      for (const sp of this.funSparks2D) {
        const alpha = Math.max(0, Math.min(1, sp.life / sp.maxLife));
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, Math.max(1.2, 2.8 * alpha * invZ), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  updateGalaxy2D(dt) {
    const s = this.ship2D;
    const maxSpeed = 360 + this.warpLevel * 18; // Warp level scales 2D galaxy cruise speed (+50% boost)
    const accel = maxSpeed * 0.9; // Smooth ~1.1s ramp up to maxSpeed
    const B = this.galaxyBound;

    // Desktop Arrow-Key Manual Flight
    const k = this.keys || {};
    const ix = (k['ArrowRight'] ? 1 : 0) - (k['ArrowLeft'] ? 1 : 0);
    const iy = (k['ArrowDown'] ? 1 : 0) - (k['ArrowUp'] ? 1 : 0);

    if (ix !== 0 || iy !== 0) {
      this._markOwnActivity();
      s.targetX = null;
      s.targetY = null;
      this.followShip2D = true;
      s._isManualThrust = true;

      const desiredAngle = Math.atan2(iy, ix);
      let diff = desiredAngle - s.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      s.angle += diff * Math.min(1, dt * 14);

      const mag = Math.hypot(ix, iy) || 1;
      const tvx = (ix / mag) * maxSpeed;
      const tvy = (iy / mag) * maxSpeed;
      const dvx = tvx - s.vx;
      const dvy = tvy - s.vy;
      const dmag = Math.hypot(dvx, dvy);
      const maxDelta = accel * dt;
      if (dmag <= maxDelta) {
        s.vx = tvx;
        s.vy = tvy;
      } else {
        s.vx += (dvx / dmag) * maxDelta;
        s.vy += (dvy / dmag) * maxDelta;
      }
      const nextPos = this.clampGalaxyPos(s.x + s.vx * dt, s.y + s.vy * dt, s.x, s.y);
      s.x = nextPos.x;
      s.y = nextPos.y;

      if (Math.random() < 0.75) {
        s.trail.push({ x: s.x, y: s.y, life: 1.0 });
      }
    } else if (s.targetX !== null && s.targetY !== null) {
      s._isManualThrust = false;
      const dx = s.targetX - s.x;
      const dy = s.targetY - s.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 6) {
        const desiredAngle = Math.atan2(dy, dx);
        // Smooth angular turn
        let diff = desiredAngle - s.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        s.angle += diff * Math.min(1, dt * 10);

        const desiredSpeed = Math.min(maxSpeed, dist * 4.5 + 90);
        const tvx = Math.cos(s.angle) * desiredSpeed;
        const tvy = Math.sin(s.angle) * desiredSpeed;
        const currentSpeed = Math.hypot(s.vx, s.vy);
        const dvx = tvx - s.vx;
        const dvy = tvy - s.vy;
        const dmag = Math.hypot(dvx, dvy);
        const steerRate = currentSpeed > desiredSpeed ? maxSpeed * 3.0 : accel;
        const maxDelta = steerRate * dt;
        if (dmag <= maxDelta) {
          s.vx = tvx;
          s.vy = tvy;
        } else {
          s.vx += (dvx / dmag) * maxDelta;
          s.vy += (dvy / dmag) * maxDelta;
        }
        const nextPos = this.clampGalaxyPos(s.x + s.vx * dt, s.y + s.vy * dt, s.x, s.y);
        s.x = nextPos.x;
        s.y = nextPos.y;

        if (Math.random() < 0.7) {
          s.trail.push({ x: s.x, y: s.y, life: 1.0 });
        }
      } else {
        s.x = s.targetX;
        s.y = s.targetY;
        s.vx = 0;
        s.vy = 0;
        s.targetX = null;
        s.targetY = null;
        if (Math.hypot(s.x - this._lastGiftPingX, s.y - this._lastGiftPingY) >= 140 && Date.now() - this._lastGiftPingAt >= 1800) {
          this.scanForGalacticGifts(false);
        }
      }
    } else {
      s._isManualThrust = false;
      if (Math.hypot(s.vx, s.vy) > 4) {
        const damp = Math.pow(0.02, dt);
        s.vx *= damp;
        s.vy *= damp;
        const nextPos = this.clampGalaxyPos(s.x + s.vx * dt, s.y + s.vy * dt, s.x, s.y);
        s.x = nextPos.x;
        s.y = nextPos.y;
      } else {
        s.vx = 0;
        s.vy = 0;
      }
    }

    // Heat-adaptive movement-gated Galactic Cache proximity scan (0 requests while idle!)
    const _scanDist = Math.hypot(s.x - this._lastGiftPingX, s.y - this._lastGiftPingY);
    const _scanElapsed = Date.now() - this._lastGiftPingAt;
    const _curHeat = this.giftHint || this.giftScanHeat || 'cold';
    const _reqDist = _curHeat === 'hot' ? 180 : (_curHeat === 'warm' ? 320 : 450);
    const _reqElapsed = _curHeat === 'hot' ? 2000 : (_curHeat === 'warm' ? 3000 : 4000);
    if (_scanDist >= _reqDist && _scanElapsed >= _reqElapsed) {
      this.scanForGalacticGifts(false);
    }

    // Cosmetic Spacebar Rapid-Fire Lasers (Just for fun!)
    this.funLaserCd2D = Math.max(0, (this.funLaserCd2D || 0) - dt);
    if (k['Space'] && this.funLaserCd2D <= 0) {
      this.fireFunLaser2D();
    }
    for (let i = this.funLasers2D.length - 1; i >= 0; i--) {
      const b = this.funLasers2D[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      let hit = false;
      for (const sys of this.solarSystems) {
        if (Math.hypot(b.x - sys.x, b.y - sys.y) <= sys.radius + 3) {
          hit = true;
          break;
        }
      }
      if (hit || b.life <= 0) {
        if (hit) {
          for (let p = 0; p < 5; p++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 50 + Math.random() * 140;
            this.funSparks2D.push({
              x: b.x,
              y: b.y,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              life: 0.28,
              maxLife: 0.28,
              color: b.color
            });
          }
        }
        this.funLasers2D.splice(i, 1);
      }
    }
    for (let i = this.funSparks2D.length - 1; i >= 0; i--) {
      const sp = this.funSparks2D[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.life -= dt;
      if (sp.life <= 0) this.funSparks2D.splice(i, 1);
    }

    // Smooth Radar -> Galaxy Zoom-Out Intro Transition
    if (this._introZoomTarget != null) {
      this.camZoom += (this._introZoomTarget - this.camZoom) * Math.min(1, dt * 3.8);
      if (Math.abs(this.camZoom - this._introZoomTarget) < 0.006) {
        this.camZoom = this._introZoomTarget;
        this._introZoomTarget = null;
      }
    }

    // Update thruster trail
    for (let i = s.trail.length - 1; i >= 0; i--) {
      s.trail[i].life -= dt * 1.4;
      if (s.trail[i].life <= 0) s.trail.splice(i, 1);
    }

    // Push our own live coordinates to Supabase Realtime Presence (throttled ~1.5s while moving, 0 traffic while parked)
    this.pushPresenceIfMoved(false);
    if (this.pendingIncomingDuel) {
      this.renderIncomingDuelBanner();
    }
    this.updateBossVfx(dt);

    // Update Calm Sparring Bot (idles, hops every 25-40s) & Smoothly Interpolate Real Online Pilots
    if (this.otherPilots) {
      const nowMs = performance.now();
      for (const pl of this.otherPilots) {
        const dx = pl.targetX - pl.x;
        const dy = pl.targetY - pl.y;
        const dist = Math.hypot(dx, dy);
        if (pl.isBot) {
          if (dist > 8) {
            const ang = Math.atan2(dy, dx);
            let diff = ang - pl.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            pl.angle += diff * Math.min(1, dt * 4);
            pl.x += Math.cos(pl.angle) * pl.speed * dt;
            pl.y += Math.sin(pl.angle) * pl.speed * dt;
            if (Math.random() < 0.25) pl.trail.push({ x: pl.x, y: pl.y, life: 1.0 });
          } else if (nowMs >= (pl.nextHopAt || 0)) {
            const a = Math.random() * Math.PI * 2;
            const r = 170 + Math.random() * 190;
            pl.targetX = Math.round(Math.cos(a) * r);
            pl.targetY = Math.round(Math.sin(a) * r);
            pl.nextHopAt = nowMs + 25000 + Math.random() * 15000;
          }
        } else {
          // Real online pilot: smooth 60 FPS lerp toward their latest Presence coordinates
          if (dist > 2) {
            pl.x += dx * Math.min(1, dt * 4.5);
            pl.y += dy * Math.min(1, dt * 4.5);
            if (dist > 14 && Math.random() < 0.35) pl.trail.push({ x: pl.x, y: pl.y, life: 1.0 });
          }
        }
        for (let k = pl.trail.length - 1; k >= 0; k--) {
          pl.trail[k].life -= dt * 1.6;
          if (pl.trail[k].life <= 0) pl.trail.splice(k, 1);
        }
      }
    }

    if (this.followShip2D) {
      this.camX += (s.x - this.camX) * Math.min(1, dt * 7);
      this.camY += (s.y - this.camY) * Math.min(1, dt * 7);
    }

    // Check proximity to solar systems to auto-show briefing
    for (const sys of this.solarSystems) {
      if (Math.hypot(s.x - sys.x, s.y - sys.y) < 42 && this.selectedSystemId !== sys.id) {
        this.selectedSystemId = sys.id;
        this.showSystemBriefing(sys);
      }
    }

    // Update Live Coordinate Telemetry HUD
    const rx = Math.round(s.x);
    const ry = Math.round(s.y);
    const coordEl = document.getElementById('coord-readout');
    if (coordEl) {
      coordEl.innerText = `X: ${rx >= 0 ? '+' + rx : rx} | Y: ${ry >= 0 ? '+' + ry : ry}`;
    }
    const pgtEl = document.getElementById('galaxy-pgt-readout');
    if (pgtEl && window.appState && window.appState.state) {
      const livePgt = Number(window.appState.state.balancePgt || 0);
      if (this._lastDisplayedPgt !== livePgt) {
        const prevPgt = this._lastDisplayedPgt;
        this._lastDisplayedPgt = livePgt;
        const formatted = Math.floor(livePgt).toLocaleString();
        if (prevPgt !== undefined && livePgt > prevPgt) {
          const diff = Math.round(livePgt - prevPgt);
          pgtEl.innerHTML = `🪙 ${formatted} PGT <span style="color:#00ff88; margin-left:3px;">+${diff.toLocaleString()}</span>`;
          pgtEl.style.textShadow = '0 0 10px rgba(0, 255, 136, 0.85)';
          clearTimeout(this._pgtFlashTimer);
          this._pgtFlashTimer = setTimeout(() => {
            const el = document.getElementById('galaxy-pgt-readout');
            if (el) {
              el.innerText = `🪙 ${Math.floor(Number(window.appState?.state?.balancePgt || 0)).toLocaleString()} PGT`;
              el.style.textShadow = 'none';
            }
          }, 2400);
        } else {
          pgtEl.innerText = `🪙 ${formatted} PGT`;
        }
      }
    }
    // Fullscreen Ore Quantities Pill
    if (this._isFullscreen) {
      const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || null;
      if (ps) {
        const iVal = Math.floor(Number(ps.iron || 0));
        const tVal = Math.floor(Number(ps.titanium || 0));
        const qVal = Math.floor(Number(ps.quantum || 0));
        const pVal = Math.floor(Number(ps.pgtOre || 0));
        const oreKey = `${iVal}|${tVal}|${qVal}|${pVal}`;
        if (this._lastDisplayedOres !== oreKey) {
          this._lastDisplayedOres = oreKey;
          const eI = document.getElementById('fs-ore-iron');
          const eT = document.getElementById('fs-ore-titanium');
          const eQ = document.getElementById('fs-ore-quantum');
          const eP = document.getElementById('fs-ore-pgt');
          if (eI) eI.innerText = iVal.toLocaleString();
          if (eT) eT.innerText = tVal.toLocaleString();
          if (eQ) eQ.innerText = qVal.toLocaleString();
          if (eP) eP.innerText = pVal.toLocaleString();
        }
      }
    }
    const secEl = document.getElementById('sector-readout');
    if (secEl) {
      const rDist = Math.hypot(rx, ry);
      secEl.innerText = rDist < 260
        ? '🌍 Inner Core Sector (Outpost Hub & 6 Idle Missions)'
        : rDist < 1100
          ? '🌌 Orion-Perseus Rim (Solar Systems 1–20)'
          : rDist < 2100
            ? '☄️ Sagittarius-Scutum Arms (Solar Systems 21–40)'
            : '👑 Galactic Singularity Rim (Solar Systems 41–50)';
    }
  }

  renderOutpostHub(ctx, x, y, nowOutpost = Date.now(), showCoords = true) {
    const hubPulse = 0.5 + 0.5 * Math.sin(nowOutpost / 650);
    const hubRot = (nowOutpost / 9000) % (Math.PI * 2);

    ctx.save();
    ctx.translate(x, y);

    // Soft Outer Energy Shield Halo
    const hubHalo = ctx.createRadialGradient(0, 0, 14, 0, 0, 56);
    hubHalo.addColorStop(0, 'rgba(0, 240, 255, 0.34)');
    hubHalo.addColorStop(0.55, 'rgba(29, 78, 216, 0.16)');
    hubHalo.addColorStop(1, 'rgba(0, 240, 255, 0)');
    ctx.fillStyle = hubHalo;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();

    // Rotating Outer Starbase Docking Ring + 4 Cardinal Solar Wing Pylons
    ctx.save();
    ctx.rotate(hubRot);
    for (let a = 0; a < 4; a++) {
      ctx.save();
      ctx.rotate((a * Math.PI) / 2);
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.2;
      ctx.fillRect(14, -3.5, 24, 7);
      ctx.strokeRect(14, -3.5, 24, 7);
      ctx.fillStyle = 'rgba(0, 240, 255, 0.28)';
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1;
      ctx.fillRect(22, -10, 11, 5.5);
      ctx.strokeRect(22, -10, 11, 5.5);
      ctx.fillRect(22, 4.5, 11, 5.5);
      ctx.strokeRect(22, 4.5, 11, 5.5);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(40, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd700';
      ctx.stroke();
      ctx.fillStyle = (Math.floor(nowOutpost / 450 + a) % 2 === 0) ? '#00ff88' : '#ffd700';
      ctx.beginPath();
      ctx.arc(40, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Central Octagonal Command Citadel
    ctx.save();
    ctx.rotate(-hubRot * 0.6);
    const hubCitadelGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, 18);
    hubCitadelGrad.addColorStop(0, '#38bdf8');
    hubCitadelGrad.addColorStop(0.5, '#1d4ed8');
    hubCitadelGrad.addColorStop(1, '#0b1636');
    ctx.fillStyle = hubCitadelGrad;
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const ang = (k * Math.PI) / 4;
      const px = Math.cos(ang) * 17;
      const py = Math.sin(ang) * 17;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pulsing Quantum Reactor Core
    const reactorGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 9 + hubPulse * 2);
    reactorGrad.addColorStop(0, '#ffffff');
    reactorGrad.addColorStop(0.45, '#00f0ff');
    reactorGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
    ctx.fillStyle = reactorGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 9 + hubPulse * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Outpost Label Pill
    const labelTxt = showCoords ? '🛰️ Outpost Hub (0,0)' : '🛰️ Outpost Hub';
    const pillW = showCoords ? 124 : 96;
    ctx.fillStyle = 'rgba(4, 12, 28, 0.82)';
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-pillW / 2, 46, pillW, 18, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(labelTxt, 0, 58.5);
    ctx.restore();
  }

  renderSolarSystemPlanet(ctx, sys, nowPlanet = Date.now()) {
    const isSelected = this.selectedSystemId === sys.id;
    const isCleared = this.clearedSystems.has(sys.id);
    const r = sys.radius;
    const baseColor = isCleared ? '#00ff88' : sys.color;
    const hasRing = sys.id === 50 || sys.id % 2 === 0 || sys.id % 10 === 0;
    const ringTilt = ((sys.id % 5) - 2) * 0.16 + 0.25;
    const pulse = Math.sin(nowPlanet / 280 + sys.id) * 2.5;

    ctx.save();
    ctx.translate(sys.x, sys.y);

    // Atmospheric Halo Glow
    const haloR = r * (sys.id === 50 ? 2.25 : 1.75);
    const halo = ctx.createRadialGradient(0, 0, r * 0.55, 0, 0, haloR);
    halo.addColorStop(0, sys.id === 50 ? 'rgba(255, 215, 0, 0.42)' : `${baseColor}55`);
    halo.addColorStop(0.55, sys.id === 50 ? 'rgba(192, 132, 252, 0.22)' : `${baseColor}1f`);
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, haloR, 0, Math.PI * 2);
    ctx.fill();

    // Back Half of Planetary Ring
    if (hasRing) {
      ctx.save();
      ctx.rotate(ringTilt);
      ctx.strokeStyle = sys.id === 50 ? 'rgba(255, 215, 0, 0.55)' : 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = sys.id === 50 ? 4.5 : 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.72, r * 0.48, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = sys.id === 50 ? 'rgba(0, 240, 255, 0.45)' : `${baseColor}66`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.98, r * 0.56, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3D-Shaded Planet Sphere + Clipped Procedural Surface Details
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();

    if (sys.id === 50) {
      const bhGrad = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r);
      bhGrad.addColorStop(0, '#02000a');
      bhGrad.addColorStop(0.62, '#1e0538');
      bhGrad.addColorStop(0.84, '#c084fc');
      bhGrad.addColorStop(1, '#ffd700');
      ctx.fillStyle = bhGrad;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, (nowPlanet / 500) % (Math.PI * 2), (nowPlanet / 500) % (Math.PI * 2) + 2.4);
      ctx.stroke();
    } else {
      const pGrad = ctx.createRadialGradient(-r * 0.36, -r * 0.36, r * 0.1, 0, 0, r * 1.15);
      pGrad.addColorStop(0, '#ffffff');
      pGrad.addColorStop(0.24, baseColor);
      pGrad.addColorStop(0.74, '#0c1630');
      pGrad.addColorStop(1, '#020612');
      ctx.fillStyle = pGrad;
      ctx.fillRect(-r, -r, r * 2, r * 2);

      const biome = sys.id % 3;
      if (biome === 0) {
        ctx.rotate(ringTilt * 0.5);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fillRect(-r, -r * 0.52, r * 2, r * 0.22);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.fillRect(-r, -r * 0.12, r * 2, r * 0.24);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
        ctx.fillRect(-r, r * 0.28, r * 2, r * 0.18);
        ctx.fillStyle = 'rgba(255, 230, 160, 0.28)';
        ctx.beginPath();
        ctx.ellipse(r * 0.2, r * 0.16, r * 0.26, r * 0.13, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (biome === 1) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.22, -r * 0.22, r * 0.42, r * 0.24, -0.4, 0, Math.PI * 2);
        ctx.ellipse(r * 0.28, r * 0.22, r * 0.36, r * 0.2, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(230, 250, 255, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.85, r * 0.55, r * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        const craters = [[-0.3, -0.15, 0.22], [0.22, 0.24, 0.18], [-0.08, 0.38, 0.14]];
        for (const [cxOff, cyOff, cr] of craters) {
          ctx.beginPath();
          ctx.arc(r * cxOff, r * cyOff, r * cr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      const shadowGrad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.55, 0, 0, r);
      shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      shadowGrad.addColorStop(1, 'rgba(2, 4, 14, 0.62)');
      ctx.fillStyle = shadowGrad;
      ctx.fillRect(-r, -r, r * 2, r * 2);
    }
    ctx.restore();

    // Crisp Lit Rim-Light Border
    ctx.strokeStyle = sys.id === 50 ? '#ffd700' : `${baseColor}cc`;
    ctx.lineWidth = sys.id === 50 ? 2.4 : 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Front Half of Planetary Ring
    if (hasRing) {
      ctx.save();
      ctx.rotate(ringTilt);
      ctx.strokeStyle = sys.id === 50 ? 'rgba(255, 215, 0, 0.85)' : 'rgba(255, 255, 255, 0.48)';
      ctx.lineWidth = sys.id === 50 ? 4.5 : 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.72, r * 0.48, 0, 0, Math.PI);
      ctx.stroke();
      ctx.strokeStyle = sys.id === 50 ? 'rgba(0, 240, 255, 0.72)' : `${baseColor}aa`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.98, r * 0.56, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }

    // Orbiting Moon
    const moonAng = (nowPlanet / (2400 + sys.id * 90)) + sys.id * 1.7;
    const mx = Math.cos(moonAng) * (r * 1.48);
    const my = Math.sin(moonAng) * (r * 0.62);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(mx, my, Math.max(2.4, r * 0.13), 0, Math.PI * 2);
    ctx.fill();

    // Selection / Cleared / Boss Outer Tactical Ring
    if (isSelected || sys.id === 50 || isCleared) {
      ctx.strokeStyle = isSelected ? '#ffd700' : (isCleared ? '#00ff88' : '#c084fc');
      ctx.lineWidth = isSelected ? 2.5 : 1.8;
      ctx.setLineDash(isSelected ? [8, 5] : []);
      ctx.beginPath();
      ctx.arc(0, 0, r + 9 + pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // System Number & Level Label
    ctx.fillStyle = '#ffffff';
    ctx.font = sys.id === 50 ? 'bold 13px sans-serif' : 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${sys.id === 50 ? '👑 ' : (isCleared ? '✅ ' : '')}#${sys.id} ${sys.name} (Lvl ${sys.level})`,
      0,
      r + 22
    );
    ctx.restore();
  }

  renderGalaxy2D() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.fillStyle = '#02040a';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);

    // 1. Milky Way Spiral Galaxy Core Glow (clean deep-space indigo/cyan nebula)
    const coreGrad = ctx.createRadialGradient(0, 0, 40, 0, 0, 3200);
    coreGrad.addColorStop(0, 'rgba(56, 189, 248, 0.06)');
    coreGrad.addColorStop(0.18, 'rgba(99, 102, 241, 0.07)');
    coreGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.04)');
    coreGrad.addColorStop(1, 'rgba(2, 4, 10, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 3200, 0, Math.PI * 2);
    ctx.fill();

    // Concentric Galactic Coordinate Rings & Outer ±10,000 Sector Perimeter
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
    ctx.lineWidth = 1 / this.camZoom;
    [250, 1000, 1800, 2600, 3200, 6000, 10000].forEach(r => {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Glowing Galactic Sector Boundary Box (-10,000 .. +10,000) with Subtle NW Corner Breach Gap
    const B = this.galaxyBound;
    const gap = 260;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 0, 85, 0.45)';
    ctx.lineWidth = 2.5 / this.camZoom;
    ctx.setLineDash([28 / this.camZoom, 18 / this.camZoom]);
    ctx.beginPath();
    // Top edge (leaves subtle breach gap at NW corner -B..-B+gap)
    ctx.moveTo(-B + gap, -B); ctx.lineTo(B, -B);
    // Right edge
    ctx.lineTo(B, B);
    // Bottom edge
    ctx.lineTo(-B, B);
    // Left edge (stops short of NW corner breach gap)
    ctx.lineTo(-B, -B + gap);
    ctx.stroke();
    ctx.setLineDash([]);

    // Subtle Shimmering Rift Flicker at the NW Corner Breach
    const breachPulse = 0.25 + 0.35 * Math.sin(Date.now() / 380);
    ctx.strokeStyle = `rgba(0, 240, 255, ${breachPulse})`;
    ctx.lineWidth = 2 / this.camZoom;
    ctx.beginPath();
    ctx.moveTo(-B, -B + gap);
    ctx.lineTo(-B, -B);
    ctx.lineTo(-B + gap, -B);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 77, 121, 0.72)';
    ctx.font = `bold ${Math.max(12, Math.round(13 / this.camZoom))}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('⚠️ GALACTIC PERIMETER (Y = -10,000)', 0, -B - 14 / this.camZoom);
    ctx.fillText('⚠️ GALACTIC PERIMETER (Y = +10,000)', 0, B + 22 / this.camZoom);
    ctx.restore();

    // 2. Render 1,400 Milky Way Spiral Arm Stars
    for (const st of this.galaxyStars) {
      ctx.fillStyle = st.color;
      ctx.globalAlpha = st.alpha;
      ctx.fillRect(st.x, st.y, st.size * 1.5, st.size * 1.5);
    }
    ctx.globalAlpha = 1.0;

    // 3. Inner Core Outpost Hub (0,0)
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.28)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 310, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Outpost Hub at (0,0) — Detailed Multi-Ring Orbital Starbase
    // (6 Mining Destination Planets, animated flight corridors & orbiting claim pods are rendered by drawMiningFleet2D)
    this.renderOutpostHub(ctx, 0, 0, Date.now(), true);
    ctx.restore();

    // 4. Render 50 Outer Solar Systems (2× Larger, 3D-Shaded Procedural Planets with Rings, Moons & Atmospheres)
    const nowPlanet = Date.now();
    const viewHalfW = (w / this.camZoom) * 0.65 + 180;
    const viewHalfH = (h / this.camZoom) * 0.65 + 180;

    for (const sys of this.solarSystems) {
      if (Math.abs(sys.x - this.camX) > viewHalfW || Math.abs(sys.y - this.camY) > viewHalfH) continue;
      this.renderSolarSystemPlanet(ctx, sys, nowPlanet);
    }

    // 5. Deep-Space Scanner Radius Rings + Hidden & Discovered Galactic Caches
    this.drawGiftScannerOverlay2D(ctx, this.camZoom);
    this.drawHiddenGifts2D(ctx, this.camZoom);

    // 5a. Render Open Map Trade Beacons (Glowing Green 🤝 Icons Any Pilot Can 1-Click Accept!)
    if (this.tradeBeacons) {
      const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 280);
      const bScale = Math.max(0.85, 1.05 / Math.sqrt(this.camZoom));
      for (const tb of this.tradeBeacons) {
        ctx.save();
        ctx.translate(tb.x, tb.y);

        // Pulsing Beacon Ring
        ctx.strokeStyle = tb.isMine ? `rgba(0, 240, 255, ${0.4 + pulse * 0.45})` : `rgba(0, 255, 136, ${0.4 + pulse * 0.45})`;
        ctx.lineWidth = 2 / this.camZoom;
        ctx.beginPath();
        ctx.arc(0, 0, (16 + pulse * 6) * bScale, 0, Math.PI * 2);
        ctx.stroke();

        // Solid Badge Circle
        ctx.fillStyle = tb.isMine ? 'rgba(6, 30, 52, 0.92)' : 'rgba(4, 34, 24, 0.92)';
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

        if (this.camZoom > 0.24) {
          ctx.fillStyle = tb.isMine ? '#7dd3fc' : '#6ee7b7';
          ctx.font = `bold ${Math.max(9, Math.round(9.5 / Math.sqrt(this.camZoom)))}px sans-serif`;
          ctx.textBaseline = 'alphabetic';
          ctx.fillText(`${tb.seller}: ${tb.offerAmt} → ${tb.wantAmt}`, 0, -18 * bScale);
        }
        ctx.restore();
      }
    }

    // 5b. Render Forge Prime (Refinery) & Bazaar Moon (All Player Trades) + Aegis Shipyard (Hangar & Upgrades) + Fleet Mining Planets & Ships + Floating PGT Token + Quantum Leviathan World Boss
    this.drawTradeHub2D(ctx, this.camZoom);
    this.drawHangarStation2D(ctx, this.camZoom);
    this.drawHomePlanet2D(ctx, this.camZoom);
    this.drawStakingStation2D(ctx, this.camZoom);
    this.drawDuelArena2D(ctx, this.camZoom);
    this.drawStarforge2D(ctx, this.camZoom);
    this.drawOpsHub2D(ctx, this.camZoom);
    this.drawMiningFleet2D(ctx, this.camZoom);
    this.drawFloatingRadarPgtToken2D(ctx);
    this.drawWorldBoss2D(ctx, this.camZoom);
    this.drawWeeklyBlackHole2D(ctx, this.camZoom);

    // 5c. Render Other Live Pilots on the 2D Milky Way (Clickable for Trade or Tactical Duel!)
    if (this.otherPilots) {
      const pScale = Math.max(0.75, 1.0 / Math.sqrt(this.camZoom));
      for (const pl of this.otherPilots) {
        const isAfk = this._isPilotAfk(pl);
        // Subtle wake trail
        for (const tr of pl.trail) {
          ctx.fillStyle = pl.color;
          ctx.globalAlpha = tr.life * (isAfk ? 0.15 : 0.35);
          ctx.beginPath();
          ctx.arc(tr.x, tr.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = isAfk ? 0.42 : 1.0;

        ctx.save();
        ctx.translate(pl.x, pl.y);
        ctx.rotate(pl.angle);
        ctx.scale(pScale, pScale);

        // Render other pilot's real on-chain NFT Starship if available, else Cyber Starfighter silhouette
        const plMoving = Math.hypot((pl.targetX ?? pl.x) - pl.x, (pl.targetY ?? pl.y) - pl.y) > 4;
        if (!pl.isBot && pl.dna && window.PolyHangar && typeof window.PolyHangar.renderProceduralShip === 'function') {
          window.PolyHangar.renderProceduralShip(ctx, 0, 0, pl.dna, 0.30, 0, Date.now() / 300, plMoving);
        } else {
          // Mini Starfighter Silhouette
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = pl.color;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(13, 0);
          ctx.lineTo(-4, -10);
          ctx.lineTo(-9, -7);
          ctx.lineTo(-6, 0);
          ctx.lineTo(-9, 7);
          ctx.lineTo(-4, 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Cockpit core
          ctx.fillStyle = pl.color;
          ctx.beginPath();
          ctx.arc(2, 0, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Pilot Name Tag
        if (this.camZoom > 0.22) {
          ctx.fillStyle = isAfk ? '#94a3b8' : pl.color;
          ctx.font = `bold ${Math.max(9, Math.round(10 / Math.sqrt(this.camZoom)))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(isAfk ? `💤 ${pl.name} (AFK)` : `🛸 ${pl.name}`, pl.x, pl.y - (pl.dna ? 22 : 14) * pScale);
        }
        ctx.globalAlpha = 1.0;
      }
    }

    // 6. Player 2D Waypoint Line & Flagship Sprite
    const s = this.ship2D;
    if (s.targetX !== null && s.targetY !== null) {
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.5 / this.camZoom;
      ctx.setLineDash([6 / this.camZoom, 6 / this.camZoom]);
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.targetX, s.targetY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Target Crosshair
      ctx.strokeStyle = '#00ff88';
      ctx.beginPath();
      ctx.arc(s.targetX, s.targetY, 10 / this.camZoom, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Thruster Particles (tapered plasma wake)
    for (const tr of s.trail) {
      const r = Math.max(1.2, tr.life * 4.2);
      ctx.fillStyle = `rgba(0, 240, 255, ${tr.life * 0.55})`;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cosmetic 2D Fun Plasma Lasers & Neon Flight Trail
    this.renderFunLasers2D(ctx, this.camZoom);
    this._updateAndDrawShipTrail2D(ctx, s);

    // Draw Player Flagship (Real Equipped On-Chain NFT Starship if available, else Cyber Starfighter)
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    const shipScale = Math.max(0.95, 1.3 / Math.sqrt(this.camZoom));
    ctx.scale(shipScale, shipScale);

    const _psShip = (window.polySpace && typeof window.polySpace.getEquippedStarshipMultiplier === 'function')
      ? window.polySpace.getEquippedStarshipMultiplier() : null;
    if (_psShip && _psShip.ship && _psShip.ship.dna && window.PolyHangar && typeof window.PolyHangar.renderProceduralShip === 'function') {
      window.PolyHangar.renderProceduralShip(ctx, 0, 0, _psShip.ship.dna, 0.34, 0, Date.now() / 300, s.targetX !== null || Boolean(s._isManualThrust));
    } else {
    const tPulse = 0.5 + 0.5 * Math.sin(Date.now() / 220);
    const isCruising = s.targetX !== null || Boolean(s._isManualThrust);

    // Subtle Shield Energy Halo
    const shieldGrad = ctx.createRadialGradient(2, 0, 6, 2, 0, 28);
    shieldGrad.addColorStop(0, 'rgba(0, 240, 255, 0.02)');
    shieldGrad.addColorStop(0.75, 'rgba(0, 240, 255, 0.14)');
    shieldGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
    ctx.fillStyle = shieldGrad;
    ctx.beginPath();
    ctx.arc(2, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    // Twin Ion Afterburner Plumes
    const plumeLen = isCruising ? (24 + Math.random() * 10) : (10 + tPulse * 4);
    for (const ey of [-5.5, 5.5]) {
      // Outer cyan/violet plasma flame
      const flameGrad = ctx.createLinearGradient(-12, ey, -12 - plumeLen, ey);
      flameGrad.addColorStop(0, '#ffffff');
      flameGrad.addColorStop(0.3, '#00f0ff');
      flameGrad.addColorStop(0.75, 'rgba(168, 85, 247, 0.65)');
      flameGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = flameGrad;
      ctx.beginPath();
      ctx.moveTo(-12, ey - 2.6);
      ctx.lineTo(-12 - plumeLen, ey);
      ctx.lineTo(-12, ey + 2.6);
      ctx.closePath();
      ctx.fill();

      // White-hot inner core
      ctx.fillStyle = '#e0faff';
      ctx.beginPath();
      ctx.moveTo(-12, ey - 1.2);
      ctx.lineTo(-12 - plumeLen * 0.45, ey);
      ctx.lineTo(-12, ey + 1.2);
      ctx.closePath();
      ctx.fill();
    }

    // Twin Forward Wing-Mounted Laser Cannons
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(4, -9.5); ctx.lineTo(14, -9.5);
    ctx.moveTo(4, 9.5);  ctx.lineTo(14, 9.5);
    ctx.stroke();
    ctx.fillStyle = '#00f0ff';
    ctx.fillRect(13.5, -10.3, 2.2, 1.6);
    ctx.fillRect(13.5, 8.7, 2.2, 1.6);

    // Swept Main Delta Wings + Metallic Hull Gradient
    const hullGrad = ctx.createLinearGradient(-15, -16, 22, 16);
    hullGrad.addColorStop(0, '#0f172a');
    hullGrad.addColorStop(0.45, '#1e293b');
    hullGrad.addColorStop(0.8, '#334155');
    hullGrad.addColorStop(1, '#0f172a');

    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(23, 0);          // Sharp nose tip
    ctx.lineTo(10, -4.5);       // Forward fuselage chine
    ctx.lineTo(3, -7);          // Inner wing root
    ctx.lineTo(-7, -18);        // Swept port wingtip
    ctx.lineTo(-13.5, -15.5);   // Wingtip trailing edge
    ctx.lineTo(-10, -8);        // Engine pod outer
    ctx.lineTo(-13.5, -7);      // Port thruster cowling
    ctx.lineTo(-13.5, -3.5);
    ctx.lineTo(-11, 0);         // Tail spine
    ctx.lineTo(-13.5, 3.5);
    ctx.lineTo(-13.5, 7);       // Starboard thruster cowling
    ctx.lineTo(-10, 8);
    ctx.lineTo(-13.5, 15.5);    // Starboard wingtip trailing
    ctx.lineTo(-7, 18);         // Swept starboard wingtip
    ctx.lineTo(3, 7);
    ctx.lineTo(10, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Armored Center Fuselage Spine
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(6, -4.2);
    ctx.lineTo(-10, -4.8);
    ctx.lineTo(-10, 4.8);
    ctx.lineTo(6, 4.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing Neon Energy Wing Trim Stripes
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(2, -7.5);  ctx.lineTo(-7.5, -15.5);
    ctx.moveTo(2, 7.5);   ctx.lineTo(-7.5, 15.5);
    ctx.stroke();

    // Sleek Illuminated Cockpit Canopy
    const canopyGrad = ctx.createLinearGradient(12, 0, -2, 0);
    canopyGrad.addColorStop(0, '#fde047');
    canopyGrad.addColorStop(0.55, '#00f0ff');
    canopyGrad.addColorStop(1, '#0284c7');
    ctx.fillStyle = canopyGrad;
    ctx.beginPath();
    ctx.moveTo(12.5, 0);
    ctx.quadraticCurveTo(6, -3.3, -1.5, -2.2);
    ctx.lineTo(-3.5, 0);
    ctx.lineTo(-1.5, 2.2);
    ctx.quadraticCurveTo(6, 3.3, 12.5, 0);
    ctx.closePath();
    ctx.fill();

    // Cockpit Specular Highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.ellipse(6.5, -0.8, 3.2, 0.85, 0, 0, Math.PI * 2);
    ctx.fill();

    // Port (Red) & Starboard (Green) Wingtip Navigation Strobes
    ctx.fillStyle = `rgba(255, 59, 92, ${0.55 + tPulse * 0.45})`;
    ctx.beginPath();
    ctx.arc(-8.5, -16.8, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(0, 255, 136, ${0.55 + tPulse * 0.45})`;
    ctx.beginPath();
    ctx.arc(-8.5, 16.8, 1.8, 0, Math.PI * 2);
    ctx.fill();
    }

    ctx.restore();

    ctx.restore();

    // 6b. Interactive Toggleable Corner Radar Minimap (screen space)
    this.drawGalaxyMinimap2D(ctx);

    // 7. Edge-of-Screen Pointers for Real Online Pilots outside current viewport
    if (this.otherPilots && this.otherPilots.length > 1) {
      const pad = 42;
      for (const pl of this.otherPilots) {
        if (pl.isBot) continue;
        const scr = this.worldToScreen(pl.x, pl.y);
        if (scr.x >= 18 && scr.x <= this.width - 18 && scr.y >= 18 && scr.y <= this.height - 18) continue;
        const ang = Math.atan2(scr.y - this.height / 2, scr.x - this.width / 2);
        const ex = Math.max(pad, Math.min(this.width - pad, this.width / 2 + Math.cos(ang) * (this.width / 2 - pad)));
        const ey = Math.max(pad + 34, Math.min(this.height - pad, this.height / 2 + Math.sin(ang) * (this.height / 2 - pad)));
        const distU = Math.round(Math.hypot(pl.x - this.ship2D.x, pl.y - this.ship2D.y));
        const distLabel = distU >= 1000 ? `${(distU / 1000).toFixed(1)}k` : `${distU}u`;
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(ang);
        ctx.fillStyle = pl.color || '#00ff88';
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-7, -6);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-7, 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#020617';
        ctx.fillText(`🛸 ${pl.name} (${distLabel})`, ex + 1, ey - 11);
        ctx.fillStyle = pl.color || '#00ff88';
        ctx.fillText(`🛸 ${pl.name} (${distLabel})`, ex, ey - 12);
        ctx.restore();
      }
    }
  }

}

const descriptors = Object.getOwnPropertyDescriptors(GalaxyFleetRelayMixin.prototype);
delete descriptors.constructor;
export const galaxyFleetRelayMethods = descriptors;
