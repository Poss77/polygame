// Auto-extracted from space.js (L4256-L5457)
class EngineSocialLeaderboardsMixin {

  async loadFleetPowerLeaderboard() {
    const listEl = document.getElementById('space-leaderboard-power');
    if (!listEl) return;

    const sbClient = this.getSupabaseClient();

    let rawData = [];
    if (sbClient) {
      try {
        // 1. Try dedicated fast RPC with server-side fleet power ordering (fetch up to 500 to cover miners & user standing)
        const { data: rpcData, error: rpcErr } = await sbClient.rpc('get_fleet_power_leaderboard', { p_limit: 500 });
        if (rpcData && !rpcErr && Array.isArray(rpcData)) {
          rawData = rpcData;
        } else {
          // 2. Direct query fallback for all users with active space_state
          const { data, error } = await sbClient
            .from('users')
            .select('player_id, linked_wallet_address, user_id, username, vip_until, vip_level, equipped_starship, is_banned, space_state')
            .not('space_state', 'is', null)
            .limit(1000);

          if (data && !error) {
            rawData = data;
          } else if (error) {
            console.warn("[Fleet Leaderboard Query Warning]", error);
          }
        }
      } catch (err) {
        console.error("[Fleet Leaderboard Query Exception]", err);
      }
    }

    const activePId = (window.appState && window.appState.state ? (window.appState.state.playerId || '') : '').toLowerCase();
    const activeLinked = (window.appState && window.appState.state ? (window.appState.state.linkedWalletAddress || window.appState.state.walletAddress || '') : '').toLowerCase();
    const activeUName = (window.appState && window.appState.state ? (window.appState.state.username || '') : '').toLowerCase();

    let userFound = false;
    const seenIdentities = new Set();
    const mapped = [];

    rawData.forEach(u => {
      if (u.is_banned === true) return;

      let isUser = false;
      if (window.checkIsUserRow) {
        isUser = window.checkIsUserRow(u);
      }

      // Inline check if checkIsUserRow module function is not yet loaded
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
      if (identityKey && seenIdentities.has(identityKey)) return; // Skip duplicate records
      if (identityKey) seenIdentities.add(identityKey);

      const ss = (u.space_state && typeof u.space_state === 'object') ? u.space_state : {};
      let power = 100;
      if (u.fleet_power !== undefined && u.fleet_power !== null) {
        power = parseInt(u.fleet_power, 10) || 100;
      } else if (ss.fleetPower !== undefined && ss.fleetPower !== null) {
        power = parseInt(ss.fleetPower, 10) || 100;
      }

      let warpLevel = Math.max(1, parseInt(ss.warpLevel, 10) || 1);
      let laserLevel = Math.max(1, parseInt(ss.laserLevel, 10) || 1);
      let cargoLevel = Math.max(1, parseInt(ss.cargoLevel, 10) || 1);
      let shieldLevel = Math.max(1, parseInt(ss.shieldLevel, 10) || 1);
      let turretLevel = Math.max(1, parseInt(ss.turretLevel, 10) || 1);
      let pgtMined = Math.max(0, parseFloat(ss.pgtMinedTotal) || 0);
      let mineralsMined = Math.max(0, parseInt(ss.mineralsMinedTotal, 10) || 0);
      let raidsWon = Math.max(0, parseInt(ss.raidsWon, 10) || 0);

      if (isUser && this.state) {
        if (typeof this.state.fleetPower === 'number') power = Math.max(power, this.state.fleetPower);
        if (typeof this.state.warpLevel === 'number') warpLevel = Math.max(warpLevel, this.state.warpLevel);
        if (typeof this.state.laserLevel === 'number') laserLevel = Math.max(laserLevel, this.state.laserLevel);
        if (typeof this.state.cargoLevel === 'number') cargoLevel = Math.max(cargoLevel, this.state.cargoLevel);
        if (typeof this.state.shieldLevel === 'number') shieldLevel = Math.max(shieldLevel, this.state.shieldLevel);
        if (typeof this.state.turretLevel === 'number') turretLevel = Math.max(turretLevel, this.state.turretLevel);
        if (typeof this.state.pgtMinedTotal === 'number') pgtMined = Math.max(pgtMined, this.state.pgtMinedTotal);
        if (typeof this.state.mineralsMinedTotal === 'number') mineralsMined = Math.max(mineralsMined, this.state.mineralsMinedTotal);
        if (typeof this.state.raidsWon === 'number') raidsWon = Math.max(raidsWon, this.state.raidsWon);
      }

      mapped.push({
        rawUser: u,
        playerId: u.player_id || '',
        power,
        warpLevel,
        laserLevel,
        cargoLevel,
        shieldLevel,
        turretLevel,
        totalModulesLv: warpLevel + laserLevel + cargoLevel + shieldLevel + turretLevel,
        pgtMined,
        mineralsMined,
        raidsWon,
        isUser
      });
    });

    // If active user is playing/logged in and NOT found in DB list, append live local state entry
    if (!userFound && window.appState && window.appState.state && this.state) {
      const uState = window.appState.state;
      const fakeRow = {
        player_id: uState.playerId || uState.walletAddress || '',
        linked_wallet_address: uState.linkedWalletAddress || uState.walletAddress || '',
        username: uState.username || '',
        vip_until: uState.vipUntil || null,
        vip_level: uState.vipLevel || 0,
        equipped_starship: uState.equippedStarship || null
      };
      const warpLevel = Math.max(1, Number(this.state.warpLevel) || 1);
      const laserLevel = Math.max(1, Number(this.state.laserLevel) || 1);
      const cargoLevel = Math.max(1, Number(this.state.cargoLevel) || 1);
      const shieldLevel = Math.max(1, Number(this.state.shieldLevel) || 1);
      const turretLevel = Math.max(1, Number(this.state.turretLevel) || 1);
      mapped.push({
        rawUser: fakeRow,
        playerId: fakeRow.player_id,
        power: typeof this.state.fleetPower === 'number' ? this.state.fleetPower : 100,
        warpLevel,
        laserLevel,
        cargoLevel,
        shieldLevel,
        turretLevel,
        totalModulesLv: warpLevel + laserLevel + cargoLevel + shieldLevel + turretLevel,
        pgtMined: Math.max(0, Number(this.state.pgtMinedTotal) || 0),
        mineralsMined: Math.max(0, parseInt(this.state.mineralsMinedTotal, 10) || 0),
        raidsWon: Math.max(0, Number(this.state.raidsWon) || 0),
        isUser: true
      });
    }

    // Enrich top 15 by power, top 15 by mined PGT & top 15 by minerals (+ active user) with VIP/Starship & ban status
    if (sbClient && mapped.length > 0) {
      try {
        const topByPower = mapped.slice().sort((a, b) => b.power - a.power).slice(0, 15);
        const topByMined = mapped.slice().sort((a, b) => b.pgtMined - a.pgtMined).slice(0, 15);
        const topByMinerals = mapped.slice().sort((a, b) => b.mineralsMined - a.mineralsMined).slice(0, 15);
        const userEntry = mapped.find(m => m.isUser);
        const candidateIds = Array.from(new Set(
          [...topByPower, ...topByMined, ...topByMinerals, ...(userEntry ? [userEntry] : [])]
            .map(m => m.playerId)
            .filter(Boolean)
        ));

        if (candidateIds.length > 0) {
          const { data: metaRows } = await sbClient
            .from('users')
            .select('player_id, vip_until, vip_level, equipped_starship, is_banned')
            .in('player_id', candidateIds);

          if (metaRows && Array.isArray(metaRows)) {
            const metaById = new Map();
            metaRows.forEach(r => {
              if (r.player_id) metaById.set(r.player_id.toLowerCase(), r);
            });
            for (let i = mapped.length - 1; i >= 0; i--) {
              const pidLower = (mapped[i].playerId || '').toLowerCase();
              const meta = pidLower ? metaById.get(pidLower) : null;
              if (meta) {
                if (meta.is_banned === true) {
                  mapped.splice(i, 1);
                  continue;
                }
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
      } catch (_enrichErr) {}
    }

    this._fleetLbCachedMapped = mapped;
    this.renderFleetPowerLeaderboard();
  }

  renderFleetPowerLeaderboard() {
    const listEl = document.getElementById('space-leaderboard-power');
    if (!listEl) return;

    const mode = (this.fleetLbMode === 'mined' || this.fleetLbMode === 'minerals') ? this.fleetLbMode : 'power';
    const mapped = Array.isArray(this._fleetLbCachedMapped) ? this._fleetLbCachedMapped.slice() : [];

    mapped.sort((a, b) => {
      if (mode === 'mined') {
        if (b.pgtMined !== a.pgtMined) return b.pgtMined - a.pgtMined;
        return b.power - a.power;
      }
      if (mode === 'minerals') {
        if (b.mineralsMined !== a.mineralsMined) return b.mineralsMined - a.mineralsMined;
        return b.pgtMined - a.pgtMined;
      }
      if (b.power !== a.power) return b.power - a.power;
      return b.pgtMined - a.pgtMined;
    });

    const top10 = mapped.slice(0, 10);
    listEl.innerHTML = '';

    if (top10.length === 0) {
      listEl.innerHTML = '<div style="color:var(--text-dim); text-align:center; padding:1rem;">No registered commanders yet. Upgrade your ship to claim #1!</div>';
      return;
    }

    const buildRowHtml = (player, rank, isPinned = false) => {
      const badge = rank === 1 ? '🥇 ' : rank === 2 ? '🥈 ' : rank === 3 ? '🥉 ' : `#${rank} `;
      const u = player.rawUser || {};
      const addr = u.linked_wallet_address || u.player_id || '';
      let nameHtml = '';
      if (window.formatLeaderboardName) {
        nameHtml = window.formatLeaderboardName(u, player.isUser, true);
      } else if (u.username && u.username.trim().length > 0) {
        nameHtml = typeof window.escapeHtml === 'function' ? window.escapeHtml(u.username) : u.username;
      } else if (addr.length >= 10) {
        nameHtml = addr.substring(0, 6) + '...' + addr.substring(addr.length - 4);
      } else {
        nameHtml = addr || 'Commander';
      }

      const minedFormatted = Number(player.pgtMined || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const mineralsFormatted = Number(player.mineralsMined || 0).toLocaleString();

      let primaryStat = '';
      let secondaryStat = '';
      if (mode === 'mined') {
        primaryStat = `<strong style="color:#ffd700; font-size:0.9rem;">💎 ${minedFormatted} PGT</strong>`;
        secondaryStat = `<span style="color:var(--text-muted); font-size:0.71rem; font-weight:700;"><span style="color:var(--color-accent);">⚡ ${player.power.toLocaleString()}</span> &bull; <span style="color:#86efac;">🪨 ${mineralsFormatted}</span></span>`;
      } else if (mode === 'minerals') {
        primaryStat = `<strong style="color:#00ff88; font-size:0.9rem;">🪨 ${mineralsFormatted} Minerals</strong>`;
        secondaryStat = `<span style="color:var(--text-muted); font-size:0.71rem; font-weight:700;"><span style="color:#ffd700;">💎 ${minedFormatted} PGT</span> &bull; <span style="color:var(--color-accent);">⚡ ${player.power.toLocaleString()}</span></span>`;
      } else {
        primaryStat = `<strong style="color:var(--color-accent); font-size:0.9rem;">⚡ ${player.power.toLocaleString()} Power</strong>`;
        secondaryStat = `<span style="color:var(--text-muted); font-size:0.71rem; font-weight:700;"><span style="color:#ffd700;">💎 ${minedFormatted} PGT</span> &bull; <span style="color:#86efac;">🪨 ${mineralsFormatted}</span></span>`;
      }

      const row = document.createElement('div');
      const podiumBorder = rank === 1 ? 'rgba(255, 215, 0, 0.5)' : rank === 2 ? 'rgba(192, 192, 192, 0.4)' : rank === 3 ? 'rgba(205, 127, 50, 0.4)' : 'rgba(255,255,255,0.06)';
      row.style.cssText = `
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 0.6rem;
        padding: 0.52rem 0.75rem;
        background: ${player.isUser ? 'rgba(0, 240, 255, 0.12)' : (rank <= 3 ? 'rgba(255, 255, 255, 0.045)' : 'rgba(255, 255, 255, 0.025)')};
        border: 1px solid ${player.isUser ? 'var(--color-accent)' : podiumBorder};
        border-radius: 8px;
        font-size: 0.84rem;
        flex-wrap: wrap;
        ${isPinned ? 'opacity: 0.95;' : ''}
      `;

      row.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 0.3rem; min-width: 170px; flex: 1 1 200px;">
          <div style="line-height: 1.35;">
            <span style="font-weight: 800; margin-right: 4px;">${badge}</span>${nameHtml}${player.isUser ? ' <span style="color:var(--color-accent); font-size:0.74rem; font-weight:800;">(You)</span>' : ''}
          </div>
          <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 0.3rem;">
            <span title="Warp Drive Level" style="font-size: 0.68rem; font-weight: 700; padding: 1px 6px; border-radius: 4px; background: rgba(0,240,255,0.1); border: 1px solid rgba(0,240,255,0.28); color: #67e8f9;">🚀 W${player.warpLevel}</span>
            <span title="Mining Laser Level" style="font-size: 0.68rem; font-weight: 700; padding: 1px 6px; border-radius: 4px; background: rgba(255,153,0,0.1); border: 1px solid rgba(255,153,0,0.3); color: #fdba74;">🔫 L${player.laserLevel}</span>
            <span title="Quantum Cargo Level" style="font-size: 0.68rem; font-weight: 700; padding: 1px 6px; border-radius: 4px; background: rgba(0,255,136,0.1); border: 1px solid rgba(0,255,136,0.28); color: #86efac;">📦 C${player.cargoLevel}</span>
            <span title="Quantum Shield Level" style="font-size: 0.68rem; font-weight: 700; padding: 1px 6px; border-radius: 4px; background: rgba(56,189,248,0.12); border: 1px solid rgba(56,189,248,0.32); color: #38bdf8;">🛡️ S${player.shieldLevel || 1}</span>
            <span title="Plasma Turrets Level" style="font-size: 0.68rem; font-weight: 700; padding: 1px 6px; border-radius: 4px; background: rgba(255,77,121,0.12); border: 1px solid rgba(255,77,121,0.32); color: #ff4d79;">☄️ T${player.turretLevel || 1}</span>
          </div>
        </div>
        <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 2px; white-space: nowrap;">
          ${primaryStat}
          ${secondaryStat}
        </div>
      `;
      return row;
    };

    top10.forEach((player, idx) => {
      listEl.appendChild(buildRowHtml(player, idx + 1, false));
    });

    // Pin connected user's standing if they are outside the Top 10
    const userIdx = mapped.findIndex(p => p.isUser);
    if (userIdx >= 10) {
      const sep = document.createElement('div');
      sep.style.cssText = 'font-size: 0.72rem; font-weight: 800; color: var(--color-accent); letter-spacing: 0.5px; margin-top: 0.45rem; padding-top: 0.45rem; border-top: 1px dashed rgba(0,240,255,0.25);';
      sep.innerText = '⚡ YOUR STANDING';
      listEl.appendChild(sep);
      listEl.appendChild(buildRowHtml(mapped[userIdx], userIdx + 1, true));
    }
  }

  async loadDuelLeaderboard() {
    const listEl = document.getElementById('space-leaderboard-power');
    if (!listEl) return;
    listEl.innerHTML = '<div style="text-align:center; padding:1rem; color:var(--text-dim);">⏳ Loading Arena Duel rankings...</div>';

    const sbClient = this.getSupabaseClient();
    const myPid = (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress || '')).toLowerCase();
    if (!sbClient) {
      listEl.innerHTML = '<div style="color:var(--text-dim); text-align:center; padding:1rem;">Connect to view Arena rankings.</div>';
      return;
    }
    try {
      const { data, error } = await sbClient.rpc('get_polyspace_duel_leaderboard', {
        p_limit: 50,
        p_player_id: myPid || null
      });
      if (error || !data || !data.success) {
        listEl.innerHTML = '<div style="color:var(--text-dim); text-align:center; padding:1rem;">Could not load Arena rankings right now.</div>';
        return;
      }
      this.renderDuelLeaderboard(Array.isArray(data.rows) ? data.rows : [], data.my_entry || null, myPid);
    } catch (err) {
      console.warn('[Duel Leaderboard Error]', err);
      listEl.innerHTML = '<div style="color:var(--text-dim); text-align:center; padding:1rem;">Could not load Arena rankings right now.</div>';
    }
  }

  renderDuelLeaderboard(rows, myEntry, myPid) {
    const listEl = document.getElementById('space-leaderboard-power');
    if (!listEl) return;
    listEl.innerHTML = '';

    const note = document.createElement('div');
    note.style.cssText = 'font-size:0.7rem; color:var(--text-dim); text-align:center; margin-bottom:0.25rem;';
    note.innerHTML = 'Arena Score: <strong style="color:#00ff88;">+25 Win</strong> &bull; <strong style="color:#ff4d79;">-15 Loss</strong> &bull; <strong style="color:#ffd700;">+5 Draw</strong> (≥ 25 PGT duels)';
    listEl.appendChild(note);

    if (!Array.isArray(rows) || rows.length === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = 'color:var(--text-dim); text-align:center; padding:1rem;';
      empty.innerText = 'No ranked wagered duels yet. Visit Colosseum Prime to claim #1!';
      listEl.appendChild(empty);
      return;
    }

    const buildDuelRow = (r) => {
      const rank = Number(r.rank || 1);
      const isMe = Boolean(myPid && String(r.player_id || '').toLowerCase() === myPid);
      const badge = rank === 1 ? '🥇 ' : rank === 2 ? '🥈 ' : rank === 3 ? '🥉 ' : `#${rank} `;
      const addr = r.linked_wallet_address || r.player_id || '';
      let nameHtml = '';
      if (window.formatLeaderboardName) {
        nameHtml = window.formatLeaderboardName(r, isMe, true);
      } else if (r.username && r.username.trim().length > 0) {
        nameHtml = typeof window.escapeHtml === 'function' ? window.escapeHtml(r.username) : r.username;
      } else {
        nameHtml = addr.length >= 10 ? addr.substring(0, 6) + '...' + addr.substring(addr.length - 4) : (addr || 'Pilot');
      }
      const net = Number(r.net_pgt || 0);
      const netCol = net >= 0 ? '#00ff88' : '#ff4d79';
      const netTxt = (net >= 0 ? '+' : '') + net.toLocaleString(undefined, { maximumFractionDigits: 2 });
      const podiumBorder = rank === 1 ? 'rgba(255,215,0,0.5)' : rank === 2 ? 'rgba(192,192,192,0.4)' : rank === 3 ? 'rgba(205,127,50,0.4)' : 'rgba(255,255,255,0.06)';
      const row = document.createElement('div');
      row.style.cssText = `display:flex; justify-content:space-between; align-items:center; gap:0.6rem; padding:0.52rem 0.75rem; background:${isMe ? 'rgba(0,240,255,0.12)' : (rank <= 3 ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.025)')}; border:1px solid ${isMe ? 'var(--color-accent)' : podiumBorder}; border-radius:8px;`;
      row.innerHTML = `
        <div style="display:flex; align-items:center; gap:0.45rem; min-width:0; flex:1;">
          <span style="font-weight:900; min-width:28px; color:${rank <= 3 ? '#ffd700' : 'var(--text-dim)'};">${badge}</span>
          <span style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${nameHtml}</span>
        </div>
        <div style="text-align:right; flex-shrink:0;">
          <strong style="color:#ffd700; font-size:0.9rem;">⚔️ ${Number(r.arena_score || 0).toLocaleString()} pts</strong>
          <div style="font-size:0.7rem; font-weight:700; color:var(--text-muted);"><span style="color:#00ff88;">${r.wins}W</span>-<span style="color:#ff4d79;">${r.losses}L</span>-<span style="color:#ffd700;">${r.draws}D</span> &bull; <span style="color:#38bdf8;">${Number(r.win_pct || 0).toFixed(0)}%</span> &bull; <span style="color:${netCol};">${netTxt} PGT</span></div>
        </div>
      `;
      return row;
    };

    rows.slice(0, 10).forEach((r) => listEl.appendChild(buildDuelRow(r)));
    if (myEntry && Number(myEntry.rank || 0) > 10) {
      const sep = document.createElement('div');
      sep.style.cssText = 'font-size:0.72rem; font-weight:800; color:#ff4d79; letter-spacing:0.5px; margin-top:0.45rem; padding-top:0.45rem; border-top:1px dashed rgba(255,77,121,0.35);';
      sep.innerText = '⚔️ YOUR ARENA STANDING';
      listEl.appendChild(sep);
      listEl.appendChild(buildDuelRow(myEntry));
    }
  }

  // --- WEEKLY COSMIC WORLD BOSS RAID (QUANTUM LEVIATHAN) ---
  async attackWorldBoss(strikeMode = 1) {
    if (this._isStrikingWorldBoss) return;
    await this.syncCloudSpaceState(true);
    this.loadSpaceState();
    const availableCrystals = Math.floor(this.state.quantum || 0);

    let strikes = 1;
    if (strikeMode === 'max') {
      strikes = Math.floor(availableCrystals / 1000);
      if (strikes < 1) {
        if (window.triggerToast) window.triggerToast("Requires at least 1,000 Quantum Crystals to strike the Boss!", "error");
        return;
      }
    } else {
      strikes = parseInt(strikeMode, 10) || 1;
      if (availableCrystals < strikes * 1000) {
        if (window.triggerToast) window.triggerToast(`Requires ${(strikes * 1000).toLocaleString()} Quantum Crystals to strike!`, "error");
        return;
      }
    }

    const totalCost = strikes * 1000;

    // Lock button during strike execution to prevent double/triple deduction race conditions
    this._isStrikingWorldBoss = true;
    const singleBtn = document.getElementById('btn-boss-attack-single');
    const multiBtn = document.getElementById('btn-boss-attack-10x') || document.getElementById('btn-boss-attack-max');
    if (singleBtn) { singleBtn.disabled = true; singleBtn.style.opacity = '0.6'; }
    if (multiBtn) { multiBtn.disabled = true; multiBtn.style.opacity = '0.6'; }

    const unlockStrikeButtons = () => {
      this._isStrikingWorldBoss = false;
      if (singleBtn) { singleBtn.disabled = false; singleBtn.style.opacity = '1'; }
      if (multiBtn) { multiBtn.disabled = false; multiBtn.style.opacity = '1'; }
    };

    if (window.sfx && window.sfx.playLaser) window.sfx.playLaser();

    // 1. BACKGROUND ATOMIC RPC EXECUTION (Server calculates damage & deducts crystals deterministically)
    const sbClient = this.getSupabaseClient();
    const activePId = window.appState && window.appState.state ? (window.appState.state.playerId || window.appState.state.walletAddress || '') : '';

    if (activePId && sbClient) {
      this.executeRpc('strike_world_boss', {
        p_player_id: activePId.toLowerCase(),
        p_crystals_cost: totalCost
      }).then(({ data: res, error }) => {
        if (error || !res || !res.success) {
          unlockStrikeButtons();
          const errMsg = (res && res.message) ? res.message : (error ? (error.message || "Database error") : "Strike rejected.");
          if (window.triggerToast) window.triggerToast(errMsg, "error");
          if (window.sfx && window.sfx.playError) window.sfx.playError();
          return;
        }

        const sDmg = Number(res.strike_damage || 0);
        const sCrits = Number(res.critical_hits || 0);

        if (window.sfx) {
          if (sCrits > 0 && window.sfx.playPowerUp) window.sfx.playPowerUp();
          else if (window.sfx.playSuccess) window.sfx.playSuccess();
        }

        const critText = sCrits > 0 ? ` (🔥 ${sCrits} CRITICAL!)` : '';
        const hitPrefix = strikes > 1 ? `💥 BARRAGE HIT (${strikes}x)!` : '💥 STRIKE HIT!';
        if (window.triggerToast) {
          window.triggerToast(`${hitPrefix} Dealt ${sDmg.toLocaleString()} DMG to Quantum Leviathan${critText}!`, "success");
        }

        // Apply authoritative server numbers
        if (res.remaining_quantum !== undefined) {
          this.state.quantum = Number(res.remaining_quantum);
        }
        if (res.player_weekly_damage !== undefined) {
          this.state.bossDamageWeekly = Number(res.player_weekly_damage);
        }
        if (res.player_attacks_count !== undefined) {
          this.state.bossAttacksCount = Number(res.player_attacks_count);
        }
        if (window.appState && window.appState.state && window.appState.state.spaceState) {
          window.appState.state.spaceState.quantum = this.state.quantum;
          if (typeof window.appState.save === 'function') {
            window.appState.save();
          }
        }
        try {
          localStorage.setItem('polyspace_state', JSON.stringify(this.state));
        } catch (e) {}
        this.updateUI();
        this.renderWorldBossStats(res);
        this.loadWorldBossLeaderboard();
        unlockStrikeButtons();
      }).catch(err => {
        console.warn("strike_world_boss background sync error:", err);
        unlockStrikeButtons();
      });
    } else {
      unlockStrikeButtons();
      if (window.triggerToast) window.triggerToast("World Boss strikes require an active connection to PolyGame network.", "error");
    }
  }

  renderWorldBossStats(data) {
    if (!data) return;
    const levelBadge = document.getElementById('boss-level-badge');
    const hpText = document.getElementById('boss-hp-text');
    const hpBar = document.getElementById('boss-hp-bar');
    const poolText = document.getElementById('boss-weekly-pool-text');
    const playerDmg = document.getElementById('boss-player-damage');
    const playerShare = document.getElementById('boss-player-share');
    const statusBanner = document.getElementById('boss-status-banner');
    const statusText = document.getElementById('boss-status-text');

    const bossLvl = Math.max(1, parseInt(data.boss_level || 1, 10));
    const curHp = Math.max(0, data.boss_current_hp || 0);
    const maxHp = Math.max(1, data.boss_max_hp || 5000000);
    const isSlain = curHp <= 0;
    const pct = Math.min(100, Math.max(0, (curHp / maxHp) * 100));

    if (levelBadge) levelBadge.innerText = `LVL ${bossLvl}`;
    if (hpBar) hpBar.style.width = `${pct}%`;

    if (isSlain) {
      if (hpText) hpText.innerHTML = `<span style="color:#00ff66; font-weight:800;">💀 SLAIN (0 / ${maxHp.toLocaleString()} HP)</span>`;
      if (statusBanner) statusBanner.style.background = 'rgba(0, 255, 102, 0.12)';
      if (statusBanner) statusBanner.style.borderColor = 'rgba(0, 255, 102, 0.4)';
      if (statusText) statusText.innerHTML = `🎉 <strong style="color:#00ff66;">VICTORY!</strong> Leviathan defeated! 100% PGT Pool will be distributed on Sunday Reset & Leviathan will ascend to <strong>LVL ${bossLvl + 1}</strong> (+50% HP, +20% Pool). Keep striking to raise your share!`;
    } else {
      if (hpText) hpText.innerText = `${curHp.toLocaleString()} / ${maxHp.toLocaleString()} HP (${pct.toFixed(1)}%)`;
      if (statusBanner) statusBanner.style.background = 'rgba(255, 0, 119, 0.08)';
      if (statusBanner) statusBanner.style.borderColor = 'rgba(255, 0, 119, 0.3)';
      if (statusText) statusText.innerHTML = `⚔️ Reduce HP to 0 for 100% PGT Pool (+50% HP & +20% Pool at LVL ${bossLvl + 1}). If Boss survives Sunday reset, 25% pool is distributed to hunters & resets to LVL 1.`;
    }

    if (poolText && data.weekly_pool_pgt) poolText.innerText = `${Number(data.weekly_pool_pgt).toLocaleString()} PGT`;
    if (playerDmg && data.player_weekly_damage !== undefined) playerDmg.innerText = Number(data.player_weekly_damage).toLocaleString();
    if (playerShare && data.estimated_pgt_payout !== undefined) {
      const estPgt = Number(data.estimated_pgt_payout);
      const minPgt = estPgt * 0.25;
      const lockLabel = isSlain ? '🔓 <span style="color:#00ff66; font-size:0.7rem;">100% UNLOCKED</span>' : `🔒 <span style="color:#ffb703; font-size:0.7rem;">MIN ${minPgt.toFixed(2)} PGT (25%)</span>`;
      playerShare.innerHTML = `${estPgt.toFixed(2)} PGT (${Number(data.estimated_share_pct || 0).toFixed(1)}%) ${lockLabel}`;
    }
    if (window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance && typeof window.PolySpaceGalaxy.instance.syncWorldBossState === 'function') {
      window.PolySpaceGalaxy.instance.syncWorldBossState(data);
    }
  }

  async loadWorldBossLeaderboard() {
    const listEl = document.getElementById('boss-top-hunters');
    const levelBadge = document.getElementById('boss-level-badge');
    const recordText = document.getElementById('boss-record-text');
    const recordDate = document.getElementById('boss-record-date');
    const hpText = document.getElementById('boss-hp-text');
    const hpBar = document.getElementById('boss-hp-bar');
    const poolText = document.getElementById('boss-weekly-pool-text');
    const playerDmgEl = document.getElementById('boss-player-damage');
    const playerShareEl = document.getElementById('boss-player-share');
    const statusBanner = document.getElementById('boss-status-banner');
    const statusText = document.getElementById('boss-status-text');

    const sbClient = this.getSupabaseClient();
    if (!sbClient) return;

    try {
      // 1. Fetch Global Settings for Boss Level, HP and Weekly Pool
      const { data: gsData } = await sbClient
        .from('global_settings')
        .select('boss_level, boss_current_hp, boss_max_hp, game_payout_settings')
        .eq('id', 1)
        .single();

      let bossLvl = 1;
      let curHp = 5000000;
      let maxHp = 5000000;
      let bossPool = 10000;

      if (gsData) {
        bossLvl = Math.max(1, parseInt(gsData.boss_level || 1, 10));
        curHp = gsData.boss_current_hp !== undefined && gsData.boss_current_hp !== null ? Number(gsData.boss_current_hp) : 5000000;
        maxHp = gsData.boss_max_hp !== undefined && gsData.boss_max_hp !== null ? Number(gsData.boss_max_hp) : 5000000;
        
        // Base scaled pool formula: 10,000 * 1.20^(level - 1)
        const dynamicScaledPool = Math.round(10000 * Math.pow(1.20, bossLvl - 1));
        const configuredPool = (gsData.game_payout_settings && gsData.game_payout_settings.boss && gsData.game_payout_settings.boss.weekly_pool_pgt !== undefined)
          ? Number(gsData.game_payout_settings.boss.weekly_pool_pgt)
          : null;

        // If explicitly set to 0, weekly pool is paused (0 PGT).
        // If boss has leveled up (> 1) and configured pool is un-scaled (<= 10,000), use the true scaled pool.
        if (configuredPool === 0) {
          bossPool = 0;
        } else if (configuredPool !== null && configuredPool > dynamicScaledPool) {
          bossPool = configuredPool;
        } else {
          bossPool = dynamicScaledPool;
        }
      }

      const isSlain = curHp <= 0;
      const hpPct = Math.min(100, Math.max(0, (curHp / maxHp) * 100));

      if (levelBadge) levelBadge.innerText = `LVL ${bossLvl}`;
      if (hpBar) hpBar.style.width = `${hpPct}%`;
      if (poolText) poolText.innerText = `${bossPool.toLocaleString()} PGT`;

      if (isSlain) {
        if (hpText) hpText.innerHTML = `<span style="color:#00ff66; font-weight:800;">💀 SLAIN (0 / ${maxHp.toLocaleString()} HP)</span>`;
        if (statusBanner) statusBanner.style.background = 'rgba(0, 255, 102, 0.12)';
        if (statusBanner) statusBanner.style.borderColor = 'rgba(0, 255, 102, 0.4)';
        if (statusText) statusText.innerHTML = `🎉 <strong style="color:#00ff66;">VICTORY!</strong> Leviathan defeated! 100% PGT Pool will be distributed on Sunday Reset & Leviathan will ascend to <strong>LVL ${bossLvl + 1}</strong> (+50% HP, +20% Pool). Keep striking to raise your share!`;
      } else {
        if (hpText) hpText.innerText = `${curHp.toLocaleString()} / ${maxHp.toLocaleString()} HP (${hpPct.toFixed(1)}%)`;
        if (statusBanner) statusBanner.style.background = 'rgba(255, 0, 119, 0.08)';
        if (statusBanner) statusBanner.style.borderColor = 'rgba(255, 0, 119, 0.3)';
        if (statusText) statusText.innerHTML = `⚔️ Reduce HP to 0 for 100% PGT Pool (+50% HP & +20% Pool at LVL ${bossLvl + 1}). If Boss survives Sunday reset, 25% pool is distributed to hunters & resets to LVL 1.`;
      }

      // 2. Fetch Top Boss Hunters
      const { data: huntersData } = await sbClient
        .from('users')
        .select('player_id, linked_wallet_address, username, boss_weekly_damage')
        .gt('boss_weekly_damage', 0)
        .order('boss_weekly_damage', { ascending: false })
        .limit(10);

      const activePId = (window.appState && window.appState.state ? (window.appState.state.playerId || '') : '').toLowerCase();
      const activeLinked = (window.appState && window.appState.state ? (window.appState.state.linkedWalletAddress || window.appState.state.walletAddress || '') : '').toLowerCase();

      let totalServerDamage = 0;
      let myWeeklyDamage = this.state.bossDamageWeekly || 0;

      if (huntersData && huntersData.length > 0) {
        huntersData.forEach(h => {
          const dmg = Number(h.boss_weekly_damage || 0);
          totalServerDamage += dmg;
          const hPid = (h.player_id || '').toLowerCase();
          const hLinked = (h.linked_wallet_address || '').toLowerCase();
          if ((hPid && hPid === activePId) || (hLinked && hLinked === activeLinked)) {
            myWeeklyDamage = dmg;
          }
        });

        if (listEl) {
          listEl.innerHTML = '';
          const top5 = huntersData.slice(0, 5);
          top5.forEach((h, idx) => {
            const rankIcon = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`;
            const name = h.username ? h.username : (h.linked_wallet_address ? `${h.linked_wallet_address.substring(0, 6)}...` : (h.player_id ? `${h.player_id.substring(0, 6)}...` : 'Commander'));
            const dmgVal = Number(h.boss_weekly_damage || 0);
            const share = totalServerDamage > 0 ? ((dmgVal / totalServerDamage) * bossPool).toFixed(1) : '0';

            const item = document.createElement('div');
            item.style.display = 'flex';
            item.style.justifyContent = 'space-between';
            item.innerHTML = `
              <span>${rankIcon} <strong>${name}</strong></span>
              <span style="color:#ff2d78; font-weight:700;">${dmgVal.toLocaleString()} DMG <span style="color:#ffd700; font-size:0.7rem;">(~${share} PGT)</span></span>
            `;
            listEl.appendChild(item);
          });
        }
      } else {
        if (listEl) {
          listEl.innerHTML = `
            <div>1. — (0 DMG)</div>
            <div>2. — (0 DMG)</div>
            <div>3. — (0 DMG)</div>
            <div>4. — (0 DMG)</div>
            <div>5. — (0 DMG)</div>
          `;
        }
      }

      if (playerDmgEl) playerDmgEl.innerText = myWeeklyDamage.toLocaleString();
      this.state.bossDamageWeekly = myWeeklyDamage;
      if (playerShareEl) {
        const myPct = totalServerDamage > 0 ? (myWeeklyDamage / totalServerDamage) * 100 : 0;
        const myPgt = totalServerDamage > 0 ? (myWeeklyDamage / totalServerDamage) * bossPool : 0;
        const myGuaranteedPgt = myPgt * 0.25;
        const lockLabel = isSlain ? '🔓 <span style="color:#00ff66; font-size:0.7rem;">100% UNLOCKED</span>' : `🔒 <span style="color:#ffb703; font-size:0.7rem;">MIN ${myGuaranteedPgt.toFixed(2)} PGT (25%)</span>`;
        playerShareEl.innerHTML = `${myPgt.toFixed(2)} PGT (${myPct.toFixed(1)}%) ${lockLabel}`;
      }

      // 3. Fetch All-Time Record Slaying from boss_reset_history (cached in memory for 5 mins)
      if (recordText && recordDate) {
        if (!this._cachedBossRecord || (Date.now() - (this._cachedBossRecordTime || 0) > 300000)) {
          try {
            const { data: recData } = await sbClient
              .from('boss_reset_history')
              .select('boss_level, total_damage, distributed_total, hunters_count, week_label')
              .eq('slain', true)
              .order('boss_level', { ascending: false })
              .limit(1);

            if (recData && recData.length > 0) {
              this._cachedBossRecord = recData[0];
              this._cachedBossRecordTime = Date.now();
            }
          } catch (e) {
            // Graceful fallback to cached/static record
          }
        }

        if (this._cachedBossRecord) {
          const r = this._cachedBossRecord;
          const rLvl = r.boss_level || 8;
          const rDmg = Number(r.total_damage || 0);
          const rPool = Number(r.distributed_total || 0);
          const rHunters = r.hunters_count || 1;
          const dmgStr = rDmg >= 1000000 ? `${(rDmg / 1000000).toFixed(1)}M` : rDmg.toLocaleString();

          const recordBanner = document.getElementById('boss-record-banner');
          // If the current week's boss is slain AND exceeds the all-time record level
          if (isSlain && bossLvl >= rLvl) {
            if (recordBanner) {
              recordBanner.style.background = 'linear-gradient(90deg, rgba(0, 255, 102, 0.2) 0%, rgba(255, 215, 0, 0.15) 100%)';
              recordBanner.style.borderColor = '#00ff66';
            }
            recordText.innerHTML = `🔥 <span style="background:#00ff66; color:#000; font-weight:900; padding:1px 5px; border-radius:3px; font-size:0.65rem; margin-right:4px;">NEW RECORD</span> <strong style="color: #00ff66;">LVL ${bossLvl} DEFEATED!</strong> (Ascending to LVL ${bossLvl + 1})`;
            recordDate.innerHTML = `<span style="color:#00ff66; font-weight:800;">🎉 HISTORIC KILL</span>`;
          } else {
            if (recordBanner) {
              recordBanner.style.background = 'linear-gradient(90deg, rgba(255, 215, 0, 0.12) 0%, rgba(255, 0, 119, 0.08) 100%)';
              recordBanner.style.borderColor = 'rgba(255, 215, 0, 0.35)';
            }
            recordText.innerHTML = `All-Time Record: <strong style="color: #fff;">LVL ${rLvl} Slain</strong> (${dmgStr} DMG • ${rPool.toLocaleString()} PGT)`;
            recordDate.innerText = `${rHunters} Hunters`;
          }
        }
      }

    } catch (err) {
      console.warn("loadWorldBossLeaderboard error:", err);
    }
  }

  // ==========================================================================
  // PILLAR 5: PROCEDURAL SHIP EVOLUTION & HULL UPGRADES
  // ==========================================================================
  drawFlagshipSprite(cx, cy, flameLen) {
    const warpLvl = Math.max(1, parseInt(this.state.warpLevel, 10) || 1);
    const laserLvl = Math.max(1, parseInt(this.state.laserLevel, 10) || 1);
    const cargoLvl = Math.max(1, parseInt(this.state.cargoLevel, 10) || 1);
    const avgLevel = Math.round((warpLvl + laserLvl + cargoLvl) / 3);

    let tier = 1;
    let shipClass = 'Scout Shuttle';
    let tierColor = '#00f0ff';
    if (avgLevel >= 40) {
      tier = 5;
      shipClass = 'Singularity Titan';
      tierColor = '#ec4899';
    } else if (avgLevel >= 30) {
      tier = 4;
      shipClass = 'Apex Dreadnought';
      tierColor = '#ff0055';
    } else if (avgLevel >= 20) {
      tier = 3;
      shipClass = 'Void Battlecruiser';
      tierColor = '#ffd700';
    } else if (avgLevel >= 10) {
      tier = 2;
      shipClass = 'Plasma Frigate';
      tierColor = '#bd00ff';
    } else {
      tier = 1;
      shipClass = 'Scout Shuttle';
      tierColor = '#00f0ff';
    }

    // Dynamic Thruster Flame Gradient based on Warp Level
    let flameGrad;
    if (warpLvl >= 40) {
      const hue = (Date.now() / 20) % 360;
      flameGrad = this.ctx.createLinearGradient(cx, cy + 30, cx, cy + 30 + flameLen * 1.3);
      flameGrad.addColorStop(0, '#ffffff');
      flameGrad.addColorStop(0.3, `hsl(${hue}, 100%, 70%)`);
      flameGrad.addColorStop(0.7, `hsl(${(hue + 60) % 360}, 100%, 55%)`);
      flameGrad.addColorStop(1, 'rgba(0,0,0,0)');
    } else if (warpLvl >= 30) {
      flameGrad = this.ctx.createLinearGradient(cx, cy + 30, cx, cy + 30 + flameLen * 1.2);
      flameGrad.addColorStop(0, '#ffffff');
      flameGrad.addColorStop(0.2, '#ff0055');
      flameGrad.addColorStop(0.7, '#880022');
      flameGrad.addColorStop(1, 'rgba(255, 0, 85, 0)');
    } else if (warpLvl >= 20) {
      flameGrad = this.ctx.createLinearGradient(cx, cy + 30, cx, cy + 30 + flameLen * 1.1);
      flameGrad.addColorStop(0, '#ffffff');
      flameGrad.addColorStop(0.3, '#ffd700');
      flameGrad.addColorStop(0.7, '#ff6600');
      flameGrad.addColorStop(1, 'rgba(255, 100, 0, 0)');
    } else if (warpLvl >= 10) {
      flameGrad = this.ctx.createLinearGradient(cx, cy + 30, cx, cy + 30 + flameLen);
      flameGrad.addColorStop(0, '#ffffff');
      flameGrad.addColorStop(0.3, '#bd00ff');
      flameGrad.addColorStop(0.7, '#6600cc');
      flameGrad.addColorStop(1, 'rgba(189, 0, 255, 0)');
    } else {
      flameGrad = this.ctx.createLinearGradient(cx, cy + 30, cx, cy + 30 + flameLen);
      flameGrad.addColorStop(0, '#ffffff');
      flameGrad.addColorStop(0.4, '#00f0ff');
      flameGrad.addColorStop(0.8, '#0066ff');
      flameGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
    }

    // --- PROCEDURAL RENDERING BY TIER ---
    if (tier === 1) {
      // TIER 1: SCOUT SHUTTLE (Fast, needle hull, single ion trail)
      this.ctx.fillStyle = flameGrad;
      this.ctx.beginPath();
      this.ctx.moveTo(cx - 7, cy + 32);
      this.ctx.lineTo(cx, cy + 32 + flameLen * 0.9);
      this.ctx.lineTo(cx + 7, cy + 32);
      this.ctx.closePath();
      this.ctx.fill();

      // Delta Wings
      this.ctx.fillStyle = '#082f49';
      this.ctx.strokeStyle = '#0284c7';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - 10);
      this.ctx.lineTo(cx - 45, cy + 24);
      this.ctx.lineTo(cx - 36, cy + 32);
      this.ctx.lineTo(cx - 10, cy + 22);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - 10);
      this.ctx.lineTo(cx + 45, cy + 24);
      this.ctx.lineTo(cx + 36, cy + 32);
      this.ctx.lineTo(cx + 10, cy + 22);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Slim Aerodynamic Fuselage
      const hullGrad = this.ctx.createLinearGradient(cx - 12, cy, cx + 12, cy);
      hullGrad.addColorStop(0, '#0c1b33');
      hullGrad.addColorStop(0.5, '#1e3a8a');
      hullGrad.addColorStop(1, '#0c1b33');
      this.ctx.fillStyle = hullGrad;
      this.ctx.strokeStyle = '#00f0ff';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - 48);
      this.ctx.lineTo(cx + 13, cy + 18);
      this.ctx.lineTo(cx + 7, cy + 32);
      this.ctx.lineTo(cx - 7, cy + 32);
      this.ctx.lineTo(cx - 13, cy + 18);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Forward Nose Needle
      this.ctx.strokeStyle = '#38bdf8';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - 48);
      this.ctx.lineTo(cx, cy - 58);
      this.ctx.stroke();

      // Canopy
      this.ctx.fillStyle = '#00ffff';
      this.ctx.beginPath();
      this.ctx.ellipse(cx, cy - 18, 4, 10, 0, 0, Math.PI * 2);
      this.ctx.fill();

    } else if (tier === 2) {
      // TIER 2: PLASMA FRIGATE (Reinforced delta wings, twin side thrusters, dual wing cannons)
      this.ctx.fillStyle = flameGrad;
      this.ctx.beginPath();
      this.ctx.moveTo(cx - 9, cy + 34);
      this.ctx.lineTo(cx, cy + 34 + flameLen);
      this.ctx.lineTo(cx + 9, cy + 34);
      this.ctx.closePath();
      this.ctx.fill();

      // Side Thrusters on Wingtips
      const sideFlame = flameLen * 0.65;
      this.ctx.fillRect(cx - 58, cy + 36, 4, sideFlame);
      this.ctx.fillRect(cx + 54, cy + 36, 4, sideFlame);

      // Swept Reinforced Wings
      this.ctx.fillStyle = '#1e1b4b';
      this.ctx.strokeStyle = '#818cf8';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(cx - 12, cy - 12);
      this.ctx.lineTo(cx - 65, cy + 22);
      this.ctx.lineTo(cx - 54, cy + 36);
      this.ctx.lineTo(cx - 14, cy + 24);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.moveTo(cx + 12, cy - 12);
      this.ctx.lineTo(cx + 65, cy + 22);
      this.ctx.lineTo(cx + 54, cy + 36);
      this.ctx.lineTo(cx + 14, cy + 24);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Wing Cannons
      this.ctx.fillStyle = '#bd00ff';
      this.ctx.shadowBlur = 6;
      this.ctx.shadowColor = '#bd00ff';
      this.ctx.fillRect(cx - 66, cy + 8, 3, 14);
      this.ctx.fillRect(cx + 63, cy + 8, 3, 14);
      this.ctx.shadowBlur = 0;

      // Fuselage Body
      const hullGrad = this.ctx.createLinearGradient(cx - 16, cy, cx + 16, cy);
      hullGrad.addColorStop(0, '#13112c');
      hullGrad.addColorStop(0.5, '#312e81');
      hullGrad.addColorStop(1, '#13112c');
      this.ctx.fillStyle = hullGrad;
      this.ctx.strokeStyle = '#a855f7';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - 54);
      this.ctx.lineTo(cx + 17, cy + 20);
      this.ctx.lineTo(cx + 9, cy + 34);
      this.ctx.lineTo(cx - 9, cy + 34);
      this.ctx.lineTo(cx - 17, cy + 20);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Cockpit
      this.ctx.fillStyle = '#00ffff';
      this.ctx.beginPath();
      this.ctx.ellipse(cx, cy - 20, 5, 12, 0, 0, Math.PI * 2);
      this.ctx.fill();

    } else if (tier === 3) {
      // TIER 3: VOID BATTLECRUISER (Heavy armor, shield aura, triple thrusters)
      const shieldPulse = 0.15 + Math.sin(Date.now() / 400) * 0.08;
      this.ctx.strokeStyle = `rgba(255, 215, 0, ${shieldPulse})`;
      this.ctx.fillStyle = `rgba(0, 240, 255, ${shieldPulse * 0.4})`;
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.ellipse(cx, cy - 2, 75, 65, 0, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();

      // Triple Thruster Exhaust
      this.ctx.fillStyle = flameGrad;
      this.ctx.beginPath();
      this.ctx.moveTo(cx - 10, cy + 36);
      this.ctx.lineTo(cx, cy + 36 + flameLen * 1.1);
      this.ctx.lineTo(cx + 10, cy + 36);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.fillRect(cx - 32, cy + 38, 6, flameLen * 0.7);
      this.ctx.fillRect(cx + 26, cy + 38, 6, flameLen * 0.7);

      // Heavy Armored Chevron Wings
      this.ctx.fillStyle = '#1e293b';
      this.ctx.strokeStyle = '#ffd700';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(cx - 16, cy - 14);
      this.ctx.lineTo(cx - 78, cy + 24);
      this.ctx.lineTo(cx - 62, cy + 42);
      this.ctx.lineTo(cx - 20, cy + 24);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.moveTo(cx + 16, cy - 14);
      this.ctx.lineTo(cx + 78, cy + 24);
      this.ctx.lineTo(cx + 62, cy + 42);
      this.ctx.lineTo(cx + 20, cy + 24);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Dorsal Armor Plating Plates
      this.ctx.fillStyle = '#0f172a';
      this.ctx.fillRect(cx - 50, cy + 14, 18, 12);
      this.ctx.fillRect(cx + 32, cy + 14, 18, 12);

      // Wing Turret Pods
      this.ctx.fillStyle = '#ffd700';
      this.ctx.beginPath();
      this.ctx.arc(cx - 41, cy + 20, 4, 0, Math.PI * 2);
      this.ctx.arc(cx + 41, cy + 20, 4, 0, Math.PI * 2);
      this.ctx.fill();

      // Fuselage Body
      const hullGrad = this.ctx.createLinearGradient(cx - 20, cy, cx + 20, cy);
      hullGrad.addColorStop(0, '#09152a');
      hullGrad.addColorStop(0.5, '#1e3a8a');
      hullGrad.addColorStop(1, '#09152a');
      this.ctx.fillStyle = hullGrad;
      this.ctx.strokeStyle = '#ffd700';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - 58);
      this.ctx.lineTo(cx + 20, cy + 20);
      this.ctx.lineTo(cx + 10, cy + 36);
      this.ctx.lineTo(cx - 10, cy + 36);
      this.ctx.lineTo(cx - 20, cy + 20);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Glowing Reactor Core
      this.ctx.fillStyle = '#ffd700';
      this.ctx.shadowBlur = 12;
      this.ctx.shadowColor = '#ffd700';
      this.ctx.beginPath();
      this.ctx.arc(cx, cy + 12, 6, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.shadowBlur = 0;

      // Canopy
      this.ctx.fillStyle = '#00ffff';
      this.ctx.beginPath();
      this.ctx.ellipse(cx, cy - 22, 6, 14, 0, 0, Math.PI * 2);
      this.ctx.fill();

    } else if (tier === 4) {
      // TIER 4: APEX DREADNOUGHT (Triple hull outriggers, quad heavy thrusters, 2 orbiting escort drones)
      const droneTime = Date.now() / 900;
      for (let d = 0; d < 2; d++) {
        const angle = droneTime + d * Math.PI;
        const dx = cx + Math.cos(angle) * 82;
        const dy = cy + Math.sin(angle) * 38;

        this.ctx.strokeStyle = 'rgba(255, 0, 85, 0.25)';
        this.ctx.lineWidth = 1;
        this.ctx.setLineDash([2, 4]);
        this.ctx.beginPath();
        this.ctx.moveTo(cx, cy);
        this.ctx.lineTo(dx, dy);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        this.ctx.fillStyle = '#ff0055';
        this.ctx.shadowBlur = 8;
        this.ctx.shadowColor = '#ff0055';
        this.ctx.beginPath();
        this.ctx.moveTo(dx, dy - 6);
        this.ctx.lineTo(dx + 5, dy);
        this.ctx.lineTo(dx, dy + 6);
        this.ctx.lineTo(dx - 5, dy);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.shadowBlur = 0;

        this.ctx.fillStyle = '#00ffff';
        this.ctx.fillRect(dx - 1.5, dy + 6, 3, 5);
      }

      // Quad Heavy Thruster Flames
      this.ctx.fillStyle = flameGrad;
      this.ctx.fillRect(cx - 28, cy + 38, 8, flameLen * 0.9);
      this.ctx.fillRect(cx - 10, cy + 40, 7, flameLen * 1.15);
      this.ctx.fillRect(cx + 3, cy + 40, 7, flameLen * 1.15);
      this.ctx.fillRect(cx + 20, cy + 38, 8, flameLen * 0.9);

      // Flanking Outrigger Sponsons
      const sponsonGrad = this.ctx.createLinearGradient(cx - 50, cy, cx - 20, cy);
      sponsonGrad.addColorStop(0, '#1c0512');
      sponsonGrad.addColorStop(0.5, '#450a1d');
      sponsonGrad.addColorStop(1, '#1c0512');

      this.ctx.fillStyle = sponsonGrad;
      this.ctx.strokeStyle = '#ff0055';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(cx - 36, cy - 35);
      this.ctx.lineTo(cx - 20, cy + 10);
      this.ctx.lineTo(cx - 22, cy + 38);
      this.ctx.lineTo(cx - 38, cy + 36);
      this.ctx.lineTo(cx - 44, cy + 5);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.moveTo(cx + 36, cy - 35);
      this.ctx.lineTo(cx + 20, cy + 10);
      this.ctx.lineTo(cx + 22, cy + 38);
      this.ctx.lineTo(cx + 38, cy + 36);
      this.ctx.lineTo(cx + 44, cy + 5);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Heavy Assault Wings
      this.ctx.fillStyle = '#0f172a';
      this.ctx.strokeStyle = '#ff0055';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(cx - 20, cy - 8);
      this.ctx.lineTo(cx - 86, cy + 24);
      this.ctx.lineTo(cx - 68, cy + 44);
      this.ctx.lineTo(cx - 26, cy + 28);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.moveTo(cx + 20, cy - 8);
      this.ctx.lineTo(cx + 86, cy + 24);
      this.ctx.lineTo(cx + 68, cy + 44);
      this.ctx.lineTo(cx + 26, cy + 28);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Wing Plasma Super-Cannons
      this.ctx.fillStyle = '#00ffff';
      this.ctx.shadowBlur = 10;
      this.ctx.shadowColor = '#00ffff';
      this.ctx.fillRect(cx - 88, cy + 10, 4, 18);
      this.ctx.fillRect(cx + 84, cy + 10, 4, 18);
      this.ctx.shadowBlur = 0;

      // Central Dreadnought Fuselage
      const hullGrad = this.ctx.createLinearGradient(cx - 20, cy, cx + 20, cy);
      hullGrad.addColorStop(0, '#090d16');
      hullGrad.addColorStop(0.5, '#1e293b');
      hullGrad.addColorStop(1, '#090d16');
      this.ctx.fillStyle = hullGrad;
      this.ctx.strokeStyle = '#ff0055';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - 64);
      this.ctx.lineTo(cx + 22, cy + 16);
      this.ctx.lineTo(cx + 12, cy + 38);
      this.ctx.lineTo(cx - 12, cy + 38);
      this.ctx.lineTo(cx - 22, cy + 16);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Spinal Super-Cannon Conduit
      this.ctx.strokeStyle = '#ff0055';
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - 64);
      this.ctx.lineTo(cx, cy + 10);
      this.ctx.stroke();

      // Glowing Reactor Core
      this.ctx.fillStyle = '#ff0055';
      this.ctx.shadowBlur = 16;
      this.ctx.shadowColor = '#ff0055';
      this.ctx.beginPath();
      this.ctx.arc(cx, cy + 12, 8, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.shadowBlur = 0;

      // Cockpit Canopy
      this.ctx.fillStyle = '#ffaa00';
      this.ctx.beginPath();
      this.ctx.ellipse(cx, cy - 25, 6, 16, 0, 0, Math.PI * 2);
      this.ctx.fill();

    } else {
      // TIER 5: SINGULARITY TITAN (Dark-matter flagship, singularity drive, 4 quantum escort drones)
      const droneTime = Date.now() / 800;
      for (let d = 0; d < 4; d++) {
        const angle = droneTime + (d * Math.PI / 2);
        const dx = cx + Math.cos(angle) * 88;
        const dy = cy + Math.sin(angle) * 42;

        const tetherHue = (Date.now() / 15 + d * 90) % 360;
        this.ctx.strokeStyle = `hsla(${tetherHue}, 100%, 70%, 0.35)`;
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(cx, cy + 8);
        this.ctx.lineTo(dx, dy);
        this.ctx.stroke();

        this.ctx.fillStyle = `hsl(${tetherHue}, 100%, 65%)`;
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = `hsl(${tetherHue}, 100%, 65%)`;
        this.ctx.beginPath();
        this.ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.shadowBlur = 0;
      }

      // Hex-Thruster Prismatic Plumes
      this.ctx.fillStyle = flameGrad;
      this.ctx.fillRect(cx - 36, cy + 38, 6, flameLen * 0.85);
      this.ctx.fillRect(cx - 22, cy + 42, 7, flameLen * 1.1);
      this.ctx.fillRect(cx - 8, cy + 44, 6, flameLen * 1.3);
      this.ctx.fillRect(cx + 2, cy + 44, 6, flameLen * 1.3);
      this.ctx.fillRect(cx + 15, cy + 42, 7, flameLen * 1.1);
      this.ctx.fillRect(cx + 30, cy + 38, 6, flameLen * 0.85);

      // Crystalline Forward Wing Arrays
      this.ctx.fillStyle = '#090514';
      this.ctx.strokeStyle = '#ec4899';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(cx - 18, cy - 20);
      this.ctx.lineTo(cx - 92, cy + 18);
      this.ctx.lineTo(cx - 72, cy + 46);
      this.ctx.lineTo(cx - 30, cy + 30);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.moveTo(cx + 18, cy - 20);
      this.ctx.lineTo(cx + 92, cy + 18);
      this.ctx.lineTo(cx + 72, cy + 46);
      this.ctx.lineTo(cx + 30, cy + 30);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Monumental Obsidian Hull
      const hullGrad = this.ctx.createLinearGradient(cx - 24, cy, cx + 24, cy);
      hullGrad.addColorStop(0, '#04020a');
      hullGrad.addColorStop(0.5, '#1e1035');
      hullGrad.addColorStop(1, '#04020a');
      this.ctx.fillStyle = hullGrad;
      this.ctx.strokeStyle = '#00f0ff';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - 70);
      this.ctx.lineTo(cx + 24, cy + 16);
      this.ctx.lineTo(cx + 14, cy + 42);
      this.ctx.lineTo(cx - 14, cy + 42);
      this.ctx.lineTo(cx - 24, cy + 16);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Singularity Gravitational Core
      const coreX = cx;
      const coreY = cy + 8;
      const rot = Date.now() / 600;

      this.ctx.save();
      this.ctx.translate(coreX, coreY);
      this.ctx.rotate(rot);
      const accGrad = this.ctx.createRadialGradient(0, 0, 4, 0, 0, 16);
      accGrad.addColorStop(0, '#ffffff');
      accGrad.addColorStop(0.3, '#ec4899');
      accGrad.addColorStop(0.7, '#8b5cf6');
      accGrad.addColorStop(1, 'rgba(0,0,0,0)');
      this.ctx.fillStyle = accGrad;
      this.ctx.beginPath();
      this.ctx.ellipse(0, 0, 16, 8, 0, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();

      // Black Event Horizon
      this.ctx.fillStyle = '#000000';
      this.ctx.strokeStyle = '#00f0ff';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.arc(coreX, coreY, 6, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();

      // Center Spark
      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.arc(coreX, coreY, 1.8, 0, Math.PI * 2);
      this.ctx.fill();

      // Canopy
      this.ctx.fillStyle = '#00ffff';
      this.ctx.beginPath();
      this.ctx.ellipse(cx, cy - 28, 5, 18, 0, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Flagship Evolution Badge & Stats
    this.ctx.fillStyle = tierColor;
    this.ctx.font = 'bold 11px sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.shadowBlur = 8;
    this.ctx.shadowColor = tierColor;
    this.ctx.fillText(`🚀 TIER ${tier} • ${shipClass.toUpperCase()}`, cx, cy + 76);
    this.ctx.shadowBlur = 0;

    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    this.ctx.font = '9px monospace';
    this.ctx.fillText(`⚡ Power: ${this.state.fleetPower || 100} • Avg Lvl: ${avgLevel}`, cx, cy + 90);
  }

}

const descriptors = Object.getOwnPropertyDescriptors(EngineSocialLeaderboardsMixin.prototype);
delete descriptors.constructor;
export const engineSocialLeaderboardsMethods = descriptors;
