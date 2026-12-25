// Auto-extracted from space.js (L1287-L2460)
class EngineCanvasRendererMixin {
  // --- VISUAL ENHANCEMENTS: AAA SCI-FI HANGAR BAY & TACTICAL MAP ---

  drawHangarBulkheadArchitecture(w, h, divX) {
    this.ctx.save();

    // Top-Left Structural Corner Truss
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(0, 36);
    this.ctx.lineTo(36, 0);
    this.ctx.moveTo(0, 22);
    this.ctx.lineTo(22, 0);
    this.ctx.stroke();

    // Corner Rivet Lights
    this.ctx.fillStyle = '#00f0ff';
    this.ctx.beginPath();
    this.ctx.arc(18, 18, 1.5, 0, Math.PI * 2);
    this.ctx.arc(11, 11, 1.5, 0, Math.PI * 2);
    this.ctx.fill();

    // Left Wall Energy Conduit Pipe & Pulsing Plasma Nodes
    const conduitX = 7;
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.12)';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(conduitX, 36);
    this.ctx.lineTo(conduitX, h - 65);
    this.ctx.stroke();

    // Animated Traveling Energy Packet
    this.ctx.save();
    this.ctx.strokeStyle = '#00f0ff';
    this.ctx.lineWidth = 1.5;
    this.ctx.setLineDash([4, 12]);
    this.ctx.lineDashOffset = -Date.now() / 35;
    this.ctx.beginPath();
    this.ctx.moveTo(conduitX, 36);
    this.ctx.lineTo(conduitX, h - 65);
    this.ctx.stroke();
    this.ctx.restore();

    // If Hangar fills full canvas width, draw symmetrical right bulkhead gantry
    if (divX >= w - 10) {
      const rightX = w;
      this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(rightX, 36);
      this.ctx.lineTo(rightX - 36, 0);
      this.ctx.moveTo(rightX, 22);
      this.ctx.lineTo(rightX - 22, 0);
      this.ctx.stroke();

      this.ctx.fillStyle = '#00f0ff';
      this.ctx.beginPath();
      this.ctx.arc(rightX - 18, 18, 1.5, 0, Math.PI * 2);
      this.ctx.arc(rightX - 11, 11, 1.5, 0, Math.PI * 2);
      this.ctx.fill();

      const rightConduitX = rightX - 7;
      this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.12)';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(rightConduitX, 36);
      this.ctx.lineTo(rightConduitX, h - 65);
      this.ctx.stroke();

      this.ctx.save();
      this.ctx.strokeStyle = '#00f0ff';
      this.ctx.lineWidth = 1.5;
      this.ctx.setLineDash([4, 12]);
      this.ctx.lineDashOffset = -Date.now() / 35;
      this.ctx.beginPath();
      this.ctx.moveTo(rightConduitX, 36);
      this.ctx.lineTo(rightConduitX, h - 65);
      this.ctx.stroke();
      this.ctx.restore();

      this.ctx.save();
      this.ctx.translate(rightX - 13, 50);
      this.ctx.rotate(Math.PI / 2);
      this.ctx.font = '7px monospace';
      this.ctx.fillStyle = 'rgba(0, 240, 255, 0.4)';
      this.ctx.fillText('BAY 01 • SHIELD ACTIVE', 0, 0);
      this.ctx.restore();
    }

    this.ctx.restore();
  }

  drawHangarAtmosphericMotes(w, h, divX) {
    if (!this._hangarMotes) {
      this._hangarMotes = [];
      for (let i = 0; i < 18; i++) {
        this._hangarMotes.push({
          x: Math.random() * (divX - 25) + 12,
          y: Math.random() * h,
          r: Math.random() * 1.4 + 0.6,
          vy: -(Math.random() * 0.3 + 0.12),
          vx: (Math.random() - 0.5) * 0.18,
          alpha: Math.random() * 0.5 + 0.2,
          color: Math.random() > 0.4 ? 'rgba(0, 240, 255,' : 'rgba(236, 72, 153,'
        });
      }
    }

    this.ctx.save();
    this._hangarMotes.forEach(m => {
      m.y += m.vy;
      m.x += m.vx;
      if (m.y < 0) {
        m.y = h;
        m.x = Math.random() * (divX - 25) + 12;
      }
      if (m.x < 10) m.x = divX - 15;
      if (m.x > divX - 10) m.x = 15;

      this.ctx.fillStyle = `${m.color} ${m.alpha * (0.6 + Math.sin(Date.now() / 400 + m.x) * 0.4)})`;
      this.ctx.beginPath();
      this.ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      this.ctx.fill();
    });
    this.ctx.restore();
  }

  drawHangarDockingCradle(cx, cy, w, h) {
    this.ctx.save();
    const platY = cy + 28;

    // Upward Holographic Projector Glow Core
    const coreGrad = this.ctx.createRadialGradient(cx, platY, 5, cx, platY, 80);
    coreGrad.addColorStop(0, 'rgba(0, 240, 255, 0.22)');
    coreGrad.addColorStop(0.5, 'rgba(189, 0, 255, 0.08)');
    coreGrad.addColorStop(1, 'rgba(3, 7, 18, 0)');
    this.ctx.fillStyle = coreGrad;
    this.ctx.beginPath();
    this.ctx.ellipse(cx, platY, 85, 26, 0, 0, Math.PI * 2);
    this.ctx.fill();

    // Outer Docking Ring (Isometric Perspective Ellipse)
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
    this.ctx.lineWidth = 1.5;
    this.ctx.setLineDash([6, 5]);
    this.ctx.beginPath();
    this.ctx.ellipse(cx, platY, 82, 24, 0, 0, Math.PI * 2);
    this.ctx.stroke();

    // Inner Magnetic Confinement Ring
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
    this.ctx.lineWidth = 1.2;
    this.ctx.setLineDash([]);
    this.ctx.beginPath();
    this.ctx.ellipse(cx, platY, 56, 16, 0, 0, Math.PI * 2);
    this.ctx.stroke();

    // Center Hex Anchor Core
    this.ctx.strokeStyle = 'rgba(189, 0, 255, 0.45)';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.ellipse(cx, platY, 30, 9, 0, 0, Math.PI * 2);
    this.ctx.stroke();

    // 4 Pulsing Runway Perimeter Beacons
    const strobe = Math.sin(Date.now() / 240);
    const beaconAlpha = 0.5 + strobe * 0.4;
    const beaconPoints = [
      { x: cx - 82, y: platY },
      { x: cx + 82, y: platY },
      { x: cx, y: platY - 24 },
      { x: cx, y: platY + 24 }
    ];

    beaconPoints.forEach(pt => {
      this.ctx.shadowBlur = 10;
      this.ctx.shadowColor = '#00f0ff';
      this.ctx.fillStyle = `rgba(0, 240, 255, ${beaconAlpha})`;
      this.ctx.beginPath();
      this.ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.arc(pt.x, pt.y, 1, 0, Math.PI * 2);
      this.ctx.fill();
    });
    this.ctx.shadowBlur = 0;

    // Lateral Magnetic Dock Clamps (Left & Right Brackets)
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.6)';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(cx - 70, platY - 6);
    this.ctx.lineTo(cx - 56, platY);
    this.ctx.lineTo(cx - 70, platY + 6);
    this.ctx.stroke();

    this.ctx.beginPath();
    this.ctx.moveTo(cx + 70, platY - 6);
    this.ctx.lineTo(cx + 56, platY);
    this.ctx.lineTo(cx + 70, platY + 6);
    this.ctx.stroke();

    this.ctx.restore();
  }

  drawHangarDiagnosticScanner(cx, cy) {
    this.ctx.save();

    // Smooth sweeping motion up and down the flagship hull
    const scanProgress = (Math.sin(Date.now() / 900) + 1) / 2;
    const scanY = (cy - 68) + scanProgress * 115;
    const scanWidth = 62 + Math.sin(scanProgress * Math.PI) * 24;

    // Soft Vertical Scan Fan / Projection
    const fanGrad = this.ctx.createLinearGradient(cx, scanY - 8, cx, scanY + 8);
    fanGrad.addColorStop(0, 'rgba(0, 240, 255, 0)');
    fanGrad.addColorStop(0.5, 'rgba(0, 240, 255, 0.12)');
    fanGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
    this.ctx.fillStyle = fanGrad;
    this.ctx.fillRect(cx - scanWidth, scanY - 8, scanWidth * 2, 16);

    // Sharp Laser Scan Line
    const lineGrad = this.ctx.createLinearGradient(cx - scanWidth, scanY, cx + scanWidth, scanY);
    lineGrad.addColorStop(0, 'rgba(0, 240, 255, 0)');
    lineGrad.addColorStop(0.2, '#00f0ff');
    lineGrad.addColorStop(0.5, '#ffffff');
    lineGrad.addColorStop(0.8, '#00f0ff');
    lineGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');

    this.ctx.strokeStyle = lineGrad;
    this.ctx.lineWidth = 1.5;
    this.ctx.shadowColor = '#00f0ff';
    this.ctx.shadowBlur = 8;
    this.ctx.beginPath();
    this.ctx.moveTo(cx - scanWidth, scanY);
    this.ctx.lineTo(cx + scanWidth, scanY);
    this.ctx.stroke();
    this.ctx.shadowBlur = 0;

    // Telemetry scan readout floating next to the beam
    this.ctx.font = 'bold 7px monospace';
    this.ctx.fillStyle = 'rgba(0, 240, 255, 0.5)';
    this.ctx.textAlign = 'left';
    this.ctx.fillText(`SCAN // ${Math.floor(scanProgress * 100)}%`, cx + scanWidth + 5, scanY + 2);

    this.ctx.restore();
  }

  drawTacticalNebulaClouds(w, h, divX) {
    this.ctx.save();
    const isRadarFull = divX === 0;

    // Cosmic Indigo Gas Cloud 1
    const n1X = isRadarFull ? w * 0.75 : w * 0.76;
    const n1Y = isRadarFull ? h * 0.35 : h * 0.38;
    const n1 = this.ctx.createRadialGradient(n1X, n1Y, 20, n1X, n1Y, 170);
    n1.addColorStop(0, 'rgba(124, 58, 237, 0.12)');
    n1.addColorStop(0.6, 'rgba(79, 70, 229, 0.05)');
    n1.addColorStop(1, 'rgba(3, 7, 18, 0)');
    this.ctx.fillStyle = n1;
    this.ctx.fillRect(divX, 0, w - divX, h);

    // Deep Magenta Stardust Cloud 2
    const n2X = isRadarFull ? w * 0.82 : w * 0.88;
    const n2Y = isRadarFull ? h * 0.72 : h * 0.72;
    const n2 = this.ctx.createRadialGradient(n2X, n2Y, 10, n2X, n2Y, 140);
    n2.addColorStop(0, 'rgba(236, 72, 153, 0.09)');
    n2.addColorStop(0.6, 'rgba(168, 85, 247, 0.04)');
    n2.addColorStop(1, 'rgba(3, 7, 18, 0)');
    this.ctx.fillStyle = n2;
    this.ctx.fillRect(divX, 0, w - divX, h);

    // Radiant Violet Nebula Cloud 3 (Bottom-Left Nebula Sector)
    const n3X = isRadarFull ? w * 0.20 : w * 0.51;
    const n3Y = isRadarFull ? h * 0.78 : h * 0.78;
    const n3 = this.ctx.createRadialGradient(n3X, n3Y, 15, n3X, n3Y, 130);
    n3.addColorStop(0, 'rgba(168, 85, 247, 0.15)');
    n3.addColorStop(0.5, 'rgba(124, 58, 237, 0.06)');
    n3.addColorStop(1, 'rgba(3, 7, 18, 0)');
    this.ctx.fillStyle = n3;
    this.ctx.fillRect(divX, 0, w - divX, h);

    this.ctx.restore();
  }

  drawTacticalRadarSweep(baseX, baseY) {
    this.ctx.save();

    // Faint Range Rings from Outpost Hub
    this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.07)';
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([3, 5]);
    [40, 85, 145].forEach(r => {
      this.ctx.beginPath();
      this.ctx.arc(baseX, baseY, r, 0, Math.PI * 2);
      this.ctx.stroke();
    });

    // 360-Degree Rotating Sonar / Radar Sweep Beam
    const sweepAngle = (Date.now() / 3200) % (Math.PI * 2);
    const sweepRadius = 140;

    const rGrad = this.ctx.createRadialGradient(baseX, baseY, 0, baseX, baseY, sweepRadius);
    rGrad.addColorStop(0, 'rgba(56, 189, 248, 0.20)');
    rGrad.addColorStop(0.7, 'rgba(56, 189, 248, 0.04)');
    rGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');

    this.ctx.fillStyle = rGrad;
    this.ctx.beginPath();
    this.ctx.moveTo(baseX, baseY);
    this.ctx.arc(baseX, baseY, sweepRadius, sweepAngle - 0.35, sweepAngle, false);
    this.ctx.closePath();
    this.ctx.fill();

    // Leading Edge Radar Laser Line
    this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    this.ctx.lineWidth = 1.2;
    this.ctx.setLineDash([]);
    this.ctx.beginPath();
    this.ctx.moveTo(baseX, baseY);
    this.ctx.lineTo(baseX + Math.cos(sweepAngle) * sweepRadius, baseY + Math.sin(sweepAngle) * sweepRadius);
    this.ctx.stroke();

    this.ctx.restore();
  }

  drawEquippedStarshipNFTBadge(w, h, divX, isCentered = false) {
    const dockH = 46;
    const maxW = isCentered ? 260 : 224;
    const dockW = isCentered ? Math.min(maxW, w - 32) : Math.min(224, Math.max(140, divX - 24));
    const dockX = isCentered ? Math.round((w - dockW) / 2) : 12;
    const dockY = h - dockH - 10;

    this._nftDockBounds = { x: dockX, y: dockY, w: dockW, h: dockH };

    const shipInfo = this.getEquippedStarshipMultiplier();
    const hasShip = !!(shipInfo && shipInfo.ship && shipInfo.ship.dna);

    this.ctx.save();

    // Rounded background card
    const r = 8;
    this.ctx.beginPath();
    if (typeof this.ctx.roundRect === 'function') {
      this.ctx.roundRect(dockX, dockY, dockW, dockH, r);
    } else {
      this.ctx.rect(dockX, dockY, dockW, dockH);
    }

    if (hasShip) {
      // Sleek Cyberpunk Glass Container with Rarity Glow
      const bgGrad = this.ctx.createLinearGradient(dockX, dockY, dockX + dockW, dockY + dockH);
      bgGrad.addColorStop(0, 'rgba(10, 18, 38, 0.94)');
      bgGrad.addColorStop(1, 'rgba(3, 7, 18, 0.96)');
      this.ctx.fillStyle = bgGrad;
      this.ctx.fill();

      this.ctx.strokeStyle = shipInfo.rarityColor || '#00f0ff';
      this.ctx.lineWidth = 1.2;
      this.ctx.shadowColor = shipInfo.rarityColor || '#00f0ff';
      this.ctx.shadowBlur = 6;
      this.ctx.stroke();
      this.ctx.shadowBlur = 0;

      // Left Accent Strip
      this.ctx.fillStyle = shipInfo.rarityColor || '#00f0ff';
      this.ctx.fillRect(dockX, dockY + 7, 3, dockH - 14);

      // Render Mini Procedural Ship NFT preview with active rarity thrusters
      const previewX = dockX + 23;
      const previewY = dockY + dockH / 2;

      if (window.PolyHangar && typeof window.PolyHangar.renderProceduralShip === 'function') {
        window.PolyHangar.renderProceduralShip(
          this.ctx,
          previewX,
          previewY,
          shipInfo.ship.dna,
          0.24,
          -Math.PI / 2,
          Date.now() / 300,
          true
        );
      }

      // Starship Labels & Multiplier Indication
      const textX = dockX + 44;
      const rarityLabel = (shipInfo.rarity || 'RARE').toUpperCase();
      const multVal = shipInfo.mult || 1.10;
      const bonusPct = Math.round((multVal - 1) * 100);

      // Row 1: Rarity Badge Pill
      this.ctx.textAlign = 'left';
      this.ctx.textBaseline = 'middle';
      this.ctx.font = 'bold 9.5px sans-serif';
      this.ctx.fillStyle = shipInfo.rarityColor || '#00f0ff';
      const labelText = dockW < 185 ? `🛸 ${rarityLabel}` : `🛸 ${rarityLabel} STARSHIP`;
      this.ctx.fillText(labelText, textX, dockY + 16);

      // Row 2: Multiplier Value in Gold
      this.ctx.font = 'bold 9px monospace';
      this.ctx.fillStyle = '#ffd700';
      const multText = dockW < 185 ? `⚡ ${multVal.toFixed(2)}x (+${bonusPct}%)` : `⚡ ${multVal.toFixed(2)}x Yield (+${bonusPct}%)`;
      this.ctx.fillText(multText, textX, dockY + 31);

      // Interactive CTA Button on Right: [ FLEET ↗ ]
      if (dockW >= 195) {
        const btnW = 44;
        const btnH = 16;
        const btnX = dockX + dockW - btnW - 8;
        const btnY = dockY + (dockH - btnH) / 2;

        this.ctx.beginPath();
        if (typeof this.ctx.roundRect === 'function') {
          this.ctx.roundRect(btnX, btnY, btnW, btnH, 4);
        } else {
          this.ctx.rect(btnX, btnY, btnW, btnH);
        }
        this.ctx.fillStyle = 'rgba(0, 240, 255, 0.12)';
        this.ctx.fill();
        this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
        this.ctx.lineWidth = 1;
        this.ctx.stroke();

        this.ctx.fillStyle = '#00f0ff';
        this.ctx.font = 'bold 7.5px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('FLEET ↗', btnX + btnW / 2, btnY + btnH / 2);
      }

      // Live Active Green Status Pill in top right
      const pulseAlpha = 0.6 + Math.sin(Date.now() / 300) * 0.4;
      this.ctx.fillStyle = `rgba(0, 255, 136, ${pulseAlpha})`;
      this.ctx.beginPath();
      this.ctx.arc(dockX + dockW - 8, dockY + 8, 2.5, 0, Math.PI * 2);
      this.ctx.fill();

    } else {
      // Empty Dock Prompt
      this.ctx.fillStyle = 'rgba(5, 10, 22, 0.85)';
      this.ctx.fill();
      this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
      this.ctx.lineWidth = 1;
      this.ctx.setLineDash([4, 4]);
      this.ctx.stroke();
      this.ctx.setLineDash([]);

      const previewX = dockX + 23;
      const previewY = dockY + dockH / 2;
      this.ctx.font = '16px sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText('🛸', previewX, previewY);

      const textX = dockX + 44;
      this.ctx.textAlign = 'left';
      this.ctx.font = 'bold 9px sans-serif';
      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      this.ctx.fillText(dockW < 185 ? 'NO STARSHIP' : 'NO STARSHIP EQUIPPED', textX, dockY + 16);

      this.ctx.font = 'bold 8.5px sans-serif';
      this.ctx.fillStyle = '#00f0ff';
      this.ctx.fillText(dockW < 185 ? 'Click to Equip' : 'Click to Equip (+10-50%)', textX, dockY + 31);
    }

    this.ctx.restore();
  }

  updateUI() {
    this._updateCanvasModeUI();
    // Notification Badge: Ready/Completed Expeditions for Header & Navigation
    const now = Date.now();
    const readyExpeditions = (this.state.expeditions || []).filter(e => now >= e.endTime);
    const readyCount = readyExpeditions.length;
    const navBadge = document.getElementById('space-nav-badge');
    if (navBadge) {
      if (readyCount > 0) {
        navBadge.innerText = readyCount > 9 ? '9+' : readyCount;
        navBadge.style.display = 'inline-flex';
        navBadge.setAttribute('title', `${readyCount} expedition${readyCount > 1 ? 's' : ''} returned to base!`);
      } else {
        navBadge.style.display = 'none';
      }
    }

    // Fast bailout if space view is not currently open/active
    const spaceView = document.getElementById('view-space');
    if (!spaceView || !spaceView.classList.contains('active')) {
      return;
    }

    const ironEl = document.getElementById('space-val-iron');
    const titEl = document.getElementById('space-val-titanium');
    const quantEl = document.getElementById('space-val-quantum');
    const pgtEl = document.getElementById('space-val-pgtore');
    const pgtMinedEl = document.getElementById('space-val-pgtmined');
    const powerEl = document.getElementById('space-val-power');

    if (ironEl) ironEl.innerText = Math.floor(this.state.iron || 0).toLocaleString();
    if (titEl) titEl.innerText = Math.floor(this.state.titanium || 0).toLocaleString();
    if (quantEl) quantEl.innerText = Math.floor(this.state.quantum || 0).toLocaleString();
    if (pgtEl) pgtEl.innerText = Math.floor(this.state.pgtOre || 0).toLocaleString();
    if (pgtMinedEl) pgtMinedEl.innerText = (this.state.pgtMinedTotal || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (powerEl) powerEl.innerText = (this.state.fleetPower || 100).toLocaleString();
    
    const bossCrystalsEl = document.getElementById('boss-player-crystals');
    if (bossCrystalsEl) bossCrystalsEl.innerText = Math.floor(this.state.quantum || 0).toLocaleString();

    const hangarPowerEl = document.getElementById('space-hangar-power-val');
    if (hangarPowerEl) hangarPowerEl.innerText = this.state.fleetPower.toLocaleString();

    this.renderStarterChecklist();

    const warpLvl = document.getElementById('space-lvl-warp');
    const laserLvl = document.getElementById('space-lvl-laser');
    const cargoLvl = document.getElementById('space-lvl-cargo');
    const shieldLvl = document.getElementById('space-lvl-shield');
    const turretLvl = document.getElementById('space-lvl-turret');

    const curShieldLvl = Math.max(1, parseInt(this.state.shieldLevel, 10) || 1);
    const curTurretLvl = Math.max(1, parseInt(this.state.turretLevel, 10) || 1);

    if (warpLvl) warpLvl.innerText = `Lvl ${this.state.warpLevel}`;
    if (laserLvl) laserLvl.innerText = `Lvl ${this.state.laserLevel}`;
    if (cargoLvl) cargoLvl.innerText = `Lvl ${this.state.cargoLevel}`;
    if (shieldLvl) shieldLvl.innerText = `Lvl ${curShieldLvl}`;
    if (turretLvl) turretLvl.innerText = `Lvl ${curTurretLvl}`;

    const warpBonus = document.getElementById('space-bonus-warp');
    const warpCost = document.getElementById('space-cost-warp');
    const laserBonus = document.getElementById('space-bonus-laser');
    const laserCost = document.getElementById('space-cost-laser');
    const cargoBonus = document.getElementById('space-bonus-cargo');
    const cargoCost = document.getElementById('space-cost-cargo');
    const shieldBonus = document.getElementById('space-bonus-shield');
    const shieldCost = document.getElementById('space-cost-shield');
    const turretBonus = document.getElementById('space-bonus-turret');
    const turretCost = document.getElementById('space-cost-turret');

    if (warpBonus) {
      const curSpeed = Math.round((this.state.warpLevel - 1) * 5);
      const nextSpeed = Math.round(this.state.warpLevel * 5);
      let destStr = "Unlocks Asteroids (15m)";
      let nextDestStr = "";
      if (this.state.warpLevel >= 6) destStr = "All Destinations Unlocked";
      else if (this.state.warpLevel === 5) { destStr = "Unlocks Deep Space (72h)"; nextDestStr = " • Next: Unlocks 7-Day Odyssey (168h)"; }
      else if (this.state.warpLevel === 4) { destStr = "Unlocks Sector 9 (24h)"; nextDestStr = " • Next: Unlocks Deep Space (72h)"; }
      else if (this.state.warpLevel === 3) { destStr = "Unlocks Void (8h)"; nextDestStr = " • Next: Unlocks Sector 9 (24h)"; }
      else if (this.state.warpLevel === 2) { destStr = "Unlocks Nebula (2h)"; nextDestStr = " • Next: Unlocks Void (8h)"; }
      else if (this.state.warpLevel === 1) { destStr = "Unlocks Asteroids (15m)"; nextDestStr = " • Next: Unlocks Nebula (2h)"; }
      
      warpBonus.innerHTML = `Current: <strong>+${curSpeed}% Speed</strong> (${destStr})<br><span style="color:var(--color-accent); font-size:0.7rem;">Next Lvl ${this.state.warpLevel + 1}: +${nextSpeed}% Speed (+100 Power)${nextDestStr}</span>`;
    }
    if (warpCost) {
      if (this.state.warpLevel >= 50) {
        warpCost.innerText = "⭐ MAX LEVEL 50 REACHED";
        warpCost.style.color = "var(--color-success)";
      } else {
        const c = this.getModuleUpgradeCost(this.state.warpLevel);
        warpCost.innerText = `Cost: ${c.iron.toLocaleString()} Iron | ${c.tit.toLocaleString()} Tit | ${c.pgt.toLocaleString()} PGT`;
      }
    }

    if (laserBonus) {
      const curMult = this.getLaserMultiplier(this.state.laserLevel);
      const nextMult = this.getLaserMultiplier(this.state.laserLevel + 1);
      const curLaser = Math.round((curMult - 1) * 100);
      const nextLaser = Math.round((nextMult - 1) * 100);
      const pgtOreStatus = this.state.laserLevel >= 35
        ? `<span style="color:#ffd700; font-size:0.7rem; font-weight:800; display:block; margin-top:2px;">✨ Rare PGT Ore Extraction Active (Lvl 35+)</span>`
        : `<span style="color:var(--text-muted); font-size:0.7rem; display:block; margin-top:2px;">🔒 Unlocks Rare PGT Ore Extraction at Lvl 35 (${this.state.laserLevel}/35)</span>`;
      laserBonus.innerHTML = `Current: <strong>+${curLaser}% PGT Yield</strong><br><span style="color:var(--color-primary); font-size:0.7rem;">Next Lvl ${this.state.laserLevel + 1}: +${nextLaser}% PGT Yield (+80 Power)</span><br>${pgtOreStatus}`;
    }
    if (laserCost) {
      if (this.state.laserLevel >= 50) {
        laserCost.innerText = "⭐ MAX LEVEL 50 REACHED";
        laserCost.style.color = "var(--color-success)";
      } else {
        const c = this.getModuleUpgradeCost(this.state.laserLevel);
        laserCost.innerText = `Cost: ${c.iron.toLocaleString()} Iron | ${c.tit.toLocaleString()} Tit | ${c.pgt.toLocaleString()} PGT`;
      }
    }

    if (cargoBonus) {
      const curCargo = Math.round((this.state.cargoLevel - 1) * 25);
      const nextCargo = Math.round(this.state.cargoLevel * 25);
      cargoBonus.innerHTML = `Current: <strong>+${curCargo}% Ore Boost</strong><br><span style="color:var(--color-warning); font-size:0.7rem;">Next Lvl ${this.state.cargoLevel + 1}: +${nextCargo}% Ore Boost (+50 Power)</span>`;
    }
    if (cargoCost) {
      if (this.state.cargoLevel >= 50) {
        cargoCost.innerText = "⭐ MAX LEVEL 50 REACHED";
        cargoCost.style.color = "var(--color-success)";
      } else {
        const c = this.getModuleUpgradeCost(this.state.cargoLevel);
        cargoCost.innerText = `Cost: ${c.iron.toLocaleString()} Iron | ${c.tit.toLocaleString()} Tit | ${c.pgt.toLocaleString()} PGT`;
      }
    }

    if (shieldBonus) {
      const curShieldHp = 400 + curShieldLvl * 120;
      const curHullHp = 500 + curShieldLvl * 60;
      const nextShieldHp = 400 + (curShieldLvl + 1) * 120;
      const nextHullHp = 500 + (curShieldLvl + 1) * 60;
      shieldBonus.innerHTML = curShieldLvl >= 50
        ? `Current: <strong>${curShieldHp.toLocaleString()} Shield</strong> • ${curHullHp.toLocaleString()} Hull<br><span style="color:var(--color-success); font-size:0.7rem;">✨ Max 3D Combat Defense Active</span>`
        : `Current: <strong>${curShieldHp.toLocaleString()} Shield</strong> • ${curHullHp.toLocaleString()} Hull<br><span style="color:#38bdf8; font-size:0.7rem;">Next Lvl ${curShieldLvl + 1}: ${nextShieldHp.toLocaleString()} Shield • ${nextHullHp.toLocaleString()} Hull (+60 Power)</span>`;
    }
    if (shieldCost) {
      if (curShieldLvl >= 50) {
        shieldCost.innerText = "⭐ MAX LEVEL 50 REACHED";
        shieldCost.style.color = "var(--color-success)";
      } else {
        const c = this.getModuleUpgradeCost(curShieldLvl, 'shield');
        shieldCost.innerText = `Cost: ${c.iron.toLocaleString()} Iron | ${c.tit.toLocaleString()} Tit | ${c.pgt.toLocaleString()} PGT`;
      }
    }

    if (turretBonus) {
      const curDmg = Math.round(18 + Math.pow(curTurretLvl, 1.55) * 1.45);
      const nextDmg = Math.round(18 + Math.pow(curTurretLvl + 1, 1.55) * 1.45);
      const turretPattern = curTurretLvl >= 25 ? 'Quad Singularity' : 'Twin Plasma';
      const quadStatus = curTurretLvl >= 25
        ? `<span style="color:#ffd700; font-size:0.7rem; font-weight:800; display:block; margin-top:2px;">✨ Quad Singularity Turrets Active (Lvl 25+)</span>`
        : `<span style="color:var(--text-muted); font-size:0.7rem; display:block; margin-top:2px;">🔒 Unlocks Quad Turrets at Lvl 25 (${curTurretLvl}/25)</span>`;
      turretBonus.innerHTML = curTurretLvl >= 50
        ? `Current: <strong>${curDmg.toLocaleString()} DMG</strong> (${turretPattern})<br>${quadStatus}`
        : `Current: <strong>${curDmg.toLocaleString()} DMG</strong> (${turretPattern})<br><span style="color:#ff4d79; font-size:0.7rem;">Next Lvl ${curTurretLvl + 1}: ${nextDmg.toLocaleString()} DMG (+90 Power)</span><br>${quadStatus}`;
    }
    if (turretCost) {
      if (curTurretLvl >= 50) {
        turretCost.innerText = "⭐ MAX LEVEL 50 REACHED";
        turretCost.style.color = "var(--color-success)";
      } else {
        const c = this.getModuleUpgradeCost(curTurretLvl, 'turret');
        turretCost.innerText = `Cost: ${c.iron.toLocaleString()} Iron | ${c.tit.toLocaleString()} Tit | ${c.pgt.toLocaleString()} PGT`;
      }
    }

    // Deep-Space Operations & Outpost Hub Buttons
    const todayStr = new Date().toISOString().split('T')[0];
    const btnPoke = document.getElementById('btn-space-poke');
    if (btnPoke) {
      const isPoked = !!(this.state.lastPokeDate && this.state.lastPokeDate >= todayStr);
      btnPoke.innerText = isPoked ? '🤝 Allied Outpost Poked Today (Resets 00:00 UTC)' : '🤝 Poke Allied Outpost (+Shield & Bonus Loot)';
      btnPoke.style.opacity = isPoked ? '0.55' : '1';
      btnPoke.style.cursor = isPoked ? 'not-allowed' : 'pointer';
      btnPoke.disabled = isPoked || !!this._isPokingOutpost;
    }

    const btnRaid = document.getElementById('btn-space-raid');
    if (btnRaid) {
      const isRaided = !!(this.state.lastRaidDate && this.state.lastRaidDate >= todayStr);
      btnRaid.innerText = isRaided ? '🎯 Outpost Raid Completed Today (Resets 00:00 UTC)' : '🎯 Launch Outpost Raid (Steal Minerals)';
      btnRaid.style.opacity = isRaided ? '0.55' : '1';
      btnRaid.style.cursor = isRaided ? 'not-allowed' : 'pointer';
      btnRaid.disabled = isRaided || !!this._isRaidingOutpost;
    }

    const btnAnomaly = document.getElementById('btn-space-anomaly');
    if (btnAnomaly) {
      const now = Date.now();
      const lastScan = this.state.lastAnomalyScanTime || 0;
      const cooldownMs = 6 * 60 * 60 * 1000;
      const elapsed = now - lastScan;
      if (elapsed < cooldownMs) {
        const remSecs = Math.ceil((cooldownMs - elapsed) / 1000);
        const hrs = Math.floor(remSecs / 3600);
        const mins = Math.floor((remSecs % 3600) / 60);
        const secs = remSecs % 60;
        btnAnomaly.innerText = `🌌 Pulse-Scan Recharging (${hrs}h ${mins}m ${secs < 10 ? '0' : ''}${secs}s)`;
        btnAnomaly.style.opacity = '0.65';
        btnAnomaly.style.cursor = 'not-allowed';
        btnAnomaly.disabled = true;
      } else {
        btnAnomaly.innerText = '🌌 Pulse-Scan Deep-Space Anomaly (Ready)';
        btnAnomaly.style.opacity = '1';
        btnAnomaly.style.cursor = 'pointer';
        btnAnomaly.disabled = !!this._isScanningAnomaly;
      }
    }

    // Render Concurrent Expeditions UI (Up to 3 Slots)
    const statusContainer = document.getElementById('space-expedition-status-box');
    if (!statusContainer) return;

    if (!statusContainer.dataset.pointerGuardAttached) {
      statusContainer.dataset.pointerGuardAttached = '1';
      statusContainer.addEventListener('pointerdown', () => {
        this._expeditionPointerDown = true;
        clearTimeout(this._expeditionPointerTimer);
        this._expeditionPointerTimer = setTimeout(() => { this._expeditionPointerDown = false; }, 1500);
      });
      const clearPointer = () => {
        this._expeditionPointerDown = false;
        clearTimeout(this._expeditionPointerTimer);
      };
      statusContainer.addEventListener('pointerup', clearPointer);
      statusContainer.addEventListener('pointercancel', clearPointer);
    }

    // Never replace DOM while user is mid-click inside the Fleet Command Center
    if (this._expeditionPointerDown) return;

    // Capture previous scroll position of Mission Outcome History to prevent auto-scrolling to top on 1s tick
    const existingLogsScroll = document.getElementById('mission-outcome-history-scroll');
    const prevScrollTop = existingLogsScroll ? existingLogsScroll.scrollTop : 0;

    const activeCount = (this.state.expeditions || []).length;
    // Scale max slots from 3 up to 5 based on Warp Level (Level 10 = 4, Level 20 = 5)
    const maxSlots = Math.min(5, 3 + Math.floor((this.state.warpLevel || 1) / 10));
    const shipInfo = this.getEquippedStarshipMultiplier();
    const s2Info = this.getSeason2RelicBonusInfo();
    const nowSig = Date.now();
    const expSig = (this.state.expeditions || []).map(e => `${e.id}:${nowSig >= e.endTime ? 1 : 0}:${e.hasBoosted ? 1 : 0}:${e.boostMissed ? 1 : 0}:${e.endTime}`).join(',');
    const logsArr = this.state.missionLogs || [];
    const structSig = `${activeCount}|${maxSlots}|${readyCount}|${this.selectedBatchCount || 1}|${this.state.cargoLevel}|${this.state.laserLevel}|${this.state.warpLevel}|${shipInfo.mult}|${s2Info.unlocked ? 1 : 0}|${logsArr.length}|${logsArr[0]?.time || logsArr[0]?.timestamp || ''}|${expSig}`;

    if (this._lastExpeditionStructSig === structSig) {
      // Update only countdown timers & progress bars in-place so buttons are never destroyed mid-click
      (this.state.expeditions || []).forEach(exp => {
        if (nowSig >= exp.endTime) return;
        const totalSecs = Math.ceil((exp.endTime - nowSig) / 1000);
        const hrs = Math.floor(totalSecs / 3600);
        const mins = Math.floor((totalSecs % 3600) / 60);
        const secs = totalSecs % 60;
        const timeStr = `${hrs > 0 ? hrs + 'h ' : ''}${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
        const baseDur = exp.type === 'asteroids' ? 15*60*1000 :
                        exp.type === 'nebula' ? 2*60*60*1000 :
                        exp.type === 'void' ? 8*60*60*1000 :
                        exp.type === 'sector9' ? 24*60*60*1000 :
                        exp.type === 'deepspace' ? 72*60*60*1000 :
                        exp.type === 'odyssey' ? 7*24*60*60*1000 : 15*60*1000;
        const startTime = exp.startTime || (exp.endTime - baseDur);
        const totalDuration = Math.max(1, exp.endTime - startTime);
        const elapsed = Math.max(0, nowSig - startTime);
        const progressRatio = Math.min(1.0, Math.max(0.0, elapsed / totalDuration));
        const progressPercent = Math.min(100, Math.max(0, Math.round(progressRatio * 100)));

        const timerEl = statusContainer.querySelector(`[data-exp-timer="${exp.id}"]`);
        if (timerEl) timerEl.textContent = timeStr;
        const pctEl = statusContainer.querySelector(`[data-exp-pct="${exp.id}"]`);
        if (pctEl) pctEl.textContent = `(${progressPercent}%)`;
        const barEl = statusContainer.querySelector(`[data-exp-bar="${exp.id}"]`);
        if (barEl) barEl.style.width = `${progressPercent}%`;
        const shipEl = statusContainer.querySelector(`[data-exp-ship="${exp.id}"]`);
        if (shipEl) {
          shipEl.style.left = `calc(30px + (100% - 64px) * ${progressRatio})`;
          shipEl.title = `${progressPercent}% Traveled`;
        }
      });
      return;
    }
    this._lastExpeditionStructSig = structSig;

    // Anti-clicker layout randomization (stable per ready cycle, never flickers mid-hover)
    if (!this._claimBtnSideMap) this._claimBtnSideMap = {};
    if (readyCount === 0) {
      this._claimBtnSideMap = {};
      this._claimAllOnLeft = null;
    } else if (this._claimAllOnLeft === null || this._claimAllOnLeft === undefined) {
      this._claimAllOnLeft = Math.random() < 0.5;
    }
    const claimAllBtnHtml = readyCount > 0 ? `
      <button class="btn-primary" onclick="claimAllExpeditions()" style="background: linear-gradient(135deg, #00ff66, #00f0ff); color: #000; font-weight: 800; font-size: 0.74rem; padding: 0.25rem 0.65rem; border-radius: 4px; box-shadow: 0 0 10px rgba(0,255,102,0.45); cursor:pointer; border:none; display:inline-flex; align-items:center; gap:0.3rem;" title="Claim all returned starships at once">
        ⚡ CLAIM ALL (${readyCount})
      </button>
    ` : '';

    let html = `
      <div style="display:flex; justify-content:space-between; align-items:center; width:100%; margin-bottom: 0.75rem; flex-wrap: wrap; gap: 0.5rem;">
        <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          ${this._claimAllOnLeft ? claimAllBtnHtml : ''}
          <h4 style="color: #fff; font-size: 1.1rem; margin:0;">🛸 Fleet Command Center</h4>
          ${!this._claimAllOnLeft ? claimAllBtnHtml : ''}
          ${activeCount > 0 ? `
            <button class="btn-secondary" onclick="cancelAllExpeditions()" style="background: rgba(255, 0, 85, 0.15); border: 1px solid rgba(255, 0, 85, 0.5); color: #ff0055; font-weight: 800; font-size: 0.74rem; padding: 0.25rem 0.65rem; border-radius: 4px; cursor:pointer; display:inline-flex; align-items:center; gap:0.3rem; transition: all 0.2s ease;" title="Recall and cancel all active expeditions (with confirmation)">
              🛑 CANCEL ALL (${activeCount})
            </button>
          ` : ''}
        </div>
        <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap; justify-content:flex-end;">
          ${shipInfo.ship && shipInfo.mult > 1.0 ? `
            <span style="background:rgba(56,189,248,0.12); border:1px solid ${shipInfo.rarityColor}; color:${shipInfo.rarityColor}; font-size:0.72rem; font-weight:800; padding:2px 7px; border-radius:4px; display:inline-flex; align-items:center; gap:3px;" title="Equipped ${shipInfo.rarity} Starship NFT Multiplier (${shipInfo.mult}x PGT)">
              🛸 ${shipInfo.rarity} (${shipInfo.mult}x PGT)
            </span>
          ` : ''}
          ${s2Info.unlocked ? `
            <span style="background:rgba(0,255,136,0.14); border:1px solid #00ff88; color:#00ff88; font-size:0.72rem; font-weight:800; padding:2px 7px; border-radius:4px; display:inline-flex; align-items:center; gap:3px;" title="All 18 Serie 2 Quantum Relics Owned — 1.5x Ore &amp; PGT Active">
              🚀 Serie 2 Relics (1.5x Ore &amp; PGT)
            </span>
          ` : ''}
          <span style="font-size:0.85rem; font-weight:700; color:var(--color-accent);">Active Expeditions: ${activeCount}/${maxSlots}</span>
        </div>
      </div>
    `;

    // Render active expedition cards with visual space flight progress bar
    if (activeCount > 0) {
      html += `<div style="display:flex; flex-direction:column; gap:0.65rem; width:100%; margin-bottom: 1rem;">`;
      const destMeta = {
        asteroids: { icon: '🪨', label: 'Asteroid Belt', color: '#94a3b8' },
        nebula: { icon: '🪐', label: 'Neon Nebula', color: '#00f0ff' },
        void: { icon: '🟣', label: 'Void Exoplanet', color: '#a855f7' },
        sector9: { icon: '🌌', label: 'Sector 9', color: '#38bdf8' },
        deepspace: { icon: '🪐', label: 'Deep Space', color: '#f59e0b' },
        odyssey: { icon: '🌠', label: 'Galactic Odyssey', color: '#ec4899' }
      };

      this.state.expeditions.forEach((exp, idx) => {
        const now = Date.now();
        const meta = destMeta[exp.type] || { icon: '🪐', label: exp.name, color: '#00f0ff' };

        if (now >= exp.endTime) {
          if (this._claimBtnSideMap[exp.id] === undefined) {
            this._claimBtnSideMap[exp.id] = Math.random() < 0.5;
          }
          const claimOnLeft = !!this._claimBtnSideMap[exp.id];
          const claimBtnHtml = `<button class="btn-primary" onclick="claimExpeditionLoot('${exp.id}')" style="background: var(--color-success); color: #000; font-weight: 800; font-size: 0.76rem; padding: 0.35rem 0.75rem; border-radius: 4px; box-shadow: 0 0 8px rgba(0,255,102,0.4); cursor:pointer; flex-shrink: 0;">🎁 CLAIM LOOT</button>`;
          html += `
            <div style="background: rgba(0, 255, 102, 0.10); border: 1px solid var(--color-success); border-radius: 8px; padding: 0.55rem 0.85rem; box-shadow: 0 4px 12px rgba(0,255,102,0.15); box-sizing: border-box;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem; flex-wrap: wrap; gap: 0.35rem;">
                ${claimOnLeft ? claimBtnHtml : ''}
                <div style="display:flex; align-items:center; gap:0.45rem; min-width: 0; flex: 1 1 auto; ${claimOnLeft ? 'justify-content:flex-end;' : ''}">
                  <span style="font-size:1.15rem; filter:drop-shadow(0 0 6px var(--color-success)); flex-shrink: 0;">${meta.icon}</span>
                  <strong style="color:var(--color-success); font-size:0.9rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">🎉 ${exp.name} Returned!</strong>
                </div>
                ${!claimOnLeft ? claimBtnHtml : ''}
              </div>

              <!-- Completed Flight Corridor (Arrived at Destination) -->
              <div style="position: relative; width: 100%; height: 26px; background: rgba(0, 30, 15, 0.85); border: 1px solid rgba(0, 255, 102, 0.35); border-radius: 13px; padding: 0 8px; display: flex; align-items: center; box-shadow: inset 0 0 8px rgba(0,0,0,0.6); overflow: visible;">
                <div style="position: absolute; left: 8px; z-index: 2; font-size: 0.85rem;" title="Command Base Station">🛰️</div>
                <div style="position: absolute; left: 30px; right: 34px; height: 5px; background: rgba(0, 255, 102, 0.2); border-radius: 3px; overflow: hidden;">
                  <div style="width: 100%; height: 100%; background: linear-gradient(90deg, #00f0ff, #00ff66); box-shadow: 0 0 8px rgba(0, 255, 102, 0.8); border-radius: 3px;"></div>
                </div>
                <div style="position: absolute; right: 30px; z-index: 3; font-size: 1rem; filter: drop-shadow(0 0 6px #00ff66);" title="Landed at Destination Planet!">
                  🚀
                </div>
                <div style="position: absolute; right: 8px; z-index: 2; font-size: 1.05rem; filter: drop-shadow(0 0 8px #00ff66);" title="Target Planet: ${meta.label}">${meta.icon}</div>
              </div>
            </div>
          `;
        } else {
          const totalSecs = Math.ceil((exp.endTime - now) / 1000);
          const hrs = Math.floor(totalSecs / 3600);
          const mins = Math.floor((totalSecs % 3600) / 60);
          const secs = totalSecs % 60;
          const timeStr = `${hrs > 0 ? hrs + 'h ' : ''}${mins}m ${secs < 10 ? '0' : ''}${secs}s`;

          // Calculate Real-Time Progress Percentage (0% to 100%)
          const baseDur = exp.type === 'asteroids' ? 15*60*1000 :
                          exp.type === 'nebula' ? 2*60*60*1000 :
                          exp.type === 'void' ? 8*60*60*1000 :
                          exp.type === 'sector9' ? 24*60*60*1000 :
                          exp.type === 'deepspace' ? 72*60*60*1000 :
                          exp.type === 'odyssey' ? 7*24*60*60*1000 : 15*60*1000;
          const startTime = exp.startTime || (exp.endTime - baseDur);
          const totalDuration = Math.max(1, exp.endTime - startTime);
          const elapsed = Math.max(0, now - startTime);
          const progressRatio = Math.min(1.0, Math.max(0.0, elapsed / totalDuration));
          const progressPercent = Math.min(100, Math.max(0, Math.round(progressRatio * 100)));

          html += `
            <div style="background: rgba(0, 240, 255, 0.05); border: 1px solid rgba(0, 240, 255, 0.22); border-radius: 8px; padding: 0.55rem 0.85rem; box-shadow: 0 4px 12px rgba(0,0,0,0.3); box-sizing: border-box;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0.4rem; flex-wrap: wrap; gap: 0.35rem;">
                <div style="display:flex; align-items:center; gap:0.45rem; min-width: 0; flex: 1 1 auto;">
                  <span style="font-size:1.15rem; filter:drop-shadow(0 0 5px ${meta.color}); flex-shrink: 0;">${meta.icon}</span>
                  <strong style="color:var(--color-accent); font-size:0.88rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">🚀 ${exp.name}</strong>
                </div>
                <div style="display:flex; align-items:center; gap:0.35rem; flex-shrink: 0;">
                  <span data-exp-timer="${exp.id}" style="font-size: 0.95rem; font-weight: 800; color: var(--color-warning);">${timeStr}</span>
                  <span data-exp-pct="${exp.id}" style="font-size: 0.72rem; color: var(--color-primary); font-weight: 700;">(${progressPercent}%)</span>
                  ${!exp.hasBoosted ? `
                    <button onclick="window.polySpace && window.polySpace.openHyperdriveCalibration('${exp.id}')" style="background: linear-gradient(135deg, #00f0ff, #bd00ff); color: #000; border: none; border-radius: 4px; font-size: 0.68rem; padding: 0.18rem 0.45rem; cursor: pointer; font-weight: 800; box-shadow: 0 0 8px rgba(0,240,255,0.4);" title="Align hyperdrive harmonic rings for instant 10%-35% mission duration boost!">⚡ Boost</button>
                  ` : exp.boostMissed ? `
                    <span style="background: rgba(255, 68, 68, 0.15); color: #ff5555; border: 1px solid rgba(255, 68, 68, 0.35); font-size: 0.65rem; font-weight: 700; padding: 0.12rem 0.38rem; border-radius: 4px;" title="Hyperdrive calibration timed out and was missed">⚡ Missed</span>
                  ` : `
                    <span style="background: rgba(0, 255, 102, 0.15); color: #00ff66; border: 1px solid rgba(0, 255, 102, 0.3); font-size: 0.65rem; font-weight: 700; padding: 0.12rem 0.38rem; border-radius: 4px;" title="Hyperdrive speed calibration active">⚡ ${exp.boostPct ? `-${exp.boostPct}%` : 'Boosted'}</span>
                  `}
                  <button onclick="cancelExpedition('${exp.id}')" style="background: rgba(255, 0, 85, 0.12); border: 1px solid rgba(255, 0, 85, 0.4); color: #ff0055; border-radius: 4px; font-size: 0.68rem; padding: 0.18rem 0.45rem; cursor: pointer; font-weight: 700;" title="Recall this starship (with confirmation)">Abort</button>
                </div>
              </div>

              <!-- Real-Time Visual Flight Corridor (Ship flying to Planet) -->
              <div style="position: relative; width: 100%; height: 26px; background: rgba(5, 12, 28, 0.9); border: 1px solid rgba(0, 240, 255, 0.22); border-radius: 13px; padding: 0 8px; display: flex; align-items: center; box-shadow: inset 0 0 10px rgba(0,0,0,0.7); overflow: visible;">
                <!-- Origin Starbase Hub -->
                <div style="position: absolute; left: 8px; z-index: 2; font-size: 0.85rem; filter: drop-shadow(0 0 4px #00f0ff);" title="Command Base Station">🛰️</div>

                <!-- Flight Track Beam -->
                <div style="position: absolute; left: 30px; right: 34px; height: 5px; background: rgba(255, 255, 255, 0.08); border-radius: 3px; overflow: hidden;">
                  <div data-exp-bar="${exp.id}" style="width: ${progressPercent}%; height: 100%; background: linear-gradient(90deg, #00f0ff, #00ff66, #ffaa00); box-shadow: 0 0 8px rgba(0, 255, 102, 0.6); border-radius: 3px; transition: width 0.5s ease-out;"></div>
                </div>

                <!-- Animated Flying Ship Icon navigating across the corridor -->
                <div data-exp-ship="${exp.id}" style="position: absolute; left: calc(30px + (100% - 64px) * ${progressRatio}); transform: translateX(-50%); z-index: 3; font-size: 1rem; filter: drop-shadow(0 0 6px #00f0ff) drop-shadow(-4px 0 6px #ff00ff); transition: left 0.5s ease-out; user-select:none;" title="${progressPercent}% Traveled">
                  🚀
                </div>

                <!-- Target Mission Planet -->
                <div style="position: absolute; right: 8px; z-index: 2; font-size: 1.05rem; filter: drop-shadow(0 0 6px ${meta.color});" title="Target Planet: ${meta.label}">${meta.icon}</div>
              </div>
            </div>
          `;
        }
      });
      html += `</div>`;
    }

    // If slots available, show destination picker
    if (activeCount < maxSlots) {
      const cargoMult = (1 + (this.state.cargoLevel - 1) * 0.25);
      const laserMult = this.getLaserMultiplier(this.state.laserLevel);
      const starshipMult = shipInfo.mult || 1.0;
      const s2Mult = s2Info.mult || 1.0;

      // Base PGT & Iron yields calculated from ship upgrades (Laser Level & Cargo Level) + Starship Rarity Multiplier + Serie 2 Relics 1.5x Bonus
      const basePgtAst = 0.5 * laserMult * starshipMult * s2Mult;
      const ironAst = Math.floor(Math.floor(40 * cargoMult) * s2Mult);
      const pgtAstStr = `~${(basePgtAst * 0.8).toFixed(2)}-${(basePgtAst * 1.2).toFixed(2)}`;

      const basePgtNeb = 1.7 * laserMult * starshipMult * s2Mult;
      const ironNeb = Math.floor(Math.floor(110 * cargoMult) * s2Mult);
      const pgtNebStr = `~${(basePgtNeb * 0.8).toFixed(2)}-${(basePgtNeb * 1.2).toFixed(2)}`;
      
      const basePgtVoid = 3.8 * laserMult * starshipMult * s2Mult;
      const ironVoid = Math.floor(Math.floor(240 * cargoMult) * s2Mult);
      const pgtVoidStr = `~${(basePgtVoid * 0.8).toFixed(2)}-${(basePgtVoid * 1.2).toFixed(2)}`;

      const basePgtSec = 7.2 * laserMult * starshipMult * s2Mult;
      const ironSec = Math.floor(Math.floor(550 * cargoMult) * s2Mult);
      const pgtSecStr = `~${(basePgtSec * 0.8).toFixed(2)}-${(basePgtSec * 1.2).toFixed(2)}`;

      const basePgtDeep = 17.125 * laserMult * starshipMult * s2Mult;
      const ironDeep = Math.floor(Math.floor(1100 * cargoMult) * s2Mult);
      const pgtDeepStr = `~${(basePgtDeep * 0.8).toFixed(2)}-${(basePgtDeep * 1.2).toFixed(2)}`;

      const basePgtOdyssey = 30.625 * laserMult * starshipMult * s2Mult;
      const ironOdyssey = Math.floor(Math.floor(2200 * cargoMult) * s2Mult);
      const pgtOdysseyStr = `~${(basePgtOdyssey * 0.8).toFixed(2)}-${(basePgtOdyssey * 1.2).toFixed(2)}`;

      // Duration strings reflecting Warp Speed Boost
      const tAst = this.formatExpeditionDuration(15 * 60 * 1000);
      const tNeb = this.formatExpeditionDuration(2 * 60 * 60 * 1000);
      const tVoid = this.formatExpeditionDuration(8 * 60 * 60 * 1000);
      const tSec = this.formatExpeditionDuration(24 * 60 * 60 * 1000);
      const tDeep = this.formatExpeditionDuration(72 * 60 * 60 * 1000);
      const tOdyssey = this.formatExpeditionDuration(7 * 24 * 60 * 60 * 1000);

      const availableSlots = maxSlots - activeCount;
      const selectedBatch = Math.min(this._selectedExpeditionBatch || 1, availableSlots);

      html += `
        <div style="width:100%; border-top:1px solid var(--border-glass); padding-top:0.75rem; margin-top:0.25rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0.75rem; flex-wrap: wrap; gap: 0.4rem;">
            <div style="display:flex; align-items:center; gap:0.4rem; flex-wrap:wrap;">
              <span style="color: var(--text-muted); font-size: 0.8rem;">
                Deploy Starships (<strong style="color:var(--color-accent);">${availableSlots}</strong> slot${availableSlots > 1 ? 's' : ''} available):
              </span>
              ${shipInfo.ship && starshipMult > 1.0 ? `
                <span style="background:rgba(0,0,0,0.45); border:1px solid ${shipInfo.rarityColor}; color:${shipInfo.rarityColor}; font-size:0.72rem; font-weight:800; padding:1px 6px; border-radius:4px; display:inline-flex; align-items:center; gap:3px;" title="Equipped Starship Yield Bonus (${shipInfo.rarity} ${starshipMult}x)">
                  🛸 ${shipInfo.rarity} Flagship (${starshipMult}x PGT)
                </span>
              ` : ''}
              ${s2Info.unlocked ? `
                <span style="background:rgba(0,255,136,0.14); border:1px solid #00ff88; color:#00ff88; font-size:0.72rem; font-weight:800; padding:1px 6px; border-radius:4px; display:inline-flex; align-items:center; gap:3px;" title="All 18 Serie 2 Relics Owned — 1.5x Ore &amp; PGT Applied">
                  🚀 Serie 2 Relics (1.5x Ore &amp; PGT)
                </span>
              ` : ''}
            </div>
            ${availableSlots > 1 ? `
              <div style="display:flex; align-items:center; gap:0.3rem; background: rgba(0,0,0,0.35); padding: 0.2rem 0.45rem; border-radius: 6px; border: 1px solid var(--border-glass);">
                <span style="font-size:0.72rem; color:var(--text-dim); font-weight: 600;">Squadron:</span>
                ${Array.from({ length: availableSlots }, (_, i) => i + 1).map(n => `
                  <button type="button" onclick="setExpeditionBatchCount(${n})" style="
                    background: ${selectedBatch === n ? 'var(--color-primary)' : 'rgba(255,255,255,0.06)'};
                    color: ${selectedBatch === n ? '#000' : '#fff'};
                    font-weight: ${selectedBatch === n ? '800' : '600'};
                    border: 1px solid ${selectedBatch === n ? 'var(--color-primary)' : 'rgba(255,255,255,0.15)'};
                    border-radius: 3px;
                    padding: 0.15rem 0.4rem;
                    font-size: 0.72rem;
                    cursor: pointer;
                    min-width: 22px;
                  ">${n === availableSlots ? `ALL (${n})` : n}</button>
                `).join('')}
              </div>
            ` : ''}
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <!-- Asteroids -->
            <div style="display:flex; flex-direction:column; gap:0.25rem;">
              <div style="display:flex; gap:0.3rem; width:100%;">
                <button class="btn-primary" onclick="startOfflineExpedition('asteroids', ${selectedBatch})" style="background: var(--color-primary); color: #000; font-weight: 700; padding: 0.5rem 0.65rem; font-size:0.75rem; flex: 1;">
                  🪨 Asteroids (${tAst})${selectedBatch > 1 ? ` x${selectedBatch}` : ''}
                </button>
                ${availableSlots > 1 ? `
                  <button class="btn-secondary" onclick="startOfflineExpedition('asteroids', ${availableSlots})" style="background: rgba(0, 240, 255, 0.15); border: 1px solid var(--color-accent); color: var(--color-accent); font-weight: 800; padding: 0.5rem 0.55rem; font-size:0.72rem; white-space:nowrap; border-radius:4px; cursor:pointer;" title="Launch all ${availableSlots} slots to Asteroids at once">
                    🚀 ALL (${availableSlots})
                  </button>
                ` : ''}
              </div>
              <div style="font-size:0.7rem; color:var(--text-dim); text-align:center;">${pgtAstStr} PGT (±20%) | ${ironAst} Iron</div>
            </div>

            <!-- Nebula -->
            <div style="display:flex; flex-direction:column; gap:0.25rem;">
              <div style="display:flex; gap:0.3rem; width:100%;">
                <button class="btn-primary" onclick="startOfflineExpedition('nebula', ${selectedBatch})" style="background: var(--color-accent); color: #000; font-weight: 700; padding: 0.5rem 0.65rem; font-size:0.75rem; flex: 1;">
                  🪐 Nebula (${tNeb})${selectedBatch > 1 ? ` x${selectedBatch}` : ''}
                </button>
                ${availableSlots > 1 ? `
                  <button class="btn-secondary" onclick="startOfflineExpedition('nebula', ${availableSlots})" style="background: rgba(0, 240, 255, 0.15); border: 1px solid var(--color-accent); color: var(--color-accent); font-weight: 800; padding: 0.5rem 0.55rem; font-size:0.72rem; white-space:nowrap; border-radius:4px; cursor:pointer;" title="Launch all ${availableSlots} slots to Nebula at once">
                    🚀 ALL (${availableSlots})
                  </button>
                ` : ''}
              </div>
              <div style="font-size:0.7rem; color:var(--text-dim); text-align:center;">${pgtNebStr} PGT (±20%) | ${ironNeb} Iron</div>
            </div>

            <!-- Void -->
            <div style="display:flex; flex-direction:column; gap:0.25rem;">
              <div style="display:flex; gap:0.3rem; width:100%;">
                <button class="btn-primary" onclick="startOfflineExpedition('void', ${selectedBatch})" style="background: #ff00ff; color: #fff; font-weight: 700; padding: 0.5rem 0.65rem; font-size:0.75rem; flex: 1;">
                  🌌 Void (${tVoid})${selectedBatch > 1 ? ` x${selectedBatch}` : ''}
                </button>
                ${availableSlots > 1 ? `
                  <button class="btn-secondary" onclick="startOfflineExpedition('void', ${availableSlots})" style="background: rgba(255, 0, 255, 0.18); border: 1px solid #ff00ff; color: #ff00ff; font-weight: 800; padding: 0.5rem 0.55rem; font-size:0.72rem; white-space:nowrap; border-radius:4px; cursor:pointer;" title="Launch all ${availableSlots} slots to Deep Void at once">
                    🚀 ALL (${availableSlots})
                  </button>
                ` : ''}
              </div>
              <div style="font-size:0.7rem; color:var(--text-dim); text-align:center;">${pgtVoidStr} PGT (±20%) | ${ironVoid} Iron</div>
            </div>

            <!-- Sector 9 -->
            <div style="display:flex; flex-direction:column; gap:0.25rem;">
              <div style="display:flex; gap:0.3rem; width:100%;">
                <button class="btn-primary" onclick="startOfflineExpedition('sector9', ${selectedBatch})" style="background: #ffaa00; color: #000; font-weight: 700; padding: 0.5rem 0.65rem; font-size:0.75rem; flex: 1;">
                  🛸 Sector 9 (${tSec})${selectedBatch > 1 ? ` x${selectedBatch}` : ''}
                </button>
                ${availableSlots > 1 ? `
                  <button class="btn-secondary" onclick="startOfflineExpedition('sector9', ${availableSlots})" style="background: rgba(255, 170, 0, 0.18); border: 1px solid #ffaa00; color: #ffaa00; font-weight: 800; padding: 0.5rem 0.55rem; font-size:0.72rem; white-space:nowrap; border-radius:4px; cursor:pointer;" title="Launch all ${availableSlots} slots to Sector 9 at once">
                    🚀 ALL (${availableSlots})
                  </button>
                ` : ''}
              </div>
              <div style="font-size:0.7rem; color:var(--text-dim); text-align:center;">${pgtSecStr} PGT (±20%) | ${ironSec} Iron</div>
            </div>

            <!-- Deep Space -->
            <div style="display:flex; flex-direction:column; gap:0.25rem; grid-column: span 2;">
              <div style="display:flex; gap:0.35rem; width:100%;">
                <button class="btn-primary" onclick="startOfflineExpedition('deepspace', ${selectedBatch})" style="background: linear-gradient(135deg, #00f0ff, #ff00ff); color: #fff; font-weight: 800; padding: 0.55rem 0.75rem; font-size:0.8rem; flex: 1; border: 1px solid #ffffff;">
                  🚀 3-Day Deep-Space Expedition (${tDeep})${selectedBatch > 1 ? ` x${selectedBatch}` : ''}
                </button>
                ${availableSlots > 1 ? `
                  <button class="btn-secondary" onclick="startOfflineExpedition('deepspace', ${availableSlots})" style="background: rgba(0, 240, 255, 0.2); border: 1px solid #00f0ff; color: #00f0ff; font-weight: 800; padding: 0.55rem 0.75rem; font-size:0.78rem; white-space:nowrap; border-radius:4px; cursor:pointer;" title="Launch all ${availableSlots} slots to Deep Space at once">
                    🚀 ALL (${availableSlots})
                  </button>
                ` : ''}
              </div>
              <div style="font-size:0.7rem; color:var(--color-success); text-align:center; font-weight:700;">${pgtDeepStr} PGT (±20%) | ${ironDeep} Iron | High Titanium & Quantum Ore</div>
            </div>

            <!-- Odyssey -->
            <div style="display:flex; flex-direction:column; gap:0.25rem; grid-column: span 2;">
              <div style="display:flex; gap:0.35rem; width:100%;">
                <button class="btn-primary" onclick="startOfflineExpedition('odyssey', ${selectedBatch})" style="background: linear-gradient(135deg, #ffaa00, #00f0ff, #ff00ff); color: #fff; font-weight: 800; padding: 0.6rem 0.75rem; font-size:0.85rem; flex: 1; border: 1px solid #ffea00; box-shadow: 0 0 10px rgba(255,170,0,0.3);">
                  🌌 7-Day Deep-Space Odyssey (${tOdyssey})${selectedBatch > 1 ? ` x${selectedBatch}` : ''}
                </button>
                ${availableSlots > 1 ? `
                  <button class="btn-secondary" onclick="startOfflineExpedition('odyssey', ${availableSlots})" style="background: rgba(255, 234, 0, 0.2); border: 1px solid #ffea00; color: #ffea00; font-weight: 800; padding: 0.6rem 0.75rem; font-size:0.78rem; white-space:nowrap; border-radius:4px; cursor:pointer;" title="Launch all ${availableSlots} slots to Galactic Odyssey at once">
                    🚀 ALL (${availableSlots})
                  </button>
                ` : ''}
              </div>
              <div style="font-size:0.7rem; color:#ffea00; text-align:center; font-weight:700;">${pgtOdysseyStr} PGT (±20%) | ${ironOdyssey} Iron | Massive Titanium & Quantum Ore</div>
            </div>
          </div>
        </div>
      `;
    }

    // Render Mission Outcome History Feed
    const logs = this.state.missionLogs || [];
    let logsHtml = '';
    if (logs.length === 0) {
      logsHtml = `<div style="font-size:0.75rem; color:var(--text-dim); text-align:center; padding:0.6rem 0;">No completed space missions logged yet. Launch an expedition above!</div>`;
    } else {
      logs.forEach(log => {
        const critBadge = log.isCritical ? `<span style="background: rgba(255, 0, 85, 0.2); color: #ff0055; border: 1px solid #ff0055; padding: 0.1rem 0.4rem; border-radius: 4px; font-size: 0.65rem; font-weight: 800; margin-left: 0.3rem;">💥 3x CRITICAL</span>` : '';

        const logShipMult = log.starshipMult !== undefined ? Number(log.starshipMult) : (shipInfo.mult || 1.0);
        const rawRarity = log.starshipRarity ? String(log.starshipRarity).trim() : (shipInfo.rarity || 'Ship');
        const logShipRarity = rawRarity ? (rawRarity.charAt(0).toUpperCase() + rawRarity.slice(1).toLowerCase()) : 'Ship';
        const logS2Mult = log.s2RelicMult !== undefined ? Number(log.s2RelicMult) : (s2Info.unlocked ? 1.5 : 1.0);

        const shipBadge = logShipMult > 1.0
          ? `<span style="background: rgba(0, 240, 255, 0.12); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.5); padding: 0.1rem 0.4rem; border-radius: 4px; font-size: 0.65rem; font-weight: 800; margin-left: 0.3rem;" title="${logShipRarity} Starship NFT Multiplier (${logShipMult}x PGT)">🛸 ${logShipMult}x ${logShipRarity}</span>`
          : '';
        const s2Badge = logS2Mult > 1.0
          ? `<span style="background: rgba(0, 255, 136, 0.14); color: #00ff88; border: 1px solid rgba(0, 255, 136, 0.5); padding: 0.1rem 0.4rem; border-radius: 4px; font-size: 0.65rem; font-weight: 800; margin-left: 0.3rem;" title="Serie 2 Relics Complete — ${logS2Mult}x Ore &amp; PGT Multiplier">🚀 ${logS2Mult}x S2 Relics</span>`
          : '';

        const pgtNum = Number(log.earnedPgt || 0);
        const pgtStr = pgtNum > 0 ? `<span style="color: var(--color-warning); font-weight: 700;">+${pgtNum.toFixed(2)} PGT</span>` : '';
        const ironStr = log.earnedIron > 0 ? `<span style="color: #cbd5e1;">+${log.earnedIron} Iron</span>` : '';
        const titStr = log.earnedTit > 0 ? `<span style="color: #38bdf8;">+${log.earnedTit} Tit</span>` : '';
        const quantStr = log.earnedQuant > 0 ? `<span style="color: #ff00ff;">+${log.earnedQuant} Quant</span>` : '';
        const pgtOreStr = log.earnedPgtOre > 0 ? `<span style="color: #ffd700; font-weight: 700;">+${log.earnedPgtOre} PGT Ore</span>` : '';

        logsHtml += `
          <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-glass); border-radius: 6px; padding: 0.5rem 0.75rem; font-size: 0.75rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.4rem;">
            <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 0.25rem;">
              <span style="color: #fff; font-weight: 700;">🛸 ${log.name}</span>
              <span style="color: var(--text-dim); margin-left: 0.2rem; font-size: 0.7rem;">${log.time}</span>
              ${critBadge}${shipBadge}${s2Badge}
            </div>
            <div style="display: flex; gap: 0.5rem; align-items: center; font-size: 0.72rem; flex-wrap: wrap;">
              ${pgtStr} ${ironStr} ${titStr} ${quantStr} ${pgtOreStr}
            </div>
          </div>
        `;
      });
    }

    html += `
      <div style="width:100%; border-top: 1px solid var(--border-glass); padding-top: 0.75rem; margin-top: 0.75rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
          <h5 style="color: var(--color-accent); margin: 0; font-size: 0.85rem; font-weight: 800; display: flex; align-items: center; gap: 0.4rem;">
            📜 Mission Outcome History <span style="font-size: 0.7rem; color: var(--text-dim); font-weight: normal;">(Last 20 Missions)</span>
          </h5>
          ${logs.length > 0 ? `<button onclick="window.clearMissionLogs()" style="background: transparent; border: none; color: var(--text-dim); font-size: 0.7rem; cursor: pointer; text-decoration: underline;">Clear History</button>` : ''}
        </div>
        <div id="mission-outcome-history-scroll" style="max-height: 180px; overflow-y: auto; display: flex; flex-direction: column; gap: 0.4rem; padding-right: 0.25rem;">
          ${logsHtml}
        </div>
      </div>
    `;

    statusContainer.innerHTML = html;

    // Restore scroll position after DOM re-render
    if (prevScrollTop > 0) {
      const newLogsScroll = document.getElementById('mission-outcome-history-scroll');
      if (newLogsScroll) newLogsScroll.scrollTop = prevScrollTop;
    }
  }

  formatExpeditionDuration(baseMs) {
    const speedMult = 1 + ((this.state.warpLevel - 1) * 0.05);
    const ms = Math.round(baseMs / speedMult);
    const totalSecs = Math.ceil(ms / 1000);
    const days = Math.floor(totalSecs / 86400);
    const hrs = Math.floor((totalSecs % 86400) / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);

    if (days >= 1) {
      return `${days}d ${hrs}h`;
    } else if (hrs >= 1) {
      return `${hrs}h ${mins}m`;
    } else {
      return `${mins}m`;
    }
  }

  setExpeditionBatchCount(count) {
    this._selectedExpeditionBatch = Math.max(1, parseInt(count, 10) || 1);
    this.updateUI();
  }

}

const descriptors = Object.getOwnPropertyDescriptors(EngineCanvasRendererMixin.prototype);
delete descriptors.constructor;
export const engineCanvasRendererMethods = descriptors;
