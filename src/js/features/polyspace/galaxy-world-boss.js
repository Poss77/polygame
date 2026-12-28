// Auto-extracted from src/js/features/polyspace-galaxy.js (L3070-L4403)
class GalaxyWorldBossMixin {
  // --------------------------------------------------------------------------
  // 3C. QUANTUM LEVIATHAN WORLD BOSS ON THE 2D GALAXY MAP (3000, 3000)
  // --------------------------------------------------------------------------
  _getBossRadius() {
    const lvl = Math.max(1, (this.worldBoss && this.worldBoss.level) || 1);
    return Math.round(82 * (1 + Math.min(1.5, (lvl - 1) * 0.14)));
  }

  async loadWorldBossFromDB() {
    const { sb } = this._getSupabaseAndPlayerId();
    if (!sb) return;
    try {
      const [{ data: gs }, { data: hunters }] = await Promise.all([
        sb.from('global_settings')
          .select('boss_level, boss_current_hp, boss_max_hp, game_payout_settings')
          .eq('id', 1)
          .single(),
        sb.from('users')
          .select('player_id, username, boss_weekly_damage')
          .gt('boss_weekly_damage', 0)
          .order('boss_weekly_damage', { ascending: false })
          .limit(10)
      ]);
      if (gs) {
        const bossLvl = Math.max(1, parseInt(gs.boss_level || 1, 10));
        const curHp = gs.boss_current_hp !== undefined && gs.boss_current_hp !== null ? Number(gs.boss_current_hp) : 5000000;
        const maxHp = Math.max(1, Number(gs.boss_max_hp || 5000000));
        const dynamicScaledPool = Math.round(10000 * Math.pow(1.20, bossLvl - 1));
        const configuredPool = (gs.game_payout_settings && gs.game_payout_settings.boss && gs.game_payout_settings.boss.weekly_pool_pgt !== undefined)
          ? Number(gs.game_payout_settings.boss.weekly_pool_pgt)
          : null;
        let bossPool = dynamicScaledPool;
        if (configuredPool === 0) bossPool = 0;
        else if (configuredPool !== null && configuredPool > dynamicScaledPool) bossPool = configuredPool;
        this.syncWorldBossState({
          boss_level: bossLvl,
          boss_current_hp: curHp,
          boss_max_hp: maxHp,
          weekly_pool_pgt: bossPool
        });
      }
      if (Array.isArray(hunters) && this.worldBoss) {
        const totalDmg = hunters.reduce((acc, h) => acc + Number(h.boss_weekly_damage || 0), 0);
        this.worldBoss.totalWeeklyDmg = totalDmg;
        this.worldBoss.topHunters = hunters.slice(0, 5).map((h) => {
          const dmg = Number(h.boss_weekly_damage || 0);
          const pidStr = String(h.player_id || '');
          const uname = (h.username && String(h.username).trim()) || (pidStr.length > 10 ? `${pidStr.slice(0, 6)}…${pidStr.slice(-4)}` : (pidStr || 'Pilot'));
          return {
            name: uname,
            dmg,
            sharePct: totalDmg > 0 ? (dmg / totalDmg) * 100 : 0
          };
        });
      }
    } catch (err) {
      console.warn('[PolySpaceGalaxy] loadWorldBossFromDB warning:', err);
    }
  }

  updateBossHoverTooltip(wx, wy, zoom, clientX, clientY) {
    const wb = this.worldBoss;
    const tip = document.getElementById('boss-hover-tooltip');
    if (!wb || !tip) return false;
    const bRad = this._getBossRadius();
    const hitR = Math.max(bRad * 1.45, 72 / Math.max(0.2, zoom || 1));
    const isOver = Math.hypot(wx - wb.x, wy - wb.y) <= hitR;
    if (!isOver) {
      if (tip.style.display !== 'none') tip.style.display = 'none';
      return false;
    }
    const isSlain = wb.hp <= 0;
    const medals = ['🥇', '🥈', '🥉', '4.', '5.'];
    const rowsHtml = (wb.topHunters && wb.topHunters.length > 0)
      ? wb.topHunters.map((h, i) => {
          const share = h.sharePct > 0 ? ` <span style="color:#94a3b8;">(${h.sharePct.toFixed(1)}%)</span>` : '';
          return `<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:2px 0; border-bottom:1px solid rgba(255,255,255,0.06);">
            <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:${i === 0 ? '#ffd700' : '#e2e8f0'}; font-weight:${i < 3 ? '800' : '600'};">${medals[i]} ${this._escapeHtml(h.name)}</span>
            <span style="font-family:monospace; color:#ff7597; white-space:nowrap;">${Math.round(h.dmg).toLocaleString()}${share}</span>
          </div>`;
        }).join('')
      : `<div style="color:#94a3b8; font-style:italic; padding:3px 0;">No hunters yet this week — strike first!</div>`;

    tip.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px;">
        <strong style="color:#ff2d78; font-size:0.78rem;">👾 QUANTUM LEVIATHAN • LVL ${wb.level}</strong>
        <span style="font-size:0.66rem; font-weight:800; color:${isSlain ? '#00ff88' : '#fde047'};">${isSlain ? '💀 SLAIN' : `${((wb.hp / Math.max(1, wb.maxHp)) * 100).toFixed(1)}% HP`}</span>
      </div>
      <div style="font-size:0.66rem; color:#fde047; margin-bottom:6px;">🏆 Weekly Pool: <strong>${wb.poolPgt.toLocaleString()} PGT</strong></div>
      <div style="font-size:0.64rem; text-transform:uppercase; letter-spacing:0.6px; color:#94a3b8; font-weight:800; margin-bottom:3px;">🎯 Top 5 Hunters (This Week)</div>
      ${rowsHtml}
      <div style="margin-top:5px; font-size:0.62rem; color:#67e8f9; text-align:center;">Click boss to open Strike Bar</div>
    `;
    tip.style.display = 'block';
    const tw = tip.offsetWidth || 245;
    const th = tip.offsetHeight || 160;
    const left = Math.min(window.innerWidth - tw - 12, Math.max(10, clientX + 16));
    const top = Math.min(window.innerHeight - th - 12, Math.max(10, clientY - 12));
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
    return true;
  }

  hideBossHoverTooltip() {
    const tip = document.getElementById('boss-hover-tooltip');
    if (tip && tip.style.display !== 'none') tip.style.display = 'none';
  }

  syncWorldBossState(data) {
    if (!data || !this.worldBoss) return;
    if (data.boss_level !== undefined && data.boss_level !== null) {
      this.worldBoss.level = Math.max(1, parseInt(data.boss_level, 10) || 1);
    }
    if (data.boss_current_hp !== undefined && data.boss_current_hp !== null) {
      this.worldBoss.hp = Math.max(0, Number(data.boss_current_hp) || 0);
    }
    if (data.boss_max_hp !== undefined && data.boss_max_hp !== null) {
      this.worldBoss.maxHp = Math.max(1, Number(data.boss_max_hp) || 5000000);
    }
    if (data.weekly_pool_pgt !== undefined && data.weekly_pool_pgt !== null) {
      this.worldBoss.poolPgt = Math.max(0, Number(data.weekly_pool_pgt) || 0);
    }
    this.worldBoss.loaded = true;
    this._refreshWorldBossCardUI();
  }

  _getAvailableQuantumCrystals() {
    if (window.polySpace && window.polySpace.state && window.polySpace.state.quantum !== undefined) {
      return Math.floor(Number(window.polySpace.state.quantum) || 0);
    }
    const st = (window.appState && window.appState.state && window.appState.state.spaceState) || {};
    return Math.floor(Number(st.quantum) || 0);
  }

  _refreshWorldBossCardUI() {
    const wb = this.worldBoss;
    if (!wb) return;
    const lvlEl = document.getElementById('boss-2d-lvl');
    const hpEl = document.getElementById('boss-2d-hp');
    const crysEl = document.getElementById('boss-2d-crystals');
    const pct = Math.min(100, Math.max(0, (wb.hp / Math.max(1, wb.maxHp)) * 100));
    if (lvlEl) lvlEl.innerText = `LVL ${wb.level}`;
    if (hpEl) {
      hpEl.innerText = wb.hp <= 0 ? '💀 SLAIN' : `${pct.toFixed(1)}% HP`;
      hpEl.style.color = wb.hp <= 0 ? '#00ff88' : '#fde047';
    }
    if (crysEl) {
      crysEl.innerText = `💎 ${this._getAvailableQuantumCrystals().toLocaleString()}`;
    }
  }

  showWorldBossCard() {
    const hail = document.getElementById('pilot-hail-card');
    if (hail) hail.style.display = 'none';
    const sysCard = document.getElementById('system-briefing-card');
    if (sysCard) sysCard.style.display = 'none';
    const card = document.getElementById('boss-raid-card');
    if (!card) return;
    card.style.display = 'block';
    this._refreshWorldBossCardUI();
    if (!this.worldBoss.loaded) this.loadWorldBossFromDB();
  }

  flyToWorldBoss() {
    if (this.mode !== 'galaxy') this.switchMode('galaxy');
    const wb = this.worldBoss;
    const orbitDist = this._getBossRadius() + 145;
    const ang = Math.atan2(this.ship2D.y - wb.y, this.ship2D.x - wb.x);
    this.ship2D.targetX = Math.round(wb.x + Math.cos(ang) * orbitDist);
    this.ship2D.targetY = Math.round(wb.y + Math.sin(ang) * orbitDist);
    this.followShip2D = true;
    this.showWorldBossCard();
    this.showToast(`👾 Autopilot locked onto Quantum Leviathan (${wb.x}, ${wb.y})!`);
  }

  spawnBossStrikeVfx(fromX, fromY, strikes = 1, damage = 0, crits = 0, attackerName = '') {
    const wb = this.worldBoss;
    const vfx = this.bossVfx;
    if (!wb || !vfx) return;
    const shotCount = Math.max(1, Math.min(10, strikes));
    const isCrit = crits > 0;
    const fireOneBeam = (idx) => {
      const jitterX = (Math.random() - 0.5) * 46;
      const jitterY = (Math.random() - 0.5) * 46;
      const tx = wb.x + jitterX;
      const ty = wb.y + jitterY;
      vfx.beams.push({
        x1: fromX,
        y1: fromY,
        x2: tx,
        y2: ty,
        life: 0.42,
        maxLife: 0.42,
        color: isCrit ? '#ffd700' : (shotCount > 1 ? '#c084fc' : '#00f0ff'),
        width: isCrit ? 6 : 4
      });
      vfx.shockwaves.push({
        x: tx,
        y: ty,
        r: 14,
        maxR: isCrit ? 155 : 105,
        life: 0.55,
        maxLife: 0.55,
        color: isCrit ? '#ffd700' : '#ff0077'
      });
      const sparkCount = shotCount > 1 ? 10 : 26;
      for (let i = 0; i < sparkCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 240;
        vfx.sparks.push({
          x: tx,
          y: ty,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          size: 2 + Math.random() * 3,
          color: i % 3 === 0 ? '#ffd700' : (i % 2 === 0 ? '#ff2d78' : '#00f0ff')
        });
      }
      const pushAng = Math.atan2(wb.y - fromY, wb.x - fromX);
      vfx.recoilX = Math.cos(pushAng) * (isCrit ? 16 : 9);
      vfx.recoilY = Math.sin(pushAng) * (isCrit ? 16 : 9);
      vfx.hitFlash = 1.0;
      if (idx === 0 && damage > 0) {
        const label = isCrit
          ? `🔥 CRIT -${Math.round(damage).toLocaleString()} DMG!`
          : `-${Math.round(damage).toLocaleString()} DMG`;
        vfx.popups.push({
          x: wb.x + (Math.random() - 0.5) * 40,
          y: wb.y - wb.radius - 18,
          text: attackerName ? `${attackerName}: ${label}` : label,
          color: isCrit ? '#ffd700' : '#ff7597',
          life: 1.8,
          maxLife: 1.8,
          big: isCrit || shotCount > 1
        });
      }
    };

    fireOneBeam(0);
    for (let s = 1; s < shotCount; s++) {
      vfx.pendingSalvos.push({
        delay: s * 0.055,
        fn: () => fireOneBeam(s)
      });
    }
  }

  async strikeWorldBoss2D(strikeCount = 1) {
    if (this._isStrikingWorldBoss2D) return;
    const strikes = Math.max(1, parseInt(strikeCount, 10) || 1);
    const totalCost = strikes * 1000;
    const wb = this.worldBoss;

    // Fly into firing range if too far from Quantum Leviathan
    const dist = Math.hypot(this.ship2D.x - wb.x, this.ship2D.y - wb.y);
    if (dist > 680) {
      this.flyToWorldBoss();
      this.showToast(`🚀 Flying into firing range of Quantum Leviathan (${Math.round(dist)}u away)...`);
      return;
    }

    const { sb, pid } = this._getSupabaseAndPlayerId();
    if (!sb || !pid) {
      this.showToast('⚠️ Sign in to strike the Quantum Leviathan!');
      return;
    }

    if (window.polySpace && typeof window.polySpace.syncCloudSpaceState === 'function') {
      await window.polySpace.syncCloudSpaceState(true);
      if (typeof window.polySpace.loadSpaceState === 'function') window.polySpace.loadSpaceState();
    }
    const avail = this._getAvailableQuantumCrystals();
    this._refreshWorldBossCardUI();
    if (avail < totalCost) {
      this.showToast(`⚠️ Need ${totalCost.toLocaleString()} 💎 Quantum Crystals (yours: ${avail.toLocaleString()})`);
      if (window.sfx && window.sfx.playError) window.sfx.playError();
      return;
    }

    this._isStrikingWorldBoss2D = true;
    const b1 = document.getElementById('btn-boss-2d-1x');
    const b10 = document.getElementById('btn-boss-2d-10x');
    if (b1) { b1.disabled = true; b1.style.opacity = '0.55'; }
    if (b10) { b10.disabled = true; b10.style.opacity = '0.55'; }
    const unlock = () => {
      this._isStrikingWorldBoss2D = false;
      if (b1) { b1.disabled = false; b1.style.opacity = '1'; }
      if (b10) { b10.disabled = false; b10.style.opacity = '1'; }
    };

    if (window.sfx && window.sfx.playLaser) window.sfx.playLaser();

    try {
      const { data: res, error } = await sb.rpc('strike_world_boss', {
        p_player_id: pid,
        p_crystals_cost: totalCost
      });
      if (error || !res || !res.success) {
        const errMsg = (res && res.message) || (error && error.message) || 'Strike rejected.';
        this.showToast(`⚠️ ${errMsg}`);
        if (window.sfx && window.sfx.playError) window.sfx.playError();
        unlock();
        return;
      }

      const sDmg = Number(res.strike_damage || 0);
      const sCrits = Number(res.critical_hits || 0);
      this.syncWorldBossState(res);
      this.spawnBossStrikeVfx(this.ship2D.x, this.ship2D.y, strikes, sDmg, sCrits, '');

      if (window.sfx) {
        if (sCrits > 0 && window.sfx.playPowerUp) window.sfx.playPowerUp();
        else if (window.sfx.playSuccess) window.sfx.playSuccess();
      }

      const critText = sCrits > 0 ? ` (🔥 ${sCrits} CRIT!)` : '';
      this.showToast(`💥 ${strikes > 1 ? `BARRAGE (${strikes}x)` : 'STRIKE'}! Dealt ${sDmg.toLocaleString()} DMG to Quantum Leviathan${critText}`);

      // Sync Space tile state & UI
      if (window.polySpace && window.polySpace.state) {
        if (res.remaining_quantum !== undefined) window.polySpace.state.quantum = Number(res.remaining_quantum);
        if (res.player_weekly_damage !== undefined) window.polySpace.state.bossDamageWeekly = Number(res.player_weekly_damage);
        if (res.player_attacks_count !== undefined) window.polySpace.state.bossAttacksCount = Number(res.player_attacks_count);
        if (window.appState && window.appState.state && window.appState.state.spaceState) {
          window.appState.state.spaceState.quantum = window.polySpace.state.quantum;
          if (typeof window.appState.save === 'function') window.appState.save();
        }
        try { localStorage.setItem('polyspace_state', JSON.stringify(window.polySpace.state)); } catch (_) {}
        if (typeof window.polySpace.updateUI === 'function') window.polySpace.updateUI();
        if (typeof window.polySpace.renderWorldBossStats === 'function') window.polySpace.renderWorldBossStats(res);
        if (typeof window.polySpace.loadWorldBossLeaderboard === 'function') window.polySpace.loadWorldBossLeaderboard();
      }
      this._refreshWorldBossCardUI();
      this.loadWorldBossFromDB();

      // Broadcast live strike VFX & activity feed to other online pilots on the 2D map
      const _bossPilotName = ((window.appState && window.appState.state && window.appState.state.username) || pid.slice(0, 8));
      const _bossSlain = Boolean(res.boss_slain || res.slain || (typeof res.boss_current_hp === 'number' && res.boss_current_hp <= 0));
      if (_bossSlain) {
        this.broadcastGalaxyActivity('boss_slain', `🏆 ${_bossPilotName} SLAIN Quantum Leviathan LVL ${res.boss_level || 1}!`, { x: 3000, y: 3000 }, '#ff2d78');
      } else if (strikes >= 5 || sDmg >= 50000) {
        this.broadcastGalaxyActivity('boss_strike', `👾 ${_bossPilotName} struck Quantum Leviathan for ${sDmg.toLocaleString()} DMG${sCrits > 0 ? ` (${sCrits} CRIT!)` : ''}`, { x: 3000, y: 3000 }, '#ff4d79');
      }
      if (this.livePresenceChannel && typeof this.livePresenceChannel.send === 'function') {
        const st = (window.appState && window.appState.state) || {};
        this.livePresenceChannel.send({
          type: 'broadcast',
          event: 'boss_strike',
          payload: {
            playerId: pid,
            username: st.username || pid.slice(0, 8),
            fromX: Math.round(this.ship2D.x),
            fromY: Math.round(this.ship2D.y),
            strikes,
            damage: sDmg,
            crits: sCrits,
            boss_level: res.boss_level,
            boss_current_hp: res.boss_current_hp,
            boss_max_hp: res.boss_max_hp,
            weekly_pool_pgt: res.weekly_pool_pgt
          }
        }).catch(() => {});
      }
    } catch (err) {
      console.warn('[PolySpaceGalaxy] strikeWorldBoss2D error:', err);
      this.showToast('⚠️ Network error striking Quantum Leviathan.');
    } finally {
      unlock();
    }
  }

  updateBossVfx(dt) {
    const vfx = this.bossVfx;
    if (!vfx) return;
    if (vfx.hitFlash > 0) vfx.hitFlash = Math.max(0, vfx.hitFlash - dt * 3.4);
    vfx.recoilX *= Math.max(0, 1 - dt * 8);
    vfx.recoilY *= Math.max(0, 1 - dt * 8);
    for (let i = vfx.pendingSalvos.length - 1; i >= 0; i--) {
      vfx.pendingSalvos[i].delay -= dt;
      if (vfx.pendingSalvos[i].delay <= 0) {
        const fn = vfx.pendingSalvos[i].fn;
        vfx.pendingSalvos.splice(i, 1);
        fn();
      }
    }
    for (let i = vfx.beams.length - 1; i >= 0; i--) {
      vfx.beams[i].life -= dt;
      if (vfx.beams[i].life <= 0) vfx.beams.splice(i, 1);
    }
    for (let i = vfx.shockwaves.length - 1; i >= 0; i--) {
      const sw = vfx.shockwaves[i];
      sw.life -= dt;
      sw.r = sw.maxR * (1 - sw.life / sw.maxLife);
      if (sw.life <= 0) vfx.shockwaves.splice(i, 1);
    }
    for (let i = vfx.sparks.length - 1; i >= 0; i--) {
      const sp = vfx.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= 0.94;
      sp.vy *= 0.94;
      sp.life -= dt;
      if (sp.life <= 0) vfx.sparks.splice(i, 1);
    }
    for (let i = vfx.popups.length - 1; i >= 0; i--) {
      const pp = vfx.popups[i];
      pp.y -= 38 * dt;
      pp.life -= dt;
      if (pp.life <= 0) vfx.popups.splice(i, 1);
    }
  }

  drawWorldBoss2D(ctx, zoom = 1) {
    const wb = this.worldBoss;
    const vfx = this.bossVfx;
    if (!wb) return;
    const t = performance.now() / 1000;
    const bRad = this._getBossRadius();
    const bx = wb.x + (vfx ? vfx.recoilX : 0);
    const by = wb.y + (vfx ? vfx.recoilY : 0);
    const isSlain = wb.hp <= 0;
    const breath = isSlain ? 0.96 : (1 + Math.sin(t * 2.3) * 0.035);
    const flash = vfx ? vfx.hitFlash : 0;

    ctx.save();

    // 1. Void Singularity Aura (dimmed cold ember haze when slain)
    const auraR = bRad * (isSlain ? 1.65 : 2.15);
    const aura = ctx.createRadialGradient(bx, by, bRad * 0.2, bx, by, auraR);
    if (isSlain) {
      aura.addColorStop(0, flash > 0.1 ? `rgba(255, 255, 255, ${0.3 * flash})` : 'rgba(71, 85, 105, 0.24)');
      aura.addColorStop(0.55, 'rgba(30, 41, 59, 0.12)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      aura.addColorStop(0, flash > 0.1 ? `rgba(255, 255, 255, ${0.35 * flash})` : 'rgba(255, 0, 119, 0.34)');
      aura.addColorStop(0.55, 'rgba(189, 0, 255, 0.16)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(bx, by, auraR, 0, Math.PI * 2);
    ctx.fill();

    // 2. Cosmic Containment Rings (broken & halted when slain)
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(isSlain ? 0.35 : t * 0.45);
    ctx.strokeStyle = isSlain ? 'rgba(100, 116, 139, 0.35)' : 'rgba(255, 0, 119, 0.55)';
    ctx.lineWidth = 2.2 / Math.sqrt(Math.max(0.2, zoom));
    ctx.setLineDash(isSlain ? [10, 24] : [16, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, bRad * 1.38, 0, Math.PI * 2);
    ctx.stroke();
    if (!isSlain) {
      ctx.rotate(-t * 1.05);
      ctx.strokeStyle = 'rgba(189, 0, 255, 0.45)';
      ctx.setLineDash([8, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, bRad * 1.18, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    // 3. 8 Plasma Tentacles (limp & darkened when slain, undulating when alive)
    ctx.save();
    ctx.translate(bx, by);
    if (isSlain) ctx.rotate(0.16);
    ctx.scale(breath, breath);
    const tentWidth = Math.max(5.5, bRad * 0.068);
    for (let i = 0; i < 8; i++) {
      const baseAng = (Math.PI * 2 * i) / 8 + (isSlain ? 0 : Math.sin(t * 0.6 + i) * 0.08);
      const wave1 = isSlain ? (i % 2 === 0 ? 10 : -10) : Math.sin(t * 3.1 + i * 1.3) * (bRad * 0.19);
      const wave2 = isSlain ? (i % 2 === 0 ? 18 : -14) : Math.cos(t * 2.6 + i * 1.7) * (bRad * 0.25);
      const r1 = bRad * 0.58;
      const r2 = bRad * (isSlain ? 0.92 : 1.02);
      const r3 = bRad * (isSlain ? 1.18 : 1.38);
      const x1 = Math.cos(baseAng) * r1;
      const y1 = Math.sin(baseAng) * r1;
      const cx1 = Math.cos(baseAng) * r2 - Math.sin(baseAng) * wave1;
      const cy1 = Math.sin(baseAng) * r2 + Math.cos(baseAng) * wave1 + (isSlain ? 12 : 0);
      const x2 = Math.cos(baseAng) * r3 - Math.sin(baseAng) * wave2;
      const y2 = Math.sin(baseAng) * r3 + Math.cos(baseAng) * wave2 + (isSlain ? 24 : 0);

      ctx.strokeStyle = flash > 0.25 ? '#ffffff' : (isSlain ? '#475569' : (i % 2 === 0 ? '#ff0077' : '#a855f7'));
      ctx.lineWidth = tentWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx1, cy1, x2, y2);
      ctx.stroke();

      ctx.fillStyle = isSlain ? '#64748b' : (i % 2 === 0 ? '#ffd700' : '#00f0ff');
      ctx.beginPath();
      ctx.arc(x2, y2, Math.max(3.5, bRad * 0.044), 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Armored Bio-Mechanical Leviathan Carapace
    const hullGrad = ctx.createRadialGradient(-bRad * 0.16, -bRad * 0.18, bRad * 0.08, 0, 0, bRad * 0.85);
    if (isSlain) {
      hullGrad.addColorStop(0, flash > 0.2 ? '#ffffff' : '#1e293b');
      hullGrad.addColorStop(0.55, flash > 0.2 ? '#94a3b8' : '#0f172a');
      hullGrad.addColorStop(1, '#020617');
    } else {
      hullGrad.addColorStop(0, flash > 0.2 ? '#ffffff' : '#3b0764');
      hullGrad.addColorStop(0.55, flash > 0.2 ? '#ff7597' : '#1e062c');
      hullGrad.addColorStop(1, '#090312');
    }
    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = flash > 0.2 ? '#ffffff' : (isSlain ? '#64748b' : '#ff2d78');
    ctx.lineWidth = Math.max(3, bRad * 0.036);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
      const rr = bRad * (i % 2 === 0 ? 0.78 : 0.66);
      const vx = Math.cos(a) * rr;
      const vy = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fractured Battle-Damage Cracks when Slain
    if (isSlain) {
      ctx.strokeStyle = 'rgba(255, 77, 121, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-bRad * 0.42, -bRad * 0.24);
      ctx.lineTo(-bRad * 0.15, -bRad * 0.06);
      ctx.lineTo(-bRad * 0.28, bRad * 0.18);
      ctx.moveTo(bRad * 0.36, -bRad * 0.12);
      ctx.lineTo(bRad * 0.14, bRad * 0.08);
      ctx.lineTo(bRad * 0.32, bRad * 0.34);
      ctx.stroke();
    }

    // Twin Mandible Blades (dimmed when slain)
    ctx.fillStyle = isSlain ? '#475569' : '#ff0055';
    ctx.beginPath();
    ctx.moveTo(-bRad * 0.27, bRad * 0.48); ctx.lineTo(-bRad * 0.44, bRad * 0.77); ctx.lineTo(-bRad * 0.15, bRad * 0.64); ctx.closePath();
    ctx.moveTo(bRad * 0.27, bRad * 0.48);  ctx.lineTo(bRad * 0.44, bRad * 0.77);  ctx.lineTo(bRad * 0.15, bRad * 0.64);  ctx.closePath();
    ctx.fill();

    // 5. Singularity Core Eye (Extinguished X-eye when Slain, Tracking Eye when Alive)
    if (isSlain) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, bRad * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Dead X mark inside eye
      const xr = bRad * 0.14;
      ctx.strokeStyle = '#ff4d79';
      ctx.lineWidth = Math.max(3, bRad * 0.04);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-xr, -xr); ctx.lineTo(xr, xr);
      ctx.moveTo(xr, -xr);  ctx.lineTo(-xr, xr);
      ctx.stroke();
    } else {
      const eyeAng = Math.atan2(this.ship2D.y - by, this.ship2D.x - bx);
      const pupilX = Math.cos(eyeAng) * (bRad * 0.085);
      const pupilY = Math.sin(eyeAng) * (bRad * 0.085);
      const eyeR = bRad * 0.31;
      const eyeGrad = ctx.createRadialGradient(0, 0, bRad * 0.04, 0, 0, eyeR);
      eyeGrad.addColorStop(0, '#fff7ed');
      eyeGrad.addColorStop(0.35, '#ffd700');
      eyeGrad.addColorStop(0.75, '#ff0055');
      eyeGrad.addColorStop(1, 'rgba(189, 0, 255, 0)');
      ctx.fillStyle = eyeGrad;
      ctx.beginPath();
      ctx.arc(0, 0, eyeR + Math.sin(t * 5) * 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#05020a';
      ctx.beginPath();
      ctx.ellipse(pupilX, pupilY, bRad * 0.058, bRad * 0.135, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 6. Overhead Nameplate & Live HP Bar (EMPTY 0% bar when Slain!)
    const uiScale = Math.max(0.85, 1.0 / Math.sqrt(Math.max(0.18, zoom)));
    const barW = 164 * uiScale;
    const barH = 9 * uiScale;
    const barX = bx - barW / 2;
    const barY = by - bRad * 1.48 - 18 * uiScale;
    const hpPct = isSlain ? 0 : Math.min(1, Math.max(0, wb.hp / Math.max(1, wb.maxHp)));

    ctx.fillStyle = isSlain ? '#94a3b8' : '#ff2d78';
    ctx.font = `900 ${Math.round(12.5 * uiScale)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(`👾 QUANTUM LEVIATHAN • LVL ${wb.level}${isSlain ? ' (SLAIN)' : ''}`, bx, barY - 6 * uiScale);

    ctx.fillStyle = 'rgba(5, 8, 22, 0.9)';
    ctx.strokeStyle = isSlain ? '#64748b' : '#ff0077';
    ctx.lineWidth = 1.5 * uiScale;
    ctx.fillRect(barX, barY, barW, barH);
    if (hpPct > 0) {
      const fillGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      fillGrad.addColorStop(0, '#ff0055');
      fillGrad.addColorStop(1, '#bd00ff');
      ctx.fillStyle = fillGrad;
      ctx.fillRect(barX, barY, barW * hpPct, barH);
    }
    ctx.strokeRect(barX, barY, barW, barH);

    ctx.fillStyle = isSlain ? '#00ff88' : '#fde047';
    ctx.font = `bold ${Math.round(10 * uiScale)}px monospace`;
    const hpLine = isSlain
      ? `💀 0 / ${Math.round(wb.maxHp).toLocaleString()} HP • 🏆 ${wb.poolPgt.toLocaleString()} PGT Pool`
      : `${Math.round(wb.hp).toLocaleString()} / ${Math.round(wb.maxHp).toLocaleString()} HP (${(hpPct * 100).toFixed(1)}%)`;
    ctx.fillText(hpLine, bx, barY + barH + 13 * uiScale);

    // 7. Live Strike VFX (Plasma Beams, Shockwaves, Sparks, Floating Damage Numbers)
    if (vfx) {
      for (const bm of vfx.beams) {
        const a = Math.max(0, bm.life / bm.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = bm.color;
        ctx.lineWidth = (bm.width + 4) * uiScale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bm.x1, bm.y1);
        ctx.lineTo(bm.x2, bm.y2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = bm.width * 0.55 * uiScale;
        ctx.beginPath();
        ctx.moveTo(bm.x1, bm.y1);
        ctx.lineTo(bm.x2, bm.y2);
        ctx.stroke();
        ctx.restore();
      }
      for (const sw of vfx.shockwaves) {
        const a = Math.max(0, sw.life / sw.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 3.5 * uiScale;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (const sp of vfx.sparks) {
        const a = Math.max(0, sp.life / sp.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * uiScale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (const pp of vfx.popups) {
        const a = Math.max(0, Math.min(1, pp.life / (pp.maxLife * 0.45)));
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = `900 ${Math.round((pp.big ? 16 : 13) * uiScale)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#020617';
        ctx.fillText(pp.text, pp.x + 1.5, pp.y + 1.5);
        ctx.fillStyle = pp.color;
        ctx.fillText(pp.text, pp.x, pp.y);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  getPilotRank(xp) {
    if (xp >= 250000) return { title: 'Galactic Legend', icon: '👑', color: '#ffd700' };
    if (xp >= 100000) return { title: 'Fleet Admiral', icon: '💎', color: '#c084fc' };
    if (xp >= 40000) return { title: 'Star Commander', icon: '🔥', color: '#ff4d79' };
    if (xp >= 15000) return { title: 'Ace Pilot', icon: '⭐', color: '#f59e0b' };
    if (xp >= 5000) return { title: 'Vanguard', icon: '🔷', color: '#38bdf8' };
    if (xp >= 1000) return { title: 'Ensign', icon: '🟢', color: '#00ff88' };
    return { title: 'Cadet', icon: '🔹', color: '#94a3b8' };
  }

  _getCodexKillsMap() {
    let map = {};
    try {
      const ls = localStorage.getItem('polyspace_codex_kills');
      if (ls) Object.assign(map, JSON.parse(ls) || {});
    } catch (_) {}
    const psKills = window.polySpace && window.polySpace.state && window.polySpace.state.codexKills;
    if (psKills && typeof psKills === 'object') {
      for (const k of Object.keys(psKills)) {
        map[k] = Math.max(Number(map[k] || 0), Number(psKills[k] || 0));
      }
    }
    const stKills = window.appState && window.appState.state && window.appState.state.spaceState && window.appState.state.spaceState.codexKills;
    if (stKills && typeof stKills === 'object') {
      for (const k of Object.keys(stKills)) {
        map[k] = Math.max(Number(map[k] || 0), Number(stKills[k] || 0));
      }
    }
    return map;
  }

  _getCodexKeyForEnemy(e) {
    if (!e) return 'scout_interceptor';
    if (e.isSingularityBoss) return 'boss_singularity';
    if (e.isBoss) {
      if (e.bossType === 'carrier') return 'boss_carrier';
      if (e.bossType === 'twins') return 'boss_twins';
      if (e.bossType === 'juggernaut') return 'boss_juggernaut';
      return 'boss_siege';
    }
    if (e.archetype === 'swarm') return 'swarm';
    if (e.archetype === 'sniper') return 'sniper';
    if (e.archetype === 'shielded') return 'shielded';
    if (e.archetype === 'missile') return 'missile';
    if (e.color === '#f59e0b') return 'heavy_raider';
    return 'scout_interceptor';
  }

  _recordCodexKill(e) {
    const key = this._getCodexKeyForEnemy(e);
    const map = this._getCodexKillsMap();
    map[key] = Number(map[key] || 0) + 1;
    try { localStorage.setItem('polyspace_codex_kills', JSON.stringify(map)); } catch (_) {}
    if (window.polySpace && window.polySpace.state) {
      window.polySpace.state.codexKills = { ...map };
    }
    if (window.appState && window.appState.state && window.appState.state.spaceState) {
      window.appState.state.spaceState.codexKills = { ...map };
    }
  }

  awardCombatXp(amount, isKill = false) {
    if (!amount || amount <= 0) return;
    this.combatXpAllTime += amount;
    this.combatXpWeekly += amount;
    if (isKill) {
      this.totalKills += 1;
      this.missionKills = (this.missionKills || 0) + 1;
    }
    const rk = this.getPilotRank(this.combatXpAllTime);
    const badge = document.getElementById('hud-rank-badge');
    if (badge) badge.innerText = `${rk.icon} ${rk.title} • ${this.combatXpAllTime.toLocaleString()} XP`;
  }

  openRankLeaderboard() {
    document.getElementById('rank-modal').style.display = 'flex';
    this.switchRankTab(this.rankTab || 'power');
  }

  switchRankTab(tab) {
    const validTabs = ['power', 'mined', 'minerals', 'weekly', 'alltime', 'duels'];
    this.rankTab = validTabs.includes(tab) ? tab : 'power';
    validTabs.forEach((t) => {
      const btn = document.getElementById(`tab-rank-${t}`);
      if (btn) btn.classList.toggle('active', this.rankTab === t);
    });
    this.renderRankLeaderboard();
  }

  async renderRankLeaderboard() {
    this.updateUpgrades();
    const subEl = document.getElementById('rank-modal-subtitle');
    const titleEl = document.getElementById('rank-modal-title');
    if (this.rankTab === 'duels') {
      if (subEl) subEl.innerText = 'COLOSSEUM PRIME • +25 WIN / -15 LOSS / +5 DRAW (WAGERED ≥ 25 PGT)';
      if (titleEl) titleEl.innerText = '⚔️ ARENA DUEL LEADERBOARD';
      await this.renderDuelRankLeaderboard();
      return;
    }
    if (this.rankTab === 'power' || this.rankTab === 'mined' || this.rankTab === 'minerals') {
      if (subEl) subEl.innerText = 'FLEET POWER • W / L / C / S / T MODULES & MINING OUTPUT';
      if (titleEl) {
        titleEl.innerText = this.rankTab === 'mined'
          ? '💎 TOP POLYSPACE PGT EARNERS'
          : (this.rankTab === 'minerals' ? '🪨 TOP POLYSPACE MINERAL MINERS' : '🏆 TOP FLEET POWER LEADERBOARD');
      }
      await this.renderFleetRankLeaderboard(this.rankTab);
      return;
    }

    if (subEl) subEl.innerText = 'COMBAT XP • KILLS & TACTICAL DUELS';
    if (titleEl) titleEl.innerText = '🏆 ACE PILOT COMBAT RANKING';

    const myRank = this.getPilotRank(this.combatXpAllTime);
    document.getElementById('rank-my-summary').innerHTML = `
      <span><strong>Your Rank:</strong> <span style="color:${myRank.color}; font-weight:900;">${myRank.icon} ${myRank.title}</span> &nbsp;<span style="font-size:0.7rem; padding:1px 6px; border-radius:4px; background:rgba(56,189,248,0.14); border:1px solid rgba(56,189,248,0.35); color:#38bdf8;">🛡️ S${this.shieldLevel}</span> <span style="font-size:0.7rem; padding:1px 6px; border-radius:4px; background:rgba(255,77,121,0.14); border:1px solid rgba(255,77,121,0.35); color:#ff4d79;">☄️ T${this.turretLevel}</span></span>
      <span>Weekly: <strong style="color:#00ff88;">${this.combatXpWeekly.toLocaleString()} XP</strong> • All-Time: <strong style="color:#ffd700;">${this.combatXpAllTime.toLocaleString()} XP</strong> • Kills: <strong>${this.totalKills}</strong></span>
    `;

    const wrapEl = document.getElementById('rank-table-wrap');
    const isWeekly = this.rankTab === 'weekly';
    const mode = isWeekly ? 'weekly' : 'alltime';
    if (wrapEl) {
      wrapEl.innerHTML = '<div style="text-align:center; padding:18px; color:#94a3b8;">⏳ Loading live Ace Pilot rankings...</div>';
    }

    const { sb, pid } = this._getSupabaseAndPlayerId();
    let rows = [];
    if (sb) {
      try {
        const { data, error } = await sb.rpc('get_polyspace_combat_leaderboard', {
          p_mode: mode,
          p_limit: 50
        });
        if (!error && data && data.success && Array.isArray(data.rows)) {
          rows = data.rows.map((r) => {
            const rPid = String(r.player_id || '').toLowerCase();
            const isMe = Boolean(pid && rPid === pid);
            const rawName = r.username || (rPid.length > 10 ? `${rPid.slice(0, 6)}…${rPid.slice(-4)}` : (rPid || 'Pilot'));
            const safeName = typeof window.escapeHtml === 'function'
              ? window.escapeHtml(rawName)
              : rawName.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
            return {
              name: isMe ? `${safeName} (You)` : safeName,
              isMe,
              xp: Number(r.xp || 0),
              pgtEarned: Number(r.pgt_earned || 0),
              totalXp: Number(r.combat_xp_total || r.xp || 0),
              kills: Number(r.kills || 0),
              cleared: Number(r.cleared || 0),
              shield: Number(r.shield_level || 1),
              turret: Number(r.turret_level || 1)
            };
          });
        }
      } catch (err) {
        console.warn('[PolySpaceGalaxy] get_polyspace_combat_leaderboard error:', err);
      }
    }

    if (!wrapEl) return;
    if (rows.length === 0) {
      wrapEl.innerHTML = `<div style="text-align:center; padding:22px 12px; color:#94a3b8;">
        🚀 No ${isWeekly ? 'Weekly Sprint' : 'All-Time'} combat clears yet — launch a 3D Solar System mission to claim <strong>#1</strong>!
      </div>`;
      return;
    }

    let html = `<table style="width:100%; border-collapse:collapse;">
      <tr style="color:#94a3b8; border-bottom:1px solid rgba(255,255,255,0.12); text-align:left;">
        <th style="padding:6px;">#</th>
        <th style="padding:6px;">Pilot & Rank</th>
        <th style="padding:6px; text-align:center;">Ship</th>
        <th style="padding:6px; text-align:right;">PGT</th>
        <th style="padding:6px; text-align:right;">${isWeekly ? 'Weekly XP' : 'All-Time XP'}</th>
        <th style="padding:6px; text-align:right;">Kills</th>
        <th style="padding:6px; text-align:right;">Sys</th>
      </tr>`;
    rows.forEach((r, idx) => {
      const rk = this.getPilotRank(r.totalXp);
      const bg = r.isMe ? 'rgba(0,240,255,0.14)' : (idx % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent');
      html += `<tr style="background:${bg}; border-bottom:1px solid rgba(255,255,255,0.05);">
        <td style="padding:6px; font-weight:900; color:${idx < 3 ? '#ffd700' : '#94a3b8'};">#${idx + 1}</td>
        <td style="padding:6px; font-weight:${r.isMe ? '900' : '700'}; color:${r.isMe ? '#00f0ff' : '#fff'};">${r.name} <span style="font-size:0.68rem; color:${rk.color};">${rk.icon} ${rk.title}</span></td>
        <td style="padding:6px; text-align:center; white-space:nowrap;">
          <span title="Quantum Shield Level" style="font-size:0.66rem; font-weight:800; padding:1px 5px; border-radius:4px; background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.32); color:#38bdf8;">🛡️${r.shield}</span>
          <span title="Plasma Turrets Level" style="font-size:0.66rem; font-weight:800; padding:1px 5px; border-radius:4px; background:rgba(255,77,121,0.12); border:1px solid rgba(255,77,121,0.32); color:#ff4d79;">☄️${r.turret}</span>
        </td>
        <td style="padding:6px; text-align:right; font-family:monospace; font-weight:800; color:#ffd700; white-space:nowrap;">${Math.round(r.pgtEarned).toLocaleString()}</td>
        <td style="padding:6px; text-align:right; font-family:monospace; font-weight:800; color:${isWeekly ? '#00ff88' : '#ffd700'};">${r.xp.toLocaleString()}</td>
        <td style="padding:6px; text-align:right; font-family:monospace;">${r.kills.toLocaleString()}</td>
        <td style="padding:6px; text-align:right; font-family:monospace; color:#cbd5e1;">${r.cleared}/50</td>
      </tr>`;
    });
    html += '</table>';
    wrapEl.innerHTML = html;
  }

  async renderDuelRankLeaderboard() {
    const summaryEl = document.getElementById('rank-my-summary');
    const wrapEl = document.getElementById('rank-table-wrap');
    if (wrapEl) {
      wrapEl.innerHTML = '<div style="text-align:center; padding:18px; color:#94a3b8;">⏳ Loading live Arena Duel rankings...</div>';
    }
    const { sb, pid } = this._getSupabaseAndPlayerId();
    const pidLow = String(pid || '').toLowerCase();
    let rows = [];
    let myEntry = null;
    if (sb) {
      try {
        const { data, error } = await sb.rpc('get_polyspace_duel_leaderboard', {
          p_limit: 50,
          p_player_id: pid || null
        });
        if (!error && data && data.success) {
          rows = Array.isArray(data.rows) ? data.rows : [];
          myEntry = data.my_entry || null;
        }
      } catch (err) {
        console.warn('[PolySpaceGalaxy] get_polyspace_duel_leaderboard error:', err);
      }
    }

    if (summaryEl) {
      if (myEntry) {
        const net = Number(myEntry.net_pgt || 0);
        const netCol = net >= 0 ? '#00ff88' : '#ff4d79';
        const netTxt = (net >= 0 ? '+' : '') + net.toLocaleString(undefined, { maximumFractionDigits: 2 });
        summaryEl.innerHTML = `
          <span><strong>Your Arena Rank:</strong> <span style="color:#ffd700; font-weight:900;">#${myEntry.rank}</span> • <strong style="color:#00f0ff;">${Number(myEntry.arena_score || 0).toLocaleString()} pts</strong></span>
          <span><strong style="color:#00ff88;">${myEntry.wins}W</strong>-<strong style="color:#ff4d79;">${myEntry.losses}L</strong>-<strong style="color:#ffd700;">${myEntry.draws}D</strong> (${Number(myEntry.win_pct || 0).toFixed(1)}%) • Net: <strong style="color:${netCol};">${netTxt} PGT</strong></span>
        `;
      } else {
        summaryEl.innerHTML = `
          <span style="color:#cbd5e1;">Unranked — fight a wagered duel (<strong>≥ 25 PGT</strong>) at Colosseum Prime!</span>
          <button type="button" class="btn" style="padding:3px 9px; font-size:0.72rem; border-color:#ff4d79; color:#fda4af;" onclick="document.getElementById('rank-modal').style.display='none'; window.PolySpaceGalaxy.instance.flyToDuelArena(true);">⚔️ Go to Arena</button>
        `;
      }
    }

    if (!wrapEl) return;
    if (rows.length === 0) {
      wrapEl.innerHTML = `<div style="text-align:center; padding:22px 12px; color:#94a3b8;">
        ⚔️ No ranked wagered duels (≥ 25 PGT) completed yet — visit <strong>Colosseum Prime</strong> to claim <strong>#1</strong>!
      </div>`;
      return;
    }

    let html = `<table style="width:100%; border-collapse:collapse;">
      <tr style="color:#94a3b8; border-bottom:1px solid rgba(255,255,255,0.12); text-align:left;">
        <th style="padding:6px;">#</th>
        <th style="padding:6px;">Pilot</th>
        <th style="padding:6px; text-align:right;">Score</th>
        <th style="padding:6px; text-align:center;">W-L-D</th>
        <th style="padding:6px; text-align:right;">Win %</th>
        <th style="padding:6px; text-align:right;">Net PGT</th>
      </tr>`;
    rows.forEach((r, idx) => {
      const rPid = String(r.player_id || '').toLowerCase();
      const isMe = Boolean(pidLow && rPid === pidLow);
      const rawName = r.username || (rPid.length > 10 ? `${rPid.slice(0, 6)}…${rPid.slice(-4)}` : (rPid || 'Pilot'));
      const safeName = typeof window.escapeHtml === 'function'
        ? window.escapeHtml(rawName)
        : rawName.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const medal = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : `#${r.rank || (idx + 1)}`));
      const bg = isMe ? 'rgba(0,240,255,0.14)' : (idx % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent');
      const net = Number(r.net_pgt || 0);
      const netCol = net >= 0 ? '#00ff88' : '#ff4d79';
      const netTxt = (net >= 0 ? '+' : '') + net.toLocaleString(undefined, { maximumFractionDigits: 2 });
      html += `<tr style="background:${bg}; border-bottom:1px solid rgba(255,255,255,0.05);">
        <td style="padding:6px; font-weight:900; color:${idx < 3 ? '#ffd700' : '#94a3b8'};">${medal}</td>
        <td style="padding:6px; font-weight:${isMe ? '900' : '700'}; color:${isMe ? '#00f0ff' : '#fff'};">${safeName}${isMe ? ' (You)' : ''}</td>
        <td style="padding:6px; text-align:right; font-family:monospace; font-weight:900; color:#ffd700;">${Number(r.arena_score || 0).toLocaleString()}</td>
        <td style="padding:6px; text-align:center; font-family:monospace; font-size:0.74rem; white-space:nowrap;"><span style="color:#00ff88;">${r.wins}</span>-<span style="color:#ff4d79;">${r.losses}</span>-<span style="color:#ffd700;">${r.draws}</span></td>
        <td style="padding:6px; text-align:right; font-family:monospace; color:#38bdf8;">${Number(r.win_pct || 0).toFixed(1)}%</td>
        <td style="padding:6px; text-align:right; font-family:monospace; font-weight:800; color:${netCol}; white-space:nowrap;">${netTxt}</td>
      </tr>`;
    });
    html += '</table>';
    wrapEl.innerHTML = html;
  }

  async renderFleetRankLeaderboard(mode = 'power') {
    const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
    const myWarp = Math.max(1, parseInt(ps.warpLevel || this.warpLevel, 10) || 1);
    const myLaser = Math.max(1, parseInt(ps.laserLevel, 10) || 1);
    const myCargo = Math.max(1, parseInt(ps.cargoLevel, 10) || 1);
    const myShield = Math.max(1, parseInt(ps.shieldLevel || this.shieldLevel, 10) || 1);
    const myTurret = Math.max(1, parseInt(ps.turretLevel || this.turretLevel, 10) || 1);
    const myPower = Math.max(100, Number(ps.fleetPower || (window.polySpace && typeof window.polySpace.getFleetPower === 'function' ? window.polySpace.getFleetPower() : 100)) || 100);
    const myPgtMined = Math.max(0, Number(ps.pgtMinedTotal) || 0);
    const myMineralsMined = Math.max(0, parseInt(ps.mineralsMinedTotal, 10) || 0);

    const summaryEl = document.getElementById('rank-my-summary');
    if (summaryEl) {
      summaryEl.innerHTML = `
        <span style="display:flex; flex-wrap:wrap; align-items:center; gap:4px;">
          <strong>Your Fleet:</strong>
          <span style="font-size:0.68rem; font-weight:700; padding:1px 6px; border-radius:4px; background:rgba(0,240,255,0.1); border:1px solid rgba(0,240,255,0.28); color:#67e8f9;">🚀 W${myWarp}</span>
          <span style="font-size:0.68rem; font-weight:700; padding:1px 6px; border-radius:4px; background:rgba(255,153,0,0.1); border:1px solid rgba(255,153,0,0.3); color:#fdba74;">🔫 L${myLaser}</span>
          <span style="font-size:0.68rem; font-weight:700; padding:1px 6px; border-radius:4px; background:rgba(0,255,136,0.1); border:1px solid rgba(0,255,136,0.28); color:#86efac;">📦 C${myCargo}</span>
          <span style="font-size:0.68rem; font-weight:700; padding:1px 6px; border-radius:4px; background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.32); color:#38bdf8;">🛡️ S${myShield}</span>
          <span style="font-size:0.68rem; font-weight:700; padding:1px 6px; border-radius:4px; background:rgba(255,77,121,0.12); border:1px solid rgba(255,77,121,0.32); color:#ff4d79;">☄️ T${myTurret}</span>
        </span>
        <span>Power: <strong style="color:#00f0ff;">⚡ ${Math.round(myPower).toLocaleString()}</strong> • Mined: <strong style="color:#ffd700;">💎 ${myPgtMined.toLocaleString(undefined, { maximumFractionDigits: 2 })} PGT</strong> • <strong style="color:#86efac;">🪨 ${myMineralsMined.toLocaleString()}</strong></span>
      `;
    }

    const wrapEl = document.getElementById('rank-table-wrap');
    if (!wrapEl) return;

    const nowMs = Date.now();
    let mapped = null;
    if (this._rankFleetCache && (nowMs - this._rankFleetCacheAt < 45000)) {
      mapped = this._rankFleetCache.slice();
    } else if (window.polySpace && Array.isArray(window.polySpace._fleetLbCachedMapped) && window.polySpace._fleetLbCachedMapped.length > 0) {
      mapped = window.polySpace._fleetLbCachedMapped.slice();
    }

    if (!mapped) {
      wrapEl.innerHTML = '<div style="text-align:center; padding:18px; color:#94a3b8;">⏳ Loading live Fleet Power rankings...</div>';
      const { sb } = this._getSupabaseAndPlayerId();
      let rawData = [];
      if (sb) {
        try {
          const { data: rpcData, error: rpcErr } = await sb.rpc('get_fleet_power_leaderboard', { p_limit: 500 });
          if (rpcData && !rpcErr && Array.isArray(rpcData)) {
            rawData = rpcData;
          } else {
            const { data } = await sb
              .from('users')
              .select('player_id, linked_wallet_address, user_id, username, vip_until, vip_level, equipped_starship, is_banned, space_state')
              .not('space_state', 'is', null)
              .limit(1000);
            if (Array.isArray(data)) rawData = data;
          }
        } catch (err) {
          console.warn('[PolySpaceGalaxy] Fleet leaderboard load error:', err);
        }
      }

      const activePId = (window.appState && window.appState.state ? (window.appState.state.playerId || '') : '').toLowerCase();
      const activeLinked = (window.appState && window.appState.state ? (window.appState.state.linkedWalletAddress || window.appState.state.walletAddress || '') : '').toLowerCase();
      const activeUName = (window.appState && window.appState.state ? (window.appState.state.username || '') : '').toLowerCase();

      let userFound = false;
      const seenIdentities = new Set();
      mapped = [];

      rawData.forEach((u) => {
        if (u.is_banned === true) return;
        let isUser = window.checkIsUserRow ? window.checkIsUserRow(u) : false;
        if (!isUser) {
          const uPid = (u.player_id || '').toLowerCase();
          const uLinked = (u.linked_wallet_address || '').toLowerCase();
          const uName = (u.username || '').toLowerCase();
          if (uPid && activePId && uPid === activePId) isUser = true;
          else if (uLinked && activeLinked && uLinked === activeLinked) isUser = true;
          else if (uName && activeUName && uName === activeUName) isUser = true;
        }
        if (isUser) userFound = true;

        const identityKey = (u.user_id || u.player_id || u.linked_wallet_address || u.username || '').toLowerCase();
        if (identityKey && seenIdentities.has(identityKey)) return;
        if (identityKey) seenIdentities.add(identityKey);

        const ss = (u.space_state && typeof u.space_state === 'object') ? u.space_state : {};
        const power = (u.fleet_power != null ? parseInt(u.fleet_power, 10) : parseInt(ss.fleetPower, 10)) || 100;
        const warpLevel = Math.max(1, parseInt(ss.warpLevel, 10) || 1);
        const laserLevel = Math.max(1, parseInt(ss.laserLevel, 10) || 1);
        const cargoLevel = Math.max(1, parseInt(ss.cargoLevel, 10) || 1);
        const shieldLevel = Math.max(1, parseInt(ss.shieldLevel, 10) || 1);
        const turretLevel = Math.max(1, parseInt(ss.turretLevel, 10) || 1);
        const pgtMined = Math.max(0, parseFloat(ss.pgtMinedTotal) || 0);
        const mineralsMined = Math.max(0, parseInt(ss.mineralsMinedTotal, 10) || 0);

        mapped.push({
          rawUser: u,
          playerId: u.player_id || '',
          power: isUser ? Math.max(power, Math.round(myPower)) : power,
          warpLevel: isUser ? Math.max(warpLevel, myWarp) : warpLevel,
          laserLevel: isUser ? Math.max(laserLevel, myLaser) : laserLevel,
          cargoLevel: isUser ? Math.max(cargoLevel, myCargo) : cargoLevel,
          shieldLevel: isUser ? Math.max(shieldLevel, myShield) : shieldLevel,
          turretLevel: isUser ? Math.max(turretLevel, myTurret) : turretLevel,
          pgtMined: isUser ? Math.max(pgtMined, myPgtMined) : pgtMined,
          mineralsMined: isUser ? Math.max(mineralsMined, myMineralsMined) : mineralsMined,
          isUser
        });
      });

      if (!userFound && window.appState && window.appState.state) {
        const uState = window.appState.state;
        const pidVal = uState.playerId || uState.walletAddress || '';
        mapped.push({
          rawUser: {
            player_id: pidVal,
            linked_wallet_address: uState.linkedWalletAddress || uState.walletAddress || '',
            username: uState.username || '',
            vip_until: uState.vipUntil || null,
            vip_level: uState.vipLevel || 0,
            equipped_starship: uState.equippedStarship || null
          },
          playerId: pidVal,
          power: Math.round(myPower),
          warpLevel: myWarp,
          laserLevel: myLaser,
          cargoLevel: myCargo,
          shieldLevel: myShield,
          turretLevel: myTurret,
          pgtMined: myPgtMined,
          mineralsMined: myMineralsMined,
          isUser: true
        });
      }

      if (sb && mapped.length > 0) {
        try {
          const topByPower = mapped.slice().sort((a, b) => b.power - a.power).slice(0, 20);
          const topByMined = mapped.slice().sort((a, b) => b.pgtMined - a.pgtMined).slice(0, 20);
          const topByMinerals = mapped.slice().sort((a, b) => b.mineralsMined - a.mineralsMined).slice(0, 20);
          const userEntry = mapped.find(m => m.isUser);
          const candidateIds = Array.from(new Set(
            [...topByPower, ...topByMined, ...topByMinerals, ...(userEntry ? [userEntry] : [])]
              .map(m => m.playerId)
              .filter(Boolean)
          ));
          if (candidateIds.length > 0) {
            const { data: metaRows } = await sb
              .from('users')
              .select('player_id, vip_until, vip_level, equipped_starship, is_banned')
              .in('player_id', candidateIds);
            if (Array.isArray(metaRows)) {
              const metaById = new Map();
              metaRows.forEach(r => { if (r.player_id) metaById.set(r.player_id.toLowerCase(), r); });
              for (let i = mapped.length - 1; i >= 0; i--) {
                const meta = metaById.get((mapped[i].playerId || '').toLowerCase());
                if (meta) {
                  if (meta.is_banned === true) { mapped.splice(i, 1); continue; }
                  mapped[i].rawUser = {
                    ...mapped[i].rawUser,
                    vip_until: meta.vip_until,
                    vip_level: meta.vip_level,
                    equipped_starship: meta.equipped_starship
                  };
                }
              }
            }
          }
        } catch (_) {}
      }

      this._rankFleetCache = mapped.slice();
      this._rankFleetCacheAt = Date.now();
    }

    mapped.sort((a, b) => {
      if (mode === 'mined') return (b.pgtMined !== a.pgtMined) ? (b.pgtMined - a.pgtMined) : (b.power - a.power);
      if (mode === 'minerals') return (b.mineralsMined !== a.mineralsMined) ? (b.mineralsMined - a.mineralsMined) : (b.pgtMined - a.pgtMined);
      return (b.power !== a.power) ? (b.power - a.power) : (b.pgtMined - a.pgtMined);
    });

    if (mapped.length === 0) {
      wrapEl.innerHTML = '<div style="text-align:center; padding:18px; color:#94a3b8;">No fleet commanders ranked yet. Upgrade your ship to claim #1!</div>';
      return;
    }

    const buildFleetRow = (player, rank, isPinned = false) => {
      const badge = rank === 1 ? '🥇 ' : rank === 2 ? '🥈 ' : rank === 3 ? '🥉 ' : `#${rank} `;
      const u = player.rawUser || {};
      const addr = u.linked_wallet_address || u.player_id || '';
      let nameHtml = '';
      if (window.formatLeaderboardName) {
        nameHtml = window.formatLeaderboardName(u, player.isUser, true);
      } else if (u.username && u.username.trim().length > 0) {
        nameHtml = this._escapeHtml(u.username);
      } else if (addr.length >= 10) {
        nameHtml = `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;
      } else {
        nameHtml = this._escapeHtml(addr || 'Commander');
      }

      const minedFmt = Number(player.pgtMined || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const minFmt = Number(player.mineralsMined || 0).toLocaleString();
      let primaryStat = '';
      let secondaryStat = '';
      if (mode === 'mined') {
        primaryStat = `<strong style="color:#ffd700; font-size:0.86rem;">💎 ${minedFmt} PGT</strong>`;
        secondaryStat = `<span style="color:#94a3b8; font-size:0.69rem; font-weight:700;"><span style="color:#00f0ff;">⚡ ${player.power.toLocaleString()}</span> • <span style="color:#86efac;">🪨 ${minFmt}</span></span>`;
      } else if (mode === 'minerals') {
        primaryStat = `<strong style="color:#00ff88; font-size:0.86rem;">🪨 ${minFmt} Minerals</strong>`;
        secondaryStat = `<span style="color:#94a3b8; font-size:0.69rem; font-weight:700;"><span style="color:#ffd700;">💎 ${minedFmt} PGT</span> • <span style="color:#00f0ff;">⚡ ${player.power.toLocaleString()}</span></span>`;
      } else {
        primaryStat = `<strong style="color:#00f0ff; font-size:0.86rem;">⚡ ${player.power.toLocaleString()} Power</strong>`;
        secondaryStat = `<span style="color:#94a3b8; font-size:0.69rem; font-weight:700;"><span style="color:#ffd700;">💎 ${minedFmt} PGT</span> • <span style="color:#86efac;">🪨 ${minFmt}</span></span>`;
      }

      const podiumBorder = rank === 1 ? 'rgba(255,215,0,0.5)' : rank === 2 ? 'rgba(192,192,192,0.4)' : rank === 3 ? 'rgba(205,127,50,0.4)' : 'rgba(255,255,255,0.08)';
      const rowBg = player.isUser ? 'rgba(0,240,255,0.12)' : (rank <= 3 ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.025)');
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:7px 10px; background:${rowBg}; border:1px solid ${player.isUser ? '#00f0ff' : podiumBorder}; border-radius:8px; flex-wrap:wrap; ${isPinned ? 'opacity:0.96;' : ''}">
          <div style="display:flex; flex-direction:column; gap:4px; min-width:170px; flex:1 1 200px;">
            <div style="line-height:1.35;">
              <span style="font-weight:800; margin-right:4px;">${badge}</span>${nameHtml}${player.isUser ? ' <span style="color:#00f0ff; font-size:0.72rem; font-weight:800;">(You)</span>' : ''}
            </div>
            <div style="display:flex; flex-wrap:wrap; align-items:center; gap:4px;">
              <span title="Warp Drive Level" style="font-size:0.66rem; font-weight:700; padding:1px 5px; border-radius:4px; background:rgba(0,240,255,0.1); border:1px solid rgba(0,240,255,0.28); color:#67e8f9;">🚀 W${player.warpLevel}</span>
              <span title="Mining Laser Level" style="font-size:0.66rem; font-weight:700; padding:1px 5px; border-radius:4px; background:rgba(255,153,0,0.1); border:1px solid rgba(255,153,0,0.3); color:#fdba74;">🔫 L${player.laserLevel}</span>
              <span title="Quantum Cargo Level" style="font-size:0.66rem; font-weight:700; padding:1px 5px; border-radius:4px; background:rgba(0,255,136,0.1); border:1px solid rgba(0,255,136,0.28); color:#86efac;">📦 C${player.cargoLevel}</span>
              <span title="Quantum Shield Level" style="font-size:0.66rem; font-weight:700; padding:1px 5px; border-radius:4px; background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.32); color:#38bdf8;">🛡️ S${player.shieldLevel || 1}</span>
              <span title="Plasma Turrets Level" style="font-size:0.66rem; font-weight:700; padding:1px 5px; border-radius:4px; background:rgba(255,77,121,0.12); border:1px solid rgba(255,77,121,0.32); color:#ff4d79;">☄️ T${player.turretLevel || 1}</span>
            </div>
          </div>
          <div style="display:flex; flex-direction:column; align-items:flex-end; gap:2px; white-space:nowrap;">
            ${primaryStat}
            ${secondaryStat}
          </div>
        </div>
      `;
    };

    const top20 = mapped.slice(0, 20);
    let cardsHtml = `<div style="display:flex; flex-direction:column; gap:6px;">` + top20.map((p, i) => buildFleetRow(p, i + 1, false)).join('');
    const userIdx = mapped.findIndex(p => p.isUser);
    if (userIdx >= 20) {
      cardsHtml += `<div style="font-size:0.7rem; font-weight:800; color:#00f0ff; letter-spacing:0.5px; margin-top:4px; padding-top:6px; border-top:1px dashed rgba(0,240,255,0.25);">⚡ YOUR STANDING</div>`;
      cardsHtml += buildFleetRow(mapped[userIdx], userIdx + 1, true);
    }
    cardsHtml += `</div>`;
    wrapEl.innerHTML = cardsHtml;
  }

  _applyTradeSpaceState(newSpaceState) {
    if (!newSpaceState || typeof newSpaceState !== 'object') return;
    if (window.polySpace && window.polySpace.state) {
      window.polySpace.state = { ...window.polySpace.state, ...newSpaceState };
      try { localStorage.setItem('polyspace_state', JSON.stringify(window.polySpace.state)); } catch (_) {}
      if (typeof window.polySpace.updateUI === 'function') window.polySpace.updateUI();
    }
    if (window.appState) {
      window.appState.update({ spaceState: { ...(window.appState.state && window.appState.state.spaceState), ...newSpaceState } });
    }
    this._lastDisplayedOres = null;
  }

  _getFairTradeEquivalent(offerKey, offerAmt, wantKey) {
    // Exact Planetary Ore Refinery ratios (in Iron-equivalent units):
    // 1,500 Iron = 400 Titanium (3.75), 1,000 Titanium = 300 Quantum (12.5), 5,000 Quantum = 2 Rare PGT Ore (31,250)
    const unitVal = { iron: 1, titanium: 3.75, quantum: 12.5, pgtOre: 31250 };
    const oVal = unitVal[offerKey] || 1;
    const wVal = unitVal[wantKey] || 1;
    return Math.max(2, Math.round((offerAmt * oVal) / wVal));
  }

  _getTradeAdvantageBadgeHtml(tb) {
    if (!tb) return '';
    const parseKey = (label) => {
      const s = String(label || '').toLowerCase();
      if (s.includes('pgt')) return 'pgtOre';
      if (s.includes('quant')) return 'quantum';
      if (s.includes('tit')) return 'titanium';
      return 'iron';
    };
    const unitVal = { iron: 1, titanium: 3.75, quantum: 12.5, pgtOre: 31250 };
    const offerKey = parseKey(tb.offerAsset);
    const wantKey = parseKey(tb.wantAsset);
    const offerAmt = Number(tb.offerAmt || 0);
    const wantAmt = Number(tb.wantAmt || 0);
    if (offerAmt <= 0 || wantAmt <= 0) return '';

    const burnedOffer = Math.max(1, Math.ceil(offerAmt * 0.05));
    const netReceive = Math.max(1, offerAmt - burnedOffer);
    const receiveVal = netReceive * (unitVal[offerKey] || 1);
    const payVal = wantAmt * (unitVal[wantKey] || 1);
    if (receiveVal <= 0 || payVal <= 0) return '';

    const buyerAdvPct = Math.round(((receiveVal - payVal) / payVal) * 100);
    if (Math.abs(buyerAdvPct) <= 5) {
      return `<span style="display:inline-block; padding:1px 6px; border-radius:4px; font-size:0.66rem; font-weight:800; background:rgba(56,189,248,0.16); border:1px solid rgba(56,189,248,0.45); color:#7dd3fc;">⚖️ Fair Price</span>`;
    }
    if (buyerAdvPct > 2) {
      return `<span style="display:inline-block; padding:1px 6px; border-radius:4px; font-size:0.66rem; font-weight:800; background:rgba(0,255,136,0.16); border:1px solid rgba(0,255,136,0.5); color:#00ff88;">🟢 Buyer +${buyerAdvPct}% advantage</span>`;
    }
    const sellerAdvPct = Math.max(1, Math.round(((payVal - receiveVal) / receiveVal) * 100));
    return `<span style="display:inline-block; padding:1px 6px; border-radius:4px; font-size:0.66rem; font-weight:800; background:rgba(245,158,11,0.18); border:1px solid rgba(245,158,11,0.55); color:#fbbf24;">🟠 Seller +${sellerAdvPct}% advantage</span>`;
  }

  updateTradeFairPrice() {
    const oreBar = document.getElementById('trade-post-ore-bar');
    if (oreBar) oreBar.innerHTML = this._renderHubOreBarHtml();
    const box = document.getElementById('trade-fair-price-box');
    if (!box) return;
    const offerLabel = document.getElementById('beacon-offer-asset')?.value || '';
    const wantLabel = document.getElementById('beacon-want-asset')?.value || '';
    const offerKey = this._assetLabelToKey(offerLabel);
    const wantKey = this._assetLabelToKey(wantLabel);
    const offerAmt = Math.max(0, parseInt(document.getElementById('beacon-offer-amt')?.value, 10) || 0);
    const wantAmt = Math.max(0, parseInt(document.getElementById('beacon-want-amt')?.value, 10) || 0);

    if (offerKey === wantKey) {
      box.innerHTML = '<span style="color:#ff4d79; font-weight:800;">⚠️ Offer and Request assets must be different.</span>';
      return;
    }
    const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
    const avail = Math.floor(Number(ps[offerKey] || 0));
    const fairWant = this._getFairTradeEquivalent(offerKey, Math.max(2, offerAmt), wantKey);

    let tagHtml = '';
    if (offerAmt > avail) {
      tagHtml = `<span style="color:#ff4d79; font-weight:800;">⚠️ Exceeds your balance (${avail.toLocaleString()})</span>`;
    } else if (offerAmt > 0 && wantAmt > 0) {
      tagHtml = this._getTradeAdvantageBadgeHtml({
        offerAsset: offerLabel,
        wantAsset: wantLabel,
        offerAmt,
        wantAmt
      });
    }

    box.innerHTML = `
      <div>
        <span style="color:#fde047; font-weight:800;">⚖️ Refinery Fair Value:</span>
        <strong style="color:#fff;">${fairWant.toLocaleString()} ${this._escapeHtml(wantLabel)}</strong>
        <span style="margin-left:6px;">${tagHtml}</span>
      </div>
      <button type="button" class="btn" style="padding:3px 8px; font-size:0.68rem; border-color:#ffd700; color:#fde047;" onclick="window.PolySpaceGalaxy.instance.applyFairTradePrice()">✨ Set Fair</button>
    `;
  }

  applyFairTradePrice() {
    const offerKey = this._assetLabelToKey(document.getElementById('beacon-offer-asset')?.value || '');
    const wantKey = this._assetLabelToKey(document.getElementById('beacon-want-asset')?.value || '');
    const offerAmt = Math.max(2, parseInt(document.getElementById('beacon-offer-amt')?.value, 10) || 2);
    if (offerKey === wantKey) return;
    const fairWant = this._getFairTradeEquivalent(offerKey, offerAmt, wantKey);
    const wantInput = document.getElementById('beacon-want-amt');
    if (wantInput) wantInput.value = String(fairWant);
    this.updateTradeFairPrice();
  }

  openPostTradeBeacon() {
    this.selectedBeacon = null;
    document.getElementById('trade-subtitle').innerText = `POST AT YOUR COORDS (X: ${Math.round(this.ship2D.x)}, Y: ${Math.round(this.ship2D.y)})`;
    document.getElementById('trade-title').innerText = '🤝 DROP OPEN TRADE BEACON';
    document.getElementById('trade-post-view').style.display = 'block';
    document.getElementById('trade-accept-view').style.display = 'none';
    document.getElementById('trade-modal').style.display = 'flex';
    this.updateTradeFairPrice();
  }

  async deployTradeBeacon() {
    const offerLabel = document.getElementById('beacon-offer-asset').value;
    const offerKey = this._assetLabelToKey(offerLabel);
    const offerAmt = Math.max(2, parseInt(document.getElementById('beacon-offer-amt').value, 10) || 2);
    const wantLabel = document.getElementById('beacon-want-asset').value;
    const wantKey = this._assetLabelToKey(wantLabel);
    const wantAmt = Math.max(2, parseInt(document.getElementById('beacon-want-amt').value, 10) || 2);
    const bx = Math.round(this.ship2D.x);
    const by = Math.round(this.ship2D.y);

    const { sb, pid } = this._getSupabaseAndPlayerId();
    if (!sb || !pid) {
      this.showToast('⚠️ Connect your account to drop a live Trade Beacon.');
      return;
    }
    const { data, error } = await sb.rpc('create_polyspace_trade_beacon', {
      p_player_id: pid,
      p_x: bx,
      p_y: by,
      p_offer_asset: offerKey,
      p_offer_amount: offerAmt,
      p_want_asset: wantKey,
      p_want_amount: wantAmt
    });
    if (error || !data || !data.success) {
      this.showToast(`❌ ${(data && data.error) || (error && error.message) || 'Could not drop Trade Beacon.'}`);
      return;
    }
    if (data.new_space_state) {
      this._applyTradeSpaceState(data.new_space_state);
    }
    document.getElementById('trade-modal').style.display = 'none';
    await this.loadTradeBeaconsFromDB();
    if (this.livePresenceChannel) {
      this.livePresenceChannel.send({ type: 'broadcast', event: 'beacon_updated', payload: { by: pid } });
    }
    const _sellerName = ((window.appState && window.appState.state && window.appState.state.username) || pid.slice(0, 8));
    this.broadcastGalaxyActivity('trade_post', `🤝 ${_sellerName} posted ${offerAmt.toLocaleString()} ${offerLabel} ⇄ ${wantAmt.toLocaleString()} ${wantLabel}`, { x: bx, y: by }, '#00ff88');
    this.showToast(`📡 Live Trade Beacon dropped at (${bx}, ${by}): ${offerAmt.toLocaleString()} ${offerLabel} for ${wantAmt.toLocaleString()} ${wantLabel}!`);
  }

  openInspectTradeBeacon(tb) {
    this.selectedBeacon = tb;
    const burnedOffer = Math.max(1, Math.ceil(tb.offerAmt * 0.05));
    const netReceive = Math.max(1, tb.offerAmt - burnedOffer);
    document.getElementById('trade-subtitle').innerText = `TRADE BEACON AT (X: ${tb.x}, Y: ${tb.y}) • POSTED BY ${tb.seller.toUpperCase()}`;
    document.getElementById('trade-title').innerText = tb.isMine ? '📡 YOUR ACTIVE TRADE BEACON' : `🤝 TRADE OFFER FROM ${tb.seller.toUpperCase()}`;
    document.getElementById('trade-post-view').style.display = 'none';
    document.getElementById('trade-accept-view').style.display = 'block';
    const advBadge = this._getTradeAdvantageBadgeHtml(tb);
    document.getElementById('beacon-detail-box').innerHTML = `
      <div><strong style="color:#00ff88;">YOU RECEIVE:</strong> ${netReceive.toLocaleString()} ${tb.offerAsset} <span style="color:#94a3b8; font-size:0.74rem;">(${tb.offerAmt.toLocaleString()} − ${burnedOffer.toLocaleString()} burned)</span></div>
      <div><strong style="color:#ffd700;">YOU PAY:</strong> ${tb.wantAmt.toLocaleString()} ${tb.wantAsset} <span style="color:#94a3b8; font-size:0.74rem;">(5% burn fee applies)</span></div>
      ${advBadge ? `<div style="margin-top:6px;">${advBadge} <span style="color:#94a3b8; font-size:0.68rem;">(vs. Forge Prime Refinery)</span></div>` : ''}
    `;
    const btn = document.getElementById('btn-accept-beacon');
    btn.innerText = tb.isMine ? '🗑️ CANCEL & RECLAIM' : '✅ 1-CLICK ACCEPT TRADE';
    btn.style.borderColor = tb.isMine ? '#ff0055' : '#00ff88';
    document.getElementById('trade-modal').style.display = 'flex';
  }

  async acceptSelectedBeacon() {
    const tb = this.selectedBeacon;
    if (!tb) return;
    const { sb, pid } = this._getSupabaseAndPlayerId();
    if (!sb || !pid) {
      this.showToast('⚠️ Connect your account to trade.');
      return;
    }
    const rpcName = tb.isMine ? 'cancel_polyspace_trade_beacon' : 'accept_polyspace_trade_beacon';
    const { data, error } = await sb.rpc(rpcName, { p_player_id: pid, p_beacon_id: tb.id });
    if (error || !data || !data.success) {
      this.showToast(`❌ ${(data && data.error) || (error && error.message) || 'Trade failed.'}`);
      return;
    }
    if (data.new_space_state) {
      this._applyTradeSpaceState(data.new_space_state);
    }
    this.selectedBeacon = null;
    document.getElementById('trade-modal').style.display = 'none';
    await this.loadTradeBeaconsFromDB();
    if (this.livePresenceChannel) {
      this.livePresenceChannel.send({ type: 'broadcast', event: 'beacon_updated', payload: { by: pid } });
    }
    if (tb.isMine) {
      this.showToast(`🔄 Cancelled Trade Beacon — ${tb.offerAmt.toLocaleString()} ${tb.offerAsset} refunded!`);
    } else {
      const netReceive = Number(data.received_amount || Math.max(1, Math.floor(tb.offerAmt * 0.95)));
      const _buyerName = ((window.appState && window.appState.state && window.appState.state.username) || pid.slice(0, 8));
      this.broadcastGalaxyActivity('trade_fill', `💰 ${_buyerName} filled ${tb.seller}'s trade (${netReceive.toLocaleString()} ${tb.offerAsset})`, { x: tb.x, y: tb.y }, '#38bdf8');
      this.showToast(`✅ Trade Complete with ${tb.seller}! Received ${netReceive.toLocaleString()} ${tb.offerAsset} (5% burn applied).`);
    }
  }

}

const descriptors = Object.getOwnPropertyDescriptors(GalaxyWorldBossMixin.prototype);
delete descriptors.constructor;
export const galaxyWorldBossMethods = descriptors;
