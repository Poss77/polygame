// Auto-extracted from src/js/features/polyspace-galaxy.js (L11292-L13297)
class GalaxyRenderer3DMixin {
  // --------------------------------------------------------------------------
  // 5. 3D PERSPECTIVE RENDERER + 360° SPHERICAL MINI-RADAR SCOPE
  // --------------------------------------------------------------------------
  renderCombat3D() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const shakeAmt = this.screenShake || 0;
    const shakeX = shakeAmt > 0.2 ? (Math.random() - 0.5) * shakeAmt * 2 : 0;
    const shakeY = shakeAmt > 0.2 ? (Math.random() - 0.5) * shakeAmt * 2 : 0;
    const cx = w / 2 + shakeX;
    const cy = h / 2 + shakeY;
    const fov = (this.player3D && this.player3D.evadeTimer > 0) ? 515 : 560; // Dynamic FOV stretch during Barrel Roll!

    // Sector-Themed Deep Space Backdrop
    const th = this.sectorTheme || { bgTop: '#02050d', bgBot: '#02050d', nebulaColor: 'rgba(0,240,255,0.06)', dustColor: 'rgba(0, 240, 255, 0.45)' };
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, th.bgTop);
    bgGrad.addColorStop(1, th.bgBot);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);
    const nebGrad = ctx.createRadialGradient(w * 0.65, h * 0.3, 20, w * 0.65, h * 0.3, Math.max(w, h) * 0.65);
    nebGrad.addColorStop(0, th.nebulaColor);
    nebGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = nebGrad;
    ctx.fillRect(0, 0, w, h);

    // 1. Render 3D Space Dust Streaks (gives true 6-DOF speed & turning sensation)
    ctx.strokeStyle = th.dustColor;
    ctx.lineWidth = 1.3;
    for (const d of this.spaceDust3D) {
      const loc = this.worldToShipLocal(d);
      if (loc.z > 20 && loc.z < 1500) {
        const scale = fov / loc.z;
        const sx = cx + loc.x * scale;
        const sy = cy - loc.y * scale;
        const prevScale = fov / (loc.z + 35);
        const px = cx + loc.x * prevScale;
        const py = cy - loc.y * prevScale;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
    }

    // 2. Render 3D Lasers
    for (const l of this.lasers3D) {
      const loc = this.worldToShipLocal(l.pos);
      if (loc.z > 15) {
        const scale = fov / loc.z;
        const sx = cx + loc.x * scale;
        const sy = cy - loc.y * scale;
        const tailWorld = {
          x: l.pos.x - l.vel.x * 0.035,
          y: l.pos.y - l.vel.y * 0.035,
          z: l.pos.z - l.vel.z * 0.035
        };
        const tailLoc = this.worldToShipLocal(tailWorld);
        if (tailLoc.z > 15) {
          const tScale = fov / tailLoc.z;
          ctx.strokeStyle = l.color;
          ctx.lineWidth = Math.max(1.5, Math.min(6, 1800 / loc.z));
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(cx + tailLoc.x * tScale, cy - tailLoc.y * tScale);
          ctx.stroke();
        }
      }
    }

    // 2b. Render Homing Missiles & Glowing Exhaust Ribbons in 3D Space
    for (const m of this.missiles3D) {
      if (m.trail.length > 1) {
        ctx.beginPath();
        let started = false;
        for (const tp of m.trail) {
          const tLoc = this.worldToShipLocal(tp);
          if (tLoc.z > 15) {
            const sc = fov / tLoc.z;
            const tx = cx + tLoc.x * sc;
            const ty = cy - tLoc.y * sc;
            if (!started) { ctx.moveTo(tx, ty); started = true; }
            else ctx.lineTo(tx, ty);
          }
        }
        if (started) {
          ctx.strokeStyle = 'rgba(255, 215, 0, 0.72)';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }
      const mLoc = this.worldToShipLocal(m.pos);
      if (mLoc.z > 15) {
        const sc = fov / mLoc.z;
        const mx = cx + mLoc.x * sc;
        const my = cy - mLoc.y * sc;
        const mr = Math.max(3.5, 16 * sc);
        const mg = ctx.createRadialGradient(mx, my, 1, mx, my, mr * 2.2);
        mg.addColorStop(0, '#ffffff');
        mg.addColorStop(0.4, '#ffd700');
        mg.addColorStop(1, 'rgba(255, 0, 85, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, mr * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2c. Render Destructible Sector Asteroids (3D-Shaded Cratered Boulders with Mineral Veins, Depth-Sorted)
    if (this.asteroids3D && this.asteroids3D.length > 0) {
      const visAsts = [];
      for (const ast of this.asteroids3D) {
        const loc = this.worldToShipLocal(ast.pos);
        if (loc.z > 30 && loc.z < 3000) {
          visAsts.push({ ast, loc });
        }
      }
      visAsts.sort((a, b) => b.loc.z - a.loc.z);

      for (const { ast, loc } of visAsts) {
        const sc = fov / loc.z;
        const sx = cx + loc.x * sc;
        const sy = cy - loc.y * sc;
        const rr = Math.max(5, ast.radius * sc);
        if (sx > -120 && sx < w + 120 && sy > -120 && sy < h + 120) {
          const verts = ast.verts || [1, 0.85, 1.05, 0.8, 1.02, 0.84, 0.96, 0.82, 1.04, 0.88, 0.94];
          const vLen = verts.length;

          ctx.save();
          ctx.translate(sx, sy);

          // Subtle atmospheric rim glow for crystal or ore-rich boulders
          if (ast.crystal || (ast.hasVeins && rr > 14)) {
            const rim = ctx.createRadialGradient(0, 0, rr * 0.55, 0, 0, rr * 1.38);
            rim.addColorStop(0, (ast.veinColor || '#38bdf8') + '26');
            rim.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = rim;
            ctx.beginPath();
            ctx.arc(0, 0, rr * 1.38, 0, Math.PI * 2);
            ctx.fill();
          }

          // Build sculpted jagged rock silhouette
          ctx.save();
          ctx.rotate(ast.rot);
          ctx.beginPath();
          for (let k = 0; k < vLen; k++) {
            const a = (Math.PI * 2 * k) / vLen;
            const jr = rr * verts[k];
            const vx = Math.cos(a) * jr;
            const vy = Math.sin(a) * jr;
            if (k === 0) ctx.moveTo(vx, vy);
            else ctx.lineTo(vx, vy);
          }
          ctx.closePath();

          // 3D directional lighting gradient (sunlit top-left to deep shadow bottom-right)
          const rockGrad = ctx.createRadialGradient(-rr * 0.34, -rr * 0.34, rr * 0.08, 0, 0, rr * 1.15);
          if (ast.crystal) {
            rockGrad.addColorStop(0, '#bae6fd');
            rockGrad.addColorStop(0.32, '#0284c7');
            rockGrad.addColorStop(0.72, '#1e3a5f');
            rockGrad.addColorStop(1, '#082032');
          } else {
            rockGrad.addColorStop(0, '#94a3b8');
            rockGrad.addColorStop(0.32, '#475569');
            rockGrad.addColorStop(0.72, '#1e293b');
            rockGrad.addColorStop(1, '#090d16');
          }
          ctx.fillStyle = rockGrad;
          ctx.fill();

          // Clip interior details (craters, mineral veins & fracture lines) cleanly inside the boulder
          ctx.save();
          ctx.clip();

          // Shaded impact craters with lit crescent rims
          if (rr > 10 && ast.craters) {
            for (const cr of ast.craters) {
              const crX = cr.x * rr;
              const crY = cr.y * rr;
              const crR = Math.max(2, cr.r * rr);
              ctx.fillStyle = ast.crystal ? 'rgba(8, 47, 73, 0.55)' : 'rgba(9, 13, 22, 0.62)';
              ctx.beginPath();
              ctx.arc(crX, crY, crR, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = ast.crystal ? 'rgba(186, 230, 253, 0.4)' : 'rgba(203, 213, 225, 0.28)';
              ctx.lineWidth = Math.max(0.8, 1.3 * sc);
              ctx.beginPath();
              ctx.arc(crX, crY, crR, Math.PI * 0.15, Math.PI * 1.15);
              ctx.stroke();
            }
          }

          // Glowing ore veins (brighten when damaged!)
          if (rr > 11 && ast.hasVeins) {
            const dmgRatio = 1 - Math.max(0, ast.hp / Math.max(1, ast.maxHp));
            ctx.strokeStyle = ast.veinColor || '#f59e0b';
            ctx.globalAlpha = 0.45 + dmgRatio * 0.5;
            ctx.lineWidth = Math.max(1.0, (1.4 + dmgRatio * 1.6) * sc);
            ctx.beginPath();
            ctx.moveTo(-rr * 0.42, -rr * 0.12);
            ctx.lineTo(-rr * 0.06, rr * 0.08);
            ctx.lineTo(rr * 0.36, -rr * 0.18);
            ctx.moveTo(-rr * 0.06, rr * 0.08);
            ctx.lineTo(rr * 0.16, rr * 0.42);
            ctx.stroke();
            ctx.globalAlpha = 1.0;
          }
          ctx.restore(); // end clip

          // Crisp sunlit rim stroke
          ctx.strokeStyle = ast.crystal ? 'rgba(125, 211, 252, 0.85)' : 'rgba(148, 163, 184, 0.62)';
          ctx.lineWidth = Math.max(1.1, 2.0 * sc);
          ctx.stroke();
          ctx.restore(); // end rotate

          // Compact HP bar when damaged
          if (ast.hp < ast.maxHp && rr > 12) {
            const bw = Math.min(54, Math.max(22, rr * 1.2));
            const pct = Math.max(0, ast.hp / Math.max(1, ast.maxHp));
            ctx.fillStyle = 'rgba(0,0,0,0.65)';
            ctx.fillRect(-bw / 2, -rr - 9, bw, 4);
            ctx.fillStyle = ast.veinColor || '#f59e0b';
            ctx.fillRect(-bw / 2, -rr - 9, bw * pct, 4);
          }

          ctx.restore();
        }
      }
    }

    // 2d. Render 3D Power-Up Orbs (Overcharge / Shield / Missile / Warp Slow)
    if (this.powerups3D && this.powerups3D.length > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 160);
      for (const pu of this.powerups3D) {
        const loc = this.worldToShipLocal(pu.pos);
        if (loc.z > 25 && loc.z < 2800) {
          const sc = fov / loc.z;
          const sx = cx + loc.x * sc;
          const sy = cy - loc.y * sc;
          const rr = Math.max(10, 34 * sc);
          ctx.save();
          ctx.translate(sx, sy);
          ctx.strokeStyle = pu.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, rr * (1.1 + pulse * 0.25), 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(4, 10, 24, 0.82)';
          ctx.beginPath();
          ctx.arc(0, 0, rr, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = `${Math.max(11, Math.round(rr * 1.15))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(pu.icon, 0, 1);
          ctx.fillStyle = pu.color;
          ctx.font = 'bold 9px monospace';
          ctx.fillText(pu.label, 0, rr + 11);
          ctx.restore();
        }
      }
    }

    // 2e. Render Incoming Enemy Homing Missiles (Red Lock-On Threat!)
    if (this.enemyMissiles3D && this.enemyMissiles3D.length > 0) {
      for (const em of this.enemyMissiles3D) {
        if (em.trail.length > 1) {
          ctx.beginPath();
          let started = false;
          for (const tp of em.trail) {
            const tLoc = this.worldToShipLocal(tp);
            if (tLoc.z > 15) {
              const sc = fov / tLoc.z;
              const tx = cx + tLoc.x * sc;
              const ty = cy - tLoc.y * sc;
              if (!started) { ctx.moveTo(tx, ty); started = true; }
              else ctx.lineTo(tx, ty);
            }
          }
          if (started) {
            ctx.strokeStyle = 'rgba(255, 0, 85, 0.85)';
            ctx.lineWidth = 3.2;
            ctx.stroke();
          }
        }
        const mLoc = this.worldToShipLocal(em.pos);
        if (mLoc.z > 15) {
          const sc = fov / mLoc.z;
          const mx = cx + mLoc.x * sc;
          const my = cy - mLoc.y * sc;
          const mr = Math.max(5, 22 * sc);
          const mg = ctx.createRadialGradient(mx, my, 1, mx, my, mr * 2.4);
          mg.addColorStop(0, '#ffffff');
          mg.addColorStop(0.35, '#ff0055');
          mg.addColorStop(1, 'rgba(255, 0, 85, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(mx, my, mr * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 3. Sort & Render 3D Enemy Starfighters + Off-Screen Directional Arrows
    const nowMs = performance.now();
    const lockTarget = this.getMissileLockTarget();
    const missileReady = this.lastMissileTime === 0 || (nowMs - this.lastMissileTime >= this.missileCooldownMs);
    const sortedEnemies = this.enemies3D.map(e => ({
      enemy: e,
      local: this.worldToShipLocal(e.pos)
    })).sort((a, b) => b.local.z - a.local.z);

    for (const item of sortedEnemies) {
      const e = item.enemy;
      const loc = item.local;
      const dist = Math.hypot(loc.x, loc.y, loc.z);

      if (loc.z > 30) {
        const scale = fov / loc.z;
        const sx = cx + loc.x * scale;
        const sy = cy - loc.y * scale;
        const projRadius = Math.max(8, e.radius * scale);

        // Check if visible inside viewport
        if (sx > -90 && sx < w + 90 && sy > -90 && sy < h + 90) {
          // True 3D Projected Faceted Polyhedron Enemy Starship (oriented along its real 3D velocity!)
          this.renderEnemyMesh3D(ctx, e, (pt) => this.worldToShipLocal(pt), fov, cx, cy, nowMs);

          // Shielded Cruiser / Boss Energy Shield Bubble
          if (e.enemyShield > 0 && e.maxEnemyShield > 0) {
            ctx.save();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
            ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(sx, sy, projRadius * 1.25, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }

          // Weekly Rift Mothership 30s 3D Invulnerability Shield Dome
          if (e.isRiftCarrier && e.invulnerableUntil && nowMs < e.invulnerableUntil) {
            const remSec = Math.max(1, Math.ceil((e.invulnerableUntil - nowMs) / 1000));
            const domeR = projRadius * 1.48;
            const spin = nowMs * 0.0012;
            ctx.save();
            const domeGrad = ctx.createRadialGradient(sx, sy, domeR * 0.18, sx, sy, domeR);
            domeGrad.addColorStop(0, 'rgba(168, 85, 247, 0.34)');
            domeGrad.addColorStop(0.65, 'rgba(56, 189, 248, 0.12)');
            domeGrad.addColorStop(1, 'rgba(168, 85, 247, 0.02)');
            ctx.fillStyle = domeGrad;
            ctx.beginPath();
            ctx.arc(sx, sy, domeR, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = 'rgba(192, 132, 252, 0.92)';
            ctx.lineWidth = 2.4;
            ctx.setLineDash([9, 6]);
            ctx.beginPath();
            ctx.arc(sx, sy, domeR, spin, spin + Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.strokeStyle = 'rgba(103, 232, 249, 0.55)';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.ellipse(sx, sy, domeR * 0.98, domeR * 0.38, spin * 0.5, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(sx, sy, domeR * 0.42, domeR * 0.98, -spin * 0.4, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = '#f0abfc';
            ctx.font = '900 10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`🛡️ RIFT SHIELD ${remSec}s`, sx, sy - domeR - 18);
            ctx.restore();
          }

          // Sniper Frigate Red Lock-On Telegraph Beam
          if (e.archetype === 'sniper' && (e.sniperCharge || 0) > 0.15) {
            const chargePct = Math.min(1, e.sniperCharge / 1.35);
            ctx.save();
            ctx.strokeStyle = `rgba(255, 45, 120, ${0.25 + chargePct * 0.7})`;
            ctx.lineWidth = 1 + chargePct * 2.5;
            ctx.setLineDash([8, 6]);
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(cx, cy + 40);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }

          // Command Boss Telegraphed Plasma Nova Charge Ring
          if (e.isBoss && (e.bossNovaCharge || 0) > 0) {
            const nPct = Math.min(1, e.bossNovaCharge / 1.7);
            const pulseR = projRadius * (1.75 - nPct * 0.55);
            ctx.save();
            ctx.strokeStyle = `rgba(255, 215, 0, ${0.45 + nPct * 0.55})`;
            ctx.lineWidth = 2 + nPct * 3.5;
            ctx.setLineDash([7, 5]);
            ctx.beginPath();
            ctx.arc(sx, sy, pulseR, nowMs * 0.004, nowMs * 0.004 + Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = '#ffd700';
            ctx.font = '900 10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`⚡ NOVA ${Math.round(nPct * 100)}%`, sx, sy + projRadius + 24);
            ctx.restore();
          }

          ctx.save();
          ctx.translate(sx, sy);

          // Tactical Target Lock Bracket, Animated Missile Lock-On Diamond & HP Bar
          const bSize = Math.max(16, projRadius + 10);
          const isLocked = lockTarget && lockTarget.id === e.id;
          if (isLocked) {
            ctx.save();
            ctx.rotate(nowMs * (missileReady ? 0.0025 : 0.001));
            const dSize = bSize + (missileReady ? 7 + Math.sin(nowMs * 0.01) * 2.5 : 4);
            ctx.strokeStyle = missileReady ? '#ffd700' : 'rgba(251, 146, 60, 0.75)';
            ctx.lineWidth = missileReady ? 2.2 : 1.3;
            ctx.beginPath();
            ctx.moveTo(0, -dSize);
            ctx.lineTo(dSize, 0);
            ctx.lineTo(0, dSize);
            ctx.lineTo(-dSize, 0);
            ctx.closePath();
            ctx.stroke();
            ctx.restore();

            ctx.fillStyle = missileReady ? '#ffd700' : '#fb923c';
            ctx.font = '900 9px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(missileReady ? '🔒 MISSILE LOCK' : '⏳ LOCKED', 0, bSize + 13);
          }
          ctx.strokeStyle = isLocked && missileReady ? '#ffd700' : 'rgba(0, 240, 255, 0.55)';
          ctx.lineWidth = isLocked && missileReady ? 1.8 : 1.1;
          // Corner brackets instead of plain box
          const corner = Math.max(5, bSize * 0.32);
          ctx.beginPath();
          ctx.moveTo(-bSize, -bSize + corner); ctx.lineTo(-bSize, -bSize); ctx.lineTo(-bSize + corner, -bSize);
          ctx.moveTo(bSize - corner, -bSize); ctx.lineTo(bSize, -bSize); ctx.lineTo(bSize, -bSize + corner);
          ctx.moveTo(bSize, bSize - corner); ctx.lineTo(bSize, bSize); ctx.lineTo(bSize - corner, bSize);
          ctx.moveTo(-bSize + corner, bSize); ctx.lineTo(-bSize, bSize); ctx.lineTo(-bSize, bSize - corner);
          ctx.stroke();

          // Pulsing Gold Auto-Lock Diamond when Missile is Ready
          if (isLocked && missileReady) {
            const lockPulse = 1 + 0.1 * Math.sin(nowMs / 130);
            const dR = (bSize + 6) * lockPulse;
            ctx.save();
            ctx.rotate(Math.PI / 4);
            ctx.strokeStyle = 'rgba(255, 215, 0, 0.85)';
            ctx.lineWidth = 1.4;
            ctx.strokeRect(-dR * 0.7, -dR * 0.7, dR * 1.4, dR * 1.4);
            ctx.restore();

            ctx.fillStyle = '#ffd700';
            ctx.font = 'bold 9px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('🎯 MISSILE LOCK [SPACE]', 0, -bSize - 17);
          }

          // HP Bar above enemy
          const hpW = Math.max(36, bSize * 1.8);
          const hpPct = Math.max(0, e.hp / e.maxHp);
          ctx.fillStyle = 'rgba(0,0,0,0.75)';
          ctx.fillRect(-hpW / 2, -bSize - 11, hpW, 5);
          ctx.fillStyle = e.isBoss ? '#c084fc' : '#00ff88';
          ctx.fillRect(-hpW / 2, -bSize - 11, hpW * hpPct, 5);

          ctx.restore();
          continue;
        }
      }

      // Off-Screen Enemy Indicator Arrow around circular HUD perimeter
      const dirAngle = Math.atan2(-loc.y, loc.x);
      const indicatorR = Math.min(w, h) * 0.36;
      const ix = cx + Math.cos(dirAngle) * indicatorR;
      const iy = cy + Math.sin(dirAngle) * indicatorR;

      if (e.isRiftCarrier || e.isBoss) {
        const isShieldedRift = !!(e.isRiftCarrier && e.invulnerableUntil && nowMs < e.invulnerableUntil);
        const arrowColor = e.isRiftCarrier ? '#e879f9' : '#ffd700';
        ctx.save();
        ctx.translate(ix, iy);
        ctx.rotate(dirAngle);
        ctx.shadowColor = arrowColor;
        ctx.shadowBlur = 10;
        ctx.fillStyle = arrowColor;
        ctx.beginPath();
        ctx.moveTo(19, 0);
        ctx.lineTo(-10, -10);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-10, 10);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-4, -4.5);
        ctx.lineTo(-4, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        const remSec = isShieldedRift ? Math.max(1, Math.ceil((e.invulnerableUntil - nowMs) / 1000)) : 0;
        const distTag = isShieldedRift ? `🛡️${remSec}s` : `🛸${(dist / 1000).toFixed(1)}k`;
        const tx = cx + Math.cos(dirAngle) * (indicatorR - 24);
        const ty = cy + Math.sin(dirAngle) * (indicatorR - 24);
        ctx.save();
        ctx.fillStyle = arrowColor;
        ctx.font = '900 9px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(distTag, tx, ty);
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(ix, iy);
        ctx.rotate(dirAngle);
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(-8, -7);
        ctx.lineTo(-8, 7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // 4. Render 3D Explosions
    for (const ex of this.explosions3D) {
      const loc = this.worldToShipLocal(ex.pos);
      if (loc.z > 15) {
        const scale = fov / loc.z;
        const sx = cx + loc.x * scale;
        const sy = cy - loc.y * scale;
        ctx.fillStyle = ex.color;
        ctx.globalAlpha = Math.max(0, ex.life);
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(2, 16 * scale), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1.0;

    // 4b. Render Floating 3D Damage / Crit / Kill Popups
    if (this.damagePopups3D && this.damagePopups3D.length > 0) {
      ctx.save();
      ctx.textAlign = 'center';
      for (const dp of this.damagePopups3D) {
        const loc = this.worldToShipLocal(dp.pos);
        if (loc.z > 20 && loc.z < 3400) {
          const scale = fov / loc.z;
          const sx = cx + loc.x * scale;
          const sy = cy - loc.y * scale;
          ctx.globalAlpha = Math.max(0, Math.min(1, dp.life / dp.maxLife));
          ctx.font = dp.isBig ? '900 15px monospace' : '800 12px monospace';
          ctx.fillStyle = '#000';
          ctx.fillText(dp.text, sx + 1, sy + 1);
          ctx.fillStyle = dp.color;
          ctx.fillText(dp.text, sx, sy);
        }
      }
      ctx.restore();
    }

    // 5. Render Player 3D Starfighter in Foreground (Positioned cleanly above the 3D Mini-Radar)
    this.renderPlayer3DShip(cx, Math.max(cy + 40, h - 208));

    // 5b. Active Power-Up Vignette & Incoming Enemy Missile Lock Alert
    if ((this.warpSlowTimer || 0) > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.lineWidth = 14;
      ctx.strokeRect(0, 0, w, h);
      ctx.restore();
    }
    if ((this.overchargeTimer || 0) > 0 || (this.warpSlowTimer || 0) > 0) {
      const pills = [];
      if (this.overchargeTimer > 0) pills.push(`⚡ OVERCHARGE ${this.overchargeTimer.toFixed(1)}s`);
      if (this.warpSlowTimer > 0) pills.push(`⏱️ WARP SLOW ${this.warpSlowTimer.toFixed(1)}s`);
      ctx.save();
      ctx.font = '900 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(4, 10, 24, 0.78)';
      ctx.fillRect(cx - 140, 62, 280, 22);
      ctx.fillStyle = '#ffd700';
      ctx.fillText(pills.join('  •  '), cx, 77);
      ctx.restore();
    }
    if (this.enemyMissiles3D && this.enemyMissiles3D.length > 0) {
      const blink = Math.floor(nowMs / 160) % 2 === 0;
      ctx.save();
      ctx.fillStyle = blink ? 'rgba(255, 0, 85, 0.88)' : 'rgba(136, 19, 55, 0.85)';
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 2;
      const bw = Math.min(390, w - 24);
      ctx.fillRect(cx - bw / 2, 92, bw, 28);
      ctx.strokeRect(cx - bw / 2, 92, bw, 28);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`🚨 MISSILE LOCK (${this.enemyMissiles3D.length}) — ROLL [SHIFT / 🌀] TO EVADE!`, cx, 110);
      ctx.restore();
    }

    // 6. Render Center Aiming Crosshair, Hitmarker Flash & Mouse Vector Guide
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp Arcade Hitmarker (×) on Laser / Missile / Kill Impact
    if (this.hitmarker) {
      const hmAge = nowMs - this.hitmarker.time;
      if (hmAge < 190) {
        const alpha = 1 - (hmAge / 190);
        const hmX = (!this.isTouchDevice && !this.useKeyboardSteer) ? this.mouseX : cx;
        const hmY = (!this.isTouchDevice && !this.useKeyboardSteer) ? this.mouseY : cy;
        const inner = this.hitmarker.isKill ? 9 : 6;
        const outer = this.hitmarker.isKill ? 20 : (this.hitmarker.isCrit ? 16 : 13);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = this.hitmarker.isKill ? '#00ff88' : (this.hitmarker.isCrit ? '#ffd700' : '#ffffff');
        ctx.lineWidth = this.hitmarker.isKill || this.hitmarker.isCrit ? 2.6 : 1.8;
        ctx.beginPath();
        ctx.moveTo(hmX - outer, hmY - outer); ctx.lineTo(hmX - inner, hmY - inner);
        ctx.moveTo(hmX + outer, hmY - outer); ctx.lineTo(hmX + inner, hmY - inner);
        ctx.moveTo(hmX - outer, hmY + outer); ctx.lineTo(hmX - inner, hmY + inner);
        ctx.moveTo(hmX + outer, hmY + outer); ctx.lineTo(hmX + inner, hmY + inner);
        ctx.stroke();
        ctx.restore();
      } else {
        this.hitmarker = null;
      }
    }

    if (!this.isTouchDevice && !this.useKeyboardSteer) {
      ctx.strokeStyle = '#00ff88';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(this.mouseX, this.mouseY, 12, 0, Math.PI * 2);
      ctx.moveTo(this.mouseX - 18, this.mouseY);
      ctx.lineTo(this.mouseX + 18, this.mouseY);
      ctx.moveTo(this.mouseX, this.mouseY - 18);
      ctx.lineTo(this.mouseX, this.mouseY + 18);
      ctx.stroke();
    }

    // 7. Render 360° 3D Tactical Combat Mini-Radar Scope (Bottom-Center, below Player Ship)
    this.render3DCombatMiniRadar(cx, h - 72);

    // 8. Render Picture-in-Picture Missile-Cam Viewport (Top-Right when missile active or just impacted)
    this.renderMissileCamPiP(w, h, nowMs);

    // 9. Render Floating Virtual Flight Stick on Mobile Touch
    if (this.touchStick && this.touchStick.active) {
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
      ctx.fillStyle = 'rgba(0, 240, 255, 0.08)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.touchStick.originX, this.touchStick.originY, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(0, 240, 255, 0.72)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.touchStick.curX, this.touchStick.curY, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 10. Cockpit Damage Vignette Flash (Red on Direct Hull / Collision Hit, Cyan on Shield Hit)
    if ((this.hullHitFlash || 0) > 0.01) {
      ctx.save();
      const grad = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.25, cx, cy, Math.max(w, h) * 0.72);
      grad.addColorStop(0, 'rgba(255, 0, 50, 0)');
      grad.addColorStop(1, `rgba(255, 20, 40, ${Math.min(0.62, this.hullHitFlash)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    } else if ((this.shieldHitFlash || 0) > 0.01) {
      ctx.save();
      const grad = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.35, cx, cy, Math.max(w, h) * 0.75);
      grad.addColorStop(0, 'rgba(0, 240, 255, 0)');
      grad.addColorStop(1, `rgba(0, 220, 255, ${Math.min(0.32, this.shieldHitFlash)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  // True 3D Projected Faceted Polyhedron Enemy Starships (Oriented Along Real 3D Flight Vector)
  renderEnemyMesh3D(ctx, e, toCamLocal, fov, cx, cy, nowMs) {
    // Build enemy's local 3D orientation basis (eFwd along its velocity)
    const eFwd = this.vecNorm(e.vel.x || e.vel.y || e.vel.z ? e.vel : { x: 0, y: 0, z: -1 });
    const refUp = Math.abs(eFwd.y) > 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
    const eRight = this.vecNorm(this.vecCross(eFwd, refUp));
    const eUp = this.vecNorm(this.vecCross(eRight, eFwd));

    const s = e.radius;
    const toWorld = (lx, ly, lz) => ({
      x: e.pos.x + eRight.x * lx * s + eUp.x * ly * s + eFwd.x * lz * s,
      y: e.pos.y + eRight.y * lx * s + eUp.y * ly * s + eFwd.y * lz * s,
      z: e.pos.z + eRight.z * lx * s + eUp.z * ly * s + eFwd.z * lz * s
    });

    let verts = [];
    let faces = []; // [i0, i1, i2, fillColor, strokeColor]

    if (e.isSingularityBoss) {
      // SYSTEM #50 FINAL BOSS: Colossal Imperial Singularity Leviathan Mothership
      verts = [
        [0, 0.04, 1.55],     // 0: central singularity prow
        [0.62, 0.16, 1.38],  // 1: starboard plasma mandible tip
        [-0.62, 0.16, 1.38], // 2: port plasma mandible tip
        [0.48, 0.34, 0.45],  // 3: starboard upper citadel hull
        [-0.48, 0.34, 0.45], // 4: port upper citadel hull
        [0.48, -0.30, 0.45], // 5: starboard lower hull
        [-0.48, -0.30, 0.45],// 6: port lower hull
        [1.95, 0.10, -0.15], // 7: colossal starboard crescent wingtip
        [-1.95, 0.10, -0.15],// 8: colossal port crescent wingtip
        [1.28, 0.28, -0.78], // 9: starboard rear wing barb
        [-1.28, 0.28, -0.78],// 10: port rear wing barb
        [0, 0.78, -0.15],    // 11: imperial crown spire apex
        [0, -0.62, -0.18],   // 12: lower singularity keel
        [0.68, 0.26, -1.28], // 13: stern starboard upper
        [-0.68, 0.26, -1.28],// 14: stern port upper
        [0.68, -0.24, -1.28],// 15: stern starboard lower
        [-0.68, -0.24, -1.28],// 16: stern port lower
        [1.15, 0.0, 0.55],   // 17: starboard forward wing shoulder
        [-1.15, 0.0, 0.55]   // 18: port forward wing shoulder
      ];
      faces = [
        // Twin Forward Mandibles & Prow
        [0, 1, 3, '#3b0764', '#ffd700'],
        [0, 4, 2, '#3b0764', '#ffd700'],
        [0, 3, 4, '#581c87', '#00f0ff'],
        [0, 6, 5, '#1e0538', '#c084fc'],
        [0, 5, 1, '#2e1065', '#ffd700'],
        [0, 2, 6, '#2e1065', '#ffd700'],
        [1, 17, 3, '#4c1d95', '#ffd700'],
        [2, 4, 18, '#4c1d95', '#ffd700'],
        // Imperial Crown Spire
        [3, 11, 4, '#6b21a8', '#ffd700'],
        [3, 13, 11, '#3b0764', '#e879f9'],
        [4, 11, 14, '#3b0764', '#e879f9'],
        [11, 13, 14, '#581c87', '#ffd700'],
        // Colossal Starboard Crescent Wing
        [3, 17, 7, '#1e1b4b', '#00f0ff'],
        [3, 7, 9, '#312e81', '#ffd700'],
        [3, 9, 13, '#2e1065', '#c084fc'],
        [5, 7, 17, '#0f172a', '#00f0ff'],
        [5, 9, 7, '#17153b', '#a855f7'],
        [5, 15, 9, '#0f172a', '#c084fc'],
        // Colossal Port Crescent Wing
        [4, 8, 18, '#1e1b4b', '#00f0ff'],
        [4, 10, 8, '#312e81', '#ffd700'],
        [4, 14, 10, '#2e1065', '#c084fc'],
        [6, 18, 8, '#0f172a', '#00f0ff'],
        [6, 8, 10, '#17153b', '#a855f7'],
        [6, 10, 16, '#0f172a', '#c084fc'],
        // Ventral Keel & Armored Belly
        [5, 6, 12, '#140b2d', '#a855f7'],
        [5, 12, 15, '#090d1f', '#c084fc'],
        [6, 16, 12, '#090d1f', '#c084fc'],
        [12, 16, 15, '#1e0538', '#ffd700'],
        // Radiant Stern Reactor Bay
        [13, 15, 16, '#ffd700', '#00f0ff'],
        [13, 16, 14, '#e879f9', '#ffd700']
      ];
    } else if (e.isBoss && e.bossType === 'carrier') {
      // ASTEROID BELT BOSS: Heavy Armored Twin-Bay Carrier Mothership (28 triangles)
      verts = [
        [0.62, 0.24, 1.42],   // 0: bow starboard upper prow
        [-0.62, 0.24, 1.42],  // 1: bow port upper prow
        [0.62, -0.24, 1.38],  // 2: bow starboard lower prow
        [-0.62, -0.24, 1.38], // 3: bow port lower prow
        [1.72, 0.20, 0.42],   // 4: starboard flight deck front
        [-1.72, 0.20, 0.42],  // 5: port flight deck front
        [1.72, 0.20, -0.96],  // 6: starboard flight deck rear
        [-1.72, 0.20, -0.96], // 7: port flight deck rear
        [1.48, -0.28, 0.25],  // 8: starboard belly bay front
        [-1.48, -0.28, 0.25], // 9: port belly bay front
        [1.48, -0.28, -0.82], // 10: starboard belly bay rear
        [-1.48, -0.28, -0.82],// 11: port belly bay rear
        [0.36, 0.72, 0.08],   // 12: command tower front starboard
        [-0.36, 0.72, 0.08],  // 13: command tower front port
        [0.34, 0.78, -0.58],  // 14: command tower rear starboard
        [-0.34, 0.78, -0.58], // 15: command tower rear port
        [0, 1.05, -0.35],     // 16: dorsal sensor mast apex
        [0.72, 0.24, -1.32],  // 17: stern starboard upper
        [-0.72, 0.24, -1.32], // 18: stern port upper
        [0.72, -0.24, -1.32], // 19: stern starboard lower
        [-0.72, -0.24, -1.32] // 20: stern port lower
      ];
      faces = [
        [0, 1, 12, '#78350f', '#fbbf24'],
        [1, 13, 12, '#92400e', '#fde047'],
        [0, 2, 3, '#451a03', '#f59e0b'],
        [0, 3, 1, '#451a03', '#f59e0b'],
        [12, 13, 16, '#b45309', '#fde047'],
        [12, 16, 14, '#78350f', '#fbbf24'],
        [13, 15, 16, '#78350f', '#fbbf24'],
        [14, 16, 15, '#92400e', '#fde047'],
        [0, 4, 6, '#334155', '#fbbf24'],
        [0, 6, 17, '#1e293b', '#f59e0b'],
        [1, 7, 5, '#334155', '#fbbf24'],
        [1, 18, 7, '#1e293b', '#f59e0b'],
        [4, 8, 10, '#f59e0b', '#fde047'], // Glowing starboard drone hangar bay
        [4, 10, 6, '#fbbf24', '#fde047'],
        [5, 11, 9, '#f59e0b', '#fde047'], // Glowing port drone hangar bay
        [5, 7, 11, '#fbbf24', '#fde047'],
        [0, 2, 8, '#1c1917', '#f59e0b'],
        [0, 8, 4, '#292524', '#fbbf24'],
        [1, 9, 3, '#1c1917', '#f59e0b'],
        [1, 5, 9, '#292524', '#fbbf24'],
        [2, 10, 8, '#0f172a', '#f59e0b'],
        [3, 9, 11, '#0f172a', '#f59e0b'],
        [2, 19, 10, '#0f172a', '#f59e0b'],
        [3, 11, 20, '#0f172a', '#f59e0b'],
        [14, 17, 6, '#451a03', '#fbbf24'],
        [15, 7, 18, '#451a03', '#fbbf24'],
        [17, 19, 20, '#fbbf24', '#fde047'],
        [17, 20, 18, '#f59e0b', '#fde047']
      ];
    } else if (e.isBoss && e.bossType === 'twins') {
      // ION NEBULA BOSS: Razor Forward-Swept Twin Phantom Ace (24 triangles)
      const accent = e.color || '#e879f9';
      verts = [
        [0, 0, 1.62],         // 0: needle prow
        [0.32, 0.24, 0.55],   // 1: forward canopy right
        [-0.32, 0.24, 0.55],  // 2: forward canopy left
        [0.38, 0.30, -0.18],  // 3: rear canopy right
        [-0.38, 0.30, -0.18], // 4: rear canopy left
        [0, -0.24, 0.28],     // 5: forward ventral spine
        [0, -0.22, -0.68],    // 6: rear ventral keel
        [1.68, 0.10, 0.78],   // 7: forward-swept starboard blade tip
        [-1.68, 0.10, 0.78],  // 8: forward-swept port blade tip
        [1.08, 0.14, 0.08],   // 9: starboard inner blade elbow
        [-1.08, 0.14, 0.08],  // 10: port inner blade elbow
        [0.98, 0.04, -0.82],  // 11: starboard wing root
        [-0.98, 0.04, -0.82], // 12: port wing root
        [0.46, 0.68, -0.98],  // 13: starboard twin tail fin
        [-0.46, 0.68, -0.98], // 14: port twin tail fin
        [0, 0.04, -1.24]      // 15: central thruster core
      ];
      faces = [
        [0, 1, 2, '#6b21a8', accent],
        [1, 3, 4, '#7e22ce', '#ffffff'],
        [1, 4, 2, '#581c87', accent],
        [0, 5, 1, '#1e1b4b', accent],
        [0, 2, 5, '#1e1b4b', accent],
        [1, 9, 3, '#3b0764', accent],
        [2, 4, 10, '#3b0764', accent],
        [9, 7, 11, '#4c1d95', accent],
        [3, 9, 11, '#312e81', accent],
        [10, 12, 8, '#4c1d95', accent],
        [4, 12, 10, '#312e81', accent],
        [5, 11, 7, '#0f172a', accent],
        [5, 6, 11, '#020617', accent],
        [5, 8, 12, '#0f172a', accent],
        [5, 12, 6, '#020617', accent],
        [3, 11, 13, '#581c87', '#ffffff'],
        [4, 14, 12, '#581c87', '#ffffff'],
        [3, 13, 15, '#312e81', accent],
        [4, 15, 14, '#312e81', accent],
        [3, 15, 4, '#4c1d95', '#ffffff'],
        [13, 14, 15, accent, '#ffffff'],
        [6, 15, 11, '#1e1b4b', accent],
        [6, 12, 15, '#1e1b4b', accent],
        [6, 13, 14, '#3b0764', accent]
      ];
    } else if (e.isBoss && e.bossType === 'juggernaut') {
      // DEEP VOID RIFT BOSS: Octahedral Shielded Void Juggernaut Fortress (28 triangles)
      verts = [
        [0, 0, 1.45],         // 0: front core prism
        [0, 0, -1.45],        // 1: rear core prism
        [0, 1.05, 0.08],      // 2: top shield spire apex
        [0, -1.05, 0.08],     // 3: bottom shield spire apex
        [1.28, 0, 0.25],      // 4: starboard outer emitter wing
        [-1.28, 0, 0.25],     // 5: port outer emitter wing
        [0.62, 0.48, 0.58],   // 6: front upper-right armor bevel
        [-0.62, 0.48, 0.58],  // 7: front upper-left armor bevel
        [0.62, -0.48, 0.58],  // 8: front lower-right armor bevel
        [-0.62, -0.48, 0.58], // 9: front lower-left armor bevel
        [0.78, 0.62, -0.48],  // 10: rear upper-right armor plate
        [-0.78, 0.62, -0.48], // 11: rear upper-left armor plate
        [0.78, -0.62, -0.48], // 12: rear lower-right armor plate
        [-0.78, -0.62, -0.48] // 13: rear lower-left armor plate
      ];
      faces = [
        [0, 6, 7, '#06b6d4', '#cffafe'],
        [0, 8, 6, '#0891b2', '#22d3ee'],
        [0, 7, 9, '#0891b2', '#22d3ee'],
        [0, 9, 8, '#0c4a6e', '#38bdf8'],
        [6, 2, 7, '#0e7490', '#67e8f9'],
        [8, 9, 3, '#082f49', '#38bdf8'],
        [6, 4, 2, '#083344', '#00f0ff'],
        [7, 2, 5, '#083344', '#00f0ff'],
        [8, 3, 4, '#0c4a6e', '#38bdf8'],
        [9, 5, 3, '#0c4a6e', '#38bdf8'],
        [6, 8, 4, '#00f0ff', '#ffffff'],
        [7, 5, 9, '#00f0ff', '#ffffff'],
        [2, 10, 4, '#155e75', '#22d3ee'],
        [2, 5, 11, '#155e75', '#22d3ee'],
        [3, 4, 12, '#0f172a', '#00f0ff'],
        [3, 13, 5, '#0f172a', '#00f0ff'],
        [2, 11, 10, '#164e63', '#67e8f9'],
        [3, 12, 13, '#082f49', '#38bdf8'],
        [4, 10, 12, '#0284c7', '#bae6fd'],
        [5, 13, 11, '#0284c7', '#bae6fd'],
        [1, 10, 2, '#164e63', '#00f0ff'],
        [1, 2, 11, '#164e63', '#00f0ff'],
        [1, 4, 10, '#00f0ff', '#ffffff'],
        [1, 11, 5, '#00f0ff', '#ffffff'],
        [1, 12, 4, '#083344', '#38bdf8'],
        [1, 5, 13, '#083344', '#38bdf8'],
        [1, 3, 12, '#0c4a6e', '#00f0ff'],
        [1, 13, 3, '#0c4a6e', '#00f0ff']
      ];
    } else if (e.isBoss) {
      // SOLAR CORONA BOSS: Fiery Solar Siege Dreadnought (28 triangles)
      verts = [
        [0, 0.04, 1.48],      // 0: bow ram prow
        [0.44, 0.14, 1.32],   // 1: starboard solar artillery muzzle
        [-0.44, 0.14, 1.32],  // 2: port solar artillery muzzle
        [0.68, 0.28, 0.42],   // 3: front-right upper citadel
        [-0.68, 0.28, 0.42],  // 4: front-left upper citadel
        [0.68, -0.28, 0.42],  // 5: front-right lower hull
        [-0.68, -0.28, 0.42], // 6: front-left lower hull
        [1.62, 0.06, 0.05],   // 7: starboard solar wingtip front
        [-1.62, 0.06, 0.05],  // 8: port solar wingtip front
        [1.38, 0.06, -0.68],  // 9: starboard solar wingtip rear
        [-1.38, 0.06, -0.68], // 10: port solar wingtip rear
        [0, 0.68, -0.18],     // 11: upper command spire
        [0, -0.52, -0.22],    // 12: ventral reactor keel
        [0.62, 0.24, -1.22],  // 13: stern right upper
        [-0.62, 0.24, -1.22], // 14: stern left upper
        [0.62, -0.24, -1.22], // 15: stern right lower
        [-0.62, -0.24, -1.22] // 16: stern left lower
      ];
      faces = [
        [0, 1, 3, '#9a3412', '#fde047'],
        [0, 4, 2, '#9a3412', '#fde047'],
        [0, 3, 4, '#c2410c', '#fb923c'],
        [0, 6, 5, '#431407', '#f97316'],
        [0, 5, 1, '#7c2d12', '#fb923c'],
        [0, 2, 6, '#7c2d12', '#fb923c'],
        [1, 5, 3, '#ea580c', '#fde047'],
        [2, 4, 6, '#ea580c', '#fde047'],
        [3, 11, 4, '#ea580c', '#fde047'],
        [5, 6, 12, '#431407', '#f97316'],
        [3, 7, 9, '#7c2d12', '#fb923c'],
        [3, 9, 11, '#9a3412', '#fdba74'],
        [4, 10, 8, '#7c2d12', '#fb923c'],
        [4, 11, 10, '#9a3412', '#fdba74'],
        [3, 5, 7, '#431407', '#f97316'],
        [5, 9, 7, '#1c1917', '#f97316'],
        [4, 8, 6, '#431407', '#f97316'],
        [6, 8, 10, '#1c1917', '#f97316'],
        [11, 9, 13, '#7c2d12', '#fb923c'],
        [11, 14, 10, '#7c2d12', '#fb923c'],
        [11, 13, 14, '#ea580c', '#fde047'],
        [12, 15, 9, '#1c1917', '#f97316'],
        [12, 10, 16, '#1c1917', '#f97316'],
        [12, 5, 9, '#292524', '#fb923c'],
        [12, 10, 6, '#292524', '#fb923c'],
        [12, 16, 15, '#431407', '#fb923c'],
        [13, 15, 16, '#fde047', '#fb923c'],
        [13, 16, 14, '#fb923c', '#fde047']
      ];
    } else if (e.archetype === 'swarm') {
      // SWARM DRONE: High-Speed Split-Mandible Bio-Dart (18 triangles)
      const acc = e.color || '#34d399';
      verts = [
        [0.24, 0.04, 1.38],   // 0: starboard mandible tip
        [-0.24, 0.04, 1.38],  // 1: port mandible tip
        [0, 0.16, 0.72],      // 2: central nose bridge
        [0.34, 0.26, 0.15],   // 3: upper canopy right
        [-0.34, 0.26, 0.15],  // 4: upper canopy left
        [0, -0.22, 0.20],     // 5: ventral keel
        [1.32, 0.14, -0.22],  // 6: starboard swept blade tip
        [-1.32, 0.14, -0.22], // 7: port swept blade tip
        [0.72, -0.10, -0.78], // 8: starboard rear wing barb
        [-0.72, -0.10, -0.78],// 9: port rear wing barb
        [0, 0.52, -0.68],     // 10: dorsal razor fin
        [0, 0.02, -1.08]      // 11: glowing tail thruster
      ];
      faces = [
        [0, 2, 3, '#065f46', acc],
        [1, 4, 2, '#065f46', acc],
        [2, 4, 3, '#10b981', '#a7f3d0'],
        [0, 5, 2, '#022c22', acc],
        [1, 2, 5, '#022c22', acc],
        [0, 3, 6, '#0f172a', acc],
        [1, 7, 4, '#0f172a', acc],
        [3, 6, 8, '#1e293b', acc],
        [4, 9, 7, '#1e293b', acc],
        [5, 8, 6, '#020617', acc],
        [5, 7, 9, '#020617', acc],
        [3, 10, 4, '#047857', '#a7f3d0'],
        [3, 8, 10, '#0f172a', acc],
        [4, 10, 9, '#0f172a', acc],
        [10, 8, 11, acc, '#ffffff'],
        [10, 11, 9, acc, '#ffffff'],
        [5, 11, 8, '#022c22', acc],
        [5, 9, 11, '#022c22', acc]
      ];
    } else if (e.archetype === 'sniper') {
      // SNIPER FRIGATE: Long-Barrel Twin-Railgun Lance (24 triangles)
      verts = [
        [0.14, 0.06, 1.82],   // 0: starboard railgun muzzle
        [-0.14, 0.06, 1.82],  // 1: port railgun muzzle
        [0.18, -0.06, 1.52],  // 2: lower railgun barrel right
        [-0.18, -0.06, 1.52], // 3: lower railgun barrel left
        [0.36, 0.24, 0.42],   // 4: cockpit upper right
        [-0.36, 0.24, 0.42],  // 5: cockpit upper left
        [0.36, -0.22, 0.42],  // 6: hull lower right
        [-0.36, -0.22, 0.42], // 7: hull lower left
        [1.48, 0.04, -0.18],  // 8: starboard stabilizer vane tip
        [-1.48, 0.04, -0.18], // 9: port stabilizer vane tip
        [0.85, 0.22, -0.92],  // 10: starboard rear radiator
        [-0.85, 0.22, -0.92], // 11: port rear radiator
        [0, 0.56, -0.35],     // 12: targeting optic mast
        [0, -0.44, -0.35],    // 13: ventral capacitor keel
        [0.34, 0.06, -1.18],  // 14: stern thruster right
        [-0.34, 0.06, -1.18]  // 15: stern thruster left
      ];
      faces = [
        [0, 4, 5, '#881337', '#fda4af'],
        [0, 5, 1, '#9f1239', '#fda4af'],
        [0, 2, 6, '#4c0519', '#f43f5e'],
        [0, 6, 4, '#334155', '#f43f5e'],
        [1, 7, 3, '#4c0519', '#f43f5e'],
        [1, 5, 7, '#334155', '#f43f5e'],
        [2, 3, 7, '#0f172a', '#f43f5e'],
        [2, 7, 6, '#0f172a', '#f43f5e'],
        [4, 12, 5, '#be123c', '#fda4af'],
        [4, 8, 10, '#1e293b', '#f43f5e'],
        [6, 10, 8, '#0f172a', '#f43f5e'],
        [5, 11, 9, '#1e293b', '#f43f5e'],
        [7, 9, 11, '#0f172a', '#f43f5e'],
        [4, 10, 12, '#334155', '#fb7185'],
        [5, 12, 11, '#334155', '#fb7185'],
        [6, 13, 7, '#1e293b', '#f43f5e'],
        [6, 14, 13, '#0f172a', '#f43f5e'],
        [7, 13, 15, '#0f172a', '#f43f5e'],
        [12, 10, 14, '#4c0519', '#f43f5e'],
        [12, 15, 11, '#4c0519', '#f43f5e'],
        [12, 14, 15, '#f43f5e', '#fde047'],
        [13, 14, 15, '#881337', '#fda4af'],
        [10, 6, 14, '#1e293b', '#f43f5e'],
        [11, 15, 7, '#1e293b', '#f43f5e']
      ];
    } else if (e.archetype === 'shielded') {
      // SHIELD CRUISER: Broad Armored Hex-Pylon Aegis Cruiser (26 triangles)
      verts = [
        [0, 0.08, 1.38],      // 0: armored bow tip
        [0.54, 0.24, 0.72],   // 1: forward cheek right
        [-0.54, 0.24, 0.72],  // 2: forward cheek left
        [0.54, -0.24, 0.72],  // 3: lower cheek right
        [-0.54, -0.24, 0.72], // 4: lower cheek left
        [1.36, 0.14, 0.10],   // 5: starboard shield pylon front
        [-1.36, 0.14, 0.10],  // 6: port shield pylon front
        [1.24, 0.14, -0.78],  // 7: starboard shield pylon rear
        [-1.24, 0.14, -0.78], // 8: port shield pylon rear
        [0, 0.62, 0.05],      // 9: dorsal shield emitter dome
        [0, -0.50, 0.05],     // 10: ventral shield emitter keel
        [0.58, 0.26, -1.08],  // 11: stern upper right
        [-0.58, 0.26, -1.08], // 12: stern upper left
        [0.58, -0.24, -1.08], // 13: stern lower right
        [-0.58, -0.24, -1.08] // 14: stern lower left
      ];
      faces = [
        [0, 1, 2, '#0369a1', '#7dd3fc'],
        [0, 3, 1, '#0c4a6e', '#38bdf8'],
        [0, 2, 4, '#0c4a6e', '#38bdf8'],
        [0, 4, 3, '#082f49', '#38bdf8'],
        [1, 9, 2, '#0284c7', '#bae6fd'],
        [3, 4, 10, '#082f49', '#38bdf8'],
        [1, 5, 7, '#1e293b', '#38bdf8'],
        [1, 7, 9, '#0c4a6e', '#7dd3fc'],
        [2, 8, 6, '#1e293b', '#38bdf8'],
        [2, 9, 8, '#0c4a6e', '#7dd3fc'],
        [3, 7, 5, '#0f172a', '#38bdf8'],
        [3, 10, 7, '#082f49', '#0ea5e9'],
        [4, 6, 8, '#0f172a', '#38bdf8'],
        [4, 8, 10, '#082f49', '#0ea5e9'],
        [5, 1, 3, '#38bdf8', '#e0f2fe'],
        [6, 4, 2, '#38bdf8', '#e0f2fe'],
        [9, 7, 11, '#0369a1', '#7dd3fc'],
        [9, 12, 8, '#0369a1', '#7dd3fc'],
        [9, 11, 12, '#0284c7', '#bae6fd'],
        [10, 13, 7, '#0f172a', '#38bdf8'],
        [10, 8, 14, '#0f172a', '#38bdf8'],
        [10, 14, 13, '#082f49', '#38bdf8'],
        [7, 13, 11, '#1e293b', '#38bdf8'],
        [8, 12, 14, '#1e293b', '#38bdf8'],
        [11, 13, 14, '#38bdf8', '#ffffff'],
        [11, 14, 12, '#0ea5e9', '#bae6fd']
      ];
    } else if (e.archetype === 'missile') {
      // MISSILE GUNSHIP: Twin-Pod Armored Ordnance Platform (24 triangles)
      verts = [
        [0, 0.04, 1.32],      // 0: heavy nose prow
        [0.44, 0.28, 0.45],   // 1: cockpit right
        [-0.44, 0.28, 0.45],  // 2: cockpit left
        [0.44, -0.24, 0.45],  // 3: chin right
        [-0.44, -0.24, 0.45], // 4: chin left
        [1.18, 0.34, 0.55],   // 5: starboard missile pod front-top
        [-1.18, 0.34, 0.55],  // 6: port missile pod front-top
        [1.18, -0.18, 0.55],  // 7: starboard missile pod front-bot
        [-1.18, -0.18, 0.55], // 8: port missile pod front-bot
        [1.26, 0.28, -0.78],  // 9: starboard missile pod rear
        [-1.26, 0.28, -0.78], // 10: port missile pod rear
        [0, 0.52, -0.45],     // 11: dorsal ammo spine
        [0, -0.36, -0.45],    // 12: ventral keel
        [0.52, 0.16, -1.12],  // 13: stern thruster right
        [-0.52, 0.16, -1.12]  // 14: stern thruster left
      ];
      faces = [
        [0, 1, 2, '#9a3412', '#fdba74'],
        [0, 3, 1, '#7c2d12', '#f97316'],
        [0, 2, 4, '#7c2d12', '#f97316'],
        [0, 4, 3, '#431407', '#f97316'],
        [1, 11, 2, '#c2410c', '#fde047'],
        [1, 5, 9, '#334155', '#f97316'],
        [2, 10, 6, '#334155', '#f97316'],
        [5, 7, 9, '#f97316', '#fde047'], // Glowing starboard missile rack
        [6, 10, 8, '#f97316', '#fde047'], // Glowing port missile rack
        [1, 3, 7, '#1e293b', '#f97316'],
        [1, 7, 5, '#431407', '#fdba74'],
        [2, 8, 4, '#1e293b', '#f97316'],
        [2, 6, 8, '#431407', '#fdba74'],
        [3, 9, 7, '#0f172a', '#f97316'],
        [4, 8, 10, '#0f172a', '#f97316'],
        [1, 9, 11, '#7c2d12', '#fb923c'],
        [2, 11, 10, '#7c2d12', '#fb923c'],
        [3, 12, 4, '#1c1917', '#f97316'],
        [3, 13, 12, '#0f172a', '#f97316'],
        [4, 12, 14, '#0f172a', '#f97316'],
        [11, 9, 13, '#431407', '#f97316'],
        [11, 14, 10, '#431407', '#f97316'],
        [11, 13, 14, '#f97316', '#fde047'],
        [12, 14, 13, '#7c2d12', '#fb923c']
      ];
    } else if (e.color === '#f59e0b') {
      // WAVE 2: Heavy 3D Twin-Boom Armored Raider (22 triangles)
      verts = [
        [0, 0.02, 1.32],      // 0: nose
        [0.42, 0.26, 0.30],   // 1: cockpit right
        [-0.42, 0.26, 0.30],  // 2: cockpit left
        [0, -0.28, 0.25],     // 3: belly
        [1.36, 0.10, -0.32],  // 4: right wingtip
        [-1.36, 0.10, -0.32], // 5: left wingtip
        [0.68, 0.18, 0.92],   // 6: right forward boom
        [-0.68, 0.18, 0.92],  // 7: left forward boom
        [0.52, 0.14, -1.08],  // 8: right engine rear
        [-0.52, 0.14, -1.08], // 9: left engine rear
        [0, 0.48, -0.45],     // 10: dorsal ridge
        [0, -0.34, -0.58],    // 11: ventral stabilizer
        [0.88, -0.08, -0.78], // 12: starboard nacelle pod
        [-0.88, -0.08, -0.78] // 13: port nacelle pod
      ];
      faces = [
        [0, 1, 2, '#92400e', '#fde047'],
        [0, 3, 1, '#451a03', '#f59e0b'],
        [0, 2, 3, '#451a03', '#f59e0b'],
        [1, 10, 2, '#b45309', '#fde047'],
        [1, 6, 4, '#292524', '#fbbf24'],
        [1, 4, 12, '#1c1917', '#f59e0b'],
        [1, 12, 8, '#334155', '#f59e0b'],
        [2, 5, 7, '#292524', '#fbbf24'],
        [2, 13, 5, '#1c1917', '#f59e0b'],
        [2, 9, 13, '#334155', '#f59e0b'],
        [3, 4, 6, '#0f172a', '#f59e0b'],
        [3, 12, 4, '#0f172a', '#f59e0b'],
        [3, 7, 5, '#0f172a', '#f59e0b'],
        [3, 5, 13, '#0f172a', '#f59e0b'],
        [10, 1, 8, '#78350f', '#fbbf24'],
        [10, 9, 2, '#78350f', '#fbbf24'],
        [10, 8, 9, '#f59e0b', '#fde047'],
        [3, 11, 12, '#1c1917', '#f59e0b'],
        [3, 13, 11, '#1c1917', '#f59e0b'],
        [11, 8, 12, '#451a03', '#fbbf24'],
        [11, 13, 9, '#451a03', '#fbbf24'],
        [11, 9, 8, '#78350f', '#fde047']
      ];
    } else {
      // WAVE 1: Sleek 3D Crimson Predator Interceptor (22 triangles)
      verts = [
        [0, 0, 1.48],         // 0: needle nose
        [0.28, 0.22, 0.45],   // 1: forward canopy right
        [-0.28, 0.22, 0.45],  // 2: forward canopy left
        [0.36, 0.28, -0.15],  // 3: rear canopy right
        [-0.36, 0.28, -0.15], // 4: rear canopy left
        [0, -0.24, 0.15],     // 5: ventral keel
        [0.82, 0.04, 0.55],   // 6: starboard forward canard
        [-0.82, 0.04, 0.55],  // 7: port forward canard
        [1.42, -0.06, -0.62], // 8: starboard swept wingtip
        [-1.42, -0.06, -0.62],// 9: port swept wingtip
        [0, 0.62, -0.82],     // 10: dorsal vertical tail fin
        [0.38, 0.06, -1.02],  // 11: right thruster nozzle
        [-0.38, 0.06, -1.02], // 12: left thruster nozzle
        [0, -0.22, -0.82]     // 13: rear ventral strake
      ];
      faces = [
        [0, 1, 2, '#9f1239', '#fda4af'],
        [1, 3, 4, '#be123c', '#fda4af'],
        [1, 4, 2, '#881337', '#ff4d79'],
        [0, 5, 1, '#4c0519', '#ff0055'],
        [0, 2, 5, '#4c0519', '#ff0055'],
        [1, 6, 3, '#334155', '#ff4d79'],
        [2, 4, 7, '#334155', '#ff4d79'],
        [3, 6, 8, '#1e293b', '#ff0055'],
        [3, 8, 11, '#0f172a', '#ff0055'],
        [4, 9, 7, '#1e293b', '#ff0055'],
        [4, 12, 9, '#0f172a', '#ff0055'],
        [5, 8, 6, '#0f172a', '#ff0055'],
        [5, 11, 8, '#020617', '#ff0055'],
        [5, 7, 9, '#0f172a', '#ff0055'],
        [5, 9, 12, '#020617', '#ff0055'],
        [3, 10, 4, '#334155', '#ff4d79'],
        [3, 11, 10, '#1e293b', '#ff0055'],
        [4, 10, 12, '#1e293b', '#ff0055'],
        [10, 11, 12, '#ff0055', '#fde047'],
        [5, 13, 11, '#1e293b', '#ff0055'],
        [5, 12, 13, '#1e293b', '#ff0055'],
        [13, 12, 11, '#4c0519', '#ff4d79']
      ];
    }

    // Project all 3D vertices into camera space
    const proj = verts.map(([lx, ly, lz]) => {
      const loc = toCamLocal(toWorld(lx, ly, lz));
      if (loc.z <= 12) return null;
      const sc = fov / loc.z;
      return { x: cx + loc.x * sc, y: cy - loc.y * sc, z: loc.z };
    });

    // Painter's algorithm: sort faces back-to-front by average Z depth
    const drawable = [];
    for (const [i0, i1, i2, fill, stroke] of faces) {
      const p0 = proj[i0], p1 = proj[i1], p2 = proj[i2];
      if (!p0 || !p1 || !p2) continue;
      const avgZ = (p0.z + p1.z + p2.z) / 3;
      drawable.push({ p0, p1, p2, avgZ, fill, stroke });
    }
    drawable.sort((a, b) => b.avgZ - a.avgZ);

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineWidth = e.isBoss ? 1.5 : 1.15;
    for (const f of drawable) {
      ctx.fillStyle = f.fill;
      ctx.strokeStyle = f.stroke;
      ctx.beginPath();
      ctx.moveTo(f.p0.x, f.p0.y);
      ctx.lineTo(f.p1.x, f.p1.y);
      ctx.lineTo(f.p2.x, f.p2.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Boss 3D Rotating Energy Halo Rings (projected in true 3D around the ship!)
    if (e.isSingularityBoss) {
      // Outer Golden Accretion Halo Ring
      const rot1 = nowMs / 850;
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      let started1 = false;
      for (let k = 0; k <= 24; k++) {
        const a = (k / 24) * Math.PI * 2 + rot1;
        const loc = toCamLocal(toWorld(Math.cos(a) * 1.75, Math.sin(a) * 0.45, Math.sin(a) * 0.85));
        if (loc.z > 12) {
          const sc = fov / loc.z;
          const rx = cx + loc.x * sc;
          const ry = cy - loc.y * sc;
          if (!started1) { ctx.moveTo(rx, ry); started1 = true; }
          else ctx.lineTo(rx, ry);
        }
      }
      if (started1) ctx.stroke();

      // Inner Counter-Rotating Cyan/Violet Quantum Ring
      const rot2 = -nowMs / 620;
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.85)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      let started2 = false;
      for (let k = 0; k <= 20; k++) {
        const a = (k / 20) * Math.PI * 2 + rot2;
        const loc = toCamLocal(toWorld(Math.cos(a) * 1.38, -Math.sin(a) * 0.78, Math.sin(a) * 0.55));
        if (loc.z > 12) {
          const sc = fov / loc.z;
          const rx = cx + loc.x * sc;
          const ry = cy - loc.y * sc;
          if (!started2) { ctx.moveTo(rx, ry); started2 = true; }
          else ctx.lineTo(rx, ry);
        }
      }
      if (started2) ctx.stroke();

      // Central Glowing Singularity Event Horizon Core suspended between Mandibles
      const coreLoc = toCamLocal(toWorld(0, 0.04, 0.55));
      if (coreLoc.z > 12) {
        const sc = fov / coreLoc.z;
        const sxCore = cx + coreLoc.x * sc;
        const syCore = cy - coreLoc.y * sc;
        const cr = Math.max(8, 42 * sc);
        const cg = ctx.createRadialGradient(sxCore, syCore, cr * 0.18, sxCore, syCore, cr);
        cg.addColorStop(0, '#02000a');
        cg.addColorStop(0.38, '#581c87');
        cg.addColorStop(0.65, '#00f0ff');
        cg.addColorStop(0.84, 'rgba(255, 215, 0, 0.85)');
        cg.addColorStop(1, 'rgba(255, 215, 0, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(sxCore, syCore, cr, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (e.isBoss) {
      const rot = nowMs / 900;
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      let started = false;
      for (let k = 0; k <= 16; k++) {
        const a = (k / 16) * Math.PI * 2 + rot;
        const loc = toCamLocal(toWorld(Math.cos(a) * 1.45, Math.sin(a) * 0.55, Math.sin(a) * 0.65));
        if (loc.z > 12) {
          const sc = fov / loc.z;
          const rx = cx + loc.x * sc;
          const ry = cy - loc.y * sc;
          if (!started) { ctx.moveTo(rx, ry); started = true; }
          else ctx.lineTo(rx, ry);
        }
      }
      if (started) ctx.stroke();
    }

    // Glowing Rear Engine Exhaust Core (visible especially when enemies bank/flank past you!)
    const engLoc = toCamLocal(toWorld(0, 0, -1.05));
    if (engLoc.z > 12) {
      const sc = fov / engLoc.z;
      const ex = cx + engLoc.x * sc;
      const ey = cy - engLoc.y * sc;
      const er = Math.max(3, (e.isBoss ? 22 : 12) * sc);
      const eg = ctx.createRadialGradient(ex, ey, 1, ex, ey, er);
      eg.addColorStop(0, '#ffffff');
      eg.addColorStop(0.45, e.color);
      eg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Detailed Multi-Layered 3D Enemy Starships (Shared by Main View & Missile-Cam)
  drawEnemyShip3D(ctx, e, r, nowMs) {
    const pulse = 0.5 + 0.5 * Math.sin(nowMs / 180);

    if (e.isBoss) {
      // WAVE 3: Armored Capital Dreadnought with Rotating Energy Ring & Singularity Core
      const rot = nowMs / 1400;

      // Outer Violet Shield Aura
      const aura = ctx.createRadialGradient(0, 0, r * 0.35, 0, 0, r * 1.35);
      aura.addColorStop(0, 'rgba(192, 132, 252, 0.25)');
      aura.addColorStop(0.7, 'rgba(168, 85, 247, 0.10)');
      aura.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
      ctx.fill();

      // Rotating Outer Battle Ring
      ctx.save();
      ctx.rotate(rot);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.75)';
      ctx.lineWidth = Math.max(1.5, r * 0.06);
      ctx.setLineDash([r * 0.35, r * 0.18]);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.12, r * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Heavy Armored Dreadnought Main Hull
      const hullG = ctx.createLinearGradient(-r, -r * 0.6, r, r * 0.6);
      hullG.addColorStop(0, '#1e1b4b');
      hullG.addColorStop(0.5, '#312e81');
      hullG.addColorStop(1, '#0f172a');
      ctx.fillStyle = hullG;
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = Math.max(1.6, r * 0.05);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(r * 0.45, -r * 0.42);
      ctx.lineTo(r * 1.05, -r * 0.08);
      ctx.lineTo(r * 0.85, r * 0.38);
      ctx.lineTo(r * 0.35, r * 0.55);
      ctx.lineTo(-r * 0.35, r * 0.55);
      ctx.lineTo(-r * 0.85, r * 0.38);
      ctx.lineTo(-r * 1.05, -r * 0.08);
      ctx.lineTo(-r * 0.45, -r * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Armored Deck Plates & 4 Turret Hardpoints
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.7)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, 0); ctx.lineTo(r * 0.72, 0);
      ctx.moveTo(-r * 0.35, -r * 0.35); ctx.lineTo(-r * 0.35, r * 0.35);
      ctx.moveTo(r * 0.35, -r * 0.35); ctx.lineTo(r * 0.35, r * 0.35);
      ctx.stroke();

      for (const [tx, ty] of [[-0.58, -0.18], [0.58, -0.18], [-0.52, 0.24], [0.52, 0.24]]) {
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.arc(r * tx, r * ty, Math.max(2, r * 0.075), 0, Math.PI * 2);
        ctx.fill();
      }

      // Pulsing Singularity Core
      const coreG = ctx.createRadialGradient(0, 0, 1, 0, 0, r * (0.28 + pulse * 0.06));
      coreG.addColorStop(0, '#ffffff');
      coreG.addColorStop(0.45, '#e879f9');
      coreG.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = coreG;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.color === '#f59e0b') {
      // WAVE 2: Heavy Raider Twin-Boom Armored Gunship
      // Twin Engine Glows
      for (const ex of [-0.52, 0.52]) {
        const eg = ctx.createRadialGradient(r * ex, r * 0.22, 1, r * ex, r * 0.22, r * 0.36);
        eg.addColorStop(0, '#fef08a');
        eg.addColorStop(0.5, 'rgba(245, 158, 11, 0.7)');
        eg.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(r * ex, r * 0.22, r * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }

      // Heavy Twin-Boom Armored Wings
      const hullG = ctx.createLinearGradient(0, -r * 0.6, 0, r * 0.6);
      hullG.addColorStop(0, '#451a03');
      hullG.addColorStop(0.5, '#1e293b');
      hullG.addColorStop(1, '#0f172a');
      ctx.fillStyle = hullG;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = Math.max(1.4, r * 0.06);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.52);
      ctx.lineTo(r * 0.32, -r * 0.28);
      ctx.lineTo(r * 0.55, -r * 0.62);  // Right forward boom
      ctx.lineTo(r * 1.05, -r * 0.12);  // Outer wing
      ctx.lineTo(r * 0.88, r * 0.45);
      ctx.lineTo(r * 0.34, r * 0.28);
      ctx.lineTo(0, r * 0.42);
      ctx.lineTo(-r * 0.34, r * 0.28);
      ctx.lineTo(-r * 0.88, r * 0.45);
      ctx.lineTo(-r * 1.05, -r * 0.12);
      ctx.lineTo(-r * 0.55, -r * 0.62); // Left forward boom
      ctx.lineTo(-r * 0.32, -r * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cockpit Slit & Energy Vents
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.22);
      ctx.lineTo(r * 0.22, -r * 0.02);
      ctx.lineTo(0, r * 0.10);
      ctx.lineTo(-r * 0.22, -r * 0.02);
      ctx.closePath();
      ctx.fill();
    } else {
      // WAVE 1: Crimson Predator Scout Interceptor
      // Glowing Engine Aura Behind Wings
      for (const ex of [-0.36, 0.36]) {
        const eg = ctx.createRadialGradient(r * ex, r * 0.12, 1, r * ex, r * 0.12, r * 0.32);
        eg.addColorStop(0, '#ffffff');
        eg.addColorStop(0.4, '#ff0055');
        eg.addColorStop(1, 'rgba(255, 0, 85, 0)');
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(r * ex, r * 0.12, r * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }

      // Swept Predator Wings + Forward Mandibles
      const hullG = ctx.createLinearGradient(0, -r * 0.65, 0, r * 0.55);
      hullG.addColorStop(0, '#3f0a1d');
      hullG.addColorStop(0.45, '#1e293b');
      hullG.addColorStop(1, '#0f172a');
      ctx.fillStyle = hullG;
      ctx.strokeStyle = '#ff0055';
      ctx.lineWidth = Math.max(1.4, r * 0.06);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.55);          // Nose crest
      ctx.lineTo(r * 0.24, -r * 0.18);
      ctx.lineTo(r * 1.12, -r * 0.38);   // Swept upper blade wing
      ctx.lineTo(r * 0.82, r * 0.12);
      ctx.lineTo(r * 0.98, r * 0.44);    // Lower stabilizer fin
      ctx.lineTo(r * 0.28, r * 0.22);
      ctx.lineTo(0, r * 0.48);           // Ventral keel
      ctx.lineTo(-r * 0.28, r * 0.22);
      ctx.lineTo(-r * 0.98, r * 0.44);
      ctx.lineTo(-r * 0.82, r * 0.12);
      ctx.lineTo(-r * 1.12, -r * 0.38);
      ctx.lineTo(-r * 0.24, -r * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Neon Wing Ribs
      ctx.strokeStyle = 'rgba(255, 77, 121, 0.85)';
      ctx.lineWidth = Math.max(1, r * 0.04);
      ctx.beginPath();
      ctx.moveTo(r * 0.22, -r * 0.05); ctx.lineTo(r * 0.88, -r * 0.26);
      ctx.moveTo(-r * 0.22, -r * 0.05); ctx.lineTo(-r * 0.88, -r * 0.26);
      ctx.stroke();

      // Menacing Crimson-Gold Cockpit Visor
      ctx.fillStyle = '#ff4d79';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.26);
      ctx.lineTo(r * 0.19, 0);
      ctx.lineTo(0, r * 0.14);
      ctx.lineTo(-r * 0.19, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -r * 0.04, Math.max(2, r * (0.09 + pulse * 0.02)), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Picture-in-Picture Homing Missile Nose-Camera Viewport
  renderMissileCamPiP(w, h, nowMs) {
    const activeMissile = this.missiles3D && this.missiles3D.length > 0 ? this.missiles3D[this.missiles3D.length - 1] : null;
    const recentImpact = this.missileCamImpact && (nowMs - this.missileCamImpact.time < 1250) ? this.missileCamImpact : null;
    if (!activeMissile && !recentImpact) return;

    const ctx = this.ctx;
    const isSmall = w < 640;
    const pw = isSmall ? Math.min(240, Math.round(w * 0.56)) : Math.min(390, Math.round(w * 0.30));
    const ph = Math.round(pw * 0.62);
    const px = w - pw - (isSmall ? 8 : 16);
    const py = isSmall ? 64 : 74;

    ctx.save();
    // Outer Tactical Frame
    ctx.fillStyle = 'rgba(3, 10, 22, 0.94)';
    ctx.strokeStyle = recentImpact ? '#ff0055' : '#ffd700';
    ctx.lineWidth = 2;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeRect(px, py, pw, ph);

    // Clip inside PiP Viewport
    ctx.beginPath();
    ctx.rect(px + 2, py + 2, pw - 4, ph - 4);
    ctx.clip();

    const cx = px + pw / 2;
    const cy = py + ph / 2;

    if (activeMissile) {
      // Compute Missile 3D Forward/Right/Up Camera Basis
      const mFwd = this.vecNorm(activeMissile.vel);
      const worldUp = Math.abs(mFwd.y) > 0.92 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
      const mRight = this.vecNorm(this.vecCross(mFwd, worldUp));
      const mUp = this.vecNorm(this.vecCross(mRight, mFwd));
      const mFov = Math.round(pw * 0.96);

      const toMissileLocal = (pt) => {
        const dx = pt.x - activeMissile.pos.x;
        const dy = pt.y - activeMissile.pos.y;
        const dz = pt.z - activeMissile.pos.z;
        return {
          x: dx * mRight.x + dy * mRight.y + dz * mRight.z,
          y: dx * mUp.x + dy * mUp.y + dz * mUp.z,
          z: dx * mFwd.x + dy * mFwd.y + dz * mFwd.z
        };
      };

      // Subtle night-vision/tactical dark green-blue tint
      ctx.fillStyle = '#031116';
      ctx.fillRect(px, py, pw, ph);

      // Speed streaks in missile cam
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.35)';
      ctx.lineWidth = 1;
      for (let i = 0; i < this.spaceDust3D.length; i += 3) {
        const loc = toMissileLocal(this.spaceDust3D[i]);
        if (loc.z > 20 && loc.z < 1400) {
          const sc = mFov / loc.z;
          const sx = cx + loc.x * sc;
          const sy = cy - loc.y * sc;
          const ps = mFov / (loc.z + 70);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(cx + loc.x * ps, cy - loc.y * ps);
          ctx.stroke();
        }
      }

      // Project & Draw Enemies from Missile Nose Perspective
      let targetDist = null;
      let targetName = 'ACQUIRING...';
      for (const e of this.enemies3D) {
        const loc = toMissileLocal(e.pos);
        if (loc.z > 12) {
          const sc = mFov / loc.z;
          const sx = cx + loc.x * sc;
          const sy = cy - loc.y * sc;
          const pr = Math.max(6, Math.min(72, e.radius * sc));

          this.renderEnemyMesh3D(ctx, e, toMissileLocal, mFov, cx, cy, nowMs);

          if (e.id === activeMissile.targetId) {
            targetDist = Math.round(Math.hypot(loc.x, loc.y, loc.z));
            targetName = e.name;
            // Pulsing Red/Gold Lock Reticle on Target
            ctx.strokeStyle = '#ff0055';
            ctx.lineWidth = 1.4;
            const rr = Math.max(12, pr + 6);
            ctx.strokeRect(sx - rr, sy - rr, rr * 2, rr * 2);
          }
        }
      }

      // Missile Cam Center Crosshair
      ctx.strokeStyle = 'rgba(0, 255, 136, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy); ctx.lineTo(cx + 16, cy);
      ctx.moveTo(cx, cy - 16); ctx.lineTo(cx, cy + 16);
      ctx.stroke();

      // Top & Bottom Telemetry Overlay
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.fillRect(px, py, pw, 20);
      ctx.fillRect(px, py + ph - 20, pw, 20);

      ctx.fillStyle = '#00ff88';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('● MISSILE CAM • LIVE', px + 8, py + 14);

      ctx.fillStyle = '#ffd700';
      ctx.textAlign = 'right';
      ctx.fillText(targetDist !== null ? `DIST: ${targetDist}m` : 'SEEKING', px + pw - 8, py + 14);

      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'left';
      ctx.fillText(`🎯 ${targetName.slice(0, 26)}`, px + 8, py + ph - 6);
    } else if (recentImpact) {
      // Dramatic Impact / Kill Flash
      const age = (nowMs - recentImpact.time) / 1250;
      ctx.fillStyle = `rgba(255, 80, 20, ${Math.max(0.08, 0.45 * (1 - age))})`;
      ctx.fillRect(px, py, pw, ph);

      ctx.fillStyle = recentImpact.killed ? '#00ff88' : '#ffd700';
      ctx.font = 'bold 15px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(recentImpact.killed ? '💥 TARGET DESTROYED!' : '💥 DIRECT HIT!', cx, cy - 4);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`-${recentImpact.dmg} DMG • ${recentImpact.targetName.slice(0, 22)}`, cx, cy + 16);
    }

    // Subtle CRT Scanlines
    ctx.fillStyle = 'rgba(0, 255, 136, 0.06)';
    for (let sy = py; sy < py + ph; sy += 4) {
      ctx.fillRect(px, sy, pw, 1);
    }

    ctx.restore();
  }

  renderPlayer3DShip(sx, sy) {
    const ctx = this.ctx;
    const p = this.player3D;
    const accent = (this.rarityBonus && this.rarityBonus.pct > 0 && this.rarityBonus.color) ? this.rarityBonus.color : '#00f0ff';
    const isOvercharged = (this.overchargeTimer || 0) > 0;
    const now = performance.now();
    const pulse = 0.85 + 0.15 * Math.sin(now * 0.028);

    ctx.save();
    ctx.translate(sx, sy - p.pitchRate * 18);
    ctx.rotate(p.rollBank + (p.rollAnimAngle || 0));

    // Glowing Phase-Evade Aura during Barrel Roll (or Shield Hit Shimmer)
    if (p.evadeTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.9)';
      ctx.fillStyle = 'rgba(0, 240, 255, 0.16)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, 78, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if ((this.shieldHitFlash || 0) > 0.05) {
      ctx.save();
      ctx.strokeStyle = `rgba(56, 189, 248, ${Math.min(0.85, this.shieldHitFlash)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 76, 48, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Animated Twin Plasma Afterburner Plumes (behind engine nozzles)
    const plumeLen = (p.evadeTimer > 0 ? 44 : (isOvercharged ? 36 : 26)) * pulse;
    const plumeColor = isOvercharged ? '#ffd700' : accent;
    [-13, 13].forEach((nx) => {
      const pGrad = ctx.createLinearGradient(nx, 16, nx, 16 + plumeLen);
      pGrad.addColorStop(0, '#ffffff');
      pGrad.addColorStop(0.35, plumeColor);
      pGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.moveTo(nx - 6, 16);
      ctx.lineTo(nx + 6, 16);
      ctx.lineTo(nx, 16 + plumeLen);
      ctx.closePath();
      ctx.fill();
    });

    // Outer Swept Delta Wings with Metallic Gradient
    const wingGrad = ctx.createLinearGradient(-72, 0, 72, 26);
    wingGrad.addColorStop(0, '#091124');
    wingGrad.addColorStop(0.5, '#1e293b');
    wingGrad.addColorStop(1, '#091124');
    ctx.fillStyle = wingGrad;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(24, -4);
    ctx.lineTo(74, 16);
    ctx.lineTo(66, 26);
    ctx.lineTo(44, 24);
    ctx.lineTo(18, 16);
    ctx.lineTo(-18, 16);
    ctx.lineTo(-44, 24);
    ctx.lineTo(-66, 26);
    ctx.lineTo(-74, 16);
    ctx.lineTo(-24, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner Armored Wing Strakes (beveled detail)
    ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.2;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * 16, -6);
      ctx.lineTo(side * 54, 15);
      ctx.lineTo(side * 42, 21);
      ctx.lineTo(side * 16, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Wing-Mounted Plasma Cannons (Twin or Quad at Turret Lvl 25+)
    const cannonXs = this.turretLevel >= 25 ? [-50, -30, 30, 50] : [-38, 38];
    const cannonTipCol = isOvercharged ? '#ffd700' : (this.turretLevel >= 40 ? '#ffd700' : accent);
    cannonXs.forEach((cx) => {
      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - 2, -6, 4, 18);
      ctx.fillStyle = cannonTipCol;
      ctx.beginPath();
      ctx.arc(cx, -7, 2.4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Sculpted Central Fuselage Nose & Dorsal Ridge
    const bodyGrad = ctx.createLinearGradient(0, -44, 0, 22);
    bodyGrad.addColorStop(0, '#334155');
    bodyGrad.addColorStop(0.55, '#1e293b');
    bodyGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.lineTo(13, -8);
    ctx.lineTo(18, 18);
    ctx.lineTo(9, 22);
    ctx.lineTo(-9, 22);
    ctx.lineTo(-18, 18);
    ctx.lineTo(-13, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glossy Cockpit Canopy + Specular Highlight
    const canopyGrad = ctx.createLinearGradient(0, -24, 0, 2);
    canopyGrad.addColorStop(0, '#bae6fd');
    canopyGrad.addColorStop(0.45, '#0284c7');
    canopyGrad.addColorStop(1, '#082f49');
    ctx.fillStyle = canopyGrad;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(7, -6);
    ctx.lineTo(5, 4);
    ctx.lineTo(-5, 4);
    ctx.lineTo(-7, -6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.75)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Twin Angled Vertical Stabilizer Tail Fins (react subtly to yaw)
    const finTilt = Math.max(-5, Math.min(5, -p.yawRate * 3));
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(side * 14, 2);
      ctx.lineTo(side * 24 + finTilt, -12);
      ctx.lineTo(side * 20 + finTilt * 0.5, 19);
      ctx.lineTo(side * 12, 19);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Wingtip Navigation Strobes (Port Crimson / Starboard Emerald)
    ctx.fillStyle = '#ff0055';
    ctx.beginPath();
    ctx.arc(-71, 18, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#00ff88';
    ctx.beginPath();
    ctx.arc(71, 18, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Glowing Twin Engine Nozzle Cores
    [-13, 13].forEach((nx) => {
      const coreGrad = ctx.createRadialGradient(nx, 18, 1, nx, 18, 9);
      coreGrad.addColorStop(0, '#ffffff');
      coreGrad.addColorStop(0.45, plumeColor);
      coreGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(nx, 18, 9, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  // 360° 3D Spherical Combat Mini-Radar with Elevation Stems (Front/Rear/Above/Below)
  render3DCombatMiniRadar(rx, ry) {
    const ctx = this.ctx;
    const rad = 56;
    const maxRange = 2200;

    ctx.save();
    ctx.translate(rx, ry);

    // Glass Radar Dome
    ctx.fillStyle = 'rgba(4, 12, 28, 0.88)';
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner Range Ring & Forward Field-of-View Cone
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, rad * 0.5, 0, Math.PI * 2);
    ctx.moveTo(-rad, 0);
    ctx.lineTo(rad, 0);
    ctx.moveTo(0, -rad);
    ctx.lineTo(0, rad);
    ctx.stroke();

    // Forward Firing Cone Wedge (Top half = In Front of Ship, Bottom half = Behind Ship)
    ctx.fillStyle = 'rgba(0, 240, 255, 0.08)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, rad, -Math.PI * 0.72, -Math.PI * 0.28);
    ctx.closePath();
    ctx.fill();

    // Center Player Icon
    ctx.fillStyle = '#00ff88';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Plot every 3D Enemy with X (left/right), Z (front/behind), and Y (elevation stem above/below)
    for (const e of this.enemies3D) {
      const loc = this.worldToShipLocal(e.pos);
      const bx = Math.max(-rad + 6, Math.min(rad - 6, (loc.x / maxRange) * rad));
      // On radar: Up (-Y on canvas) is Forward (+Z in ship space); Down (+Y on canvas) is Behind (-Z)
      const bz = Math.max(-rad + 6, Math.min(rad - 6, -(loc.z / maxRange) * rad));
      const elevStem = Math.max(-18, Math.min(18, -(loc.y / 900) * 18));

      // Vertical 3D Elevation Stem
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx, bz);
      ctx.lineTo(bx, bz + elevStem);
      ctx.stroke();

      // Base plane shadow dot
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(bx - 1, bz - 1, 2, 2);

      // Enemy 3D Blip at tip of elevation stem
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(bx, bz + elevStem, e.isBoss ? 5.5 : 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mini-Radar Labels
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 8.5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('FRONT', 0, -rad - 5);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText('3D RADAR (REAR)', 0, rad + 11);

    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // 6. MAIN ANIMATION LOOP
  // --------------------------------------------------------------------------
  startLoop() {
    if (this._loopRunning) return;
    this._loopRunning = true;
    this.lastFrameTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  loop(now) {
    if (this.paused) {
      this._loopRunning = false;
      return;
    }
    const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;

    if (this.mode === 'galaxy') {
      this.updateGalaxy2D(dt);
      if (this._isFullscreen && !this._starforgeOpen) {
        this.renderGalaxy2D();
      }
    } else {
      this.updateCombat3D(dt);
      this.renderCombat3D();
    }

    requestAnimationFrame((t) => this.loop(t));
  }
}

const descriptors = Object.getOwnPropertyDescriptors(GalaxyRenderer3DMixin.prototype);
delete descriptors.constructor;
export const galaxyRenderer3DMethods = descriptors;
