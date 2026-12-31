// ============================================================================
// Starforge Prime (300, 700) — Starship Batch Mint, Incinerator & Celestial Fusion
// Mixin for PolySpace Milky Way Galaxy
// ============================================================================
import { STARSHIP_CONTRACT_ADDRESS, STARSHIP_FORGE_CONTRACT_ADDRESS, BURN_RECEIVER_ADDRESS, SUPABASE_URL } from '../../core/config.js';
import { sendDiscordAnnouncement } from '../../utils/discord.js';

const BURN_FEES_PGT = {
  Rare: 250,
  Epic: 500,
  Legendary: 1000,
  Mythic: 2500
};

const BURN_IRON_BONUS = {
  Rare: 25000,
  Epic: 60000,
  Legendary: 125000,
  Mythic: 300000
};

const FUSION_RECIPES = [
  {
    id: 'epic',
    title: '5 Rare Cores → 1 Guaranteed Epic',
    badge: 'EPIC FUSION',
    costLabel: '5× 🔷 Rare Cores',
    coreKey: 'rare',
    reqCount: 5,
    outRarity: 'Epic',
    color: '#c084fc',
    border: 'rgba(192, 132, 252, 0.55)',
    bg: 'rgba(189, 0, 255, 0.14)',
    desc: '1.20× Astro (1.80× T3+) • 1.20× Mining • +15% 3D Combat'
  },
  {
    id: 'legendary',
    title: '5 Epic Cores → 1 Guaranteed Legendary',
    badge: 'LEGENDARY FUSION',
    costLabel: '5× 🔮 Epic Cores',
    coreKey: 'epic',
    reqCount: 5,
    outRarity: 'Legendary',
    color: '#ffd700',
    border: 'rgba(255, 215, 0, 0.55)',
    bg: 'rgba(255, 215, 0, 0.12)',
    desc: '1.30× Astro (1.95× T3+) • 1.30× Mining • +20% 3D Combat'
  },
  {
    id: 'mythic',
    title: '10 Legendary Cores → 1 Guaranteed Mythic',
    badge: 'MYTHIC FUSION',
    costLabel: '10× ⚡ Legendary Cores',
    coreKey: 'legendary',
    reqCount: 10,
    outRarity: 'Mythic',
    color: '#ff4d79',
    border: 'rgba(255, 0, 85, 0.6)',
    bg: 'rgba(255, 0, 85, 0.14)',
    desc: '1.50× Astro (2.25× T3+) • 1.50× Mining • +26% 3D Combat + 2× Twin Missiles'
  },
  {
    id: 'celestial',
    title: '10 Mythic Cores → 1 Guaranteed 🌌 Celestial',
    badge: '🌌 CELESTIAL ASCENSION',
    costLabel: '10× 👑 Mythic Cores',
    coreKey: 'mythic',
    reqCount: 10,
    outRarity: 'Celestial',
    color: '#f0abfc',
    border: 'rgba(240, 171, 252, 0.8)',
    bg: 'linear-gradient(135deg, rgba(56,189,248,0.18), rgba(244,114,182,0.2), rgba(253,224,71,0.14))',
    desc: 'Score 100/100 • 1.75× Astro (2.50× T3+ & +1 Shield) • 1.75× Mining • +35% 3D & 3× Triple Missiles'
  }
];

class GalaxyStarforgeMixin {
  flyToStarforge(openModalNow = false) {
    if (this.mode !== 'galaxy') this.switchMode('galaxy');
    const sf = this.starforgeStation || { x: 300, y: 700, planetRadius: 64 };
    const ang = Math.atan2(this.ship2D.y - sf.y, this.ship2D.x - sf.x);
    this.ship2D.targetX = Math.round(sf.x + Math.cos(ang) * 148);
    this.ship2D.targetY = Math.round(sf.y + Math.sin(ang) * 148);
    this.followShip2D = true;
    if (openModalNow) {
      this.openStarforgeModal();
    } else {
      this.showToast(`🛸 Autopilot locked onto Starforge Prime (${sf.x}, ${sf.y})!`);
    }
  }

  drawStarforge2D(ctx, zoom = 1) {
    const sf = this.starforgeStation;
    if (!sf) return;
    const t = performance.now() / 1000;
    const uiScale = Math.max(0.85, 1.0 / Math.sqrt(Math.max(0.2, zoom)));

    ctx.save();

    // 1. Prismatic Celestial Shipyard Nebula Aura
    const aura = ctx.createRadialGradient(sf.x, sf.y, sf.planetRadius * 0.2, sf.x, sf.y, sf.planetRadius * 2.35);
    aura.addColorStop(0, 'rgba(240, 171, 252, 0.36)');
    aura.addColorStop(0.45, 'rgba(56, 189, 248, 0.22)');
    aura.addColorStop(0.75, 'rgba(253, 224, 71, 0.10)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(sf.x, sf.y, sf.planetRadius * 2.35, 0, Math.PI * 2);
    ctx.fill();

    // 2. Rotating Octagonal Starforge Drydock Ring & Beacons
    ctx.save();
    ctx.translate(sf.x, sf.y);
    ctx.rotate(t * 0.24);
    const ringR = sf.planetRadius * 1.48;
    ctx.strokeStyle = 'rgba(240, 171, 252, 0.78)';
    ctx.lineWidth = 2.1;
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

    const beaconColors = ['#38bdf8', '#f0abfc', '#fde047', '#00ff88'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = beaconColors[i % beaconColors.length];
      ctx.beginPath();
      ctx.arc(Math.cos(a) * ringR, Math.sin(a) * ringR, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Crystalline Prismatic-Indigo Planet Core
    ctx.save();
    ctx.translate(sf.x, sf.y);
    const pGrad = ctx.createRadialGradient(-sf.planetRadius * 0.3, -sf.planetRadius * 0.3, sf.planetRadius * 0.1, 0, 0, sf.planetRadius);
    pGrad.addColorStop(0, '#f5d0fe');
    pGrad.addColorStop(0.32, '#a855f7');
    pGrad.addColorStop(0.68, '#1e1b4b');
    pGrad.addColorStop(1, '#090d1f');
    ctx.fillStyle = pGrad;
    ctx.strokeStyle = '#f0abfc';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, sf.planetRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crossed Orbital Plasma Rings
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(0, 0, sf.planetRadius * 1.32, sf.planetRadius * 0.30, 0.32, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.48)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, sf.planetRadius * 1.22, sf.planetRadius * 0.24, -0.36, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = `bold ${Math.round(sf.planetRadius * 0.62)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🛸', 0, 1);
    ctx.restore();

    // 4. Planet Label
    ctx.fillStyle = '#f5d0fe';
    ctx.font = `900 ${Math.round(11.5 * uiScale)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('🛸 Starforge Prime', sf.x, sf.y - sf.planetRadius - 14 * uiScale);

    ctx.restore();
  }

  _showStarforgeStatus(msg, kind = 'info') {
    const el = document.getElementById('starforge-status-banner');
    if (!el) return;
    if (!msg) {
      el.style.display = 'none';
      return;
    }
    el.style.display = 'block';
    const col = kind === 'error' ? '#ff94b4' : (kind === 'success' ? '#6ee7b7' : '#e9d5ff');
    const bg = kind === 'error' ? 'rgba(255,0,85,0.16)' : (kind === 'success' ? 'rgba(0,255,136,0.14)' : 'rgba(192,132,252,0.16)');
    const brd = kind === 'error' ? 'rgba(255,0,85,0.48)' : (kind === 'success' ? 'rgba(0,255,136,0.48)' : 'rgba(240,171,252,0.48)');
    el.style.color = col;
    el.style.background = bg;
    el.style.border = `1px solid ${brd}`;
    el.innerHTML = msg;
  }

  async openStarforgeModal(tab = null) {
    if (tab) this._starforgeTab = tab;
    if (!this._starforgeTab) this._starforgeTab = 'mint';
    if (!this._starforgeMintQty) this._starforgeMintQty = 1;
    if (!this._starforgeSelectedBurnIds) this._starforgeSelectedBurnIds = new Set();
    if (!this._starforgeMixedCores) this._starforgeMixedCores = { rare: 0, epic: 0, legendary: 0, mythic: 0 };

    let modal = document.getElementById('starforge-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'starforge-modal';
      modal.style.cssText = 'position:fixed; inset:0; width:100%; height:100dvh; box-sizing:border-box; background:rgba(2,6,18,0.94); z-index:100000019; display:none; align-items:center; justify-content:center; padding:12px;';
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeStarforgeModal();
      });
      modal.innerHTML = `
        <div class="sf-modal-box" style="position:relative; box-sizing:border-box; width:100%; max-width:680px; max-height:88dvh; overflow-y:auto; overflow-x:hidden; -webkit-overflow-scrolling:touch; touch-action:pan-y; background:linear-gradient(160deg, rgba(24,10,36,0.98), rgba(6,10,24,0.98)); border:1.5px solid rgba(240,171,252,0.68); border-radius:14px; padding:16px; color:#f8fafc; box-shadow:0 0 44px rgba(240,171,252,0.26);">
          <button type="button" class="psg-modal-close" onclick="window.PolySpaceGalaxy.instance.closeStarforgeModal()" title="Close">✕</button>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px; flex-wrap:wrap; padding-right:36px;">
            <div>
              <div style="font-size:0.65rem; font-weight:900; color:#f0abfc; letter-spacing:1px; text-transform:uppercase;">🛸 STARFORGE PRIME • ON-CHAIN SHIPYARD &amp; CELESTIAL FORGE</div>
              <h3 style="margin:2px 0 0 0; font-size:1.08rem; color:#fff;">Starship Batch Mint, Incinerator &amp; Fusion Forge</h3>
              <div style="font-size:0.68rem; color:#94a3b8; margin-top:2px;">Mint <strong>1× / 5× / 10×</strong> on Polygon • Burn duplicates for <strong>Salvage Cores (+10% Overclock)</strong> • Fuse up to <strong>🌌 Celestial</strong></div>
            </div>
            <div style="display:flex; gap:6px; align-items:center;">
              <button type="button" onclick="window.PolySpaceGalaxy.instance.closeStarforgeModal(); if(window.PolyHangar && window.PolyHangar.openHangarModal) window.PolyHangar.openHangarModal();" style="background:rgba(0,240,255,0.14); border:1px solid rgba(0,240,255,0.45); color:#67e8f9; border-radius:8px; padding:4px 9px; font-size:0.74rem; font-weight:800; cursor:pointer;" title="Open Starship Hangar &amp; Combat Upgrades">🚀 Hangar</button>
              <button type="button" onclick="window.PolySpaceGalaxy.instance.refreshStarforgeData(true)" style="background:rgba(240,171,252,0.14); border:1px solid rgba(240,171,252,0.45); color:#f5d0fe; border-radius:8px; padding:4px 9px; font-size:0.75rem; font-weight:800; cursor:pointer;" title="Sync On-Chain Fleet &amp; Cores">🔄</button>
            </div>
          </div>
          <div id="starforge-status-banner" style="display:none; margin-bottom:8px; padding:7px 10px; border-radius:8px; font-size:0.74rem; font-weight:700; line-height:1.4;"></div>
          <div id="starforge-modal-body"></div>
        </div>
      `;
      document.body.appendChild(modal);
    }

    this._starforgeOpen = true;
    modal.style.display = 'flex';
    this._showStarforgeStatus('', 'info');
    this.renderStarforgeModal();
    await this.refreshStarforgeData(false);
  }

  closeStarforgeModal() {
    this._starforgeOpen = false;
    const modal = document.getElementById('starforge-modal');
    if (modal) modal.style.display = 'none';
  }

  switchStarforgeTab(tab) {
    this._starforgeTab = tab;
    this._showStarforgeStatus('', 'info');
    this.renderStarforgeModal();
  }

  setStarforgeMintQty(qty) {
    const n = Number(qty);
    this._starforgeMintQty = (n === 5 || n === 10) ? n : 1;
    this.renderStarforgeModal();
  }

  async _loadStarforgeRarityStats(forceRefresh = false) {
    const now = Date.now();
    if (!forceRefresh && this._starforgeRarityStats && (now - (this._starforgeRarityStatsAt || 0) < 60000)) {
      return;
    }
    try {
      const url = `${SUPABASE_URL}/functions/v1/starship-leaderboard${forceRefresh ? '?refresh=1' : ''}`;
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.success && data.rarityStats) {
        this._starforgeRarityStats = data.rarityStats;
        this._starforgeSupplyTotals = {
          minted: Number(data.totalMinted || 0),
          burned: Number(data.totalBurned || 0),
          active: Number(data.totalSupply || 0)
        };
        this._starforgeRarityStatsAt = Date.now();
      }
    } catch (err) {
      console.warn('[Starforge] _loadStarforgeRarityStats warning:', err);
    }
  }

  async refreshStarforgeData(showToast = false) {
    const { sb, pid } = this._getSupabaseAndPlayerId();
    try {
      const tasks = [this._loadStarforgeRarityStats(showToast)];
      if (sb && pid) {
        tasks.push(
          sb.rpc('get_starship_forge_status', { p_player_id: pid }).then(({ data, error }) => {
            if (!error && data && data.success) {
              this._starforgeStatus = data;
              if (data.balance_pgt !== undefined && data.balance_pgt !== null && window.appState) {
                window.appState.update({ balancePgt: parseFloat(Number(data.balance_pgt).toFixed(2)) });
              }
            }
          })
        );
      }
      if (window.PolyHangar && typeof window.PolyHangar.syncFleetFromChain === 'function') {
        tasks.push(window.PolyHangar.syncFleetFromChain(null, false));
      }
      await Promise.all(tasks);
      this.renderStarforgeModal();
      if (showToast) this.showToast('🔄 Starforge Prime synced with Polygon & Salvage Vault.');
    } catch (err) {
      console.warn('[Starforge] refreshStarforgeData warning:', err);
    }
  }

  _getStarforgeCores() {
    const c = (this._starforgeStatus && this._starforgeStatus.cores) || {};
    return {
      rare: Math.max(0, Number(c.rare || 0)),
      epic: Math.max(0, Number(c.epic || 0)),
      legendary: Math.max(0, Number(c.legendary || 0)),
      mythic: Math.max(0, Number(c.mythic || 0)),
      total_burned: Math.max(0, Number(c.total_burned || 0)),
      total_forged: Math.max(0, Number(c.total_forged || 0))
    };
  }

  _isShipUpgraded(ship) {
    if (!ship) return false;
    return (
      Number(ship.rapidFireLevel || 1) > 1 ||
      Number(ship.plasmaDamageLevel || 1) > 1 ||
      Number(ship.overdriveLevel || 1) > 1 ||
      Number(ship.missilePodLevel || 1) > 1 ||
      Number(ship.shipTier || 1) > 1
    );
  }

  toggleStarforgeBurnShip(tokenId) {
    const tid = Number(tokenId);
    if (!tid) return;
    if (!this._starforgeSelectedBurnIds) this._starforgeSelectedBurnIds = new Set();
    if (this._starforgeSelectedBurnIds.has(tid)) {
      this._starforgeSelectedBurnIds.delete(tid);
    } else {
      if (this._starforgeSelectedBurnIds.size >= 20) {
        this._showStarforgeStatus('⚠️ Maximum 20 Starships per batch burn transaction.', 'error');
        return;
      }
      this._starforgeSelectedBurnIds.add(tid);
    }
    this.renderStarforgeModal();
  }

  selectAllBurnableByRarity(rarityTier) {
    const fleet = (window.PolyHangar && typeof window.PolyHangar.getUserFleet === 'function') ? window.PolyHangar.getUserFleet() : [];
    const eq = (window.PolyHangar && typeof window.PolyHangar.getEquippedStarship === 'function') ? window.PolyHangar.getEquippedStarship() : null;
    const eqId = eq ? Number(eq.tokenId) : 0;
    if (!this._starforgeSelectedBurnIds) this._starforgeSelectedBurnIds = new Set();

    // Only auto-select unupgraded duplicates of that rarity so upgraded ships must always be ticked deliberately!
    const candidates = fleet.filter((s) => {
      const tid = Number(s.tokenId || 0);
      if (!tid || tid === eqId || this._isShipUpgraded(s)) return false;
      const r = window.PolyHangar.getStarshipRarity(s.dna);
      return r && r.tier === rarityTier && r.tier !== 'Celestial';
    });

    for (const s of candidates) {
      if (this._starforgeSelectedBurnIds.size >= 20) break;
      this._starforgeSelectedBurnIds.add(Number(s.tokenId));
    }
    this.renderStarforgeModal();
  }

  clearStarforgeBurnSelection() {
    this._starforgeSelectedBurnIds = new Set();
    this.renderStarforgeModal();
  }

  adjustMixedCore(tierKey, delta) {
    if (tierKey !== 'rare' && tierKey !== 'epic') return;
    if (!this._starforgeMixedCores) this._starforgeMixedCores = { rare: 0, epic: 0, legendary: 0, mythic: 0 };
    const cores = this._getStarforgeCores();
    const cur = Math.max(0, Number(this._starforgeMixedCores[tierKey] || 0));
    const totalSelected = Number(this._starforgeMixedCores.rare || 0) + Number(this._starforgeMixedCores.epic || 0);
    if (delta > 0) {
      if (totalSelected >= 5) return;
      if (cur >= (cores[tierKey] || 0)) return;
      this._starforgeMixedCores[tierKey] = cur + 1;
    } else if (delta < 0 && cur > 0) {
      this._starforgeMixedCores[tierKey] = cur - 1;
    }
    this.renderStarforgeModal();
  }

  autoFillMixedCores() {
    const cores = this._getStarforgeCores();
    const next = { rare: 0, epic: 0, legendary: 0, mythic: 0 };
    let need = 5;
    for (const k of ['rare', 'epic']) {
      const avail = Math.max(0, Number(cores[k] || 0));
      const take = Math.min(need, avail);
      next[k] = take;
      need -= take;
      if (need <= 0) break;
    }
    this._starforgeMixedCores = next;
    this.renderStarforgeModal();
  }

  equipStarforgeShip(tokenId) {
    if (!window.PolyHangar) return;
    const fleet = window.PolyHangar.getUserFleet();
    const match = fleet.find(s => Number(s.tokenId) === Number(tokenId));
    if (!match) return;
    window.PolyHangar.setEquippedStarship(match);
    this.rarityBonus = this.getShipRarityBonuses();
    const r = window.PolyHangar.getStarshipRarity(match.dna);
    const mult = window.PolyHangar.getShipEffectiveMultiplier(match);
    this._showStarforgeStatus(`🚀 Equipped <strong>${this._escapeHtml(match.name)}</strong> [${r.badge}] (${mult.toFixed(2)}× Boost)!`, 'success');
    this.renderStarforgeModal();
  }

  async executeStarforgeMint() {
    if (!window.PolyHangar || typeof window.PolyHangar.mintNewStarship !== 'function') return;
    const qty = this._starforgeMintQty || 1;

    this._showStarforgeStatus(`⏳ Confirm ${qty}× Starship Mint (${(qty * 2).toFixed(1)} POL) in your Web3 wallet...`, 'info');
    const res = await window.PolyHangar.mintNewStarship(qty, '', { skipHangarModal: true });
    if (!res) {
      this._showStarforgeStatus('Mint cancelled or could not be completed.', 'error');
      return;
    }

    const ships = Array.isArray(res.ships) ? res.ships : [];
    this._starforgeRevealedShips = ships;
    if (ships.length > 0) {
      const hasCelestial = ships.some(s => window.PolyHangar.getStarshipRarity(s.dna).tier === 'Celestial');
      const hasMythic = ships.some(s => window.PolyHangar.getStarshipRarity(s.dna).tier === 'Mythic');
      if (hasCelestial || hasMythic) {
        const st = (window.appState && window.appState.state) || {};
        const pName = st.username || 'A Pilot';
        const top = ships.find(s => window.PolyHangar.getStarshipRarity(s.dna).tier === 'Celestial') || ships.find(s => window.PolyHangar.getStarshipRarity(s.dna).tier === 'Mythic');
        const topRarity = window.PolyHangar.getStarshipRarity(top.dna);
        this.broadcastGalaxyActivity(
          'starforge',
          `${topRarity.tier === 'Celestial' ? '🌌' : '👑'} ${pName} minted a ${topRarity.badge} Starship (#${top.tokenId}) at Starforge Prime!`,
          { x: 300, y: 700 },
          topRarity.tier === 'Celestial' ? '#f0abfc' : '#ffd700'
        );
      }
      this._showStarforgeStatus(`🎉 Successfully minted <strong>${ships.length} Starship${ships.length > 1 ? 's' : ''}</strong> on Polygon!`, 'success');
    } else {
      this._showStarforgeStatus('🎉 Starship mint confirmed on Polygon!', 'success');
    }
    await this.refreshStarforgeData(false);
  }

  async executeStarforgeBurn() {
    if (this._isStarforgeBusy) return;
    const { sb, pid } = this._getSupabaseAndPlayerId();
    if (!sb || !pid) {
      this._showStarforgeStatus('⚠️ Sign in with your Web3 wallet first to burn Starships.', 'error');
      return;
    }
    if (!window.PolyHangar || !window.ethers) {
      this._showStarforgeStatus('⚠️ Web3 Hangar module unavailable.', 'error');
      return;
    }

    const fleet = window.PolyHangar.getUserFleet();
    const eq = window.PolyHangar.getEquippedStarship();
    const eqId = eq ? Number(eq.tokenId) : 0;
    const selectedIds = Array.from(this._starforgeSelectedBurnIds || []).map(Number).filter(Boolean);
    if (selectedIds.length === 0) {
      this._showStarforgeStatus('⚠️ Select at least 1 unequipped Starship to burn.', 'error');
      return;
    }
    if (selectedIds.length > 20) {
      this._showStarforgeStatus('⚠️ Select at most 20 Starships per burn transaction.', 'error');
      return;
    }

    const selectedShips = [];
    let totalFeePgt = 0;
    const upgradedShips = [];

    for (const tid of selectedIds) {
      if (tid === eqId) {
        this._showStarforgeStatus(`⚠️ Starship #${tid} is currently equipped. Equip another ship before burning it.`, 'error');
        return;
      }
      const ship = fleet.find(s => Number(s.tokenId) === tid);
      if (!ship) {
        this._showStarforgeStatus(`⚠️ Starship #${tid} was not found in your active fleet. Click 🔄 Refresh first.`, 'error');
        return;
      }
      const r = window.PolyHangar.getStarshipRarity(ship.dna);
      if (r.tier === 'Celestial') {
        this._showStarforgeStatus(`🌌 Celestial Starship #${tid} is protected and cannot be burned.`, 'error');
        return;
      }
      totalFeePgt += Number(BURN_FEES_PGT[r.tier] || 250);
      if (this._isShipUpgraded(ship)) {
        upgradedShips.push(ship);
      }
      selectedShips.push({ ship, rarity: r });
    }

    const curBal = Number((window.appState && window.appState.state && window.appState.state.balancePgt) || 0);
    if (curBal < totalFeePgt) {
      this._showStarforgeStatus(`⚠️ Insufficient on-site PGT for burn fee: need <strong>${totalFeePgt.toLocaleString()} PGT</strong> (you have ${curBal.toFixed(2)} PGT).`, 'error');
      return;
    }

    // Explicit D11 Warning for Upgraded Mods
    if (upgradedShips.length > 0) {
      const upList = upgradedShips.map(s => `#${s.tokenId} (${s.name}, Tier ${s.shipTier || 1})`).join(', ');
      const ok = window.confirm(
        `⚠️ UPGRADED COMBAT MODULES DETECTED!\n\n` +
        `The following selected Starship(s) have upgraded on-chain combat skills:\n${upList}\n\n` +
        `Upgraded combat modules DO NOT transfer and will be PERMANENTLY DESTROYED if you burn ${upgradedShips.length > 1 ? 'these ships' : 'this ship'}.\n\n` +
        `Burn ${selectedShips.length} Starship(s) for ${totalFeePgt.toLocaleString()} PGT anyway?`
      );
      if (!ok) return;
    } else if (selectedShips.length >= 2) {
      const ok = window.confirm(
        `🔥 Confirm Starship Incineration\n\n` +
        `Permanently burn ${selectedShips.length} Starships to 0x0000...dEaD and spend ${totalFeePgt.toLocaleString()} PGT to salvage ${selectedShips.length}+ Cores (10% chance per ship for 2× Overclock)?`
      );
      if (!ok) return;
    }

    this._isStarforgeBusy = true;
    try {
      const walletCtx = await window.PolyHangar.ensureHangarWeb3Signer('burn Starships');
      if (!walletCtx) {
        this._showStarforgeStatus('⚠️ On-chain Starship actions require a Web3 wallet (MetaMask Mobile Browser or Desktop Chrome).', 'error');
        return;
      }
      const { signer, userAddr } = walletCtx;

      const shipAbi = [
        "function isApprovedForAll(address owner, address operator) external view returns (bool)",
        "function setApprovalForAll(address operator, bool approved) external",
        "function transferFrom(address from, address to, uint256 tokenId) external"
      ];
      const forgeAbi = [
        "function batchBurn(uint256[] calldata tokenIds) external"
      ];

      const shipContract = new window.ethers.Contract(STARSHIP_CONTRACT_ADDRESS, shipAbi, signer);
      const isApproved = STARSHIP_FORGE_CONTRACT_ADDRESS
        ? Boolean(await shipContract.isApprovedForAll(userAddr, STARSHIP_FORGE_CONTRACT_ADDRESS))
        : false;

      let tx = null;
      if (selectedIds.length === 1 && !isApproved) {
        // Zero-approval 1-tx direct burn to 0x0000...dEaD when burning a single ship
        this._showStarforgeStatus(`⏳ Confirm burning Starship #${selectedIds[0]} to 0x...dEaD in your wallet...`, 'info');
        tx = await shipContract.transferFrom(userAddr, BURN_RECEIVER_ADDRESS, selectedIds[0]);
      } else {
        if (!isApproved) {
          this._showStarforgeStatus('⏳ Step 1/2: Approve Starforge Prime contract once in your wallet for batch burning...', 'info');
          const appTx = await shipContract.setApprovalForAll(STARSHIP_FORGE_CONTRACT_ADDRESS, true);
          this._showStarforgeStatus('⏳ Waiting for approval confirmation on Polygon...', 'info');
          await appTx.wait();
        }
        const forgeContract = new window.ethers.Contract(STARSHIP_FORGE_CONTRACT_ADDRESS, forgeAbi, signer);
        this._showStarforgeStatus(`⏳ Confirm burning ${selectedIds.length} Starships in your wallet...`, 'info');
        tx = await forgeContract.batchBurn(selectedIds);
      }

      try {
        localStorage.setItem('psg_last_starship_burn_tx', JSON.stringify({ txHash: tx.hash, playerId: pid, ts: Date.now() }));
      } catch (_) {}

      this._showStarforgeStatus('⏳ Burn broadcast! Waiting for Polygon block confirmation & verifying salvage...', 'info');
      await tx.wait();

      await this._verifyStarshipBurnTx(tx.hash, true);
    } catch (err) {
      console.error('[Starforge] executeStarforgeBurn error:', err);
      this._showStarforgeStatus(`❌ ${this._escapeHtml(err?.reason || err?.message || 'Burn transaction cancelled or failed.')}`, 'error');
    } finally {
      this._isStarforgeBusy = false;
    }
  }

  async reverifyPendingBurnTx() {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem('psg_last_starship_burn_tx') || 'null');
    } catch (_) {}
    const txHash = (saved && saved.txHash) || window.prompt('Paste Polygon Burn Transaction Hash (0x...):', '');
    if (!txHash || !/^0x[a-fA-F0-9]{64}$/.test(txHash.trim())) return;
    this._isStarforgeBusy = true;
    try {
      this._showStarforgeStatus('⏳ Verifying Starship burn transaction on Polygon...', 'info');
      await this._verifyStarshipBurnTx(txHash.trim(), false);
    } finally {
      this._isStarforgeBusy = false;
    }
  }

  async _verifyStarshipBurnTx(txHash, allowRetry = true) {
    const { sb, pid } = this._getSupabaseAndPlayerId();
    let verifyRes = null;
    let lastErrMsg = '';

    for (let attempt = 0; attempt < (allowRetry ? 3 : 1); attempt++) {
      if (attempt > 0) {
        await new Promise(r => setTimeout(r, 2400));
      }
      const { data, error } = await sb.functions.invoke('verify-starship-burn', {
        body: { txHash, playerId: pid }
      });
      if (!error && data && data.success) {
        verifyRes = data;
        break;
      }
      lastErrMsg = (data && data.error) || (error && error.message) || 'Verification failed';
      if (!/not found on Polygon yet/i.test(lastErrMsg)) break;
    }

    if (!verifyRes || !verifyRes.success) {
      this._showStarforgeStatus(
        `⚠️ On-chain burn tx (${this._escapeHtml(txHash.slice(0, 10))}...) could not be verified yet: ${this._escapeHtml(lastErrMsg)}. Click <strong>Re-Verify Burn Tx</strong> below in a few seconds.`,
        'error'
      );
      this.renderStarforgeModal();
      return;
    }

    try {
      localStorage.removeItem('psg_last_starship_burn_tx');
    } catch (_) {}

    this._starforgeSelectedBurnIds = new Set();
    if (verifyRes.new_balance !== undefined && verifyRes.new_balance !== null && window.appState) {
      window.appState.update({ balancePgt: parseFloat(Number(verifyRes.new_balance).toFixed(2)) });
      if (typeof window.appState.syncUI === 'function') window.appState.syncUI();
    }
    const ironAdded = Number(verifyRes.total_ore_bonus ?? verifyRes.total_iron_bonus ?? 0);
    if (ironAdded > 0 && window.polySpace && window.polySpace.state) {
      window.polySpace.state.iron = Math.max(0, Number(window.polySpace.state.iron || 0)) + ironAdded;
      if (typeof window.polySpace.updateUI === 'function') window.polySpace.updateUI();
    }

    this._starforgeLastBurnSummary = verifyRes;
    const ocCount = Number(verifyRes.overclocks_hit ?? verifyRes.overclock_count ?? 0);
    const burnedCnt = Array.isArray(verifyRes.results) ? verifyRes.results.length : Number(verifyRes.burned_count || 1);
    const feePaid = Number(verifyRes.total_fee_paid ?? verifyRes.total_fee_pgt ?? 0);
    if (ocCount > 0) {
      try {
        if (window.sfx && typeof window.sfx.playRelicFanfare === 'function') {
          window.sfx.playRelicFanfare();
        }
      } catch (_) {}
      if (typeof this.showToast === 'function') {
        this.showToast(`⚡ LUCKY OVERCLOCK! +${ocCount} Bonus Core${ocCount > 1 ? 's' : ''} & +${ironAdded.toLocaleString()} Iron Ore!`);
      }
      const st = (window.appState && window.appState.state) || {};
      const pName = st.username || 'A Pilot';
      this.broadcastGalaxyActivity(
        'starforge',
        `⚡ ${pName} hit ${ocCount}× LUCKY OVERCLOCK (+2 Salvage Cores) burning ${burnedCnt} Starship${burnedCnt > 1 ? 's' : ''} at Starforge Prime!`,
        { x: 300, y: 700 },
        '#fde047'
      );
    } else {
      try {
        if (window.sfx && typeof window.sfx.playSuccess === 'function') {
          window.sfx.playSuccess();
        }
      } catch (_) {}
    }

    const ironSummaryTxt = ironAdded > 0 ? ` +${ironAdded.toLocaleString()} 🪨 Iron Ore credited` : '';
    this._showStarforgeStatus(
      `🔥 Salvaged <strong>${burnedCnt} Starship${burnedCnt > 1 ? 's' : ''}</strong>!${ocCount > 0 ? ` ⚡ <strong>${ocCount}× LUCKY OVERCLOCK (+2 Cores)!</strong>` : ''}${ironSummaryTxt} (-${feePaid.toLocaleString()} PGT).`,
      'success'
    );
    await this.refreshStarforgeData(false);
  }

  async executeStarforgeFusion(forgeType) {
    if (this._isStarforgeBusy) return;
    const { sb, pid } = this._getSupabaseAndPlayerId();
    if (!sb || !pid) {
      this._showStarforgeStatus('⚠️ Sign in with your Web3 wallet first to forge Starships.', 'error');
      return;
    }
    if (!window.PolyHangar || !window.ethers) {
      this._showStarforgeStatus('⚠️ Web3 Hangar module unavailable.', 'error');
      return;
    }

    let mixedCores = null;
    if (forgeType === 'wildcard') {
      const mc = this._starforgeMixedCores || {};
      const rareCnt = Number(mc.rare || 0);
      const epicCnt = Number(mc.epic || 0);
      if (rareCnt + epicCnt !== 5) {
        this._showStarforgeStatus('⚠️ Select exactly 5 Rare/Epic Salvage Cores to forge 2× Free Random Mints.', 'error');
        return;
      }
      mixedCores = {
        rare: rareCnt,
        epic: epicCnt,
        legendary: 0,
        mythic: 0
      };
    }

    this._isStarforgeBusy = true;
    try {
      const walletCtx = await window.PolyHangar.ensureHangarWeb3Signer('claim your forged Starship');
      if (!walletCtx) {
        this._showStarforgeStatus('⚠️ On-chain Starship actions require a Web3 wallet (MetaMask Mobile Browser or Desktop Chrome).', 'error');
        return;
      }
      const { signer, userAddr } = walletCtx;

      // Pre-flight check BEFORE deducting any cores: verify PolyGameStarshipNFT ownership is linked to Starforge!
      const ownerCheckContract = new window.ethers.Contract(
        STARSHIP_CONTRACT_ADDRESS,
        ["function owner() external view returns (address)"],
        signer
      );
      const currentOwner = String(await ownerCheckContract.owner() || '').toLowerCase();
      if (!STARSHIP_FORGE_CONTRACT_ADDRESS || currentOwner !== STARSHIP_FORGE_CONTRACT_ADDRESS.toLowerCase()) {
        this._showStarforgeStatus(
          '⏳ On-chain Starforge activation pending: PolyGameStarshipNFT ownership has not been transferred to Starforge Prime yet. Zero cores were spent!',
          'error'
        );
        return;
      }

      this._showStarforgeStatus('⏳ Issuing cryptographic Starforge Voucher...', 'info');
      const { data: vData, error: vErr } = await sb.functions.invoke('issue-forge-voucher', {
        body: {
          action: 'issue',
          playerId: pid,
          forgeType,
          customName: '',
          mixedCores
        }
      });

      if (vErr || !vData || !vData.success || !vData.voucher || !vData.signature) {
        const msg = (vData && vData.error) || (vErr && vErr.message) || 'Could not issue Starforge voucher.';
        this._showStarforgeStatus(`❌ ${this._escapeHtml(msg)}`, 'error');
        return;
      }

      if (forgeType === 'wildcard') {
        this._starforgeMixedCores = { rare: 0, epic: 0, legendary: 0, mythic: 0 };
      }

      await this._claimIssuedForgeVoucher(signer, userAddr, vData.voucher, vData.signature, forgeType);
    } catch (err) {
      console.error('[Starforge] executeStarforgeFusion error:', err);
      this._showStarforgeStatus(
        `⚠️ ${this._escapeHtml(err?.reason || err?.message || 'Transaction cancelled.')} If your voucher was issued, your cores are safe — click <strong>Claim Pending Voucher</strong> below anytime!`,
        'error'
      );
      await this.refreshStarforgeData(false);
    } finally {
      this._isStarforgeBusy = false;
    }
  }

  async retryPendingForgeVoucher(nonce) {
    if (this._isStarforgeBusy) return;
    const { sb, pid } = this._getSupabaseAndPlayerId();
    if (!sb || !pid || !window.PolyHangar || !window.ethers) return;

    this._isStarforgeBusy = true;
    try {
      const walletCtx = await window.PolyHangar.ensureHangarWeb3Signer('claim pending Starforge voucher');
      if (!walletCtx) {
        this._showStarforgeStatus('⚠️ On-chain Starship actions require a Web3 wallet (MetaMask Mobile Browser or Desktop Chrome).', 'error');
        return;
      }
      const { signer, userAddr } = walletCtx;

      this._showStarforgeStatus(`⏳ Re-signing Voucher #${nonce} (zero cores charged)...`, 'info');
      const { data: vData, error: vErr } = await sb.functions.invoke('issue-forge-voucher', {
        body: {
          action: 'retry',
          playerId: pid,
          nonce: Number(nonce)
        }
      });

      if (vErr || !vData || !vData.success || !vData.voucher || !vData.signature) {
        const msg = (vData && vData.error) || (vErr && vErr.message) || 'Could not re-sign voucher.';
        this._showStarforgeStatus(`❌ ${this._escapeHtml(msg)}`, 'error');
        await this.refreshStarforgeData(false);
        return;
      }

      await this._claimIssuedForgeVoucher(signer, userAddr, vData.voucher, vData.signature, vData.forgeType || 'fusion');
    } catch (err) {
      console.error('[Starforge] retryPendingForgeVoucher error:', err);
      this._showStarforgeStatus(`⚠️ ${this._escapeHtml(err?.reason || err?.message || 'Claim cancelled.')}`, 'error');
    } finally {
      this._isStarforgeBusy = false;
    }
  }

  async _claimIssuedForgeVoucher(signer, userAddr, v, signature, forgeType) {
    const { sb, pid } = this._getSupabaseAndPlayerId();
    const forgeAbi = [
      "function claimVoucher(tuple(uint256 nonce, uint256 targetDna, uint256 quantity, uint8 reasonCode, uint256 deadline, string customName) v, bytes signature) external returns (uint256[] memory tokenIds)"
    ];
    const shipAbi = [
      "function getStarshipStats(uint256 tokenId) external view returns (tuple(uint256 dna, uint8 rapidFireLevel, uint8 plasmaDamageLevel, uint8 overdriveLevel, uint8 missilePodLevel, uint8 shipTier, uint256 mintedAt, string name))",
      "event StarshipMinted(address indexed owner, uint256 indexed tokenId, uint256 dna, uint256 tier, string name)",
      "event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)"
    ];

    const forgeContract = new window.ethers.Contract(STARSHIP_FORGE_CONTRACT_ADDRESS, forgeAbi, signer);
    const shipContract = new window.ethers.Contract(STARSHIP_CONTRACT_ADDRESS, shipAbi, signer);

    this._showStarforgeStatus('⏳ Confirm on-chain Starship Forging in your Web3 wallet (gas only — 0 POL mint fee!)...', 'info');
    const voucherTuple = [
      BigInt(v.nonce),
      BigInt(v.targetDna || 0),
      BigInt(v.quantity || 1),
      Number(v.reasonCode || 1),
      BigInt(v.deadline),
      String(v.customName || '')
    ];
    const tx = await forgeContract.claimVoucher(voucherTuple, signature);
    this._showStarforgeStatus('⏳ Forging on Polygon blockchain! Waiting for block confirmation...', 'info');
    const receipt = await tx.wait();

    const forgedShips = await window.PolyHangar.extractMintedShipsFromReceipt(receipt, shipContract);
    const mintedIds = forgedShips.map(s => Number(s.tokenId)).filter(Boolean);

    if (sb && pid) {
      await sb.rpc('mark_starship_forge_voucher_claimed', {
        p_player_id: pid,
        p_nonce: Number(v.nonce),
        p_tx_hash: tx.hash,
        p_token_ids: mintedIds
      });
    }

    await window.PolyHangar.syncFleetFromChain(userAddr, false);
    this._starforgeRevealedShips = forgedShips;

    if (forgedShips.length > 0) {
      const st = (window.appState && window.appState.state) || {};
      const pilotName = st.username || `${userAddr.slice(0, 6)}...${userAddr.slice(-4)}`;
      for (const fs of forgedShips) {
        const fr = window.PolyHangar.getStarshipRarity(fs.dna);
        if (fr.tier === 'Celestial' || fr.tier === 'Mythic') {
          this.broadcastGalaxyActivity(
            'starforge',
            `${fr.tier === 'Celestial' ? '🌌' : '👑'} ${pilotName} FORGED a ${fr.badge} Starship (${fs.name} #${fs.tokenId}) at Starforge Prime!`,
            { x: 300, y: 700 },
            fr.tier === 'Celestial' ? '#f0abfc' : '#ffd700'
          );
          if (typeof sendDiscordAnnouncement === 'function') {
            sendDiscordAnnouncement({
              title: fr.tier === 'Celestial' ? '🌌 CELESTIAL STARSHIP FORGED!' : '👑 MYTHIC STARSHIP FORGED!',
              description: `**${pilotName}** forged a **${fr.badge}** Starship (**${fs.name}**, Score ${fr.score}/100, DNA #${fs.dna}) at **Starforge Prime**!`,
              color: fr.tier === 'Celestial' ? 0xf0abfc : 0xff0055,
              fields: [
                { name: '🛸 Starship', value: `${fs.name} (#${fs.tokenId})`, inline: true },
                { name: '⚛️ Forge Recipe', value: forgeType === 'wildcard' ? '2× Wildcard Mint' : `${fr.tier} Ascension`, inline: true }
              ]
            }).catch(() => {});
          }
        }
      }
      if (window.sfx && typeof window.sfx.playRelicFanfare === 'function') {
        window.sfx.playRelicFanfare();
      }
      this._showStarforgeStatus(
        `🎉 Forged <strong>${forgedShips.map(s => `${this._escapeHtml(s.name)} [${window.PolyHangar.getStarshipRarity(s.dna).badge}]`).join(', ')}</strong> on Polygon!`,
        'success'
      );
    } else {
      this._showStarforgeStatus('🎉 Starforge voucher claimed on Polygon!', 'success');
    }

    await this.refreshStarforgeData(false);
  }

  _getStarforgeShipThumbUrl(dna, width = 64, height = 44, scale = 0.38) {
    const d = Number(dna || 0);
    if (!d || !window.PolyHangar || typeof window.PolyHangar.renderProceduralShip !== 'function') {
      return '';
    }
    if (!this._starforgeThumbCache) this._starforgeThumbCache = new Map();
    const key = `${d}:${width}x${height}:${scale}`;
    if (this._starforgeThumbCache.has(key)) {
      return this._starforgeThumbCache.get(key);
    }
    try {
      if (!this._starforgeThumbCanvas) {
        this._starforgeThumbCanvas = document.createElement('canvas');
      }
      const cv = this._starforgeThumbCanvas;
      if (cv.width !== width) cv.width = width;
      if (cv.height !== height) cv.height = height;
      const ctx = cv.getContext('2d');
      if (!ctx) return '';
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#030712';
      ctx.fillRect(0, 0, width, height);
      window.PolyHangar.renderProceduralShip(ctx, width / 2, height / 2, d, scale, 0, 18, false);
      const url = cv.toDataURL('image/png');
      this._starforgeThumbCache.set(key, url);
      return url;
    } catch (_) {
      return '';
    }
  }

  _paintStarforgeShipCanvases() {
    // No-op: thumbnails are rendered via cached <img> data URLs to prevent iOS WebKit canvas OOM.
  }

  _renderLastBurnSummaryHtml() {
    const summary = this._starforgeLastBurnSummary;
    if (!summary || typeof summary !== 'object') return '';

    const results = Array.isArray(summary.results) ? summary.results : [];
    const ocCount = Number(summary.overclocks_hit ?? summary.overclock_count ?? results.filter(r => r && r.overclocked).length ?? 0);
    const totalCores = results.length > 0
      ? results.reduce((sum, r) => sum + Number((r && r.cores_awarded) || 1), 0)
      : Number(summary.burned_count || 1) + ocCount;
    const ironAdded = Number(summary.total_ore_bonus ?? summary.total_iron_bonus ?? 0);
    const feePaid = Number(summary.total_fee_paid ?? summary.total_fee_pgt ?? 0);
    const isOverclock = ocCount > 0;

    const cardStyle = isOverclock
      ? 'background:linear-gradient(135deg, rgba(253,224,71,0.22), rgba(245,158,11,0.16), rgba(240,171,252,0.14)); border:1.5px solid #fde047; box-shadow:0 0 24px rgba(253,224,71,0.34);'
      : 'background:linear-gradient(135deg, rgba(255,0,85,0.10), rgba(15,23,42,0.88)); border:1px solid rgba(255,77,121,0.45);';

    const titleHtml = isOverclock
      ? `<span style="font-size:0.8rem; font-weight:900; color:#fde047; letter-spacing:0.4px;">⚡ LUCKY OVERCLOCK TRIGGERED! (${ocCount}×)</span>`
      : `<span style="font-size:0.76rem; font-weight:900; color:#fda4af; letter-spacing:0.4px;">🔥 SALVAGE COMPLETE — ${results.length || 1} Starship${(results.length || 1) > 1 ? 's' : ''}</span>`;

    const pillsHtml = results.length > 0 ? `
      <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:7px;">
        ${results.map(r => {
          const tid = Number(r?.token_id || 0);
          const rar = this._escapeHtml(String(r?.rarity || 'Rare'));
          const hit = Boolean(r?.overclocked);
          const ore = Number(r?.ore_bonus || 0);
          if (hit) {
            return `<span style="font-size:0.68rem; font-weight:900; padding:3px 8px; border-radius:6px; background:rgba(253,224,71,0.22); border:1px solid #fde047; color:#fef08a; box-shadow:0 0 10px rgba(253,224,71,0.28);">⚡ OVERCLOCK #${tid} • ${rar} • +2 CORES${ore > 0 ? ` +${ore.toLocaleString()} 🪨` : ''}</span>`;
          }
          return `<span style="font-size:0.67rem; font-weight:700; padding:3px 8px; border-radius:6px; background:rgba(0,0,0,0.42); border:1px solid rgba(255,255,255,0.14); color:#cbd5e1;">#${tid} • ${rar} • +1 Core</span>`;
        }).join('')}
      </div>
    ` : '';

    return `
      <div style="${cardStyle} border-radius:10px; padding:10px; margin-bottom:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          ${titleHtml}
          <button type="button" onclick="window.PolySpaceGalaxy.instance._starforgeLastBurnSummary=null; window.PolySpaceGalaxy.instance.renderStarforgeModal();" style="background:none; border:none; color:#cbd5e1; font-size:0.75rem; cursor:pointer; flex-shrink:0;">✕ Dismiss</button>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:5px; font-size:0.72rem; font-family:monospace;">
          <span style="color:#6ee7b7; font-weight:900;">+${totalCores} Core${totalCores > 1 ? 's' : ''}</span>
          ${ironAdded > 0 ? `<span style="color:#fef08a; font-weight:900;">+${ironAdded.toLocaleString()} 🪨 Iron</span>` : ''}
          <span style="color:#fda4af; font-weight:800;">-${feePaid.toLocaleString()} PGT</span>
        </div>
        ${pillsHtml}
      </div>
    `;
  }

  _renderRevealedShipsBannerHtml() {
    const ships = Array.isArray(this._starforgeRevealedShips) ? this._starforgeRevealedShips : [];
    if (ships.length === 0 || !window.PolyHangar) return '';
    const eq = window.PolyHangar.getEquippedStarship();
    const eqId = eq ? Number(eq.tokenId) : 0;

    return `
      <div style="background:linear-gradient(135deg, rgba(56,189,248,0.12), rgba(240,171,252,0.14)); border:1px solid rgba(240,171,252,0.55); border-radius:10px; padding:10px; margin-bottom:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:7px;">
          <span style="font-size:0.74rem; font-weight:900; color:#f5d0fe; letter-spacing:0.5px;">✨ NEWLY FORGED ON POLYGON (${ships.length})</span>
          <button type="button" onclick="window.PolySpaceGalaxy.instance._starforgeRevealedShips=null; window.PolySpaceGalaxy.instance.renderStarforgeModal();" style="background:none; border:none; color:#94a3b8; font-size:0.75rem; cursor:pointer;">✕ Dismiss</button>
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:8px;">
          ${ships.map(s => {
            const r = window.PolyHangar.getStarshipRarity(s.dna);
            const mult = window.PolyHangar.getShipEffectiveMultiplier(s);
            const isEq = Number(s.tokenId) === eqId;
            const thumbUrl = this._getStarforgeShipThumbUrl(s.dna, 110, 76, 0.62);
            const thumbHtml = thumbUrl
              ? `<img src="${thumbUrl}" width="110" height="76" alt="" style="border-radius:6px; border:1px solid rgba(255,255,255,0.08); background:#030712; object-fit:contain;" />`
              : `<div style="width:110px; height:76px; border-radius:6px; border:1px solid rgba(255,255,255,0.08); background:#030712; display:flex; align-items:center; justify-content:center; font-size:1.6rem;">🛸</div>`;
            return `
              <div style="background:rgba(3,7,18,0.85); border:1px solid ${r.border}; border-radius:9px; padding:8px; display:flex; flex-direction:column; align-items:center; gap:5px;">
                ${thumbHtml}
                <div style="font-size:0.76rem; font-weight:900; color:#fff; text-align:center;">${this._escapeHtml(s.name || `Starship #${s.tokenId}`)}</div>
                <div style="display:flex; gap:4px; align-items:center; flex-wrap:wrap; justify-content:center;">
                  <span style="font-size:0.62rem; font-weight:900; padding:1px 5px; border-radius:4px; background:${r.bg}; color:${r.color}; border:1px solid ${r.border};">${r.badge} (${r.score})</span>
                  <span style="font-size:0.65rem; font-weight:900; color:#fde047; font-family:monospace;">⚡ ${mult.toFixed(2)}×</span>
                </div>
                <button type="button" onclick="window.PolySpaceGalaxy.instance.equipStarforgeShip(${Number(s.tokenId)})" style="width:100%; padding:4px 8px; border-radius:6px; font-size:0.7rem; font-weight:800; cursor:pointer; border:${isEq ? '1px solid #00ff88' : 'none'}; background:${isEq ? 'rgba(0,255,136,0.18)' : 'linear-gradient(135deg,#00f0ff,#00ff88)'}; color:${isEq ? '#00ff88' : '#000'};">
                  ${isEq ? '✅ Equipped' : '🚀 Equip Ship'}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  renderStarforgeModal() {
    const body = document.getElementById('starforge-modal-body');
    if (!body) return;

    const tab = this._starforgeTab || 'mint';
    const cores = this._getStarforgeCores();
    const balPgt = Number((window.appState && window.appState.state && window.appState.state.balancePgt) || 0);
    const ps = (window.polySpace && window.polySpace.state) || {};
    const ironHave = Math.floor(Number(ps.iron || 0));
    const fleet = (window.PolyHangar && typeof window.PolyHangar.getUserFleet === 'function') ? window.PolyHangar.getUserFleet() : [];
    const eq = (window.PolyHangar && typeof window.PolyHangar.getEquippedStarship === 'function') ? window.PolyHangar.getEquippedStarship() : null;
    const eqId = eq ? Number(eq.tokenId) : 0;

    const vouchers = (this._starforgeStatus && Array.isArray(this._starforgeStatus.vouchers)) ? this._starforgeStatus.vouchers : [];
    const pendingVouchers = vouchers.filter(v => v && v.status === 'issued');

    const fleetCounts = { Rare: 0, Epic: 0, Legendary: 0, Mythic: 0, Celestial: 0 };
    if (window.PolyHangar && typeof window.PolyHangar.getStarshipRarity === 'function') {
      fleet.forEach(s => {
        const r = window.PolyHangar.getStarshipRarity(s.dna);
        if (r && r.tier && fleetCounts[r.tier] !== undefined) {
          fleetCounts[r.tier] += 1;
        }
      });
    }

    const coreSummaryBar = `
      <div style="background:rgba(0,0,0,0.45); border:1px solid rgba(240,171,252,0.26); border-radius:9px; padding:8px; margin-bottom:10px; text-align:center; font-size:0.72rem;">
        <div class="sf-summary-grid" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(90px, 1fr)); gap:6px; padding-bottom:7px; margin-bottom:7px; border-bottom:1px solid rgba(255,255,255,0.08);">
          <div><div style="color:#94a3b8; font-size:0.6rem; font-weight:800;">🔷 RARE SHIPS</div><strong style="color:#38bdf8; font-family:monospace; font-size:0.88rem;">${fleetCounts.Rare}</strong></div>
          <div><div style="color:#94a3b8; font-size:0.6rem; font-weight:800;">🔮 EPIC SHIPS</div><strong style="color:#c084fc; font-family:monospace; font-size:0.88rem;">${fleetCounts.Epic}</strong></div>
          <div><div style="color:#94a3b8; font-size:0.6rem; font-weight:800;">⚡ LEGEND SHIPS</div><strong style="color:#ffd700; font-family:monospace; font-size:0.88rem;">${fleetCounts.Legendary}</strong></div>
          <div><div style="color:#94a3b8; font-size:0.6rem; font-weight:800;">👑 MYTHIC SHIPS</div><strong style="color:#ff4d79; font-family:monospace; font-size:0.88rem;">${fleetCounts.Mythic}</strong></div>
          <div><div style="color:#94a3b8; font-size:0.6rem; font-weight:800;">🌌 CELESTIAL</div><strong style="color:#f0abfc; font-family:monospace; font-size:0.88rem;">${fleetCounts.Celestial}</strong></div>
          <div><div style="color:#94a3b8; font-size:0.6rem; font-weight:800;">🛸 TOTAL SHIPS</div><strong style="color:#ffffff; font-family:monospace; font-size:0.88rem;">${fleet.length}</strong></div>
        </div>
        <div class="sf-summary-grid" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(96px, 1fr)); gap:6px;">
          <div><div style="color:#94a3b8; font-size:0.62rem; font-weight:800;">🔷 RARE CORES</div><strong style="color:#38bdf8; font-family:monospace; font-size:0.88rem;">${cores.rare}</strong></div>
          <div><div style="color:#94a3b8; font-size:0.62rem; font-weight:800;">🔮 EPIC CORES</div><strong style="color:#c084fc; font-family:monospace; font-size:0.88rem;">${cores.epic}</strong></div>
          <div><div style="color:#94a3b8; font-size:0.62rem; font-weight:800;">⚡ LEGEND CORES</div><strong style="color:#ffd700; font-family:monospace; font-size:0.88rem;">${cores.legendary}</strong></div>
          <div><div style="color:#94a3b8; font-size:0.62rem; font-weight:800;">👑 MYTHIC CORES</div><strong style="color:#ff4d79; font-family:monospace; font-size:0.88rem;">${cores.mythic}</strong></div>
          <div><div style="color:#94a3b8; font-size:0.62rem; font-weight:800;">🪙 ON-SITE PGT</div><strong style="color:#00ff88; font-family:monospace; font-size:0.85rem;">${balPgt.toLocaleString(undefined, { maximumFractionDigits: 0 })}</strong></div>
          <div><div style="color:#94a3b8; font-size:0.62rem; font-weight:800;">🪨 IRON ORE</div><strong style="color:#cbd5e1; font-family:monospace; font-size:0.85rem;">${ironHave.toLocaleString()}</strong></div>
        </div>
      </div>
    `;

    const tabBtn = (id, label, badgeCnt = 0) => {
      const active = tab === id;
      const badgeHtml = badgeCnt > 0
        ? ` <span style="background:#f43f5e; color:#fff; border-radius:99px; padding:0 5px; font-size:0.62rem; font-weight:900;">${badgeCnt}</span>`
        : '';
      return `<button type="button" onclick="window.PolySpaceGalaxy.instance.switchStarforgeTab('${id}')" style="flex:1; padding:7px 8px; border-radius:8px; font-size:0.75rem; font-weight:900; cursor:pointer; border:1px solid ${active ? '#f0abfc' : 'rgba(255,255,255,0.15)'}; background:${active ? 'rgba(240,171,252,0.22)' : 'rgba(15,23,42,0.75)'}; color:${active ? '#fff' : '#94a3b8'};">${label}${badgeHtml}</button>`;
    };

    const tabsHtml = `
      <div class="sf-tabs-row" style="display:flex; gap:6px; margin-bottom:10px;">
        ${tabBtn('mint', '🚀 Mint (1×/5×/10×)')}
        ${tabBtn('burn', `🔥 Incinerator (${fleet.length})`)}
        ${tabBtn('fusion', '⚛️ Fusion Forge', pendingVouchers.length)}
      </div>
    `;

    let tabContentHtml = '';

    if (tab === 'mint') {
      const qty = this._starforgeMintQty || 1;
      tabContentHtml = `
        <div style="background:rgba(15,23,42,0.72); border:1px solid rgba(56,189,248,0.32); border-radius:10px; padding:12px; margin-bottom:10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
            <div>
              <div style="font-size:0.84rem; font-weight:900; color:#fff;">🚀 On-Chain Polygon Starship Mint</div>
              <div style="font-size:0.7rem; color:#94a3b8;">100% permanent ERC-721 NFT • 2.0 POL per Starship • Instant 6-layer procedural DNA</div>
            </div>
            <div style="display:inline-flex; gap:4px; background:rgba(0,0,0,0.45); border:1px solid rgba(0,240,255,0.35); border-radius:8px; padding:3px;">
              ${[1, 5, 10].map(q => `
                <button type="button" onclick="window.PolySpaceGalaxy.instance.setStarforgeMintQty(${q})" style="padding:5px 10px; border-radius:6px; border:none; cursor:pointer; font-size:0.74rem; font-weight:900; background:${qty === q ? 'linear-gradient(135deg,#00f0ff,#00ff88)' : 'transparent'}; color:${qty === q ? '#000' : '#cbd5e1'};">${q}× (${q * 2} POL)</button>
              `).join('')}
            </div>
          </div>

          <div style="display:flex; gap:8px; margin-bottom:10px;">
            <button type="button" onclick="window.PolySpaceGalaxy.instance.executeStarforgeMint()" style="width:100%; padding:10px 16px; border-radius:8px; border:none; cursor:pointer; font-size:0.84rem; font-weight:900; background:linear-gradient(135deg,#00f0ff,#00ff88); color:#000; box-shadow:0 0 16px rgba(0,240,255,0.35);">
              🚀 Mint ${qty}× Starship${qty > 1 ? 's' : ''} (${(qty * 2).toFixed(1)} POL)
            </button>
          </div>

          ${(() => {
            const rs = this._starforgeRarityStats || null;
            const tot = this._starforgeSupplyTotals || null;
            const tiers = [
              { key: 'Rare', label: '🔷 Rare (51.34%)', color: '#38bdf8', bg: 'rgba(56,189,248,0.08)', border: 'rgba(56,189,248,0.22)', pad: '5px 8px' },
              { key: 'Epic', label: '🔮 Epic (31.74%)', color: '#c084fc', bg: 'rgba(189,0,255,0.09)', border: 'rgba(189,0,255,0.26)', pad: '5px 8px' },
              { key: 'Legendary', label: '⚡ Legendary (15.15%)', color: '#ffd700', bg: 'rgba(255,215,0,0.09)', border: 'rgba(255,215,0,0.28)', pad: '5px 8px' },
              { key: 'Mythic', label: '👑 Mythic (1.73%)', color: '#ff4d79', bg: 'rgba(255,0,85,0.10)', border: 'rgba(255,0,85,0.32)', pad: '5px 8px' },
              { key: 'Celestial', label: '🌌 Celestial (0.042%)', color: '#f5d0fe', bg: 'linear-gradient(135deg,rgba(56,189,248,0.16),rgba(244,114,182,0.18),rgba(253,224,71,0.12))', border: 'rgba(240,171,252,0.6)', pad: '6px 8px' }
            ];
            const totalHeader = tot
              ? `<span style="color:#94a3b8; font-weight:700; text-transform:none; letter-spacing:0;">Total Minted: <strong style="color:#fff;">${tot.minted.toLocaleString()}</strong> &bull; 🔥 Burned: <strong style="color:#fda4af;">${tot.burned.toLocaleString()}</strong></span>`
              : '';
            return `
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; font-size:0.68rem; font-weight:800; color:#f0abfc; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:6px;">
                <span>📊 Official Mint Odds &amp; Live Fleet Supply</span>
                ${totalHeader}
              </div>
              <div style="display:flex; flex-direction:column; gap:5px; font-size:0.71rem;">
                ${tiers.map(t => {
                  const st = rs && rs[t.key];
                  const rightHtml = st
                    ? `<span style="color:#cbd5e1; font-family:monospace; font-size:0.69rem;">🚀 Minted: <strong style="color:#fff;">${Number(st.minted || 0).toLocaleString()}</strong> &bull; 🔥 Burned: <strong style="color:#fda4af;">${Number(st.burned || 0).toLocaleString()}</strong></span>`
                    : `<span style="color:#64748b; font-size:0.67rem;">Loading...</span>`;
                  return `
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; padding:${t.pad}; border-radius:6px; background:${t.bg}; border:1px solid ${t.border};">
                      <span style="color:${t.color}; font-weight:${t.key === 'Celestial' ? '900' : '800'};">${t.label}</span>
                      ${rightHtml}
                    </div>
                  `;
                }).join('')}
              </div>
            `;
          })()}
        </div>
      `;
    } else if (tab === 'burn') {
      const selectedIds = this._starforgeSelectedBurnIds || new Set();
      let totalFee = 0;
      let totalIron = 0;
      let upgradedSelectedCount = 0;

      fleet.forEach(s => {
        const tid = Number(s.tokenId || 0);
        if (selectedIds.has(tid) && window.PolyHangar) {
          const r = window.PolyHangar.getStarshipRarity(s.dna);
          totalFee += Number(BURN_FEES_PGT[r.tier] || 250);
          totalIron += Number(BURN_IRON_BONUS[r.tier] || 50);
          if (this._isShipUpgraded(s)) upgradedSelectedCount++;
        }
      });

      let hasPendingLocalBurn = false;
      try {
        hasPendingLocalBurn = Boolean(localStorage.getItem('psg_last_starship_burn_tx'));
      } catch (_) {}

      tabContentHtml = `
        <div style="background:rgba(255,0,85,0.08); border:1px solid rgba(255,77,121,0.32); border-radius:10px; padding:10px; margin-bottom:10px; font-size:0.72rem; line-height:1.45;">
          <div style="font-weight:900; color:#fda4af; margin-bottom:3px;">🔥 Starship Incinerator &amp; 10% Lucky Overclock</div>
          <div style="color:#cbd5e1;">
            Burn duplicate Starships permanently to <code style="color:#f5d0fe;">0x0000...dEaD</code> to extract <strong>1 Salvage Core</strong> of matching rarity. <strong style="color:#fde047;">⚡ 10% Lucky Overclock:</strong> awards <strong>+2 Cores + bonus 🪨 Iron Ore!</strong><br/>
            <span style="color:#fde047;">PGT Burn Fees (Overclock Iron):</span> Rare <strong>250 PGT</strong> (⚡+25k 🪨) • Epic <strong>500 PGT</strong> (⚡+60k 🪨) • Legendary <strong>1,000 PGT</strong> (⚡+125k 🪨) • Mythic <strong>2,500 PGT</strong> (⚡+300k 🪨).
          </div>
          <div style="display:flex; gap:5px; flex-wrap:wrap; margin-top:7px;">
            <button type="button" onclick="window.PolySpaceGalaxy.instance.selectAllBurnableByRarity('Rare')" style="padding:3px 8px; border-radius:6px; font-size:0.68rem; font-weight:800; cursor:pointer; background:rgba(56,189,248,0.14); border:1px solid rgba(56,189,248,0.4); color:#7dd3fc;">+ All Base Rare</button>
            <button type="button" onclick="window.PolySpaceGalaxy.instance.selectAllBurnableByRarity('Epic')" style="padding:3px 8px; border-radius:6px; font-size:0.68rem; font-weight:800; cursor:pointer; background:rgba(192,132,252,0.14); border:1px solid rgba(192,132,252,0.4); color:#d8b4fe;">+ All Base Epic</button>
            <button type="button" onclick="window.PolySpaceGalaxy.instance.selectAllBurnableByRarity('Legendary')" style="padding:3px 8px; border-radius:6px; font-size:0.68rem; font-weight:800; cursor:pointer; background:rgba(255,215,0,0.14); border:1px solid rgba(255,215,0,0.4); color:#fde047;">+ All Base Legendary</button>
            ${selectedIds.size > 0 ? `<button type="button" onclick="window.PolySpaceGalaxy.instance.clearStarforgeBurnSelection()" style="padding:3px 8px; border-radius:6px; font-size:0.68rem; font-weight:800; cursor:pointer; background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.22); color:#cbd5e1;">✕ Clear (${selectedIds.size})</button>` : ''}
            ${hasPendingLocalBurn ? `<button type="button" onclick="window.PolySpaceGalaxy.instance.reverifyPendingBurnTx()" style="padding:3px 8px; border-radius:6px; font-size:0.68rem; font-weight:800; cursor:pointer; background:rgba(245,158,11,0.2); border:1px solid #f59e0b; color:#fde047;">🔄 Re-Verify Last Burn Tx</button>` : ''}
          </div>
        </div>

        ${fleet.length === 0 ? `
          <div style="text-align:center; padding:22px 12px; background:rgba(15,23,42,0.6); border:1px dashed rgba(255,255,255,0.15); border-radius:10px; font-size:0.78rem; color:#94a3b8;">
            No Starships found in your fleet yet. Switch to the <strong>🚀 Mint</strong> tab or click <strong>🔄</strong> to sync from Polygon!
          </div>
        ` : `
          <div style="max-height:290px; overflow-y:auto; display:flex; flex-direction:column; gap:6px; margin-bottom:10px; padding-right:2px;">
            ${fleet.map(s => {
              const tid = Number(s.tokenId || 0);
              const r = window.PolyHangar.getStarshipRarity(s.dna);
              const isEq = tid === eqId;
              const isCel = r.tier === 'Celestial';
              const locked = isEq || isCel;
              const isSel = !locked && selectedIds.has(tid);
              const isUpg = this._isShipUpgraded(s);
              const totalLvl = Number(s.rapidFireLevel || 1) + Number(s.plasmaDamageLevel || 1) + Number(s.overdriveLevel || 1) + Number(s.missilePodLevel || 1);
              const fee = BURN_FEES_PGT[r.tier] || 250;
              const iron = BURN_IRON_BONUS[r.tier] || 50;

              const thumbUrl = this._getStarforgeShipThumbUrl(s.dna, 64, 44, 0.38);
              const thumbHtml = thumbUrl
                ? `<img src="${thumbUrl}" width="64" height="44" alt="" style="border-radius:5px; border:1px solid rgba(255,255,255,0.1); background:#030712; object-fit:contain; flex-shrink:0;" />`
                : `<div style="width:64px; height:44px; border-radius:5px; border:1px solid rgba(255,255,255,0.1); background:#030712; display:flex; align-items:center; justify-content:center; font-size:1.1rem; flex-shrink:0;">🛸</div>`;

              return `
                <div onclick="${locked ? '' : `window.PolySpaceGalaxy.instance.toggleStarforgeBurnShip(${tid})`}" style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:7px 10px; border-radius:9px; cursor:${locked ? 'not-allowed' : 'pointer'}; opacity:${locked ? '0.62' : '1'}; background:${isSel ? 'rgba(255,0,85,0.18)' : 'rgba(15,23,42,0.78)'}; border:1px solid ${isSel ? '#ff4d79' : (isUpg ? 'rgba(245,158,11,0.45)' : 'rgba(255,255,255,0.1)')};">
                  <div style="display:flex; align-items:center; gap:8px; min-width:0;">
                    <input type="checkbox" ${isSel ? 'checked' : ''} ${locked ? 'disabled' : ''} onclick="event.stopPropagation(); window.PolySpaceGalaxy.instance.toggleStarforgeBurnShip(${tid});" style="width:16px; height:16px; accent-color:#ff0055; cursor:${locked ? 'not-allowed' : 'pointer'}; flex-shrink:0;" />
                    ${thumbHtml}
                    <div style="min-width:0;">
                      <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                        <span style="font-size:0.78rem; font-weight:800; color:#fff;">${this._escapeHtml(s.name || `Starship #${tid}`)}</span>
                        <span style="font-size:0.62rem; font-weight:900; padding:1px 5px; border-radius:4px; background:${r.bg}; color:${r.color}; border:1px solid ${r.border};">${r.badge}</span>
                        ${isUpg ? `<span style="font-size:0.62rem; font-weight:900; padding:1px 5px; border-radius:4px; background:rgba(245,158,11,0.22); color:#fde047; border:1px solid #f59e0b;" title="Warning: Upgraded skills do NOT transfer if burned!">⚠️ MODS LV ${totalLvl}/20</span>` : ''}
                      </div>
                      <div style="font-size:0.66rem; color:#94a3b8; font-family:monospace;">Token #${tid} • DNA #${s.dna} • Score ${r.score}/100</div>
                    </div>
                  </div>
                  <div style="text-align:right; flex-shrink:0; font-size:0.7rem;">
                    ${isEq
                      ? `<span style="color:#00ff88; font-weight:900;">🚀 EQUIPPED</span>`
                      : (isCel
                        ? `<span style="color:#f0abfc; font-weight:900;">🌌 PROTECTED</span>`
                        : `<div style="color:#fda4af; font-weight:900;">-${fee.toLocaleString()} PGT</div><div style="color:#6ee7b7; font-size:0.64rem;">+1 Core • <span style="color:#fde047;">⚡10%: +2 &amp; +${Math.round(iron / 1000)}k 🪨</span></div>`)}
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; background:rgba(0,0,0,0.5); border:1px solid rgba(255,77,121,0.35); border-radius:10px; padding:10px;">
            <div style="font-size:0.73rem;">
              <div>Selected: <strong style="color:#fff;">${selectedIds.size} / 20</strong> Starship(s) • Fee: <strong style="color:${balPgt >= totalFee ? '#fde047' : '#ff4d79'};">${totalFee.toLocaleString()} PGT</strong></div>
              <div style="font-size:0.66rem; color:#94a3b8;">Yields: <strong style="color:#6ee7b7;">${selectedIds.size}–${selectedIds.size * 2} Cores</strong> • <strong style="color:#fde047;">⚡ 10% Overclock per ship for +2 Cores &amp; Iron</strong>${upgradedSelectedCount > 0 ? ` • <strong style="color:#fbbf24;">⚠️ ${upgradedSelectedCount} upgraded ship(s) selected!</strong>` : ''}</div>
            </div>
            <button type="button" ${selectedIds.size === 0 || balPgt < totalFee ? 'disabled' : ''} onclick="window.PolySpaceGalaxy.instance.executeStarforgeBurn()" style="padding:8px 16px; border-radius:8px; border:none; cursor:${selectedIds.size === 0 || balPgt < totalFee ? 'not-allowed' : 'pointer'}; opacity:${selectedIds.size === 0 || balPgt < totalFee ? '0.45' : '1'}; font-size:0.78rem; font-weight:900; background:linear-gradient(135deg,#ff0055,#e11d48); color:#fff; box-shadow:0 0 16px rgba(255,0,85,0.35);">
              ${selectedIds.size > 0 && balPgt < totalFee
                ? `⚠️ Insufficient PGT (need ${Math.ceil(totalFee - balPgt).toLocaleString()} more)`
                : `🔥 Burn ${selectedIds.size > 0 ? `${selectedIds.size} Ship${selectedIds.size > 1 ? 's' : ''}` : 'Selected'}`}
            </button>
          </div>
        `}
        ${(() => {
          const recentBurns = (this._starforgeStatus && Array.isArray(this._starforgeStatus.recent_burns)) ? this._starforgeStatus.recent_burns.slice(0, 5) : [];
          if (recentBurns.length === 0) return '';
          return `
            <div style="margin-top:10px; background:rgba(15,23,42,0.72); border:1px solid rgba(255,255,255,0.1); border-radius:9px; padding:8px 10px;">
              <div style="font-size:0.68rem; font-weight:900; color:#cbd5e1; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:5px;">📜 Recent Salvage Log (Last ${recentBurns.length})</div>
              <div style="display:flex; flex-direction:column; gap:4px; font-size:0.68rem;">
                ${recentBurns.map(b => {
                  const isOc = Boolean(b && b.overclocked);
                  const tid = Number(b?.token_id || 0);
                  const rar = this._escapeHtml(String(b?.rarity || 'Rare'));
                  const cAw = Number(b?.cores_awarded || 1);
                  const oreB = Number(b?.ore_bonus || 0);
                  const feeP = Number(b?.pgt_fee_paid || 0);
                  return `
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; padding:4px 7px; border-radius:6px; background:${isOc ? 'rgba(253,224,71,0.10)' : 'rgba(0,0,0,0.28)'}; border:1px solid ${isOc ? 'rgba(253,224,71,0.45)' : 'rgba(255,255,255,0.06)'};">
                      <span style="color:#e2e8f0; font-family:monospace;">#${tid} • <strong>${rar}</strong></span>
                      <span style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                        ${isOc
                          ? `<span style="padding:1px 6px; border-radius:4px; background:rgba(253,224,71,0.22); border:1px solid #fde047; color:#fef08a; font-weight:900;">⚡ LUCKY OVERCLOCK (2×${oreB > 0 ? ` +${oreB.toLocaleString()} 🪨` : ''})</span>`
                          : `<span style="color:#6ee7b7; font-weight:700;">+${cAw} Core</span>`}
                        <span style="color:#94a3b8; font-family:monospace;">-${feeP.toLocaleString()} PGT</span>
                      </span>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        })()}
      `;
    } else if (tab === 'fusion') {
      const mc = this._starforgeMixedCores || { rare: 0, epic: 0, legendary: 0, mythic: 0 };
      const mixedTotal = Number(mc.rare || 0) + Number(mc.epic || 0);
      const totalAvailWildcardCores = cores.rare + cores.epic;

      const pendingHtml = pendingVouchers.length > 0 ? `
        <div style="background:rgba(245,158,11,0.14); border:1px solid #f59e0b; border-radius:10px; padding:10px; margin-bottom:10px;">
          <div style="font-size:0.74rem; font-weight:900; color:#fde047; margin-bottom:6px;">⚡ Unclaimed Starforge Vouchers (${pendingVouchers.length}) — Zero Extra Cores Needed</div>
          <div style="display:flex; flex-direction:column; gap:6px;">
            ${pendingVouchers.map(pv => `
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; background:rgba(0,0,0,0.45); padding:6px 9px; border-radius:7px; font-size:0.72rem;">
                <span>Voucher <strong>#${pv.nonce}</strong> • <strong style="color:#f5d0fe;">${this._escapeHtml(pv.target_rarity || pv.forge_type)}</strong> (${Number(pv.quantity || 1)}× Ship)</span>
                <button type="button" onclick="window.PolySpaceGalaxy.instance.retryPendingForgeVoucher(${Number(pv.nonce)})" style="padding:4px 10px; border-radius:6px; border:1px solid #fde047; background:rgba(253,224,71,0.2); color:#fde047; font-weight:900; font-size:0.7rem; cursor:pointer;">⚡ Claim On Polygon</button>
              </div>
            `).join('')}
          </div>
        </div>
      ` : '';

      tabContentHtml = `
        ${pendingHtml}
        <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:10px;">
          ${FUSION_RECIPES.map(rec => {
            const have = Number(cores[rec.coreKey] || 0);
            const ready = have >= rec.reqCount;
            return `
              <div class="sf-recipe-card" style="background:${rec.bg}; border:1px solid ${rec.border}; border-radius:10px; padding:10px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                <div class="sf-recipe-info" style="flex:1; min-width:0;">
                  <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                    <span style="font-size:0.8rem; font-weight:900; color:#fff;">${rec.title}</span>
                    <span style="font-size:0.6rem; font-weight:900; padding:1px 6px; border-radius:4px; background:rgba(0,0,0,0.45); color:${rec.color}; border:1px solid ${rec.border};">${rec.badge}</span>
                  </div>
                  <div style="font-size:0.68rem; color:#cbd5e1; margin-top:2px;">${rec.desc}</div>
                  <div style="font-size:0.67rem; color:${ready ? '#6ee7b7' : '#94a3b8'}; font-family:monospace; margin-top:3px;">Progress: <strong>${have} / ${rec.reqCount}</strong> (${rec.costLabel}) • 0 PGT Fusion Fee</div>
                </div>
                <button type="button" class="sf-recipe-btn" ${ready ? '' : 'disabled'} onclick="window.PolySpaceGalaxy.instance.executeStarforgeFusion('${rec.id}')" style="padding:8px 14px; border-radius:8px; border:1px solid ${rec.border}; cursor:${ready ? 'pointer' : 'not-allowed'}; opacity:${ready ? '1' : '0.42'}; font-size:0.75rem; font-weight:900; background:${ready ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0.3)'}; color:${rec.color}; white-space:nowrap;">
                  ⚛️ Fuse ${rec.outRarity}
                </button>
              </div>
            `;
          }).join('')}

          <!-- Recipe 5: 5 Mixed Rare/Epic Cores -> 2x Free Random Mints -->
          <div style="background:rgba(0,255,136,0.08); border:1px solid rgba(0,255,136,0.45); border-radius:10px; padding:10px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
              <div>
                <div style="font-size:0.8rem; font-weight:900; color:#fff;">🎲 5 Mixed Rare/Epic Cores → <span style="color:#00ff88;">2× Free Random Starship Mints</span></div>
                <div style="font-size:0.68rem; color:#cbd5e1;">Mints <strong>2 brand-new Starships</strong> on-chain using the exact standard mint probability table (including 0.042% 🌌 Celestial!) • 0 POL Fee!</div>
              </div>
              ${totalAvailWildcardCores >= 5 ? `<button type="button" onclick="window.PolySpaceGalaxy.instance.autoFillMixedCores()" style="padding:4px 9px; border-radius:6px; border:1px solid rgba(0,255,136,0.5); background:rgba(0,255,136,0.14); color:#6ee7b7; font-size:0.68rem; font-weight:800; cursor:pointer;">⚡ Auto-Pick 5</button>` : ''}
            </div>

            <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:6px; margin-bottom:8px;">
              ${[
                { k: 'rare', lbl: '🔷 Rare', col: '#38bdf8' },
                { k: 'epic', lbl: '🔮 Epic', col: '#c084fc' }
              ].map(item => {
                const picked = Number(mc[item.k] || 0);
                const avail = Number(cores[item.k] || 0);
                return `
                  <div style="background:rgba(0,0,0,0.42); border:1px solid rgba(255,255,255,0.12); border-radius:7px; padding:5px; text-align:center;">
                    <div style="font-size:0.64rem; font-weight:800; color:${item.col};">${item.lbl} (${avail})</div>
                    <div style="display:flex; align-items:center; justify-content:center; gap:6px; margin-top:4px;">
                      <button type="button" onclick="window.PolySpaceGalaxy.instance.adjustMixedCore('${item.k}', -1)" style="width:22px; height:22px; border-radius:5px; border:1px solid rgba(255,255,255,0.2); background:rgba(255,255,255,0.06); color:#fff; font-weight:900; cursor:pointer;">−</button>
                      <strong style="font-family:monospace; font-size:0.82rem; color:#fff;">${picked}</strong>
                      <button type="button" onclick="window.PolySpaceGalaxy.instance.adjustMixedCore('${item.k}', 1)" style="width:22px; height:22px; border-radius:5px; border:1px solid rgba(0,255,136,0.4); background:rgba(0,255,136,0.14); color:#00ff88; font-weight:900; cursor:pointer;">+</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

            <div class="sf-wildcard-footer" style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <span style="font-size:0.7rem; color:${mixedTotal === 5 ? '#00ff88' : '#94a3b8'}; font-family:monospace;">Selected Cores: <strong>${mixedTotal} / 5</strong></span>
              <button type="button" ${mixedTotal === 5 ? '' : 'disabled'} onclick="window.PolySpaceGalaxy.instance.executeStarforgeFusion('wildcard')" style="padding:8px 15px; border-radius:8px; border:none; cursor:${mixedTotal === 5 ? 'pointer' : 'not-allowed'}; opacity:${mixedTotal === 5 ? '1' : '0.42'}; font-size:0.76rem; font-weight:900; background:linear-gradient(135deg,#00ff88,#00f0ff); color:#000;">
                🎲 Forge 2× Random Starships (Free)
              </button>
            </div>
          </div>
        </div>
      `;
    }

    body.innerHTML = `
      ${coreSummaryBar}
      ${this._renderLastBurnSummaryHtml()}
      ${this._renderRevealedShipsBannerHtml()}
      ${tabsHtml}
      ${tabContentHtml}
    `;
  }
}

const descriptors = Object.getOwnPropertyDescriptors(GalaxyStarforgeMixin.prototype);
delete descriptors.constructor;
export const galaxyStarforgeMethods = descriptors;
