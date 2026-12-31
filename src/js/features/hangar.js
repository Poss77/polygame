// ==============================================================================
// ASTRO-DODGE PROCEDURAL STARSHIP HANGAR (PLAN-008 ALPHA)
// 100% On-Chain Generative NFT Starships & Real-Time Canvas Vector Renderer
// Features: Minting (2.0 POL), Fleet Switching, Demo Mode, & Combat Skill Upgrades
// ==============================================================================

import { triggerToast, openModal, closeModal, escapeHtml } from '../core/ui.js';
import { getReferralShareUrl } from '../utils/social-share.js';
import { sendDiscordAnnouncement } from '../utils/discord.js';
import { STARSHIP_CONTRACT_ADDRESS, STARSHIP_FORGE_CONTRACT_ADDRESS, TOKEN_CONTRACT_ADDRESS, ADMIN_WALLET_ADDRESS, POLYGON_PUBLIC_RPCS, setRealSigner, setWeb3Provider } from '../core/config.js';

// --- ALPHA AUTHORIZED IDENTIFIERS ---
export const POSS_WALLET_ADDRESS = "0x92206284cae2b1be18c8bcc9042ee5cd3cfcd7a5".toLowerCase();
export const POSS_PLAYER_ID = "0xpgt8312e02d37185b5983e6922d1dae1cce".toLowerCase();

/**
 * Verifies if the active player session is Poss or Master Admin
 */
export function isPossOrAdmin() {
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem('polygame_user_logged_out') === 'true') {
      return false;
    }
    const state = (window.appState && window.appState.state) ? window.appState.state : {};
    // Gated: If user is logged out or wallet is not connected and not authenticated, return false
    if (!state.walletConnected && !state.authUserEmail && !state.linkedWalletAddress) {
      return false;
    }

    const linkedWallet = (state.linkedWalletAddress || '').toLowerCase().trim();
    const walletAddr = (state.walletAddress || '').toLowerCase().trim();
    const username = (state.username || '').toLowerCase().trim();
    const playerId = (state.playerId || '').toLowerCase().trim();

    // Check injected wallet ONLY if walletConnected is explicitly active in PolyGame state
    let injectedWallet = '';
    if (state.walletConnected && typeof window.ethereum !== 'undefined') {
      if (window.ethereum.selectedAddress) {
        injectedWallet = window.ethereum.selectedAddress.toLowerCase().trim();
      } else if (Array.isArray(window.ethereum.accounts) && window.ethereum.accounts[0]) {
        injectedWallet = window.ethereum.accounts[0].toLowerCase().trim();
      }
    }

    const isPoss = (
      linkedWallet === POSS_WALLET_ADDRESS ||
      walletAddr === POSS_WALLET_ADDRESS ||
      injectedWallet === POSS_WALLET_ADDRESS ||
      playerId === POSS_PLAYER_ID ||
      username === 'poss'
    );

    const isAdmin = (
      linkedWallet === ADMIN_WALLET_ADDRESS.toLowerCase() ||
      walletAddr === ADMIN_WALLET_ADDRESS.toLowerCase() ||
      injectedWallet === ADMIN_WALLET_ADDRESS.toLowerCase()
    );

    const isDebugAlpha = !!(
      (typeof window !== 'undefined' && window.POLY_DEBUG) ||
      (typeof window !== 'undefined' && window.location?.search?.includes('alpha=true'))
    );

    return !!(isPoss || isAdmin || isDebugAlpha);
  } catch (e) {
    return false;
  }
}

export function isGoogleSessionActive() {
  try {
    const state = (window.appState && window.appState.state) ? window.appState.state : {};
    return !!(state.authUserEmail || state.authProvider === 'google');
  } catch (e) {
    return false;
  }
}

export function hasWeb3WalletConnected() {
  try {
    const state = (window.appState && window.appState.state) ? window.appState.state : {};
    const linked = (state.linkedWalletAddress || '').trim();
    const hasLinkedEvm = /^0x[a-fA-F0-9]{40}$/.test(linked);
    return !!(state.authProvider === 'web3' || hasLinkedEvm || (state.walletConnected && (window.realSigner || window.web3Provider)));
  } catch (e) {
    return false;
  }
}

// --- 6 COMBINATORIAL TRAIT DICTIONARIES ---
export const TRAIT_DICT = {
  chassis: [
    { id: 'delta', name: 'Stealth Delta', noseLen: 55, bodyWidth: 16, aftLen: 30 },
    { id: 'needle', name: 'Needle Dart', noseLen: 75, bodyWidth: 12, aftLen: 35 },
    { id: 'cruiser', name: 'Heavy Battleframe', noseLen: 45, bodyWidth: 26, aftLen: 40 },
    { id: 'blade', name: 'Forward Blade', noseLen: 65, bodyWidth: 14, aftLen: 28 },
    { id: 'twin', name: 'Twin-Boom Core', noseLen: 50, bodyWidth: 22, aftLen: 45 }
  ],
  wings: [
    { id: 'swept', name: 'Swept-Back Blades', span: 70, sweep: -25 },
    { id: 'forward', name: 'Forward-Swept Canards', span: 75, sweep: 30 },
    { id: 'twin_rudders', name: 'Twin Stabilizer Booms', span: 65, sweep: -15, hasRudders: true },
    { id: 'delta_heavy', name: 'Broad Delta Wings', span: 85, sweep: -40 },
    { id: 'annular', name: 'Annular Ring Wing', span: 60, isRing: true }
  ],
  palettes: [
    { name: 'Neon Cyber', primary: '#00f0ff', secondary: '#ff007f', hullGrad: ['#071526', '#0a2a4a', '#00f0ff'], flame: '#ff007f', coreFlame: '#00f0ff' },
    { name: 'Obsidian Void', primary: '#a855f7', secondary: '#6366f1', hullGrad: ['#090714', '#1f1338', '#a855f7'], flame: '#a855f7', coreFlame: '#ffffff' },
    { name: 'Solar Flare', primary: '#ffd700', secondary: '#ff6600', hullGrad: ['#1c1003', '#422405', '#ffd700'], flame: '#ff6600', coreFlame: '#ffd700' },
    { name: 'Toxic Matrix', primary: '#00ff66', secondary: '#00ffff', hullGrad: ['#041a0d', '#0b3d1f', '#00ff66'], flame: '#00ff66', coreFlame: '#ffffff' },
    { name: 'Arctic Chrome', primary: '#38bdf8', secondary: '#ffffff', hullGrad: ['#0f172a', '#334155', '#e2e8f0'], flame: '#38bdf8', coreFlame: '#ffffff' }
  ],
  canopies: [
    { name: 'Diamond Polarized', shape: 'diamond', color: 'rgba(0, 240, 255, 0.85)', length: 28, width: 9 },
    { name: 'Honeycomb Amber', shape: 'honeycomb', color: 'rgba(255, 215, 0, 0.85)', length: 24, width: 11 },
    { name: 'Slit Sensor Visor', shape: 'slit', color: 'rgba(255, 0, 85, 0.9)', length: 32, width: 6 },
    { name: 'Prism Singularity', shape: 'prism', color: 'rgba(255, 255, 255, 0.95)', length: 26, width: 8 }
  ],
  thrusters: [
    { name: 'Dual Ion Plasma', count: 2, offsets: [-14, 14], size: 6, flameLen: 45 },
    { name: 'Twin Heavy Pods', count: 2, offsets: [-20, 20], size: 8, flameLen: 55 },
    { name: 'Quad Hyperburners', count: 4, offsets: [-24, -10, 10, 24], size: 5, flameLen: 40 },
    { name: 'Singularity Vortex', count: 1, offsets: [0], size: 12, flameLen: 65, isVortex: true }
  ],
  decals: [
    { name: 'Dual Racing Stripes', type: 'stripes' },
    { name: 'Cyber Hex Grid', type: 'hex' },
    { name: 'Hazard Chevrons', type: 'chevrons' },
    { name: 'Clean Minimalist', type: 'none' }
  ]
};

// --- STARSHIP RARITY TIERS & FIRE PALETTES ---
export const STARSHIP_RARITY = {
  Rare: {
    tier: 'Rare',
    name: 'Rare',
    badge: 'RARE',
    color: '#00f0ff',
    bg: 'rgba(0, 240, 255, 0.15)',
    border: 'rgba(0, 240, 255, 0.45)',
    flame: '#00f0ff',       // Cyan Plasma Flame
    coreFlame: '#ffffff',   // White Plasma Core
    flameName: 'Cyan Plasma',
    baseEarnMultiplier: 1.1
  },
  Epic: {
    tier: 'Epic',
    name: 'Epic',
    badge: 'EPIC',
    color: '#bd00ff',
    bg: 'rgba(189, 0, 255, 0.18)',
    border: 'rgba(189, 0, 255, 0.5)',
    flame: '#bd00ff',       // Hyper Violet Flame
    coreFlame: '#ff88ff',   // Radiant Orchid Core
    flameName: 'Hyper Violet',
    baseEarnMultiplier: 1.2
  },
  Legendary: {
    tier: 'Legendary',
    name: 'Legendary',
    badge: 'LEGENDARY',
    color: '#ffd700',
    bg: 'rgba(255, 215, 0, 0.18)',
    border: 'rgba(255, 215, 0, 0.55)',
    flame: '#ff8800',       // Molten Solar Gold Flame
    coreFlame: '#fff59d',   // Golden Flare Core
    flameName: 'Solar Flare',
    baseEarnMultiplier: 1.3
  },
  Mythic: {
    tier: 'Mythic',
    name: 'Mythic',
    badge: 'MYTHIC',
    color: '#ff0055',
    bg: 'linear-gradient(135deg, rgba(255, 0, 85, 0.25), rgba(0, 240, 255, 0.2))',
    border: 'rgba(255, 0, 85, 0.7)',
    flame: '#ff0055',       // Cosmic Crimson Flame
    coreFlame: '#00ffff',   // Singularity Cyan Core
    flameName: 'Cosmic Crimson',
    baseEarnMultiplier: 1.5
  },
  Celestial: {
    tier: 'Celestial',
    name: 'Celestial',
    badge: 'CELESTIAL',
    color: '#e0f2fe',
    bg: 'linear-gradient(135deg, rgba(56, 189, 248, 0.28), rgba(244, 114, 182, 0.28), rgba(253, 224, 71, 0.24))',
    border: 'rgba(240, 171, 252, 0.82)',
    flame: '#f472b6',       // Prismatic Singularity Rose-Cyan Flame
    coreFlame: '#fef08a',   // Solar-Gold Singularity Core
    flameName: 'Prismatic Singularity',
    baseEarnMultiplier: 1.75
  }
};

export function getTier3EarnMultiplier(rarity) {
  if (!rarity) return 1.65;
  if (rarity.tier === 'Celestial') return 2.5;
  const base = rarity.baseEarnMultiplier || 1.1;
  return parseFloat((base * 1.5).toFixed(2));
}

/**
 * Calculates deterministic Starship Rarity from 6-digit DNA
 * Tiers: Rare, Epic, Legendary, Mythic
 */
const _rarityCache = new Map();
const _dnaCache = new Map();

export function getStarshipRarity(dna) {
  const key = String(dna || 482915);
  if (_rarityCache.has(key)) return _rarityCache.get(key);
  const num = parseInt(dna, 10) || 482915;

  const chassisPts  = [10, 10, 14, 14, 18]; // Stealth(10), Needle(10), Cruiser(14), Blade(14), Twin(18)
  const wingsPts    = [10, 10, 14, 14, 18]; // Swept(10), Forward(10), TwinBooms(14), Delta(14), Annular(18)
  const palPts      = [10, 14, 18, 14, 10]; // Neon(10), Obsidian(14), SolarFlare(18), Toxic(14), Arctic(10)
  const canopyPts   = [14, 10, 10, 18];      // Diamond(14), Honeycomb(10), Slit(10), Prism(18)
  const thrusterPts = [10, 10, 14, 18];      // DualIon(10), TwinHeavy(10), Quad(14), Singularity(18)
  const decalPts    = [10, 18, 14, 10];      // Stripes(10), Hex(18), Chevrons(14), Clean(10)

  const c  = chassisPts[num % 5];
  const w  = wingsPts[Math.floor(num / 10) % 5];
  const p  = palPts[Math.floor(num / 100) % 5];
  const cn = canopyPts[Math.floor(num / 1000) % 4];
  const th = thrusterPts[Math.floor(num / 10000) % 4];
  const dc = decalPts[Math.floor(num / 100000) % 4];

  let pts = c + w + p + cn + th + dc;
  const s = String(num);
  const hasTriple = (s[0] === s[1] && s[1] === s[2]) || (s[1] === s[2] && s[2] === s[3]) || (s[2] === s[3] && s[3] === s[4]) || (s[3] === s[4] && s[4] === s[5]);
  const isPalindrome = (s === s.split('').reverse().join(''));
  const legendaryCount = [c, w, p, cn, th, dc].filter(x => x === 18).length;

  if (hasTriple) pts += 6;
  if (isPalindrome) pts += 8;

  let score = Math.round(50 + ((pts - 60) / 48.0) * 50);
  score = Math.max(50, Math.min(100, score));

  let tierKey = 'Rare';
  if (score >= 100) {
    tierKey = 'Celestial';
  } else if (score >= 90 || (legendaryCount === 3 && (hasTriple || isPalindrome))) {
    tierKey = 'Mythic';
  } else if (score >= 82 || legendaryCount >= 3) {
    tierKey = 'Legendary';
  } else if (score >= 72 || legendaryCount >= 2) {
    tierKey = 'Epic';
  } else {
    tierKey = 'Rare';
  }

  const def = STARSHIP_RARITY[tierKey];
  const res = {
    ...def,
    score,
    legendaryCount,
    pts
  };
  if (_rarityCache.size > 200) _rarityCache.clear();
  _rarityCache.set(key, res);
  return res;
}

/**
 * Decodes 6-digit DNA integer into trait definitions
 */
export function decodeDNA(dna) {
  const key = String(dna || 482915);
  if (_dnaCache.has(key)) return _dnaCache.get(key);
  const num = parseInt(dna, 10) || 482915;
  const d = TRAIT_DICT;
  const res = {
    chassis:  d.chassis[num % d.chassis.length],
    wings:    d.wings[Math.floor(num / 10) % d.wings.length],
    palette:  d.palettes[Math.floor(num / 100) % d.palettes.length],
    canopy:   d.canopies[Math.floor(num / 1000) % d.canopies.length],
    thruster: d.thrusters[Math.floor(num / 10000) % d.thrusters.length],
    decal:    d.decals[Math.floor(num / 100000) % d.decals.length]
  };
  if (_dnaCache.size > 200) _dnaCache.clear();
  _dnaCache.set(key, res);
  return res;
}

/**
 * Calculates a dynamic, fair in-game rendering scale based on a Starship's DNA dimensions.
 * Normalizes visual wingspan and fuselage length so wide-wing ships (e.g. Broad Delta Wings, span 85)
 * and compact ships (e.g. Annular Ring, span 60) both conform cleanly to the standardized 14px radius (28px diameter)
 * collision boundary without visual clipping or hitbox distortion.
 *
 * @param {string|number} dna - 6-digit Starship DNA
 * @param {number} targetHalfSpan - Target visual half-wingspan (default 18.5px, wingspan 37px)
 * @param {number} targetLength - Target visual total fuselage length (default 38px)
 * @returns {number} Normalized canvas render scale
 */
export function getNormalizedShipScale(dna, targetHalfSpan = 28.8, targetLength = 59.4) {
  try {
    if (!dna) return 0.39;
    const t = decodeDNA(dna);
    const span = (t.wings && typeof t.wings.span === 'number') ? t.wings.span : 70;
    const nose = (t.chassis && typeof t.chassis.noseLen === 'number') ? t.chassis.noseLen : 55;
    const aft = (t.chassis && typeof t.chassis.aftLen === 'number') ? t.chassis.aftLen : 30;
    const totalLen = nose + aft;

    const scaleBySpan = targetHalfSpan / span;
    const scaleByLen = targetLength / totalLen;

    // Constrain so both wingspan and fuselage fit cleanly inside the visual envelope
    const rawScale = Math.min(scaleBySpan, scaleByLen);
    return Math.max(0.28, Math.min(0.53, parseFloat(rawScale.toFixed(3))));
  } catch (err) {
    return 0.39;
  }
}

/**
 * Pure Vector Procedural Ship Canvas Renderer (Zero External Assets)
 */
export function renderProceduralShip(ctx, x, y, dna, scale = 1.0, tilt = 0, animTime = 0, isGame = false) {
  const t = decodeDNA(dna);
  const p = t.palette;
  const rarity = getStarshipRarity(dna);

  ctx.save();
  ctx.translate(x, y);
  if (tilt) ctx.rotate(tilt);
  ctx.scale(scale, scale);

  // Atmospheric Hover bob if preview
  if (!isGame) {
    const hoverY = Math.sin(animTime * 0.05) * 5;
    ctx.translate(0, hoverY);
  }

  // 1. LAYER 5: Thruster Plumes (Behind Ship) - Fire color driven by Starship Rarity
  t.thruster.offsets.forEach(offsetY => {
    const flicker = Math.sin(animTime * 0.5 + offsetY) * 4;
    const outerLen = (t.thruster.flameLen + flicker) * 1.25;
    const innerLen = outerLen * 0.65;
    const nozzleX = -t.chassis.aftLen;

    const isCelestial = rarity.tier === 'Celestial';
    const prismHue = (animTime * 6 + offsetY * 3) % 360;
    const gameOuterFlame = isCelestial ? `hsl(${prismHue}, 95%, 64%)` : rarity.flame;
    const gameInnerFlame = isCelestial ? `hsl(${(prismHue + 120) % 360}, 95%, 76%)` : (rarity.coreFlame || '#ffffff');

    ctx.save();
    if (isGame) {
      // Zero-gradient, zero-shadowBlur fast layered vector plume for 60 FPS gameplay
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = gameOuterFlame;
      ctx.beginPath();
      ctx.moveTo(nozzleX, offsetY - t.thruster.size * 1.25);
      ctx.lineTo(nozzleX - outerLen, offsetY);
      ctx.lineTo(nozzleX, offsetY + t.thruster.size * 1.25);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = 1.0;
      ctx.fillStyle = gameInnerFlame;
      ctx.beginPath();
      ctx.moveTo(nozzleX, offsetY - t.thruster.size * 0.65);
      ctx.lineTo(nozzleX - innerLen, offsetY);
      ctx.lineTo(nozzleX, offsetY + t.thruster.size * 0.65);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(nozzleX, offsetY - t.thruster.size * 0.3);
      ctx.lineTo(nozzleX - innerLen * 0.5, offsetY);
      ctx.lineTo(nozzleX, offsetY + t.thruster.size * 0.3);
      ctx.closePath();
      ctx.fill();
    } else {
      // Intense Neon Glow matching Rarity Flame (Hangar Preview)
      ctx.shadowColor = isCelestial ? `hsl(${prismHue}, 95%, 68%)` : rarity.flame;
      ctx.shadowBlur = isCelestial ? 26 : 22;

      // Outer Plume (Vibrant Rarity Fire Color)
      const outerGrad = ctx.createLinearGradient(nozzleX, offsetY, nozzleX - outerLen, offsetY);
      if (isCelestial) {
        outerGrad.addColorStop(0, '#fef08a');
        outerGrad.addColorStop(0.32, '#38bdf8');
        outerGrad.addColorStop(0.68, '#e879f9');
        outerGrad.addColorStop(1, 'rgba(0,0,0,0)');
      } else {
        outerGrad.addColorStop(0, rarity.flame);
        outerGrad.addColorStop(0.35, rarity.flame);
        outerGrad.addColorStop(1, 'rgba(0,0,0,0)');
      }
      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.moveTo(nozzleX, offsetY - t.thruster.size * 1.25);
      ctx.lineTo(nozzleX - outerLen, offsetY);
      ctx.lineTo(nozzleX, offsetY + t.thruster.size * 1.25);
      ctx.closePath();
      ctx.fill();

      // Inner Core Spear (Rarity Core Fire Color)
      ctx.shadowColor = rarity.coreFlame;
      ctx.shadowBlur = 14;
      const innerGrad = ctx.createLinearGradient(nozzleX, offsetY, nozzleX - innerLen, offsetY);
      innerGrad.addColorStop(0, '#ffffff');
      innerGrad.addColorStop(0.35, rarity.coreFlame);
      innerGrad.addColorStop(0.8, rarity.flame);
      innerGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = innerGrad;
      ctx.beginPath();
      ctx.moveTo(nozzleX, offsetY - t.thruster.size * 0.55);
      ctx.lineTo(nozzleX - innerLen, offsetY);
      ctx.lineTo(nozzleX, offsetY + t.thruster.size * 0.55);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Metallic Nozzle
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = p.primary;
    ctx.lineWidth = 1.5;
    ctx.fillRect(nozzleX - 4, offsetY - t.thruster.size, 5, t.thruster.size * 2);
    ctx.strokeRect(nozzleX - 4, offsetY - t.thruster.size, 5, t.thruster.size * 2);
  });

  // 2. LAYER 2: Wings
  ctx.fillStyle = p.hullGrad[0];
  ctx.strokeStyle = p.primary;
  ctx.lineWidth = 2;
  if (!isGame) {
    ctx.shadowColor = p.primary;
    ctx.shadowBlur = 12;
  } else {
    ctx.shadowBlur = 0;
  }

  const wSpan = t.wings.span;
  const wSweep = t.wings.sweep;

  ctx.beginPath();
  ctx.moveTo(t.chassis.noseLen * 0.3, 0);
  ctx.lineTo(-t.chassis.aftLen * 0.4 + wSweep, -wSpan);
  ctx.lineTo(-t.chassis.aftLen * 0.9, -wSpan * 0.4);
  ctx.lineTo(-t.chassis.aftLen, 0);
  ctx.lineTo(-t.chassis.aftLen * 0.9, wSpan * 0.4);
  ctx.lineTo(-t.chassis.aftLen * 0.4 + wSweep, wSpan);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wing Armor Panels
  if (isGame) {
    ctx.fillStyle = p.hullGrad[1];
  } else {
    const wingGrad = ctx.createLinearGradient(-30, 0, 40, 0);
    wingGrad.addColorStop(0, p.hullGrad[1]);
    wingGrad.addColorStop(1, p.primary);
    ctx.fillStyle = wingGrad;
  }

  ctx.beginPath();
  ctx.moveTo(t.chassis.noseLen * 0.2, -4);
  ctx.lineTo(-t.chassis.aftLen * 0.3 + wSweep, -wSpan * 0.85);
  ctx.lineTo(-t.chassis.aftLen * 0.7, -wSpan * 0.35);
  ctx.lineTo(-5, -6);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(t.chassis.noseLen * 0.2, 4);
  ctx.lineTo(-t.chassis.aftLen * 0.3 + wSweep, wSpan * 0.85);
  ctx.lineTo(-t.chassis.aftLen * 0.7, wSpan * 0.35);
  ctx.lineTo(-5, 6);
  ctx.closePath();
  ctx.fill();

  // 3. LAYER 1: Fuselage Hull
  if (isGame) {
    ctx.fillStyle = p.hullGrad[1];
  } else {
    const hullGrad = ctx.createLinearGradient(-t.chassis.aftLen, 0, t.chassis.noseLen, 0);
    hullGrad.addColorStop(0, p.hullGrad[0]);
    hullGrad.addColorStop(0.5, p.hullGrad[1]);
    hullGrad.addColorStop(1, p.hullGrad[2]);
    ctx.fillStyle = hullGrad;
  }
  ctx.strokeStyle = p.primary;
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(t.chassis.noseLen, 0);
  ctx.lineTo(t.chassis.noseLen * 0.3, -t.chassis.bodyWidth * 0.7);
  ctx.lineTo(-t.chassis.aftLen * 0.6, -t.chassis.bodyWidth);
  ctx.lineTo(-t.chassis.aftLen, -t.chassis.bodyWidth * 0.6);
  ctx.lineTo(-t.chassis.aftLen, t.chassis.bodyWidth * 0.6);
  ctx.lineTo(-t.chassis.aftLen * 0.6, t.chassis.bodyWidth);
  ctx.lineTo(t.chassis.noseLen * 0.3, t.chassis.bodyWidth * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Spine Center Highlight
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(t.chassis.noseLen - 4, 0);
  ctx.lineTo(t.chassis.noseLen * 0.2, 0);
  ctx.stroke();

  // 4. LAYER 6: Decals & Markings
  if (t.decal.type === 'stripes') {
    ctx.fillStyle = p.secondary;
    ctx.fillRect(-t.chassis.aftLen * 0.5, -t.chassis.bodyWidth * 0.6, 6, t.chassis.bodyWidth * 1.2);
    ctx.fillRect(-t.chassis.aftLen * 0.3, -t.chassis.bodyWidth * 0.5, 4, t.chassis.bodyWidth);
  } else if (t.decal.type === 'chevrons') {
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 2;
    [-10, 0, 10].forEach(cxOffset => {
      ctx.beginPath();
      ctx.moveTo(cxOffset, -6);
      ctx.lineTo(cxOffset + 5, 0);
      ctx.lineTo(cxOffset, 6);
      ctx.stroke();
    });
  }

  // 5. LAYER 4: Cockpit Canopy
  if (!isGame) {
    ctx.shadowBlur = 12;
    ctx.shadowColor = p.primary;
  } else {
    ctx.shadowBlur = 0;
  }
  ctx.fillStyle = t.canopy.color;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;

  const cLen = t.canopy.length;
  const cW = t.canopy.width;
  const cOffset = t.chassis.noseLen * 0.15;

  ctx.beginPath();
  ctx.moveTo(cOffset + cLen * 0.6, 0);
  ctx.lineTo(cOffset, -cW);
  ctx.lineTo(cOffset - cLen * 0.4, -cW * 0.7);
  ctx.lineTo(cOffset - cLen * 0.6, 0);
  ctx.lineTo(cOffset - cLen * 0.4, cW * 0.7);
  ctx.lineTo(cOffset, cW);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Canopy Glass Glint
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cOffset + cLen * 0.4, -1);
  ctx.lineTo(cOffset, -cW * 0.6);
  ctx.lineTo(cOffset - cLen * 0.2, -cW * 0.4);
  ctx.lineTo(cOffset + cLen * 0.1, -1);
  ctx.closePath();
  ctx.fill();

  // Wingtip Strobes
  const strobeOn = (animTime % 30 < 15);
  ctx.fillStyle = strobeOn ? p.primary : '#ffffff';
  ctx.beginPath();
  ctx.arc(-t.chassis.aftLen * 0.4 + wSweep, -wSpan, 3, 0, Math.PI * 2);
  ctx.arc(-t.chassis.aftLen * 0.4 + wSweep, wSpan, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function getActiveWalletAddress() {
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem('polygame_user_logged_out') === 'true') {
      return null;
    }
    if (window.appState && typeof window.appState.getActiveWeb3Address === 'function') {
      const active = window.appState.getActiveWeb3Address();
      if (active && !active.startsWith('0xpgt') && !active.startsWith('0xg')) {
        return active.toLowerCase();
      }
    }
    const state = (window.appState && window.appState.state) ? window.appState.state : {};
    if (state.linkedWalletAddress && !state.linkedWalletAddress.startsWith('0xpgt') && !state.linkedWalletAddress.startsWith('0xg')) {
      return state.linkedWalletAddress.toLowerCase();
    }
    if (state.walletConnected && state.walletAddress && !state.walletAddress.startsWith('0xguest')) {
      return state.walletAddress.toLowerCase();
    }
  } catch (e) {}
  return null;
}

/**
 * Canonical Starship Name Resolver:
 * Ensures serial numbers in ship names strictly match their authentic on-chain tokenId.
 * Solves collisions where rapid minting causes the contract to store stale speculative numbers.
 */
export function formatCanonicalShipName(rawName, tokenId) {
  if (!tokenId) return rawName || "Starship";
  if (!rawName || /^(?:Starship|Pilot Flagship)\s*#\d+/i.test(rawName) || rawName === 'PolySpace Flagship') {
    return `Starship #${tokenId}`;
  }
  return rawName.replace(/^Pilot Flagship/i, 'Starship');
}

export function getUserFleet() {
  if (typeof localStorage !== 'undefined' && localStorage.getItem('polygame_user_logged_out') === 'true') {
    return [];
  }
  const state = (window.appState && window.appState.state) ? window.appState.state : {};
  const isAuth = window.appState && typeof window.appState.isUserAuthenticated === 'function' ? window.appState.isUserAuthenticated() : false;
  const isWeb3 = !!(state.walletConnected && state.walletAddress && !state.walletAddress.startsWith('0xguest'));
  const hasLinked = !!(state.linkedWalletAddress && !state.linkedWalletAddress.startsWith('0xpgt') && !state.linkedWalletAddress.startsWith('0xg'));
  if (!isAuth && !isWeb3 && !hasLinked) {
    return [];
  }
  try {
    const raw = localStorage.getItem('polygame_user_fleet');
    if (raw) {
      const fleet = JSON.parse(raw);
      if (Array.isArray(fleet) && fleet.length > 0) {
        const validFleet = fleet
          .filter(s => s && !s.isDemo && s.tokenId && s.tokenId > 0 && !String(s.name || '').toLowerCase().includes('demo'))
          .map(s => ({ ...s, name: formatCanonicalShipName(s.name, s.tokenId) }));
        if (validFleet.length > 0) return validFleet;
      }
    }
  } catch (e) {}

  // 1. Cross-device fallback: check if fleet was restored via spaceState from database
  if (state.spaceState && Array.isArray(state.spaceState.starshipFleet) && state.spaceState.starshipFleet.length > 0) {
    const validSpaceFleet = state.spaceState.starshipFleet
      .filter(s => s && !s.isDemo && s.tokenId && s.tokenId > 0 && !String(s.name || '').toLowerCase().includes('demo'))
      .map(s => ({ ...s, name: formatCanonicalShipName(s.name, s.tokenId) }));
    if (validSpaceFleet.length > 0) {
      saveUserFleet(validSpaceFleet);
      return validSpaceFleet;
    }
  }

  // 2. Cross-device fallback: if equipped starship is loaded from database, return it as initial fleet member!
  if (state.equippedStarship && !state.equippedStarship.isDemo && state.equippedStarship.tokenId && state.equippedStarship.tokenId > 0 && !String(state.equippedStarship.name || '').toLowerCase().includes('demo')) {
    return [{ ...state.equippedStarship, name: formatCanonicalShipName(state.equippedStarship.name, state.equippedStarship.tokenId) }];
  }

  return [];
}

export function saveUserFleet(fleet) {
  try {
    localStorage.setItem('polygame_user_fleet', JSON.stringify(fleet));
  } catch (e) {}
}

export function getEquippedStarship() {
  if (typeof localStorage !== 'undefined' && localStorage.getItem('polygame_user_logged_out') === 'true') {
    return null;
  }
  const state = (window.appState && window.appState.state) ? window.appState.state : {};
  const isAuth = window.appState && typeof window.appState.isUserAuthenticated === 'function' ? window.appState.isUserAuthenticated() : false;
  const isWeb3 = !!(state.walletConnected && state.walletAddress && !state.walletAddress.startsWith('0xguest'));
  const hasLinked = !!(state.linkedWalletAddress && !state.linkedWalletAddress.startsWith('0xpgt') && !state.linkedWalletAddress.startsWith('0xg'));
  if (!isAuth && !isWeb3 && !hasLinked) {
    return null;
  }
  try {
    const raw = localStorage.getItem('polygame_equipped_starship');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && !parsed.isDemo && parsed.tokenId && parsed.tokenId > 0 && !String(parsed.name || '').toLowerCase().includes('demo')) {
        parsed.name = formatCanonicalShipName(parsed.name, parsed.tokenId);
        return parsed;
      } else {
        localStorage.removeItem('polygame_equipped_starship');
      }
    }
  } catch (e) {}

  const fleet = getUserFleet();
  const realFleet = fleet.filter(s => s && !s.isDemo && s.tokenId && s.tokenId > 0 && !String(s.name || '').toLowerCase().includes('demo'));
  return realFleet.length > 0 ? realFleet[0] : null;
}

export function clearHangarFleet() {
  activeFleet = [];
  selectedFleetIndex = 0;
  selectedShipTokenId = null;
  fleetFilterRarity = 'all';
  fleetSearchQuery = '';
  demoShip = null;
  try {
    localStorage.removeItem('polygame_user_fleet');
    localStorage.removeItem('polygame_equipped_starship');
  } catch (e) {}
}

export function setEquippedStarship(ship) {
  try {
    if (!ship || ship.isDemo || !ship.tokenId || ship.tokenId === 0 || String(ship.name || '').toLowerCase().includes('demo')) {
      localStorage.removeItem('polygame_equipped_starship');
      if (window.appState && window.appState.state) {
        window.appState.state.equippedStarship = null;
        if (window.appState.state.spaceState) {
          delete window.appState.state.spaceState.equippedStarship;
        }
        window.appState._spaceStateDirty = true;
        if (typeof window.appState.saveToDB === 'function') {
          window.appState.saveToDB();
        }
      }
      return;
    }
    const rarity = getStarshipRarity(ship.dna);
    const enrichedShip = {
      ...ship,
      rarity: rarity.tier,
      baseEarnMultiplier: rarity.baseEarnMultiplier
    };
    localStorage.setItem('polygame_equipped_starship', JSON.stringify(enrichedShip));
    if (window.appState && window.appState.state) {
      window.appState.state.equippedStarship = enrichedShip;
      if (!window.appState.state.spaceState) {
        window.appState.state.spaceState = {};
      }
      window.appState.state.spaceState.equippedStarship = enrichedShip;
      if (typeof window.appState.save === 'function') {
        window.appState.save();
      }
      if (typeof window.appState.saveToDB === 'function') {
        window.appState.saveToDB();
      }
    }
  } catch (e) {}
}

/**
 * Synchronizes user's starship fleet directly from Polygon smart contract
 */
export async function syncFleetFromChain(userAddress = null, showToast = false) {
  if (!STARSHIP_CONTRACT_ADDRESS || typeof window === 'undefined') return;

  const targetAddr = userAddress || getActiveWalletAddress();
  if (!targetAddr) {
    if (showToast) {
      triggerToast("Please sign in or connect your Web3 wallet first.", "warning");
      if (typeof window.openModal === 'function') window.openModal('wallet');
    }
    return;
  }

  try {
    if (showToast) triggerToast("Syncing fleet from Polygon blockchain...", "info");
    
    const abi = [
      "function tokensOfOwner(address owner) external view returns (uint256[])",
      "function getBatchStarshipStats(uint256[] tokenIds) external view returns (tuple(uint256 dna, uint8 rapidFireLevel, uint8 plasmaDamageLevel, uint8 overdriveLevel, uint8 missilePodLevel, uint8 shipTier, uint256 mintedAt, string name)[])",
      "function getStarshipStats(uint256 tokenId) external view returns (tuple(uint256 dna, uint8 rapidFireLevel, uint8 plasmaDamageLevel, uint8 overdriveLevel, uint8 missilePodLevel, uint8 shipTier, uint256 mintedAt, string name))"
    ];

    const fallbackRpcs = POLYGON_PUBLIC_RPCS;

    let contract = null;
    let tokenIds = null;

    // 1. Try injected provider first if available (MetaMask desktop / mobile web3 browser)
    if (typeof window.ethereum !== 'undefined' && window.ethers) {
      try {
        const provider = new window.ethers.BrowserProvider(window.ethereum);
        const testContract = new window.ethers.Contract(STARSHIP_CONTRACT_ADDRESS, abi, provider);
        const res = await testContract.tokensOfOwner(targetAddr);
        if (res !== null && Array.isArray(res)) {
          contract = testContract;
          tokenIds = res;
        }
      } catch (_err) {
        contract = null;
        tokenIds = null;
      }
    }

    // 2. Query high-speed Polygon public RPCs with auto-fallback
    if (!contract || tokenIds === null) {
      for (const rpc of fallbackRpcs) {
        try {
          const rpcProvider = new window.ethers.JsonRpcProvider(rpc);
          const testContract = new window.ethers.Contract(STARSHIP_CONTRACT_ADDRESS, abi, rpcProvider);
          const res = await testContract.tokensOfOwner(targetAddr);
          if (res !== null && Array.isArray(res)) {
            contract = testContract;
            tokenIds = res;
            break;
          }
        } catch (_) {
          continue;
        }
      }
    }

    // If all RPC providers failed or timed out, do not overwrite or wipe existing fleet!
    if (tokenIds === null) {
      console.warn("[syncFleetFromChain] Could not reach Polygon RPCs to query fleet.");
      if (showToast) triggerToast("Network timeout querying Polygon blockchain. Please try again.", "error");
      return;
    }

    if (tokenIds.length > 0) {
      const rawTokenIds = tokenIds.map(t => Number(t));
      const chainFleet = [];

      // A. High-speed 1-call batch query (returns all ship stats in <200ms)
      let statsList = null;
      if (contract && typeof contract.getBatchStarshipStats === 'function') {
        try {
          statsList = await contract.getBatchStarshipStats(rawTokenIds);
        } catch (batchErr) {
          console.warn("[syncFleetFromChain] getBatchStarshipStats failed, falling back to individual calls:", batchErr);
        }
      }

      if (statsList && Array.isArray(statsList) && statsList.length === rawTokenIds.length) {
        for (let i = 0; i < rawTokenIds.length; i++) {
          const tokenId = rawTokenIds[i];
          const stats = statsList[i];
          const name = formatCanonicalShipName(stats.name, tokenId);
          const shipDna = Number(stats.dna);
          const shipRarity = getStarshipRarity(shipDna);
          chainFleet.push({
            tokenId,
            dna: shipDna,
            name,
            rapidFireLevel: Number(stats.rapidFireLevel || 1),
            plasmaDamageLevel: Number(stats.plasmaDamageLevel || 1),
            overdriveLevel: Number(stats.overdriveLevel || 1),
            missilePodLevel: Number(stats.missilePodLevel || 1),
            shipTier: Number(stats.shipTier || 1),
            rarity: shipRarity.tier,
            baseEarnMultiplier: shipRarity.baseEarnMultiplier
          });
        }
      } else {
        // B. Resilient individual fallback with error boundary per ship
        for (let i = 0; i < rawTokenIds.length; i++) {
          const tokenId = rawTokenIds[i];
          try {
            const stats = await contract.getStarshipStats(tokenId);
            const name = formatCanonicalShipName(stats.name, tokenId);
            const shipDna = Number(stats.dna);
            const shipRarity = getStarshipRarity(shipDna);
            chainFleet.push({
              tokenId,
              dna: shipDna,
              name,
              rapidFireLevel: Number(stats.rapidFireLevel || 1),
              plasmaDamageLevel: Number(stats.plasmaDamageLevel || 1),
              overdriveLevel: Number(stats.overdriveLevel || 1),
              missilePodLevel: Number(stats.missilePodLevel || 1),
              shipTier: Number(stats.shipTier || 1),
              rarity: shipRarity.tier,
              baseEarnMultiplier: shipRarity.baseEarnMultiplier
            });
          } catch (tokErr) {
            console.warn(`[syncFleetFromChain] Failed query for token #${tokenId}:`, tokErr);
          }
        }
      }

      if (chainFleet.length > 0) {
        activeFleet = chainFleet;
        if (selectedFleetIndex >= activeFleet.length) {
          selectedFleetIndex = 0;
        }
        saveUserFleet(chainFleet);

        // Cross-device persistence: save fleet to spaceState so it's instantly available on mobile!
        if (window.appState && window.appState.state) {
          if (!window.appState.state.spaceState) window.appState.state.spaceState = {};
          window.appState.state.spaceState.starshipFleet = chainFleet;
          if (typeof window.appState.save === 'function') {
            window.appState.save();
          }
        }

        const equipped = getEquippedStarship();
        if (!equipped || !chainFleet.some(s => s.tokenId === equipped.tokenId)) {
          setEquippedStarship(chainFleet[0]);
        } else {
          const updatedEquipped = chainFleet.find(s => s.tokenId === equipped.tokenId);
          if (updatedEquipped) setEquippedStarship(updatedEquipped);
        }
        renderHangarModalUI();
        if (showToast) triggerToast(`🎉 Fleet synchronized! Found ${chainFleet.length} starship(s) on-chain.`, "success");
      }
    } else {
      // 0 ships owned on-chain (e.g. sold on OpenSea or new address)
      activeFleet = [];
      saveUserFleet([]);
      localStorage.removeItem('polygame_equipped_starship');
      if (window.appState && window.appState.state) {
        window.appState.state.equippedStarship = null;
        if (window.appState.state.spaceState) {
          delete window.appState.state.spaceState.equippedStarship;
          delete window.appState.state.spaceState.starshipFleet;
        }
        window.appState._spaceStateDirty = true;
        if (typeof window.appState.saveToDB === 'function') {
          window.appState.saveToDB();
        }
      }
      selectedFleetIndex = 0;
      demoShip = {
        isDemo: true,
        tokenId: 0,
        dna: Math.floor(100000 + Math.random() * 900000),
        name: "Demo Starship (Unowned)",
        rapidFireLevel: 1,
        plasmaDamageLevel: 1,
        overdriveLevel: 1,
        missilePodLevel: 1,
        shipTier: 1
      };
      renderHangarModalUI();
      if (showToast) triggerToast("No starships found on Polygon for this address.", "info");
    }
  } catch (err) {
    console.warn("Could not sync fleet from Polygon:", err);
    if (showToast) triggerToast("Failed to query on-chain fleet", "error");
  }
}

/**
 * Returns combat multipliers for Astro-Dodge (Strictly gated to Poss/Admin in Alpha)
 */
export function getEquippedStarshipBoosts() {
  const ship = getEquippedStarship();
  if (!ship || ship.isDemo || !ship.tokenId || ship.tokenId === 0 || String(ship.name || '').toLowerCase().includes('demo')) {
    return { isEquipped: false };
  }

  // Rapid Fire: cooldown scales 140ms down to 90ms (L1:140, L2:130, L3:120, L4:110, L5:90)
  const rapidCooldowns = [140, 140, 130, 120, 110, 90];
  const shotCooldown = rapidCooldowns[ship.rapidFireLevel] || 140;

  // Plasma Beam: damage scales 1.0 to 2.6 (L1:1.0, L2:1.3, L3:1.6, L4:2.0, L5:2.6)
  const plasmaMultipliers = [1.0, 1.0, 1.3, 1.6, 2.0, 2.6];
  const plasmaMultiplier = plasmaMultipliers[ship.plasmaDamageLevel] || 1.0;

  // Overdrive Matrix: duration scales 1.0x to 1.75x (20s up to 35s)
  const overdriveMultipliers = [1.0, 1.0, 1.15, 1.3, 1.5, 1.75];
  const overdriveMultiplier = overdriveMultipliers[ship.overdriveLevel] || 1.0;

  // Micro-Missiles: launch cadence scales 1900ms down to 1000ms
  const missileCooldowns = [1900, 1900, 1800, 1500, 1200, 1000];
  const missileCooldown = missileCooldowns[ship.missilePodLevel] || 1900;

  // Starship Multiplier Perks in Astro-Dodge:
  // Base Perk scales by Rarity: Rare = 1.1x (+10%), Epic = 1.2x (+20%), Legendary = 1.3x (+30%), Mythic = 1.5x (+50%)
  // Tier 3+ Multiplicative Milestone: Multiplies base multiplier by 1.5x when all 4 modules reach Lv3+ (or shipTier >= 3)
  // Yields: Rare = 1.65x (+65%), Epic = 1.80x (+80%), Legendary = 1.95x (+95%), Mythic = 2.25x (+125%)
  const isTier3Plus = (
    (ship.shipTier || 1) >= 3 ||
    (
      (ship.rapidFireLevel || 1) >= 3 &&
      (ship.plasmaDamageLevel || 1) >= 3 &&
      (ship.overdriveLevel || 1) >= 3 &&
      (ship.missilePodLevel || 1) >= 3
    )
  );
  const rarity = getStarshipRarity(ship.dna);
  const baseEarnMultiplier = rarity.baseEarnMultiplier || 1.1;
  const tierEarnMultiplier = isTier3Plus
    ? getTier3EarnMultiplier(rarity)
    : baseEarnMultiplier;

  return {
    isEquipped: true,
    ship,
    dna: ship.dna,
    shotCooldown,
    plasmaMultiplier,
    overdriveMultiplier,
    missileCooldown,
    isTier3Plus,
    baseEarnMultiplier,
    tierEarnMultiplier,
    earnMultiplier: tierEarnMultiplier,
    rarity
  };
}

// --- HANGAR BAY MODAL CONTROLLER ---

let hangarAnimFrame = null;
let hangarAnimTime = 0;
let activeFleet = [];
let selectedFleetIndex = 0;
let demoShip = null;
let isMintingStarship = false;
let hangarMintQuantity = 1; // 1 | 5 | 10
let mintRevealState = null; // null | { phase: 'forging', txHash, qty } | { phase: 'revealed', ship, ships, selectedIdx, txHash }

// Dedicated Fleet Filtering, Search, & Sorting State
let fleetFilterRarity = 'all'; // 'all' | 'Celestial' | 'Mythic' | 'Legendary' | 'Epic' | 'Rare' | 'equipped' | 't3'
let fleetSearchQuery = '';
let fleetSortBy = 'multiplier_desc'; // 'multiplier_desc' | 'rarity_desc' | 'token_asc' | 'token_desc' | 'tier_desc'
let selectedShipTokenId = null;

const RARITY_WEIGHT = {
  'Celestial': 5,
  'Mythic': 4,
  'Legendary': 3,
  'Epic': 2,
  'Rare': 1
};

export function setMintQuantity(qty) {
  const n = Number(qty);
  hangarMintQuantity = (n === 5 || n === 10) ? n : 1;
  renderHangarModalUI();
}

export function goToStarforgePrime() {
  closeHangarModal();
  if (typeof window.launchPolySpace === 'function') {
    window.launchPolySpace();
  } else if (typeof window.switchTab === 'function') {
    window.switchTab('space');
  }
  let tries = 0;
  const waitAndFly = () => {
    const inst = window.PolySpaceGalaxy && window.PolySpaceGalaxy.instance;
    if (inst && typeof inst.flyToStarforge === 'function') {
      inst.flyToStarforge(true);
      return;
    }
    if (++tries < 40) {
      setTimeout(waitAndFly, 150);
    }
  };
  setTimeout(waitAndFly, 150);
}

export function getShipEffectiveMultiplier(ship) {
  if (!ship || !ship.dna) return 1.0;
  const rarity = getStarshipRarity(ship.dna);
  const isT3 = (ship.shipTier || 1) >= 3 || (
    (ship.rapidFireLevel || 1) >= 3 &&
    (ship.plasmaDamageLevel || 1) >= 3 &&
    (ship.overdriveLevel || 1) >= 3 &&
    (ship.missilePodLevel || 1) >= 3
  );
  const base = rarity.baseEarnMultiplier || 1.1;
  return isT3 ? getTier3EarnMultiplier(rarity) : base;
}

export function getFilteredAndSortedFleet() {
  if (!activeFleet || activeFleet.length === 0) return [];
  const equippedShip = getEquippedStarship();
  const query = (fleetSearchQuery || '').trim().toLowerCase();

  let list = activeFleet.slice();

  // 1. Text Filter (Token ID, Name, DNA, Traits)
  if (query) {
    const cleanId = query.replace(/^[#\s]*(?:ship|no\.?|token)?\s*[#:]?\s*/i, '').trim();
    list = list.filter(ship => {
      const sName = String(ship.name || '').toLowerCase();
      const sId = String(ship.tokenId || '');
      const sDna = String(ship.dna || '');
      if (sName.includes(query)) return true;
      if (sId === query || sId === cleanId) return true;
      if (sDna.includes(query)) return true;

      try {
        const traits = decodeDNA(ship.dna);
        if (traits.chassis.name.toLowerCase().includes(query)) return true;
        if (traits.wings.name.toLowerCase().includes(query)) return true;
        if (traits.palette.name.toLowerCase().includes(query)) return true;
        if (traits.canopy.name.toLowerCase().includes(query)) return true;
        if (traits.thruster.name.toLowerCase().includes(query)) return true;
        if (traits.decal.name.toLowerCase().includes(query)) return true;
        const rarity = getStarshipRarity(ship.dna);
        if (rarity.tier.toLowerCase().includes(query)) return true;
      } catch (e) {}

      return false;
    });
  }

  // 2. Rarity / Category Filter
  if (fleetFilterRarity && fleetFilterRarity !== 'all') {
    if (fleetFilterRarity === 'equipped') {
      list = list.filter(ship => equippedShip && (ship.tokenId === equippedShip.tokenId || ship.dna === equippedShip.dna));
    } else if (fleetFilterRarity === 't3') {
      list = list.filter(ship => {
        return (ship.shipTier || 1) >= 3 || (
          (ship.rapidFireLevel || 1) >= 3 &&
          (ship.plasmaDamageLevel || 1) >= 3 &&
          (ship.overdriveLevel || 1) >= 3 &&
          (ship.missilePodLevel || 1) >= 3
        );
      });
    } else {
      list = list.filter(ship => {
        const r = getStarshipRarity(ship.dna);
        return r && r.tier && r.tier.toLowerCase() === fleetFilterRarity.toLowerCase();
      });
    }
  }

  // 3. Sorting
  list.sort((a, b) => {
    if (fleetSortBy === 'multiplier_desc') {
      const mA = getShipEffectiveMultiplier(a);
      const mB = getShipEffectiveMultiplier(b);
      if (mB !== mA) return mB - mA;
      return (b.tokenId || 0) - (a.tokenId || 0);
    }
    if (fleetSortBy === 'rarity_desc') {
      const rA = getStarshipRarity(a.dna);
      const rB = getStarshipRarity(b.dna);
      const wA = RARITY_WEIGHT[rA?.tier] || 0;
      const wB = RARITY_WEIGHT[rB?.tier] || 0;
      if (wB !== wA) return wB - wA;
      const sA = rA?.score || 0;
      const sB = rB?.score || 0;
      if (sB !== sA) return sB - sA;
      return (b.tokenId || 0) - (a.tokenId || 0);
    }
    if (fleetSortBy === 'token_asc') {
      return (a.tokenId || 0) - (b.tokenId || 0);
    }
    if (fleetSortBy === 'token_desc') {
      return (b.tokenId || 0) - (a.tokenId || 0);
    }
    if (fleetSortBy === 'tier_desc') {
      const tA = a.shipTier || 1;
      const tB = b.shipTier || 1;
      if (tB !== tA) return tB - tA;
      return (b.tokenId || 0) - (a.tokenId || 0);
    }
    return 0;
  });

  return list;
}

export function openHangarModal() {
  activeFleet = getUserFleet();
  selectedFleetIndex = 0;
  const equipped = getEquippedStarship();
  if (equipped && equipped.tokenId && activeFleet.some(s => s.tokenId === equipped.tokenId)) {
    selectedShipTokenId = equipped.tokenId;
  } else if (activeFleet.length > 0) {
    selectedShipTokenId = activeFleet[0].tokenId || activeFleet[0].dna;
  } else {
    selectedShipTokenId = null;
  }

  if (activeFleet.length === 0) {
    // Generate an initial random demo ship for players with 0 ships
    demoShip = {
      isDemo: true,
      tokenId: 0,
      dna: Math.floor(100000 + Math.random() * 900000),
      name: "Demo Starship (Unowned)",
      rapidFireLevel: 1,
      plasmaDamageLevel: 1,
      overdriveLevel: 1,
      missilePodLevel: 1,
      shipTier: 1
    };
  }

  renderHangarModalUI();

  const modal = document.getElementById('modal-astro-hangar');
  if (modal) {
    // Top-layer Fullscreen DOM promotion:
    // When game-window-container is in native HTML5 Fullscreen on PC, promote modal into the
    // active fullscreen container so it renders on top of the fullscreen top-layer canvas.
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement;
    const targetParent = fsEl || document.body;
    if (modal.parentElement !== targetParent) {
      targetParent.appendChild(modal);
    }

    modal.classList.add('active');
    modal.style.display = 'flex';
    modal.style.pointerEvents = 'auto';
  }

  startHangarCanvasLoop();

  // Asynchronously query live Polygon contract for pilot's real on-chain fleet ONLY if authenticated
  const targetWallet = getActiveWalletAddress();
  if (targetWallet) {
    syncFleetFromChain(targetWallet);
  }
}

export function closeHangarModal() {
  mintRevealState = null;
  if (hangarAnimFrame) {
    cancelAnimationFrame(hangarAnimFrame);
    hangarAnimFrame = null;
  }
  const modal = document.getElementById('modal-astro-hangar');
  if (modal) {
    modal.classList.remove('active');
    modal.style.display = 'none';
    modal.style.pointerEvents = 'none';
    // Restore modal to document.body when closed
    if (modal.parentElement !== document.body) {
      document.body.appendChild(modal);
    }
  }
}

function ensureHangarModalVisible() {
  const modal = document.getElementById('modal-astro-hangar');
  if (!modal) return;
  const fsEl = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement;
  const targetParent = fsEl || document.body;
  if (modal.parentElement !== targetParent) {
    targetParent.appendChild(modal);
  }
  modal.classList.add('active');
  modal.style.display = 'flex';
  modal.style.pointerEvents = 'auto';
}

function getTraitRarityFlags(dna) {
  const num = parseInt(dna, 10) || 482915;
  const chassisPts  = [10, 10, 14, 14, 18];
  const wingsPts    = [10, 10, 14, 14, 18];
  const palPts      = [10, 14, 18, 14, 10];
  const canopyPts   = [14, 10, 10, 18];
  const thrusterPts = [10, 10, 14, 18];
  const decalPts    = [10, 18, 14, 10];

  return {
    chassis:  chassisPts[num % 5] === 18,
    wings:    wingsPts[Math.floor(num / 10) % 5] === 18,
    palette:  palPts[Math.floor(num / 100) % 5] === 18,
    canopy:   canopyPts[Math.floor(num / 1000) % 4] === 18,
    thruster: thrusterPts[Math.floor(num / 10000) % 4] === 18,
    decal:    decalPts[Math.floor(num / 100000) % 4] === 18
  };
}

export async function extractMintedShipsFromReceipt(receipt, contract) {
  if (!receipt || !Array.isArray(receipt.logs) || !contract || !contract.interface) return [];
  const targetContract = String(STARSHIP_CONTRACT_ADDRESS || '').toLowerCase();
  const zeroAddr = (window.ethers && window.ethers.ZeroAddress
    ? window.ethers.ZeroAddress
    : '0x0000000000000000000000000000000000000000').toLowerCase();

  const ships = [];
  const seenIds = new Set();
  const fallbackTokenIds = [];

  for (const log of receipt.logs) {
    if (!log || String(log.address || '').toLowerCase() !== targetContract) continue;
    let parsed = null;
    try {
      parsed = contract.interface.parseLog(log);
    } catch (_) {
      parsed = null;
    }
    if (!parsed) continue;

    if (parsed.name === 'StarshipMinted') {
      const tokenId = Number(parsed.args?.tokenId || 0);
      const shipDna = Number(parsed.args?.dna || 0);
      if (tokenId > 0 && shipDna > 0 && !seenIds.has(tokenId)) {
        seenIds.add(tokenId);
        const shipRarity = getStarshipRarity(shipDna);
        ships.push({
          tokenId,
          dna: shipDna,
          name: formatCanonicalShipName(parsed.args?.name, tokenId),
          rapidFireLevel: 1,
          plasmaDamageLevel: 1,
          overdriveLevel: 1,
          missilePodLevel: 1,
          shipTier: Number(parsed.args?.tier || 1),
          rarity: shipRarity.tier,
          baseEarnMultiplier: shipRarity.baseEarnMultiplier
        });
      }
    }

    if (parsed.name === 'Transfer') {
      const fromAddr = String(parsed.args?.from || '').toLowerCase();
      if (fromAddr === zeroAddr) {
        const candidateId = Number(parsed.args?.tokenId || 0);
        if (candidateId > 0 && !fallbackTokenIds.includes(candidateId)) {
          fallbackTokenIds.push(candidateId);
        }
      }
    }
  }

  const missingIds = fallbackTokenIds.filter(id => !seenIds.has(id));
  if (missingIds.length > 0 && typeof contract.getStarshipStats === 'function') {
    for (const tid of missingIds) {
      try {
        const stats = await contract.getStarshipStats(tid);
        const shipDna = Number(stats.dna || 0);
        if (shipDna > 0) {
          seenIds.add(tid);
          const shipRarity = getStarshipRarity(shipDna);
          ships.push({
            tokenId: tid,
            dna: shipDna,
            name: formatCanonicalShipName(stats.name, tid),
            rapidFireLevel: Number(stats.rapidFireLevel || 1),
            plasmaDamageLevel: Number(stats.plasmaDamageLevel || 1),
            overdriveLevel: Number(stats.overdriveLevel || 1),
            missilePodLevel: Number(stats.missilePodLevel || 1),
            shipTier: Number(stats.shipTier || 1),
            rarity: shipRarity.tier,
            baseEarnMultiplier: shipRarity.baseEarnMultiplier
          });
        }
      } catch (err) {
        console.warn(`[Hangar] Fallback getStarshipStats for #${tid} failed:`, err);
      }
    }
  }

  return ships;
}

async function extractMintedShipFromReceipt(receipt, contract) {
  const all = await extractMintedShipsFromReceipt(receipt, contract);
  return all.length > 0 ? all[0] : null;
}

function showMintForging(txHash = null, qty = 1) {
  mintRevealState = { phase: 'forging', txHash, qty };
  ensureHangarModalVisible();
  renderHangarModalUI();
}

export function selectRevealShip(idx) {
  if (!mintRevealState || !Array.isArray(mintRevealState.ships)) return;
  const clamped = Math.max(0, Math.min(mintRevealState.ships.length - 1, Number(idx) || 0));
  mintRevealState.selectedIdx = clamped;
  mintRevealState.ship = mintRevealState.ships[clamped];
  if (mintRevealState.ship) {
    selectedShipTokenId = mintRevealState.ship.tokenId || mintRevealState.ship.dna;
  }
  renderHangarModalUI();
}

export function showMintReveal(shipOrShips, txHash = null) {
  const rawList = Array.isArray(shipOrShips) ? shipOrShips.filter(s => s && s.dna) : (shipOrShips && shipOrShips.dna ? [shipOrShips] : []);
  if (rawList.length === 0) {
    mintRevealState = null;
    renderHangarModalUI();
    return;
  }
  // Sort multi-ship reveal best rarity/score first so players immediately spotlight their best pull!
  const sortedShips = rawList.slice().sort((a, b) => {
    const rA = getStarshipRarity(a.dna);
    const rB = getStarshipRarity(b.dna);
    const wA = RARITY_WEIGHT[rA?.tier] || 0;
    const wB = RARITY_WEIGHT[rB?.tier] || 0;
    if (wB !== wA) return wB - wA;
    return (rB?.score || 0) - (rA?.score || 0);
  });
  const primaryShip = sortedShips[0];
  mintRevealState = { phase: 'revealed', ship: primaryShip, ships: sortedShips, selectedIdx: 0, txHash };
  selectedShipTokenId = primaryShip.tokenId || primaryShip.dna;

  try {
    const rarity = getStarshipRarity(primaryShip.dna);
    if (rarity.tier === 'Celestial' || rarity.tier === 'Mythic' || rarity.tier === 'Legendary') {
      if (window.sfx && typeof window.sfx.playRelicFanfare === 'function') {
        window.sfx.playRelicFanfare();
      }
    } else if (window.sfx && typeof window.sfx.playSuccess === 'function') {
      window.sfx.playSuccess();
    }
  } catch (_) {}

  ensureHangarModalVisible();
  renderHangarModalUI();
}

export function shareMintedStarshipOnX() {
  const ship = (mintRevealState && mintRevealState.ship) ? mintRevealState.ship : getActivePreviewShip();
  if (!ship || !ship.dna) {
    triggerToast('No starship selected to share.', 'warning');
    return;
  }
  const rarity = getStarshipRarity(ship.dna);
  const baseMult = Number(rarity.baseEarnMultiplier || 1.1);
  const t3Mult = getTier3EarnMultiplier(rarity);
  const refUrl = (typeof getReferralShareUrl === 'function') ? getReferralShareUrl() : 'https://polygongaming.io/';
  const openSeaLine = (!ship.isDemo && ship.tokenId > 0 && STARSHIP_CONTRACT_ADDRESS)
    ? `\n⛵ OpenSea: https://opensea.io/assets/matic/${STARSHIP_CONTRACT_ADDRESS}/${ship.tokenId}`
    : '';
  const tweetText =
    `Just minted a ${rarity.badge} Starship (${rarity.score}/100) on @PossCrypto's Polygon Gaming! 🚀✨\n` +
    `🛸 ${ship.name} · ⚡ ${baseMult.toFixed(2)}x PGT Boost (up to ${t3Mult.toFixed(2)}x at Tier 3!)${openSeaLine}\n` +
    `Play & mint yours: ${refUrl}\n#PolygonGaming #Web3Gaming #Polygon #NFT`;

  const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
  window.open(intentUrl, '_blank', 'noopener,noreferrer');
}

export function dismissMintReveal(equipShip = false) {
  const revealedShip = mintRevealState?.ship || null;
  mintRevealState = null;

  if (revealedShip) {
    selectedShipTokenId = revealedShip.tokenId || revealedShip.dna;
    const filtered = getFilteredAndSortedFleet();
    const isVisibleInFilter = filtered.some(
      s => Number(s.tokenId) === Number(revealedShip.tokenId) || (s.dna && s.dna === revealedShip.dna)
    );
    if (!isVisibleInFilter) {
      fleetFilterRarity = 'all';
      fleetSearchQuery = '';
    }

    if (equipShip && !revealedShip.isDemo && revealedShip.tokenId > 0) {
      setEquippedStarship(revealedShip);
      const rarity = getStarshipRarity(revealedShip.dna);
      const mult = getShipEffectiveMultiplier(revealedShip);
      triggerToast(`🚀 Starship "${revealedShip.name}" [${rarity.badge}] is now equipped! ⚡ ${mult.toFixed(2)}x PGT Boost Active.`, 'success');
    }
  }

  renderHangarModalUI();
}

// Sync modal position if user toggles or exits HTML5 native fullscreen (e.g. presses ESC)
if (typeof document !== 'undefined') {
  const syncHangarModalTopLayer = () => {
    const modal = document.getElementById('modal-astro-hangar');
    if (!modal) return;
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement;
    if (fsEl) {
      if (modal.classList.contains('active') && modal.parentElement !== fsEl) {
        fsEl.appendChild(modal);
      }
    } else {
      if (modal.parentElement !== document.body) {
        document.body.appendChild(modal);
      }
    }
  };

  ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach(evt => {
    document.addEventListener(evt, syncHangarModalTopLayer);
  });
}

export function syncHangarButtonVisibility() {
  const btn = document.getElementById('btn-open-hangar');
  if (!btn) return;
  btn.style.display = 'inline-flex';
}

function getActivePreviewShip() {
  const filtered = getFilteredAndSortedFleet();
  if (filtered.length > 0) {
    if (selectedShipTokenId !== null) {
      const found = filtered.find(s => s.tokenId === selectedShipTokenId || (s.dna && s.dna === selectedShipTokenId));
      if (found) return found;
    }
    selectedShipTokenId = filtered[0].tokenId || filtered[0].dna;
    return filtered[0];
  }
  if (activeFleet && activeFleet.length > 0) {
    if (selectedShipTokenId !== null) {
      const found = activeFleet.find(s => s.tokenId === selectedShipTokenId || (s.dna && s.dna === selectedShipTokenId));
      if (found) return found;
    }
    selectedShipTokenId = activeFleet[0].tokenId || activeFleet[0].dna;
    return activeFleet[0];
  }
  return demoShip;
}

function startHangarCanvasLoop() {
  if (hangarAnimFrame) {
    cancelAnimationFrame(hangarAnimFrame);
    hangarAnimFrame = null;
  }

  const animate = () => {
    const isRevealMode = !!(mintRevealState && mintRevealState.phase === 'revealed' && mintRevealState.ship);
    const canvas = document.getElementById(isRevealMode ? 'hangar-reveal-canvas' : 'hangar-ship-canvas');
    if (!canvas) {
      hangarAnimFrame = null;
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      hangarAnimFrame = requestAnimationFrame(animate);
      return;
    }

    hangarAnimTime++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (isRevealMode) {
      const ship = mintRevealState.ship;
      const rarity = getStarshipRarity(ship.dna);
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;

      // Deep space backdrop + radial rarity aura glow
      ctx.fillStyle = '#030712';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const pulse = 0.85 + Math.sin(hangarAnimTime * 0.06) * 0.15;
      const auraRadius = Math.max(canvas.width, canvas.height) * 0.48 * pulse;
      const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, auraRadius);
      aura.addColorStop(0, `${rarity.color}44`);
      aura.addColorStop(0.45, `${rarity.color}18`);
      aura.addColorStop(1, 'rgba(3, 7, 18, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle cyber grid
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.07)';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvas.width; x += 24) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += 24) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
      }

      // Rarity-colored corner reticles
      ctx.strokeStyle = rarity.color;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2;
      const rLen = 14;
      ctx.beginPath(); ctx.moveTo(10, 10 + rLen); ctx.lineTo(10, 10); ctx.lineTo(10 + rLen, 10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, canvas.height - 10 - rLen); ctx.lineTo(10, canvas.height - 10); ctx.lineTo(10 + rLen, canvas.height - 10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(canvas.width - 10 - rLen, canvas.height - 10); ctx.lineTo(canvas.width - 10, canvas.height - 10); ctx.lineTo(canvas.width - 10, canvas.height - 10 - rLen); ctx.stroke();
      ctx.globalAlpha = 1;

      renderProceduralShip(
        ctx,
        cx,
        cy,
        ship.dna,
        1.85,
        0,
        hangarAnimTime,
        false
      );

      hangarAnimFrame = requestAnimationFrame(animate);
      return;
    }

    // Starfield grid
    ctx.fillStyle = '#030712';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 25) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 25) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }

    // Sci-Fi Hangar Bay Diagnostic Corner Reticles
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.3)';
    ctx.lineWidth = 1.5;
    const bLen = 12;
    // Top-Left
    ctx.beginPath(); ctx.moveTo(8, 8 + bLen); ctx.lineTo(8, 8); ctx.lineTo(8 + bLen, 8); ctx.stroke();
    // Bottom-Left
    ctx.beginPath(); ctx.moveTo(8, canvas.height - 8 - bLen); ctx.lineTo(8, canvas.height - 8); ctx.lineTo(8 + bLen, canvas.height - 8); ctx.stroke();
    // Bottom-Right
    ctx.beginPath(); ctx.moveTo(canvas.width - 8 - bLen, canvas.height - 8); ctx.lineTo(canvas.width - 8, canvas.height - 8); ctx.lineTo(canvas.width - 8, canvas.height - 8 - bLen); ctx.stroke();

    const ship = getActivePreviewShip();
    if (ship && ship.dna) {
      renderProceduralShip(
        ctx,
        canvas.width / 2,
        canvas.height / 2,
        ship.dna,
        1.55,
        0,
        hangarAnimTime,
        false
      );
    }

    hangarAnimFrame = requestAnimationFrame(animate);
  };

  hangarAnimFrame = requestAnimationFrame(animate);
}

function renderHangarModalUI() {
  const container = document.getElementById('hangar-modal-content');
  if (!container) return;

  // Post-mint Forging & Reveal Showcase (takes priority so background sync never clobbers it)
  if (mintRevealState) {
    if (mintRevealState.phase === 'forging') {
      if (hangarAnimFrame) {
        cancelAnimationFrame(hangarAnimFrame);
        hangarAnimFrame = null;
      }
      const txHash = mintRevealState.txHash ? String(mintRevealState.txHash) : '';
      const forgingQty = Math.max(1, Number(mintRevealState.qty) || 1);
      const safeTxUrl = /^0x[a-fA-F0-9]{64}$/.test(txHash) ? `https://polygonscan.com/tx/${txHash}` : '';
      container.innerHTML = `
        <button onclick="window.PolyHangar.closeHangarModal()" class="btn-modal-close" style="position: absolute; top: 0.85rem; right: 0.85rem; background: none; border: none; color: var(--text-dim); font-size: 1.6rem; cursor: pointer; line-height: 1; z-index: 10; padding: 0.2rem 0.5rem;" title="Close Hangar">&times;</button>
        <div class="hangar-reveal-shell" style="padding: 2.25rem 1rem 1.75rem; text-align: center;">
          <div class="hangar-forge-pulse" style="font-size: 4rem; filter: drop-shadow(0 0 18px rgba(0, 240, 255, 0.55));">🛸</div>
          <div style="font-size: 0.72rem; font-weight: 900; letter-spacing: 1.5px; color: #00f0ff; text-transform: uppercase;">On-Chain Shipyard Active</div>
          <h2 style="margin: 0; font-size: 1.45rem; color: #fff; text-shadow: 0 0 14px rgba(0, 240, 255, 0.35);">Forging ${forgingQty > 1 ? `${forgingQty} Starships` : 'Your Starship'} On-Chain...</h2>
          <p style="margin: 0; max-width: 440px; font-size: 0.85rem; color: #94a3b8; line-height: 1.5;">
            Polygon is generating ${forgingQty > 1 ? `${forgingQty} unique 6-layer procedural DNAs` : 'your unique 6-layer procedural DNA'} and permanently minting your Starship NFT${forgingQty > 1 ? 's' : ''}. Your reveal preview will appear automatically as soon as the block confirms.
          </p>
          ${safeTxUrl ? `
            <a href="${safeTxUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-flex; align-items: center; gap: 0.35rem; margin-top: 0.35rem; padding: 0.42rem 0.85rem; border-radius: 8px; background: rgba(0, 240, 255, 0.1); border: 1px solid rgba(0, 240, 255, 0.35); color: #00f0ff; font-size: 0.78rem; font-weight: 700; text-decoration: none;">
              <span>🔗 View Transaction on PolygonScan ↗</span>
            </a>
          ` : ''}
        </div>
      `;
      return;
    }

    if (mintRevealState.phase === 'revealed' && mintRevealState.ship) {
      const ship = mintRevealState.ship;
      const batchShips = Array.isArray(mintRevealState.ships) ? mintRevealState.ships : [ship];
      const activeIdx = Number(mintRevealState.selectedIdx) || 0;
      const t = decodeDNA(ship.dna);
      const p = t.palette;
      const rarity = getStarshipRarity(ship.dna);
      const flags = getTraitRarityFlags(ship.dna);
      const equippedShip = getEquippedStarship();
      const isCurrentlyEquipped = equippedShip && Number(equippedShip.tokenId) === Number(ship.tokenId);
      const baseEarnMultiplier = rarity.baseEarnMultiplier || 1.1;
      const t3PotentialMultiplier = getTier3EarnMultiplier(rarity);
      const bonusPct = Math.round((baseEarnMultiplier - 1) * 100);
      const txHash = mintRevealState.txHash ? String(mintRevealState.txHash) : '';
      const safeTxUrl = /^0x[a-fA-F0-9]{64}$/.test(txHash) ? `https://polygonscan.com/tx/${txHash}` : '';
      const openSeaUrl = (STARSHIP_CONTRACT_ADDRESS && ship.tokenId)
        ? `https://opensea.io/assets/matic/${STARSHIP_CONTRACT_ADDRESS}/${ship.tokenId}`
        : '';

      const batchStripHtml = batchShips.length > 1 ? `
        <div style="width:100%; background:rgba(0,240,255,0.05); border:1px solid rgba(0,240,255,0.22); border-radius:10px; padding:0.5rem 0.65rem; margin-bottom:0.25rem;">
          <div style="font-size:0.68rem; font-weight:900; color:#00f0ff; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:0.38rem;">
            🎉 ${batchShips.length}× Batch Mint Complete — Click Any Ship to Inspect (${activeIdx + 1} / ${batchShips.length})
          </div>
          <div style="display:flex; gap:0.38rem; overflow-x:auto; padding-bottom:0.2rem;">
            ${batchShips.map((bs, bIdx) => {
              const br = getStarshipRarity(bs.dna);
              const isSel = bIdx === activeIdx;
              return `
                <button type="button" onclick="window.PolyHangar.selectRevealShip(${bIdx})" style="flex-shrink:0; padding:0.3rem 0.58rem; border-radius:7px; cursor:pointer; background:${isSel ? br.bg : 'rgba(255,255,255,0.04)'}; border:1px solid ${isSel ? br.border : 'rgba(255,255,255,0.14)'}; color:${isSel ? br.color : '#cbd5e1'}; font-size:0.7rem; font-weight:800; display:flex; align-items:center; gap:0.3rem;">
                  <span>#${bs.tokenId}</span>
                  <span style="font-size:0.6rem; padding:1px 4px; border-radius:3px; background:rgba(0,0,0,0.4); color:${br.color}; font-weight:900;">${br.badge}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      ` : '';

      const traitItems = [
        { label: 'Chassis', value: t.chassis.name, rare: flags.chassis, color: '#fff' },
        { label: 'Wings', value: t.wings.name, rare: flags.wings, color: '#fff' },
        { label: 'Palette', value: p.name, rare: flags.palette, color: p.primary },
        { label: 'Canopy', value: t.canopy.name, rare: flags.canopy, color: '#fff' },
        { label: 'Thrusters', value: t.thruster.name, rare: flags.thruster, color: '#fff' },
        { label: 'Decals', value: t.decal.name, rare: flags.decal, color: '#fff' }
      ];

      container.innerHTML = `
        <button onclick="window.PolyHangar.dismissMintReveal(false)" class="btn-modal-close" style="position: absolute; top: 0.85rem; right: 0.85rem; background: none; border: none; color: var(--text-dim); font-size: 1.6rem; cursor: pointer; line-height: 1; z-index: 10; padding: 0.2rem 0.5rem;" title="Return to Hangar">&times;</button>

        <div class="hangar-reveal-shell" style="padding-top: 0.25rem;">
          ${batchStripHtml}
          <div style="text-align: center; display: flex; flex-direction: column; align-items: center; gap: 0.35rem; padding: 0 2rem;">
            <div style="font-size: 0.72rem; font-weight: 900; letter-spacing: 1.4px; color: ${rarity.color}; text-transform: uppercase; padding: 0.22rem 0.75rem; border-radius: 999px; background: ${rarity.bg}; border: 1px solid ${rarity.border};">
              ✨ New Starship Minted On Polygon ✨
            </div>
            <div style="display: flex; align-items: center; justify-content: center; gap: 0.5rem; flex-wrap: wrap; margin-top: 0.15rem;">
              <h2 style="margin: 0; font-size: 1.5rem; color: #fff; text-shadow: 0 0 14px ${rarity.color}55;">${escapeHtml(ship.name || `Starship #${ship.tokenId}`)}</h2>
              <span style="font-size: 0.72rem; font-weight: 900; padding: 0.2rem 0.6rem; border-radius: 5px; background: ${rarity.bg}; color: ${rarity.color}; border: 1px solid ${rarity.border}; letter-spacing: 0.6px;">
                ${rarity.badge}
              </span>
            </div>
            <div style="font-size: 0.78rem; color: #cbd5e1; display: flex; flex-wrap: wrap; justify-content: center; gap: 0.45rem; align-items: center;">
              <span>Score: <strong style="color: ${rarity.color};">${rarity.score}/100</strong></span>
              <span style="opacity: 0.45;">&bull;</span>
              <span>⚡ <strong style="color: #ffd700;">${baseEarnMultiplier.toFixed(2)}x PGT Boost (+${bonusPct}%)</strong> <span style="color: #94a3b8;">&bull; Up to ${t3PotentialMultiplier.toFixed(2)}x at Tier 3+</span></span>
            </div>
          </div>

          <div style="position: relative; width: 100%; max-width: 360px; aspect-ratio: 4/3; border-radius: 12px; overflow: hidden; border: 1.5px solid ${rarity.border}; background: #030712; box-shadow: 0 0 28px ${rarity.color}33;">
            <canvas id="hangar-reveal-canvas" width="360" height="270" style="width: 100%; height: 100%; display: block;"></canvas>
            <div style="position: absolute; top: 10px; right: 10px; z-index: 5; pointer-events: none; display: flex; align-items: center; gap: 5px; background: rgba(3, 7, 18, 0.88); border: 1px solid ${rarity.border}; box-shadow: 0 0 12px ${rarity.color}44; padding: 3px 8px; border-radius: 6px; backdrop-filter: blur(8px);">
              <span style="font-size: 0.85rem; line-height: 1;">⚡</span>
              <div style="display: flex; flex-direction: column; align-items: flex-end; line-height: 1.1;">
                <span style="font-size: 0.82rem; font-weight: 900; color: #ffd700; font-family: monospace;">${baseEarnMultiplier.toFixed(2)}x <span style="font-size: 0.62rem; color: #00ff88;">(+${bonusPct}%)</span></span>
                <span style="font-size: 0.5rem; font-weight: 800; color: rgba(255,255,255,0.72); letter-spacing: 0.4px; text-transform: uppercase;">${rarity.tier} Boost</span>
              </div>
            </div>
          </div>

          <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0.5rem; font-size: 0.75rem; font-family: monospace; color: #94a3b8;">
            <span>Token <strong style="color: #fff;">#${escapeHtml(String(ship.tokenId || '--'))}</strong></span>
            <span style="opacity: 0.4;">&bull;</span>
            <span>DNA <strong style="color: var(--color-accent);">#${escapeHtml(String(ship.dna))}</strong></span>
            <span style="opacity: 0.4;">&bull;</span>
            <span>Tier <strong style="color: #ffd700;">${Number(ship.shipTier || 1)}</strong></span>
            <span style="opacity: 0.4;">&bull;</span>
            <span>🔥 <strong style="color: ${rarity.color};">${escapeHtml(rarity.flameName)}</strong></span>
            ${openSeaUrl ? `
              <a href="${openSeaUrl}" target="_blank" rel="noopener noreferrer" style="font-family: inherit; font-weight: 700; padding: 0.18rem 0.5rem; border-radius: 5px; background: rgba(32, 129, 226, 0.16); border: 1px solid rgba(32, 129, 226, 0.42); color: #38bdf8; text-decoration: none;">⛵ OpenSea ↗</a>
            ` : ''}
            ${safeTxUrl ? `
              <a href="${safeTxUrl}" target="_blank" rel="noopener noreferrer" style="font-family: inherit; font-weight: 700; padding: 0.18rem 0.5rem; border-radius: 5px; background: rgba(0, 240, 255, 0.1); border: 1px solid rgba(0, 240, 255, 0.3); color: #00f0ff; text-decoration: none;">🔗 PolygonScan ↗</a>
            ` : ''}
          </div>

          <div style="width: 100%; background: rgba(0, 0, 0, 0.38); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; padding: 0.75rem;">
            <div style="font-size: 0.7rem; font-weight: 800; color: var(--color-primary); text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 0.5rem; display: flex; justify-content: space-between; align-items: center;">
              <span>🧬 6-Layer On-Chain Traits</span>
              <span style="font-size: 0.64rem; color: #ffd700; font-weight: 700;">★ = Top-Tier Roll</span>
            </div>
            <div class="hangar-reveal-traits-grid">
              ${traitItems.map(item => `
                <div style="background: ${item.rare ? 'rgba(255, 215, 0, 0.08)' : 'rgba(255, 255, 255, 0.03)'}; border: 1px solid ${item.rare ? 'rgba(255, 215, 0, 0.42)' : 'rgba(255, 255, 255, 0.08)'}; border-radius: 7px; padding: 0.42rem 0.55rem; text-align: left;">
                  <div style="font-size: 0.62rem; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.4px; display: flex; justify-content: space-between; align-items: center;">
                    <span>${item.label}</span>
                    ${item.rare ? `<span style="color: #ffd700; font-weight: 900;" title="Top-tier trait roll">★</span>` : ''}
                  </div>
                  <div style="font-size: 0.76rem; font-weight: 800; color: ${item.color}; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(item.value)}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="hangar-reveal-actions">
            ${isCurrentlyEquipped ? `
              <button onclick="window.PolyHangar.dismissMintReveal(false)" style="flex: 1.5; min-width: 190px; padding: 0.7rem 0.9rem; font-size: 0.85rem; font-weight: 800; border-radius: 8px; border: 1px solid #00ff88; background: rgba(0, 255, 136, 0.18); color: #00ff88; cursor: pointer; box-shadow: 0 0 14px rgba(0, 255, 136, 0.25);">
                ✅ Equipped — Open Hangar &amp; Upgrades
              </button>
            ` : `
              <button onclick="window.PolyHangar.dismissMintReveal(true)" style="flex: 1.4; min-width: 170px; padding: 0.7rem 0.9rem; font-size: 0.85rem; font-weight: 800; border-radius: 8px; border: none; background: linear-gradient(135deg, #00f0ff, #00ff88); color: #000; cursor: pointer; box-shadow: 0 0 16px rgba(0, 240, 255, 0.35);">
                🚀 Equip Starship Now
              </button>
              <button onclick="window.PolyHangar.dismissMintReveal(false)" style="flex: 1; min-width: 135px; padding: 0.7rem 0.8rem; font-size: 0.82rem; font-weight: 800; border-radius: 8px; border: 1px solid rgba(0, 240, 255, 0.4); background: rgba(0, 240, 255, 0.1); color: #00f0ff; cursor: pointer;">
                🛸 View in Hangar
              </button>
            `}
            <button onclick="window.PolyHangar.mintNewStarship()" style="flex: 1; min-width: 165px; padding: 0.7rem 0.8rem; font-size: 0.82rem; font-weight: 800; border-radius: 8px; border: 1px dashed #00ff88; background: rgba(0, 255, 136, 0.1); color: #00ff88; cursor: pointer;">
              ➕ Mint ${hangarMintQuantity}× (${(hangarMintQuantity * 2).toFixed(1)} POL)
            </button>
            <button onclick="window.PolyHangar.shareMintedStarshipOnX()" style="flex: 0.85; min-width: 135px; padding: 0.7rem 0.8rem; font-size: 0.82rem; font-weight: 800; border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.35); background: rgba(255, 255, 255, 0.08); color: #fff; cursor: pointer;" title="Share your newly minted Starship on X (with your referral link)">
              𝕏 Share Mint
            </button>
          </div>
        </div>
      `;

      startHangarCanvasLoop();
      return;
    }
  }

  const ship = getActivePreviewShip();
  if (!ship) return;

  // Preserve search input focus & cursor if user is actively typing
  const searchInputActive = document.activeElement && document.activeElement.id === 'hangar-fleet-search-input';
  const cursorStart = searchInputActive ? document.activeElement.selectionStart : null;
  const cursorEnd = searchInputActive ? document.activeElement.selectionEnd : null;

  const t = decodeDNA(ship.dna);
  const p = t.palette;
  const rarity = getStarshipRarity(ship.dna);
  const isDemo = !!ship.isDemo;
  const equippedShip = getEquippedStarship();
  const isCurrentlyEquipped = equippedShip && (equippedShip.tokenId === ship.tokenId || equippedShip.dna === ship.dna);
  const isTier3Plus = (
    (ship.shipTier || 1) >= 3 ||
    (
      (ship.rapidFireLevel || 1) >= 3 &&
      (ship.plasmaDamageLevel || 1) >= 3 &&
      (ship.overdriveLevel || 1) >= 3 &&
      (ship.missilePodLevel || 1) >= 3
    )
  );
  const t3ModulesCount = [ship.rapidFireLevel, ship.plasmaDamageLevel, ship.overdriveLevel, ship.missilePodLevel].filter(l => (l || 1) >= 3).length;
  const baseEarnMultiplier = rarity.baseEarnMultiplier || 1.1;
  const tierEarnMultiplier = isTier3Plus
    ? getTier3EarnMultiplier(rarity)
    : baseEarnMultiplier;
  const t3PotentialMultiplier = getTier3EarnMultiplier(rarity);
  const bonusPct = Math.round((tierEarnMultiplier - 1) * 100);

  // Compute filtered & sorted fleet
  const filteredFleet = getFilteredAndSortedFleet();
  const currentFilteredIndex = filteredFleet.findIndex(s => s.tokenId === ship.tokenId || (s.dna && s.dna === ship.dna));

  // Compute live rarity counts for filter chips
  const counts = {
    all: activeFleet.length,
    Celestial: 0,
    Mythic: 0,
    Legendary: 0,
    Epic: 0,
    Rare: 0,
    equipped: 0,
    t3: 0
  };
  activeFleet.forEach(s => {
    const r = getStarshipRarity(s.dna);
    if (r && r.tier && counts[r.tier] !== undefined) {
      counts[r.tier]++;
    }
    if (equippedShip && (s.tokenId === equippedShip.tokenId || s.dna === equippedShip.dna)) {
      counts.equipped++;
    }
    const isT3 = (s.shipTier || 1) >= 3 || (
      (s.rapidFireLevel || 1) >= 3 &&
      (s.plasmaDamageLevel || 1) >= 3 &&
      (s.overdriveLevel || 1) >= 3 &&
      (s.missilePodLevel || 1) >= 3
    );
    if (isT3) {
      counts.t3++;
    }
  });

  const isFilterActive = (fleetFilterRarity !== 'all' || fleetSearchQuery.trim() !== '' || fleetSortBy !== 'multiplier_desc');

  // Fleet Navigation Tabs / Switcher Pills with Search, Filter & Sort Toolbar
  let fleetSelectorHtml = '';
  if (activeFleet.length > 0) {
    const filterToolbarHtml = `
      <div style="background: rgba(0, 240, 255, 0.03); border: 1px solid rgba(0, 240, 255, 0.16); border-radius: 10px; padding: 0.55rem 0.75rem; margin-bottom: 0.65rem; display: flex; flex-direction: column; gap: 0.5rem;">
        <!-- Search & Sort Row -->
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
          <!-- Search Box -->
          <div style="position: relative; flex: 1; min-width: 175px; max-width: 320px;">
            <input 
              type="text" 
              id="hangar-fleet-search-input" 
              value="${escapeHtml(fleetSearchQuery)}" 
              placeholder="🔍 Search #ID, name, trait..." 
              oninput="window.PolyHangar.setFleetSearch(this.value)"
              style="width: 100%; box-sizing: border-box; background: rgba(0, 0, 0, 0.6); border: 1px solid rgba(0, 240, 255, 0.35); border-radius: 6px; padding: 0.35rem 1.8rem 0.35rem 0.65rem; color: #fff; font-size: 0.75rem; outline: none; transition: border-color 0.2s;"
              onfocus="this.style.borderColor='var(--color-primary)';"
              onblur="this.style.borderColor='rgba(0, 240, 255, 0.35)';"
            />
            ${fleetSearchQuery ? `
              <button onclick="window.PolyHangar.clearFleetSearch()" style="position: absolute; right: 0.4rem; top: 50%; transform: translateY(-50%); background: none; border: none; color: #94a3b8; font-size: 0.85rem; cursor: pointer; padding: 0 0.2rem; line-height: 1;" title="Clear search">✕</button>
            ` : ''}
          </div>

          <!-- Sort Controls & Reset -->
          <div style="display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap;">
            <div style="display: flex; align-items: center; gap: 0.3rem;">
              <span style="font-size: 0.7rem; color: #94a3b8; font-weight: 700;">Sort:</span>
              <select 
                id="hangar-fleet-sort-select" 
                onchange="window.PolyHangar.setFleetSort(this.value)"
                style="background: rgba(0, 0, 0, 0.7); border: 1px solid rgba(0, 240, 255, 0.35); border-radius: 6px; padding: 0.35rem 0.55rem; color: #00f0ff; font-size: 0.74rem; font-weight: 700; outline: none; cursor: pointer;"
              >
                <option value="multiplier_desc" ${fleetSortBy === 'multiplier_desc' ? 'selected' : ''}>⚡ Multiplier (High → Low)</option>
                <option value="rarity_desc" ${fleetSortBy === 'rarity_desc' ? 'selected' : ''}>🏆 Rarity (Celestial → Rare)</option>
                <option value="token_asc" ${fleetSortBy === 'token_asc' ? 'selected' : ''}>🔢 Token # (Low → High)</option>
                <option value="token_desc" ${fleetSortBy === 'token_desc' ? 'selected' : ''}>🔢 Token # (High → Low)</option>
                <option value="tier_desc" ${fleetSortBy === 'tier_desc' ? 'selected' : ''}>🛡️ Hull Tier (T5 → T1)</option>
              </select>
            </div>
            ${isFilterActive ? `
              <button onclick="window.PolyHangar.resetFleetFilters()" style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.2); color: #cbd5e1; border-radius: 6px; padding: 0.35rem 0.6rem; font-size: 0.72rem; font-weight: 700; cursor: pointer; transition: all 0.2s;" title="Reset all filters & sorting">↺ Reset</button>
            ` : ''}
          </div>
        </div>

        <!-- Rarity & Status Filter Chips -->
        <div style="display: flex; gap: 0.35rem; flex-wrap: wrap; align-items: center;">
          ${[
            { key: 'all', label: 'All', count: counts.all, color: '#00f0ff', bg: 'rgba(0,240,255,0.15)', border: 'rgba(0,240,255,0.4)' },
            { key: 'Celestial', label: '🌌 Celestial', count: counts.Celestial, color: '#e0f2fe', bg: 'rgba(240,171,252,0.22)', border: 'rgba(240,171,252,0.65)' },
            { key: 'Mythic', label: '👑 Mythic', count: counts.Mythic, color: '#ff0055', bg: 'rgba(255,0,85,0.2)', border: 'rgba(255,0,85,0.5)' },
            { key: 'Legendary', label: '⚡ Legendary', count: counts.Legendary, color: '#ffd700', bg: 'rgba(255,215,0,0.18)', border: 'rgba(255,215,0,0.5)' },
            { key: 'Epic', label: '🔮 Epic', count: counts.Epic, color: '#bd00ff', bg: 'rgba(189,0,255,0.18)', border: 'rgba(189,0,255,0.5)' },
            { key: 'Rare', label: '🔷 Rare', count: counts.Rare, color: '#00f0ff', bg: 'rgba(0,240,255,0.15)', border: 'rgba(0,240,255,0.4)' },
            { key: 'equipped', label: '🚀 Equipped', count: counts.equipped, color: '#00ff88', bg: 'rgba(0,255,136,0.18)', border: 'rgba(0,255,136,0.5)' },
            { key: 't3', label: '🔥 T3+ Tuned', count: counts.t3, color: '#ff7700', bg: 'rgba(255,119,0,0.18)', border: 'rgba(255,119,0,0.5)' },
          ].map(chip => {
            const isSelected = fleetFilterRarity === chip.key;
            const isDisabled = chip.count === 0 && chip.key !== 'all';
            return `
              <button 
                onclick="window.PolyHangar.setFleetFilter('${chip.key}')" 
                style="padding: 0.22rem 0.55rem; font-size: 0.7rem; font-weight: 800; border-radius: 6px; cursor: ${isDisabled ? 'default' : 'pointer'}; opacity: ${isDisabled ? '0.4' : '1'}; display: flex; align-items: center; gap: 0.35rem; transition: all 0.2s; background: ${isSelected ? chip.bg : 'rgba(255,255,255,0.03)'}; border: 1px solid ${isSelected ? chip.border : 'rgba(255,255,255,0.12)'}; color: ${isSelected ? chip.color : '#94a3b8'}; box-shadow: ${isSelected ? `0 0 8px ${chip.border}` : 'none'};"
                title="Filter by ${chip.label} (${chip.count} ships)"
              >
                <span>${chip.label}</span>
                <span style="font-size: 0.62rem; padding: 1px 4px; border-radius: 3px; background: rgba(0,0,0,0.35); color: ${isSelected ? chip.color : '#fff'}; font-family: monospace;">${chip.count}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    fleetSelectorHtml = `
      ${filterToolbarHtml}
      <div style="position: relative; display: flex; align-items: center; width: 100%; margin-bottom: 0.75rem; border-bottom: 1px dashed rgba(255,255,255,0.1); padding-bottom: 0.4rem; gap: 0.35rem;">
        ${filteredFleet.length > 3 ? `
          <button onclick="window.PolyHangar.scrollFleetStrip(-1)" style="flex-shrink: 0; background: rgba(0,240,255,0.08); border: 1px solid rgba(0,240,255,0.25); color: #00f0ff; border-radius: 6px; padding: 0.35rem 0.55rem; cursor: pointer; font-weight: 900; font-size: 0.75rem; transition: all 0.2s; line-height: 1;" title="Scroll Left (Previous Ships)">◀</button>
        ` : ''}
        <div id="hangar-fleet-strip" style="display: flex; gap: 0.45rem; flex-wrap: nowrap; overflow-x: auto; overflow-y: hidden; width: 100%; padding: 0.15rem 0.1rem 0.35rem 0.1rem; align-items: center; scrollbar-width: thin; scrollbar-color: rgba(0,240,255,0.4) transparent; -webkit-overflow-scrolling: touch; scroll-behavior: smooth;">
          ${filteredFleet.length === 0 ? `
            <div style="padding: 0.6rem 0.8rem; background: rgba(255,255,255,0.03); border: 1px dashed rgba(255,255,255,0.15); border-radius: 8px; width: 100%; display: flex; align-items: center; justify-content: space-between; font-size: 0.78rem; color: #94a3b8;">
              <span>🔍 No starships match your filter criteria.</span>
              <button onclick="window.PolyHangar.resetFleetFilters()" style="background: rgba(0,240,255,0.1); border: 1px solid var(--color-primary); color: #00f0ff; border-radius: 6px; padding: 0.25rem 0.6rem; font-size: 0.72rem; font-weight: 800; cursor: pointer;">Show All Ships</button>
            </div>
          ` : filteredFleet.map((s) => {
            const isSelected = (ship && (ship.tokenId === s.tokenId || (ship.dna && ship.dna === s.dna)));
            const isEq = equippedShip && (equippedShip.tokenId === s.tokenId || equippedShip.dna === s.dna);
            const sRarity = getStarshipRarity(s.dna);
            const sIsT3 = (s.shipTier || 1) >= 3 || (
              (s.rapidFireLevel || 1) >= 3 &&
              (s.plasmaDamageLevel || 1) >= 3 &&
              (s.overdriveLevel || 1) >= 3 &&
              (s.missilePodLevel || 1) >= 3
            );
            const sBase = sRarity.baseEarnMultiplier || 1.1;
            const sMult = sIsT3 ? getTier3EarnMultiplier(sRarity) : sBase;
            const tabId = `fleet-tab-${s.tokenId || s.dna}`;
            const selArg = s.tokenId ? s.tokenId : `'${s.dna}'`;
            return `
              <button id="${tabId}" onclick="window.PolyHangar.selectShip(${selArg})" style="flex-shrink: 0; padding: 0.38rem 0.75rem; font-size: 0.75rem; font-weight: 800; border-radius: 8px; cursor: pointer; white-space: nowrap; display: flex; align-items: center; gap: 0.45rem; transition: all 0.2s; background: ${isSelected ? 'rgba(0,240,255,0.2)' : 'rgba(255,255,255,0.04)'}; border: 1px solid ${isSelected ? 'var(--color-primary)' : 'rgba(255,255,255,0.15)'}; color: ${isSelected ? '#00f0ff' : '#94a3b8'}; box-shadow: ${isSelected ? '0 0 10px rgba(0,240,255,0.3)' : 'none'};">
                <span>🛸 ${s.name || `Ship #${s.tokenId}`}</span>
                <span style="font-size: 0.62rem; padding: 1px 4px; border-radius: 3px; background: ${sRarity.bg}; color: ${sRarity.color}; border: 1px solid ${sRarity.border}; font-weight: 900;">${sRarity.badge}</span>
                <span style="font-size: 0.65rem; padding: 1px 4px; border-radius: 3px; background: rgba(255,255,255,0.1); color: #ffd700;">T${s.shipTier || 1}</span>
                <span style="font-size: 0.65rem; padding: 1px 5px; border-radius: 3px; background: rgba(255,215,0,0.12); color: #ffd700; border: 1px solid rgba(255,215,0,0.35); font-weight: 900; font-family: monospace;" title="Total Ship Multiplier: ${sMult.toFixed(2)}x">⚡ ${sMult.toFixed(2)}x</span>
                ${isEq ? `<span style="font-size: 0.65rem; background: var(--color-success); color: #000; padding: 1px 4px; border-radius: 3px; font-weight: 900;">ACTIVE</span>` : ''}
              </button>
            `;
          }).join('')}
        </div>
        ${filteredFleet.length > 3 ? `
          <button onclick="window.PolyHangar.scrollFleetStrip(1)" style="flex-shrink: 0; background: rgba(0,240,255,0.08); border: 1px solid rgba(0,240,255,0.25); color: #00f0ff; border-radius: 6px; padding: 0.35rem 0.55rem; cursor: pointer; font-weight: 900; font-size: 0.75rem; transition: all 0.2s; line-height: 1;" title="Scroll Right (More Ships)">▶</button>
        ` : ''}
      </div>
    `;
  } else {
    fleetSelectorHtml = `
      <div style="background: rgba(255,180,0,0.12); border: 1px solid rgba(255,180,0,0.35); padding: 0.65rem 0.85rem; border-radius: 8px; margin-bottom: 0.75rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.6rem;">
        <div style="display: flex; flex-direction: column; gap: 0.2rem; max-width: 440px;">
          <div style="font-size: 0.78rem; color: #ffd700; font-weight: 800; display: flex; align-items: center; gap: 0.35rem;">
            <span>⚠️ DEMO PREVIEW — NO SHIP EQUIPPED</span>
          </div>
          <div style="font-size: 0.72rem; color: #cbd5e1; line-height: 1.35;">
            Procedural preview mode. Mint a starship on Polygon to equip, fly in Astro-Dodge, and unlock permanent PGT earn multipliers!
          </div>
        </div>
        <div style="display: flex; gap: 0.4rem; align-items: center;">
          <button onclick="window.PolyHangar.mintNewStarship()" style="font-size: 0.75rem; font-weight: 800; padding: 0.45rem 0.85rem; background: linear-gradient(135deg, #00f0ff, #00ff88); color: #000; border: none; border-radius: 6px; cursor: pointer; box-shadow: 0 0 10px rgba(0,240,255,0.3);">
            🚀 Mint Starship (2.0 POL)
          </button>
          <button onclick="window.PolyHangar.syncFleetFromChain(null, true)" title="Check Polygon for recently purchased ships" style="font-size: 0.75rem; font-weight: 800; padding: 0.45rem 0.75rem; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.2); color: #fff; border-radius: 6px; cursor: pointer;">
            🔄 Sync On-Chain
          </button>
        </div>
      </div>
    `;
  }

  container.innerHTML = `
    <button onclick="window.PolyHangar.closeHangarModal()" class="btn-modal-close" style="position: absolute; top: 0.85rem; right: 0.85rem; background: none; border: none; color: var(--text-dim); font-size: 1.6rem; cursor: pointer; line-height: 1; z-index: 10; padding: 0.2rem 0.5rem; transition: color 0.2s;" onmouseover="this.style.color='#fff'" onmouseout="this.style.color='var(--text-dim)'" title="Close Hangar">&times;</button>

    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(0,240,255,0.25); padding-bottom: 0.75rem; margin-bottom: 0.75rem; flex-wrap: wrap; gap: 0.5rem;">
      <div style="display: flex; align-items: center; gap: 0.6rem;">
        <span style="font-size: 1.5rem;">🛸</span>
        <div>
          <h2 style="font-size: 1.25rem; color: var(--color-primary); margin: 0; text-shadow: 0 0 10px rgba(0,240,255,0.4);">Starship Hangar & Tuning Bay</h2>
          <span style="font-size: 0.72rem; color: ${isDemo ? 'var(--color-warning)' : 'var(--color-success)'}; font-weight: 700;">
            ${isDemo ? '⭐ Demo Fleet Preview (Simulator)' : `🔒 Fleet: ${activeFleet.length} Active Ship(s)`}
          </span>
        </div>
      </div>
      <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 0.45rem; padding-right: 2.2rem;">
        <div style="display: inline-flex; align-items: center; background: rgba(0,240,255,0.08); border: 1px solid rgba(0,240,255,0.32); border-radius: 8px; padding: 2px; gap: 2px;">
          ${[1, 5, 10].map(q => `
            <button type="button" onclick="window.PolyHangar.setMintQuantity(${q})" style="padding: 0.25rem 0.48rem; font-size: 0.72rem; font-weight: 900; border-radius: 6px; border: none; cursor: pointer; background: ${hangarMintQuantity === q ? 'linear-gradient(135deg, #00f0ff, #00ff88)' : 'transparent'}; color: ${hangarMintQuantity === q ? '#000' : '#94a3b8'};">${q}×</button>
          `).join('')}
        </div>
        <button onclick="window.PolyHangar.mintNewStarship()" style="padding: 0.38rem 0.8rem; font-size: 0.78rem; font-weight: 800; border-radius: 8px; cursor: pointer; background: linear-gradient(135deg, #00f0ff, #00ff88); color: #000; border: none; box-shadow: 0 0 12px rgba(0,240,255,0.4); display: flex; align-items: center; gap: 0.35rem; transition: transform 0.15s ease;" title="Mint ${hangarMintQuantity} procedural starship(s) on Polygon (${(hangarMintQuantity * 2).toFixed(1)} POL)">
          <span>🚀 Mint ${hangarMintQuantity}× (${(hangarMintQuantity * 2).toFixed(1)} POL)</span>
        </button>
        <button type="button" onclick="if(window.PolyHangar) window.PolyHangar.closeHangarModal(); if(window.openStarshipLeaderboard) window.openStarshipLeaderboard(); else if(window.switchTab) window.switchTab('holders');" title="View Top 10 Upgraded Starship NFTs &amp; OpenSea Listings" style="padding: 0.38rem 0.65rem; font-size: 0.78rem; font-weight: 800; border-radius: 8px; cursor: pointer; background: rgba(255, 215, 0, 0.14); border: 1px solid rgba(255, 215, 0, 0.45); color: #ffd700; display: flex; align-items: center; gap: 0.3rem;">
          <span>🏆 Top 10 Ships</span>
        </button>
        <button onclick="window.PolyHangar.syncFleetFromChain(null, true)" title="Query Polygon blockchain to refresh your fleet (syncs OpenSea buys/sales)" style="padding: 0.38rem 0.65rem; font-size: 0.78rem; font-weight: 700; border-radius: 8px; cursor: pointer; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.2); color: #cbd5e1; display: flex; align-items: center; gap: 0.3rem;">
          <span>🔄 Sync</span>
        </button>
        <a href="https://opensea.io/collection/polygame-starship-fleet" target="_blank" rel="noopener noreferrer" title="View Starship Fleet on OpenSea" style="padding: 0.38rem 0.65rem; font-size: 0.78rem; font-weight: 700; border-radius: 8px; text-decoration: none; background: rgba(32, 129, 226, 0.15); border: 1px solid rgba(32, 129, 226, 0.4); color: #2081e2; display: flex; align-items: center; gap: 0.3rem;">
          <span>⛵ OpenSea ↗</span>
        </a>
      </div>
    </div>

    ${fleetSelectorHtml}

    <div style="background: linear-gradient(135deg, rgba(244,114,182,0.12), rgba(56,189,248,0.12), rgba(253,224,71,0.08)); border: 1px solid rgba(240,171,252,0.42); border-radius: 10px; padding: 0.55rem 0.8rem; margin-bottom: 0.85rem; display: flex; align-items: center; justify-content: space-between; gap: 0.6rem; flex-wrap: wrap;">
      <div style="font-size: 0.75rem; color: #e2e8f0; line-height: 1.35;">
        🔥 <strong>Duplicate Starships?</strong> Fly to <strong style="color:#f0abfc;">🛸 Starforge Prime (300, 700)</strong> in PolySpace to <strong>Burn</strong> ships for Salvage Cores &amp; <strong>Fuse</strong> up to <strong style="color:#fde047;">🌌 Celestial (1.75× / 2.50× T3+)</strong>!
      </div>
      <button type="button" onclick="window.PolyHangar.goToStarforgePrime()" style="padding: 0.38rem 0.75rem; font-size: 0.75rem; font-weight: 900; border-radius: 7px; border: 1px solid rgba(240,171,252,0.75); background: rgba(240,171,252,0.18); color: #f5d0fe; cursor: pointer; white-space: nowrap;">
        🛸 Visit Starforge Prime →
      </button>
    </div>

    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.25rem; align-items: start;">
      
      <!-- Left Column: Ship 60FPS Preview & Actions -->
      <div style="background: rgba(0,0,0,0.4); border: 1px solid rgba(0,240,255,0.2); border-radius: 12px; padding: 1rem; display: flex; flex-direction: column; align-items: center; gap: 0.75rem;">
        ${filteredFleet.length > 1 ? `
          <div style="display: flex; justify-content: space-between; align-items: center; width: 100%; max-width: 300px; padding: 0.1rem 0.25rem;">
            <button onclick="window.PolyHangar.prevShip()" style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.2); color: #fff; border-radius: 6px; padding: 0.25rem 0.65rem; font-size: 0.8rem; font-weight: 800; cursor: pointer; transition: all 0.2s;" title="Previous Starship">◀ Prev</button>
            <span style="font-size: 0.75rem; font-weight: 800; color: #00f0ff; font-family: monospace;">Ship ${currentFilteredIndex >= 0 ? currentFilteredIndex + 1 : 1} of ${filteredFleet.length}${filteredFleet.length < activeFleet.length ? ` (${activeFleet.length} total)` : ''}</span>
            <button onclick="window.PolyHangar.nextShip()" style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.2); color: #fff; border-radius: 6px; padding: 0.25rem 0.65rem; font-size: 0.8rem; font-weight: 800; cursor: pointer; transition: all 0.2s;" title="Next Starship">Next ▶</button>
          </div>
        ` : (activeFleet.length > 0 ? `
          <div style="display: flex; justify-content: center; align-items: center; width: 100%; max-width: 300px; padding: 0.1rem 0.25rem;">
            <span style="font-size: 0.75rem; font-weight: 800; color: #00f0ff; font-family: monospace;">Ship 1 of ${filteredFleet.length || 1}${filteredFleet.length < activeFleet.length ? ` (${activeFleet.length} total)` : ''}</span>
          </div>
        ` : '')}

        <div style="position: relative; width: 100%; max-width: 300px; aspect-ratio: 1/1; border-radius: 8px; overflow: hidden; border: 1px solid rgba(0,240,255,0.35); background: #02040a; box-shadow: 0 0 20px rgba(0,240,255,0.12);">
          <canvas id="hangar-ship-canvas" width="300" height="300" style="width: 100%; height: 100%; display: block;"></canvas>
          
          <!-- Top-Right Ship Total Multiplier HUD Badge -->
          <div style="position: absolute; top: 10px; right: 10px; z-index: 5; pointer-events: none; display: flex; align-items: center; gap: 5px; background: rgba(3, 7, 18, 0.88); border: 1px solid ${isTier3Plus ? '#00ff88' : '#ffd700'}; box-shadow: 0 0 12px ${isTier3Plus ? 'rgba(0,255,136,0.35)' : 'rgba(255,215,0,0.35)'}; padding: 3px 8px; border-radius: 6px; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);" title="Starship Total Multiplier: ${tierEarnMultiplier.toFixed(2)}x (+${bonusPct}%)">
            <span style="font-size: 0.85rem; line-height: 1;">⚡</span>
            <div style="display: flex; flex-direction: column; align-items: flex-end; line-height: 1.1;">
              <span style="font-size: 0.84rem; font-weight: 900; color: #ffd700; font-family: monospace; letter-spacing: 0.2px;">${tierEarnMultiplier.toFixed(2)}x <span style="font-size: 0.64rem; color: #00ff88; font-weight: 800;">(+${bonusPct}%)</span></span>
              <span style="font-size: 0.52rem; font-weight: 800; color: rgba(255, 255, 255, 0.7); text-transform: uppercase; letter-spacing: 0.5px;">${isTier3Plus ? 'T3+ BOOST' : (isDemo ? 'SIMULATED' : 'TOTAL MULTIPLIER')}</span>
            </div>
          </div>
        </div>
        
        <div style="text-align: center; width: 100%;">
          <div style="font-size: 1.05rem; font-weight: 800; color: #fff; display: flex; align-items: center; justify-content: center; gap: 0.45rem; flex-wrap: wrap;">
            <span>${ship.name}</span>
            ${isDemo ? `<span style="font-size: 0.65rem; font-weight: 900; padding: 2px 6px; border-radius: 4px; background: rgba(255,180,0,0.2); color: #ffd700; border: 1px solid #ffd700; letter-spacing: 0.5px;">PREVIEW ONLY</span>` : ''}
            <span style="font-size: 0.68rem; font-weight: 900; padding: 2px 7px; border-radius: 4px; background: ${rarity.bg}; color: ${rarity.color}; border: 1px solid ${rarity.border}; text-transform: uppercase; letter-spacing: 0.5px;">
              ${rarity.badge}
            </span>
          </div>
          <div style="font-size: 0.78rem; font-family: monospace; color: var(--color-accent); letter-spacing: 1px; margin-top: 2px;">
            ${ship.tokenId ? `Token #${ship.tokenId} &bull; ` : ''}DNA #${ship.dna} &bull; Tier ${ship.shipTier || 1} &bull; <span style="color:${rarity.color}; font-weight: 700;">Score: ${rarity.score}/100</span>
          </div>
        </div>

        <div style="display: flex; flex-direction: column; gap: 0.5rem; width: 100%;">
          ${isDemo ? `
            <div style="display: flex; gap: 0.5rem; width: 100%;">
              <button onclick="window.PolyHangar.rollDemoDNA()" style="flex: 1; padding: 0.6rem 0.5rem; font-size: 0.8rem; font-weight: 700; background: rgba(189,0,255,0.2); border: 1px solid #bd00ff; color: #fff; border-radius: 8px; cursor: pointer;" title="Preview another random starship configuration">
                🎲 Roll Preview Ship
              </button>
              <button onclick="window.PolyHangar.mintNewStarship()" style="flex: 1.5; padding: 0.6rem 0.5rem; font-size: 0.85rem; font-weight: 800; background: linear-gradient(135deg, #00f0ff, #00ff88); border: none; color: #000; border-radius: 8px; cursor: pointer; box-shadow: 0 0 12px rgba(0,240,255,0.4);">
                🚀 Mint ${hangarMintQuantity}× (${(hangarMintQuantity * 2).toFixed(1)} POL)
              </button>
            </div>
            <div style="width: 100%; padding: 0.55rem 0.5rem; font-size: 0.8rem; font-weight: 700; background: rgba(255, 255, 255, 0.04); border: 1px dashed rgba(255, 255, 255, 0.2); color: var(--text-muted); border-radius: 8px; text-align: center;">
              🔒 Unowned — Mint on Polygon to Equip & Fly
            </div>
            <div style="background: rgba(255, 180, 0, 0.08); border: 1px dashed rgba(255, 180, 0, 0.4); border-radius: 8px; padding: 0.5rem 0.65rem; font-size: 0.72rem; color: #facc15; text-align: center; line-height: 1.35; margin-top: 0.2rem;">
              🎲 <strong>Procedural Preview:</strong> The ship shown above is a preview sample. When you mint on Polygon, the smart contract generates your permanent <strong>on-chain DNA</strong>!
            </div>
          ` : `
            <button onclick="window.PolyHangar.equipSelectedShip()" style="width: 100%; padding: 0.65rem 0.5rem; font-size: 0.85rem; font-weight: 800; background: ${isCurrentlyEquipped ? 'rgba(0,255,136,0.2)' : 'linear-gradient(135deg, #00f0ff, #00ff88)'}; border: ${isCurrentlyEquipped ? '1px solid #00ff88' : 'none'}; color: ${isCurrentlyEquipped ? '#00ff88' : '#000'}; border-radius: 8px; cursor: pointer; box-shadow: 0 0 12px rgba(0,240,255,0.3);">
              ${isCurrentlyEquipped ? '✅ Active Starship (Equipped)' : '🚀 Equip Starship (Fleet & Games)'}
            </button>
            <button onclick="window.PolyHangar.mintNewStarship()" style="width: 100%; padding: 0.55rem 0.5rem; font-size: 0.82rem; font-weight: 800; background: rgba(0,255,136,0.12); border: 1px dashed #00ff88; color: #00ff88; border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.4rem; transition: all 0.2s;" title="Mint ${hangarMintQuantity} procedural Starship(s) on Polygon">
              <span>➕ Mint ${hangarMintQuantity}× Starship${hangarMintQuantity > 1 ? 's' : ''} (${(hangarMintQuantity * 2).toFixed(1)} POL)</span>
            </button>
          `}
        </div>
      </div>

      <!-- Right Column: Procedural Traits & Combat Skills -->
      <div style="display: flex; flex-direction: column; gap: 0.85rem;">
        
        <!-- Trait Breakdown -->
        <div style="background: rgba(0,0,0,0.35); border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; padding: 0.85rem;">
          <div style="font-size: 0.78rem; font-weight: 800; color: var(--color-primary); text-transform: uppercase; margin-bottom: 0.5rem; letter-spacing: 0.5px; display: flex; justify-content: space-between; align-items: center;">
            <span>🧬 Procedural Trait Breakdown</span>
            <span style="font-size: 0.68rem; padding: 2px 6px; border-radius: 4px; background: ${rarity.bg}; color: ${rarity.color}; border: 1px solid ${rarity.border}; font-weight: 800;">
              🔥 Thruster Fire: ${rarity.flameName}
            </span>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem; font-size: 0.78rem;">
            <div style="color: #94a3b8;">Chassis: <strong style="color: #fff;">${t.chassis.name}</strong></div>
            <div style="color: #94a3b8;">Wings: <strong style="color: #fff;">${t.wings.name}</strong></div>
            <div style="color: #94a3b8;">Palette: <strong style="color: ${p.primary};">${p.name}</strong></div>
            <div style="color: #94a3b8;">Canopy: <strong style="color: #fff;">${t.canopy.name}</strong></div>
            <div style="color: #94a3b8;">Thrusters: <strong style="color: #fff;">${t.thruster.name}</strong></div>
            <div style="color: #94a3b8;">Decals: <strong style="color: #fff;">${t.decal.name}</strong></div>
          </div>
        </div>

        <!-- Combat Skills Matrix -->
        <div style="background: rgba(0,0,0,0.35); border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; padding: 0.85rem;">
          <div style="font-size: 0.78rem; font-weight: 800; color: var(--color-success); text-transform: uppercase; margin-bottom: 0.65rem; letter-spacing: 0.5px; display: flex; justify-content: space-between; align-items: center;">
            <span>⚡ On-Chain Combat Modules ${isDemo ? '<span style="color:#ffd700; font-size:0.68rem;">(Preview Only)</span>' : ''}</span>
            <span style="font-size: 0.68rem; font-weight: 800; padding: 2px 6px; border-radius: 4px; ${isTier3Plus ? 'background: rgba(0,255,136,0.2); color: #00ff88; border: 1px solid #00ff88;' : 'background: rgba(0,240,255,0.12); color: #00f0ff; border: 1px solid rgba(0,240,255,0.3);'}">
              Tier ${ship.shipTier || 1} ${isTier3Plus ? `★ ${tierEarnMultiplier}x Boost` : `★ ${baseEarnMultiplier}x Boost`}
            </span>
          </div>
          
          <div style="display: flex; flex-direction: column; gap: 0.65rem;">
            ${renderSkillRow('⚡ Rapid Fire', ship.rapidFireLevel, 'Cadence: 140 → 90 ms', 0, isDemo)}
            ${renderSkillRow('💥 Plasma Beam', ship.plasmaDamageLevel, 'Damage: 1.0x → 2.6x', 1, isDemo)}
            ${renderSkillRow('🛡️ Overdrive Matrix', ship.overdriveLevel, 'Duration: 20 → 35s', 2, isDemo)}
            ${renderSkillRow('🚀 Micro-Missiles', ship.missilePodLevel, 'Cadence: 2.0 → 1.0s', 3, isDemo)}
          </div>

          <!-- Tier 3+ Combat Multiplier Milestone Perk -->
          <div style="margin-top: 0.75rem; padding: 0.6rem 0.8rem; border-radius: 8px; font-size: 0.75rem; display: flex; align-items: center; justify-content: space-between; ${isTier3Plus ? 'background: linear-gradient(135deg, rgba(0,255,136,0.15), rgba(0,240,255,0.15)); border: 1px solid #00ff88; box-shadow: 0 0 12px rgba(0,255,136,0.25);' : 'background: rgba(0,240,255,0.06); border: 1px solid rgba(0,240,255,0.25);'}">
            <div>
              <div style="font-weight: 800; color: ${isTier3Plus ? '#00ff88' : '#00f0ff'}; display: flex; align-items: center; gap: 0.35rem;">
                <span>${isTier3Plus ? `⚡ Tier 3+ Perk: +${Math.round((tierEarnMultiplier - 1) * 100)}% PGT Earn Boost (${tierEarnMultiplier}x) Active` : `✨ ${rarity.name} Perk: +${Math.round((baseEarnMultiplier - 1) * 100)}% PGT Earn Boost (${baseEarnMultiplier}x) Active`}</span>
              </div>
              <div style="font-size: 0.68rem; color: #94a3b8; margin-top: 2px;">
                ${isTier3Plus ? `${tierEarnMultiplier}x Astro-Dodge payout multiplier active on every arcade flight!` : `${baseEarnMultiplier}x payout boost active! Upgrade all 4 combat modules to Level 3 to unlock permanent ${t3PotentialMultiplier}x PGT earn boost.`}
              </div>
            </div>
            <div style="font-size: 0.82rem; font-weight: 900; color: ${isTier3Plus ? '#ffd700' : '#00f0ff'}; white-space: nowrap; margin-left: 0.5rem;">
              ${isTier3Plus ? `🔥 ${tierEarnMultiplier}x ACTIVE` : `✨ ${baseEarnMultiplier}x (${t3ModulesCount}/4 at Lv3+)`}
            </div>
          </div>
        </div>

        <div style="font-size: 0.72rem; color: #64748b; line-height: 1.4; text-align: center;">
          🔥 <em>100% On-Chain Polygon Smart Contract &bull; Mint: 2.0 POL &bull; Upgrades: 10% Burn / 90% Treasury in a single atomic transaction.</em>
        </div>

      </div>

    </div>
  `;

  // Restore search input focus and cursor position after re-render
  if (searchInputActive) {
    const newSearchInput = document.getElementById('hangar-fleet-search-input');
    if (newSearchInput) {
      newSearchInput.focus();
      if (cursorStart !== null && cursorEnd !== null) {
        newSearchInput.setSelectionRange(cursorStart, cursorEnd);
      }
    }
  }

  // Immediately bind/restart 60FPS animation loop for the newly created canvas in the DOM
  startHangarCanvasLoop();

  // Auto-scroll the active ship pill into center view inside the horizontal docking strip
  setTimeout(() => {
    const targetTabId = `fleet-tab-${ship.tokenId || ship.dna}`;
    const activeTab = document.getElementById(targetTabId);
    if (activeTab) {
      activeTab.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, 40);

  // Bind mousewheel horizontal scroll on the fleet strip
  const strip = document.getElementById('hangar-fleet-strip');
  if (strip && !strip._wheelBound) {
    strip._wheelBound = true;
    strip.addEventListener('wheel', (e) => {
      if (e.deltaY !== 0) {
        e.preventDefault();
        strip.scrollLeft += e.deltaY;
      }
    }, { passive: false });
  }
}

function renderSkillRow(name, level, effectText, skillType, isDemo) {
  let pips = '';
  for (let i = 1; i <= 5; i++) {
    const active = i <= level;
    pips += `<span style="display: block; width: 8px; height: 5px; border-radius: 2px; flex-shrink: 0; background: ${active ? 'var(--color-primary)' : 'rgba(255,255,255,0.15)'}; box-shadow: ${active ? '0 0 5px var(--color-primary)' : 'none'};"></span>`;
  }

  const isMax = level >= 5;
  const costLabels = ['5k PGT', '42.5k PGT', '85k PGT', '150k PGT'];
  const nextCostLabel = costLabels[level - 1] || 'MAX';
  const fullUpgradeCosts = ['5,000 PGT', '42,500 PGT', '85,000 PGT', '150,000 PGT'];
  const nextCostFull = fullUpgradeCosts[level - 1] || 'MAX';

  let actionBtn = '';
  if (isDemo) {
    actionBtn = `<span style="font-size: 0.68rem; color: #94a3b8; font-style: italic; white-space: nowrap; flex-shrink: 0;">Locked</span>`;
  } else if (isMax) {
    actionBtn = `<span style="font-size: 0.7rem; color: var(--color-success); font-weight: 800; white-space: nowrap; flex-shrink: 0;">MAX</span>`;
  } else {
    actionBtn = `<button onclick="window.PolyHangar.upgradeSkill(${skillType})" style="font-size: 0.68rem; padding: 0.2rem 0.42rem; background: rgba(0,240,255,0.15); border: 1px solid var(--color-primary); color: var(--color-primary); border-radius: 4px; font-weight: 700; cursor: pointer; white-space: nowrap; flex-shrink: 0; line-height: 1.2;" title="Cost: ${nextCostFull} (10% Burn / 90% Treasury)">+1lvl (${nextCostLabel})</button>`;
  }

  return `
    <div style="display: flex; justify-content: space-between; align-items: center; background: rgba(255,255,255,0.02); padding: 0.4rem 0.55rem; border-radius: 6px; gap: 0.45rem;">
      <div style="min-width: 0; flex: 1;">
        <div style="font-size: 0.78rem; font-weight: 700; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${name}</div>
        <div style="font-size: 0.66rem; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${effectText}</div>
      </div>
      <div style="display: flex; align-items: center; gap: 0.45rem; flex-shrink: 0;">
        <div style="display: flex; align-items: center; gap: 2px; flex-shrink: 0; white-space: nowrap;">${pips}</div>
        ${actionBtn}
      </div>
    </div>
  `;
}

// --- FLEET SWITCHING ACTIONS & FILTER CONTROLLERS ---

export function selectShip(identifier) {
  const match = activeFleet.find(s => s.tokenId === identifier || (s.dna && s.dna === identifier));
  if (match) {
    selectedShipTokenId = match.tokenId || match.dna;
  } else if (typeof identifier === 'number' && activeFleet[identifier]) {
    selectedShipTokenId = activeFleet[identifier].tokenId || activeFleet[identifier].dna;
  } else {
    selectedShipTokenId = identifier;
  }
  renderHangarModalUI();
}

export function prevShip() {
  const filtered = getFilteredAndSortedFleet();
  if (filtered.length <= 1) return;
  const curr = getActivePreviewShip();
  const currentIndex = filtered.findIndex(s => s.tokenId === curr?.tokenId || (s.dna && s.dna === curr?.dna));
  const newIndex = (currentIndex - 1 + filtered.length) % filtered.length;
  selectedShipTokenId = filtered[newIndex].tokenId || filtered[newIndex].dna;
  renderHangarModalUI();
}

export function nextShip() {
  const filtered = getFilteredAndSortedFleet();
  if (filtered.length <= 1) return;
  const curr = getActivePreviewShip();
  const currentIndex = filtered.findIndex(s => s.tokenId === curr?.tokenId || (s.dna && s.dna === curr?.dna));
  const newIndex = (currentIndex + 1) % filtered.length;
  selectedShipTokenId = filtered[newIndex].tokenId || filtered[newIndex].dna;
  renderHangarModalUI();
}

export function setFleetFilter(filter) {
  if (fleetFilterRarity === filter && filter !== 'all') {
    fleetFilterRarity = 'all';
  } else {
    fleetFilterRarity = filter;
  }
  const filtered = getFilteredAndSortedFleet();
  if (filtered.length > 0 && !filtered.some(s => s.tokenId === selectedShipTokenId || (s.dna && s.dna === selectedShipTokenId))) {
    selectedShipTokenId = filtered[0].tokenId || filtered[0].dna;
  }
  renderHangarModalUI();
}

export function setFleetSort(sortBy) {
  fleetSortBy = sortBy;
  renderHangarModalUI();
}

export function setFleetSearch(query) {
  fleetSearchQuery = query;
  const filtered = getFilteredAndSortedFleet();
  if (filtered.length > 0 && !filtered.some(s => s.tokenId === selectedShipTokenId || (s.dna && s.dna === selectedShipTokenId))) {
    selectedShipTokenId = filtered[0].tokenId || filtered[0].dna;
  }
  renderHangarModalUI();
}

export function clearFleetSearch() {
  fleetSearchQuery = '';
  renderHangarModalUI();
}

export function resetFleetFilters() {
  fleetFilterRarity = 'all';
  fleetSearchQuery = '';
  fleetSortBy = 'multiplier_desc';
  const equipped = getEquippedStarship();
  if (equipped && equipped.tokenId && activeFleet.some(s => s.tokenId === equipped.tokenId)) {
    selectedShipTokenId = equipped.tokenId;
  } else if (activeFleet.length > 0) {
    selectedShipTokenId = activeFleet[0].tokenId || activeFleet[0].dna;
  }
  renderHangarModalUI();
}

export function scrollFleetStrip(direction) {
  const strip = document.getElementById('hangar-fleet-strip');
  if (strip) {
    strip.scrollBy({ left: direction * 240, behavior: 'smooth' });
  }
}

export function rollDemoDNA() {
  if (!demoShip) return;
  demoShip.dna = Math.floor(100000 + Math.random() * 900000);
  renderHangarModalUI();
}

export function equipSelectedShip() {
  const ship = getActivePreviewShip();
  if (!ship || ship.isDemo || !ship.tokenId || ship.tokenId === 0 || String(ship.name || '').toLowerCase().includes('demo')) {
    triggerToast('⚠️ You do not own a starship. Mint one on Polygon to equip and fly!', 'warning');
    return;
  }
  setEquippedStarship(ship);
  renderHangarModalUI();
  const rarity = getStarshipRarity(ship.dna);
  const isT3 = (ship.shipTier || 1) >= 3 || (
    (ship.rapidFireLevel || 1) >= 3 &&
    (ship.plasmaDamageLevel || 1) >= 3 &&
    (ship.overdriveLevel || 1) >= 3 &&
    (ship.missilePodLevel || 1) >= 3
  );
  const baseEarnMultiplier = rarity.baseEarnMultiplier || 1.1;
  const activeMultiplier = isT3 ? getTier3EarnMultiplier(rarity) : baseEarnMultiplier;
  const boostMsg = isT3
    ? ` ⚡ ${activeMultiplier}x Tier 3+ PGT Earn Boost Active!`
    : ` ✨ ${activeMultiplier}x ${rarity.name} PGT Earn Boost Active!`;
  triggerToast(`🚀 Starship "${ship.name}" [${rarity.badge}] is now equipped for Astro-Dodge!${boostMsg}`, 'success');
}

// --- MINTING LOGIC (2.0 POL) ---

export async function ensureHangarWeb3Signer(actionLabel = 'continue') {
  const state = (window.appState && window.appState.state) ? window.appState.state : {};
  const isGoogle = isGoogleSessionActive();
  const hasWeb3 = hasWeb3WalletConnected();
  const linkedEvmWallet = (window.appState && typeof window.appState.getActiveWeb3Address === 'function' && window.appState.getActiveWeb3Address())
    || (state.linkedWalletAddress && /^0x[a-fA-F0-9]{40}$/.test(state.linkedWalletAddress) ? state.linkedWalletAddress : null)
    || (state.walletAddress && /^0x[a-fA-F0-9]{40}$/.test(state.walletAddress) ? state.walletAddress : null);

  if (isGoogle && !hasWeb3) {
    triggerToast("Please link and connect your Web3 wallet first.", "warning");
    if (typeof window.openModal === 'function') window.openModal('wallet');
    return null;
  }

  const isExternalMobile = typeof window !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) && !window.ethereum;
  if (isExternalMobile) {
    triggerToast("💡 On-chain Starship actions require a Web3 Browser. Please use PC Chrome or MetaMask Mobile Browser!", "warning");
    if (typeof window.openModal === 'function') window.openModal('wallet');
    return null;
  }

  let signer = (typeof window.realSigner !== 'undefined' && window.realSigner) ? window.realSigner : null;
  if (!signer && window.web3Provider && typeof window.web3Provider.getSigner === 'function') {
    try {
      signer = await window.web3Provider.getSigner();
    } catch (_) {
      signer = null;
    }
  }

  if ((!signer || !state.walletConnected) && typeof window.ethereum !== 'undefined' && window.ethers) {
    try {
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      const provider = new window.ethers.BrowserProvider(window.ethereum);
      signer = await provider.getSigner();
      setWeb3Provider(provider);
      setRealSigner(signer);
      if (window.appState && typeof window.appState.update === 'function') {
        window.appState.update({ walletConnected: true });
      }
    } catch (connErr) {
      console.warn(`[Hangar] Wallet reconnect failed (${actionLabel}):`, connErr);
      triggerToast(`Wallet session expired or locked. Please unlock MetaMask and reconnect to ${actionLabel}.`, "error");
      if (typeof window.openModal === 'function') window.openModal('wallet');
      return null;
    }
  }

  if (!signer) {
    triggerToast(`Wallet session expired or locked. Please unlock MetaMask and reconnect to ${actionLabel}.`, "warning");
    if (typeof window.openModal === 'function') window.openModal('wallet');
    return null;
  }

  let userAddr = '';
  try {
    userAddr = (await signer.getAddress()).toLowerCase();
  } catch (addrErr) {
    console.warn(`[Hangar] Could not read active signer address (${actionLabel}):`, addrErr);
    triggerToast(`Wallet session expired or locked. Please unlock MetaMask and reconnect to ${actionLabel}.`, "error");
    if (typeof window.openModal === 'function') window.openModal('wallet');
    return null;
  }

  const cleanLinked = (linkedEvmWallet && /^0x[a-fA-F0-9]{40}$/.test(linkedEvmWallet))
    ? linkedEvmWallet.toLowerCase()
    : null;
  if (cleanLinked && userAddr !== cleanLinked) {
    triggerToast(
      `Wrong MetaMask account active (${userAddr.slice(0, 6)}...${userAddr.slice(-4)}). Please switch to your linked wallet (${cleanLinked.slice(0, 6)}...${cleanLinked.slice(-4)}) to ${actionLabel}.`,
      "error"
    );
    return null;
  }

  return { signer, userAddr };
}

export async function mintNewStarship(overrideQty = null, customName = "", options = {}) {
  const qty = Math.max(1, Math.min(10, Number(overrideQty || hangarMintQuantity) || 1));
  const cleanCustomName = String(customName || "").trim().slice(0, 32);
  const skipHangarModal = Boolean(options && options.skipHangarModal);

  // If smart contract is deployed on Polygon:
  if (STARSHIP_CONTRACT_ADDRESS && window.ethers) {
    if (isMintingStarship) {
      triggerToast("Starship mint in progress! Please confirm the transaction in your wallet.", "warning");
      return null;
    }
    isMintingStarship = true;
    const preMintTokenIds = new Set(activeFleet.map(s => Number(s.tokenId)).filter(Boolean));
    try {
      const walletCtx = await ensureHangarWeb3Signer(`mint ${qty > 1 ? `${qty} Starships` : 'a Starship'}`);
      if (!walletCtx) return null;
      const { signer, userAddr } = walletCtx;
      
      const shipAbi = [
        "function owner() external view returns (address)",
        "function mintStarship(string memory customName) external payable returns (uint256)",
        "function mintFee() external view returns (uint256)",
        "function totalSupply() external view returns (uint256)",
        "function getStarshipStats(uint256 tokenId) external view returns (tuple(uint256 dna, uint8 rapidFireLevel, uint8 plasmaDamageLevel, uint8 overdriveLevel, uint8 missilePodLevel, uint8 shipTier, uint256 mintedAt, string name))",
        "event StarshipMinted(address indexed owner, uint256 indexed tokenId, uint256 dna, uint256 tier, string name)",
        "event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)"
      ];
      const forgeAbi = [
        "function batchMint(uint256 count, string calldata customName) external payable returns (uint256[] memory tokenIds)"
      ];
      const shipContract = new window.ethers.Contract(STARSHIP_CONTRACT_ADDRESS, shipAbi, signer);
      let unitFeeWei = window.ethers.parseEther("2.0");
      try {
        const chainFee = await shipContract.mintFee();
        if (chainFee && chainFee > BigInt(0)) unitFeeWei = chainFee;
      } catch (_) {}

      let contractOwner = "";
      try {
        contractOwner = String(await shipContract.owner() || "").toLowerCase();
      } catch (_) {}

      const forgeReady = Boolean(
        STARSHIP_FORGE_CONTRACT_ADDRESS &&
        contractOwner &&
        contractOwner === STARSHIP_FORGE_CONTRACT_ADDRESS.toLowerCase()
      );

      let tx = null;
      if (forgeReady) {
        const forgeContract = new window.ethers.Contract(STARSHIP_FORGE_CONTRACT_ADDRESS, forgeAbi, signer);
        const totalWei = unitFeeWei * BigInt(qty);
        const polDisplay = Number(window.ethers.formatEther(totalWei)).toFixed(1);
        triggerToast(`Confirm ${qty}× Starship Mint (${polDisplay} POL) in your wallet...`, "info");
        tx = await forgeContract.batchMint(qty, cleanCustomName, { value: totalWei });
      } else if (qty === 1) {
        const polDisplay = Number(window.ethers.formatEther(unitFeeWei)).toFixed(1);
        triggerToast(`Connecting to Polygon wallet to mint Starship (${polDisplay} POL)...`, "info");
        tx = await shipContract.mintStarship(cleanCustomName, { value: unitFeeWei });
      } else {
        triggerToast("5× / 10× Batch Mint activates once PolyGameStarshipNFT ownership is linked to Starforge (1× mint works right now!).", "warning");
        return null;
      }

      if (!skipHangarModal) {
        showMintForging(tx.hash, qty);
      }
      triggerToast("Transaction broadcast! Waiting for Polygon block confirmation...", "info");
      const receipt = await tx.wait();

      let mintedShips = await extractMintedShipsFromReceipt(receipt, shipContract);
      await syncFleetFromChain(userAddr, false);

      if (mintedShips.length > 0) {
        const updatedList = [];
        for (const ms of mintedShips) {
          const syncedMatch = activeFleet.find(s => Number(s.tokenId) === Number(ms.tokenId));
          if (syncedMatch) {
            updatedList.push(syncedMatch);
          } else {
            activeFleet.push(ms);
            updatedList.push(ms);
          }
        }
        mintedShips = updatedList;
        saveUserFleet(activeFleet);
        if (window.appState && window.appState.state) {
          if (!window.appState.state.spaceState) window.appState.state.spaceState = {};
          window.appState.state.spaceState.starshipFleet = activeFleet;
          if (typeof window.appState.save === 'function') window.appState.save();
        }
        if (!getEquippedStarship() && mintedShips[0]) {
          setEquippedStarship(mintedShips[0]);
        }
      } else if (activeFleet.length > 0) {
        const newCandidates = activeFleet
          .filter(s => s.tokenId && !preMintTokenIds.has(Number(s.tokenId)))
          .sort((a, b) => Number(b.tokenId || 0) - Number(a.tokenId || 0));
        if (newCandidates.length > 0) {
          mintedShips = newCandidates.slice(0, qty);
        }
      }

      // Announce Celestial mints on Official Discord!
      for (const ms of mintedShips) {
        const mr = getStarshipRarity(ms.dna);
        if (mr.tier === 'Celestial' && typeof sendDiscordAnnouncement === 'function') {
          const pilotName = (window.appState?.state?.username) || `${userAddr.slice(0, 6)}...${userAddr.slice(-4)}`;
          sendDiscordAnnouncement({
            title: '🌌 CELESTIAL STARSHIP MINTED ON POLYGON!',
            description: `**${pilotName}** just pulled an ultra-rare **🌌 CELESTIAL** Starship (**${ms.name}**, Score 100/100, DNA #${ms.dna})!`,
            color: 0xf0abfc,
            fields: [
              { name: '🛸 Starship', value: `${ms.name} (#${ms.tokenId})`, inline: true },
              { name: '⚡ Boost', value: '1.75x Base / 2.50x Tier 3+', inline: true }
            ]
          }).catch(() => {});
        }
      }

      if (mintedShips.length > 0) {
        const bestShip = mintedShips.slice().sort((a, b) => (RARITY_WEIGHT[getStarshipRarity(b.dna).tier] || 0) - (RARITY_WEIGHT[getStarshipRarity(a.dna).tier] || 0))[0];
        const bestRarity = getStarshipRarity(bestShip.dna);
        triggerToast(
          mintedShips.length > 1
            ? `🎉 Minted ${mintedShips.length} Starships on Polygon! Best pull: ${bestShip.name} [${bestRarity.badge}]!`
            : `🎉 Minted ${bestShip.name} [${bestRarity.badge}] on Polygon!`,
          "success"
        );
        if (!skipHangarModal) {
          showMintReveal(mintedShips, tx.hash);
        }
        return { ships: mintedShips, txHash: tx.hash };
      } else {
        if (!skipHangarModal) {
          mintRevealState = null;
          renderHangarModalUI();
        }
        triggerToast(`🎉 Starship${qty > 1 ? 's' : ''} minted successfully on Polygon!`, "success");
        return { ships: [], txHash: tx.hash };
      }
    } catch (err) {
      if (!skipHangarModal && mintRevealState && mintRevealState.phase === 'forging') {
        mintRevealState = null;
        renderHangarModalUI();
      }
      console.error("On-chain starship mint error:", err);
      triggerToast(err.reason || err.message || "Minting failed or rejected", "error");
      return null;
    } finally {
      isMintingStarship = false;
    }
  }

  // Alpha Test Fallback Mint (offline / Poss Admin testing only)
  if (isPossOrAdmin()) {
    const newDna = Math.floor(100000 + Math.random() * 900000);
    const shipRarity = getStarshipRarity(newDna);
    const newShip = {
      tokenId: activeFleet.length + 1,
      dna: newDna,
      name: `Starship #${activeFleet.length + 1}`,
      rapidFireLevel: 1,
      plasmaDamageLevel: 1,
      overdriveLevel: 1,
      missilePodLevel: 1,
      shipTier: 1,
      rarity: shipRarity.tier,
      baseEarnMultiplier: shipRarity.baseEarnMultiplier
    };
    activeFleet.push(newShip);
    saveUserFleet(activeFleet);
    selectedFleetIndex = activeFleet.length - 1;
    selectedShipTokenId = newShip.tokenId;
    if (!getEquippedStarship()) {
      setEquippedStarship(newShip);
    }
    triggerToast(`🎉 ${newShip.name} [${shipRarity.badge}] (DNA #${newDna}) minted and added to your fleet!`, 'success');
    showMintReveal(newShip, null);
  }
}

// --- SKILL UPGRADE LOGIC ---

export async function upgradeSkill(skillType) {
  const ship = getActivePreviewShip();
  if (!ship || ship.isDemo) return;

  const currentLevel = (
    skillType === 0 ? ship.rapidFireLevel :
    skillType === 1 ? ship.plasmaDamageLevel :
    skillType === 2 ? ship.overdriveLevel :
    ship.missilePodLevel
  );

  if (currentLevel >= 5) {
    triggerToast("Skill is already at maximum Level 5!", "info");
    return;
  }

  // If on-chain contract is deployed, execute real Web3 upgrade transaction
  if (STARSHIP_CONTRACT_ADDRESS && window.ethers) {
    try {
      const walletCtx = await ensureHangarWeb3Signer('upgrade your Starship');
      if (!walletCtx) return;
      const { signer, userAddr } = walletCtx;

      const costRaw = [5000, 42500, 85000, 150000][currentLevel - 1] || 5000;
      const costWei = window.ethers.parseEther(costRaw.toString());

      // Check ERC20 PGT allowance
      const pgtAbi = [
        "function allowance(address owner, address spender) external view returns (uint256)",
        "function approve(address spender, uint256 amount) external returns (bool)"
      ];
      const pgtContract = new window.ethers.Contract(TOKEN_CONTRACT_ADDRESS, pgtAbi, signer);
      const allowance = await pgtContract.allowance(userAddr, STARSHIP_CONTRACT_ADDRESS);

      if (allowance < costWei) {
        triggerToast(`Requesting PGT allowance (${costRaw.toLocaleString()} PGT) in wallet...`, "info");
        const approveTx = await pgtContract.approve(STARSHIP_CONTRACT_ADDRESS, window.ethers.MaxUint256);
        triggerToast("PGT Approval broadcast! Waiting for confirmation...", "info");
        await approveTx.wait();
        triggerToast("PGT approved! Proceeding with combat upgrade...", "success");
      }

      triggerToast("Preparing on-chain PGT upgrade transaction (10% Burn 🔥 / 90% Treasury)...", "info");
      const shipAbi = [
        "function upgradeSkillWithPGT(uint256 tokenId, uint8 skillType) external"
      ];
      const contract = new window.ethers.Contract(STARSHIP_CONTRACT_ADDRESS, shipAbi, signer);
      const tx = await contract.upgradeSkillWithPGT(ship.tokenId || 1, skillType);
      triggerToast("Upgrade transaction sent to Polygon...", "info");
      await tx.wait();
      triggerToast("🎉 Combat skill upgraded on-chain! 10% PGT burned.", "success");

      await syncFleetFromChain(userAddr);
      return;
    } catch (err) {
      console.error("On-chain skill upgrade error:", err);
      triggerToast(err.reason || err.message || "Skill upgrade rejected", "error");
      return;
    }
  }

  // Local fallback (Poss Admin testing only)
  if (isPossOrAdmin()) {
    if (skillType === 0) ship.rapidFireLevel++;
    if (skillType === 1) ship.plasmaDamageLevel++;
    if (skillType === 2) ship.overdriveLevel++;
    if (skillType === 3) ship.missilePodLevel++;

    ship.shipTier = Math.max(1, Math.floor(
      (ship.rapidFireLevel + ship.plasmaDamageLevel + ship.overdriveLevel + ship.missilePodLevel) / 4
    ));

    saveUserFleet(activeFleet);
    const eq = getEquippedStarship();
    if (eq && eq.dna === ship.dna) {
      setEquippedStarship(ship);
    }

    renderHangarModalUI();
    triggerToast(`⚡ Skill upgraded to Level ${currentLevel + 1}! (10% PGT Burned 🔥 & 90% Treasury)`, 'success');
  }
}

// --- OWNER / ADMIN CONTRACT BASE URI CONFIGURATION ---

export async function syncContractBaseURI() {
  if (!STARSHIP_CONTRACT_ADDRESS || typeof window.ethereum === 'undefined' || !window.ethers) {
    triggerToast("Web3 wallet required to call contract admin function", "error");
    return;
  }
  const defaultURI = "https://jgtfnsufemvqkyytscgl.supabase.co/functions/v1/starship-metadata/";
  const newURI = window.prompt(
    "Set Base URI for Starship NFT Contract.\nThis points to the dynamic serverless Edge Function so all newly minted ships load on OpenSea automatically without GitHub commits:",
    defaultURI
  );
  if (!newURI) return;

  try {
    const provider = new window.ethers.BrowserProvider(window.ethereum);
    const signer = await provider.getSigner();
    const shipAbi = [
      "function setBaseURI(string memory newBaseURI) external",
      "function baseTokenURI() external view returns (string memory)"
    ];
    const contract = new window.ethers.Contract(STARSHIP_CONTRACT_ADDRESS, shipAbi, signer);

    triggerToast("Please confirm setBaseURI in your wallet...", "info");
    const tx = await contract.setBaseURI(newURI.trim());
    triggerToast("Updating contract baseTokenURI on Polygon...", "info");
    await tx.wait();
    triggerToast("🎉 Contract baseTokenURI updated! OpenSea now streams dynamic SVGs for all players worldwide.", "success");
  } catch (err) {
    console.error("setBaseURI failed:", err);
    triggerToast(err.reason || err.message || "setBaseURI transaction rejected", "error");
  }
}

// Expose on global window object for legacy game scripts
window.PolyHangar = {
  STARSHIP_FORGE_CONTRACT_ADDRESS,
  isPossOrAdmin,
  decodeDNA,
  getNormalizedShipScale,
  getStarshipRarity,
  getTier3EarnMultiplier,
  STARSHIP_RARITY,
  renderProceduralShip,
  getUserFleet,
  saveUserFleet,
  getEquippedStarship,
  setEquippedStarship,
  getEquippedStarshipBoosts,
  syncFleetFromChain,
  ensureHangarWeb3Signer,
  extractMintedShipsFromReceipt,
  openHangarModal,
  closeHangarModal,
  syncHangarButtonVisibility,
  selectShip,
  prevShip,
  nextShip,
  scrollFleetStrip,
  rollDemoDNA,
  equipSelectedShip,
  setMintQuantity,
  goToStarforgePrime,
  mintNewStarship,
  showMintReveal,
  selectRevealShip,
  dismissMintReveal,
  shareMintedStarshipOnX,
  clearFleet: clearHangarFleet,
  formatCanonicalShipName,
  upgradeSkill,
  syncContractBaseURI,
  setFleetFilter,
  setFleetSort,
  setFleetSearch,
  clearFleetSearch,
  resetFleetFilters,
  getFilteredAndSortedFleet,
  getShipEffectiveMultiplier
};

// Auto-sync button visibility based on login/wallet state
if (typeof window !== 'undefined') {
  window.addEventListener('load', syncHangarButtonVisibility);
  window.addEventListener('DOMContentLoaded', syncHangarButtonVisibility);
  window.addEventListener('polygame:user-loaded', syncHangarButtonVisibility);
  window.addEventListener('polygame:wallet-changed', syncHangarButtonVisibility);
  setTimeout(syncHangarButtonVisibility, 300);
  setTimeout(syncHangarButtonVisibility, 1500);
  setTimeout(syncHangarButtonVisibility, 3500);
}
