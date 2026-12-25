// Auto-extracted from space.js (L5458-L7017)
class EngineHyperdriveRadarMixin {
  // ==========================================================================
  // PILLAR 4: IN-FLIGHT HYPERDRIVE CALIBRATION MINI-GAME
  // ==========================================================================
  openHyperdriveCalibration(expId) {
    const exp = (this.state.expeditions || []).find(e => e.id === expId);
    if (!exp) {
      if (window.triggerToast) window.triggerToast("Expedition not found or already returned.", "error");
      return;
    }
    if (exp.hasBoosted) {
      if (window.triggerToast) window.triggerToast("Hyperdrive calibration already completed for this mission!", "warning");
      return;
    }
    if (Date.now() >= exp.endTime) {
      if (window.triggerToast) window.triggerToast("Expedition has already reached its destination!", "warning");
      return;
    }

    this._hyperdriveExpId = expId;
    this._hyperdriveActiveRingIdx = 0;
    this._hyperdriveStatus = 'playing';
    this._hyperdriveStartTime = Date.now();
    this._hyperdriveTimeLimit = 8.5;
    this._hyperdriveShake = 0;
    this._hyperdriveMessage = '';
    this._hyperdriveParticles = [];
    this._hyperdriveSeed = null;

    // Issue cryptographic challenge seed via Supabase RPC if authenticated
    const sbClient = this.getSupabaseClient();
    const canonicalId = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();
    const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;
    if (sbClient && isPlayerConnected && canonicalId) {
      this._startBoostPromise = this.executeRpc('start_hyperdrive_boost', {
        p_player_id: canonicalId,
        p_expedition_id: expId
      }).then(res => {
        if (res.data && res.data.success) {
          this._hyperdriveSeed = res.data.seed;
        } else {
          console.warn("[start_hyperdrive_boost]", res);
        }
        return res;
      }).catch(err => {
        console.warn("[start_hyperdrive_boost]", err);
        return null;
      });
    } else {
      this._startBoostPromise = null;
    }

    // 3 Concentric Harmonic Rings inside 320x320 canvas with randomized target zones & alternating rotation
    const arcWidth = 0.22 * Math.PI; // Half-size target arc (~39.6°)

    // Pick well-distributed base sectors with random jitter so the 3 target bars are never in the same location
    const sectorAngles = [
      (0 / 3) * 2 * Math.PI + (Math.random() - 0.5) * 0.7 * Math.PI,
      (1 / 3) * 2 * Math.PI + (Math.random() - 0.5) * 0.7 * Math.PI,
      (2 / 3) * 2 * Math.PI + (Math.random() - 0.5) * 0.7 * Math.PI
    ];
    // Shuffle sector distribution so any ring can appear in any quadrant
    for (let i = sectorAngles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [sectorAngles[i], sectorAngles[j]] = [sectorAngles[j], sectorAngles[i]];
    }

    const ringConfigs = [
      { radius: 46, speed: 0.048 },
      { radius: 82, speed: -0.058 },
      { radius: 118, speed: 0.068 }
    ];

    this._hyperdriveRings = ringConfigs.map((cfg, idx) => {
      const start = ((sectorAngles[idx] % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      const targetCenter = start + arcWidth / 2;
      // Start rotating node 180° opposite target bar so player has a clean ~1.2s–1.5s reaction runway
      const startAngle = (targetCenter + Math.PI) % (2 * Math.PI);
      return {
        radius: cfg.radius,
        speed: cfg.speed,
        angle: startAngle,
        sectorStart: start,
        sectorEnd: start + arcWidth,
        arcWidth: arcWidth,
        locked: false
      };
    });

    const progEl = document.getElementById('hyperdrive-ring-progress');
    if (progEl) progEl.innerText = 'Ring 1 / 3';

    if (window.openModal) window.openModal('hyperdrive-boost');
    this.startHyperdriveLoop();

    // Attach click and spacebar listeners
    const canvas = document.getElementById('canvas-hyperdrive-boost');
    if (canvas) {
      canvas.onclick = () => this.lockHyperdriveRing();
    }

    if (!this._hyperdriveKeyHandler) {
      this._hyperdriveKeyHandler = (e) => {
        if (e.code === 'Space' && this._hyperdriveStatus === 'playing') {
          const modal = document.getElementById('modal-hyperdrive-boost');
          if (modal && (modal.classList.contains('active') || modal.style.display === 'flex')) {
            e.preventDefault();
            this.lockHyperdriveRing();
          }
        }
      };
      window.addEventListener('keydown', this._hyperdriveKeyHandler);
    }
  }

  lockHyperdriveRing() {
    if (this._hyperdriveStatus !== 'playing') return;
    const ring = this._hyperdriveRings[this._hyperdriveActiveRingIdx];
    if (!ring || ring.locked) return;

    // Normalizing angles and calculating clockwise angular distance from sectorStart
    const normAngle = ((ring.angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const normStart = ((ring.sectorStart % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const diff = ((normAngle - normStart) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    const arcWidth = ring.arcWidth || (0.22 * Math.PI);
    const isHit = (diff <= arcWidth);

    if (isHit) {
      ring.locked = true;
      if (window.sfx && window.sfx.playPowerup) window.sfx.playPowerup();
      else if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();

      // Burst particles at lock point
      const px = 160 + Math.cos(normAngle) * ring.radius;
      const py = 160 + Math.sin(normAngle) * ring.radius;
      for (let i = 0; i < 22; i++) {
        this._hyperdriveParticles.push({
          x: px,
          y: py,
          vx: (Math.random() - 0.5) * 6.5,
          vy: (Math.random() - 0.5) * 6.5,
          color: '#00ff66',
          life: 1.0
        });
      }

      this._hyperdriveActiveRingIdx++;
      if (this._hyperdriveActiveRingIdx < this._hyperdriveRings.length) {
        // Position next ring's node 180° opposite its target bar for clean timing runway
        const nextRing = this._hyperdriveRings[this._hyperdriveActiveRingIdx];
        if (nextRing) {
          nextRing.angle = (nextRing.sectorStart + nextRing.arcWidth / 2 + Math.PI) % (2 * Math.PI);
        }
      }

      const progEl = document.getElementById('hyperdrive-ring-progress');
      if (progEl) {
        progEl.innerText = this._hyperdriveActiveRingIdx < 3 ? `Ring ${this._hyperdriveActiveRingIdx + 1} / 3` : 'All 3 Synchronized!';
      }

      if (this._hyperdriveActiveRingIdx >= 3) {
        this.finalizeHyperdriveBoost();
      }
    } else {
      this._hyperdriveShake = 10;
      this._hyperdriveMessage = 'HARMONIC MISMATCH! REALIGNING...';
      if (window.sfx && window.sfx.playError) window.sfx.playError();
      setTimeout(() => {
        if (this._hyperdriveMessage === 'HARMONIC MISMATCH! REALIGNING...') {
          this._hyperdriveMessage = '';
        }
      }, 800);
    }
  }

  async finalizeHyperdriveBoost() {
    this._hyperdriveStatus = 'success';
    if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();

    const expId = this._hyperdriveExpId;
    const exp = (this.state.expeditions || []).find(e => e.id === expId);
    const sbClient = this.getSupabaseClient();
    const canonicalId = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();
    const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;

    // Await start challenge seed if still pending
    if (this._startBoostPromise) {
      try {
        await this._startBoostPromise;
      } catch (err) {
        console.warn("[finalizeHyperdriveBoost] await start error:", err);
      }
    }

    let serverApplied = false;
    let boostErrMsg = '';
    let boostPct = 25;
    if (sbClient && isPlayerConnected && canonicalId && this._hyperdriveSeed) {
      try {
        const { data, error } = await this.executeRpc('complete_hyperdrive_boost', {
          p_player_id: canonicalId,
          p_expedition_id: expId,
          p_seed: this._hyperdriveSeed
        });
        if (!error && data && data.success) {
          serverApplied = true;
          boostPct = data.boost_pct || 25;
          if (data.space_state) {
            this.state = { ...this.state, ...data.space_state };
            if (!Array.isArray(this.state.expeditions)) this.state.expeditions = [];
          } else if (exp) {
            exp.endTime = Number(data.new_end_time) || exp.endTime;
            exp.hasBoosted = true;
            exp.boostPct = boostPct;
          }
        } else {
          boostErrMsg = (data && data.error) || (error && error.message) || '';
          console.warn("[complete_hyperdrive_boost failed]", boostErrMsg || error);
        }
      } catch (rpcErr) {
        boostErrMsg = (rpcErr && rpcErr.message) || '';
        console.warn("[complete_hyperdrive_boost exception]", rpcErr);
      }
    }

    if (isPlayerConnected && !serverApplied) {
      if (window.triggerToast) {
        window.triggerToast(`⚠️ Hyperdrive boost failed to save on server: ${boostErrMsg || 'please retry.'}`, "error");
      }
      if (window.closeModal) window.closeModal('hyperdrive-boost');
      this.stopHyperdriveLoop();
      await this.syncCloudSpaceState(true);
      return;
    }

    // Client fallback strictly for offline / unconnected local guests
    if (!isPlayerConnected && !serverApplied && exp) {
      boostPct = 10 + Math.floor(Math.random() * 26);
      const now = Date.now();
      const totalDur = Math.max(1000, ((exp.endTime || now) - (exp.startTime || (now - 60000))));
      const reduction = Math.round(totalDur * (boostPct / 100));
      exp.endTime = Math.max((exp.startTime || now) + 1000, (exp.endTime || now) - reduction);
      exp.hasBoosted = true;
      exp.boostPct = boostPct;
    }

    // Persist to local state & storage without clobbering from un-synced cloud
    try {
      localStorage.setItem('polyspace_state', JSON.stringify(this.state));
    } catch (e) {}
    if (window.appState && window.appState.state) {
      window.appState.state.spaceState = { ...this.state };
    }
    this._lastLocalSaveTimestamp = Date.now();
    this.updateUI();
    if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance && typeof window.PolySpaceGalaxy.instance.renderFleetCommandModal === 'function') {
      const fm = document.getElementById('fleet-command-modal');
      if (fm && fm.style.display === 'flex') window.PolySpaceGalaxy.instance.renderFleetCommandModal();
    }

    setTimeout(() => {
      if (window.closeModal) window.closeModal('hyperdrive-boost');
      this.stopHyperdriveLoop();
      this.updateUI();
      if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance && typeof window.PolySpaceGalaxy.instance.renderFleetCommandModal === 'function') {
        const fm = document.getElementById('fleet-command-modal');
        if (fm && fm.style.display === 'flex') window.PolySpaceGalaxy.instance.renderFleetCommandModal();
      }
      if (window.triggerToast) window.triggerToast(`⚡ WARP HARMONICS LOCKED: -${boostPct}% Flight Duration Applied!`, "success");
    }, 1200);
  }

  async handleMissedHyperdriveBoost() {
    const expId = this._hyperdriveExpId;
    const exp = (this.state.expeditions || []).find(e => e.id === expId);
    if (exp) {
      exp.hasBoosted = true;
      exp.boostMissed = true;
    }
    const sbClient = this.getSupabaseClient();
    const canonicalId = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();
    const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;

    if (sbClient && isPlayerConnected && canonicalId && expId) {
      try {
        const { data } = await this.executeRpc('fail_hyperdrive_boost', {
          p_player_id: canonicalId,
          p_expedition_id: expId
        });
        if (data && data.success && data.space_state) {
          this.state = { ...this.state, ...data.space_state };
          if (!Array.isArray(this.state.expeditions)) this.state.expeditions = [];
        }
      } catch (err) {
        console.warn("[fail_hyperdrive_boost exception]", err);
      }
    }

    try {
      localStorage.setItem('polyspace_state', JSON.stringify(this.state));
    } catch (e) {}
    if (window.appState && window.appState.state) {
      window.appState.state.spaceState = { ...this.state };
    }
    this._lastLocalSaveTimestamp = Date.now();
    this.updateUI();
    if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance && typeof window.PolySpaceGalaxy.instance.renderFleetCommandModal === 'function') {
      const fm = document.getElementById('fleet-command-modal');
      if (fm && fm.style.display === 'flex') window.PolySpaceGalaxy.instance.renderFleetCommandModal();
    }

    setTimeout(() => {
      if (window.closeModal) window.closeModal('hyperdrive-boost');
      this.stopHyperdriveLoop();
      this.updateUI();
      if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance && typeof window.PolySpaceGalaxy.instance.renderFleetCommandModal === 'function') {
        const fm = document.getElementById('fleet-command-modal');
        if (fm && fm.style.display === 'flex') window.PolySpaceGalaxy.instance.renderFleetCommandModal();
      }
      if (window.triggerToast) window.triggerToast("⚠️ Calibration timeout! Hyperdrive boost missed for this mission.", "warning");
    }, 1500);
  }

  startHyperdriveLoop() {
    if (this._hyperdriveAnimId) {
      cancelAnimationFrame(this._hyperdriveAnimId);
      this._hyperdriveAnimId = null;
    }
    this._hyperdriveActive = true;
    this._hyperdriveStatus = 'playing';
    const loop = () => {
      if (!this._hyperdriveActive) return;
      this.renderHyperdriveCanvas();
      this._hyperdriveAnimId = requestAnimationFrame(loop);
    };
    this._hyperdriveAnimId = requestAnimationFrame(loop);
  }

  stopHyperdriveLoop() {
    this._hyperdriveActive = false;
    this._hyperdriveStatus = 'idle';
    if (this._hyperdriveAnimId) {
      cancelAnimationFrame(this._hyperdriveAnimId);
      this._hyperdriveAnimId = null;
    }
  }

  renderHyperdriveCanvas() {
    const canvas = document.getElementById('canvas-hyperdrive-boost');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 320;
    const h = 320;
    const cx = 160;
    const cy = 160;

    ctx.save();
    if (this._hyperdriveShake > 0) {
      ctx.translate((Math.random() - 0.5) * this._hyperdriveShake, (Math.random() - 0.5) * this._hyperdriveShake);
      this._hyperdriveShake *= 0.85;
      if (this._hyperdriveShake < 0.5) this._hyperdriveShake = 0;
    }

    ctx.clearRect(0, 0, w, h);

    // Deep Cosmic Void Background
    const bgGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 160);
    bgGrad.addColorStop(0, '#0a192f');
    bgGrad.addColorStop(0.7, '#020617');
    bgGrad.addColorStop(1, '#000000');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Grid Crosshairs
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cx, 15);
    ctx.lineTo(cx, h - 15);
    ctx.moveTo(15, cy);
    ctx.lineTo(w - 15, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Central Quantum Emitter
    const corePulse = 6 + Math.sin(Date.now() / 200) * 2;
    ctx.fillStyle = '#00f0ff';
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#00f0ff';
    ctx.beginPath();
    ctx.arc(cx, cy, corePulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Render 3 Concentric Rings
    (this._hyperdriveRings || []).forEach((ring, idx) => {
      // Ring boundary guideline
      ctx.strokeStyle = ring.locked
        ? 'rgba(0, 255, 102, 0.45)'
        : (idx === this._hyperdriveActiveRingIdx ? 'rgba(0, 240, 255, 0.4)' : 'rgba(255, 255, 255, 0.08)');
      ctx.lineWidth = ring.locked ? 2 : (idx === this._hyperdriveActiveRingIdx ? 1.8 : 1.2);
      ctx.beginPath();
      ctx.arc(cx, cy, ring.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Target Harmonic Window Arc
      ctx.strokeStyle = ring.locked
        ? '#00ff66'
        : (idx === this._hyperdriveActiveRingIdx ? 'rgba(0, 255, 102, 0.9)' : 'rgba(0, 255, 102, 0.28)');
      ctx.lineWidth = ring.locked ? 6 : (idx === this._hyperdriveActiveRingIdx ? 4.5 : 3.5);
      ctx.shadowBlur = ring.locked ? 10 : (idx === this._hyperdriveActiveRingIdx ? 6 : 2);
      ctx.shadowColor = '#00ff66';
      ctx.beginPath();
      ctx.arc(cx, cy, ring.radius, ring.sectorStart, ring.sectorEnd);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Update & Draw Rotating Node ONLY for the active ring if playing
      // When a ring is locked, its revolving point disappears so player immediately knows they are on the next circle!
      // Inactive/future rings also do not display revolving points until their turn.
      if (!ring.locked && idx === this._hyperdriveActiveRingIdx) {
        if (this._hyperdriveStatus === 'playing') {
          ring.angle += ring.speed;
        }

        const nodeX = cx + Math.cos(ring.angle) * ring.radius;
        const nodeY = cy + Math.sin(ring.angle) * ring.radius;

        // Outer cyan aura
        ctx.fillStyle = '#00ffff';
        ctx.shadowBlur = 14;
        ctx.shadowColor = '#00ffff';
        ctx.beginPath();
        ctx.arc(nodeX, nodeY, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Inner white core
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(nodeX, nodeY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Particle Sparks
    for (let i = this._hyperdriveParticles.length - 1; i >= 0; i--) {
      const p = this._hyperdriveParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.035;
      if (p.life <= 0) {
        this._hyperdriveParticles.splice(i, 1);
        continue;
      }
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;
    }

    // Timer Update
    const elapsed = (Date.now() - this._hyperdriveStartTime) / 1000;
    const remainingTime = Math.max(0, this._hyperdriveTimeLimit - elapsed);
    const timerEl = document.getElementById('hyperdrive-timer-display');
    if (timerEl) timerEl.innerText = `${remainingTime.toFixed(1)}s`;

    if (remainingTime <= 0 && this._hyperdriveStatus === 'playing') {
      this._hyperdriveStatus = 'failed';
      this._hyperdriveMessage = 'CALIBRATION TIMEOUT: BOOST MISSED!';
      if (window.sfx && window.sfx.playError) window.sfx.playError();
      this.handleMissedHyperdriveBoost();
    }

    // Status / Feedback Banners
    if (this._hyperdriveMessage) {
      ctx.fillStyle = '#ff0055';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this._hyperdriveMessage, cx, cy + 140);
    }

    if (this._hyperdriveStatus === 'success') {
      ctx.fillStyle = '#00ff66';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#00ff66';
      ctx.fillText('✨ WARP OVERDRIVE ACTIVE (-25%) ✨', cx, cy + 140);
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }

  // ==========================================================================
  // PILLAR 4: SECTOR TACTICAL RADAR & ANIMATED OUTPOST RAIDS
  // ==========================================================================
  openSectorTacticalRadar() {
    this.syncCloudSpaceState(true);
    this.loadSpaceState();

    const todayStr = new Date().toISOString().split('T')[0];
    if (this.state.lastRaidDate && this.state.lastRaidDate >= todayStr) {
      if (window.triggerToast) window.triggerToast("Outpost Raid already completed today (1/day limit)! Resets at midnight UTC.", "warning");
      return;
    }

    if (this.state.iron < 15) {
      if (window.triggerToast) window.triggerToast("Raid requires 15 Iron for Fuel!", "error");
      return;
    }

    this._radarSelectedTarget = 0;
    this._radarSweepAngle = 0;
    this._radarPings = [];

    // Reset Views
    const reconView = document.getElementById('radar-recon-view');
    const combatView = document.getElementById('radar-combat-view');
    const scorecard = document.getElementById('radar-combat-scorecard');
    if (reconView) reconView.style.display = 'flex';
    if (combatView) combatView.style.display = 'none';
    if (scorecard) scorecard.style.display = 'none';

    const fleetPowerEl = document.getElementById('radar-fleet-power-val');
    if (fleetPowerEl) fleetPowerEl.innerText = this.state.fleetPower || 100;

    this.selectRadarTarget(0);

    if (window.openModal) window.openModal('sector-radar');
    const srModal = document.getElementById('modal-sector-radar');
    if (srModal) srModal.style.setProperty('z-index', '100000030', 'important');
    this.startRadarCanvasLoop();

    // Hook radar canvas click
    const canvas = document.getElementById('canvas-sector-radar');
    if (canvas) {
      canvas.onclick = (e) => {
        const rect = canvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        if (clickX < rect.width * 0.35) this.selectRadarTarget(0);
        else if (clickX < rect.width * 0.68) this.selectRadarTarget(1);
        else this.selectRadarTarget(2);
      };
    }
  }

  selectRadarTarget(idx) {
    this._radarSelectedTarget = idx;
    for (let i = 0; i < 3; i++) {
      const card = document.getElementById(`radar-target-${i}`);
      if (card) {
        if (i === idx) {
          card.style.borderColor = '#00f0ff';
          card.style.boxShadow = '0 0 14px rgba(0, 240, 255, 0.45)';
          card.style.transform = 'scale(1.03)';
        } else {
          card.style.borderColor = 'rgba(255, 255, 255, 0.15)';
          card.style.boxShadow = 'none';
          card.style.transform = 'scale(1.0)';
        }
      }
    }
    if (window.sfx && window.sfx.playClick) window.sfx.playClick();
  }

  startRadarCanvasLoop() {
    this.stopRadarCanvasLoop();
    this._radarActive = true;
    const loop = () => {
      if (!this._radarActive) return;
      this.renderRadarCanvas();
      this._radarAnimId = requestAnimationFrame(loop);
    };
    this._radarAnimId = requestAnimationFrame(loop);
  }

  stopRadarCanvasLoop() {
    this._radarActive = false;
    if (this._radarAnimId) {
      cancelAnimationFrame(this._radarAnimId);
      this._radarAnimId = null;
    }
  }

  renderRadarCanvas() {
    const canvas = document.getElementById('canvas-sector-radar');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width || 460;
    const h = canvas.height || 200;
    const cx = w / 2;
    const cy = h / 2;

    ctx.clearRect(0, 0, w, h);

    // Dark Radar Scope CRT Background
    ctx.fillStyle = '#020b18';
    ctx.fillRect(0, 0, w, h);

    // Range Rings
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.14)';
    ctx.lineWidth = 1;
    [35, 65, 95, 125, 155].forEach(r => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Crosshair Lines
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(cx, 10);
    ctx.lineTo(cx, h - 10);
    ctx.moveTo(20, cy);
    ctx.lineTo(w - 20, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rotating Sweep Beam
    this._radarSweepAngle = ((this._radarSweepAngle || 0) + 0.038) % (Math.PI * 2);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this._radarSweepAngle);

    // Trailing Sweep Wedge
    const sweepGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 160);
    sweepGrad.addColorStop(0, 'rgba(0, 240, 255, 0.35)');
    sweepGrad.addColorStop(1, 'rgba(0, 240, 255, 0.0)');
    ctx.fillStyle = sweepGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 160, -0.4, 0);
    ctx.closePath();
    ctx.fill();

    // Leading Sweep Line
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(160, 0);
    ctx.stroke();
    ctx.restore();

    // 3 Recon Target Blips on Radar
    const targets = [
      { id: 0, x: cx - 110, y: cy - 40, label: "DEPOT α", color: "#00ff66" },
      { id: 1, x: cx + 80, y: cy - 45, label: "SILO β", color: "#ffaa00" },
      { id: 2, x: cx + 30, y: cy + 50, label: "DREAD γ", color: "#ff0055" }
    ];

    targets.forEach((tgt, idx) => {
      const isSelected = this._radarSelectedTarget === idx;
      
      // Ping glow if sweep line passes close to target angle
      const dx = tgt.x - cx;
      const dy = tgt.y - cy;
      const targetAngle = ((Math.atan2(dy, dx) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const angleDiff = Math.abs(this._radarSweepAngle - targetAngle);
      const isSwept = angleDiff < 0.25 || angleDiff > (Math.PI * 2 - 0.25);

      // Blip Circle
      ctx.fillStyle = tgt.color;
      ctx.shadowBlur = isSwept ? 12 : 5;
      ctx.shadowColor = tgt.color;
      ctx.beginPath();
      ctx.arc(tgt.x, tgt.y, isSelected ? 5.5 : 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Ping Echo Ring
      if (isSwept) {
        ctx.strokeStyle = tgt.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(tgt.x, tgt.y, 11, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Selected Lock-on Reticle
      if (isSelected) {
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 1.5;
        const s = 10;
        // Bracket corners
        ctx.strokeRect(tgt.x - s, tgt.y - s, s * 2, s * 2);
      }

      // Label
      ctx.fillStyle = isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.7)';
      ctx.font = isSelected ? 'bold 9px monospace' : '8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(tgt.label, tgt.x, tgt.y + 16);
    });
  }

  async startRadarCombatSimulation() {
    if (this._isRaidingOutpost) return;
    this._isRaidingOutpost = true;

    if (this.state.iron < 15) {
      if (window.triggerToast) window.triggerToast("Raid requires 15 Iron for Fuel!", "error");
      this._isRaidingOutpost = false;
      return;
    }

    const reconView = document.getElementById('radar-recon-view');
    const combatView = document.getElementById('radar-combat-view');
    const scorecard = document.getElementById('radar-combat-scorecard');
    if (reconView) reconView.style.display = 'none';
    if (combatView) combatView.style.display = 'flex';
    if (scorecard) scorecard.style.display = 'none';

    this.stopRadarCanvasLoop();
    this.startCombatSimulationCanvas();

    // Trigger authoritative database RPC
    let raidResult = null;
    try {
      if (window.launchOutpostRaid) {
        const targetIdx = (typeof this._radarSelectedTarget === 'number') ? this._radarSelectedTarget : 0;
        raidResult = await window.launchOutpostRaid(targetIdx).catch(e => {
          console.warn("[Radar Combat exception]", e);
          return { success: false, error: e.message || "Network error during Outpost Raid" };
        });
      }
    } catch (e) {
      raidResult = { success: false, error: e.message || "Raid failed" };
    }

    // Run 3-second animated dogfight simulation, then resolve!
    setTimeout(() => {
      this.resolveRadarCombat(raidResult);
    }, 3000);
  }

  startCombatSimulationCanvas() {
    this.stopCombatSimulationCanvas();
    this._combatActive = true;
    this._combatStartTime = Date.now();
    this._combatLasers = [];
    this._combatSparks = [];
    this._combatShake = 0;

    // Tactical Stars
    this._combatStars = [];
    for (let i = 0; i < 40; i++) {
      this._combatStars.push({
        x: Math.random() * 460,
        y: Math.random() * 230,
        speed: 4 + Math.random() * 8,
        size: 1 + Math.random() * 1.5
      });
    }

    const loop = () => {
      if (!this._combatActive) return;
      this.renderCombatSimulationCanvas();
      this._combatAnimId = requestAnimationFrame(loop);
    };
    this._combatAnimId = requestAnimationFrame(loop);
  }

  stopCombatSimulationCanvas() {
    this._combatActive = false;
    if (this._combatAnimId) {
      cancelAnimationFrame(this._combatAnimId);
      this._combatAnimId = null;
    }
  }

  renderCombatSimulationCanvas() {
    const canvas = document.getElementById('canvas-raid-combat');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 460;
    const h = 230;

    ctx.save();
    if (this._combatShake > 0) {
      ctx.translate((Math.random() - 0.5) * this._combatShake, (Math.random() - 0.5) * this._combatShake);
      this._combatShake *= 0.9;
    }

    ctx.clearRect(0, 0, w, h);

    // Deep Combat Space
    ctx.fillStyle = '#030712';
    ctx.fillRect(0, 0, w, h);

    // High Speed Warp Stars moving left
    ctx.fillStyle = '#ffffff';
    (this._combatStars || []).forEach(star => {
      star.x -= star.speed;
      if (star.x < 0) {
        star.x = w;
        star.y = Math.random() * h;
      }
      ctx.fillRect(star.x, star.y, star.size * 2, star.size);
    });

    const elapsed = (Date.now() - this._combatStartTime) / 1000;

    // LEFT: Player Starship (at x=80, y=115)
    const px = 80;
    const py = 115 + Math.sin(Date.now() / 150) * 8;

    // Thruster trail
    const pFlame = 15 + Math.sin(Date.now() / 50) * 6;
    ctx.fillStyle = '#00f0ff';
    ctx.beginPath();
    ctx.moveTo(px - 22, py - 4);
    ctx.lineTo(px - 22 - pFlame, py);
    ctx.lineTo(px - 22, py + 4);
    ctx.closePath();
    ctx.fill();

    // Player Hull
    ctx.fillStyle = '#1e3a8a';
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + 24, py);
    ctx.lineTo(px - 20, py - 14);
    ctx.lineTo(px - 14, py);
    ctx.lineTo(px - 20, py + 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // RIGHT: Enemy Outpost Base (at x=380, y=115)
    const ex = 380;
    const ey = 115 + Math.sin(Date.now() / 250) * 5;

    // Enemy Base Shield / Hull
    const tgt = this._radarSelectedTarget || 0;
    const enemyColor = tgt === 0 ? '#00ff66' : (tgt === 1 ? '#ffaa00' : '#ff0055');

    ctx.fillStyle = '#180e29';
    ctx.strokeStyle = enemyColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ex, ey, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Defense Pod Turrets
    ctx.fillStyle = enemyColor;
    ctx.fillRect(ex - 38, ey - 14, 8, 4);
    ctx.fillRect(ex - 38, ey + 10, 8, 4);

    // Periodically spawn lasers
    if (Math.random() < 0.35 && elapsed < 2.8) {
      // Player laser firing forward
      this._combatLasers.push({
        x: px + 24,
        y: py + (Math.random() - 0.5) * 12,
        vx: 18,
        vy: (ey - py) / 20 + (Math.random() - 0.5) * 2,
        color: '#00f0ff',
        isPlayer: true
      });
      if (Math.random() < 0.2 && window.sfx && window.sfx.playLaser) window.sfx.playLaser();
    }

    if (Math.random() < 0.25 && elapsed < 2.8) {
      // Enemy laser firing back
      this._combatLasers.push({
        x: ex - 36,
        y: ey + (Math.random() - 0.5) * 18,
        vx: -15,
        vy: (py - ey) / 25 + (Math.random() - 0.5) * 2,
        color: enemyColor,
        isPlayer: false
      });
    }

    // Update & draw lasers
    for (let i = this._combatLasers.length - 1; i >= 0; i--) {
      const l = this._combatLasers[i];
      l.x += l.vx;
      l.y += l.vy;

      ctx.strokeStyle = l.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(l.x - l.vx * 1.5, l.y - l.vy * 1.5);
      ctx.stroke();

      // Check hit enemy
      if (l.isPlayer && l.x >= ex - 30) {
        this._combatShake = 8;
        for (let s = 0; s < 6; s++) {
          this._combatSparks.push({
            x: ex - 28,
            y: l.y,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            color: '#00f0ff',
            life: 1.0
          });
        }
        this._combatLasers.splice(i, 1);
        continue;
      }

      // Check hit player
      if (!l.isPlayer && l.x <= px + 20) {
        this._combatShake = 10;
        for (let s = 0; s < 6; s++) {
          this._combatSparks.push({
            x: px + 18,
            y: l.y,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            color: enemyColor,
            life: 1.0
          });
        }
        this._combatLasers.splice(i, 1);
        continue;
      }

      if (l.x < 0 || l.x > w) {
        this._combatLasers.splice(i, 1);
      }
    }

    // Sparks
    for (let i = this._combatSparks.length - 1; i >= 0; i--) {
      const sp = this._combatSparks[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.life -= 0.05;
      if (sp.life <= 0) {
        this._combatSparks.splice(i, 1);
        continue;
      }
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = sp.life;
      ctx.fillRect(sp.x, sp.y, 3, 3);
      ctx.globalAlpha = 1.0;
    }

    // Finale flash at t >= 2.8s
    if (elapsed >= 2.8) {
      const flashAlpha = Math.min(1.0, (elapsed - 2.8) * 5);
      ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha * 0.75})`;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  resolveRadarCombat(res) {
    this.stopCombatSimulationCanvas();
    const scorecard = document.getElementById('radar-combat-scorecard');
    const titleEl = document.getElementById('radar-scorecard-title');
    const descEl = document.getElementById('radar-scorecard-desc');
    const lootGrid = document.getElementById('radar-scorecard-loot-grid');
    const statusBadge = document.getElementById('radar-combat-status-badge');

    if (statusBadge) {
      statusBadge.innerText = '🏁 ENGAGEMENT CONCLUDED';
      statusBadge.style.color = '#00f0ff';
      statusBadge.style.borderColor = 'rgba(0, 240, 255, 0.4)';
    }

    if (scorecard) scorecard.style.display = 'flex';

    if (res && res.success) {
      if (res.space_state) {
        this.state = { ...this.state, ...res.space_state };
        if (window.appState) {
          window.appState.state.spaceState = { ...this.state };
          if (typeof window.appState.save === 'function') {
            window.appState.save();
          }
        }
        try {
          localStorage.setItem('polyspace_state', JSON.stringify(this.state));
        } catch (e) {}
      }
      if (res.victory) {
        if (titleEl) {
          titleEl.innerText = '🏆 RAID VICTORIOUS!';
          titleEl.style.color = '#00ff66';
        }
        if (descEl) {
          descEl.innerText = `Outpost Defenses Overrun! Enemy Defense (${res.enemy_power || '120'} Power) Defeated.`;
        }
        if (lootGrid) {
          const cards = [];
          if (res.stolen_iron > 0) {
            cards.push(`
              <div style="background: rgba(0,255,102,0.1); border: 1px solid #00ff66; border-radius: 6px; padding: 0.4rem;">
                <span style="font-size: 0.65rem; color: var(--text-muted); display: block;">Stolen Iron</span>
                <strong style="color: #00ff66; font-size: 0.85rem;">+${res.stolen_iron}</strong>
              </div>
            `);
          }
          if (res.stolen_titanium > 0) {
            cards.push(`
              <div style="background: rgba(0,240,255,0.1); border: 1px solid #00f0ff; border-radius: 6px; padding: 0.4rem;">
                <span style="font-size: 0.65rem; color: var(--text-muted); display: block;">Stolen Titanium</span>
                <strong style="color: #00f0ff; font-size: 0.85rem;">+${res.stolen_titanium}</strong>
              </div>
            `);
          }
          if (res.stolen_quantum > 0) {
            cards.push(`
              <div style="background: rgba(180,100,255,0.1); border: 1px solid #b464ff; border-radius: 6px; padding: 0.4rem;">
                <span style="font-size: 0.65rem; color: var(--text-muted); display: block;">Quantum Crystals</span>
                <strong style="color: #c084fc; font-size: 0.85rem;">+${res.stolen_quantum}</strong>
              </div>
            `);
          }
          if (res.stolen_pgt_ore > 0) {
            cards.push(`
              <div style="background: rgba(255,60,180,0.1); border: 1px solid #ff3cb4; border-radius: 6px; padding: 0.4rem;">
                <span style="font-size: 0.65rem; color: var(--text-muted); display: block;">Rare PGT Ore</span>
                <strong style="color: #ff3cb4; font-size: 0.85rem;">+${res.stolen_pgt_ore}</strong>
              </div>
            `);
          }
          if (res.stolen_pgt > 0) {
            cards.push(`
              <div style="background: rgba(255,170,0,0.1); border: 1px solid #ffaa00; border-radius: 6px; padding: 0.4rem;">
                <span style="font-size: 0.65rem; color: var(--text-muted); display: block;">Stolen PGT</span>
                <strong style="color: #ffaa00; font-size: 0.85rem;">+${res.stolen_pgt}</strong>
              </div>
            `);
          }
          lootGrid.innerHTML = cards.join('');
        }
        if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
        const toastRewards = [];
        if (res.stolen_iron > 0) toastRewards.push(`+${res.stolen_iron} Iron`);
        if (res.stolen_titanium > 0) toastRewards.push(`+${res.stolen_titanium} Titanium`);
        if (res.stolen_quantum > 0) toastRewards.push(`+${res.stolen_quantum} Quantum Crystals`);
        if (res.stolen_pgt_ore > 0) toastRewards.push(`+${res.stolen_pgt_ore} Rare PGT Ore`);
        if (res.stolen_pgt > 0) toastRewards.push(`+${res.stolen_pgt} PGT`);
        const toastStr = toastRewards.length > 0 ? toastRewards.join(', ') : 'Resources secured';
        if (window.triggerToast) window.triggerToast(`Raid Victory! Stole ${toastStr}!`, "success");
      } else {
        if (titleEl) {
          titleEl.innerText = '💥 RAID REPULSED!';
          titleEl.style.color = '#ff0055';
        }
        if (descEl) {
          descEl.innerText = res.message || `Enemy Outpost Defense (${res.enemy_power || '???'} Power) was too strong for your fleet. Upgrade modules to increase Fleet Power!`;
        }
        if (lootGrid) {
          lootGrid.innerHTML = `
            <div style="grid-column: 1 / -1; background: rgba(255,0,85,0.1); border: 1px solid rgba(255,0,85,0.4); border-radius: 6px; padding: 0.5rem; color: #ff7597; font-size: 0.72rem;">
              Outpost shields held firm. 15 Iron Fuel consumed. Upgrade modules to boost Fleet Power!
            </div>
          `;
        }
        if (window.sfx && window.sfx.playError) window.sfx.playError();
      }
    } else {
      const errMsg = (res && res.error) ? res.error : "Outpost Raid rejected or daily cooldown active.";
      if (titleEl) {
        titleEl.innerText = '⚠️ RAID ABORTED';
        titleEl.style.color = '#ffaa00';
      }
      if (descEl) {
        descEl.innerText = errMsg;
      }
      if (lootGrid) {
        lootGrid.innerHTML = `
          <div style="grid-column: 1 / -1; background: rgba(255,170,0,0.1); border: 1px solid rgba(255,170,0,0.4); border-radius: 6px; padding: 0.5rem; color: #ffaa00; font-size: 0.72rem;">
            ${errMsg}
          </div>
        `;
      }
      if (window.sfx && window.sfx.playError) window.sfx.playError();
    }

    this._isRaidingOutpost = false;
    this.updateUI();
  }

  // ----------------------------------------------------------------------
  // CELESTIAL SPACE OBJECTS: 1 Black Hole, 1 Red Star, 1 White Dwarf, 1 Exoplanet
  // ----------------------------------------------------------------------
  drawCelestialSpaceObjects(w, h, isRadarOnly) {
    if (!this.ctx) return;

    // 1. Black Hole (Cygnus Singularity: Rotating Accretion Disk + Event Horizon)
    const bhX = isRadarOnly ? w * 0.16 : w * 0.47;
    const bhY = isRadarOnly ? h * 0.44 : h * 0.40;
    const bhAngle = (Date.now() / 2400) % (Math.PI * 2);

    this.ctx.save();
    this.ctx.translate(bhX, bhY);
    this.ctx.rotate(bhAngle);

    // Swirling Multichromatic Accretion Disk
    const bhGrad = this.ctx.createRadialGradient(0, 0, 6, 0, 0, 22);
    bhGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    bhGrad.addColorStop(0.2, 'rgba(0, 240, 255, 0.85)');
    bhGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.7)');
    bhGrad.addColorStop(0.8, 'rgba(236, 72, 153, 0.35)');
    bhGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    this.ctx.fillStyle = bhGrad;
    this.ctx.beginPath();
    this.ctx.ellipse(0, 0, 22, 9, 0, 0, Math.PI * 2);
    this.ctx.fill();

    // Gravitational Photon Lensing Ring
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    this.ctx.lineWidth = 1.3;
    this.ctx.beginPath();
    this.ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    this.ctx.stroke();

    // Pitch-Black Event Horizon Void
    this.ctx.fillStyle = '#000000';
    this.ctx.beginPath();
    this.ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.restore();



    // 2. Red Star / Red Giant (Betelgeuse: Radiant Coronal Pulsing + Molten Core)
    const rsX = isRadarOnly ? w * 0.36 : w * 0.50;
    const rsY = isRadarOnly ? h * 0.70 : h * 0.66;
    const rsPulse = 11 + Math.sin(Date.now() / 380) * 1.8;

    this.ctx.save();
    const rsGrad = this.ctx.createRadialGradient(rsX, rsY, 2, rsX, rsY, rsPulse + 6);
    rsGrad.addColorStop(0, '#fffbeb');
    rsGrad.addColorStop(0.3, '#f97316');
    rsGrad.addColorStop(0.7, '#dc2626');
    rsGrad.addColorStop(1, 'rgba(153, 27, 27, 0)');

    this.ctx.fillStyle = rsGrad;
    this.ctx.beginPath();
    this.ctx.arc(rsX, rsY, rsPulse + 6, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = '#ef4444';
    this.ctx.beginPath();
    this.ctx.arc(rsX, rsY, 6.5, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.restore();



    // 3. White Dwarf (Sirius-B: Blinding Core + Stellar Diffraction Spikes)
    const wdX = isRadarOnly ? w * 0.40 : w * 0.60;
    const wdY = isRadarOnly ? h * 0.16 : h * 0.14;
    const wdShimmer = 1 + Math.sin(Date.now() / 220) * 0.25;

    this.ctx.save();
    const wdGrad = this.ctx.createRadialGradient(wdX, wdY, 1, wdX, wdY, 11 * wdShimmer);
    wdGrad.addColorStop(0, '#ffffff');
    wdGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.75)');
    wdGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');

    this.ctx.fillStyle = wdGrad;
    this.ctx.beginPath();
    this.ctx.arc(wdX, wdY, 11 * wdShimmer, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = '#ffffff';
    this.ctx.beginPath();
    this.ctx.arc(wdX, wdY, 3.8, 0, Math.PI * 2);
    this.ctx.fill();

    // 4-point Stellar Cross Spikes
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    const sLen = 9 * wdShimmer;
    this.ctx.moveTo(wdX - sLen, wdY);
    this.ctx.lineTo(wdX + sLen, wdY);
    this.ctx.moveTo(wdX, wdY - sLen);
    this.ctx.lineTo(wdX, wdY + sLen);
    this.ctx.stroke();
    this.ctx.restore();



    // 4. Ringed Exotic Planet (Kepler Gas Giant: Atmospheric Bands + Orbital Rings)
    const plX = isRadarOnly ? w * 0.72 : w * 0.80;
    const plY = isRadarOnly ? h * 0.64 : h * 0.62;

    this.ctx.save();
    const plGrad = this.ctx.createLinearGradient(plX - 8, plY - 8, plX + 8, plY + 8);
    plGrad.addColorStop(0, '#059669');
    plGrad.addColorStop(0.45, '#0284c7');
    plGrad.addColorStop(1, '#4f46e5');

    this.ctx.fillStyle = plGrad;
    this.ctx.beginPath();
    this.ctx.arc(plX, plY, 8, 0, Math.PI * 2);
    this.ctx.fill();

    // 3D Planetary Ring
    this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
    this.ctx.lineWidth = 1.8;
    this.ctx.beginPath();
    this.ctx.ellipse(plX, plY, 16, 5.5, -0.32, 0, Math.PI * 2);
    this.ctx.stroke();
    this.ctx.restore();


  }

  // ----------------------------------------------------------------------
  // RADAR PGT HARVEST ENGINE (PLAN-RADAR-PGT)
  // Spawns floating PGT coin (~1 every 10s), stays until clicked, max 10/day
  // ----------------------------------------------------------------------
  getRadarHarvestDailyLimit() {
    if (typeof this._radarPgtMaxDaily === 'number' && this._radarPgtMaxDaily > 0) {
      return this._radarPgtMaxDaily;
    }
    const isVip = Boolean(window.appState && typeof window.appState.isVipActive === 'function' && window.appState.isVipActive());
    return isVip ? 20 : 10;
  }

  async initRadarPgtHarvest() {
    this._radarPgtClaimsToday = 0;
    this._radarPgtMaxDaily = null;
    this._radarPgtCoinSpawned = false;
    this._radarPgtClaimInProgress = false;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('polygame_radar_double_mode');
        localStorage.removeItem('polygame_radar_harvest_pref');
      }
    } catch (e) {}

    await this.fetchRadarHarvestStatus();

    // Schedule coin spawn in ~30-45 seconds (3-4x more rare) if daily cap not reached
    if (this._radarPgtClaimsToday < this.getRadarHarvestDailyLimit() && !this._radarPgtCoinSpawned) {
      this.scheduleNextRadarPgtCoin(Math.random() * 15000 + 30000);
    }
  }

  async fetchRadarHarvestStatus() {
    const sb = (typeof supabase !== 'undefined') ? supabase : (window.supabase || null);
    const pid = (window.appState && typeof window.appState.getPlayerId === 'function') 
      ? window.appState.getPlayerId() 
      : ((window.appState && window.appState.state) ? (window.appState.state.playerId || window.appState.state.walletAddress) : null);

    if (!sb || !pid || String(pid).startsWith('0xguest')) {
      const limit = this.getRadarHarvestDailyLimit();
      this.updateRadarHarvestUI(0, limit, limit);
      return;
    }

    try {
      const { data, error } = await sb.rpc('get_polyspace_radar_harvest_status', {
        p_player_id: String(pid).toLowerCase()
      });
      if (!error && data && data.success) {
        this._radarPgtClaimsToday = parseInt(data.claims_today || 0, 10);
        if (data.max_daily !== undefined && data.max_daily !== null) {
          this._radarPgtMaxDaily = parseInt(data.max_daily, 10);
        }
        this.updateRadarHarvestUI(this._radarPgtClaimsToday, data.claims_remaining, this._radarPgtMaxDaily);
      }
    } catch (e) {
      console.warn('[fetchRadarHarvestStatus Exception]', e);
    }
  }

  scheduleNextRadarPgtCoin(delayMs = 35000) {
    if (this._radarPgtSpawnTimer) {
      clearTimeout(this._radarPgtSpawnTimer);
      this._radarPgtSpawnTimer = null;
    }
    if (this._radarPgtClaimsToday >= this.getRadarHarvestDailyLimit() || this._radarPgtCoinSpawned) return;

    this._radarPgtSpawnTimer = setTimeout(() => {
      this.spawnRadarPgtCoin();
    }, delayMs);
  }

  spawnRadarPgtCoin() {
    if (this._radarPgtClaimsToday >= this.getRadarHarvestDailyLimit() || this._radarPgtCoinSpawned) return;
    this._radarPgtCoinSpawned = true;

    // Pick random location around tactical radar (between 50px and 130px from base)
    const angle = Math.random() * Math.PI * 2;
    const dist = 50 + Math.random() * 80;
    this._radarPgtTokenNormalized = { angle, dist };

    const laserLvl = (this.state && this.state.laserLevel) || 1;
    const mult = this.getLaserMultiplier(laserLvl);
    const minYield = (0.5 * mult).toFixed(1);
    const maxYield = (10.0 * mult).toFixed(1);
    const subtitleEl = document.getElementById('radar-harvest-subtitle');
    if (subtitleEl) {
      subtitleEl.innerHTML = `<span style="color:#00ff88; font-weight:800;">✨ Cosmic PGT Anomaly Intercepted!</span> Click token to harvest (${minYield} – ${maxYield} PGT)`;
    }
    const indicatorEl = document.getElementById('radar-harvest-status-indicator');
    if (indicatorEl) {
      indicatorEl.style.background = '#00f0ff';
      indicatorEl.style.boxShadow = '0 0 12px #00f0ff';
    }

    // Play subtle laser chime
    try {
      if (window.sfx && typeof window.sfx.playLaser === 'function') {
        window.sfx.playLaser();
      }
    } catch (e) {}
  }

  drawFloatingRadarPgtToken(baseX, baseY, mapCenterX, mapCenterY, zoom, panX, panY) {
    if (!this._radarPgtCoinSpawned || !this._radarPgtTokenNormalized) return;

    const pX = (typeof panX === 'number') ? panX : (this._mapPanX || 0);
    const pY = (typeof panY === 'number') ? panY : (this._mapPanY || 0);
    const z = (typeof zoom === 'number') ? zoom : (this._mapZoom || 1.0);

    const { angle, dist } = this._radarPgtTokenNormalized;
    const tokenX = baseX + Math.cos(angle) * dist;
    const bobY = Math.sin(Date.now() / 320) * 3.5;
    const tokenY = baseY + Math.sin(angle) * dist + bobY;

    // Record screen position for canvas click hit-testing
    const screenX = (tokenX - mapCenterX) * z + mapCenterX + pX;
    const screenY = (tokenY - mapCenterY) * z + mapCenterY + pY;
    this._radarPgtTokenScreenPos = { x: screenX, y: screenY, radius: 15 * z };

    this.ctx.save();
    this.ctx.translate(tokenX, tokenY);

    // 1. Pulsing Outer Aura / Anomaly Ring
    const pulse = 16 + Math.sin(Date.now() / 200) * 3;
    const auraGrad = this.ctx.createRadialGradient(0, 0, 6, 0, 0, pulse + 6);
    auraGrad.addColorStop(0, 'rgba(0, 240, 255, 0.45)');
    auraGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.3)');
    auraGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
    this.ctx.fillStyle = auraGrad;
    this.ctx.beginPath();
    this.ctx.arc(0, 0, pulse + 6, 0, Math.PI * 2);
    this.ctx.fill();

    // 2. Rotating Hologram Rings around the token
    const rot = (Date.now() / 1500) % (Math.PI * 2);
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.7)';
    this.ctx.lineWidth = 1.2;
    this.ctx.beginPath();
    this.ctx.ellipse(0, 0, 18, 7, rot, 0, Math.PI * 2);
    this.ctx.stroke();

    // 3. Render Circular PGT Token (official logo image or stylized token fallback)
    const tokenRadius = 13;
    if (this._pgtTokenImg && this._pgtTokenImg.complete && this._pgtTokenImg.naturalWidth > 0) {
      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.arc(0, 0, tokenRadius, 0, Math.PI * 2);
      this.ctx.clip();
      this.ctx.drawImage(this._pgtTokenImg, -tokenRadius, -tokenRadius, tokenRadius * 2, tokenRadius * 2);
      this.ctx.restore();
    } else {
      this.ctx.fillStyle = '#7c3aed';
      this.ctx.beginPath();
      this.ctx.arc(0, 0, tokenRadius, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = 'bold 9px sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText('PGT', 0, 0);
    }

    // 4. Bright Neon Cyan Border with Glow
    this.ctx.strokeStyle = '#00f0ff';
    this.ctx.lineWidth = 1.8;
    this.ctx.shadowColor = '#00f0ff';
    this.ctx.shadowBlur = 8;
    this.ctx.beginPath();
    this.ctx.arc(0, 0, tokenRadius, 0, Math.PI * 2);
    this.ctx.stroke();
    this.ctx.shadowBlur = 0;

    this.ctx.restore();
  }

  handleRadarCoinClick() {
    this.claimRadarPgtHarvest();
  }

  async claimRadarPgtHarvest() {
    if (this._radarPgtClaimInProgress) return;
    const dailyLimit = this.getRadarHarvestDailyLimit();
    if (this._radarPgtClaimsToday >= dailyLimit) {
      if (window.triggerToast) window.triggerToast(`Daily limit of ${dailyLimit} radar PGT harvests reached!`, "warning");
      return;
    }

    const sb = (typeof supabase !== 'undefined') ? supabase : (window.supabase || null);
    const pid = (window.appState && typeof window.appState.getPlayerId === 'function') 
      ? window.appState.getPlayerId() 
      : ((window.appState && window.appState.state) ? (window.appState.state.playerId || window.appState.state.walletAddress) : null);

    if (!sb || !pid) {
      if (window.triggerToast) window.triggerToast("Please connect your wallet to harvest PGT!", "warning");
      return;
    }

    this._radarPgtClaimInProgress = true;
    const wrapper = document.getElementById('radar-pgt-coin-wrapper');
    if (wrapper) {
      wrapper.style.opacity = '0.5';
      wrapper.style.pointerEvents = 'none';
    }

    try {
      const { data, error } = await sb.rpc('claim_polyspace_radar_harvest', {
        p_player_id: String(pid).toLowerCase(),
        p_gamble_double: false
      });

      if (!error && data && data.success) {
        this._radarPgtClaimsToday = parseInt(data.claims_today, 10);
        if (data.max_daily !== undefined && data.max_daily !== null) {
          this._radarPgtMaxDaily = parseInt(data.max_daily, 10);
        }
        this._radarPgtCoinSpawned = false;
        this._radarPgtTokenScreenPos = null;
        this._radarPgtTokenNormalized = null;

        // Authoritatively update PGT balance in app state
        if (data.new_balance !== undefined && window.appState) {
          window.appState.update({ balancePgt: parseFloat(parseFloat(data.new_balance).toFixed(2)) });
        }

        const rewardVal = parseFloat(data.reward_pgt || 0).toFixed(2);
        const laserMult = parseFloat(data.laser_mult || this.getLaserMultiplier(this.state.laserLevel || 1)).toFixed(2);

        try {
          if (data.is_jackpot && window.confetti) {
            window.confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
          }
          if (window.sfx && typeof window.sfx.playDeposit === 'function') {
            window.sfx.playDeposit();
          } else if (window.sfx && typeof window.sfx.playLaser === 'function') {
            window.sfx.playLaser();
          }
        } catch (e) {}
        const msg = data.is_jackpot 
          ? `🌟 SUPERNOVA JACKPOT! +${rewardVal} PGT Harvested (x${laserMult} Laser Bonus)!` 
          : `✨ Radar PGT Harvested: +${rewardVal} PGT (x${laserMult} Laser Bonus)!`;
        if (window.triggerToast) {
          window.triggerToast(msg, "success");
        }

        this.updateRadarHarvestUI(this._radarPgtClaimsToday, data.claims_remaining, this._radarPgtMaxDaily);

        // Schedule next coin after ~30-45 seconds (3-4x more rare) if remaining < dailyLimit
        if (this._radarPgtClaimsToday < this.getRadarHarvestDailyLimit()) {
          this.scheduleNextRadarPgtCoin(Math.random() * 15000 + 30000);
        }
      } else {
        const err = (data && data.error) || (error && error.message) || 'Harvest failed';
        if (window.triggerToast) window.triggerToast(`⚠️ ${err}`, "warning");
        if (wrapper) {
          wrapper.style.opacity = '1';
          wrapper.style.pointerEvents = 'auto';
        }
      }
    } catch (err) {
      console.warn('[claimRadarPgtHarvest Exception]', err);
      if (wrapper) {
        wrapper.style.opacity = '1';
        wrapper.style.pointerEvents = 'auto';
      }
    } finally {
      this._radarPgtClaimInProgress = false;
    }
  }

  updateRadarHarvestUI(claimsToday, claimsRemaining, maxDaily = null) {
    const countEl = document.getElementById('radar-harvest-count');
    const badgeEl = document.getElementById('radar-harvest-badge');
    const subtitleEl = document.getElementById('radar-harvest-subtitle');
    const indicatorEl = document.getElementById('radar-harvest-status-indicator');
    const laserBadge = document.getElementById('radar-laser-badge');
    const dailyLimit = (typeof maxDaily === 'number' && maxDaily > 0) ? maxDaily : this.getRadarHarvestDailyLimit();
    const vipTag = dailyLimit > 10 ? ' <span style="color:#ffd700; font-size:0.65rem;">(VIP 2x)</span>' : '';

    const laserLvl = (this.state && this.state.laserLevel) || 1;
    const mult = this.getLaserMultiplier(laserLvl);
    const pct = Math.round((mult - 1.0) * 100);
    const minYield = (0.5 * mult).toFixed(1);
    const maxYield = (10.0 * mult).toFixed(1);

    if (laserBadge) {
      laserBadge.innerText = `🔬 Laser: Lvl ${laserLvl} (+${pct}% Yield / ${mult.toFixed(2)}x)`;
    }

    if (countEl) countEl.innerText = claimsToday;

    if (claimsToday >= dailyLimit) {
      if (badgeEl) {
        badgeEl.style.background = 'rgba(255, 170, 0, 0.15)';
        badgeEl.style.borderColor = 'var(--color-warning)';
        badgeEl.style.color = '#ffd700';
        badgeEl.innerHTML = `🪙 Radar Harvest: <strong style="color:#fff;">${claimsToday} / ${dailyLimit}</strong> (Capped)${vipTag}`;
      }
      if (subtitleEl) {
        if (dailyLimit <= 10) {
          subtitleEl.innerHTML = `Daily harvest limit reached (${claimsToday}/${dailyLimit}) • Resets at 00:00 UTC • <a href="javascript:void(0)" onclick="if(window.switchTab) window.switchTab('profile');" style="color:#00f0ff; font-weight:800; text-decoration:underline;">👑 Become VIP for 2x (20/day)!</a>`;
        } else {
          subtitleEl.innerText = `Daily harvest limit reached (${claimsToday}/${dailyLimit}) • Resets at 00:00 UTC`;
        }
        subtitleEl.style.color = '#ffd700';
      }
      if (indicatorEl) {
        indicatorEl.style.background = '#ffd700';
        indicatorEl.style.boxShadow = '0 0 8px #ffd700';
      }
      this._radarPgtCoinSpawned = false;
      this._radarPgtTokenScreenPos = null;
      this._radarPgtTokenNormalized = null;
    } else {
      if (badgeEl) {
        badgeEl.style.background = 'rgba(0, 240, 255, 0.15)';
        badgeEl.style.borderColor = 'rgba(0, 240, 255, 0.4)';
        badgeEl.style.color = '#00f0ff';
        badgeEl.innerHTML = `🪙 Radar Harvest: <strong style="color:#fff;">${claimsToday}</strong> / ${dailyLimit} Today${vipTag}`;
      }
      if (subtitleEl) {
        if (this._radarPgtCoinSpawned) {
          subtitleEl.innerHTML = `<span style="color:#00ff88; font-weight:800;">✨ Cosmic PGT Anomaly Intercepted!</span> Click token to harvest (${minYield} – ${maxYield} PGT)`;
        } else {
          subtitleEl.innerText = `Cosmic PGT tokens drift across tactical radar • Click token to harvest (${minYield} – ${maxYield} PGT)`;
          subtitleEl.style.color = 'var(--text-muted)';
        }
      }
      if (indicatorEl) {
        indicatorEl.style.background = this._radarPgtCoinSpawned ? '#00f0ff' : '#00ff88';
        indicatorEl.style.boxShadow = this._radarPgtCoinSpawned ? '0 0 10px #00f0ff' : '0 0 8px #00ff88';
      }
    }
  }
}

const descriptors = Object.getOwnPropertyDescriptors(EngineHyperdriveRadarMixin.prototype);
delete descriptors.constructor;
export const engineHyperdriveRadarMethods = descriptors;
