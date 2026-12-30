// Auto-extracted from src/js/features/polyspace-galaxy.js (L4404-L6337)
class GalaxyStationsMixin {
  // --------------------------------------------------------------------------
  // 3D. FORGE PRIME (ORE REFINERY PLANET) & BAZAAR MOON (ALL PLAYER TRADES)
  // --------------------------------------------------------------------------
  getTradeMoonPos(nowMs = performance.now()) {
    const th = this.tradeHub || { x: -1120, y: -360, moonOrbit: 155, moonSpeed: 0.14 };
    const ang = (nowMs / 1000) * th.moonSpeed + 0.8;
    return {
      x: th.x + Math.cos(ang) * th.moonOrbit,
      y: th.y + Math.sin(ang) * th.moonOrbit,
      angle: ang
    };
  }

  flyToTradeHub() {
    if (this.mode !== 'galaxy') this.switchMode('galaxy');
    const th = this.tradeHub;
    const ang = Math.atan2(this.ship2D.y - th.y, this.ship2D.x - th.x);
    this.ship2D.targetX = Math.round(th.x + Math.cos(ang) * 185);
    this.ship2D.targetY = Math.round(th.y + Math.sin(ang) * 185);
    this.followShip2D = true;
    this.showToast(`🌙 Autopilot locked onto Forge Prime & Bazaar Moon (${th.x}, ${th.y})!`);
  }

  _renderHubOreBarHtml() {
    const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
    return `
      <div style="color:#cbd5e1;">🪨 <strong>${Math.floor(Number(ps.iron || 0)).toLocaleString()}</strong></div>
      <div style="color:#38bdf8;">⚙️ <strong>${Math.floor(Number(ps.titanium || 0)).toLocaleString()}</strong></div>
      <div style="color:#c084fc;">💎 <strong>${Math.floor(Number(ps.quantum || 0)).toLocaleString()}</strong></div>
      <div style="color:#fde047;">☄️ <strong>${Math.floor(Number(ps.pgtOre || 0)).toLocaleString()}</strong></div>
    `;
  }

  openRefineryModal() {
    const bar = document.getElementById('refinery-ore-bar');
    if (bar) bar.innerHTML = this._renderHubOreBarHtml();
    const modal = document.getElementById('refinery-modal');
    if (modal) modal.style.display = 'flex';
  }

  async smeltFromRefineryModal(recipe) {
    if (this._isSmeltingInModal) return;
    this._isSmeltingInModal = true;
    try {
      if (window.polySpace && typeof window.polySpace.smeltOre === 'function') {
        await window.polySpace.smeltOre(recipe);
      } else if (typeof window.smeltSpaceOre === 'function') {
        await window.smeltSpaceOre(recipe);
      } else {
        this.showToast('⚠️ Ore Refinery unavailable right now.');
        return;
      }
      // Force live refresh of modal ore bar + fullscreen ore pill
      this._lastDisplayedOres = null;
      const bar = document.getElementById('refinery-ore-bar');
      if (bar) bar.innerHTML = this._renderHubOreBarHtml();
      const mBar = document.getElementById('moon-market-ore-bar');
      if (mBar) mBar.innerHTML = this._renderHubOreBarHtml();
    } finally {
      this._isSmeltingInModal = false;
    }
  }

  async openMoonMarketModal() {
    const modal = document.getElementById('moon-market-modal');
    const listEl = document.getElementById('moon-market-list');
    const bar = document.getElementById('moon-market-ore-bar');
    if (bar) bar.innerHTML = this._renderHubOreBarHtml();
    if (listEl) listEl.innerHTML = '<div style="text-align:center; color:#94a3b8; padding:18px;">📡 Scanning galaxy trade beacons...</div>';
    if (modal) modal.style.display = 'flex';
    await this.loadTradeBeaconsFromDB();
    this.renderMoonMarketList();
  }

  renderMoonMarketList() {
    const listEl = document.getElementById('moon-market-list');
    const bar = document.getElementById('moon-market-ore-bar');
    if (bar) bar.innerHTML = this._renderHubOreBarHtml();
    if (!listEl) return;
    const list = this.tradeBeacons || [];
    if (list.length === 0) {
      listEl.innerHTML = '<div style="text-align:center; color:#94a3b8; padding:22px; background:rgba(255,255,255,0.03); border-radius:8px;">🌙 No active player trades across the Galaxy yet.<br/><span style="color:#67e8f9; font-size:0.72rem;">Click 📡 Post Trade above to list the first offer!</span></div>';
      return;
    }
    listEl.innerHTML = list.map((tb) => {
      const safeId = this._escapeHtml(tb.id);
      const safeSeller = this._escapeHtml(tb.seller || 'Pilot');
      const burnedOffer = Math.max(1, Math.ceil(tb.offerAmt * 0.05));
      const netReceive = Math.max(1, tb.offerAmt - burnedOffer);
      const btnHtml = tb.isMine
        ? `<button class="btn" style="padding:5px 10px; font-size:0.72rem; border-color:#ff0055; color:#ff94b4; background:rgba(255,0,85,0.18);" onclick="window.PolySpaceGalaxy.instance.acceptOrCancelMoonTrade('${safeId}')">❌ CANCEL</button>`
        : `<button class="btn" style="padding:5px 11px; font-size:0.72rem; border-color:#00ff88; color:#000; background:linear-gradient(135deg,#00ff88,#059669); font-weight:900;" onclick="window.PolySpaceGalaxy.instance.acceptOrCancelMoonTrade('${safeId}')">✅ ACCEPT</button>`;
      const swapHtml = tb.isMine
        ? `<div style="display:flex; flex-direction:column; gap:2px; font-size:0.76rem; font-weight:800;">
            <div><span style="color:#94a3b8; font-size:0.68rem;">🔒 ESCROWED:</span> <span style="color:#00f0ff;">${Number(tb.offerAmt).toLocaleString()} ${this._escapeHtml(tb.offerAsset)}</span></div>
            <div><span style="color:#94a3b8; font-size:0.68rem;">🎯 ASKING:</span> <span style="color:#fde047;">${Number(tb.wantAmt).toLocaleString()} ${this._escapeHtml(tb.wantAsset)}</span></div>
          </div>`
        : `<div style="display:flex; flex-direction:column; gap:2px; font-size:0.76rem; font-weight:800;">
            <div><span style="color:#00ff88; font-size:0.68rem;">📥 YOU RECEIVE:</span> <span style="color:#00ff88;">+${netReceive.toLocaleString()} ${this._escapeHtml(tb.offerAsset)}</span> <span style="color:#64748b; font-size:0.66rem; font-weight:600;">(after 5% burn)</span></div>
            <div><span style="color:#ffd700; font-size:0.68rem;">📤 YOU PAY:</span> <span style="color:#ffd700;">-${Number(tb.wantAmt).toLocaleString()} ${this._escapeHtml(tb.wantAsset)}</span></div>
          </div>`;
      const advBadge = this._getTradeAdvantageBadgeHtml(tb);
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; background:rgba(15,23,42,0.78); border:1px solid ${tb.isMine ? 'rgba(0,240,255,0.38)' : 'rgba(0,255,136,0.3)'}; border-radius:9px; padding:9px 11px; flex-wrap:wrap;">
          <div style="min-width:0; flex:1;">
            <div style="display:flex; align-items:center; flex-wrap:wrap; gap:6px; font-size:0.7rem; color:${tb.isMine ? '#38bdf8' : '#94a3b8'}; margin-bottom:4px;">
              <span>🛸 <strong style="color:#fff;">${safeSeller}</strong>${tb.isMine ? ' <span style="color:#38bdf8;">(You)</span>' : ''} • <span style="font-family:monospace;">(${tb.x}, ${tb.y})</span></span>
              ${advBadge}
            </div>
            ${swapHtml}
          </div>
          <div style="flex-shrink:0;">${btnHtml}</div>
        </div>
      `;
    }).join('');
  }

  async acceptOrCancelMoonTrade(beaconId) {
    const tb = (this.tradeBeacons || []).find(b => String(b.id) === String(beaconId));
    if (!tb) return;
    this.selectedBeacon = tb;
    await this.acceptSelectedBeacon();
    this.renderMoonMarketList();
  }

  drawTradeHub2D(ctx, zoom = 1) {
    const th = this.tradeHub;
    if (!th) return;
    const nowMs = performance.now();
    const t = nowMs / 1000;
    const moon = this.getTradeMoonPos(nowMs);
    const uiScale = Math.max(0.85, 1.0 / Math.sqrt(Math.max(0.2, zoom)));

    ctx.save();

    // 1. Forge Prime Soft Molten Aura
    const aura = ctx.createRadialGradient(th.x, th.y, th.planetRadius * 0.25, th.x, th.y, th.planetRadius * 2.0);
    aura.addColorStop(0, 'rgba(245, 158, 11, 0.30)');
    aura.addColorStop(0.55, 'rgba(234, 88, 12, 0.12)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(th.x, th.y, th.planetRadius * 2.0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Bazaar Moon Orbit Path
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 1.4 / Math.sqrt(Math.max(0.2, zoom));
    ctx.setLineDash([7, 9]);
    ctx.beginPath();
    ctx.arc(th.x, th.y, th.moonOrbit, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. Forge Prime Planet (Industrial Molten Refinery World)
    ctx.save();
    ctx.translate(th.x, th.y);
    const pGrad = ctx.createRadialGradient(-th.planetRadius * 0.3, -th.planetRadius * 0.3, th.planetRadius * 0.1, 0, 0, th.planetRadius);
    pGrad.addColorStop(0, '#fde047');
    pGrad.addColorStop(0.35, '#ea580c');
    pGrad.addColorStop(0.78, '#7c2d12');
    pGrad.addColorStop(1, '#1c0a04');
    ctx.fillStyle = pGrad;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, th.planetRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing Smelter Equator Band & Orbital Ring
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, th.planetRadius * 1.38, th.planetRadius * 0.36, -0.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Forge Prime Label
    ctx.fillStyle = '#fde047';
    ctx.font = `900 ${Math.round(11.5 * uiScale)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('🏭 Forge Prime (Refinery)', th.x, th.y - th.planetRadius - 10 * uiScale);

    // 4. Orbiting Bazaar Moon (Silvery-Cyan Player Trade Hub)
    ctx.save();
    ctx.translate(moon.x, moon.y);
    const mGlow = ctx.createRadialGradient(0, 0, th.moonRadius * 0.3, 0, 0, th.moonRadius * 1.9);
    mGlow.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
    mGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = mGlow;
    ctx.beginPath();
    ctx.arc(0, 0, th.moonRadius * 1.9, 0, Math.PI * 2);
    ctx.fill();

    const mGrad = ctx.createRadialGradient(-th.moonRadius * 0.32, -th.moonRadius * 0.32, 3, 0, 0, th.moonRadius);
    mGrad.addColorStop(0, '#f8fafc');
    mGrad.addColorStop(0.5, '#94a3b8');
    mGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = mGrad;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, th.moonRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle Moon Craters
    ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.beginPath();
    ctx.arc(-8, -5, 5.5, 0, Math.PI * 2);
    ctx.arc(9, 7, 4.2, 0, Math.PI * 2);
    ctx.arc(4, -10, 3, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting Trade Pulse Ring
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
    ctx.strokeStyle = `rgba(0, 255, 136, ${0.3 + pulse * 0.45})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, th.moonRadius + 6 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Bazaar Moon Label with Live Open Trade Count
    const openCount = (this.tradeBeacons && this.tradeBeacons.length) || 0;
    ctx.fillStyle = openCount > 0 ? '#00ff88' : '#7dd3fc';
    ctx.font = `900 ${Math.round(10.5 * uiScale)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(`🌙 Trade Moon (${openCount} open)`, moon.x, moon.y - th.moonRadius - 9 * uiScale);

    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // 3E. AEGIS SHIPYARD (HANGAR & DEFENSE UPGRADE STATION PLANET)
  // --------------------------------------------------------------------------
  flyToHangarStation() {
    if (this.mode !== 'galaxy') this.switchMode('galaxy');
    const hs = this.hangarStation || { x: 360, y: -1100, planetRadius: 62 };
    const ang = Math.atan2(this.ship2D.y - hs.y, this.ship2D.x - hs.x);
    this.ship2D.targetX = Math.round(hs.x + Math.cos(ang) * 140);
    this.ship2D.targetY = Math.round(hs.y + Math.sin(ang) * 140);
    this.followShip2D = true;
    this.showToast(`⚙️ Autopilot locked onto Aegis Shipyard (${hs.x}, ${hs.y})!`);
  }

  openHangarStationModal() {
    this.renderHangarStationModal();
    const modal = document.getElementById('hangar-station-modal');
    if (modal) modal.style.display = 'flex';
  }

  renderHangarStationModal() {
    const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
    const balPgt = Number((window.appState && window.appState.state && window.appState.state.balancePgt) || 0);
    const bar = document.getElementById('hangar-station-ore-bar');
    if (bar) {
      bar.innerHTML = `
        <div style="color:#cbd5e1;">🪨 <strong>${Math.floor(Number(ps.iron || 0)).toLocaleString()}</strong></div>
        <div style="color:#38bdf8;">⚙️ <strong>${Math.floor(Number(ps.titanium || 0)).toLocaleString()}</strong></div>
        <div style="color:#c084fc;">💎 <strong>${Math.floor(Number(ps.quantum || 0)).toLocaleString()}</strong></div>
        <div style="color:#fde047;">☄️ <strong>${Math.floor(Number(ps.pgtOre || 0)).toLocaleString()}</strong></div>
        <div style="color:#00ff88;">💰 <strong>${balPgt.toLocaleString(undefined, { maximumFractionDigits: 2 })} PGT</strong></div>
      `;
    }

    const grid = document.getElementById('hangar-station-grid');
    if (!grid) return;

    const getCost = (lvl, part) => {
      if (window.polySpace && typeof window.polySpace.getModuleUpgradeCost === 'function') {
        return window.polySpace.getModuleUpgradeCost(lvl, part);
      }
      const mult = Math.pow(1.45, Math.max(0, lvl - 1));
      return { iron: Math.round(40 * mult), tit: Math.round(10 * mult), pgt: Math.round(50 * mult) };
    };

    const warpLvl = Math.max(1, Number(ps.warpLevel || 1));
    const laserLvl = Math.max(1, Number(ps.laserLevel || 1));
    const cargoLvl = Math.max(1, Number(ps.cargoLevel || 1));
    const shieldLvl = Math.max(1, Number(ps.shieldLevel || 1));
    const turretLvl = Math.max(1, Number(ps.turretLevel || 1));

    const curLaserMult = (window.polySpace && typeof window.polySpace.getLaserMultiplier === 'function')
      ? window.polySpace.getLaserMultiplier(laserLvl)
      : (1 + (laserLvl - 1) * 0.15);
    const curLaserPct = Math.round((curLaserMult - 1) * 100);
    const curCargoPct = Math.round((cargoLvl - 1) * 25);
    const curShieldHp = 400 + shieldLvl * 120;
    const curHullHp = 500 + shieldLvl * 60;
    const curDmg = Math.round(18 + Math.pow(turretLvl, 1.55) * 1.45);
    const turretPattern = turretLvl >= 25 ? 'Quad Singularity' : 'Twin Plasma';

    const ironHave = Number(ps.iron || 0);
    const titHave = Number(ps.titanium || 0);

    const buildCard = ({ part, title, lvl, accent, border, bonusHtml, btnLabel }) => {
      const isMax = lvl >= 50;
      const c = isMax ? null : getCost(lvl, part);
      const canAfford = !isMax && ironHave >= c.iron && titHave >= c.tit && balPgt >= c.pgt;
      const costHtml = isMax
        ? `<div style="font-size:0.72rem; color:#00ff88; font-weight:800; margin:4px 0 8px;">⭐ MAX LEVEL 50 REACHED</div>`
        : `<div style="font-size:0.7rem; color:${canAfford ? '#fde047' : '#94a3b8'}; font-weight:700; margin:4px 0 8px;">Cost: ${c.iron.toLocaleString()} Iron | ${c.tit.toLocaleString()} Tit | ${c.pgt.toLocaleString()} PGT</div>`;
      const btnStyle = isMax
        ? 'width:100%; padding:6px 8px; font-size:0.74rem; opacity:0.5; cursor:default;'
        : (canAfford
          ? `width:100%; padding:6px 8px; font-size:0.74rem; font-weight:900; border-color:${accent}; color:${accent}; background:rgba(0,240,255,0.12); cursor:pointer;`
          : `width:100%; padding:6px 8px; font-size:0.74rem; font-weight:700; border-color:rgba(148,163,184,0.35); color:#94a3b8; background:rgba(15,23,42,0.5); cursor:pointer;`);
      return `
        <div style="background:rgba(15,23,42,0.82); border:1px solid ${border}; border-radius:9px; padding:10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.82rem; margin-bottom:3px;">
            <strong style="color:#fff;">${title}</strong>
            <span style="color:${accent}; font-weight:900;">Lvl ${lvl}</span>
          </div>
          <div style="font-size:0.71rem; color:#cbd5e1; line-height:1.35;">${bonusHtml}</div>
          ${costHtml}
          <button type="button" class="btn" style="${btnStyle}" ${isMax ? 'disabled' : `onclick="window.PolySpaceGalaxy.instance.upgradeFromHangarModal('${part}')"`}>
            ${isMax ? 'MAXED' : btnLabel}
          </button>
        </div>
      `;
    };

    const miningHtml = [
      buildCard({
        part: 'warp', title: '🌀 Warp Drive', lvl: warpLvl, accent: '#00f0ff', border: 'rgba(0,240,255,0.28)',
        bonusHtml: `Faster fleet flights &amp; deep-space sectors (+100 Power/lvl)`,
        btnLabel: '⬆️ Upgrade Warp'
      }),
      buildCard({
        part: 'laser', title: '⚡ Mining Laser', lvl: laserLvl, accent: '#38bdf8', border: 'rgba(56,189,248,0.28)',
        bonusHtml: `<strong>+${curLaserPct}% PGT Yield</strong>${laserLvl >= 35 ? ' • ✨ PGT Ore Active' : ` • 🔒 PGT Ore Lvl 35`}`,
        btnLabel: '⬆️ Upgrade Laser'
      }),
      buildCard({
        part: 'cargo', title: '📦 Cargo Hold', lvl: cargoLvl, accent: '#f59e0b', border: 'rgba(245,158,11,0.28)',
        bonusHtml: `<strong>+${curCargoPct}% Ore Boost</strong> (+50 Power/lvl)`,
        btnLabel: '⬆️ Upgrade Cargo'
      })
    ].join('');

    const combatHtml = [
      buildCard({
        part: 'shield', title: '🛡️ Quantum Shield', lvl: shieldLvl, accent: '#38bdf8', border: 'rgba(56,189,248,0.45)',
        bonusHtml: `<strong>${curShieldHp.toLocaleString()} Shield</strong> • ${curHullHp.toLocaleString()} Hull`,
        btnLabel: '🛡️ Upgrade Shield'
      }),
      buildCard({
        part: 'turret', title: '☄️ Plasma Turrets', lvl: turretLvl, accent: '#ff4d79', border: 'rgba(255,77,121,0.45)',
        bonusHtml: `<strong>${curDmg.toLocaleString()} DMG</strong> (${turretPattern})`,
        btnLabel: '☄️ Upgrade Turrets'
      })
    ].join('');

    const avgGear = ((shieldLvl + turretLvl) / 2).toFixed(1);
    grid.innerHTML = `
      <div style="font-size:0.72rem; font-weight:900; color:#00f0ff; letter-spacing:0.7px; text-transform:uppercase; margin-bottom:6px;">⛏️ Mining Upgrades</div>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:8px; margin-bottom:12px;">${miningHtml}</div>
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; flex-wrap:wrap; gap:6px;">
        <div style="font-size:0.72rem; font-weight:900; color:#ff4d79; letter-spacing:0.7px; text-transform:uppercase;">⚔️ 3D Attack Upgrades</div>
        <div style="font-size:0.7rem; color:#94a3b8; font-weight:700;">Avg Combat Gear: <strong style="color:#38bdf8;">Lvl ${avgGear}</strong></div>
      </div>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(185px, 1fr)); gap:8px;">${combatHtml}</div>
    `;
  }

  async upgradeFromHangarModal(part) {
    if (this._isUpgradingInHangarModal) return;
    this._isUpgradingInHangarModal = true;
    try {
      if (window.polySpace && typeof window.polySpace.upgrade === 'function') {
        await window.polySpace.upgrade(part);
        if (typeof window.polySpace.loadFleetPowerLeaderboard === 'function') {
          window.polySpace.loadFleetPowerLeaderboard();
        }
      } else if (typeof window.upgradeSpacePart === 'function') {
        await window.upgradeSpacePart(part);
      } else {
        this.showToast('⚠️ Upgrade station unavailable right now.');
        return;
      }
      // Force live refresh of modal + fullscreen ore pill + 3D gear HUD
      this._lastDisplayedOres = null;
      this.renderHangarStationModal();
      const refBar = document.getElementById('refinery-ore-bar');
      if (refBar) refBar.innerHTML = this._renderHubOreBarHtml();
      const mBar = document.getElementById('moon-market-ore-bar');
      if (mBar) mBar.innerHTML = this._renderHubOreBarHtml();
    } finally {
      this._isUpgradingInHangarModal = false;
    }
  }

  drawHangarStation2D(ctx, zoom = 1) {
    const hs = this.hangarStation;
    if (!hs) return;
    const t = performance.now() / 1000;
    const uiScale = Math.max(0.85, 1.0 / Math.sqrt(Math.max(0.2, zoom)));

    ctx.save();

    // 1. Cyan Shield-Dome Aura
    const aura = ctx.createRadialGradient(hs.x, hs.y, hs.planetRadius * 0.25, hs.x, hs.y, hs.planetRadius * 2.05);
    aura.addColorStop(0, 'rgba(0, 240, 255, 0.28)');
    aura.addColorStop(0.55, 'rgba(56, 189, 248, 0.12)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(hs.x, hs.y, hs.planetRadius * 2.05, 0, Math.PI * 2);
    ctx.fill();

    // 2. Rotating Hexagonal Orbital Defense Drydock Ring
    ctx.save();
    ctx.translate(hs.x, hs.y);
    ctx.rotate(t * 0.16);
    const ringR = hs.planetRadius * 1.42;
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.52)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * ringR;
      const py = Math.sin(a) * ringR;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    // 6 Docking Beacon Nodes on the Hex Ring
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bx = Math.cos(a) * ringR;
      const by = Math.sin(a) * ringR;
      ctx.fillStyle = (i % 2 === 0) ? '#00f0ff' : '#ff4d79';
      ctx.beginPath();
      ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Armored Shipyard Planet Core
    ctx.save();
    ctx.translate(hs.x, hs.y);
    const pGrad = ctx.createRadialGradient(-hs.planetRadius * 0.3, -hs.planetRadius * 0.3, hs.planetRadius * 0.12, 0, 0, hs.planetRadius);
    pGrad.addColorStop(0, '#bae6fd');
    pGrad.addColorStop(0.35, '#0284c7');
    pGrad.addColorStop(0.76, '#0f2942');
    pGrad.addColorStop(1, '#020617');
    ctx.fillStyle = pGrad;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, hs.planetRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Equatorial Drydock Belt + Hangar Bay Glyph
    ctx.strokeStyle = 'rgba(255, 77, 121, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, hs.planetRadius * 1.24, hs.planetRadius * 0.30, 0.28, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = `bold ${Math.round(hs.planetRadius * 0.65)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚙️', 0, 1);
    ctx.restore();

    // 4. Label
    ctx.fillStyle = '#7dd3fc';
    ctx.font = `900 ${Math.round(11.5 * uiScale)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('⚙️ Aegis Shipyard (Hangar & Upgrades)', hs.x, hs.y - hs.planetRadius - 14 * uiScale);

    ctx.restore();
  }

  flyToHomePlanet(openModalNow = false) {
    if (this.mode !== 'galaxy') this.switchMode('galaxy');
    const hp = this.homePlanet || { x: -360, y: 1100, planetRadius: 62 };
    const ang = Math.atan2(this.ship2D.y - hp.y, this.ship2D.x - hp.x);
    this.ship2D.targetX = Math.round(hp.x + Math.cos(ang) * 145);
    this.ship2D.targetY = Math.round(hp.y + Math.sin(ang) * 145);
    this.followShip2D = true;
    if (openModalNow) {
      this.openMyShipStatsModal('stats');
    } else {
      this.showToast(`🌍 Autopilot locked onto Terra Command (${hp.x}, ${hp.y})!`);
    }
  }

  drawHomePlanet2D(ctx, zoom = 1) {
    const hp = this.homePlanet;
    if (!hp) return;
    const t = performance.now() / 1000;
    const uiScale = Math.max(0.85, 1.0 / Math.sqrt(Math.max(0.2, zoom)));

    ctx.save();

    // 1. Emerald & Sapphire Atmospheric Halo
    const aura = ctx.createRadialGradient(hp.x, hp.y, hp.planetRadius * 0.25, hp.x, hp.y, hp.planetRadius * 2.1);
    aura.addColorStop(0, 'rgba(16, 185, 129, 0.30)');
    aura.addColorStop(0.55, 'rgba(56, 189, 248, 0.14)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(hp.x, hp.y, hp.planetRadius * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // 2. Rotating Orbital Telemetry Ring + 4 Relay Satellites
    ctx.save();
    ctx.translate(hp.x, hp.y);
    ctx.rotate(-t * 0.14);
    const ringR = hp.planetRadius * 1.44;
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.48)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const sx = Math.cos(a) * ringR;
      const sy = Math.sin(a) * ringR;
      ctx.fillStyle = i % 2 === 0 ? '#34d399' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Lush Home Planet Sphere
    ctx.save();
    ctx.translate(hp.x, hp.y);
    const pGrad = ctx.createRadialGradient(-hp.planetRadius * 0.32, -hp.planetRadius * 0.32, hp.planetRadius * 0.1, 0, 0, hp.planetRadius);
    pGrad.addColorStop(0, '#a7f3d0');
    pGrad.addColorStop(0.32, '#10b981');
    pGrad.addColorStop(0.68, '#0369a1');
    pGrad.addColorStop(1, '#082f49');
    ctx.fillStyle = pGrad;
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, hp.planetRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tilted Command Ring
    ctx.strokeStyle = 'rgba(167, 243, 208, 0.48)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, hp.planetRadius * 1.24, hp.planetRadius * 0.28, -0.24, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = `bold ${Math.round(hp.planetRadius * 0.65)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌍', 0, 1);
    ctx.restore();

    // 4. Label
    ctx.fillStyle = '#6ee7b7';
    ctx.font = `900 ${Math.round(11.5 * uiScale)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('🌍 Terra Command (Home Planet • Stats & Codex)', hp.x, hp.y - hp.planetRadius - 14 * uiScale);

    ctx.restore();
  }

  _getMinimapRect() {
    const w = this.width || 800;
    const h = this.height || 600;
    const size = w < 640 ? 124 : (w >= 900 ? Math.min(300, Math.max(240, Math.round(h * 0.34))) : 185);
    const pad = 14;
    const x = w - size - pad;
    const y = h - size - pad;
    const btnW = 78;
    const btnH = 24;
    const btnX = w - btnW - pad;
    const btnY = this.minimapOpen ? (y - btnH - 5) : (h - btnH - pad);
    return { x, y, size, btnX, btnY, btnW, btnH };
  }

  _handleMinimapClick(sx, sy) {
    const r = this._getMinimapRect();
    // 1. Toggle button hit test
    if (sx >= r.btnX && sx <= r.btnX + r.btnW && sy >= r.btnY && sy <= r.btnY + r.btnH) {
      this.minimapOpen = !this.minimapOpen;
      try { localStorage.setItem('psg_minimap_open', this.minimapOpen ? '1' : '0'); } catch (e) {}
      return true;
    }
    // 2. Minimap box click -> pan camera to clicked galaxy coordinates
    if (this.minimapOpen && sx >= r.x && sx <= r.x + r.size && sy >= r.y && sy <= r.y + r.size) {
      const half = r.size / 2;
      const mapRange = 8000;
      const normX = (sx - (r.x + half)) / (half - 8);
      const normY = (sy - (r.y + half)) / (half - 8);
      const wx = Math.max(-10000, Math.min(10000, Math.round(normX * mapRange)));
      const wy = Math.max(-10000, Math.min(10000, Math.round(normY * mapRange)));
      this.followShip2D = false;
      this.camX = wx;
      this.camY = wy;
      return true;
    }
    return false;
  }

  _updateAndDrawShipTrail2D(ctx, s) {
    if (!this.ship2DTrail) this.ship2DTrail = [];
    const now = performance.now();
    const trail = this.ship2DTrail;
    const last = trail.length > 0 ? trail[trail.length - 1] : null;
    if (!last || Math.hypot(s.x - last.x, s.y - last.y) >= 10) {
      trail.push({ x: s.x, y: s.y, t: now });
      if (trail.length > 30) trail.shift();
    }
    while (trail.length > 0 && now - trail[0].t > 1150) {
      trail.shift();
    }
    if (trail.length < 2) return;

    // Match equipped NFT Starship flame color if available
    const _psShip = (window.polySpace && typeof window.polySpace.getEquippedStarshipMultiplier === 'function')
      ? window.polySpace.getEquippedStarshipMultiplier() : null;
    const flameColor = (_psShip && _psShip.rarity && _psShip.rarity.flame) || '#00f0ff';
    const invZoom = Math.max(0.85, 1.15 / Math.sqrt(Math.max(0.15, this.camZoom || 1)));

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < trail.length; i++) {
      const p0 = trail[i - 1];
      const p1 = trail[i];
      const ageFrac = Math.max(0, 1 - (now - p1.t) / 1150);
      const ratio = (i / trail.length) * ageFrac;
      if (ratio <= 0.02) continue;

      // Outer neon plasma glow
      ctx.strokeStyle = flameColor;
      ctx.globalAlpha = ratio * 0.48;
      ctx.lineWidth = Math.max(1.5, 8.5 * ratio * invZoom);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      // Bright white-hot inner core
      ctx.strokeStyle = '#e0faff';
      ctx.globalAlpha = ratio * 0.65;
      ctx.lineWidth = Math.max(0.8, 2.8 * ratio * invZoom);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawGalaxyMinimap2D(ctx) {
    const r = this._getMinimapRect();
    const t = performance.now() / 1000;

    ctx.save();
    // 1. Toggle Pill Button
    ctx.fillStyle = this.minimapOpen ? 'rgba(8, 15, 32, 0.88)' : 'rgba(8, 15, 32, 0.92)';
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(r.btnX, r.btnY, r.btnW, r.btnH, 6);
    else ctx.rect(r.btnX, r.btnY, r.btnW, r.btnH);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#00f0ff';
    ctx.font = '800 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.minimapOpen ? '🗺️ HIDE' : '🗺️ RADAR', r.btnX + r.btnW / 2, r.btnY + r.btnH / 2 + 0.5);

    if (!this.minimapOpen) {
      ctx.restore();
      return;
    }

    // 2. Radar Frame Backdrop
    const cx = r.x + r.size / 2;
    const cy = r.y + r.size / 2;
    const rad = r.size / 2 - 8;
    const mapRange = 8000;
    const dotScale = r.size >= 220 ? 1.4 : 1.0;
    const toMap = (wx, wy) => ({
      mx: cx + (wx / mapRange) * rad,
      my: cy + (wy / mapRange) * rad
    });

    ctx.fillStyle = 'rgba(4, 8, 20, 0.88)';
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(r.x, r.y, r.size, r.size, 10);
    else ctx.rect(r.x, r.y, r.size, r.size);
    ctx.fill();
    ctx.stroke();

    // Clip inside minimap box
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(r.x + 1, r.y + 1, r.size - 2, r.size - 2, 9);
    else ctx.rect(r.x + 1, r.y + 1, r.size - 2, r.size - 2);
    ctx.clip();

    // Concentric range rings & crosshairs
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.14)';
    ctx.lineWidth = 0.8;
    [0.33, 0.66, 1.0].forEach(f => {
      ctx.beginPath();
      ctx.arc(cx, cy, rad * f, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(r.x + 6, cy); ctx.lineTo(r.x + r.size - 6, cy);
    ctx.moveTo(cx, r.y + 6); ctx.lineTo(cx, r.y + r.size - 6);
    ctx.stroke();

    // 50 Solar Systems
    if (this.solarSystems) {
      for (const sys of this.solarSystems) {
        const p = toMap(sys.x, sys.y);
        const cleared = this.clearedSystems && this.clearedSystems.has(sys.id);
        ctx.fillStyle = cleared ? '#00ff88' : 'rgba(148, 163, 184, 0.65)';
        ctx.beginPath();
        ctx.arc(p.mx, p.my, (cleared ? 2.1 : 1.7) * dotScale, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5 Inner Hubs + Outpost Hub (0,0)
    const hubs = [
      { x: 0, y: 0, c: '#00f0ff', sz: 2.6 },
      this.tradeHub ? { x: this.tradeHub.x, y: this.tradeHub.y, c: '#f59e0b', sz: 2.2 } : null,
      this.hangarStation ? { x: this.hangarStation.x, y: this.hangarStation.y, c: '#38bdf8', sz: 2.2 } : null,
      this.opsHub ? { x: this.opsHub.x, y: this.opsHub.y, c: '#fb923c', sz: 2.2 } : null,
      this.homePlanet ? { x: this.homePlanet.x, y: this.homePlanet.y, c: '#2dd4bf', sz: 2.2 } : null,
      this.stakingStation ? { x: this.stakingStation.x, y: this.stakingStation.y, c: '#ffd700', sz: 2.4 } : null,
      this.duelArena ? { x: this.duelArena.x, y: this.duelArena.y, c: '#ff0055', sz: 2.4 } : null,
      this.starforgeStation ? { x: this.starforgeStation.x, y: this.starforgeStation.y, c: '#f0abfc', sz: 2.5 } : null
    ].filter(Boolean);
    for (const h of hubs) {
      const p = toMap(h.x, h.y);
      ctx.fillStyle = h.c;
      ctx.beginPath();
      ctx.arc(p.mx, p.my, h.sz, 0, Math.PI * 2);
      ctx.fill();
    }

    // World Boss (pulsing crimson)
    if (this.worldBoss) {
      const bp = toMap(this.worldBoss.x, this.worldBoss.y);
      const pulse = 3.2 + Math.sin(t * 4) * 1.1;
      ctx.strokeStyle = 'rgba(255, 0, 85, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(bp.mx, bp.my, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ff0055';
      ctx.beginPath();
      ctx.arc(bp.mx, bp.my, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Weekly Black Hole Rift (pulsing purple/gold ring)
    if (this.weeklyBlackHole) {
      const rp = toMap(this.weeklyBlackHole.x, this.weeklyBlackHole.y);
      const pulse = 3.8 + Math.sin(t * 3.5) * 1.3;
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(rp.mx, rp.my, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.arc(rp.mx, rp.my, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Deep-Space Scanner Rings (manual-only with fade) & Discovered Caches on Corner Radar Minimap
    const scanRemaining = (this._giftScanOverlayUntil || 0) - Date.now();
    if (scanRemaining > 0 && Array.isArray(this.giftScanHistory)) {
      const scanFade = Math.min(1, scanRemaining / 3000);
      for (let i = 0; i < this.giftScanHistory.length; i++) {
        const entry = this.giftScanHistory[i];
        if (!entry || !entry.radius) continue;
        const isLatest = i === this.giftScanHistory.length - 1;
        const theme = this._getGiftScanTheme(entry.heat);
        const spRing = toMap(entry.x, entry.y);
        const rPx = (entry.radius / mapRange) * rad;
        ctx.strokeStyle = `rgba(${theme.strokeRgb}, ${(isLatest ? 0.72 : 0.28) * scanFade})`;
        ctx.lineWidth = isLatest ? 1.3 : 0.9;
        if (!isLatest) ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.arc(spRing.mx, spRing.my, Math.max(2, rPx), 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    if (Array.isArray(this.hiddenGifts)) {
      for (const g of this.hiddenGifts) {
        if (!g || !Number.isFinite(Number(g.x)) || !Number.isFinite(Number(g.y))) continue;
        const gp = toMap(g.x, g.y);
        if (g.claimed) {
          ctx.fillStyle = (g.isEasterEgg || g.is_easter_egg) ? '#c084fc' : '#34d399';
          ctx.strokeStyle = 'rgba(2, 6, 23, 0.9)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.arc(gp.mx, gp.my, 2.4 * dotScale, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          const pulse = 3.4 + Math.sin(t * 5) * 1.1;
          ctx.strokeStyle = 'rgba(255, 215, 0, 0.9)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(gp.mx, gp.my, pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#ffd700';
          ctx.beginPath();
          ctx.arc(gp.mx, gp.my, 2.2 * dotScale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Current Camera Viewport Box
    const viewW = ((this.width || 800) / (this.camZoom || 1)) / mapRange * rad;
    const viewH = ((this.height || 600) / (this.camZoom || 1)) / mapRange * rad;
    const camP = toMap(this.camX || 0, this.camY || 0);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(camP.mx - viewW / 2, camP.my - viewH / 2, Math.max(6, viewW), Math.max(6, viewH));

    // Player Ship Autopilot Line & Live Blip
    if (this.ship2D) {
      const sp = toMap(this.ship2D.x, this.ship2D.y);
      if (this.ship2D.targetX !== null && this.ship2D.targetY !== null) {
        const tp = toMap(this.ship2D.targetX, this.ship2D.targetY);
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(sp.mx, sp.my);
        ctx.lineTo(tp.mx, tp.my);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(sp.mx, sp.my, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.restore();
    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // 3D1. AUTO-GENERATED WEEKLY BLACK HOLE RIFT (LV 30+ • 2-3 PASSIVE CARRIERS)
  // --------------------------------------------------------------------------
  _getUtcIsoWeekKey() {
    const d = new Date();
    const tmp = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const dayNum = tmp.getUTCDay() || 7;
    tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
    return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  }

  _getNextMondayUtcCountdown() {
    const now = new Date();
    const day = now.getUTCDay(); // 0=Sun, 1=Mon
    const daysUntilMon = day === 0 ? 1 : (8 - day);
    const nextMon = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysUntilMon, 0, 0, 0);
    const diff = Math.max(0, nextMon - now.getTime());
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    return `${d}d ${h}h ${m}m`;
  }

  generateWeeklyBlackHole() {
    const weekKey = this._getUtcIsoWeekKey();
    let hash = 2166136261;
    for (let i = 0; i < weekKey.length; i++) {
      hash ^= weekKey.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const rand = () => {
      hash ^= hash << 13; hash ^= hash >>> 17; hash ^= hash << 5;
      return ((hash >>> 0) % 100000) / 100000;
    };

    const names = [
      'Obsidian Maw', 'Chronos Singularity', 'Abyssal Event Horizon',
      'Crimson Void Rift', 'Aether Singularity', 'Erebus Collapse',
      'Hyperion Wormhole', 'Nyx Singularity', 'Eclipse Horizon',
      'Vortex of Tartarus', 'Omega Gravity Well', 'Astral Abyss'
    ];
    const palettes = [
      { core: '#050014', ring1: '#a855f7', ring2: '#00f0ff', glow: 'rgba(168,85,247,0.34)' },
      { core: '#080010', ring1: '#ff007f', ring2: '#ffd700', glow: 'rgba(255,0,127,0.32)' },
      { core: '#020817', ring1: '#00f0ff', ring2: '#38bdf8', glow: 'rgba(0,240,255,0.32)' },
      { core: '#0f0500', ring1: '#f59e0b', ring2: '#ff0055', glow: 'rgba(245,158,11,0.34)' }
    ];
    const allSwarmTypes = [
      { archetype: 'swarm',       label: 'Void Drones',       color: '#34d399', radius: 28, speed: 225 },
      { archetype: 'interceptor', label: 'Rift Interceptors', color: '#38bdf8', radius: 30, speed: 245 },
      { archetype: 'raider',      label: 'Corsair Raiders',   color: '#f59e0b', radius: 32, speed: 215 },
      { archetype: 'fighter',     label: 'Singularity Scouts',color: '#ff4d88', radius: 30, speed: 220 },
      { archetype: 'bomber',      label: 'Plasma Skiffs',     color: '#c084fc', radius: 34, speed: 195 }
    ];

    // Pick a clear outer-galaxy position on radius 4400..7200 (avoiding World Boss & Solar Systems)
    let bx = -5200, by = -4200;
    for (let attempt = 0; attempt < 30; attempt++) {
      const ang = rand() * Math.PI * 2;
      const dist = 4400 + rand() * 2800;
      const tx = Math.round(Math.cos(ang) * dist);
      const ty = Math.round(Math.sin(ang) * dist);
      const farBoss = Math.hypot(tx - 3000, ty - 3000) > 1300;
      const farSys = !(this.solarSystems || []).some(s => Math.hypot(tx - s.x, ty - s.y) < 550);
      if (farBoss && farSys) { bx = tx; by = ty; break; }
    }

    const name = names[Math.floor(rand() * names.length)];
    const palette = palettes[Math.floor(rand() * palettes.length)];
    const carrierCount = rand() < 0.5 ? 2 : 3;
    // Shuffle swarm pool and pick 3-4 distinct easy ship types for this week
    const shuffled = [...allSwarmTypes].sort(() => rand() - 0.5);
    const swarmPool = shuffled.slice(0, 3 + (rand() < 0.5 ? 1 : 0));

    return {
      weekKey,
      name,
      x: bx,
      y: by,
      radius: 78,
      carrierCount,
      palette,
      swarmPool,
      recommendedLevel: 30
    };
  }

  _isWeeklyRiftClearedThisWeek() {
    const bh = this.weeklyBlackHole || this.generateWeeklyBlackHole();
    const ps = (window.polySpace && window.polySpace.state)
      || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
    return String(ps.weeklyRiftClearedWeek || '') === String(bh.weekKey);
  }

  flyToWeeklyBlackHole(openModalNow = false) {
    if (this.mode !== 'galaxy') this.switchMode('galaxy');
    const curWeek = this._getUtcIsoWeekKey();
    if (!this.weeklyBlackHole || this.weeklyBlackHole.weekKey !== curWeek) {
      this.weeklyBlackHole = this.generateWeeklyBlackHole();
    }
    const bh = this.weeklyBlackHole;
    const ang = Math.atan2(this.ship2D.y - bh.y, this.ship2D.x - bh.x);
    this.ship2D.targetX = Math.round(bh.x + Math.cos(ang) * (bh.radius + 135));
    this.ship2D.targetY = Math.round(bh.y + Math.sin(ang) * (bh.radius + 135));
    this.followShip2D = true;
    this.camX = bh.x;
    this.camY = bh.y;
    if (openModalNow) {
      this.openWeeklyBlackHoleModal();
    } else {
      this.showToast(`🌀 Autopilot locked onto Weekly Rift: ${bh.name} (${bh.x}, ${bh.y})!`);
    }
  }

  drawWeeklyBlackHole2D(ctx, zoom = 1) {
    const curWeek = this._getUtcIsoWeekKey();
    if (!this.weeklyBlackHole || this.weeklyBlackHole.weekKey !== curWeek) {
      this.weeklyBlackHole = this.generateWeeklyBlackHole();
    }
    const bh = this.weeklyBlackHole;
    if (!bh) return;
    const t = performance.now() / 1000;
    const uiScale = Math.max(0.85, 1.0 / Math.sqrt(Math.max(0.18, zoom)));
    const cleared = this._isWeeklyRiftClearedThisWeek();

    ctx.save();
    ctx.translate(bh.x, bh.y);

    // 1. Gravitational lensing outer halo
    const aura = ctx.createRadialGradient(0, 0, bh.radius * 0.35, 0, 0, bh.radius * 2.4);
    aura.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
    aura.addColorStop(0.38, bh.palette.glow);
    aura.addColorStop(0.7, 'rgba(0, 240, 255, 0.12)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, bh.radius * 2.4, 0, Math.PI * 2);
    ctx.fill();

    // 2. Swirling tilted relativistic accretion disks
    ctx.save();
    ctx.rotate(t * 0.45);
    ctx.strokeStyle = bh.palette.ring1;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, 0, bh.radius * 1.65, bh.radius * 0.52, -0.35, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = bh.palette.ring2;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.ellipse(0, 0, bh.radius * 1.25, bh.radius * 0.42, 0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 3. Orbiting photon sparks
    for (let i = 0; i < 6; i++) {
      const a = t * 1.2 + (i * Math.PI) / 3;
      const ox = Math.cos(a) * bh.radius * 1.35;
      const oy = Math.sin(a) * bh.radius * 0.65;
      ctx.fillStyle = i % 2 === 0 ? bh.palette.ring1 : bh.palette.ring2;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.arc(ox, oy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 4. Pitch-black singularity event horizon + glowing rim
    ctx.fillStyle = '#020008';
    ctx.beginPath();
    ctx.arc(0, 0, bh.radius * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 2.6;
    ctx.shadowColor = bh.palette.ring1;
    ctx.shadowBlur = 18;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 5. Labels
    ctx.textAlign = 'center';
    ctx.font = `900 ${Math.round(13 * uiScale)}px sans-serif`;
    ctx.fillStyle = '#e9d5ff';
    ctx.fillText(`🌀 ${bh.name.toUpperCase()} (WEEKLY RIFT)`, 0, -bh.radius * 1.22 - 8 * uiScale);

    ctx.font = `800 ${Math.round(10.5 * uiScale)}px monospace`;
    ctx.fillStyle = cleared ? '#00ff88' : '#ffd700';
    ctx.fillText(
      cleared ? '✓ WEEKLY BOUNTY CLEARED • REPLAY FOR XP' : `LV 30+ • ${bh.carrierCount} MOTHERSHIPS • 500 PGT + 100K IRON`,
      0,
      bh.radius * 1.28 + 12 * uiScale
    );

    ctx.restore();
  }

  openWeeklyBlackHoleModal() {
    const curWeek = this._getUtcIsoWeekKey();
    if (!this.weeklyBlackHole || this.weeklyBlackHole.weekKey !== curWeek) {
      this.weeklyBlackHole = this.generateWeeklyBlackHole();
    }
    const bh = this.weeklyBlackHole;
    const cleared = this._isWeeklyRiftClearedThisWeek();
    this.updateUpgrades();
    const avgGear = Math.round(((this.shieldLevel || 1) + (this.turretLevel || 1)) / 2);

    let modal = document.getElementById('weekly-rift-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'weekly-rift-modal';
      modal.style.cssText = 'position:fixed; inset:0; background:rgba(2,4,14,0.84); backdrop-filter:blur(8px); z-index:100000027; display:none; align-items:center; justify-content:center; padding:14px;';
      modal.addEventListener('click', (ev) => {
        if (ev.target === modal) modal.style.display = 'none';
      });
      document.body.appendChild(modal);
    }

    const swarmBadges = bh.swarmPool.map(s => `<span style="background:rgba(255,255,255,0.06); border:1px solid ${s.color}66; color:${s.color}; padding:2px 8px; border-radius:999px; font-size:0.72rem; font-weight:800;">${s.label}</span>`).join(' ');
    const gearWarn = avgGear < 30
      ? `<div style="background:rgba(245,158,11,0.12); border:1px solid rgba(245,158,11,0.45); color:#fde68a; border-radius:8px; padding:7px 10px; font-size:0.74rem; margin-bottom:10px;">⚠️ Recommended Gear: <strong>Lv 30+</strong> (your avg Shield/Turrets: <strong>Lv ${avgGear}</strong>). Anyone can attempt it, but it will be tough!</div>`
      : `<div style="background:rgba(0,255,136,0.10); border:1px solid rgba(0,255,136,0.35); color:#86efac; border-radius:8px; padding:7px 10px; font-size:0.74rem; margin-bottom:10px;">✅ Combat Ready! Your Avg Shield/Turrets (<strong>Lv ${avgGear}</strong>) meets the Lv 30+ recommendation.</div>`;

    modal.innerHTML = `
      <div style="background:linear-gradient(160deg,#0c071c,#050814); border:2px solid #a855f7; border-radius:14px; max-width:500px; width:100%; padding:18px 20px; box-shadow:0 0 40px rgba(168,85,247,0.38); color:#f8fafc;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; margin-bottom:10px;">
          <div>
            <div style="font-size:0.68rem; color:#c084fc; font-weight:900; letter-spacing:0.8px;">🌀 WEEKLY BLACK HOLE RIFT • ${bh.weekKey} • RESETS IN ${this._getNextMondayUtcCountdown()}</div>
            <h3 style="margin:3px 0 0; font-size:1.18rem; font-weight:900; color:#fff;">${bh.name}</h3>
          </div>
          <button type="button" onclick="document.getElementById('weekly-rift-modal').style.display='none'" style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.2); color:#fff; border-radius:8px; padding:4px 10px; cursor:pointer; font-weight:800;">✕</button>
        </div>

        <p style="font-size:0.8rem; color:#cbd5e1; line-height:1.45; margin:0 0 10px;">
          A massive outer-rim singularity has opened at <code>(${bh.x}, ${bh.y})</code>! Destroy all <strong style="color:#ffd700;">${bh.carrierCount} passive Rift Motherships</strong> (non-attacking, heavy Lv 30+ armor) while fighting through continuous waves of varied easy swarm ships to collapse the Black Hole.
        </p>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:10px;">
          <div style="background:rgba(255,215,0,0.08); border:1px solid rgba(255,215,0,0.35); border-radius:9px; padding:8px 10px;">
            <div style="font-size:0.66rem; color:#fde68a; font-weight:800; text-transform:uppercase;">Weekly First-Clear Bounty</div>
            <div style="font-size:0.9rem; font-weight:900; color:${cleared ? '#00ff88' : '#ffd700'}; margin-top:2px;">
              ${cleared ? '✓ Claimed This Week' : '500 PGT + 100,000 Iron'}
            </div>
            <div style="font-size:0.68rem; color:#94a3b8; margin-top:2px;">Once per week (resets Mon 00:00 UTC)</div>
          </div>
          <div style="background:rgba(0,240,255,0.07); border:1px solid rgba(0,240,255,0.3); border-radius:9px; padding:8px 10px;">
            <div style="font-size:0.66rem; color:#7dd3fc; font-weight:800; text-transform:uppercase;">Every Run Rewards</div>
            <div style="font-size:0.9rem; font-weight:900; color:#00f0ff; margin-top:2px;">Kill PGT + Lv 30 XP</div>
            <div style="font-size:0.68rem; color:#94a3b8; margin-top:2px;">Repeatable anytime (1 PGT/kill + XP)</div>
          </div>
        </div>

        <div style="margin-bottom:10px;">
          <div style="font-size:0.68rem; color:#94a3b8; font-weight:800; text-transform:uppercase; margin-bottom:5px;">This Week's Rift Swarm (${bh.carrierCount} Passive Motherships)</div>
          <div style="display:flex; flex-wrap:wrap; gap:5px;">${swarmBadges}</div>
        </div>

        ${gearWarn}

        <div style="display:flex; gap:8px; justify-content:flex-end;">
          <button type="button" onclick="document.getElementById('weekly-rift-modal').style.display='none'" style="padding:8px 14px; border-radius:8px; border:1px solid rgba(255,255,255,0.2); background:rgba(255,255,255,0.06); color:#cbd5e1; font-weight:700; cursor:pointer;">Close</button>
          <button type="button" onclick="document.getElementById('weekly-rift-modal').style.display='none'; window.PolySpaceGalaxy.instance.launchWeeklyRift3D();" style="flex:1; padding:9px 16px; border-radius:8px; border:none; background:linear-gradient(135deg,#a855f7,#00f0ff); color:#000; font-weight:900; font-size:0.86rem; cursor:pointer; box-shadow:0 0 18px rgba(168,85,247,0.5);">🚀 Enter Black Hole Rift</button>
        </div>
      </div>
    `;
    modal.style.display = 'flex';
  }

  _spawnRiftSwarmShip(carrierPos, idx = 0) {
    const bh = this.weeklyBlackHole || this.generateWeeklyBlackHole();
    const pool = bh.swarmPool && bh.swarmPool.length ? bh.swarmPool : [{ archetype: 'swarm', label: 'Void Drone', color: '#34d399', radius: 28, speed: 225 }];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const now = performance.now();
    const sysLvl = 30;
    const baseHp = 85 + Math.pow(sysLvl, 1.54) * 14.5;
    const baseDmg = 13 + Math.pow(sysLvl, 1.36) * 2.35;
    const ang = Math.random() * Math.PI * 2;
    const spread = 130 + Math.random() * 140;
    const pos = {
      x: carrierPos.x + Math.cos(ang) * spread,
      y: carrierPos.y + (Math.random() - 0.5) * 140,
      z: carrierPos.z + Math.sin(ang) * spread
    };
    const p = this.player3D;
    const dirToPlayer = p ? this.vecNorm({ x: p.pos.x - pos.x, y: p.pos.y - pos.y, z: p.pos.z - pos.z }) : { x: 0, y: 0, z: -1 };
    this.enemies3D.push({
      id: `rift_swarm_${now}_${idx}_${Math.floor(Math.random() * 999)}`,
      name: pick.label,
      archetype: pick.archetype,
      bossType: null,
      isBoss: false,
      isRiftCarrier: false,
      noFire: false,
      isSingularityBoss: false,
      pos,
      vel: { x: dirToPlayer.x * pick.speed, y: dirToPlayer.y * pick.speed, z: dirToPlayer.z * pick.speed },
      // Easy, fast-to-pop swarm ships (~22% of Lv30 base HP, ~30% damage)
      hp: Math.round(baseHp * 0.22),
      maxHp: Math.round(baseHp * 0.22),
      enemyShield: 0,
      maxEnemyShield: 0,
      sniperCharge: 0,
      lastMissileAt: now + 999999,
      lastHitAt: now,
      dmg: Math.round(baseDmg * 0.30),
      speed: pick.speed,
      curSpeed: pick.speed,
      radius: pick.radius,
      color: pick.color,
      aiState: 'attack_pass',
      aiTimer: 0,
      flankSide: Math.random() < 0.5 ? -1 : 1,
      flankUp: (Math.random() - 0.5) * 220,
      reengageDist: 2300,
      lastShot: now + 900 + Math.random() * 900
    });
    this.spawn3DExplosion(pos, pick.color, 7);
  }

  launchWeeklyRift3D() {
    this.updateUpgrades();
    const curWeek = this._getUtcIsoWeekKey();
    if (!this.weeklyBlackHole || this.weeklyBlackHole.weekKey !== curWeek) {
      this.weeklyBlackHole = this.generateWeeklyBlackHole();
    }
    const bh = this.weeklyBlackHole;
    this.isWeeklyRiftMission = true;
    this.riftCarriersDestroyed = 0;
    this.riftTotalCarriers = bh.carrierCount || 2;
    this.activeSystem = {
      id: 0,
      level: 30,
      name: `🌀 ${bh.name} (Weekly Rift)`,
      x: bh.x,
      y: bh.y,
      color: bh.palette.ring1
    };
    this.missionKills = 0;
    this.missionAsteroidsDestroyed = 0;
    this.activeMissionSessionId = null;
    this.useKeyboardSteer = true;
    this.switchMode('combat3d');

    // Initialize 3D Player Ship (same stats formula as standard Solar System missions)
    this.rarityBonus = this.getShipRarityBonuses();
    this.sectorTheme = {
      id: 'weekly_rift',
      label: 'Weekly Rift',
      bgTop: '#060212',
      bgBot: '#02040a',
      nebulaColor: bh.palette.glow || 'rgba(168,85,247,0.28)',
      dustColor: 'rgba(192, 132, 252, 0.50)',
      speedMult: 1.0,
      missileCdMult: 1.0,
      enemyHpMult: 1.0,
      enemyDmgMult: 1.0
    };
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
      speed: 220,
      shield: maxShield,
      maxShield: maxShield,
      hull: maxHull,
      maxHull: maxHull,
      lastHitTime: 0,
      lastFireTime: 0
    };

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
    this.missileCooldownMs = Math.round(10000 * this.rarityBonus.cdMult);
    this.missileCamImpact = null;
    this.explosions3D = [];
    this.enemies3D = [];
    this.waveSpawnQueue = [];
    this.nextSpawnAt = 0;
    this.combatWave = 1;
    this.combatMaxWaves = 1;
    this.missionStartTime = performance.now();
    this.combatEnded = false;

    this.spawnSectorAsteroids3D();

    // Spawn 2 or 3 PASSIVE Rift Motherships (start further away, high HP, 30s invulnerability shield, pace near player speed)
    const now = performance.now();
    this.riftShieldUntil = now + 30000;
    this.riftShieldDropAnnounced = false;
    const lv30BaseHp = 85 + Math.pow(30, 1.54) * 14.5; // ~2,810
    const carrierHp = Math.round(lv30BaseHp * 10.5);   // ~29,500 HP + ~13,275 Shield (~42.8k EHP each)
    const carrierShield = Math.round(carrierHp * 0.45);
    for (let c = 0; c < bh.carrierCount; c++) {
      const spreadX = (c - (bh.carrierCount - 1) / 2) * 820;
      const spreadY = (c % 2 === 0 ? 1 : -1) * 160;
      const dist = 3000 + c * 300;
      const cPos = {
        x: spreadX,
        y: spreadY,
        z: dist
      };
      this.enemies3D.push({
        id: `rift_carrier_${c}_${now}`,
        name: `🛸 Rift Mothership ${c + 1}/${bh.carrierCount}`,
        archetype: 'boss',
        bossType: 'carrier',
        isBoss: true,
        isRiftCarrier: true,
        noFire: true,
        invulnerableUntil: now + 30000,
        isSingularityBoss: false,
        pos: cPos,
        vel: { x: 0, y: 0, z: 205 },
        hp: carrierHp,
        maxHp: carrierHp,
        enemyShield: carrierShield,
        maxEnemyShield: carrierShield,
        sniperCharge: 0,
        lastMissileAt: now + 9999999,
        lastNovaAt: now + 9999999,
        lastCarrierSpawnAt: now - (c * 1600),
        lastHitAt: now,
        dmg: 0,
        speed: 205,
        curSpeed: 205,
        radius: 112,
        color: bh.palette.ring1,
        aiState: 'rift_pace',
        aiTimer: 0,
        flankSide: c % 2 === 0 ? -1 : 1,
        flankUp: (c - 1) * 160,
        reengageDist: 2800,
        lastShot: now + 9999999
      });
    }

    // Spawn initial easy swarm ships around the carriers
    for (let i = 0; i < 4; i++) {
      const host = this.enemies3D[i % bh.carrierCount];
      if (host) this._spawnRiftSwarmShip(host.pos, i);
    }

    this.update3DHUD();
    this.showToast(`🌀 ${bh.name}: Destroy all ${bh.carrierCount} passive Rift Motherships!`);
  }

  // --------------------------------------------------------------------------
  // 3D2. VAULT CITADEL — STAKING STATION (PGT + ALL 4 POLYSPACE ORES)
  // --------------------------------------------------------------------------
  flyToStakingStation(openModalNow = false) {
    if (this.mode !== 'galaxy') this.switchMode('galaxy');
    const ss = this.stakingStation || { x: 1220, y: -1020, planetRadius: 60 };
    const ang = Math.atan2(this.ship2D.y - ss.y, this.ship2D.x - ss.x);
    this.ship2D.targetX = Math.round(ss.x + Math.cos(ang) * 145);
    this.ship2D.targetY = Math.round(ss.y + Math.sin(ang) * 145);
    this.followShip2D = true;
    if (openModalNow) {
      this.openStakingStationModal();
    } else {
      this.showToast(`🏦 Autopilot locked onto Vault Citadel (${ss.x}, ${ss.y})!`);
    }
  }

  drawStakingStation2D(ctx, zoom = 1) {
    const ss = this.stakingStation;
    if (!ss) return;
    const t = performance.now() / 1000;
    const uiScale = Math.max(0.85, 1.0 / Math.sqrt(Math.max(0.2, zoom)));

    ctx.save();

    // 1. Gold & Amethyst Vault Aura
    const aura = ctx.createRadialGradient(ss.x, ss.y, ss.planetRadius * 0.25, ss.x, ss.y, ss.planetRadius * 2.15);
    aura.addColorStop(0, 'rgba(255, 215, 0, 0.30)');
    aura.addColorStop(0.55, 'rgba(168, 85, 247, 0.14)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(ss.x, ss.y, ss.planetRadius * 2.15, 0, Math.PI * 2);
    ctx.fill();

    // 2. Rotating Octagonal Golden Vault Ring
    ctx.save();
    ctx.translate(ss.x, ss.y);
    ctx.rotate(t * 0.15);
    const ringR = ss.planetRadius * 1.44;
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.55)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const px = Math.cos(a) * ringR;
      const py = Math.sin(a) * ringR;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = i % 2 === 0 ? '#ffd700' : '#c084fc';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * ringR, Math.sin(a) * ringR, 3.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Crystalline Vault Citadel Core
    ctx.save();
    ctx.translate(ss.x, ss.y);
    const pGrad = ctx.createRadialGradient(-ss.planetRadius * 0.3, -ss.planetRadius * 0.3, ss.planetRadius * 0.1, 0, 0, ss.planetRadius);
    pGrad.addColorStop(0, '#fef08a');
    pGrad.addColorStop(0.32, '#f59e0b');
    pGrad.addColorStop(0.72, '#581c87');
    pGrad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = pGrad;
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, ss.planetRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(254, 240, 138, 0.5)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, ss.planetRadius * 1.25, ss.planetRadius * 0.28, 0.22, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = `bold ${Math.round(ss.planetRadius * 0.64)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏦', 0, 1);
    ctx.restore();

    // 4. Label
    ctx.fillStyle = '#fde047';
    ctx.font = `900 ${Math.round(11.5 * uiScale)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('🏦 Vault Citadel (PGT & Ore Staking)', ss.x, ss.y - ss.planetRadius - 14 * uiScale);

    ctx.restore();
  }

  _getVaultPoolMeta(pool) {
    const key = (pool || 'pgt').toLowerCase();
    const map = {
      pgt:      { key: 'pgt',      label: 'PGT',      icon: '⚡', color: '#00ff88', stateKey: null },
      iron:     { key: 'iron',     label: 'Iron',     icon: '🪨', color: '#cbd5e1', stateKey: 'iron' },
      titanium: { key: 'titanium', label: 'Titanium', icon: '⚙️', color: '#38bdf8', stateKey: 'titanium' },
      quantum:  { key: 'quantum',  label: 'Quantum',  icon: '💎', color: '#c084fc', stateKey: 'quantum' },
      pgt_ore:  { key: 'pgt_ore',  label: 'PGT Ore',  icon: '☄️', color: '#fbbf24', stateKey: 'pgtOre' }
    };
    return map[key] || map.pgt;
  }

  _getVaultPoolBalance(pool) {
    const meta = this._getVaultPoolMeta(pool);
    if (meta.key === 'pgt') {
      return Number((window.appState && window.appState.state && window.appState.state.balancePgt) || 0);
    }
    const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
    return Number(ps[meta.stateKey] || 0);
  }

  _setVaultOreBalance(pool, newVal) {
    const meta = this._getVaultPoolMeta(pool);
    if (!meta.stateKey || newVal === null || newVal === undefined) return;
    const cleanVal = Math.max(0, Number(newVal));
    if (window.polySpace && window.polySpace.state) {
      window.polySpace.state[meta.stateKey] = cleanVal;
      if (typeof window.polySpace.updateUI === 'function') window.polySpace.updateUI();
    }
    if (window.appState && window.appState.state && window.appState.state.spaceState) {
      window.appState.state.spaceState[meta.stateKey] = cleanVal;
    }
  }

  _calcVaultApy(tier) {
    const baseApy = tier === 'year' ? 3.0 : (tier === 'month' ? 2.0 : 1.0);
    const as = window.appState;
    const multis = (as && typeof as.getMultipliers === 'function') ? as.getMultipliers() : { nftStakingBoost: 1.0, ambassadorStakingBoost: 1.0 };
    const isVip = !!(as && typeof as.isVipActive === 'function' && as.isVipActive());
    const vipLvl = (as && typeof as.getVipLevel === 'function') ? as.getVipLevel() : 2;
    const vipMult = multis.vipStakingBoost !== undefined ? multis.vipStakingBoost : (isVip ? (vipLvl >= 2 ? 2.0 : 1.25) : 1.0);
    const finalApy = Math.min(50.0, baseApy * (multis.nftStakingBoost || 1.0) * (multis.ambassadorStakingBoost || 1.0) * vipMult);
    return { baseApy, finalApy, vipMult, nftBoost: multis.nftStakingBoost || 1.0, ambBoost: multis.ambassadorStakingBoost || 1.0 };
  }

  async openStakingStationModal(pool = null) {
    if (pool) this._vaultPool = pool;
    if (!this._vaultPool) this._vaultPool = 'pgt';
    if (!this._vaultTier) this._vaultTier = 'day';

    let modal = document.getElementById('vault-citadel-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'vault-citadel-modal';
      modal.style.cssText = 'position:fixed; inset:0; background:rgba(2,6,18,0.84); backdrop-filter:blur(6px); z-index:100000026; display:none; align-items:center; justify-content:center; padding:12px;';
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeStakingStationModal();
      });
      modal.innerHTML = `
        <div style="width:min(580px, 96vw); max-height:92vh; overflow-y:auto; background:linear-gradient(160deg, rgba(16,14,42,0.98), rgba(6,8,24,0.98)); border:1px solid rgba(255,215,0,0.48); border-radius:14px; padding:16px; color:#f8fafc; box-shadow:0 0 40px rgba(255,215,0,0.2);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px;">
            <div>
              <div style="font-size:0.66rem; font-weight:900; color:#fde047; letter-spacing:1px; text-transform:uppercase;">🏦 VAULT CITADEL • STAKING STATION</div>
              <h3 style="margin:2px 0 0 0; font-size:1.05rem; color:#fff;">⚡ PGT &amp; PolySpace Ore Staking</h3>
            </div>
            <button type="button" onclick="window.PolySpaceGalaxy.instance.closeStakingStationModal()" style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.2); color:#fff; border-radius:8px; padding:4px 10px; font-weight:800; cursor:pointer;">✕</button>
          </div>
          <div id="vault-citadel-status" style="display:none; margin-bottom:8px; padding:7px 10px; border-radius:8px; font-size:0.74rem; font-weight:700;"></div>
          <div id="vault-citadel-body"></div>
        </div>
      `;
      document.body.appendChild(modal);
    }

    modal.style.display = 'flex';
    this.renderStakingStationModal();

    // Refresh canonical stakes from Supabase on open
    try {
      const { sb, pid } = this._getSupabaseAndPlayerId();
      const wallet = (typeof window.getStakingWalletAddress === 'function' ? window.getStakingWalletAddress() : pid) || pid;
      if (sb && wallet) {
        const { data } = await sb.rpc('get_user_stakes', { p_wallet: wallet });
        if (data && data.success && Array.isArray(data.stakes) && window.appState) {
          window.appState.state.stakes = data.stakes.map(s => ({ ...s, interest: s.interest || 0 }));
          this.renderStakingStationModal();
        }
      }
    } catch (_) {}

    if (this._vaultStationTimer) clearInterval(this._vaultStationTimer);
    this._vaultStationTimer = setInterval(() => {
      const m = document.getElementById('vault-citadel-modal');
      if (!m || m.style.display === 'none') {
        clearInterval(this._vaultStationTimer);
        this._vaultStationTimer = null;
        return;
      }
      this._tickVaultStationYields();
    }, 1000);
  }

  closeStakingStationModal() {
    if (this._vaultStationTimer) {
      clearInterval(this._vaultStationTimer);
      this._vaultStationTimer = null;
    }
    const modal = document.getElementById('vault-citadel-modal');
    if (modal) modal.style.display = 'none';
  }

  selectVaultPool(pool) {
    this._vaultPool = pool;
    this.renderStakingStationModal();
  }

  selectVaultTier(tier) {
    this._vaultTier = tier;
    this.renderStakingStationModal();
  }

  fillVaultAmount(frac) {
    const bal = this._getVaultPoolBalance(this._vaultPool);
    const inp = document.getElementById('vault-citadel-amount');
    if (inp) {
      inp.value = Math.floor(bal * frac);
      this._updateVaultEstPreview();
    }
  }

  _updateVaultEstPreview() {
    const inp = document.getElementById('vault-citadel-amount');
    const estEl = document.getElementById('vault-citadel-est');
    if (!inp || !estEl) return;
    const amt = parseFloat(inp.value) || 0;
    const { finalApy } = this._calcVaultApy(this._vaultTier);
    const frac = this._vaultTier === 'year' ? 1.0 : (this._vaultTier === 'month' ? 30 / 365 : 1 / 365);
    const est = amt * (finalApy / 100) * frac;
    const meta = this._getVaultPoolMeta(this._vaultPool);
    estEl.innerHTML = `Est. ${this._vaultTier === 'year' ? '1y' : (this._vaultTier === 'month' ? '30d' : '24h')} Yield: <strong style="color:${meta.color};">+${est.toFixed(4)} ${meta.label}</strong>`;
  }

  _calcLiveStakeYield(stake, nowMs) {
    const lastH = stake.lastHarvest || stake.stakedAt || nowMs;
    const isDay = (stake.tier || 'day').toLowerCase() === 'day';
    const effectiveEnd = (!isDay && stake.lockUntil) ? Math.min(nowMs, stake.lockUntil) : nowMs;
    const elapsedSec = Math.max(0, (effectiveEnd - lastH) / 1000);
    return Number(stake.amount || 0) * (Number(stake.apy || 1) / 100) * (elapsedSec / 31536000);
  }

  _showVaultStatus(msg, type = 'info') {
    this.showToast(msg, type);
    const el = document.getElementById('vault-citadel-status');
    if (!el) return;
    const isErr = type === 'error';
    const isOk = type === 'success';
    el.style.display = 'block';
    el.style.background = isErr ? 'rgba(255,0,85,0.16)' : (isOk ? 'rgba(0,255,136,0.16)' : 'rgba(56,189,248,0.16)');
    el.style.border = `1px solid ${isErr ? '#ff4d79' : (isOk ? '#00ff88' : '#38bdf8')}`;
    el.style.color = isErr ? '#fda4af' : (isOk ? '#6ee7b7' : '#bae6fd');
    el.textContent = msg;
    if (this._vaultStatusTimer) clearTimeout(this._vaultStatusTimer);
    this._vaultStatusTimer = setTimeout(() => {
      if (el) el.style.display = 'none';
    }, 4500);
  }

  _tickVaultStationYields() {
    const stakes = (window.appState && window.appState.state && window.appState.state.stakes) || [];
    const nowMs = Date.now();
    stakes.forEach(s => {
      const y = this._calcLiveStakeYield(s, nowMs);
      s.interest = y;
      const el = document.getElementById(`vault-yield-${s.id}`);
      if (el) {
        const meta = this._getVaultPoolMeta(s.pool);
        el.textContent = `+${y.toFixed(5)} ${meta.label}`;
      }
      const hBtn = document.getElementById(`vault-harvest-btn-${s.id}`);
      if (hBtn) {
        const canHarvest = y > 0.0001;
        hBtn.disabled = !canHarvest;
        hBtn.style.opacity = canHarvest ? '1' : '0.4';
        hBtn.style.cursor = canHarvest ? 'pointer' : 'not-allowed';
      }
    });
  }

  renderStakingStationModal() {
    const body = document.getElementById('vault-citadel-body');
    if (!body) return;

    const pools = ['pgt', 'iron', 'titanium', 'quantum', 'pgt_ore'];
    const curMeta = this._getVaultPoolMeta(this._vaultPool);
    const curBal = this._getVaultPoolBalance(this._vaultPool);
    const apyInfo = this._calcVaultApy(this._vaultTier);
    const allStakes = (window.appState && window.appState.state && window.appState.state.stakes) || [];
    const nowMs = Date.now();
    const showAll = !!this._vaultShowAllPools;
    const visibleStakes = showAll
      ? allStakes
      : allStakes.filter(s => (s.pool || 'pgt').toLowerCase() === this._vaultPool);

    const prevInput = document.getElementById('vault-citadel-amount')?.value || '';

    const fmtBal = (pool, val) => {
      const n = Number(val || 0);
      if ((pool === 'pgt' || pool === 'pgt_ore') && Math.abs(n - Math.floor(n)) >= 0.005) {
        return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      }
      return Math.floor(n).toLocaleString();
    };

    const poolPillsHtml = pools.map(p => {
      const m = this._getVaultPoolMeta(p);
      const b = this._getVaultPoolBalance(p);
      const active = p === this._vaultPool;
      return `
        <button type="button" onclick="window.PolySpaceGalaxy.instance.selectVaultPool('${p}')" style="padding:6px 4px; border-radius:8px; cursor:pointer; border:1px solid ${active ? m.color : 'rgba(255,255,255,0.12)'}; background:${active ? m.color + '22' : 'rgba(15,23,42,0.75)'}; color:${active ? m.color : '#cbd5e1'}; text-align:center;">
          <div style="font-size:0.74rem; font-weight:800;">${m.icon} ${m.label}</div>
          <div style="font-size:0.64rem; color:#94a3b8; font-family:monospace;">${fmtBal(p, b)}</div>
        </button>
      `;
    }).join('');

    const tiers = [
      { id: 'day',   label: '1 Day',   sub: 'Continuous' },
      { id: 'month', label: '1 Month', sub: '2× Base' },
      { id: 'year',  label: '1 Year',  sub: '3× Base' }
    ];
    const tierBtnsHtml = tiers.map(t => {
      const active = t.id === this._vaultTier;
      const info = this._calcVaultApy(t.id);
      return `
        <button type="button" onclick="window.PolySpaceGalaxy.instance.selectVaultTier('${t.id}')" style="padding:7px 6px; border-radius:8px; cursor:pointer; border:1px solid ${active ? '#ffd700' : 'rgba(255,255,255,0.12)'}; background:${active ? 'rgba(255,215,0,0.18)' : 'rgba(15,23,42,0.75)'}; color:${active ? '#fde047' : '#cbd5e1'}; text-align:center;">
          <div style="font-size:0.76rem; font-weight:800;">${t.label} • ${info.finalApy.toFixed(2)}%</div>
          <div style="font-size:0.62rem; color:#94a3b8;">${t.sub}</div>
        </button>
      `;
    }).join('');

    const stakesHtml = visibleStakes.length === 0
      ? `<div style="text-align:center; padding:14px; font-size:0.74rem; color:#94a3b8; background:rgba(15,23,42,0.55); border-radius:8px;">No active ${showAll ? '' : curMeta.label + ' '}stakes yet. Deposit above to start earning!</div>`
      : visibleStakes.map(s => {
          const m = this._getVaultPoolMeta(s.pool);
          const y = this._calcLiveStakeYield(s, nowMs);
          const diff = (s.lockUntil || 0) - nowMs;
          const isDay = (s.tier || 'day').toLowerCase() === 'day';
          let statusBadge = '';
          if (diff <= 0) {
            statusBadge = isDay
              ? '<span style="color:#34d399; font-weight:800;">Unlocked • Earning</span>'
              : '<span style="color:#fde047; font-weight:800;">Unlocked • Restake</span>';
          } else {
            const d = Math.floor(diff / 86400000);
            const h = Math.floor((diff % 86400000) / 3600000);
            const mn = Math.floor((diff % 3600000) / 60000);
            statusBadge = `<span style="color:#94a3b8;">🔒 ${d > 0 ? `${d}d ${h}h` : `${h}h ${mn}m`}</span>`;
          }
          return `
            <div style="background:rgba(15,23,42,0.82); border:1px solid ${m.color}40; border-radius:9px; padding:8px 10px; display:flex; flex-direction:column; gap:5px;">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:4px; font-size:0.76rem;">
                <span style="font-weight:800; color:${m.color};">${m.icon} ${Number(s.amount || 0).toLocaleString()} ${m.label} <span style="color:#ffd700; font-size:0.7rem;">(${Number(s.apy || 0).toFixed(2)}% • ${(s.tier || 'day').toUpperCase()})</span></span>
                <span style="font-size:0.68rem;">${statusBadge}</span>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                <span id="vault-yield-${s.id}" style="font-family:monospace; font-size:0.75rem; font-weight:800; color:#00ff88;">+${y.toFixed(5)} ${m.label}</span>
                <div style="display:flex; gap:5px;">
                  <button type="button" id="vault-harvest-btn-${s.id}" onclick="window.PolySpaceGalaxy.instance.harvestFromVaultStation('${s.id}')" ${y <= 0.0001 ? 'disabled title="Minimum 0.0001 yield required to harvest"' : 'title="Harvest accrued yield"'} style="padding:3px 8px; border-radius:6px; border:none; background:#00ff88; color:#000; font-size:0.68rem; font-weight:800; ${y <= 0.0001 ? 'opacity:0.4; cursor:not-allowed;' : 'cursor:pointer;'}">Harvest</button>
                  ${(diff <= 0 && !isDay) ? `<button type="button" onclick="window.PolySpaceGalaxy.instance.restakeFromVaultStation('${s.id}')" style="padding:3px 8px; border-radius:6px; border:none; background:linear-gradient(135deg,#00ff88,#00f0ff); color:#000; font-size:0.68rem; font-weight:800; cursor:pointer;">🔄 Restake</button>` : ''}
                  <button type="button" onclick="window.PolySpaceGalaxy.instance.unstakeFromVaultStation('${s.id}')" ${diff > 0 ? 'disabled style="padding:3px 8px; border-radius:6px; border:1px solid rgba(255,255,255,0.12); background:rgba(255,255,255,0.04); color:#64748b; font-size:0.68rem; cursor:not-allowed;"' : 'style="padding:3px 8px; border-radius:6px; border:1px solid rgba(255,255,255,0.25); background:rgba(255,255,255,0.08); color:#fff; font-size:0.68rem; font-weight:700; cursor:pointer;"'}>Unstake</button>
                </div>
              </div>
            </div>
          `;
        }).join('');

    body.innerHTML = `
      <div style="display:grid; grid-template-columns:repeat(5, 1fr); gap:5px; margin-bottom:10px;">
        ${poolPillsHtml}
      </div>

      <div style="background:rgba(15,23,42,0.75); border:1px solid ${curMeta.color}44; border-radius:10px; padding:10px; margin-bottom:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:7px; font-size:0.74rem;">
          <span>Available: <strong style="color:${curMeta.color};">${fmtBal(this._vaultPool, curBal)} ${curMeta.label}</strong></span>
          <span style="color:#fde047; font-weight:800;">APY: ${apyInfo.finalApy.toFixed(2)}% <span style="color:#94a3b8; font-weight:600; font-size:0.65rem;">(Base ${apyInfo.baseApy}% × VIP/NFT)</span></span>
        </div>

        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px; margin-bottom:8px;">
          ${tierBtnsHtml}
        </div>

        <div style="display:flex; gap:6px; align-items:center; margin-bottom:6px;">
          <input id="vault-citadel-amount" type="number" min="1" step="any" value="${prevInput}" oninput="window.PolySpaceGalaxy.instance._updateVaultEstPreview()" placeholder="Amount of ${curMeta.label} to stake..." style="flex:1; background:rgba(2,6,18,0.85); border:1px solid rgba(255,255,255,0.18); border-radius:8px; padding:7px 10px; color:#fff; font-size:0.82rem; font-family:monospace;" />
          <button type="button" onclick="window.PolySpaceGalaxy.instance.fillVaultAmount(0.5)" style="padding:7px 9px; border-radius:7px; border:1px solid rgba(255,255,255,0.2); background:rgba(255,255,255,0.08); color:#cbd5e1; font-size:0.72rem; font-weight:800; cursor:pointer;">50%</button>
          <button type="button" onclick="window.PolySpaceGalaxy.instance.fillVaultAmount(1.0)" style="padding:7px 9px; border-radius:7px; border:1px solid rgba(255,215,0,0.45); background:rgba(255,215,0,0.14); color:#fde047; font-size:0.72rem; font-weight:800; cursor:pointer;">MAX</button>
          <button type="button" id="btn-vault-citadel-stake" onclick="window.PolySpaceGalaxy.instance.depositFromVaultStation()" style="padding:7px 14px; border-radius:8px; border:none; background:linear-gradient(135deg,#ffd700,#f59e0b); color:#000; font-size:0.78rem; font-weight:900; cursor:pointer;">🔒 Stake</button>
        </div>
        <div id="vault-citadel-est" style="font-size:0.68rem; color:#94a3b8;">1-Day stakes continue accruing yield after unlock • Month &amp; Year lock for higher APY.</div>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
        <span style="font-size:0.72rem; font-weight:900; color:#fde047; text-transform:uppercase; letter-spacing:0.6px;">📋 Active Vault Positions (${visibleStakes.length})</span>
        <button type="button" onclick="window.PolySpaceGalaxy.instance._vaultShowAllPools = !window.PolySpaceGalaxy.instance._vaultShowAllPools; window.PolySpaceGalaxy.instance.renderStakingStationModal();" style="padding:3px 8px; border-radius:6px; border:1px solid rgba(255,255,255,0.18); background:rgba(255,255,255,0.06); color:#cbd5e1; font-size:0.66rem; font-weight:700; cursor:pointer;">${showAll ? `Filter: ${curMeta.label} Only` : `Show All Pools (${allStakes.length})`}</button>
      </div>
      <div style="display:flex; flex-direction:column; gap:6px;">
        ${stakesHtml}
      </div>
    `;
    if (prevInput) this._updateVaultEstPreview();
  }

  async depositFromVaultStation() {
    const inp = document.getElementById('vault-citadel-amount');
    const btn = document.getElementById('btn-vault-citadel-stake');
    const amt = parseFloat(inp ? inp.value : 0) || 0;
    const pool = this._vaultPool || 'pgt';
    const tier = this._vaultTier || 'day';
    const meta = this._getVaultPoolMeta(pool);
    if (amt <= 0) { this._showVaultStatus(`Enter a valid ${meta.label} amount to stake.`, 'error'); return; }
    const bal = this._getVaultPoolBalance(pool);
    if (amt > bal) { this._showVaultStatus(`Insufficient ${meta.label} balance.`, 'error'); return; }

    const { sb, pid } = this._getSupabaseAndPlayerId();
    const wallet = (typeof window.getStakingWalletAddress === 'function' ? window.getStakingWalletAddress() : pid) || pid;
    if (!sb || !wallet) { this._showVaultStatus('Please sign in to stake.', 'error'); return; }

    if (btn) { btn.disabled = true; btn.textContent = '...'; }
    try {
      const { finalApy } = this._calcVaultApy(tier);
      const durMs = tier === 'year' ? 365 * 86400000 : (tier === 'month' ? 30 * 86400000 : 86400000);
      let { data: res, error } = await sb.rpc('deposit_stake', {
        p_wallet: wallet,
        p_pool: pool,
        p_amount: amt,
        p_tier: tier,
        p_apy: finalApy,
        p_duration_ms: durMs
      });
      if (Array.isArray(res)) res = res[0];
      if (error || !res || !res.success) {
        this._showVaultStatus(res?.error || error?.message || 'Staking deposit failed', 'error');
        return;
      }

      const now = Date.now();
      const newStake = {
        id: res.stake_id,
        pool: pool,
        amount: amt,
        tier: tier,
        apy: Number(res.apy || finalApy),
        stakedAt: now,
        lockUntil: res.lock_until ? new Date(res.lock_until).getTime() : (now + durMs),
        lastHarvest: now,
        interest: 0
      };
      const stakes = [...((window.appState && window.appState.state && window.appState.state.stakes) || []), newStake];
      if (pool === 'pgt') {
        window.appState.update({
          stakes,
          balancePgt: Number(res.new_balance !== undefined ? res.new_balance : Math.max(0, bal - amt)),
          stakedBalancePgt: Number((window.appState.state.stakedBalancePgt || 0) + amt)
        });
      } else {
        this._setVaultOreBalance(pool, res.new_ore_balance !== null && res.new_ore_balance !== undefined ? res.new_ore_balance : Math.max(0, bal - amt));
        if (window.appState) window.appState.update({ stakes });
      }
      if (inp) inp.value = '';
      this._showVaultStatus(`🏦 Staked ${amt.toLocaleString()} ${meta.label} (${tier.toUpperCase()} @ ${Number(res.apy || finalApy).toFixed(2)}% APY)!`, 'success');
      this.renderStakingStationModal();
    } catch (err) {
      this._showVaultStatus(err?.message || 'Network error while staking', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '🔒 Stake'; }
    }
  }

  async harvestFromVaultStation(stakeId) {
    const { sb, pid } = this._getSupabaseAndPlayerId();
    const wallet = (typeof window.getStakingWalletAddress === 'function' ? window.getStakingWalletAddress() : pid) || pid;
    if (!sb || !wallet) return;
    try {
      let { data: res, error } = await sb.rpc('harvest_yield', { p_wallet: wallet, p_stake_id: stakeId });
      if (Array.isArray(res)) res = res[0];
      if (error || !res || !res.success) {
        this._showVaultStatus(res?.error || error?.message || 'No substantial yield accumulated yet (min 0.0001)', 'error');
        return;
      }
      const pool = (res.pool || 'pgt').toLowerCase();
      const meta = this._getVaultPoolMeta(pool);
      const stakes = [...((window.appState && window.appState.state && window.appState.state.stakes) || [])];
      const target = stakes.find(s => s.id === stakeId);
      if (target) { target.interest = 0; target.lastHarvest = Date.now(); }
      if (pool === 'pgt') {
        window.appState.update({
          stakes,
          balancePgt: Number(res.new_balance !== undefined ? res.new_balance : ((window.appState.state.balancePgt || 0) + Number(res.yield || 0))),
          totalStakingYield: Number(window.appState.state.totalStakingYield || 0) + Number(res.yield || 0)
        });
      } else {
        this._setVaultOreBalance(pool, res.new_ore_balance);
        if (window.appState) window.appState.update({ stakes });
      }
      this._showVaultStatus(`✨ Harvested +${Number(res.yield || 0).toFixed(4)} ${meta.label}!`, 'success');
      this.renderStakingStationModal();
    } catch (err) {
      this._showVaultStatus(err?.message || 'Harvest failed', 'error');
    }
  }

  async restakeFromVaultStation(stakeId) {
    const { sb, pid } = this._getSupabaseAndPlayerId();
    const wallet = (typeof window.getStakingWalletAddress === 'function' ? window.getStakingWalletAddress() : pid) || pid;
    if (!sb || !wallet) return;
    try {
      let { data: res, error } = await sb.rpc('restake_position', { p_wallet: wallet, p_stake_id: stakeId });
      if (Array.isArray(res)) res = res[0];
      if (error || !res || !res.success) {
        this._showVaultStatus(res?.error || error?.message || 'Restake failed', 'error');
        return;
      }
      const pool = (res.pool || 'pgt').toLowerCase();
      const meta = this._getVaultPoolMeta(pool);
      const stakes = [...((window.appState && window.appState.state && window.appState.state.stakes) || [])];
      const target = stakes.find(s => s.id === stakeId);
      if (target) {
        target.apy = Number(res.apy || target.apy);
        target.stakedAt = res.staked_at ? new Date(res.staked_at).getTime() : Date.now();
        target.lockUntil = res.lock_until ? new Date(res.lock_until).getTime() : (Date.now() + 86400000);
        target.lastHarvest = target.stakedAt;
        target.interest = 0;
      }
      if (pool === 'pgt') {
        window.appState.update({
          stakes,
          balancePgt: Number(res.new_balance !== undefined ? res.new_balance : (window.appState.state.balancePgt || 0))
        });
      } else {
        if (res.new_ore_balance !== null && res.new_ore_balance !== undefined) this._setVaultOreBalance(pool, res.new_ore_balance);
        if (window.appState) window.appState.update({ stakes });
      }
      this._showVaultStatus(`🔄 Restaked ${meta.label} @ ${Number(res.apy || 0).toFixed(2)}% APY!`, 'success');
      this.renderStakingStationModal();
    } catch (err) {
      this._showVaultStatus(err?.message || 'Restake failed', 'error');
    }
  }

  async unstakeFromVaultStation(stakeId) {
    const { sb, pid } = this._getSupabaseAndPlayerId();
    const wallet = (typeof window.getStakingWalletAddress === 'function' ? window.getStakingWalletAddress() : pid) || pid;
    if (!sb || !wallet) return;
    try {
      let { data: res, error } = await sb.rpc('unstake_position', { p_wallet: wallet, p_stake_id: stakeId });
      if (Array.isArray(res)) res = res[0];
      if (error || !res || !res.success) {
        this._showVaultStatus(res?.error || error?.message || 'Unstake failed', 'error');
        return;
      }
      const pool = (res.pool || 'pgt').toLowerCase();
      const meta = this._getVaultPoolMeta(pool);
      const allStakes = (window.appState && window.appState.state && window.appState.state.stakes) || [];
      const removed = allStakes.find(s => s.id === stakeId);
      const stakes = allStakes.filter(s => s.id !== stakeId);
      if (pool === 'pgt') {
        window.appState.update({
          stakes,
          balancePgt: Number(res.new_balance !== undefined ? res.new_balance : ((window.appState.state.balancePgt || 0) + Number(res.payback || 0))),
          stakedBalancePgt: Math.max(0, Number(window.appState.state.stakedBalancePgt || 0) - Number(removed?.amount || 0)),
          totalStakingYield: Number(window.appState.state.totalStakingYield || 0) + Number(res.yield || 0)
        });
      } else {
        this._setVaultOreBalance(pool, res.new_ore_balance);
        if (window.appState) window.appState.update({ stakes });
      }
      this._showVaultStatus(`🔓 Unstaked +${Number(res.payback || 0).toFixed(2)} ${meta.label}!`, 'success');
      this.renderStakingStationModal();
    } catch (err) {
      this._showVaultStatus(err?.message || 'Unstake failed', 'error');
    }
  }

  // --------------------------------------------------------------------------
  // 3D3. COLOSSEUM PRIME — OPEN DUEL ARENA (24H EQUALIZED PVP CHALLENGES)
  // --------------------------------------------------------------------------
  flyToDuelArena(openModalNow = false) {
    if (this.mode !== 'galaxy') this.switchMode('galaxy');
    const da = this.duelArena || { x: -1220, y: 1020, planetRadius: 62 };
    const ang = Math.atan2(this.ship2D.y - da.y, this.ship2D.x - da.x);
    this.ship2D.targetX = Math.round(da.x + Math.cos(ang) * 145);
    this.ship2D.targetY = Math.round(da.y + Math.sin(ang) * 145);
    this.followShip2D = true;
    if (openModalNow) {
      this.openDuelArenaModal();
    } else {
      this.showToast(`⚔️ Autopilot locked onto Colosseum Prime (${da.x}, ${da.y})!`);
    }
  }

  drawDuelArena2D(ctx, zoom = 1) {
    const da = this.duelArena;
    if (!da) return;
    const t = performance.now() / 1000;
    const uiScale = Math.max(0.85, 1.0 / Math.sqrt(Math.max(0.2, zoom)));
    const openCnt = Number(this.openDuelCount || 0);

    ctx.save();

    // 1. Crimson & Cyan Gladiatorial Aura
    const aura = ctx.createRadialGradient(da.x, da.y, da.planetRadius * 0.25, da.x, da.y, da.planetRadius * 2.2);
    aura.addColorStop(0, 'rgba(255, 0, 85, 0.34)');
    aura.addColorStop(0.52, 'rgba(0, 240, 255, 0.14)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(da.x, da.y, da.planetRadius * 2.2, 0, Math.PI * 2);
    ctx.fill();

    // 2. Rotating Hexagonal Arena Ring with Alternating Crimson/Cyan Beacons
    ctx.save();
    ctx.translate(da.x, da.y);
    ctx.rotate(-t * 0.22);
    const ringR = da.planetRadius * 1.46;
    ctx.strokeStyle = openCnt > 0 ? 'rgba(255, 77, 121, 0.85)' : 'rgba(255, 0, 85, 0.5)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * ringR;
      const py = Math.sin(a) * ringR;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.fillStyle = i % 2 === 0 ? '#ff0055' : '#00f0ff';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * ringR, Math.sin(a) * ringR, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Obsidian-Crimson Colosseum Planet Core
    ctx.save();
    ctx.translate(da.x, da.y);
    const pGrad = ctx.createRadialGradient(-da.planetRadius * 0.3, -da.planetRadius * 0.3, da.planetRadius * 0.1, 0, 0, da.planetRadius);
    pGrad.addColorStop(0, '#fda4af');
    pGrad.addColorStop(0.28, '#e11d48');
    pGrad.addColorStop(0.68, '#4c0519');
    pGrad.addColorStop(1, '#0f0714');
    ctx.fillStyle = pGrad;
    ctx.strokeStyle = openCnt > 0 ? '#fde047' : '#ff4d79';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, da.planetRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(0, 0, da.planetRadius * 1.28, da.planetRadius * 0.28, -0.28, 0, Math.PI * 2);
    ctx.stroke();

    if (openCnt > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 4.0);
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.35 + pulse * 0.55})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, da.planetRadius + 7 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.font = `bold ${Math.round(da.planetRadius * 0.62)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚔️', 0, 1);
    ctx.restore();

    // 4. Label with Live Open Duel Count (joinable duels from other pilots)
    ctx.fillStyle = openCnt > 0 ? '#fde047' : '#fda4af';
    ctx.font = `900 ${Math.round(11.5 * uiScale)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(openCnt > 0 ? `⚔️ Colosseum Prime (${openCnt} open)` : '⚔️ Colosseum Prime', da.x, da.y - da.planetRadius - 14 * uiScale);

    ctx.restore();
  }

  _formatDuelRemaining(expiresAt) {
    const ms = Math.max(0, new Date(expiresAt).getTime() - Date.now());
    if (ms <= 0) return 'Expired';
    const totalSec = Math.floor(ms / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) return `${hrs}h ${mins}m`;
    if (mins > 0) return `${mins}m ${secs}s`;
    return `${secs}s`;
  }

  _formatDuelAgo(isoStr) {
    if (!isoStr) return '';
    const sec = Math.max(0, Math.floor((Date.now() - new Date(isoStr).getTime()) / 1000));
    if (sec < 60) return `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    return `${Math.floor(hr / 24)}d ago`;
  }

  _showDuelArenaStatus(msg, kind = 'info') {
    const el = document.getElementById('duel-arena-status');
    if (!el) return;
    if (!msg) {
      el.style.display = 'none';
      return;
    }
    el.style.display = 'block';
    const col = kind === 'error' ? '#ff94b4' : (kind === 'success' ? '#6ee7b7' : '#7dd3fc');
    const bg = kind === 'error' ? 'rgba(255,0,85,0.16)' : (kind === 'success' ? 'rgba(0,255,136,0.14)' : 'rgba(56,189,248,0.14)');
    const brd = kind === 'error' ? 'rgba(255,0,85,0.45)' : (kind === 'success' ? 'rgba(0,255,136,0.45)' : 'rgba(56,189,248,0.45)');
    el.style.color = col;
    el.style.background = bg;
    el.style.border = `1px solid ${brd}`;
    el.textContent = msg;
  }

  _getDuelHistorySeenAt(pid) {
    const key = `psg_duel_hist_seen_at_${String(pid || '').toLowerCase()}`;
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null && raw !== '') {
        const parsed = Number(raw);
        if (Number.isFinite(parsed) && parsed > 0) return parsed;
      }
      const now = Date.now();
      localStorage.setItem(key, String(now));
      return now;
    } catch (e) {
      return Date.now();
    }
  }

  _markDuelHistorySeen(pid, histList = []) {
    const key = `psg_duel_hist_seen_at_${String(pid || '').toLowerCase()}`;
    let latestMs = Date.now();
    if (Array.isArray(histList)) {
      for (const hd of histList) {
        if (hd && hd.resolved_at) {
          const ts = new Date(hd.resolved_at).getTime();
          if (Number.isFinite(ts) && ts > latestMs) latestMs = ts;
        }
      }
    }
    try {
      localStorage.setItem(key, String(latestMs));
    } catch (e) {}
  }

  async openDuelArenaModal(tab = null) {
    if (tab) this._duelArenaTab = tab;
    if (!this._duelArenaTab) this._duelArenaTab = 'open';
    const { pid } = this._getSupabaseAndPlayerId();
    if (this._duelArenaTab === 'history') {
      this._duelHistHighlightAfterMs = this._getDuelHistorySeenAt(pid);
    } else {
      this._duelHistHighlightAfterMs = null;
    }

    let modal = document.getElementById('duel-arena-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'duel-arena-modal';
      modal.style.cssText = 'position:fixed; inset:0; background:rgba(2,6,18,0.85); backdrop-filter:blur(6px); z-index:100000018; display:none; align-items:center; justify-content:center; padding:12px;';
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeDuelArenaModal();
      });
      modal.innerHTML = `
        <div style="width:min(610px, 96vw); max-height:92vh; overflow-y:auto; background:linear-gradient(160deg, rgba(28,8,22,0.98), rgba(6,8,22,0.98)); border:1.5px solid rgba(255,77,121,0.65); border-radius:14px; padding:16px; color:#f8fafc; box-shadow:0 0 42px rgba(255,0,85,0.28);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px; flex-wrap:wrap;">
            <div>
              <div style="font-size:0.65rem; font-weight:900; color:#fda4af; letter-spacing:1px; text-transform:uppercase;">⚔️ COLOSSEUM PRIME • OPEN DUEL ARENA</div>
              <h3 style="margin:2px 0 0 0; font-size:1.05rem; color:#fff;">24h Equalized PvP Challenges</h3>
              <div style="font-size:0.68rem; color:#94a3b8; margin-top:2px;">Equal Stats (<strong>1,000 HP • 320–360 ATK</strong>) • Block absorbs <strong>70%</strong> • 5% fee on wins • 24h auto-refund</div>
            </div>
            <div style="display:flex; gap:6px; align-items:center;">
              <button type="button" onclick="window.PolySpaceGalaxy.instance.closeDuelArenaModal(); window.PolySpaceGalaxy.instance.rankTab='duels'; window.PolySpaceGalaxy.instance.openRankLeaderboard();" style="background:rgba(255,215,0,0.14); border:1px solid rgba(255,215,0,0.45); color:#fde047; border-radius:8px; padding:4px 9px; font-size:0.74rem; font-weight:800; cursor:pointer;" title="View Duel Leaderboard">🏆 Ranks</button>
              <button type="button" onclick="window.PolySpaceGalaxy.instance.loadOpenDuelsFromDB(true)" style="background:rgba(56,189,248,0.14); border:1px solid rgba(56,189,248,0.4); color:#7dd3fc; border-radius:8px; padding:4px 9px; font-size:0.75rem; font-weight:800; cursor:pointer;" title="Refresh Arena">🔄</button>
              <button type="button" onclick="window.PolySpaceGalaxy.instance.closeDuelArenaModal()" style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.2); color:#fff; border-radius:8px; padding:4px 10px; font-weight:800; cursor:pointer;">✕</button>
            </div>
          </div>
          <div id="duel-arena-status" style="display:none; margin-bottom:8px; padding:7px 10px; border-radius:8px; font-size:0.74rem; font-weight:700;"></div>
          <div id="duel-arena-body"></div>
        </div>
      `;
      document.body.appendChild(modal);
    }

    modal.style.display = 'flex';
    this._showDuelArenaStatus('', 'info');
    this.renderDuelArenaModal();
    await this.loadOpenDuelsFromDB(false);
  }

  closeDuelArenaModal() {
    const modal = document.getElementById('duel-arena-modal');
    if (modal) modal.style.display = 'none';
  }

  switchDuelArenaTab(tab) {
    const { pid } = this._getSupabaseAndPlayerId();
    if (tab === 'history') {
      this._duelHistHighlightAfterMs = this._getDuelHistorySeenAt(pid);
      this._markDuelHistorySeen(pid, this.duelHistory);
    } else {
      this._duelHistHighlightAfterMs = null;
    }
    this._duelArenaTab = tab;
    this.renderDuelArenaModal();
  }

  async loadOpenDuelsFromDB(showToastOnDone = false) {
    const { sb, pid } = this._getSupabaseAndPlayerId();
    if (!sb) return;
    if (!(await this._hasAuthenticatedSession(sb, pid))) {
      this._showDuelArenaStatus('Sign in with your wallet or Google account to join Open Arena duels.', 'error');
      this.renderDuelArenaModal();
      return;
    }
    try {
      const { data, error } = await sb.rpc('list_polyspace_open_duels', { p_player_id: pid });
      if (error || !data || !data.success) {
        this._showDuelArenaStatus((data && data.error) || (error && error.message) || 'Could not load Open Arena.', 'error');
        return;
      }
      this.openDuels = Array.isArray(data.open_duels) ? data.open_duels : [];
      this.arenaFeed = Array.isArray(data.arena_feed) ? data.arena_feed : [];
      this.duelHistory = Array.isArray(data.my_history) ? data.my_history : [];
      this.openDuelCount = this.openDuels.filter(d => !d.is_mine).length;
      window._psgOpenDuelCount = this.openDuelCount;
      if (typeof window.updateSpaceNavBadge === 'function') window.updateSpaceNavBadge();
      this.myOpenDuels = this.openDuels.filter(d => d.is_mine);
      this.myOpenDuel = this.myOpenDuels[0] || null;
      if (data.my_stats) {
        this.duelWins = Number(data.my_stats.wins || 0);
        this.duelLosses = Number(data.my_stats.losses || 0);
        this.duelDraws = Number(data.my_stats.draws || 0);
      }
      this.renderDuelArenaModal();
      if (showToastOnDone) this.showToast(`🔄 Colosseum Prime refreshed (${this.openDuelCount} joinable).`);
    } catch (err) {
      this._showDuelArenaStatus(err?.message || 'Network error loading Open Arena.', 'error');
    }
  }

  renderDuelArenaModal() {
    const body = document.getElementById('duel-arena-body');
    if (!body) return;
    const { pid } = this._getSupabaseAndPlayerId();
    const pidLow = String(pid || '').toLowerCase();
    const bal = Number((window.appState && window.appState.state && window.appState.state.balancePgt) || 0);
    const w = Number(this.duelWins || 0);
    const l = Number(this.duelLosses || 0);
    const d = Number(this.duelDraws || 0);
    const total = w + l + d;
    const winPct = total > 0 ? Math.round((w / total) * 100) : 0;

    const openList = Array.isArray(this.openDuels) ? this.openDuels : [];
    const histList = Array.isArray(this.duelHistory) ? this.duelHistory : [];
    const feedList = Array.isArray(this.arenaFeed) ? this.arenaFeed : [];
    const tab = this._duelArenaTab || 'open';

    const seenAt = this._getDuelHistorySeenAt(pid);
    let unreadHistCnt = histList.filter((hd) => hd && hd.resolved_at && new Date(hd.resolved_at).getTime() > seenAt).length;
    if (tab === 'history' && unreadHistCnt > 0) {
      this._duelHistHighlightAfterMs = this._duelHistHighlightAfterMs
        ? Math.min(this._duelHistHighlightAfterMs, seenAt)
        : seenAt;
      this._markDuelHistorySeen(pid, histList);
      unreadHistCnt = 0;
    }

    const myOpenList = openList.filter(x => x.is_mine);
    const myOpenCnt = myOpenList.length > 0 ? myOpenList.length : (Array.isArray(this.myOpenDuels) ? this.myOpenDuels.length : 0);
    const isMaxOpen = myOpenCnt >= 5;
    const postBarHtml = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; background:rgba(255,0,85,0.08); border:1px solid rgba(255,77,121,0.3); border-radius:10px; padding:9px 12px; margin-bottom:11px;">
        <div style="font-size:0.72rem; color:#cbd5e1;">
          Record: <strong style="color:#00ff88;">${w}W</strong> / <strong style="color:#ff4d79;">${l}L</strong> / <strong style="color:#ffd700;">${d}D</strong>${total > 0 ? ` <span style="color:#38bdf8;">(${winPct}%)</span>` : ''}
          <br/><span style="color:#94a3b8;">Wallet: <strong style="color:#fde047;">${bal.toLocaleString(undefined, { maximumFractionDigits: 2 })} PGT</strong> • Active Open Duels: <strong style="color:${isMaxOpen ? '#ff4d79' : '#00ff88'};">${myOpenCnt} / 5</strong></span>
        </div>
        <button type="button" ${isMaxOpen ? 'disabled' : ''} onclick="window.PolySpaceGalaxy.instance.openPostOpenDuelSetup()" style="background:${isMaxOpen ? 'rgba(100,116,139,0.28)' : 'linear-gradient(135deg,#ff0055,#e11d48)'}; border:1px solid ${isMaxOpen ? 'rgba(148,163,184,0.35)' : '#fda4af'}; color:${isMaxOpen ? '#94a3b8' : '#fff'}; border-radius:9px; padding:8px 14px; font-size:0.78rem; font-weight:900; cursor:${isMaxOpen ? 'not-allowed' : 'pointer'}; ${isMaxOpen ? '' : 'box-shadow:0 0 18px rgba(255,0,85,0.35);'}">${isMaxOpen ? '🔒 Max 5/5 Active' : `⚔️ Post 24h Open Duel (${myOpenCnt}/5)`}</button>
      </div>
    `;

    const tabBtn = (id, label) => {
      const act = tab === id;
      return `<button type="button" onclick="window.PolySpaceGalaxy.instance.switchDuelArenaTab('${id}')" style="flex:1; padding:7px 8px; border-radius:8px; cursor:pointer; font-size:0.74rem; font-weight:800; border:1px solid ${act ? '#ff4d79' : 'rgba(255,255,255,0.12)'}; background:${act ? 'rgba(255,0,85,0.24)' : 'rgba(15,23,42,0.72)'}; color:${act ? '#fff' : '#94a3b8'};">${label}</button>`;
    };

    let contentHtml = '';
    if (tab === 'open') {
      if (openList.length === 0) {
        contentHtml = `<div style="text-align:center; padding:24px 12px; color:#94a3b8; font-size:0.78rem; background:rgba(15,23,42,0.55); border-radius:10px; border:1px dashed rgba(255,255,255,0.14);">🏟️ No open duels waiting right now.<br/><span style="color:#fda4af; font-size:0.72rem;">Click <strong>Post 24h Open Duel</strong> above to set the first challenge!</span></div>`;
      } else {
        contentHtml = openList.map((od) => {
          const safeId = this._escapeHtml(od.id);
          const safeName = this._escapeHtml(od.challenger_name || 'Pilot');
          const wager = Number(od.wager_pgt || 0);
          const winPay = wager > 0 ? Math.round((wager * 2 * 0.95) * 100) / 100 : 0;
          const remTxt = this._formatDuelRemaining(od.expires_at);
          const btnHtml = od.is_mine
            ? `<button type="button" onclick="window.PolySpaceGalaxy.instance.cancelOpenDuel('${safeId}')" style="padding:6px 11px; border-radius:8px; border:1px solid #ff0055; background:rgba(255,0,85,0.2); color:#ff94b4; font-size:0.72rem; font-weight:800; cursor:pointer;">❌ Cancel</button>`
            : `<button type="button" onclick="window.PolySpaceGalaxy.instance.openAcceptOpenDuel('${safeId}')" style="padding:6px 13px; border-radius:8px; border:none; background:linear-gradient(135deg,#00ff88,#059669); color:#000; font-size:0.74rem; font-weight:900; cursor:pointer;">⚔️ ACCEPT</button>`;
          return `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; background:rgba(15,23,42,0.82); border:1px solid ${od.is_mine ? 'rgba(0,240,255,0.4)' : 'rgba(255,77,121,0.34)'}; border-radius:10px; padding:10px 12px;">
              <div style="min-width:0; flex:1;">
                <div style="font-size:0.8rem; font-weight:800; color:#fff;">🛸 ${safeName}${od.is_mine ? ' <span style="color:#38bdf8; font-size:0.7rem;">(You)</span>' : ''}</div>
                <div style="font-size:0.7rem; color:#94a3b8; margin-top:2px;">
                  ${wager > 0 ? `Stake: <strong style="color:#fde047;">${wager} PGT</strong> • Winner takes <strong style="color:#00ff88;">${winPay} PGT</strong>` : '<strong style="color:#7dd3fc;">Friendly (0 PGT)</strong>'}
                  • ⏱️ ${remTxt}
                </div>
              </div>
              <div>${btnHtml}</div>
            </div>
          `;
        }).join('');
      }
    } else if (tab === 'history') {
      if (histList.length === 0) {
        contentHtml = `<div style="text-align:center; padding:24px 12px; color:#94a3b8; font-size:0.78rem; background:rgba(15,23,42,0.55); border-radius:10px;">No completed duels yet. Fight in the Open Arena or challenge a pilot directly!</div>`;
      } else {
        contentHtml = histList.map((hd) => {
          const safeId = this._escapeHtml(hd.id);
          const cLow = String(hd.challenger_id || '').toLowerCase();
          const wLow = String(hd.winner_id || '').toLowerCase();
          const oppName = this._escapeHtml(cLow === pidLow ? (hd.opponent_name || 'Pilot') : (hd.challenger_name || 'Pilot'));
          const isDraw = !hd.winner_id;
          const isWin = !isDraw && wLow === pidLow;
          const badgeCol = isDraw ? '#ffd700' : (isWin ? '#00ff88' : '#ff4d79');
          const badgeTxt = isDraw ? '🤝 DRAW' : (isWin ? '🏆 WIN' : '💀 LOSS');
          const modeTag = hd.is_open ? '24H ARENA' : '60S DIRECT';
          const isNewHist = Boolean(this._duelHistHighlightAfterMs && hd.resolved_at && new Date(hd.resolved_at).getTime() > this._duelHistHighlightAfterMs);
          const newPill = isNewHist ? '<span style="font-size:0.58rem; padding:1px 5px; border-radius:4px; background:#ff0055; color:#fff; font-weight:900;">NEW</span>' : '';
          const wager = Number(hd.wager_pgt || 0);
          const payout = Number(hd.payout_pgt || 0);
          const amtTxt = wager > 0
            ? (isDraw ? `Refunded ${wager} PGT` : (isWin ? `+${payout} PGT` : `-${wager} PGT`))
            : '0 PGT';
          return `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; background:rgba(15,23,42,0.82); border:1px solid ${badgeCol}44; border-radius:10px; padding:9px 12px;">
              <div style="min-width:0; flex:1;">
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <span style="font-size:0.68rem; font-weight:900; color:${badgeCol};">${badgeTxt}</span>
                  <span style="font-size:0.78rem; font-weight:800; color:#fff;">vs ${oppName}</span>
                  <span style="font-size:0.6rem; padding:1px 5px; border-radius:4px; background:rgba(255,255,255,0.08); color:#cbd5e1; font-weight:700;">${modeTag}</span>
                  ${newPill}
                </div>
                <div style="font-size:0.68rem; color:#94a3b8; margin-top:2px;"><strong style="color:${badgeCol};">${amtTxt}</strong> • ${this._formatDuelAgo(hd.resolved_at)}</div>
              </div>
              <button type="button" onclick="window.PolySpaceGalaxy.instance.watchArenaDuelReplay('${safeId}', 'history')" style="padding:5px 10px; border-radius:7px; border:1px solid rgba(0,240,255,0.45); background:rgba(0,240,255,0.14); color:#7dd3fc; font-size:0.7rem; font-weight:800; cursor:pointer;">🎬 Replay</button>
            </div>
          `;
        }).join('');
      }
    } else {
      if (feedList.length === 0) {
        contentHtml = `<div style="text-align:center; padding:24px 12px; color:#94a3b8; font-size:0.78rem; background:rgba(15,23,42,0.55); border-radius:10px;">No public Open Arena battles completed yet.</div>`;
      } else {
        contentHtml = feedList.map((fd) => {
          const safeId = this._escapeHtml(fd.id);
          const p1 = this._escapeHtml(fd.challenger_name || 'Pilot');
          const p2 = this._escapeHtml(fd.opponent_name || 'Pilot');
          const isDraw = !fd.winner_id;
          const winnerName = isDraw
            ? 'Draw'
            : this._escapeHtml(String(fd.winner_id).toLowerCase() === String(fd.challenger_id || '').toLowerCase() ? (fd.challenger_name || 'Pilot') : (fd.opponent_name || 'Pilot'));
          const wager = Number(fd.wager_pgt || 0);
          const potTxt = wager > 0 ? `${wager * 2} PGT pot` : 'Friendly';
          return `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; background:rgba(15,23,42,0.82); border:1px solid rgba(255,255,255,0.12); border-radius:10px; padding:9px 12px;">
              <div style="min-width:0; flex:1;">
                <div style="font-size:0.78rem; font-weight:800; color:#fff;">${p1} <span style="color:#64748b;">vs</span> ${p2}</div>
                <div style="font-size:0.68rem; color:#94a3b8; margin-top:2px;">${isDraw ? '🤝 Draw' : `🏆 <strong style="color:#00ff88;">${winnerName}</strong>`} • <strong style="color:#fde047;">${potTxt}</strong> • ${this._formatDuelAgo(fd.resolved_at)}</div>
              </div>
              <button type="button" onclick="window.PolySpaceGalaxy.instance.watchArenaDuelReplay('${safeId}', 'feed')" style="padding:5px 10px; border-radius:7px; border:1px solid rgba(253,224,71,0.45); background:rgba(253,224,71,0.14); color:#fde047; font-size:0.7rem; font-weight:800; cursor:pointer;">🎬 Watch</button>
            </div>
          `;
        }).join('');
      }
    }

    const histBadge = unreadHistCnt > 0
      ? ` <span style="display:inline-block; background:#ff0055; color:#fff; border-radius:999px; padding:0 5px; font-size:0.62rem; font-weight:900; margin-left:3px;">${unreadHistCnt} NEW</span>`
      : '';
    body.innerHTML = `
      ${postBarHtml}
      <div style="display:flex; gap:6px; margin-bottom:10px;">
        ${tabBtn('open', `🔥 Open Board (${openList.length})`)}
        ${tabBtn('history', `📜 My History (${histList.length})${histBadge}`)}
        ${tabBtn('feed', `🏟️ Arena Feed (${feedList.length})`)}
      </div>
      <div style="display:flex; flex-direction:column; gap:7px;">
        ${contentHtml}
      </div>
    `;
  }

  openPostOpenDuelSetup() {
    const myCnt = (this.openDuels || []).filter(d => d.is_mine).length;
    if (myCnt >= 5) {
      this._showDuelArenaStatus('You already have 5 active 24h Open Arena duels (max 5). Cancel one first.', 'error');
      return;
    }
    this._postingOpenDuel = true;
    this.acceptingDuelId = null;
    this.selectedPilot = { id: 'OPEN', playerId: 'OPEN', isBot: false, name: 'Open Arena', shield: 12, turret: 12 };
    if (this.duelAnimId) {
      cancelAnimationFrame(this.duelAnimId);
      this.duelAnimId = null;
    }
    document.getElementById('duel-title').innerText = '⚔️ POST 24H OPEN ARENA DUEL (Equal 1,000 HP)';
    const wagerSel = document.getElementById('duel-wager');
    if (wagerSel) wagerSel.disabled = false;
    const submitBtn = document.getElementById('btn-duel-submit');
    if (submitBtn) submitBtn.innerText = '🔥 LOCK & POST 24H DUEL';
    document.getElementById('duel-setup-phase').style.display = 'block';
    document.getElementById('duel-playback-phase').style.display = 'none';
    document.getElementById('tactical-duel-modal').style.display = 'flex';
    this.renderDuelSelector();
  }

  openAcceptOpenDuel(duelId) {
    const od = (this.openDuels || []).find(d => String(d.id) === String(duelId));
    if (!od) return;
    this._postingOpenDuel = false;
    this.acceptingDuelId = od.id;
    this.selectedPilot = {
      id: od.challenger_id,
      playerId: od.challenger_id,
      isBot: false,
      name: od.challenger_name || 'Pilot',
      rarity: 'Open Arena',
      shield: 12,
      turret: 12
    };
    if (this.duelAnimId) {
      cancelAnimationFrame(this.duelAnimId);
      this.duelAnimId = null;
    }
    document.getElementById('duel-title').innerText = `⚔️ ACCEPT OPEN DUEL vs. ${String(od.challenger_name || 'PILOT').toUpperCase()} (${Number(od.wager_pgt || 0)} PGT)`;
    const wagerSel = document.getElementById('duel-wager');
    if (wagerSel) {
      wagerSel.value = String(Number(od.wager_pgt || 0));
      wagerSel.disabled = true;
    }
    const submitBtn = document.getElementById('btn-duel-submit');
    if (submitBtn) submitBtn.innerText = '🔥 LOCK & FIGHT NOW';
    document.getElementById('duel-setup-phase').style.display = 'block';
    document.getElementById('duel-playback-phase').style.display = 'none';
    document.getElementById('tactical-duel-modal').style.display = 'flex';
    this.renderDuelSelector();
  }

  async cancelOpenDuel(duelId) {
    const { sb, pid } = this._getSupabaseAndPlayerId();
    if (!sb || !pid || !duelId) return;
    try {
      const { data, error } = await sb.rpc('cancel_or_decline_polyspace_duel', {
        p_player_id: pid,
        p_duel_id: duelId
      });
      if (error || !data || !data.success) {
        this._showDuelArenaStatus((data && data.error) || (error && error.message) || 'Could not cancel open duel.', 'error');
        await this.loadOpenDuelsFromDB(false);
        return;
      }
      if (data.new_balance !== null && data.new_balance !== undefined && window.appState) {
        window.appState.update({ balancePgt: parseFloat(parseFloat(data.new_balance).toFixed(2)) });
        if (typeof window.appState.syncUI === 'function') window.appState.syncUI();
      }
      const ref = Number(data.refunded_pgt || 0);
      this.myOpenDuel = null;
      if (this.livePresenceChannel) {
        this.livePresenceChannel.send({ type: 'broadcast', event: 'open_duel_update', payload: {} });
      }
      this._showDuelArenaStatus(ref > 0 ? `↩️ Open duel cancelled — ${ref} PGT refunded!` : '↩️ Open duel cancelled.', 'success');
      await this.loadOpenDuelsFromDB(false);
    } catch (err) {
      this._showDuelArenaStatus(err?.message || 'Error cancelling open duel.', 'error');
    }
  }

  watchArenaDuelReplay(duelId, source = 'history') {
    const list = source === 'feed' ? (this.arenaFeed || []) : (this.duelHistory || []);
    const item = list.find(d => String(d.id) === String(duelId));
    if (!item || !item.battle_log) {
      this.showToast('⚠️ Replay data unavailable for this duel.');
      return;
    }
    this.playServerDuelLog(item.battle_log, true);
  }

}

const descriptors = Object.getOwnPropertyDescriptors(GalaxyStationsMixin.prototype);
delete descriptors.constructor;
export const galaxyStationsMethods = descriptors;
