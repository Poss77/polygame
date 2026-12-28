// Auto-extracted from space.js (L2461-L4255)
class EngineExpeditionsMixin {
  // --- PASSIVE OFFLINE EXPEDITIONS ---

  async startOfflineExpedition(destinationType, count = 1) {
    if (this._isLaunchingExpedition) return;
    this._isLaunchingExpedition = true;

    try {
      await this.syncCloudSpaceState(false);
      if (!this.state.expeditions) this.state.expeditions = [];
      
      const maxSlots = Math.min(5, 3 + Math.floor((this.state.warpLevel || 1) / 10));
      const availableSlots = Math.max(0, maxSlots - this.state.expeditions.length);

      if (availableSlots <= 0) {
        if (window.triggerToast) window.triggerToast(`All ${maxSlots} Fleet Slots are active! Wait for an expedition to finish.`, "error");
        return;
      }

      // Anti-Cheat: Clamp requested launch count strictly between 1 and availableSlots
      const reqCount = parseInt(count, 10) || (this._selectedExpeditionBatch || 1);
      const launchCount = Math.min(Math.max(1, reqCount), availableSlots);

      const sbClient = this.getSupabaseClient();
      const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;
      const canonicalId = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();

      // 1. ATOMIC SERVER-SIDE EXPEDITION LAUNCH (RPC)
      if (sbClient && isPlayerConnected && canonicalId) {
        try {
          const { data, error } = await this.executeRpc('start_polyspace_expedition', {
            p_player_id: canonicalId,
            p_destination: destinationType,
            p_count: launchCount
          });

          if (!error && data && data.success) {
            this.state = data.space_state;
            this._lastLocalSaveTimestamp = Date.now();
            if (window.appState) {
              window.appState.state.spaceState = { ...this.state };
              window.appState._spaceStateDirty = false;
              if (typeof window.appState.save === 'function') {
                window.appState.save();
              }
            }
            try {
              localStorage.setItem('polyspace_state', JSON.stringify(this.state));
            } catch (e) {}

            this._selectedExpeditionBatch = 1;
            this.updateUI();
            if (typeof window.updateSpaceNavBadge === 'function') window.updateSpaceNavBadge();

            const actualCount = data.launched_count || launchCount;
            const destName = data.destination || destinationType;
            if (window.triggerToast) {
              if (actualCount > 1) {
                window.triggerToast(`🚀 Launched ${actualCount} Starships to ${destName}! You can close the tab!`, "success");
              } else {
                window.triggerToast(`Launched Starship to ${destName}! You can close the tab!`, "success");
              }
            }
            return;
          } else if (error || (data && !data.success)) {
            const errMsg = (data && data.error) || (error && error.message) || "Failed to launch expedition";
            console.warn("[PolySpace start_polyspace_expedition error]", errMsg);
            const lowerErr = String(errMsg).toLowerCase();
            const isAuthErr = lowerErr.includes('authentication_required') || lowerErr.includes('jwt') || lowerErr.includes('token') || lowerErr.includes('401') || lowerErr.includes('permission denied');
            if (window.triggerToast) {
              if (errMsg.includes("requires Warp") || errMsg.includes("Fleet Slots are currently in use")) {
                window.triggerToast(errMsg, "error");
              } else if (isAuthErr) {
                window.triggerToast("⚠️ Session expired — please reconnect your wallet/account and retry launching.", "error");
              } else {
                window.triggerToast(`⚠️ Expedition launch failed: ${errMsg}`, "error");
              }
            }
            await this.syncCloudSpaceState(true);
            return;
          }
        } catch (rpcErr) {
          console.warn("[PolySpace start_polyspace_expedition Exception]", rpcErr);
          if (window.triggerToast) {
            window.triggerToast("⚠️ Network error launching expedition — please retry.", "error");
          }
          await this.syncCloudSpaceState(true);
          return;
        }
      }

      // Never allow silent local-only phantom expeditions for connected players
      if (isPlayerConnected) {
        if (window.triggerToast) window.triggerToast("⚠️ Unable to reach server to launch expedition. Please refresh and try again.", "error");
        await this.syncCloudSpaceState(true);
        return;
      }

      // Offline / Guest Local Fallback:

      let baseDurationMs = 15 * 60 * 1000; // 15 mins base
      let name = "Alpha Asteroid Belt";

      if (destinationType === 'nebula') {
        if (this.state.warpLevel < 2) {
          if (window.triggerToast) window.triggerToast("Requires Warp Drive Lvl 2!", "error");
          return;
        }
        baseDurationMs = 2 * 60 * 60 * 1000; // 2 hours base
        name = "Neon Nebula";
      } else if (destinationType === 'void') {
        if (this.state.warpLevel < 3) {
          if (window.triggerToast) window.triggerToast("Requires Warp Drive Lvl 3!", "error");
          return;
        }
        baseDurationMs = 8 * 60 * 60 * 1000; // 8 hours base
        name = "Deep Void Exoplanet";
      } else if (destinationType === 'sector9') {
        if (this.state.warpLevel < 4) {
          if (window.triggerToast) window.triggerToast("Requires Warp Drive Lvl 4!", "error");
          return;
        }
        baseDurationMs = 24 * 60 * 60 * 1000; // 24 hours (1 Day) base
        name = "Deep Space Sector 9";
      } else if (destinationType === 'deepspace') {
        if (this.state.warpLevel < 5) {
          if (window.triggerToast) window.triggerToast("Requires Warp Drive Lvl 5!", "error");
          return;
        }
        baseDurationMs = 72 * 60 * 60 * 1000; // 72 hours (3 Days) base
        name = "3-Day Deep-Space Expedition";
      } else if (destinationType === 'odyssey') {
        if (this.state.warpLevel < 6) {
          if (window.triggerToast) window.triggerToast("Requires Warp Drive Lvl 6!", "error");
          return;
        }
        baseDurationMs = 7 * 24 * 60 * 60 * 1000; // 7 Days (168 Hours) base
        name = "7-Day Deep-Space Odyssey";
      }

      // Apply Warp Drive Speed Boost Reduction (+5% speed per level)
      const warpSpeedMult = 1 + ((this.state.warpLevel - 1) * 0.05);
      const durationMs = Math.round(baseDurationMs / warpSpeedMult);

      const startTime = Date.now();
      const endTime = startTime + durationMs;

      for (let i = 0; i < launchCount; i++) {
        const expSuffix = launchCount > 1 ? ` #${i + 1}` : '';
        this.state.expeditions.push({
          id: 'exp_' + (startTime + i) + '_' + Math.random().toString(36).substr(2, 5),
          type: destinationType,
          name: `${name}${expSuffix}`,
          startTime: startTime,
          endTime: endTime
        });
      }

      // Reset selected batch after launch
      this._selectedExpeditionBatch = 1;

      await this.saveSpaceState();
      if (window.triggerToast) {
        if (launchCount > 1) {
          window.triggerToast(`🚀 Launched ${launchCount} Starships to ${name}! You can close the tab!`, "success");
        } else {
          window.triggerToast(`Launched Starship to ${name}! You can close the tab!`, "success");
        }
      }
    } finally {
      this._isLaunchingExpedition = false;
    }
  }

  async executePolySpaceClaimRpc(canonicalId, expeditionId = 'ALL') {
    const sbClient = this.getSupabaseClient();
    let res = await this.executeRpc('claim_polyspace_expedition', {
      p_player_id: canonicalId,
      p_expedition_id: expeditionId || 'ALL'
    });

    if (res?.data && !res.data.success && res.data.turnstile_required) {
      if (window.triggerToast && res.data.error) {
        window.triggerToast(`🛡️ ${res.data.error}`, 'warning');
      }
      if (window.arcadeSecurity && typeof window.arcadeSecurity.promptTurnstileChallenge === 'function') {
        const challengeRes = await window.arcadeSecurity.promptTurnstileChallenge('PolySpace Fleet');
        const isVerified = (typeof challengeRes === 'object' && challengeRes !== null)
          ? challengeRes.verified
          : Boolean(challengeRes);
        const token = (typeof challengeRes === 'object' && challengeRes !== null && challengeRes.token)
          ? challengeRes.token
          : (window.arcadeSecurity.getLastVerifiedToken ? window.arcadeSecurity.getLastVerifiedToken() : null);

        if (!isVerified || !token || !sbClient) {
          return { data: { success: false, error: 'Human verification cancelled or incomplete.' }, error: null };
        }

        const { data: vData, error: vErr } = await sbClient.functions.invoke('verify-turnstile', {
          body: {
            playerId: canonicalId,
            turnstileToken: token,
            gameName: 'PolySpace'
          }
        });

        if (vErr || (vData && !vData.success)) {
          return { data: { success: false, error: vData?.error || vErr?.message || 'Human verification failed.' }, error: vErr };
        }

        if (typeof window.arcadeSecurity.clearLastVerifiedToken === 'function') {
          window.arcadeSecurity.clearLastVerifiedToken();
        }

        res = await this.executeRpc('claim_polyspace_expedition', {
          p_player_id: canonicalId,
          p_expedition_id: expeditionId || 'ALL'
        });
      }
    }

    return res;
  }

  async claimExpeditionLoot(expId, isBatch = false) {
    if (!isBatch) {
      if (this._isClaimingExpedition) return null;
      this._isClaimingExpedition = true;
    }
    try {
      const sbClient = this.getSupabaseClient();
      const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;
      const canonicalId = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();

      // 1. ATOMIC SERVER-SIDE CLAIM (Anti-Cheat & Multi-Window Mutex)
      if (sbClient && isPlayerConnected && canonicalId) {
        try {
          const { data, error } = await this.executePolySpaceClaimRpc(canonicalId, expId || 'ALL');

          if (!error && data && data.success) {
            const { earned_iron, earned_tit, earned_quant, earned_pgt_ore, earned_pgt, is_critical, discovered_relic, exp_name, new_balance, new_space_state } = data;

            // Sync local state directly with authoritative server space_state
            this._lastLocalSaveTimestamp = Date.now();
            if (window.appState) {
              if (window.appState._dbSaveTimer) {
                clearTimeout(window.appState._dbSaveTimer);
                window.appState._dbSaveTimer = null;
              }
              window.appState._spaceStateDirty = false;
            }

            if (new_space_state && typeof new_space_state === 'object') {
              this.state = { ...this.state, ...new_space_state };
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
            if (typeof window.updateSpaceNavBadge === 'function') window.updateSpaceNavBadge();

          // Authoritative PGT balance update
          if (new_balance !== undefined && new_balance !== null && window.appState) {
            window.appState.update({ balancePgt: parseFloat(parseFloat(new_balance).toFixed(2)) });
          }

          // In-game relic celebration if rolled
          if (discovered_relic && discovered_relic.id) {
            const rMeta = (typeof window.getRelicMeta === 'function') ? window.getRelicMeta(discovered_relic.id) : null;
            if (typeof window.triggerRelicCelebration === 'function') {
              window.triggerRelicCelebration({
                id: discovered_relic.id,
                name: rMeta ? rMeta.name : discovered_relic.id.replace(/_/g, ' ').toUpperCase(),
                rarity: rMeta ? rMeta.rarity : 'rare',
                gameName: 'PolySpace',
                image: `metadata/images/relics/${discovered_relic.id}.jpg`,
                skipRpc: true // already granted server-side in claim_polyspace_expedition
              });
            }
          }

          if (window.trackQuestProgress) window.trackQuestProgress('mining', 1);

          this.updateUI();

          // Floating loot particles
          if (this.canvas) {
            this.particles = this.particles || [];
            const cx = this.width * 0.22;
            const cy = this.height / 2;
            this.particles.push({ text: `+${earned_iron} Iron`, color: '#aaaaaa', x: cx, y: cy, vy: -1.5 - Math.random(), life: 1.0 });
            if (earned_tit > 0) this.particles.push({ text: `+${earned_tit} Tit`, color: '#38bdf8', x: cx, y: cy + 15, vy: -1.2 - Math.random(), life: 1.0 });
            if (earned_quant > 0) this.particles.push({ text: `+${earned_quant} Quant`, color: '#ff00ff', x: cx, y: cy + 30, vy: -1.0 - Math.random(), life: 1.0 });
            if (earned_pgt_ore > 0) this.particles.push({ text: `+${earned_pgt_ore} PGT Ore!`, color: '#ffd700', x: cx, y: cy - 45, vy: -2.0 - Math.random(), life: 2.0 });
            if (earned_pgt > 0) this.particles.push({ text: `+${earned_pgt} PGT`, color: '#ffaa00', x: cx, y: cy - 15, vy: -1.8 - Math.random(), life: 1.0 });
            if (is_critical) this.particles.push({ text: 'CRITICAL SUCCESS (3x)!', color: '#ff0055', x: cx, y: cy - 30, vy: -2, life: 1.5 });
          }

          const pgtOreToastStr = earned_pgt_ore > 0 ? `, +${earned_pgt_ore} Rare PGT Ore` : '';
          const toastMsg = is_critical 
            ? `CRITICAL SUCCESS! 3x Loot Claimed from ${exp_name || 'Fleet'}! +${earned_iron} Iron, +${earned_tit} Tit${pgtOreToastStr} & +${earned_pgt} PGT!`
            : `Loot Claimed from ${exp_name || 'Fleet'}! +${earned_iron} Iron, +${earned_tit} Tit${pgtOreToastStr} & +${earned_pgt} PGT!`;
          if (!isBatch && window.triggerToast) window.triggerToast(toastMsg, is_critical ? "warning" : "success");
          if (!isBatch && window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();

          return {
            earnedIron: earned_iron,
            earnedTit: earned_tit,
            earnedQuant: earned_quant,
            earnedPgtOre: earned_pgt_ore,
            earnedPgt: earned_pgt,
            isCritical: is_critical,
            discoveredRelic: discovered_relic,
            expName: exp_name
          };
        } else if (data && !data.success) {
          if (data.error && data.error.includes('in progress')) {
            if (window.triggerToast) window.triggerToast("Expedition is still in progress!", "error");
            return null;
          } else {
            if (window.triggerToast) window.triggerToast(data.error || "Expedition not ready to claim!", "info");
            await this.syncCloudSpaceState(true);
            return null;
          }
        } else if (error) {
          console.warn("[PolySpace claim_polyspace_expedition RPC Error]", error);
          if (!isBatch && window.triggerToast) {
            const lowerErr = String(error.message || '').toLowerCase();
            const isAuthErr = lowerErr.includes('authentication_required') || lowerErr.includes('jwt') || lowerErr.includes('token') || lowerErr.includes('401') || lowerErr.includes('permission denied');
            window.triggerToast(
              isAuthErr
                ? "⚠️ Session expired — please reconnect your wallet/account and retry claiming."
                : `Claim failed: ${error.message || 'Server error — please retry.'}`,
              "error"
            );
          }
        }
      } catch (rpcErr) {
        console.warn("[PolySpace claim_polyspace_expedition RPC Exception]", rpcErr);
        if (!isBatch && window.triggerToast) {
          window.triggerToast("⚠️ Claim failed due to a network error — please retry.", "error");
        }
      }
    }

    // For connected players, claiming MUST be authoritative via Supabase RPC.
    // Do not allow client-side fallbacks that fake rewards or desync fleet slots.
    if (isPlayerConnected) {
      await this.syncCloudSpaceState(true);
      return null;
    }

    // 2. Client-Side Offline Fallback (Only for local guests without an account)
    if (!isBatch) {
      await this.syncCloudSpaceState(true);
    }
    if (!this.state.expeditions || this.state.expeditions.length === 0) return null;

    const idx = this.state.expeditions.findIndex(e => e.id === expId || (!expId && Date.now() >= e.endTime));
    if (idx === -1) return null;

    const exp = this.state.expeditions[idx];
    if (Date.now() < exp.endTime) {
      if (window.triggerToast) window.triggerToast("Expedition is still in progress!", "error");
      return null;
    }

    let earnedIron = 0;
    let earnedTit = 0;
    let earnedQuant = 0;
    let basePgt = 0.5;

    const cargoMult = (1 + (this.state.cargoLevel - 1) * 0.25);
    const laserMult = this.getLaserMultiplier(this.state.laserLevel);

    if (exp.type === 'asteroids') {
      earnedIron = Math.floor(40 * cargoMult);
      basePgt = 0.5;
    } else if (exp.type === 'nebula') {
      earnedIron = Math.floor(110 * cargoMult);
      earnedTit = Math.floor(35 * cargoMult);
      basePgt = 1.7;
    } else if (exp.type === 'void') {
      earnedIron = Math.floor(240 * cargoMult);
      earnedTit = Math.floor(80 * cargoMult);
      earnedQuant = Math.floor(20 * cargoMult);
      basePgt = 3.8;
    } else if (exp.type === 'sector9') { // 24-Hour Expedition
      earnedIron = Math.floor(550 * cargoMult);
      earnedTit = Math.floor(180 * cargoMult);
      earnedQuant = Math.floor(45 * cargoMult);
      basePgt = 7.2;
    } else if (exp.type === 'deepspace') { // 3-Day Deep Space Expedition
      earnedIron = Math.floor(1100 * cargoMult);
      earnedTit = Math.floor(380 * cargoMult);
      earnedQuant = Math.floor(100 * cargoMult);
      basePgt = 17.125;
    } else if (exp.type === 'odyssey') { // 7-Day Odyssey Expedition
      earnedIron = Math.floor(2200 * cargoMult);
      earnedTit = Math.floor(850 * cargoMult);
      earnedQuant = Math.floor(250 * cargoMult);
      basePgt = 30.625;
    }

    const shipInfo = this.getEquippedStarshipMultiplier();
    let earnedPgt = basePgt * laserMult * (shipInfo.mult || 1.0);

    // Apply ±20% Exploration Variance RNG (0.80 to 1.20)
    const pgtVariance = 0.80 + (Math.random() * 0.40);
    earnedPgt = earnedPgt * pgtVariance;
    earnedPgt = parseFloat(earnedPgt.toFixed(2));

    // CRITICAL SUCCESS RNG (10% chance for 3x Mega Payout)
    let isCritical = false;
    if (Math.random() < 0.10) {
      isCritical = true;
      earnedIron *= 3;
      earnedTit *= 3;
      earnedQuant *= 3;
      earnedPgt = parseFloat((earnedPgt * 3).toFixed(2));
    }

    // Serie 2 Relics Set Multiplier (1.5x Ore & PGT on PolySpace Missions)
    const s2Info = this.getSeason2RelicBonusInfo();
    const s2Mult = s2Info.mult || 1.0;
    if (s2Mult > 1.0) {
      earnedIron = Math.floor(earnedIron * s2Mult);
      earnedTit = Math.floor(earnedTit * s2Mult);
      earnedQuant = Math.floor(earnedQuant * s2Mult);
      earnedPgt = parseFloat((earnedPgt * s2Mult).toFixed(2));
    }

    // Rare PGT Ore Extraction (Requires Mining Laser Level >= 35)
    let earnedPgtOre = 0;
    if ((this.state.laserLevel || 1) >= 35) {
      let pgtOreChance = 0.02; // Asteroids (15m): 2.0%
      if (exp.type === 'nebula') pgtOreChance = 0.05;      // Nebula (2h): 5.0%
      else if (exp.type === 'void') pgtOreChance = 0.10;    // Void (8h): 10.0%
      else if (exp.type === 'sector9') pgtOreChance = 0.18; // Sector 9 (24h): 18.0%
      else if (exp.type === 'deepspace') pgtOreChance = 0.30; // Deep Space (3-Day): 30.0%
      else if (exp.type === 'odyssey') pgtOreChance = 0.50; // Odyssey (7-Day): 50.0%

      if (Math.random() < pgtOreChance) {
        earnedPgtOre = 1;
        if ((exp.type === 'deepspace' && Math.random() < 0.15) || (exp.type === 'odyssey' && Math.random() < 0.30)) {
          earnedPgtOre = 2;
        }
        if (isCritical) {
          earnedPgtOre += 1;
        }
      }
    }

    this.state.iron += earnedIron;
    this.state.titanium += earnedTit;
    this.state.quantum += earnedQuant;
    if (earnedPgtOre > 0) {
      this.state.pgtOre = (this.state.pgtOre || 0) + earnedPgtOre;
    }
    this.state.mineralsMinedTotal = (this.state.mineralsMinedTotal || 0) + earnedIron + earnedTit + earnedQuant + earnedPgtOre;
    this.state.pgtMinedTotal = parseFloat(((this.state.pgtMinedTotal || 0) + earnedPgt).toFixed(2));

    // Create Log Entry for Mission Outcome History
    if (!Array.isArray(this.state.missionLogs)) {
      this.state.missionLogs = [];
    }

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const logEntry = {
      id: 'log_' + Date.now(),
      name: exp.name,
      time: timeStr,
      timestamp: Date.now(),
      earnedIron,
      earnedTit,
      earnedQuant,
      earnedPgtOre,
      earnedPgt,
      isCritical,
      starshipMult: shipInfo.mult || 1.0,
      starshipRarity: shipInfo.rarity || null,
      s2RelicMult: s2Mult
    };

    this.state.missionLogs.unshift(logEntry);
    if (this.state.missionLogs.length > 20) {
      this.state.missionLogs = this.state.missionLogs.slice(0, 20);
    }

    // Remove claimed expedition from active list & persist state instantly to DB + localStorage
    this.state.expeditions.splice(idx, 1);
    if (window.trackQuestProgress) window.trackQuestProgress('mining', 1);

    await this.saveSpaceState();

    if (this.canvas) {
      this.particles = this.particles || [];
      const cx = this.width * 0.22;
      const cy = this.height / 2;
      this.particles.push({ text: `+${earnedIron} Iron`, color: '#aaaaaa', x: cx, y: cy, vy: -1.5 - Math.random(), life: 1.0 });
      if (earnedTit > 0) this.particles.push({ text: `+${earnedTit} Tit`, color: '#38bdf8', x: cx, y: cy + 15, vy: -1.2 - Math.random(), life: 1.0 });
      if (earnedQuant > 0) this.particles.push({ text: `+${earnedQuant} Quant`, color: '#ff00ff', x: cx, y: cy + 30, vy: -1.0 - Math.random(), life: 1.0 });
      if (earnedPgtOre > 0) this.particles.push({ text: `+${earnedPgtOre} PGT Ore!`, color: '#ffd700', x: cx, y: cy - 45, vy: -2.0 - Math.random(), life: 2.0 });
      if (earnedPgt > 0) this.particles.push({ text: `+${earnedPgt} PGT`, color: '#ffaa00', x: cx, y: cy - 15, vy: -1.8 - Math.random(), life: 1.0 });
      if (isCritical) {
        this.particles.push({ text: 'CRITICAL SUCCESS (3x)!', color: '#ff0055', x: cx, y: cy - 30, vy: -2, life: 1.5 });
      }
    }

    const pgtOreToastStr = earnedPgtOre > 0 ? `, +${earnedPgtOre} Rare PGT Ore` : '';
    const toastMsg = isCritical 
      ? `CRITICAL SUCCESS! 3x Loot Claimed from ${exp.name}! +${earnedIron} Iron, +${earnedTit} Tit${pgtOreToastStr} & +${earnedPgt} PGT!`
      : `Loot Claimed from ${exp.name}! +${earnedIron} Iron, +${earnedTit} Tit${pgtOreToastStr} & +${earnedPgt} PGT!`;
    if (!isBatch && window.triggerToast) window.triggerToast(toastMsg, isCritical ? "warning" : "success");
    if (!isBatch && window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();

    return {
      earnedIron,
      earnedTit,
      earnedQuant,
      earnedPgtOre,
      earnedPgt,
      isCritical,
      discoveredRelic: null,
      expName: exp.name
    };
    } finally {
      if (!isBatch) this._isClaimingExpedition = false;
    }
  }

  async claimAllExpeditions() {
    if (this._isClaimingExpedition) return;
    this._isClaimingExpedition = true;
    try {
      const sbClient = this.getSupabaseClient();
      const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;
      const canonicalId = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();

      // 1. Atomic Server-Side Batch Claim
      if (sbClient && isPlayerConnected && canonicalId) {
        try {
          const { data, error } = await this.executePolySpaceClaimRpc(canonicalId, 'ALL');

          if (!error && data && data.success) {
            const { claimed_count, earned_iron, earned_tit, earned_quant, earned_pgt_ore, earned_pgt, new_balance, new_space_state, discovered_relic } = data;

            this._lastLocalSaveTimestamp = Date.now();
            if (window.appState) {
              if (window.appState._dbSaveTimer) {
                clearTimeout(window.appState._dbSaveTimer);
                window.appState._dbSaveTimer = null;
              }
              window.appState._spaceStateDirty = false;
            }

            if (new_space_state && typeof new_space_state === 'object') {
              this.state = { ...this.state, ...new_space_state };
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

            if (new_balance !== undefined && new_balance !== null && window.appState) {
              window.appState.update({ balancePgt: parseFloat(parseFloat(new_balance).toFixed(2)) });
            }

            // In-game relic celebration if rolled in Claim All
            if (discovered_relic && discovered_relic.id) {
              const rMeta = (typeof window.getRelicMeta === 'function') ? window.getRelicMeta(discovered_relic.id) : null;
              if (typeof window.triggerRelicCelebration === 'function') {
                window.triggerRelicCelebration({
                  id: discovered_relic.id,
                  name: rMeta ? rMeta.name : discovered_relic.id.replace(/_/g, ' ').toUpperCase(),
                  rarity: rMeta ? rMeta.rarity : 'rare',
                  gameName: 'PolySpace',
                  image: `metadata/images/relics/${discovered_relic.id}.jpg`,
                  skipRpc: true // already granted server-side in claim_polyspace_expedition
                });
              }
            }

            if (window.trackQuestProgress) window.trackQuestProgress('mining', claimed_count || 1);

            this.updateUI();
            if (typeof window.updateSpaceNavBadge === 'function') window.updateSpaceNavBadge();
            if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
            const oreStr = earned_pgt_ore > 0 ? `, +${earned_pgt_ore} Rare PGT Ore` : '';
            const quantStr = earned_quant > 0 ? `, +${earned_quant} Quant` : '';
            const relicToastStr = discovered_relic?.id ? ' 🏺 QUANTUM RELIC DISCOVERED!' : '';
            if (window.triggerToast) {
              window.triggerToast(`🎁 All ${claimed_count} Expeditions Claimed! +${earned_iron} Iron, +${earned_tit} Tit${quantStr}${oreStr}${relicToastStr} & +${earned_pgt.toFixed(2)} PGT!`, "success");
            }
            return;
          } else if (data && !data.success) {
            if (window.triggerToast) window.triggerToast(data.error || "No completed expeditions ready to claim!", "info");
            await this.syncCloudSpaceState(true);
            return;
          } else if (error) {
            console.warn("[PolySpace claimAllExpeditions RPC Error]", error);
            if (window.triggerToast) {
              const lowerErr = String(error.message || '').toLowerCase();
              const isAuthErr = lowerErr.includes('authentication_required') || lowerErr.includes('jwt') || lowerErr.includes('token') || lowerErr.includes('401') || lowerErr.includes('permission denied');
              window.triggerToast(
                isAuthErr
                  ? "⚠️ Session expired — please reconnect your wallet/account and retry claiming."
                  : `Claim failed: ${error.message || 'Server error — please retry.'}`,
                "error"
              );
            }
          }
        } catch (e) {
          console.warn("[PolySpace claimAllExpeditions RPC Exception]", e);
          if (window.triggerToast) {
            window.triggerToast("⚠️ Claim failed due to a network error — please retry.", "error");
          }
        }
      }

      // For connected players, claiming MUST be authoritative via Supabase RPC.
      if (isPlayerConnected) {
        await this.syncCloudSpaceState(true);
        return;
      }

      // 2. Client-Side Offline Batch Fallback (Only for local guests without an account)
      await this.syncCloudSpaceState(true);
      if (!this.state.expeditions || this.state.expeditions.length === 0) return;
      const now = Date.now();
      const readyExpeditions = this.state.expeditions.filter(e => now >= e.endTime);
      if (readyExpeditions.length === 0) {
        if (window.triggerToast) window.triggerToast("No completed expeditions ready to claim!", "info");
        return;
      }

      let totalIron = 0;
      let totalTit = 0;
      let totalQuant = 0;
      let totalPgtOre = 0;
      let totalPgt = 0;
      let claimedCount = 0;

      const readyIds = readyExpeditions.map(e => e.id);
      for (const id of readyIds) {
        const res = await this.claimExpeditionLoot(id, true);
        if (res) {
          claimedCount++;
          totalIron += res.earnedIron || 0;
          totalTit += res.earnedTit || 0;
          totalQuant += res.earnedQuant || 0;
          totalPgtOre += res.earnedPgtOre || 0;
          totalPgt += res.earnedPgt || 0;
        }
      }

      if (claimedCount > 0) {
        await this.saveSpaceState();
        this.updateUI();
        if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
        const oreStr = totalPgtOre > 0 ? `, +${totalPgtOre} Rare PGT Ore` : '';
        const quantStr = totalQuant > 0 ? `, +${totalQuant} Quant` : '';
        if (window.triggerToast) {
          window.triggerToast(`🎁 All ${claimedCount} Expeditions Claimed! +${totalIron} Iron, +${totalTit} Tit${quantStr}${oreStr} & +${totalPgt.toFixed(2)} PGT!`, "success");
        }
      }
    } finally {
      this._isClaimingExpedition = false;
    }
  }

  clearMissionLogs() {
    this.state.missionLogs = [];
    this.state._clearMissionLogs = true;
    this.saveSpaceState().finally(() => {
      delete this.state._clearMissionLogs;
    });
  }

  async cancelAllExpeditions() {
    if (this._isCancellingExpeditions) return;
    const expeditions = this.state.expeditions || [];
    if (expeditions.length === 0) {
      if (window.triggerToast) window.triggerToast("No active expeditions to cancel!", "info");
      return;
    }

    const count = expeditions.length;
    const confirmed = window.confirm(
      `🛑 RECALL ALL STARSHIPS?\n\nAre you sure you want to cancel and abort all ${count} active expedition${count > 1 ? 's' : ''}?\n\nAll starships will return to base immediately without rewards.`
    );
    if (!confirmed) return;

    this._isCancellingExpeditions = true;
    try {
      const sbClient = this.getSupabaseClient();
      const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;
      const canonicalId = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();

      let serverSuccess = false;
      let serverErrMsg = '';
      if (sbClient && isPlayerConnected && canonicalId) {
        try {
          const { data, error } = await this.executeRpc('cancel_polyspace_expeditions', {
            p_player_id: canonicalId,
            p_expedition_id: 'ALL'
          });
          if (!error && data && data.success) {
            serverSuccess = true;
            if (data.new_space_state && typeof data.new_space_state === 'object') {
              this.state = { ...this.state, ...data.new_space_state };
              if (window.appState) {
                window.appState.state.spaceState = { ...this.state };
                if (typeof window.appState.save === 'function') {
                  window.appState.save();
                }
              }
            } else {
              this.state.expeditions = [];
            }
          } else {
            serverErrMsg = (data && data.error) || (error && error.message) || '';
          }
        } catch (rpcErr) {
          serverErrMsg = (rpcErr && rpcErr.message) || '';
          console.warn("[PolySpace cancel_polyspace_expeditions RPC Exception]", rpcErr);
        }
      }

      if (isPlayerConnected && !serverSuccess) {
        if (window.triggerToast) {
          window.triggerToast(`⚠️ Could not recall starships on server: ${serverErrMsg || 'please retry.'}`, "error");
        }
        await this.syncCloudSpaceState(true);
        return;
      }

      if (!serverSuccess) {
        this.state.expeditions = [];
        await this.saveSpaceState();
      }

      try {
        localStorage.setItem('polyspace_state', JSON.stringify(this.state));
      } catch (e) {}

      this._selectedExpeditionBatch = 1;
      this.updateUI();
      if (typeof window.updateSpaceNavBadge === 'function') window.updateSpaceNavBadge();
      if (window.triggerToast) {
        window.triggerToast(`🛑 Recalled all ${count} starships! All expedition slots are now open.`, "warning");
      }
    } finally {
      this._isCancellingExpeditions = false;
    }
  }

  async cancelExpedition(expId) {
    if (this._isCancellingExpeditions || !expId) return;
    const expeditions = this.state.expeditions || [];
    const target = expeditions.find(e => e.id === expId);
    if (!target) return;

    const confirmed = window.confirm(
      `🛑 RECALL STARSHIP?\n\nRecall "${target.name}"? The starship will return to base immediately without rewards.`
    );
    if (!confirmed) return;

    this._isCancellingExpeditions = true;
    try {
      const sbClient = this.getSupabaseClient();
      const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;
      const canonicalId = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();

      let serverSuccess = false;
      let serverErrMsg = '';
      if (sbClient && isPlayerConnected && canonicalId) {
        try {
          const { data, error } = await this.executeRpc('cancel_polyspace_expeditions', {
            p_player_id: canonicalId,
            p_expedition_id: expId
          });
          if (!error && data && data.success) {
            serverSuccess = true;
            if (data.new_space_state && typeof data.new_space_state === 'object') {
              this.state = { ...this.state, ...data.new_space_state };
              if (window.appState) {
                window.appState.state.spaceState = { ...this.state };
                if (typeof window.appState.save === 'function') {
                  window.appState.save();
                }
              }
            } else {
              this.state.expeditions = (this.state.expeditions || []).filter(e => e.id !== expId);
            }
          } else {
            serverErrMsg = (data && data.error) || (error && error.message) || '';
          }
        } catch (rpcErr) {
          serverErrMsg = (rpcErr && rpcErr.message) || '';
          console.warn("[PolySpace cancel_polyspace_expeditions RPC Exception]", rpcErr);
        }
      }

      if (isPlayerConnected && !serverSuccess) {
        if (window.triggerToast) {
          window.triggerToast(`⚠️ Could not recall starship on server: ${serverErrMsg || 'please retry.'}`, "error");
        }
        await this.syncCloudSpaceState(true);
        return;
      }

      if (!serverSuccess) {
        this.state.expeditions = (this.state.expeditions || []).filter(e => e.id !== expId);
        await this.saveSpaceState();
      }

      try {
        localStorage.setItem('polyspace_state', JSON.stringify(this.state));
      } catch (e) {}

      this.updateUI();
      if (typeof window.updateSpaceNavBadge === 'function') window.updateSpaceNavBadge();
      if (window.triggerToast) {
        window.triggerToast(`🛑 Starship recalled from ${target.name}! Slot is now open.`, "warning");
      }
    } finally {
      this._isCancellingExpeditions = false;
    }
  }

  // --- SLEEK HIGH-TECH STARSHIP GRAPHICS ---

  renderHangarView() {
    if (!this.ctx || !this.canvas) return;
    
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    const expectedWidth = Math.floor(rect.width * dpr);
    const expectedHeight = Math.floor(rect.height * dpr);
    
    if (this.canvas.width !== expectedWidth || this.canvas.height !== expectedHeight) {
      this.canvas.width = expectedWidth;
      this.canvas.height = expectedHeight;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.width = rect.width;
      this.height = rect.height;
    }
    
    const w = this.width;
    const h = this.height;
    const mode = this._canvasMode || 'radar';
    const isGalaxyMode = mode === 'galaxy';
    const isRadarOnly = mode === 'radar' || isGalaxyMode;
    const isHangarOnly = mode === 'hangar';
    const isSplit = mode === 'split';
    const divX = isRadarOnly ? 0 : (isHangarOnly ? w : w * 0.43);

    this.ctx.clearRect(0, 0, w, h);
    
    // Deep Space Background
    this.ctx.fillStyle = '#030712';
    this.ctx.fillRect(0, 0, w, h);

    if (!this.stars) {
      this.stars = [];
      for (let i = 0; i < 75; i++) {
        this.stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          size: Math.random() * 2,
          alpha: Math.random()
        });
      }
    }

    // Render twinkling stars
    this.stars.forEach(star => {
      this.ctx.fillStyle = `rgba(0, 240, 255, ${0.3 + Math.sin(Date.now() / 500 + star.x) * 0.4})`;
      this.ctx.beginPath();
      this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      this.ctx.fill();
    });

    // ============================================================
    // VIEWPORT SECTION 1: STARSHIP HANGAR (Rendered if NOT Radar-only)
    // ============================================================
    if (!isRadarOnly) {
      this.ctx.save();
      if (isSplit) {
        this.ctx.beginPath();
        this.ctx.rect(0, 0, divX, h);
        this.ctx.clip();
      }

      // Radial Core Nebula Glow on Hangar Center
      const hangarCx = isHangarOnly ? (w / 2) : (w * 0.22);
      const hangarCy = isHangarOnly ? (h / 2 - 28) : (h / 2 - 24);
      const grad = this.ctx.createRadialGradient(hangarCx, hangarCy, 20, hangarCx, hangarCy, 200);
      grad.addColorStop(0, 'rgba(0, 240, 255, 0.15)');
      grad.addColorStop(0.5, 'rgba(255, 0, 255, 0.05)');
      grad.addColorStop(1, 'rgba(3, 7, 18, 0.0)');
      this.ctx.fillStyle = grad;
      this.ctx.fillRect(0, 0, isHangarOnly ? w : divX, h);

      // Bulkhead Gantry Architecture & Atmospheric Motes
      this.drawHangarBulkheadArchitecture(w, h, isHangarOnly ? w : divX);
      this.drawHangarAtmosphericMotes(w, h, isHangarOnly ? w : divX);

      // Hangar Docking Light Beams
      this.ctx.save();
      this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.12)';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      const beamSpread = isHangarOnly ? 140 : 90;
      const beamBottomSpread = isHangarOnly ? 60 : 35;
      this.ctx.moveTo(hangarCx - beamSpread, 0);
      this.ctx.lineTo(hangarCx - beamBottomSpread, h);
      this.ctx.moveTo(hangarCx + beamSpread, 0);
      this.ctx.lineTo(hangarCx + beamBottomSpread, h);
      this.ctx.stroke();

      // Holographic Launch Platform / Magnetic Cradle (under Flagship)
      this.drawHangarDockingCradle(hangarCx, hangarCy, w, h);

      // Procedural Modular Flagship Sprite across 5 Evolution Tiers (docked idle thruster flame)
      const flameLen = 14 + Math.sin(Date.now() / 90) * 4;
      this.drawFlagshipSprite(hangarCx, hangarCy, flameLen);

      // Automated Diagnostic Hull Scanner Beam
      this.drawHangarDiagnosticScanner(hangarCx, hangarCy);

      this.ctx.restore();

      // Equipped Starship NFT Mini-Dock (Bottom centered if Hangar-only, bottom-left if Split)
      this.drawEquippedStarshipNFTBadge(w, h, divX, isHangarOnly);

      this.ctx.restore(); // end hangar clip
    }

    // ============================================================
    // VIEWPORT DIVIDER (Rendered only in Split Mode)
    // ============================================================
    if (isSplit) {
      this.ctx.save();
      this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
      this.ctx.lineWidth = 1.5;
      this.ctx.setLineDash([6, 6]);
      this.ctx.beginPath();
      this.ctx.moveTo(divX, 10);
      this.ctx.lineTo(divX, h - 10);
      this.ctx.stroke();
      this.ctx.restore();
    }

    // ============================================================
    // VIEWPORT SECTION 2: TACTICAL RADAR MAP (Rendered if NOT Hangar-only)
    // ============================================================
    if (!isHangarOnly) {
      const mapStartX = isRadarOnly ? 0 : divX;
      const mapWidth = isRadarOnly ? w : (w - divX);

      // Cosmic Nebula Backdrop across Map area
      this.drawTacticalNebulaClouds(w, h, mapStartX);

      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.rect(mapStartX, 0, mapWidth, h);
      this.ctx.clip();

      // Base coordinates & Destination layout
      // In Radar-only mode: Outpost Hub dead center (0.50w, 0.50h), wide radial spread
      // In Split mode: Outpost Hub at (0.62w, 0.48h)
      const baseX = isRadarOnly ? (w * 0.50) : (w * 0.62);
      const baseY = isRadarOnly ? (h * 0.50) : (h * 0.48);

      const destinations = isRadarOnly ? [
        { key: 'asteroids', name: '🪨 Asteroids (15m)', x: w * 0.24, y: h * 0.20, color: '#38bdf8', size: 7 },
        { key: 'nebula', name: '🪐 Nebula (2h)', x: w * 0.20, y: h * 0.78, color: '#a855f7', size: 9 },
        { key: 'sector9', name: '🛸 Sector 9 (24h)', x: w * 0.76, y: h * 0.20, color: '#ff0055', size: 11 },
        { key: 'deepspace', name: '🚀 Deep Space (3 Days)', x: w * 0.86, y: h * 0.50, color: '#00ffff', size: 12 },
        { key: 'void', name: '🌌 Deep Void (8h+)', x: w * 0.50, y: h * 0.85, color: '#f59e0b', size: 10 },
        { key: 'odyssey', name: '🌌 7-Day Odyssey (7 Days)', x: w * 0.80, y: h * 0.82, color: '#ffea00', size: 13 }
      ] : [
        { key: 'asteroids', name: '🪨 Asteroids (15m)', x: w * 0.53, y: h * 0.20, color: '#38bdf8', size: 7 },
        { key: 'nebula', name: '🪐 Nebula (2h)', x: w * 0.51, y: h * 0.78, color: '#a855f7', size: 9 },
        { key: 'sector9', name: '🛸 Sector 9 (24h)', x: w * 0.85, y: h * 0.22, color: '#ff0055', size: 11 },
        { key: 'deepspace', name: '🚀 Deep Space (3 Days)', x: w * 0.89, y: h * 0.50, color: '#00ffff', size: 12 },
        { key: 'void', name: '🌌 Deep Void (8h+)', x: w * 0.72, y: h * 0.84, color: '#f59e0b', size: 10 },
        { key: 'odyssey', name: '🌌 7-Day Odyssey (7 Days)', x: w * 0.90, y: h * 0.76, color: '#ffea00', size: 13 }
      ];

      const activeList = this.state.expeditions || [];

      // Zoom & Pan Camera calculations for Tactical Map
      const zoom = this._mapZoom || 1.0;
      const mapCenterX = (mapStartX + w) / 2;
      const mapCenterY = h / 2;

      // Camera ship tracking: smooth lock onto selected cruising ship
      if (this._isTrackingShip && activeList.length > 0) {
        const targetIdx = Math.min(this._trackingExpIndex || 0, activeList.length - 1);
        const activeExp = activeList[targetIdx];
        const now = Date.now();
        const totalDur = Math.max(1, activeExp.endTime - activeExp.startTime);
        const elapsed = Math.max(0, now - activeExp.startTime);
        const progress = Math.min(1.0, elapsed / totalDur);
        const targetDest = destinations.find(d => d.key === activeExp.type) || destinations[0];

        const matchingExps = activeList.filter(e => e.type === targetDest.key);
        const shipMatchIdx = matchingExps.findIndex(e => e.id === activeExp.id);
        const lineYOffset = matchingExps.length > 1 && shipMatchIdx !== -1 
          ? (shipMatchIdx - (matchingExps.length - 1) / 2) * 8 
          : 0;

        const shipX = baseX + (targetDest.x - baseX) * progress;
        const shipY = (baseY + lineYOffset) + (targetDest.y - (baseY + lineYOffset)) * progress;

        const targetPanX = (mapCenterX - shipX) * zoom;
        const targetPanY = (mapCenterY - shipY) * zoom;
        this._mapPanX = (this._mapPanX || 0) + (targetPanX - (this._mapPanX || 0)) * 0.12;
        this._mapPanY = (this._mapPanY || 0) + (targetPanY - (this._mapPanY || 0)) * 0.12;
      }

      // Clamp pan bounds so player cannot scroll map completely out of view
      this._lastRadarBaseX = baseX;
      this._lastRadarBaseY = baseY;
      if (isGalaxyMode) {
        const gInst = window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance;
        if (gInst && gInst.followShip2D && !this._isDraggingMap) {
          const targetPanX = (mapCenterX - (baseX + gInst.ship2D.x)) * zoom;
          const targetPanY = (mapCenterY - (baseY + gInst.ship2D.y)) * zoom;
          this._mapPanX = (this._mapPanX || 0) + (targetPanX - (this._mapPanX || 0)) * 0.14;
          this._mapPanY = (this._mapPanY || 0) + (targetPanY - (this._mapPanY || 0)) * 0.14;
        }
        const maxGalPan = 10000 * zoom;
        this._mapPanX = Math.max(-maxGalPan, Math.min(maxGalPan, this._mapPanX || 0));
        this._mapPanY = Math.max(-maxGalPan, Math.min(maxGalPan, this._mapPanY || 0));
      } else if (zoom > 1.0) {
        const maxPanX = mapWidth * (zoom - 1) * 0.55;
        const maxPanY = h * (zoom - 1) * 0.55;
        this._mapPanX = Math.max(-maxPanX, Math.min(maxPanX, this._mapPanX || 0));
        this._mapPanY = Math.max(-maxPanY, Math.min(maxPanY, this._mapPanY || 0));
      } else {
        this._mapPanX = 0;
        this._mapPanY = 0;
      }

      const panX = this._mapPanX || 0;
      const panY = this._mapPanY || 0;

      if (zoom !== 1.0 || panX !== 0 || panY !== 0) {
        this.ctx.translate(mapCenterX + panX, mapCenterY + panY);
        this.ctx.scale(zoom, zoom);
        this.ctx.translate(-mapCenterX, -mapCenterY);
      }

      // Integrated Milky Way Galaxy Backdrop (behind native Radar planets, Black Hole & expeditions!)
      if (isGalaxyMode && window.PolySpaceGalaxy && typeof window.PolySpaceGalaxy.renderBackdropOnRadar === 'function') {
        window.PolySpaceGalaxy.renderBackdropOnRadar(this.ctx, baseX, baseY, zoom);
      }

      // ----------------------------------------------------------------------
      // Tactical Space Landmarks: 1 Black Hole, 1 Red Star, 1 White Dwarf, 1 Exoplanet
      // ----------------------------------------------------------------------
      this.drawCelestialSpaceObjects(w, h, isRadarOnly);

      // Floating PGT Token on Tactical Radar (Click-to-harvest directly on map)
      this.drawFloatingRadarPgtToken(baseX, baseY, mapCenterX, mapCenterY, zoom, panX, panY);

      // Tactical Rotating Radar Sweep Beam from Outpost Hub (Radar mode only; Galaxy mode keeps hub clean)
      if (!isGalaxyMode) {
        this.drawTacticalRadarSweep(baseX, baseY);
      }

      this.ctx.save();
      if (window.PolySpaceGalaxy && typeof window.PolySpaceGalaxy.renderOutpostHub === 'function' && window.PolySpaceGalaxy.renderOutpostHub(this.ctx, baseX, baseY, false)) {
        // Rendered unified multi-ring orbital starbase Outpost Hub
      } else {
        // Fallback Outpost Hub
        const pulseRadius = 22 + Math.sin(Date.now() / 300) * 4;
        this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        this.ctx.ellipse(baseX, baseY, pulseRadius, pulseRadius / 3, -0.2, 0, Math.PI * 2);
        this.ctx.stroke();

        this.ctx.fillStyle = '#1d4ed8';
        this.ctx.strokeStyle = '#38bdf8';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(baseX, baseY, 15, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.stroke();

        this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
        this.ctx.beginPath();
        this.ctx.ellipse(baseX, baseY, 22, 7, -0.2, 0, Math.PI * 2);
        this.ctx.stroke();

        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 9px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('🌍 Outpost Hub', baseX, baseY + 28);
      }
      this.ctx.restore();

      this._shipScreenPositions = [];

      destinations.forEach(dest => {
        const targetX = dest.x;
        const targetY = dest.y;

        // Find ALL active expeditions matching this target type
        const matchingExps = activeList.filter(e => e.type === dest.key);
        const isActive = matchingExps.length > 0;

        this.ctx.save();

        // 1. Trajectory Lines
        if (isActive) {
          matchingExps.forEach((activeExp, idx) => {
            const now = Date.now();
            const totalDur = activeExp.endTime - activeExp.startTime;
            const elapsed = Math.max(0, now - activeExp.startTime);
            const progress = Math.min(1.0, elapsed / Math.max(1, totalDur));
            const pct = Math.floor(progress * 100);

            // Slight line offset if multiple ships traveling to same destination
            const lineYOffset = matchingExps.length > 1 ? (idx - (matchingExps.length - 1) / 2) * 8 : 0;

            // Glowing Trajectory Line
            this.ctx.strokeStyle = dest.color;
            this.ctx.lineWidth = 1.5;
            this.ctx.setLineDash([4, 4]);
            this.ctx.beginPath();
            this.ctx.moveTo(baseX, baseY + lineYOffset);
            this.ctx.lineTo(targetX, targetY + lineYOffset);
            this.ctx.stroke();

            // Cruising Ship Probe along trajectory
            const shipX = baseX + (targetX - baseX) * progress;
            const shipY = (baseY + lineYOffset) + (targetY - (baseY + lineYOffset)) * progress;
            const angle = Math.atan2(targetY - (baseY + lineYOffset), targetX - baseX);

            // Record ship screen coordinates for click-to-lock
            const screenX = (shipX - mapCenterX) * zoom + mapCenterX + panX;
            const screenY = (shipY - mapCenterY) * zoom + mapCenterY + panY;
            this._shipScreenPositions.push({ id: activeExp.id, screenX, screenY });

            this.ctx.save();
            this.ctx.translate(shipX, shipY);
            this.ctx.rotate(angle);

            const shipInfo = this.getEquippedStarshipMultiplier();
            const hasShip = !!(shipInfo && shipInfo.ship && shipInfo.ship.dna);

            if (hasShip && window.PolyHangar && typeof window.PolyHangar.renderProceduralShip === 'function') {
              // Render equipped Starship NFT at 50% scale (0.12) with full vector chassis, wings & rarity thruster flames
              window.PolyHangar.renderProceduralShip(
                this.ctx,
                0,
                0,
                shipInfo.ship.dna,
                0.12,
                0,
                Date.now() / 200 + idx,
                true
              );
            } else {
              // Plasma Thruster Plume
              const flameLen = 3 + Math.sin(Date.now() / 40 + idx) * 1.5;
              this.ctx.fillStyle = '#ff007f';
              this.ctx.beginPath();
              this.ctx.moveTo(-3, -1);
              this.ctx.lineTo(-3 - flameLen, 0);
              this.ctx.lineTo(-3, 1);
              this.ctx.closePath();
              this.ctx.fill();

              // Sleek Mini Probe Hull (50% scale)
              this.ctx.fillStyle = '#ffffff';
              this.ctx.strokeStyle = dest.color;
              this.ctx.lineWidth = 1;
              this.ctx.beginPath();
              this.ctx.moveTo(4, 0);
              this.ctx.lineTo(-3, -3);
              this.ctx.lineTo(-1, 0);
              this.ctx.lineTo(-3, 3);
              this.ctx.closePath();
              this.ctx.fill();
              this.ctx.stroke();
            }

            this.ctx.restore();

            // Progress Percentage floating cleanly above ship (no box, no emoji)
            this.ctx.save();
            this.ctx.font = 'bold 8.5px monospace';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'bottom';
            this.ctx.shadowColor = '#000000';
            this.ctx.shadowBlur = 4;
            this.ctx.fillStyle = '#ffffff';
            this.ctx.fillText(`${pct}%`, shipX, shipY - 6);
            this.ctx.restore();
          });
        } else {
          // Idle Dotted Line
          this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
          this.ctx.lineWidth = 1;
          this.ctx.setLineDash([3, 5]);
          this.ctx.beginPath();
          this.ctx.moveTo(baseX, baseY);
          this.ctx.lineTo(targetX, targetY);
          this.ctx.stroke();
        }

        // 2. Planet / Destination Node Drawing (Compact & Sleek)
        this.ctx.save();
        const nodeRadius = dest.size;

        if (isActive) {
          // Outer Glowing Atmosphere Ring
          const pulse = Math.sin(Date.now() / 400) * 2;
          this.ctx.strokeStyle = dest.color;
          this.ctx.lineWidth = 2;
          this.ctx.beginPath();
          this.ctx.arc(targetX, targetY, nodeRadius + 4 + pulse, 0, Math.PI * 2);
          this.ctx.stroke();

          // Planet Body with Gradient Glow
          const pGrad = this.ctx.createRadialGradient(targetX - 2, targetY - 2, 1, targetX, targetY, nodeRadius);
          pGrad.addColorStop(0, '#ffffff');
          pGrad.addColorStop(0.5, dest.color);
          pGrad.addColorStop(1, '#050c1c');

          this.ctx.fillStyle = pGrad;
          this.ctx.strokeStyle = '#ffffff';
          this.ctx.lineWidth = 1.5;
          this.ctx.beginPath();
          this.ctx.arc(targetX, targetY, nodeRadius, 0, Math.PI * 2);
          this.ctx.fill();
          this.ctx.stroke();

          // Active Count Badge if > 1 ship
          if (matchingExps.length > 1) {
            this.ctx.fillStyle = '#ff0055';
            this.ctx.beginPath();
            this.ctx.arc(targetX + nodeRadius - 1, targetY - nodeRadius + 1, 7, 0, Math.PI * 2);
            this.ctx.fill();

            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = 'bold 8px sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(`${matchingExps.length}`, targetX + nodeRadius - 1, targetY - nodeRadius + 1);
          }

          // Label (Bright White)
          this.ctx.fillStyle = '#ffffff';
          this.ctx.font = 'bold 9px sans-serif';
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'top';
          this.ctx.fillText(dest.name, targetX, targetY + nodeRadius + 7);
        } else {
          // Idle Planet Node (Subtle & Dark Glass)
          this.ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
          this.ctx.strokeStyle = dest.color;
          this.ctx.lineWidth = 1.2;
          this.ctx.beginPath();
          this.ctx.arc(targetX, targetY, nodeRadius - 1, 0, Math.PI * 2);
          this.ctx.fill();
          this.ctx.stroke();

          // Label (Dim Muted Text)
          this.ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
          this.ctx.font = '9px sans-serif';
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'top';
          this.ctx.fillText(dest.name, targetX, targetY + nodeRadius + 6);
        }

        this.ctx.restore();
        this.ctx.restore();
      });

      // Integrated Milky Way Galaxy Foreground (50 Solar Systems, Trade Beacons, Live Pilots & NFT Flagship!)
      if (isGalaxyMode && window.PolySpaceGalaxy && typeof window.PolySpaceGalaxy.renderForegroundOnRadar === 'function') {
        window.PolySpaceGalaxy.renderForegroundOnRadar(this.ctx, baseX, baseY, zoom);
      }

      this.ctx.restore(); // end map clip
    }

    // Render Floating Loot Particles
    if (this.particles && this.particles.length > 0) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        let p = this.particles[i];
        this.ctx.fillStyle = p.color;
        this.ctx.globalAlpha = Math.max(0, p.life);
        this.ctx.font = 'bold 12px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(p.text, p.x, p.y);
        p.y += p.vy;
        p.life -= 0.015; // fade out speed
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      this.ctx.globalAlpha = 1.0;
    }
  }

  // --- UPGRADES (Max Level 50) ---

  async upgrade(part) {
    await this.syncCloudSpaceState(true);
    const currentLvl = Math.max(1, parseInt(this.state[`${part}Level`], 10) || 1);
    this.state[`${part}Level`] = currentLvl;
    if (currentLvl >= 50) {
      if (window.triggerToast) window.triggerToast(`Maximum Level 50 already reached for ${part.toUpperCase()}!`, "error");
      return;
    }

    const costs = this.getModuleUpgradeCost(currentLvl, part);
    const costIron = costs.iron;
    const costTit = costs.tit;
    const costPgt = costs.pgt;

    const currentPgt = (window.appState && window.appState.state) ? (window.appState.state.balancePgt || 0) : 0;

    if (this.state.iron < costIron || this.state.titanium < costTit || currentPgt < costPgt) {
      if (window.triggerToast) window.triggerToast(`Requires ${costIron.toLocaleString()} Iron, ${costTit.toLocaleString()} Titanium & ${costPgt.toLocaleString()} PGT`, "error");
      return;
    }

    const canonicalId = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();
    const sbClient = this.getSupabaseClient();
    const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;

    // 1. Authoritative Server-Side Atomic Upgrade
    if (canonicalId && sbClient && isPlayerConnected) {
      try {
        let { data: res, error } = await this.executeRpc('upgrade_polyspace_module', {
          p_player_id: canonicalId,
          p_module_type: part.toLowerCase()
        });
        if (Array.isArray(res)) res = res[0];
        if (res && res.success) {
          if (res.new_space_state && typeof res.new_space_state === 'object') {
            this.state = { ...this.state, ...res.new_space_state };
            if (window.appState) {
              window.appState.update({ spaceState: { ...this.state } });
            }
          }
          if (res.new_balance !== undefined && res.new_balance !== null && window.appState) {
            window.appState.update({ balancePgt: parseFloat(parseFloat(res.new_balance).toFixed(2)) });
          }
          if (typeof window.appState.syncUI === 'function') window.appState.syncUI();
          this.calculateFleetPower();
          this.updateUI();
          if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance) {
            if (typeof window.PolySpaceGalaxy.instance.updateUpgrades === 'function') {
              window.PolySpaceGalaxy.instance.updateUpgrades();
            }
            if (typeof window.PolySpaceGalaxy.instance.renderHangarStationModal === 'function') {
              window.PolySpaceGalaxy.instance.renderHangarStationModal();
            }
          }
          if (window.triggerToast) window.triggerToast(`🚀 ${part.toUpperCase()} Upgraded to Level ${res.new_level || this.state[`${part}Level`]}!`, "success");
          if (window.sfx && window.sfx.playPowerUp) window.sfx.playPowerUp();
          return;
        } else if (res && !res.success && res.message) {
          if (window.triggerToast) window.triggerToast(res.message, "error");
          await this.syncCloudSpaceState(true);
          return;
        }
      } catch (err) {
        console.warn("[upgrade_polyspace_module RPC Exception, falling back]", err);
      }
    }

    // 2. Offline / Local Fallback
    this.state.iron -= costIron;
    this.state.titanium -= costTit;
    this.state[`${part}Level`]++;

    if (window.appState) {
      const newBal = Math.max(0, currentPgt - costPgt);
      window.appState.update({ balancePgt: newBal, spaceState: this.state });
    }

    this.saveSpaceState();

    if (window.triggerToast) window.triggerToast(`${part.toUpperCase()} Upgraded to Level ${this.state[`${part}Level`]}!`, "success");
    if (window.sfx && window.sfx.playPowerUp) window.sfx.playPowerUp();
  }

  // --- FRIENDLY OUTPOST POKE & RIVAL RAIDS ---

  async pokeFriendlyBase() {
    if (this._isPokingOutpost) return;
    this._isPokingOutpost = true;

    const btnPoke = document.getElementById('btn-space-poke');
    if (btnPoke) {
      btnPoke.disabled = true;
      btnPoke.style.opacity = '0.5';
    }

    try {
      await this.syncCloudSpaceState(true);
      this.loadSpaceState();
      const todayStr = new Date().toISOString().split('T')[0];
      if (this.state.lastPokeDate && this.state.lastPokeDate >= todayStr) {
        if (window.triggerToast) window.triggerToast("Allied Outpost already poked today (1/day limit)! Resets at midnight UTC.", "error");
        return;
      }

      if (!window.appState || typeof window.appState.isPlayerConnected !== 'function' || !window.appState.isPlayerConnected()) {
        if (window.triggerToast) window.triggerToast("Please connect your wallet or sign in with Google first.", "error");
        return;
      }

      if (!window.pokeAlliedOutpost) {
        if (window.triggerToast) window.triggerToast("PolySpace Outpost service unavailable.", "error");
        return;
      }

      const res = await window.pokeAlliedOutpost().catch(e => {
        console.warn("[pokeFriendlyBase exception]", e);
        return { success: false, error: e.message || "Network error during Outpost Poke" };
      });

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
        if (window.triggerToast) {
          window.triggerToast(`Poked Allied Outpost! Boosted their shield & gained +${res.bonus_iron} Iron & +${res.bonus_pgt} PGT!`, "success");
        }
        if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
      } else {
        const errMsg = (res && res.error) ? res.error : "Allied Outpost claim failed or cooldown active.";
        if (window.triggerToast) window.triggerToast(errMsg, "error");
        if (window.sfx && window.sfx.playError) window.sfx.playError();
      }
    } finally {
      this._isPokingOutpost = false;
      this.updateUI();
    }
  }

  async launchRaid(directBypass = false) {
    if (!directBypass && typeof this.openSectorTacticalRadar === 'function') {
      this.openSectorTacticalRadar();
      return;
    }
    if (this._isRaidingOutpost) return;
    this._isRaidingOutpost = true;

    const btnRaid = document.getElementById('btn-space-raid');
    if (btnRaid) {
      btnRaid.disabled = true;
      btnRaid.style.opacity = '0.5';
    }

    try {
      await this.syncCloudSpaceState(true);
      this.loadSpaceState();
      const todayStr = new Date().toISOString().split('T')[0];
      if (this.state.lastRaidDate && this.state.lastRaidDate >= todayStr) {
        if (window.triggerToast) window.triggerToast("Outpost Raid already launched today (1/day limit)! Resets at midnight UTC.", "error");
        return;
      }

      if (this.state.iron < 15) {
        if (window.triggerToast) window.triggerToast("Raid requires 15 Iron for Fuel!", "error");
        return;
      }

      if (!window.appState || typeof window.appState.isPlayerConnected !== 'function' || !window.appState.isPlayerConnected()) {
        if (window.triggerToast) window.triggerToast("Please connect your wallet or sign in with Google first.", "error");
        return;
      }

      if (!window.launchOutpostRaid) {
        if (window.triggerToast) window.triggerToast("PolySpace Raid service unavailable.", "error");
        return;
      }

      const raidTarget = (typeof this._radarSelectedTarget === 'number') ? this._radarSelectedTarget : 0;
      const res = await window.launchOutpostRaid(raidTarget).catch(e => {
        console.warn("[launchRaid exception]", e);
        return { success: false, error: e.message || "Network error during Outpost Raid" };
      });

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
          const rewards = [];
          if (res.stolen_iron > 0) rewards.push(`+${res.stolen_iron} Iron`);
          if (res.stolen_titanium > 0) rewards.push(`+${res.stolen_titanium} Titanium`);
          if (res.stolen_quantum > 0) rewards.push(`+${res.stolen_quantum} Quantum`);
          if (res.stolen_pgt_ore > 0) rewards.push(`+${res.stolen_pgt_ore} Rare PGT Ore`);
          if (res.stolen_pgt > 0) rewards.push(`+${res.stolen_pgt} PGT`);
          const lootText = rewards.length > 0 ? rewards.join(', ') : 'Resources Secured';
          if (window.triggerToast) window.triggerToast(`Raid Victory! Defeated Outpost (${res.enemy_power} Power) & Stole ${lootText}!`, "success");
          if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
        } else {
          if (window.triggerToast) window.triggerToast(res.message || `Raid Defeated! Enemy Outpost defense (${res.enemy_power} Power) was too strong.`, "error");
          if (window.sfx && window.sfx.playError) window.sfx.playError();
        }
      } else {
        const errMsg = (res && res.error) ? res.error : "Outpost Raid rejected or cooldown active.";
        if (window.triggerToast) window.triggerToast(errMsg, "error");
        if (window.sfx && window.sfx.playError) window.sfx.playError();
      }
    } finally {
      this._isRaidingOutpost = false;
      this.updateUI();
    }
  }

  // --- PLANETARY ORE REFINERY / SMELTER ---
  async smeltOre(recipe) {
    const sbClient = this.getSupabaseClient();
    const activePId = window.appState && window.appState.state ? (window.appState.state.playerId || window.appState.state.walletAddress || '') : '';
    const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;

    // 1. Authoritative Server-Side Atomic Smelting
    if (sbClient && activePId && isPlayerConnected) {
      try {
        const { data: res, error } = await this.executeRpc('smelt_space_ore', {
          p_player_id: activePId.toLowerCase(),
          p_recipe: recipe
        });

        if (error || !res || !res.success) {
          const errMsg = (res && res.message) ? res.message : (error ? (error.message || "Smelting failed") : "Smelting rejected.");
          if (window.triggerToast) window.triggerToast(errMsg, "error");
          if (window.sfx && window.sfx.playError) window.sfx.playError();
          return;
        }

        if (res.space_state && typeof res.space_state === 'object') {
          this.state = { ...this.state, ...res.space_state };
          if (window.appState) {
            window.appState.update({ spaceState: { ...this.state } });
          }
        }
        this.updateUI();

        if (window.triggerToast) window.triggerToast(res.message || "Refinery Smelt Completed!", "success");
        if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
        return;
      } catch (rpcErr) {
        console.warn("[PolySpace smelt_space_ore RPC Exception, falling back]", rpcErr);
      }
    }

    // 2. Offline / Local Fallback
    await this.syncCloudSpaceState(true);
    this.loadSpaceState();

    if (recipe === 'quantum_10x') {
      if ((this.state.titanium || 0) < 1000) {
        if (window.triggerToast) window.triggerToast("Requires 1,000 Titanium Ore!", "error");
        return;
      }
      this.state.titanium -= 1000;
      this.state.quantum = (this.state.quantum || 0) + 300;
      this.saveSpaceState();
      if (window.triggerToast) window.triggerToast("🏭 REFINERY SMELTED: 1,000 Titanium Ore ➔ +300 Quantum Ore!", "success");
      if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
    } else if (recipe === 'quantum_100x' || recipe === 'quantum_10000') {
      if ((this.state.titanium || 0) < 10000) {
        if (window.triggerToast) window.triggerToast("Requires 10,000 Titanium Ore for 10x Refinery!", "error");
        return;
      }
      this.state.titanium -= 10000;
      this.state.quantum = (this.state.quantum || 0) + 3000;
      this.saveSpaceState();
      if (window.triggerToast) window.triggerToast("🏭 10x REFINERY SMELTED: 10,000 Titanium Ore ➔ +3,000 Quantum Ore!", "success");
      if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
    } else if (recipe === 'titanium_10x') {
      if ((this.state.iron || 0) < 1500) {
        if (window.triggerToast) window.triggerToast("Requires 1,500 Iron Ore!", "error");
        return;
      }
      this.state.iron -= 1500;
      this.state.titanium = (this.state.titanium || 0) + 400;
      this.saveSpaceState();
      if (window.triggerToast) window.triggerToast("🏭 REFINERY SMELTED: 1,500 Iron Ore ➔ +400 Titanium Ore!", "success");
      if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
    } else if (recipe === 'titanium_100x' || recipe === 'titanium_15000') {
      if ((this.state.iron || 0) < 15000) {
        if (window.triggerToast) window.triggerToast("Requires 15,000 Iron Ore for 10x Refinery!", "error");
        return;
      }
      this.state.iron -= 15000;
      this.state.titanium = (this.state.titanium || 0) + 4000;
      this.saveSpaceState();
      if (window.triggerToast) window.triggerToast("🏭 10x REFINERY SMELTED: 15,000 Iron Ore ➔ +4,000 Titanium Ore!", "success");
      if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
    } else if (recipe === 'pgt_ore' || recipe === 'pgtore' || recipe === 'pgt_ore_bulk' || recipe === 'pgtore_bulk') {
      if ((this.state.quantum || 0) < 5000) {
        if (window.triggerToast) window.triggerToast("Requires 5,000 Quantum Crystals to smelt 2 Rare PGT Ore!", "error");
        return;
      }
      this.state.quantum -= 5000;
      this.state.pgtOre = (this.state.pgtOre || 0) + 2;
      this.saveSpaceState();
      if (window.triggerToast) window.triggerToast("🏭 REFINERY SMELTED: 5,000 Quantum Crystals ➔ +2 Rare PGT Ore!", "success");
      if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
    } else if (recipe === 'quantum') {
      if ((this.state.titanium || 0) < 100) {
        if (window.triggerToast) window.triggerToast("Requires 100 Titanium Ore!", "error");
        return;
      }
      this.state.titanium -= 100;
      this.state.quantum = (this.state.quantum || 0) + 30;
      this.saveSpaceState();
      if (window.triggerToast) window.triggerToast("🏭 REFINERY SMELTED: 100 Titanium Ore ➔ +30 Quantum Ore!", "success");
      if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
    } else if (recipe === 'titanium') {
      if ((this.state.iron || 0) < 150) {
        if (window.triggerToast) window.triggerToast("Requires 150 Iron Ore!", "error");
        return;
      }
      this.state.iron -= 150;
      this.state.titanium = (this.state.titanium || 0) + 40;
      this.saveSpaceState();
      if (window.triggerToast) window.triggerToast("🏭 REFINERY SMELTED: 150 Iron Ore ➔ +40 Titanium Ore!", "success");
      if (window.sfx && window.sfx.playSuccess) window.sfx.playSuccess();
    }
  }

  // --- DEEP SPACE ANOMALY SCANNER (NO PGT TOKEN CREATION) ---
  async scanAnomaly() {
    if (this._isScanningAnomaly) return;
    this._isScanningAnomaly = true;
    try {
      const sbClient = this.getSupabaseClient();
    const activePId = window.appState && window.appState.state ? (window.appState.state.playerId || window.appState.state.walletAddress || '') : '';
    const isPlayerConnected = window.appState && typeof window.appState.isPlayerConnected === 'function' ? window.appState.isPlayerConnected() : false;

    // 1. Authoritative Server-Side Atomic Scan
    if (sbClient && activePId && isPlayerConnected) {
      try {
        const { data: res, error } = await this.executeRpc('scan_polyspace_anomaly', {
          p_player_id: activePId.toLowerCase()
        });

        if (error || !res || !res.success) {
          const errMsg = (res && res.message) ? res.message : (error ? (error.message || "Scanner error") : "Scan rejected.");
          if (window.triggerToast) window.triggerToast(errMsg, "error");
          if (window.sfx && window.sfx.playError) window.sfx.playError();
          return;
        }

        if (res.space_state && typeof res.space_state === 'object') {
          this.state = { ...this.state, ...res.space_state };
          if (window.appState) {
            window.appState.update({ spaceState: { ...this.state } });
          }
        }
        this.updateUI();

        const toastType = res.reward_type === 'wormhole' ? 'warning' : (res.reward_type === 'resource_shower' ? 'info' : 'success');
        if (window.triggerToast) window.triggerToast(res.message, toastType);
        if (window.sfx && window.sfx.playPowerUp) window.sfx.playPowerUp();
        return;
      } catch (rpcErr) {
        console.warn("[PolySpace scan_polyspace_anomaly RPC Exception, falling back]", rpcErr);
      }
    }

    // 2. Offline / Local Fallback
    await this.syncCloudSpaceState(true);
    this.loadSpaceState();
    const now = Date.now();
    const lastScan = this.state.lastAnomalyScanTime || 0;
    const cooldownMs = 6 * 60 * 60 * 1000; // 6 hours

    if (now - lastScan < cooldownMs) {
      const remainingMs = cooldownMs - (now - lastScan);
      const remainingHrs = (remainingMs / 3600000).toFixed(1);
      if (window.triggerToast) window.triggerToast(`Scanner recharging! Available in ${remainingHrs} hours.`, "error");
      return;
    }

    this.state.lastAnomalyScanTime = now;
    const rand = Math.random();

    if (rand < 0.35) {
      // 🚀 Temporal Wormhole: Cut all active expedition timers by 25%!
      if (this.state.expeditions && this.state.expeditions.length > 0) {
        this.state.expeditions.forEach(exp => {
          const remaining = exp.endTime - now;
          if (remaining > 0) exp.endTime = now + Math.round(remaining * 0.75);
        });
        if (window.triggerToast) window.triggerToast("🌀 ANOMALY DISCOVERED: Temporal Wormhole! Active expedition timers cut by 25%!", "warning");
      } else {
        this.state.iron += 80;
        if (window.triggerToast) window.triggerToast("🌀 ANOMALY DISCOVERED: Magnetic Field Surge! +80 Iron recovered!", "success");
      }

    } else if (rand < 0.65) {
      // 💎 Derelict Ghost Ship Recovered (In-game minerals only)
      this.state.iron += 100;
      this.state.titanium += 40;
      this.state.quantum += 15;
      if (window.triggerToast) window.triggerToast("🛸 ANOMALY DISCOVERED: Derelict Ghost Ship Salvaged! +100 Iron, +40 Tit, & +15 Quant Ore!", "success");

    } else {
      // 🌌 Cosmic Resource Shower
      this.state.iron += 140;
      this.state.titanium += 50;
      if (window.triggerToast) window.triggerToast("🌌 ANOMALY DISCOVERED: Cosmic Resource Shower! +140 Iron & +50 Titanium!", "info");
    }

    this.saveSpaceState();
    if (window.sfx && window.sfx.playPowerUp) window.sfx.playPowerUp();
    } finally {
      this._isScanningAnomaly = false;
      this.updateUI();
    }
  }

  switchFleetLeaderboardMode(mode) {
    this.fleetLbMode = (mode === 'mined' || mode === 'minerals' || mode === 'duels') ? mode : 'power';
    const btnPower = document.getElementById('btn-space-lb-power');
    const btnMined = document.getElementById('btn-space-lb-mined');
    const btnMinerals = document.getElementById('btn-space-lb-minerals');
    const btnDuels = document.getElementById('btn-space-lb-duels');
    const titleEl = document.getElementById('space-lb-title');

    [btnPower, btnMined, btnMinerals, btnDuels].forEach(b => {
      if (!b) return;
      b.style.background = 'transparent';
      b.style.color = 'var(--text-dim)';
      b.style.fontWeight = '700';
    });

    if (this.fleetLbMode === 'duels' && btnDuels) {
      btnDuels.style.background = 'rgba(255,0,85,0.22)';
      btnDuels.style.color = '#ff4d79';
      btnDuels.style.fontWeight = '800';
      if (titleEl) titleEl.innerText = '⚔️ Top Arena Duelists';
      if (typeof this.loadDuelLeaderboard === 'function') this.loadDuelLeaderboard();
      return;
    }

    if (this.fleetLbMode === 'power' && btnPower) {
      btnPower.style.background = 'rgba(0,240,255,0.2)';
      btnPower.style.color = '#00f0ff';
      btnPower.style.fontWeight = '800';
      if (titleEl) titleEl.innerText = '🏆 Top Fleet Power Leaderboard';
    } else if (this.fleetLbMode === 'mined' && btnMined) {
      btnMined.style.background = 'rgba(255,215,0,0.2)';
      btnMined.style.color = '#ffd700';
      btnMined.style.fontWeight = '800';
      if (titleEl) titleEl.innerText = '💎 Top PolySpace PGT Earners';
    } else if (this.fleetLbMode === 'minerals' && btnMinerals) {
      btnMinerals.style.background = 'rgba(0,255,136,0.2)';
      btnMinerals.style.color = '#00ff88';
      btnMinerals.style.fontWeight = '800';
      if (titleEl) titleEl.innerText = '🪨 Top PolySpace Mineral Miners';
    }

    if (Array.isArray(this._fleetLbCachedMapped)) {
      this.renderFleetPowerLeaderboard();
    } else {
      this.loadFleetPowerLeaderboard();
    }
  }
}

const descriptors = Object.getOwnPropertyDescriptors(EngineExpeditionsMixin.prototype);
delete descriptors.constructor;
export const engineExpeditionsMethods = descriptors;
