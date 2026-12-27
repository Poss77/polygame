import { realSigner, setRealSigner, setWeb3Provider, NFT_CONTRACT_ADDRESS, POLYGON_PUBLIC_RPCS, supabase } from '../core/config.js';
import { sfx } from '../core/audio.js';
import { appState } from '../core/state.js';
import { triggerToast, openModal, closeModal, confirmDialog } from '../core/ui.js';
import { executeAuthenticatedRpc, ensureValidSupabaseSession } from '../core/auth-web3.js';

async function extractEdgeFunctionError(data, err, fallbackMsg) {
  if (data && data.error) return data.error;
  if (err && err.context && typeof err.context.json === 'function') {
    try {
      const parsed = await err.context.json();
      if (parsed && parsed.error) return parsed.error;
    } catch (_) {}
  }
  return (err && err.message) ? err.message : fallbackMsg;
}

async function ensureActiveWeb3Signer(actionLabel = 'continue', expectedAddress = null) {
  const ethLib = (typeof window !== 'undefined' && window.ethers) || (typeof ethers !== 'undefined' ? ethers : null);
  let activeSigner = realSigner || (typeof window !== 'undefined' ? window.realSigner : null);

  if ((!activeSigner || !appState.state.walletConnected) && typeof window !== 'undefined' && window.ethereum && ethLib) {
    try {
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      const browserProvider = new ethLib.BrowserProvider(window.ethereum);
      activeSigner = await browserProvider.getSigner();
      setWeb3Provider(browserProvider);
      setRealSigner(activeSigner);
      appState.update({ walletConnected: true });
    } catch (connErr) {
      console.warn(`[Web3] Wallet reconnect failed (${actionLabel}):`, connErr);
      triggerToast(`Wallet session expired or locked. Please unlock MetaMask and reconnect to ${actionLabel}.`, "error");
      if (window.openModal) window.openModal('wallet');
      return null;
    }
  }

  if (!activeSigner) {
    triggerToast(`Web3 wallet not detected or disconnected. Please unlock MetaMask or reconnect your wallet to ${actionLabel}.`, "error");
    if (window.openModal) window.openModal('wallet');
    return null;
  }

  let signerAddr = '';
  try {
    signerAddr = (await activeSigner.getAddress()).toLowerCase();
  } catch (addrErr) {
    console.warn(`[Web3] Could not read active signer address (${actionLabel}):`, addrErr);
    triggerToast(`Wallet session expired or locked. Please unlock MetaMask and reconnect to ${actionLabel}.`, "error");
    if (window.openModal) window.openModal('wallet');
    return null;
  }

  const cleanExpected = (expectedAddress && /^0x[a-fA-F0-9]{40}$/.test(expectedAddress))
    ? expectedAddress.toLowerCase()
    : null;
  if (cleanExpected && signerAddr !== cleanExpected) {
    triggerToast(
      `Wrong MetaMask account active (${signerAddr.slice(0, 6)}...${signerAddr.slice(-4)}). Please switch to your linked wallet (${cleanExpected.slice(0, 6)}...${cleanExpected.slice(-4)}) to ${actionLabel}.`,
      "error"
    );
    return null;
  }

  // Non-blocking refresh of live POL balance for accurate pre-flight checks
  try {
    if (ethLib && activeSigner.provider && typeof activeSigner.provider.getBalance === 'function') {
      const balWei = await activeSigner.provider.getBalance(signerAddr);
      appState.state.balanceMatic = parseFloat(ethLib.formatEther(balWei));
    }
  } catch (_) {}

  return { signer: activeSigner, address: signerAddr };
}

// --- Static NFT Cards Registry ---

export const NFT_REGISTRY = [
// --- FAUCET BOOST GROUP ---

  {
    id: 'nft_common_boost',
    name: 'Copper Core',
    rarity: 'common',
    group: 'faucet',
    price: 5.0,
    faucetBoost: 10,
    gameMultiplier: 0,
    stakingBoost: 0,
    referralMultiplier: 1.0,
    description: 'A vintage energy transducer. Enhances basic spatial vacuuming.',
    svg: `<svg viewBox="0 0 100 100"><rect x="30" y="30" width="40" height="40" rx="10" fill="none" stroke="#8899b8" stroke-width="4"/><circle cx="50" cy="50" r="10" fill="#cd7f32" /><path d="M50 15v15M50 70v15M15 50h15M70 50h15" stroke="#8899b8" stroke-width="3"/></svg>`
  },
  {
    id: 'nft_silver_charger',
    name: 'Silver Charger',
    rarity: 'rare',
    group: 'faucet',
    price: 15.0,
    faucetBoost: 25,
    gameMultiplier: 0,
    stakingBoost: 0,
    referralMultiplier: 1.0,
    description: 'Upgraded power cell boosting standard molecular extraction.',
    svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="25" fill="none" stroke="#c0c0c0" stroke-width="4"/><path d="M50 15 L50 85 M15 50 L85 50" stroke="#c0c0c0" stroke-width="2"/><circle cx="50" cy="50" r="8" fill="#e0e0e0"/></svg>`
  },
  {
    id: 'nft_gold_turbine',
    name: 'Gold Turbine',
    rarity: 'epic',
    group: 'faucet',
    price: 40.0,
    faucetBoost: 50,
    gameMultiplier: 0,
    stakingBoost: 0,
    referralMultiplier: 1.0,
    description: 'High-yield particle turbine for massive energy harvests.',
    svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="28" fill="none" stroke="#ffd700" stroke-width="4"/><path d="M35 35 L65 65 M35 65 L65 35" stroke="#ffd700" stroke-width="3"/><polygon points="50,20 60,35 40,35" fill="#ffd700"/><polygon points="50,80 60,65 40,65" fill="#ffd700"/></svg>`
  },

  {
    id: 'nft_rare_shield',
    name: 'Viper Shield',
    rarity: 'rare',
    group: 'game',
    price: 15.0,
    faucetBoost: 0,
    gameMultiplier: 15,
    stakingBoost: 0,
    referralMultiplier: 1.0,
    description: 'Reinforced plating designed to deflect minor orbital dust debris.',
    svg: `<svg viewBox="0 0 100 100"><polygon points="50,15 80,35 80,65 50,85 20,65 20,35" fill="none" stroke="#00f0ff" stroke-width="4"/><polygon points="50,25 70,40 70,60 50,75 30,60 30,40" fill="#00f0ff" opacity="0.3"/><circle cx="50" cy="50" r="8" fill="#fff"/></svg>`
  },
  {
    id: 'nft_pulse_blaster',
    name: 'Pulse Blaster',
    rarity: 'epic',
    group: 'game',
    price: 40.0,
    faucetBoost: 0,
    gameMultiplier: 30,
    stakingBoost: 0,
    referralMultiplier: 1.0,
    description: 'Holographic projectile matrix that doubles core arcade kinetics.',
    svg: `<svg viewBox="0 0 100 100"><rect x="35" y="15" width="30" height="70" rx="5" fill="none" stroke="#ff007f" stroke-width="4"/><circle cx="50" cy="30" r="10" fill="#ff007f" opacity="0.4"/><line x1="50" y1="45" x2="50" y2="75" stroke="#ff007f" stroke-width="4"/></svg>`
  },
  {
    id: 'nft_epic_yield',
    name: 'Apex Matrix',
    rarity: 'epic',
    group: 'game',
    price: 60.0,
    faucetBoost: 0,
    gameMultiplier: 50,
    stakingBoost: 5,
    referralMultiplier: 1.0,
    description: 'Neural core algorithm yielding accelerated block processing.',
    svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" fill="none" stroke="#bd00ff" stroke-width="4"/><path d="M30 30 L70 70 M30 70 L70 30" stroke="#bd00ff" stroke-width="3"/><rect x="42" y="42" width="16" height="16" rx="3" fill="#bd00ff" /><circle cx="50" cy="50" r="3" fill="#fff"/></svg>`
  },

// --- REFERRAL BOOST GROUP ---

  {
    id: 'nft_referral_beacon',
    name: 'Referral Beacon',
    rarity: 'common',
    group: 'referral',
    price: 10.0,
    faucetBoost: 0,
    gameMultiplier: 0,
    stakingBoost: 0,
    referralMultiplier: 1.1,
    description: 'Starter relay core boosting downline commissions by +10%.',
    svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="18" fill="none" stroke="#00ff66" stroke-width="3" stroke-dasharray="2,2"/><circle cx="50" cy="50" r="8" fill="#00ff66"/><line x1="50" y1="15" x2="50" y2="30" stroke="#00ff66" stroke-width="2"/><line x1="50" y1="70" x2="50" y2="85" stroke="#00ff66" stroke-width="2"/><line x1="15" y1="50" x2="30" y2="50" stroke="#00ff66" stroke-width="2"/><line x1="70" y1="50" x2="85" y2="50" stroke="#00ff66" stroke-width="2"/></svg>`
  },
  {
    id: 'nft_affiliate_guild',
    name: 'Affiliate Guild',
    rarity: 'rare',
    group: 'referral',
    price: 100.0,
    faucetBoost: 0,
    gameMultiplier: 0,
    stakingBoost: 0,
    referralMultiplier: 1.5,
    description: 'A network relay core boosting all downline commissions by +50%.',
    svg: `<svg viewBox="0 0 100 100"><circle cx="25" cy="50" r="10" fill="#00ff66"/><circle cx="75" cy="30" r="10" fill="#00ff66"/><circle cx="75" cy="70" r="10" fill="#00ff66"/><line x1="25" y1="50" x2="75" y2="30" stroke="#00ff66" stroke-width="3"/><line x1="25" y1="50" x2="75" y2="70" stroke="#00ff66" stroke-width="3"/></svg>`
  },
  {
    id: 'nft_legendary_king',
    name: 'Omni Lord',
    rarity: 'legendary',
    group: 'referral',
    price: 300.0,
    faucetBoost: 0,
    gameMultiplier: 0,
    stakingBoost: 0,
    referralMultiplier: 2.0,
    description: 'Ultimate referral beacon. Multiplies all network commission earnings by +100%.',
    svg: `<svg viewBox="0 0 100 100"><polygon points="50,10 90,40 75,85 25,85 10,40" fill="none" stroke="#ffb700" stroke-width="5"/><circle cx="50" cy="50" r="22" fill="none" stroke="#ffb700" stroke-width="2" stroke-dasharray="4,4"/><polygon points="50,30 62,55 38,55" fill="#ffb700"/><circle cx="50" cy="50" r="6" fill="#fff"/></svg>`
  },
// --- STAKING BOOST GROUP ---
  {
    id: 'nft_yield_vault',
    name: 'Yield Vault Core',
    rarity: 'common',
    group: 'staking',
    price: 50.0,
    faucetBoost: 0,
    gameMultiplier: 0,
    stakingBoost: 15,
    referralMultiplier: 1.0,
    description: 'A staking core granting +15% APY yield.',
    svg: `<svg viewBox="0 0 100 100"><rect x="20" y="30" width="60" height="50" fill="none" stroke="#c0c0c0" stroke-width="4"/><circle cx="50" cy="55" r="12" fill="none" stroke="#00f0ff" stroke-width="3"/><circle cx="50" cy="55" r="4" fill="#00f0ff"/></svg>`
  },
  {
    id: 'nft_yield_vault_rare',
    name: 'Rare Yield Vault Core',
    rarity: 'rare',
    group: 'staking',
    price: 150.0,
    faucetBoost: 0,
    gameMultiplier: 0,
    stakingBoost: 50,
    referralMultiplier: 1.0,
    description: 'A rare staking core granting +50% APY yield.',
    svg: `<svg viewBox="0 0 100 100"><rect x="20" y="30" width="60" height="50" fill="none" stroke="#00f0ff" stroke-width="4"/><circle cx="50" cy="55" r="12" fill="none" stroke="#ff00ff" stroke-width="3"/><circle cx="50" cy="55" r="4" fill="#ff00ff"/></svg>`
  },
  {
    id: 'nft_yield_vault_epic',
    name: 'Epic Yield Vault Core',
    rarity: 'epic',
    group: 'staking',
    price: 300.0,
    faucetBoost: 0,
    gameMultiplier: 0,
    stakingBoost: 100,
    referralMultiplier: 1.0,
    description: 'An epic staking core granting +100% APY yield.',
    svg: `<svg viewBox="0 0 100 100"><rect x="20" y="30" width="60" height="50" fill="none" stroke="#ff8c00" stroke-width="4"/><circle cx="50" cy="55" r="12" fill="none" stroke="#ffd700" stroke-width="3"/><circle cx="50" cy="55" r="4" fill="#ffd700"/></svg>`
  },
// --- SPECIAL PASSES ---
  {
    id: 'nft_vip_pass_t1',
    name: 'Silver VIP Pass',
    rarity: 'rare',
    group: 'special',
    price: 20.0,
    faucetBoost: 0,
    gameMultiplier: 0,
    stakingBoost: 0,
    referralMultiplier: 1.0,
    tradeable: true,
    description: 'A tradeable pass granting 30 Days of Silver VIP (1.5x PGT Payouts, 1.25x Staking APY & Tournaments, 10% faster cooldowns).',
    svg: `<svg viewBox="0 0 100 100"><rect x="15" y="35" width="70" height="40" rx="5" fill="none" stroke="#c0c0c0" stroke-width="3"/><text x="50" y="58" font-family="monospace" font-size="11" fill="#e0e0e0" text-anchor="middle" font-weight="bold">SILVER VIP</text><circle cx="25" cy="55" r="3" fill="#00f0ff"/></svg>`
  },
  {
    id: 'nft_vip_pass',
    name: 'Gold VIP Pass',
    rarity: 'legendary',
    group: 'special',
    price: 100.0,
    faucetBoost: 0,
    gameMultiplier: 0,
    stakingBoost: 0,
    referralMultiplier: 1.0,
    tradeable: true,
    description: 'A tradeable pass granting 30 Days of Gold VIP (2.0x Arcade Payouts, 2.0x Staking APY & Tournaments, 2.5x Faucets, 20% faster cooldowns).',
    svg: `<svg viewBox="0 0 100 100"><rect x="15" y="35" width="70" height="40" rx="5" fill="none" stroke="#ffd700" stroke-width="3"/><text x="50" y="58" font-family="monospace" font-size="11" fill="#ffd700" text-anchor="middle" font-weight="bold">GOLD VIP</text><circle cx="25" cy="55" r="3" fill="#ff007f"/></svg>`
  },
  {
    id: 'nft_vip_pass_yearly',
    name: 'Yearly Gold VIP Pass',
    rarity: 'legendary',
    group: 'special',
    price: 900.0,
    faucetBoost: 0,
    gameMultiplier: 0,
    stakingBoost: 0,
    referralMultiplier: 1.0,
    tradeable: true,
    description: 'A tradeable pass granting 365 Days of Gold VIP (2.0x Arcade Payouts, 2.0x Staking APY & Tournaments, 2.5x Faucets, 20% faster cooldowns).',
    svg: `<svg viewBox="0 0 100 100"><rect x="15" y="35" width="70" height="40" rx="5" fill="none" stroke="#ff00ff" stroke-width="3"/><text x="50" y="58" font-family="monospace" font-size="10" fill="#ff00ff" text-anchor="middle" font-weight="bold">1-YR GOLD</text><circle cx="25" cy="55" r="3" fill="#00ffff"/></svg>`
  },

// --- LEADERBOARD MULTIPLIER CORES ---
  {
    id: 'nft_lb_bronze',
    name: 'Leaderboard Scout',
    rarity: 'rare',
    group: 'leaderboard',
    price: 50.0,
    faucetBoost: 0,
    gameMultiplier: 0,
    stakingBoost: 0,
    referralMultiplier: 1.0,
    leaderboardMultiplier: 1.25,
    tradeable: true,
    description: 'Tournament ranking core that permanently boosts all weekly arcade tournament leaderboard prize payouts by +25% (1.25x).',
    svg: `<svg viewBox="0 0 100 100"><polygon points="50,15 85,45 70,85 30,85 15,45" fill="none" stroke="#cd7f32" stroke-width="4"/><circle cx="50" cy="50" r="14" fill="#cd7f32" opacity="0.3"/><text x="50" y="55" font-family="monospace" font-size="11" fill="#fff" text-anchor="middle" font-weight="bold">1.25x</text></svg>`
  },
  {
    id: 'nft_lb_silver',
    name: 'Leaderboard Striker',
    rarity: 'epic',
    group: 'leaderboard',
    price: 100.0,
    faucetBoost: 0,
    gameMultiplier: 0,
    stakingBoost: 0,
    referralMultiplier: 1.0,
    leaderboardMultiplier: 1.5,
    tradeable: true,
    description: 'High-caliber competitive beacon that permanently multiplies all weekly arcade tournament leaderboard prize payouts by +50% (1.5x).',
    svg: `<svg viewBox="0 0 100 100"><polygon points="50,12 88,42 74,88 26,88 12,42" fill="none" stroke="#c0c0c0" stroke-width="4"/><circle cx="50" cy="50" r="15" fill="#c0c0c0" opacity="0.4"/><text x="50" y="55" font-family="monospace" font-size="12" fill="#00f0ff" text-anchor="middle" font-weight="bold">1.5x</text></svg>`
  },
  {
    id: 'nft_lb_gold',
    name: 'Tournament Champion Core',
    rarity: 'legendary',
    group: 'leaderboard',
    price: 500.0,
    faucetBoost: 0,
    gameMultiplier: 0,
    stakingBoost: 0,
    referralMultiplier: 1.0,
    leaderboardMultiplier: 2.0,
    tradeable: true,
    description: 'The supreme tournament relic. Permanently doubles (+100% / 2.0x) all weekly arcade tournament leaderboard prize payouts across all games.',
    svg: `<svg viewBox="0 0 100 100"><polygon points="50,10 90,40 75,85 25,85 10,40" fill="none" stroke="#ffd700" stroke-width="5"/><circle cx="50" cy="50" r="18" fill="#ffd700" opacity="0.3"/><path d="M40 38 L50 25 L60 38 L55 55 L45 55 Z" fill="#ffd700"/><text x="50" y="70" font-family="monospace" font-size="13" fill="#ff007f" text-anchor="middle" font-weight="bold">2.0x</text></svg>`
  },
// --- QUANTUM & RELIC UTILITIES ---
  {
    id: 'nft_relic_seeker',
    name: 'Quantum Relic Seeker',
    rarity: 'legendary',
    group: 'relic',
    price: 1000000,
    currency: 'PGT',
    faucetBoost: 0,
    gameMultiplier: 0,
    stakingBoost: 0,
    referralMultiplier: 1.0,
    relicBoost: 2.0,
    description: 'Advanced quantum resonance detector. Permanently doubles (2x) Quantum Relic spawn rates AND doubles (2x) Mythic & Legendary rarity odds across all arcade games and PolySpace missions.',
    svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="38" fill="none" stroke="#00f0ff" stroke-width="3" stroke-dasharray="6,4"/><polygon points="50,15 85,50 50,85 15,50" fill="none" stroke="#bd00ff" stroke-width="3"/><circle cx="50" cy="50" r="14" fill="#00f0ff" opacity="0.3"/><circle cx="50" cy="50" r="6" fill="#ffd700"/><path d="M50,22 L50,78 M22,50 L78,50" stroke="#00f0ff" stroke-width="2" opacity="0.7"/></svg>`
  },
// --- SPECIAL & ACHIEVEMENT NFTS (EARN-ONLY) ---
  {
    id: 'nft_singularity_conqueror',
    name: 'Singularity Conqueror',
    rarity: 'legendary',
    group: 'trophy',
    price: 0,
    earnOnly: true,
    mintable: true,
    useSvgArt: false,
    unlockHint: '🔒 Conquer System #50',
    icon: '👑',
    faucetBoost: 0,
    gameMultiplier: 0,
    stakingBoost: 0,
    referralMultiplier: 1.0,
    customBonuses: [
      'Exclusive Solar System #50 (Aethelgard Singularity) Trophy',
      'Legendary Prestige Badge & Public Profile Showcase'
    ],
    description: 'Awarded exclusively to Ace Pilots who defeat the Singularity Leviathan Mothership in Solar System #50 (Aethelgard Singularity). Non-purchasable.',
    svg: `<svg viewBox="0 0 100 100"><defs><radialGradient id="sc-core" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#050014"/><stop offset="55%" stop-color="#4c0099"/><stop offset="82%" stop-color="#00f0ff" stop-opacity="0.85"/><stop offset="100%" stop-color="#ffd700" stop-opacity="0"/></radialGradient></defs><circle cx="50" cy="52" r="40" fill="url(#sc-core)"/><ellipse cx="50" cy="52" rx="42" ry="13" fill="none" stroke="#00f0ff" stroke-width="2.5" transform="rotate(-18 50 52)" opacity="0.9"/><ellipse cx="50" cy="52" rx="34" ry="10" fill="none" stroke="#ff007f" stroke-width="2" transform="rotate(20 50 52)" opacity="0.85"/><circle cx="50" cy="52" r="15" fill="#050014" stroke="#ffd700" stroke-width="2.5"/><path d="M35 28 L41 16 L50 23 L59 16 L65 28 Z" fill="#ffd700" stroke="#fff6b8" stroke-width="1.5" stroke-linejoin="round"/><circle cx="50" cy="52" r="4" fill="#00f0ff"/><circle cx="22" cy="30" r="1.5" fill="#fff"/><circle cx="80" cy="34" r="1.8" fill="#ffd700"/><circle cx="76" cy="76" r="1.5" fill="#00f0ff"/><circle cx="25" cy="74" r="1.5" fill="#ff007f"/></svg>`
  },
  {
    id: 'nft_pg_expert',
    name: 'PG Expert Crest',
    rarity: 'legendary',
    group: 'trophy',
    price: 0,
    earnOnly: true,
    mintable: false,
    useSvgArt: true,
    unlockHint: '🔒 Complete Tier 4 Achievements (PG Expert)',
    icon: '👑',
    faucetBoost: 0,
    gameMultiplier: 0,
    stakingBoost: 0,
    referralMultiplier: 1.0,
    customBonuses: [
      'Tier 4 Career Achievements Grand Trophy',
      'PG Expert Golden Halo & Public Profile Showcase'
    ],
    description: 'Awarded exclusively to Polygon Gaming legends who complete all Tier 4 (PG Expert) career achievements alongside 50,000 PGT. Non-purchasable.',
    svg: `<svg viewBox="0 0 100 100"><defs><radialGradient id="pge-halo" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffd700" stop-opacity="0.45"/><stop offset="65%" stop-color="#ff007f" stop-opacity="0.18"/><stop offset="100%" stop-color="#050014" stop-opacity="0"/></radialGradient><linearGradient id="pge-gold" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fff6b8"/><stop offset="50%" stop-color="#ffd700"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient></defs><circle cx="50" cy="50" r="46" fill="url(#pge-halo)"/><polygon points="50,8 84,26 84,66 50,92 16,66 16,26" fill="#0a0d16" stroke="url(#pge-gold)" stroke-width="3.5" stroke-linejoin="round"/><polygon points="50,15 77,30 77,62 50,84 23,62 23,30" fill="none" stroke="#00f0ff" stroke-width="1.5" opacity="0.8"/><path d="M32 39 L40 24 L50 33 L60 24 L68 39 L63 45 L37 45 Z" fill="url(#pge-gold)" stroke="#fff6b8" stroke-width="1.2" stroke-linejoin="round"/><text x="50" y="65" font-family="monospace" font-size="14" font-weight="900" fill="#ffd700" text-anchor="middle" letter-spacing="1">PG</text><text x="50" y="76" font-family="monospace" font-size="7.5" font-weight="800" fill="#00f0ff" text-anchor="middle" letter-spacing="1.2">EXPERT</text><circle cx="24" cy="24" r="1.6" fill="#fff"/><circle cx="76" cy="24" r="1.6" fill="#ffd700"/><circle cx="50" cy="95" r="2" fill="#ff007f"/></svg>`
  },
  // --- LOYALTY MEMBERSHIP NFTS (ACCOUNT AGE EARN-ONLY) ---
  {
    id: 'nft_member_1y',
    name: '1-Year Member',
    rarity: 'rare',
    group: 'loyalty',
    price: 0,
    earnOnly: true,
    mintable: true,
    requiredDays: 365,
    unlockHint: '⏳ 1 Year Account Age (365d)',
    icon: '🏅',
    faucetBoost: 5,
    gameMultiplier: 0,
    stakingBoost: 0,
    referralMultiplier: 1.0,
    description: 'Awarded exclusively to loyal Polygon Gaming pioneers whose account has reached 1 full year (365 days). Permanently boosts 24h Faucet claims by +5%.',
    svg: `<svg viewBox="0 0 100 100"><polygon points="50,10 85,30 85,70 50,90 15,70 15,30" fill="none" stroke="#00f0ff" stroke-width="4"/><circle cx="50" cy="50" r="18" fill="#00f0ff" opacity="0.25"/><text x="50" y="56" font-family="monospace" font-size="16" fill="#00f0ff" text-anchor="middle" font-weight="bold">1Y</text></svg>`
  },
  {
    id: 'nft_member_3y',
    name: '3-Year Member',
    rarity: 'epic',
    group: 'loyalty',
    price: 0,
    earnOnly: true,
    mintable: true,
    requiredDays: 1095,
    unlockHint: '⏳ 3 Years Account Age (1,095d)',
    icon: '🛡️',
    faucetBoost: 15,
    gameMultiplier: 0,
    stakingBoost: 0,
    referralMultiplier: 1.0,
    description: 'Awarded exclusively to veteran Polygon Gaming commanders whose account has reached 3 full years (1,095 days). Permanently boosts 24h Faucet claims by +15%.',
    svg: `<svg viewBox="0 0 100 100"><polygon points="50,10 85,30 85,70 50,90 15,70 15,30" fill="none" stroke="#c084fc" stroke-width="4"/><circle cx="50" cy="50" r="18" fill="#c084fc" opacity="0.25"/><text x="50" y="56" font-family="monospace" font-size="16" fill="#c084fc" text-anchor="middle" font-weight="bold">3Y</text></svg>`
  },
  {
    id: 'nft_member_5y',
    name: '5-Year Member',
    rarity: 'legendary',
    group: 'loyalty',
    price: 0,
    earnOnly: true,
    mintable: true,
    requiredDays: 1825,
    unlockHint: '⏳ 5 Years Account Age (1,825d)',
    icon: '👑',
    faucetBoost: 25,
    gameMultiplier: 0,
    stakingBoost: 0,
    referralMultiplier: 1.0,
    description: 'Awarded exclusively to immortal Polygon Gaming founding legends whose account has reached 5 full years (1,825 days). Permanently boosts 24h Faucet claims by +25%.',
    svg: `<svg viewBox="0 0 100 100"><polygon points="50,10 85,30 85,70 50,90 15,70 15,30" fill="none" stroke="#ffd700" stroke-width="4"/><circle cx="50" cy="50" r="18" fill="#ffd700" opacity="0.25"/><text x="50" y="56" font-family="monospace" font-size="16" fill="#ffd700" text-anchor="middle" font-weight="bold">5Y</text></svg>`
  }
];

// --- NFT Image Fallback Helper ---
export function handleNftImageError(imgEl, nftId) {
  if (!imgEl) return;
  imgEl.onerror = null;
  const nft = NFT_REGISTRY.find(n => n.id === nftId);
  if (nft && nft.svg && imgEl.parentElement) {
    imgEl.parentElement.innerHTML = nft.svg;
  }
}
if (typeof window !== 'undefined') {
  window.handleNftImageError = handleNftImageError;
}

export function renderMysteryCrates() {
  const grid = document.getElementById('nft-crates-grid');
  if (!grid) return;

  grid.innerHTML = `
    <!-- PGT Mystery Box -->
    <div class="nft-card rarity-epic">
      <div class="nft-art-container">
        <div class="nft-art-bg"></div>
        <div class="nft-art-svg" style="display:flex; justify-content:center; align-items:center; width:100%; height:100%; font-size:4.5rem;">🎁</div>
        <span class="nft-rarity-badge rarity-epic">EPIC CRATE</span>
      </div>
      <div class="nft-details">
        <h4 class="nft-name">PGT Cyber Mystery Crate</h4>
        <p style="font-size:0.8rem; color:var(--text-dim); line-height:1.3; min-height:35px;">Unbox quantum loot! ~85% average PGT return (200–1,500 PGT) + 1% chance for rare Utility Core NFTs!</p>
        <div class="nft-bonus">
          <span>🎲 ~85% Avg PGT Return (200-1.5k)</span><br>
          <span>💎 1% Rare NFT Drop Rate</span>
        </div>
        <div class="nft-buy-footer">
          <span class="nft-price">1,000 PGT</span>
          <button class="btn-nft-action" onclick="buyPgtMysteryBox()">Buy & Open Crate</button>
        </div>
      </div>
    </div>

    <!-- POL Mystery Box -->
    <div class="nft-card rarity-legendary">
      <div class="nft-art-container">
        <div class="nft-art-bg"></div>
        <div class="nft-art-svg" style="display:flex; justify-content:center; align-items:center; width:100%; height:100%; font-size:4.5rem;">✨</div>
        <span class="nft-rarity-badge rarity-legendary">POL CRATE</span>
      </div>
      <div class="nft-details">
        <h4 class="nft-name">POL Quantum Crate</h4>
        <p style="font-size:0.8rem; color:var(--text-dim); line-height:1.3; min-height:35px;">Premium Polygon crate! Guaranteed 2.5k–5k PGT + 10% chance for Epic NFT Core!</p>
        <div class="nft-bonus">
          <span>⚡ 2.5k–5k PGT Loot</span><br>
          <span>💎 10% Epic NFT Drop Rate</span>
        </div>
        <div class="nft-buy-footer">
          <span class="nft-price">50.0 POL</span>
          <button class="btn-nft-action" onclick="buyPolMysteryBox()">Buy with POL</button>
        </div>
      </div>
    </div>
  `;
}

export function renderNftMarketplace() {
  const grid = document.getElementById('nft-market-grid');
  if (!grid) return;
  
  grid.innerHTML = `
    <div style="grid-column: 1/-1; margin-bottom: 1rem;">
      <h3 style="color: var(--color-warning); border-bottom: 1px solid var(--border-glass); padding-bottom: 0.5rem; font-size: 1.2rem; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 0.5rem;">🎟️ VIP Access Passes (Monthly & Yearly)</h3>
    </div>
    <div id="nft-group-special" class="nft-sub-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1.5rem; grid-column: 1/-1; margin-bottom: 2rem;"></div>

    <div style="grid-column: 1/-1; margin-bottom: 1rem;">
      <h3 style="color: #00f0ff; border-bottom: 1px solid var(--border-glass); padding-bottom: 0.5rem; font-size: 1.2rem; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 1rem;">🔮 Quantum Relic Utilities (On-Site PGT)</h3>
    </div>
    <div id="nft-group-relic" class="nft-sub-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1.5rem; grid-column: 1/-1; margin-bottom: 2rem;"></div>

    <div style="grid-column: 1/-1; margin-bottom: 1rem;">
      <h3 style="color: var(--color-primary); border-bottom: 1px solid var(--border-glass); padding-bottom: 0.5rem; font-size: 1.2rem; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 1rem;">⚡ Faucet Boost Cores</h3>
    </div>
    <div id="nft-group-faucet" class="nft-sub-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1.5rem; grid-column: 1/-1; margin-bottom: 2rem;"></div>

    <div style="grid-column: 1/-1; margin-bottom: 1rem;">
      <h3 style="color: #ffd700; border-bottom: 1px solid var(--border-glass); padding-bottom: 0.5rem; font-size: 1.2rem; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 1rem;">🏆 Leaderboard Tournament Multipliers</h3>
    </div>
    <div id="nft-group-leaderboard" class="nft-sub-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1.5rem; grid-column: 1/-1; margin-bottom: 2rem;"></div>

    <div style="grid-column: 1/-1; margin-bottom: 1rem;">
      <h3 style="color: var(--color-accent); border-bottom: 1px solid var(--border-glass); padding-bottom: 0.5rem; font-size: 1.2rem; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 1rem;">🎮 Arcade PGT Payout Cores</h3>
    </div>
    <div id="nft-group-game" class="nft-sub-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1.5rem; grid-column: 1/-1; margin-bottom: 2rem;"></div>

    <div style="grid-column: 1/-1; margin-bottom: 1rem;">
      <h3 style="color: var(--color-secondary); border-bottom: 1px solid var(--border-glass); padding-bottom: 0.5rem; font-size: 1.2rem; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 1rem;">🔗 Referral Multiplier Cores</h3>
    </div>
    <div id="nft-group-referral" class="nft-sub-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1.5rem; grid-column: 1/-1; margin-bottom: 1rem;"></div>

    <div style="grid-column: 1/-1; margin-bottom: 1rem;">
      <h3 style="color: var(--color-success); border-bottom: 1px solid var(--border-glass); padding-bottom: 0.5rem; font-size: 1.2rem; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 1rem;">📈 Staking Yield Cores</h3>
    </div>
    <div id="nft-group-staking" class="nft-sub-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1.5rem; grid-column: 1/-1; margin-bottom: 2rem;"></div>

    <div style="grid-column: 1/-1; margin-bottom: 1rem;">
      <h3 style="color: #ffd700; border-bottom: 1px solid var(--border-glass); padding-bottom: 0.5rem; font-size: 1.2rem; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 1rem;">🌟 Special NFTs (Earn-Only)</h3>
    </div>
    <div id="nft-group-trophy" class="nft-sub-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1.5rem; grid-column: 1/-1; margin-bottom: 1rem;"></div>
  `;

  const specialContainer = document.getElementById('nft-group-special');
  const relicContainer = document.getElementById('nft-group-relic');
  const leaderboardContainer = document.getElementById('nft-group-leaderboard');
  const faucetContainer = document.getElementById('nft-group-faucet');
  const gameContainer = document.getElementById('nft-group-game');
  const referralContainer = document.getElementById('nft-group-referral');
  const stakingContainer = document.getElementById('nft-group-staking');
  const trophyContainer = document.getElementById('nft-group-trophy');

  NFT_REGISTRY.forEach(nft => {
    const combinedIds = [...(appState.state.ownedNfts || []), ...(appState.state.crateNfts || [])];
    const isConsumable = (nft.id.startsWith('nft_vip_pass'));
    const ownedCount = combinedIds.filter(id => id === nft.id).length;
    const isOwned = !isConsumable && ownedCount > 0;
    
    // Calculate boost textual representation
    let bonuses = [];
    if (nft.id === 'nft_vip_pass_t1') {
      bonuses.push('1.5x PGT Faucet & Arcade Payout');
      bonuses.push('1.25x Staking APY Boost (+25%)');
      bonuses.push('1.0x VIP POL Faucet Access');
      bonuses.push('1.5x Plays/Day');
      bonuses.push('10% Faster Cooldown');
      bonuses.push('1.25x Weekly Tournament Prize Bonus');
      bonuses.push('Faucet Turnstile Bypass & VIP Game Access');
    } else if (nft.id === 'nft_vip_pass' || nft.id === 'nft_vip_pass_yearly') {
      bonuses.push('2.5x PGT & POL Faucets');
      bonuses.push('2.0x Arcade PGT Payout');
      bonuses.push('2.0x Staking APY Boost (+100%)');
      bonuses.push('2x Plays/Day');
      bonuses.push('20% Faster Cooldown');
      bonuses.push('2.0x Weekly Tournament Prize');
      bonuses.push('2.0x Referral Commissions');
      bonuses.push('Faucet Turnstile Bypass & VIP Game Access');
    } else {
      if (nft.faucetBoost > 0) bonuses.push(`Faucet claim +${nft.faucetBoost}%`);
      if (nft.gameMultiplier > 0) bonuses.push(`Arcade PGT payout +${nft.gameMultiplier}%`);
      if (nft.stakingBoost > 0) bonuses.push(`Staking APY +${nft.stakingBoost}%`);
      if (nft.leaderboardMultiplier > 1.0) bonuses.push(`Weekly Leaderboard Prize ${nft.leaderboardMultiplier}x`);
      if (nft.referralMultiplier > 1.0) {
        const pct = Math.round((nft.referralMultiplier - 1.0) * 100);
        bonuses.push(`Referral rewards +${pct}%`);
      }
      if (nft.relicBoost && nft.relicBoost > 1.0) {
        bonuses.push(`Quantum Relic spawn chance x${nft.relicBoost} (+100%)`);
      }
      if (Array.isArray(nft.customBonuses) && nft.customBonuses.length > 0) {
        bonuses.push(...nft.customBonuses);
      }
    }

    const priceLabel = nft.earnOnly
      ? 'Special NFT'
      : (nft.currency === 'PGT')
        ? `${(nft.price).toLocaleString()} PGT`
        : `${parseFloat(nft.price || 0).toFixed(2)} POL`;

    let actionButtonHtml = '';
    if (nft.earnOnly) {
      actionButtonHtml = isOwned
        ? `<button class="btn-nft-action" style="cursor:not-allowed; opacity:0.9; background: linear-gradient(135deg, rgba(255, 215, 0, 0.22), rgba(189, 0, 255, 0.22)); color: #ffd700; border: 1px solid #ffd700; font-weight: 800;" disabled>👑 Earned / Owned</button>`
        : `<button class="btn-nft-action" style="cursor:not-allowed; opacity:0.8; background: rgba(189, 0, 255, 0.14); color: #e2b8ff; border: 1px solid rgba(189, 0, 255, 0.45); font-weight: 700;" disabled>${nft.unlockHint || '🔒 Earn-Only'}</button>`;
    } else if (nft.currency === 'PGT') {
      actionButtonHtml = isOwned
        ? `<button class="btn-nft-action" style="cursor:not-allowed; opacity:0.7; background: rgba(0, 240, 255, 0.15); color: #00f0ff; border: 1px solid #00f0ff;" disabled>⚡ Active / Owned</button>`
        : `<button class="btn-nft-action" style="background: linear-gradient(135deg, #00f0ff, #bd00ff); color: #000; font-weight: 700; border: none;" onclick="buyOnsiteNft('${nft.id}')">Buy with PGT</button>`;
    } else {
      actionButtonHtml = isConsumable 
        ? (ownedCount > 0 
            ? `<button class="btn-nft-action" style="background: var(--color-warning); color: #000; font-weight: 700;" onclick="purchaseNft('${nft.id}')">Buy More (${ownedCount} in Bag)</button>` 
            : `<button class="btn-nft-action" onclick="purchaseNft('${nft.id}')">Buy Pass</button>`)
        : isOwned 
          ? `<button class="btn-nft-action" style="cursor:not-allowed; opacity:0.6;" disabled>Owned</button>` 
          : `<button class="btn-nft-action" onclick="purchaseNft('${nft.id}')">Buy NFT</button>`;
    }

    const card = document.createElement('div');
    card.className = `nft-card rarity-${nft.rarity}`;
    card.innerHTML = `
      <div class="nft-art-container">
        <div class="nft-art-bg"></div>
        <div class="nft-art-svg" style="display:flex; justify-content:center; align-items:center; width:100%; height:100%;">
          ${nft.useSvgArt && nft.svg
            ? nft.svg
            : `<img src="metadata/images/${nft.id}.png" alt="${nft.name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px; position: relative; z-index: 10;" onerror="window.handleNftImageError(this, '${nft.id}')" />`
          }
        </div>
        <span class="nft-rarity-badge rarity-${nft.rarity}">${nft.rarity}</span>
      </div>
      <div class="nft-details">
        <h4 class="nft-name">${nft.name}</h4>
        <p style="font-size:0.8rem; color:var(--text-dim); line-height:1.3; min-height:35px;">${nft.description}</p>
        <div class="nft-bonus">
          ${bonuses.map(b => `<span>🚀 ${b}</span>`).join('<br>')}
        </div>
        <div class="nft-buy-footer">
          <span class="nft-price">${priceLabel}</span>
          ${actionButtonHtml}
        </div>
      </div>
    `;

    if (nft.group === 'faucet' && faucetContainer) {
      faucetContainer.appendChild(card);
    } else if (nft.group === 'relic' && relicContainer) {
      relicContainer.appendChild(card);
    } else if (nft.group === 'leaderboard' && leaderboardContainer) {
      leaderboardContainer.appendChild(card);
    } else if (nft.group === 'game' && gameContainer) {
      gameContainer.appendChild(card);
    } else if (nft.group === 'referral' && referralContainer) {
      referralContainer.appendChild(card);
    } else if (nft.group === 'staking' && stakingContainer) {
      stakingContainer.appendChild(card);
    } else if (nft.group === 'special' && specialContainer) {
      specialContainer.appendChild(card);
    } else if ((nft.group === 'trophy' || nft.group === 'loyalty') && trophyContainer) {
      trophyContainer.appendChild(card);
    }
  });
}

let _pendingNftMintRequests = [];
let _hasLoadedNftMintRequests = false;
let _isLoadingNftMintRequests = false;

export async function loadMyNftMintRequests(force = false) {
  if (_isLoadingNftMintRequests) return;
  if (!force && _hasLoadedNftMintRequests) return;
  if (!appState?.isPlayerConnected?.()) return;

  const pid = typeof appState.getPlayerId === 'function' ? appState.getPlayerId() : appState.state.playerId;
  if (!pid || pid.startsWith('0xguest')) return;

  _isLoadingNftMintRequests = true;
  try {
    const { data, error } = await executeAuthenticatedRpc('get_my_nft_mint_requests', {
      p_player_id: pid
    });
    if (!error && data?.success && Array.isArray(data.requests)) {
      _pendingNftMintRequests = data.requests.filter(r => r && r.status === 'pending');
      _hasLoadedNftMintRequests = true;
      renderNftInventory();
    }
  } catch (e) {
    console.warn('[loadMyNftMintRequests] Notice:', e);
  } finally {
    _isLoadingNftMintRequests = false;
  }
}

let _isSubmittingMintRequest = false;
export async function requestFreeNftMint(nftId, nftName) {
  if (_isSubmittingMintRequest) return;
  if (!appState?.isPlayerConnected?.()) {
    triggerToast('Please log in to request a free on-chain NFT mint.', 'error');
    if (window.openModal) window.openModal('wallet');
    return;
  }

  const wallet = (appState.state.linkedWalletAddress || '').trim();
  if (!/^0x[a-fA-F0-9]{40}$/.test(wallet) || wallet.toLowerCase().startsWith('0xpgt') || wallet.toLowerCase().startsWith('0xg')) {
    triggerToast('Please link your Polygon EVM wallet in Profile first so we know where to mint your NFT!', 'warning');
    if (window.switchTab) window.switchTab('profile');
    return;
  }

  const pid = typeof appState.getPlayerId === 'function' ? appState.getPlayerId() : appState.state.playerId;
  const shortWallet = `${wallet.slice(0, 6)}...${wallet.slice(-4)}`;
  const confirmed = await confirmDialog({
    title: '🚀 Free On-Chain Polygon Mint',
    message: `Request a free on-chain Polygon mint for "${nftName || nftId}"?`,
    details: [
      { label: 'Recipient Wallet', value: shortWallet },
      { label: 'Cost', value: '0 POL (Admin covers gas)' },
      'The in-game copy will be escrowed (removed from in-game inventory) immediately while Admin approves and mints it to your Polygon wallet.'
    ],
    confirmText: 'Submit Mint Request',
    cancelText: 'Cancel',
    tone: 'primary'
  });
  if (!confirmed) return;

  _isSubmittingMintRequest = true;
  try {
    triggerToast(`Submitting free on-chain mint request for ${nftName || nftId}...`, 'info');
    const { data, error } = await executeAuthenticatedRpc('submit_nft_mint_request', {
      p_player_id: pid,
      p_nft_id: nftId,
      p_nft_name: nftName || nftId
    });
    if (error || !data?.success) {
      triggerToast(data?.error || error?.message || 'Could not submit mint request.', 'error');
      return;
    }

    if (Array.isArray(data.crate_nfts)) {
      appState.update({ crateNfts: data.crate_nfts });
    }
    _pendingNftMintRequests.unshift({
      id: data.request_id,
      nft_id: data.nft_id || nftId,
      nft_name: data.nft_name || nftName || nftId,
      linked_wallet_address: data.linked_wallet_address || wallet,
      status: 'pending',
      created_at: new Date().toISOString()
    });
    _hasLoadedNftMintRequests = true;
    sfx.playPowerUp();
    triggerToast(`🚀 Mint request #${data.request_id} submitted! In-game copy escrowed while Admin mints ${data.nft_name || nftName || nftId} to ${shortWallet}.`, 'success');
    renderNftInventory();
  } catch (err) {
    console.error('[requestFreeNftMint] Error:', err);
    triggerToast(err?.message || 'Failed to submit mint request.', 'error');
  } finally {
    _isSubmittingMintRequest = false;
  }
}

let _isClaimingLoyaltyNft = false;
export async function claimLoyaltyMemberNft(nftId, nftName) {
  if (_isClaimingLoyaltyNft) return;
  if (!appState?.isPlayerConnected?.()) {
    triggerToast('Please sign in to claim your Loyalty Membership NFT.', 'error');
    return;
  }
  const playerId = appState.state.playerId || appState.state.walletAddress;
  if (!playerId) return;

  _isClaimingLoyaltyNft = true;
  try {
    triggerToast(`Verifying account age on server for ${nftName || nftId}...`, 'info');
    const { data, error } = await executeAuthenticatedRpc('claim_loyalty_member_nft', {
      p_player_id: playerId,
      p_nft_id: nftId
    });
    if (error || !data || !data.success) {
      triggerToast(data?.error || error?.message || 'Account not eligible yet.', 'error');
      return;
    }
    const nextCrates = Array.isArray(data.crate_nfts)
      ? data.crate_nfts
      : [...(appState.state.crateNfts || []), nftId];
    appState.update({ crateNfts: nextCrates });
    triggerToast(`🎉 Claimed ${data.nft_name || nftName}! Faucet boost is now active — you can also request a free Polygon on-chain mint below.`, 'success');
    renderNftInventory();
  } catch (err) {
    console.error('[claimLoyaltyMemberNft] Error:', err);
    triggerToast(err?.message || 'Failed to claim Loyalty NFT.', 'error');
  } finally {
    _isClaimingLoyaltyNft = false;
  }
}

if (typeof window !== 'undefined') {
  window.requestFreeNftMint = requestFreeNftMint;
  window.loadMyNftMintRequests = loadMyNftMintRequests;
  window.claimLoyaltyMemberNft = claimLoyaltyMemberNft;
}

// --- Black Friday 2026 BOGO NFT Promo (Buy 1 Get 1 Equal or Cheaper) ---
const BF_PROMO_END_MS = Date.parse('2026-12-01T04:59:59Z');
const BF_PENDING_KEY = 'polygame_pending_bf_bogo';

export function isBlackFridayBogoActive() {
  return Date.now() <= BF_PROMO_END_MS;
}

function savePendingBlackFridayBogo(payload) {
  try {
    if (payload) localStorage.setItem(BF_PENDING_KEY, JSON.stringify(payload));
    else localStorage.removeItem(BF_PENDING_KEY);
  } catch (e) {}
  updateBlackFridayBannerUI();
}

function getPendingBlackFridayBogo() {
  try {
    const raw = localStorage.getItem(BF_PENDING_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function updateBlackFridayBannerUI() {
  if (typeof document === 'undefined') return;
  const banner = document.getElementById('black-friday-top-banner');
  if (!banner) return;

  if (!isBlackFridayBogoActive()) {
    banner.style.display = 'none';
    return;
  }

  const pending = getPendingBlackFridayBogo();
  const resumeBtn = document.getElementById('btn-bf-resume-bogo');
  if (resumeBtn) {
    resumeBtn.style.display = pending ? 'inline-block' : 'none';
  }

  let dismissed = false;
  try { dismissed = sessionStorage.getItem('bf_banner_dismissed') === '1'; } catch (e) {}
  if (dismissed && !pending) {
    banner.style.display = 'none';
    return;
  }

  const countdownEl = document.getElementById('bf-banner-countdown');
  if (countdownEl) {
    const diffSec = Math.max(0, Math.floor((BF_PROMO_END_MS - Date.now()) / 1000));
    const d = Math.floor(diffSec / 86400);
    const h = Math.floor((diffSec % 86400) / 3600);
    const m = Math.floor((diffSec % 3600) / 60);
    countdownEl.textContent = `⏳ ${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m left`;
  }
  banner.style.display = 'flex';
}

export function resumePendingBlackFridayBogo() {
  const pending = getPendingBlackFridayBogo();
  if (!pending || !pending.txHash) {
    triggerToast('No pending Black Friday BOGO claim found.', 'info');
    return;
  }
  openBlackFridayBogoModal(pending.txHash, pending.purchasedNftId, pending.purchasedNftName, pending.purchasedPricePol);
}

export function openBlackFridayBogoModal(txHash, purchasedNftId, purchasedNftName, purchasedPricePol) {
  if (typeof document === 'undefined') return;
  let overlay = document.getElementById('bf-bogo-modal-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'bf-bogo-modal-overlay';
    overlay.style.cssText = 'position:fixed; inset:0; z-index:100000010; background:rgba(3,5,15,0.88); backdrop-filter:blur(8px); display:flex; align-items:center; justify-content:center; padding:1rem;';
    document.body.appendChild(overlay);
  }

  const eligible = NFT_REGISTRY
    .filter(n => !n.earnOnly && n.price > 0 && n.price <= Number(purchasedPricePol || 0) + 0.0001 && n.group !== 'mystery' && n.currency !== 'PGT')
    .sort((a, b) => b.price - a.price);

  const safeTx = String(txHash || '').replace(/'/g, '');
  overlay.innerHTML = `
    <div style="width:100%; max-width:720px; max-height:88vh; overflow-y:auto; background:linear-gradient(160deg, #120921 0%, #090d1a 100%); border:2px solid rgba(255,215,0,0.65); border-radius:16px; padding:1.4rem; box-shadow:0 0 40px rgba(255,149,0,0.35); color:#fff;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; margin-bottom:0.75rem;">
        <div>
          <span style="background:linear-gradient(135deg,#ffd700,#ff6b00); color:#000; font-weight:900; font-size:0.72rem; padding:0.2rem 0.6rem; border-radius:999px; letter-spacing:0.8px;">🔥 BLACK FRIDAY BOGO UNLOCKED</span>
          <h3 style="margin:0.45rem 0 0 0; font-size:1.3rem; color:#ffd700;">Pick Your FREE Bonus NFT!</h3>
        </div>
        <button type="button" onclick="document.getElementById('bf-bogo-modal-overlay').remove()" style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.2); color:#fff; border-radius:8px; padding:0.35rem 0.65rem; cursor:pointer; font-weight:700;">✕</button>
      </div>
      <p style="font-size:0.86rem; color:var(--text-dim); margin-bottom:1rem; line-height:1.45;">
        Thanks for purchasing <strong style="color:#fff;">${String(purchasedNftName || purchasedNftId).replace(/</g, '&lt;')} (${purchasedPricePol} POL)</strong>!
        Choose any <strong>1 NFT</strong> below worth <strong>${purchasedPricePol} POL or less</strong> completely FREE. It activates immediately in-game, and you can also request a free on-chain mint anytime from <em>My Inventory</em>.
      </p>
      <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(195px, 1fr)); gap:0.85rem;">
        ${eligible.map(n => `
          <div style="background:rgba(0,0,0,0.45); border:1px solid rgba(255,215,0,0.3); border-radius:10px; padding:0.75rem; display:flex; flex-direction:column; justify-content:space-between; gap:0.5rem;">
            <div style="display:flex; align-items:center; gap:0.6rem;">
              <img src="metadata/images/${n.id}.png" alt="${n.name}" style="width:48px; height:48px; border-radius:8px; object-fit:cover; border:1px solid rgba(255,255,255,0.15);" onerror="this.style.display='none'" />
              <div>
                <div style="font-weight:800; font-size:0.88rem; color:#fff;">${n.name}</div>
                <div style="font-size:0.75rem; color:#ffd700; font-weight:700;"><span style="text-decoration:line-through; opacity:0.65; margin-right:4px;">${n.price} POL</span> FREE</div>
              </div>
            </div>
            <button type="button" class="btn-bf-claim-pick" onclick="window.claimBlackFridayBogoPick('${safeTx}', '${n.id}', '${String(n.name).replace(/'/g, "\\'")}')" style="width:100%; background:linear-gradient(135deg,#00ff88,#00f0ff); color:#000; font-weight:900; font-size:0.78rem; padding:0.45rem; border:none; border-radius:6px; cursor:pointer;">
              🎁 Claim FREE
            </button>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

export async function claimBlackFridayBogoPick(txHash, freeNftId, freeNftName) {
  if (!supabase) return;
  const btns = document.querySelectorAll('.btn-bf-claim-pick');
  btns.forEach(b => { b.disabled = true; b.style.opacity = '0.6'; });

  try {
    await ensureValidSupabaseSession(true).catch(() => {});
    triggerToast(`Verifying Polygon purchase & claiming FREE ${freeNftName || freeNftId}...`, 'info');
    let { data, error } = await supabase.functions.invoke('claim-black-friday-bogo', {
      body: { txHash, freeNftId }
    });
    // Retry once after 2.5s if Polygon public RPC hasn't indexed the fresh receipt yet
    if ((error || !data?.success) && String(data?.error || error?.message || '').toLowerCase().includes('not yet confirmed')) {
      await new Promise(r => setTimeout(r, 2500));
      ({ data, error } = await supabase.functions.invoke('claim-black-friday-bogo', {
        body: { txHash, freeNftId }
      }));
    }
    if (error || !data?.success) {
      triggerToast(data?.error || error?.message || 'Could not claim Black Friday BOGO NFT.', 'error');
      btns.forEach(b => { b.disabled = false; b.style.opacity = '1'; });
      return;
    }

    if (Array.isArray(data.crate_nfts)) {
      appState.update({ crateNfts: data.crate_nfts });
    }
    savePendingBlackFridayBogo(null);
    document.getElementById('bf-bogo-modal-overlay')?.remove();
    sfx.playPowerUp();
    triggerToast(`🎉 BLACK FRIDAY BOGO! FREE ${data.free_nft_name || freeNftName} added to your Inventory!`, 'success');
    renderNftInventory();
    renderNftMarketplace();
  } catch (err) {
    console.error('[claimBlackFridayBogoPick] Error:', err);
    triggerToast(err?.message || 'BOGO claim failed. You can retry from the top banner.', 'error');
    btns.forEach(b => { b.disabled = false; b.style.opacity = '1'; });
  }
}

if (typeof window !== 'undefined') {
  window.isBlackFridayBogoActive = isBlackFridayBogoActive;
  window.openBlackFridayBogoModal = openBlackFridayBogoModal;
  window.resumePendingBlackFridayBogo = resumePendingBlackFridayBogo;
  window.claimBlackFridayBogoPick = claimBlackFridayBogoPick;
  const startBfBanner = () => {
    updateBlackFridayBannerUI();
    setInterval(updateBlackFridayBannerUI, 30000);
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startBfBanner, { once: true });
  } else {
    startBfBanner();
  }
}

export function renderNftInventory() {
  const grid = document.getElementById('nft-inventory-grid');
  if (!grid) return;
  if (!_hasLoadedNftMintRequests && appState?.isPlayerConnected?.()) {
    loadMyNftMintRequests();
  }
  
  grid.innerHTML = '';
  const chainIds = appState.state.ownedNfts || [];
  const crateIds = appState.state.crateNfts || [];
  const combinedIds = [...chainIds, ...crateIds];
  
  const badgeEl = document.getElementById('inventory-count-badge');
  if (badgeEl) badgeEl.innerText = combinedIds.length;

  const normalizeId = id => (id === 'nft_quantum_core' ? 'nft_gold_turbine' : (id === 'nft_hyper_drive' ? 'nft_pulse_blaster' : id));

  const onchainCounts = {};
  (appState.state.ownedNfts || []).forEach(rawId => {
    const id = normalizeId(rawId);
    onchainCounts[id] = (onchainCounts[id] || 0) + 1;
  });

  const offchainCounts = {};
  (appState.state.crateNfts || []).forEach(rawId => {
    const id = normalizeId(rawId);
    offchainCounts[id] = (offchainCounts[id] || 0) + 1;
  });

  const loyaltyIds = ['nft_member_1y', 'nft_member_3y', 'nft_member_5y'];
  const allUniqueIds = Array.from(new Set([...Object.keys(onchainCounts), ...Object.keys(offchainCounts)]))
    .filter(id => !loyaltyIds.includes(id));

  const createdAtRaw = appState?.state?.createdAt || null;
  const createdMs = createdAtRaw ? new Date(createdAtRaw).getTime() : NaN;
  const accountAgeDays = (!isNaN(createdMs) && createdMs > 0)
    ? Math.max(0, Math.floor((Date.now() - createdMs) / 86400000))
    : 0;
  const isConnected = !!(appState?.isPlayerConnected?.());

  const renderLoyaltySectionHtml = () => {
    const loyaltyNfts = loyaltyIds.map(id => NFT_REGISTRY.find(n => n.id === id)).filter(Boolean);
    const cardsHtml = loyaltyNfts.map(nft => {
      const reqDays = nft.requiredDays || 365;
      const onchainQty = onchainCounts[nft.id] || 0;
      const offchainQty = offchainCounts[nft.id] || 0;
      const isOwned = (onchainQty + offchainQty) > 0;
      const isPendingMint = _pendingNftMintRequests.some(r => String(r.nft_id || '').toLowerCase() === nft.id);
      const isEligible = isConnected && !isNaN(createdMs) && accountAgeDays >= reqDays;
      const pct = Math.min(100, Math.round((accountAgeDays / reqDays) * 100));
      const daysLeft = Math.max(0, reqDays - accountAgeDays);
      const isEquipped = appState.state.equippedNft === nft.id;
      const safeName = String(nft.name || nft.id).replace(/'/g, "\\'");

      let statusBadges = '';
      if (onchainQty > 0) statusBadges += `<span style="background:rgba(130,71,229,0.2); color:#b388ff; padding:2px 8px; border:1px solid rgba(130,71,229,0.5); border-radius:4px; font-size:0.75rem; font-weight:bold;">Polygon x${onchainQty}</span>`;
      if (offchainQty > 0) statusBadges += `<span style="background:rgba(255,0,102,0.2); color:#ff4d88; padding:2px 8px; border:1px solid rgba(255,0,102,0.5); border-radius:4px; font-size:0.75rem; font-weight:bold;">In-Game x${offchainQty}</span>`;
      if (isPendingMint) statusBadges += `<span style="background:rgba(255,170,0,0.18); color:#ffbb33; padding:2px 8px; border:1px solid rgba(255,170,0,0.45); border-radius:4px; font-size:0.75rem; font-weight:bold;">⏳ Mint Pending</span>`;
      if (!isOwned && !isPendingMint) {
        statusBadges += isEligible
          ? `<span style="background:rgba(0,255,136,0.18); color:#00ff88; padding:2px 8px; border:1px solid rgba(0,255,136,0.5); border-radius:4px; font-size:0.75rem; font-weight:bold;">✨ Eligible to Claim!</span>`
          : `<span style="background:rgba(148,163,184,0.15); color:#94a3b8; padding:2px 8px; border:1px solid rgba(148,163,184,0.3); border-radius:4px; font-size:0.75rem; font-weight:bold;">🔒 Locked (${daysLeft.toLocaleString()}d left)</span>`;
      }

      let actionHtml = '';
      if (isOwned) {
        actionHtml = `
          <span style="font-size: 0.8rem; font-weight: 700; color: ${isEquipped ? 'var(--color-accent)' : 'var(--color-success)'}">
            ${isEquipped ? '⭐ Displayed on Profile' : '⚡ Active Boost (Passive)'}
          </span>
          <button class="btn-nft-action" onclick="toggleEquipNft('${nft.id}')">
            ${isEquipped ? 'Undisplay' : 'Display NFT'}
          </button>
          ${offchainQty > 0 ? `
            <button class="btn-nft-action" style="width:100%; background:linear-gradient(135deg, rgba(0,240,255,0.16), rgba(189,0,255,0.18)); border:1px solid var(--color-primary); color:#00f0ff; font-weight:800; font-size:0.78rem;" onclick="requestFreeNftMint('${nft.id}', '${safeName}')">
              🚀 Request Free On-Chain Mint (0 POL)
            </button>` : ''}
        `;
      } else if (isPendingMint) {
        actionHtml = `<span style="font-size:0.78rem; color:#ffbb33; font-weight:700; width:100%; text-align:center;">⏳ Free Polygon mint queued for Admin approval</span>`;
      } else if (isEligible) {
        actionHtml = `
          <button class="btn-nft-action" style="width:100%; background:linear-gradient(135deg, #00ff88, #00f0ff); color:#000; border:none; font-weight:900; font-size:0.82rem; padding:0.5rem;" onclick="claimLoyaltyMemberNft('${nft.id}', '${safeName}')">
            🎁 Claim ${nft.name} NFT (Free)
          </button>
        `;
      } else {
        actionHtml = `
          <div style="width:100%;">
            <div style="display:flex; justify-content:space-between; font-size:0.72rem; color:var(--text-muted); margin-bottom:4px;">
              <span>Account Age: <strong style="color:#fff;">${isConnected ? `${accountAgeDays.toLocaleString()}d` : 'Sign in'}</strong></span>
              <span>${reqDays.toLocaleString()}d (${pct}%)</span>
            </div>
            <div style="height:6px; background:rgba(255,255,255,0.08); border-radius:999px; overflow:hidden;">
              <div style="height:100%; width:${pct}%; background:linear-gradient(90deg, #00f0ff, #c084fc, #ffd700); border-radius:999px;"></div>
            </div>
          </div>
        `;
      }

      return `
        <div class="nft-card rarity-${nft.rarity} ${isEquipped ? 'active-equipped' : ''}" style="${!isOwned && !isEligible ? 'opacity:0.84;' : ''}">
          <div class="nft-art-container">
            <div class="nft-art-bg" style="background-color: var(--border-color-rarity);"></div>
            <div class="nft-art-svg" style="display:flex; justify-content:center; align-items:center; width:100%; height:100%;">
              <img src="metadata/images/${nft.id}.png" alt="${nft.name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px; position: relative; z-index: 10; ${!isOwned && !isEligible ? 'filter: saturate(0.55) brightness(0.78);' : ''}" onerror="window.handleNftImageError(this, '${nft.id}')" />
            </div>
            <span class="nft-rarity-badge rarity-${nft.rarity}">${nft.rarity}</span>
          </div>
          <div class="nft-details">
            <h4 class="nft-name">${nft.icon} ${nft.name}</h4>
            <div style="display:flex; gap:6px; margin-bottom:8px; flex-wrap:wrap;">${statusBadges}</div>
            <div class="nft-bonus"><span>🚀 Faucet claim +${nft.faucetBoost}%</span></div>
            <div class="nft-buy-footer" style="border:none; padding-top:0.5rem; margin-top:0.5rem; flex-wrap:wrap; gap:0.5rem;">
              ${actionHtml}
            </div>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div style="grid-column: 1/-1; margin-bottom: 0.5rem; margin-top: 1rem;">
        <h3 style="color: #ffd700; border-bottom: 1px solid var(--border-glass); padding-bottom: 0.5rem; font-size: 1.2rem; text-transform: uppercase; letter-spacing: 0.05em;">⏳ Loyalty Membership Badges (1Y • 3Y • 5Y)</h3>
        <div style="font-size:0.78rem; color:var(--text-muted); margin-top:0.35rem;">Server-verified account age milestones. Unlock passive Faucet boosts &amp; request a free Polygon on-chain mint once your account reaches 1, 3, or 5 years!</div>
      </div>
      <div id="inv-group-loyalty" class="nft-sub-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1.5rem; grid-column: 1/-1; margin-bottom: 2rem;">
        ${cardsHtml}
      </div>
    `;
  };

  if (allUniqueIds.length === 0 && _pendingNftMintRequests.length === 0) {
    grid.innerHTML = `
      ${renderLoyaltySectionHtml()}
      <div style="grid-column: 1/-1; text-align: center; padding: 2rem 0; color: var(--text-dim);">
        <div style="font-size: 2rem; margin-bottom: 0.5rem;">🎒</div>
        No other utility NFTs yet. Buy utility cores in the marketplace to unlock massive boosts.
      </div>
    `;
    return;
  }

  const categories = {
    'special': { title: '🎟️ Special Access Passes', color: 'var(--color-warning)' },
    'leaderboard': { title: '🏆 Leaderboard Tournament Multipliers', color: '#ffd700' },
    'relic': { title: '🔮 Quantum Relic Utilities', color: '#00f0ff' },
    'faucet': { title: '⚡ Faucet Boost Cores', color: 'var(--color-primary)' },
    'game': { title: '🎮 Arcade PGT Payout Cores', color: 'var(--color-accent)' },
    'referral': { title: '🔗 Referral Multiplier Cores', color: 'var(--color-secondary)' },
    'staking': { title: '📈 Staking Yield Cores', color: 'var(--color-success)' },
    'mystery': { title: '🎁 Mystery Crates', color: 'var(--color-warning)' },
    'trophy': { title: '🌟 Special NFTs', color: '#ffd700' }
  };

  let html = `
    <div style="grid-column: 1/-1; margin-bottom: 1rem; background: rgba(0, 240, 255, 0.06); border: 1px solid var(--border-cyan); border-radius: 10px; padding: 0.9rem 1.2rem; font-size: 0.88rem; line-height: 1.45; color: #fff;">
      ℹ️ <strong>Backpack Multiplier Notice</strong>: ALL owned NFTs in your backpack grant their passive multipliers automatically by default! The <strong>"Display / Undisplay"</strong> action selects which showcase NFT appears on your <strong>Public Player Profile</strong>.
    </div>
  `;
  if (_pendingNftMintRequests.length > 0) {
    html += `
      <div style="grid-column: 1/-1; margin-bottom: 1rem; background: rgba(255, 170, 0, 0.09); border: 1px solid rgba(255, 170, 0, 0.45); border-radius: 10px; padding: 0.9rem 1.2rem; font-size: 0.85rem; color: #fff;">
        <div style="font-weight: 800; color: #ffbb33; margin-bottom: 0.4rem;">⏳ Pending Free On-Chain Mint Requests (${_pendingNftMintRequests.length})</div>
        <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
          ${_pendingNftMintRequests.map(r => `<span style="background: rgba(0,0,0,0.45); border: 1px solid rgba(255,170,0,0.35); border-radius: 6px; padding: 0.25rem 0.6rem; font-size: 0.78rem;"><strong>${String(r.nft_name || r.nft_id).replace(/</g, '&lt;')}</strong> &bull; Request #${r.id} (Escrowed)</span>`).join('')}
        </div>
      </div>
    `;
  }
  const resolveNftMeta = (nftId) => {
    let item = NFT_REGISTRY.find(n => n.id === nftId);
    if (!item) {
      const displayTitle = nftId.startsWith('token_') ? `PolyGame Utility #${nftId.replace('token_', '')}` : nftId.replace('nft_', '').replace(/_/g, ' ').toUpperCase();
      item = {
        id: nftId,
        name: displayTitle,
        rarity: 'rare',
        group: 'special',
        faucetBoost: 10,
        gameMultiplier: 10,
        stakingBoost: 2,
        referralMultiplier: 1.1,
        description: 'Verified On-Chain PolyGame Utility NFT Core on Polygon.',
        svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" fill="none" stroke="#8247e5" stroke-width="4"/><polygon points="50,25 70,65 30,65" fill="#8247e5" opacity="0.6"/><circle cx="50" cy="50" r="6" fill="#fff"/></svg>`
      };
    }
    return item;
  };

  const presentGroups = new Set();
  allUniqueIds.forEach(nftId => {
    const nft = resolveNftMeta(nftId);
    if (nft && nft.group) presentGroups.add(nft.group);
  });

  // Render category sections in deterministic order with Special NFTs ('trophy') always at the bottom
  const categoryOrder = [
    'special', 'leaderboard', 'relic', 'faucet', 'game', 'referral', 'staking', 'mystery',
    ...Array.from(presentGroups).filter(g => g !== 'trophy' && !['special', 'leaderboard', 'relic', 'faucet', 'game', 'referral', 'staking', 'mystery'].includes(g)),
    'trophy'
  ];

  categoryOrder.forEach(groupKey => {
    if (!presentGroups.has(groupKey)) return;
    const cat = categories[groupKey] || { title: 'Other Items', color: '#ffffff' };
    html += `
      <div style="grid-column: 1/-1; margin-bottom: 0.5rem; margin-top: 1rem;">
        <h3 style="color: ${cat.color}; border-bottom: 1px solid var(--border-glass); padding-bottom: 0.5rem; font-size: 1.2rem; text-transform: uppercase; letter-spacing: 0.05em;">${cat.title}</h3>
      </div>
      <div id="inv-group-${groupKey}" class="nft-sub-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1.5rem; grid-column: 1/-1; margin-bottom: 2rem;"></div>
    `;
  });

  html += renderLoyaltySectionHtml();
  grid.innerHTML = html;

  Object.keys(allUniqueIds).forEach(index => {
    const nftId = allUniqueIds[index];
    const nft = resolveNftMeta(nftId);
    if (!nft) return;

    const onchainQty = onchainCounts[nftId] || 0;
    const offchainQty = offchainCounts[nftId] || 0;
    const qty = onchainQty + offchainQty;
    const safeName = String(nft.name || nftId).replace(/'/g, "\\'");
    const isEquipped = appState.state.equippedNft === nftId;
    let bonuses = [];
    if (nft.id === 'nft_vip_pass_t1') {
      bonuses.push('1.5x PGT Faucet & Arcade Payout');
      bonuses.push('1.25x Staking APY Boost (+25%)');
      bonuses.push('1.0x VIP POL Faucet Access');
      bonuses.push('1.5x Plays/Day');
      bonuses.push('10% Faster Cooldown');
      bonuses.push('1.25x Weekly Tournament Prize Bonus');
      bonuses.push('Faucet Turnstile Bypass & VIP Game Access');
    } else if (nft.id === 'nft_vip_pass' || nft.id === 'nft_vip_pass_yearly') {
      bonuses.push('2.5x PGT & POL Faucets');
      bonuses.push('2.0x Arcade PGT Payout');
      bonuses.push('2.0x Staking APY Boost (+100%)');
      bonuses.push('2x Plays/Day');
      bonuses.push('20% Faster Cooldown');
      bonuses.push('2.0x Weekly Tournament Prize');
      bonuses.push('2.0x Referral Commissions');
      bonuses.push('Faucet Turnstile Bypass & VIP Game Access');
    } else {
      if (nft.faucetBoost > 0) bonuses.push(`Faucet claim +${nft.faucetBoost}%`);
      if (nft.gameMultiplier > 0) bonuses.push(`Arcade PGT payout +${nft.gameMultiplier}%`);
      if (nft.stakingBoost > 0) bonuses.push(`Staking APY +${nft.stakingBoost}%`);
      if (nft.leaderboardMultiplier > 1.0) bonuses.push(`Weekly Leaderboard Prize ${nft.leaderboardMultiplier}x`);
      if (nft.referralMultiplier > 1.0) {
        const pct = Math.round((nft.referralMultiplier - 1.0) * 100);
        bonuses.push(`Referral rewards +${pct}%`);
      }
      if (nft.relicBoost && nft.relicBoost > 1.0) {
        bonuses.push(`Quantum Relic spawn chance x${nft.relicBoost} (+100%)`);
      }
      if (Array.isArray(nft.customBonuses) && nft.customBonuses.length > 0) {
        bonuses.push(...nft.customBonuses);
      }
    }

    const card = document.createElement('div');
    card.className = `nft-card rarity-${nft.rarity} ${isEquipped ? 'active-equipped' : ''}`;
    card.innerHTML = `
      <div class="nft-art-container">
        <div class="nft-art-bg" style="background-color: var(--border-color-rarity);"></div>
        <div class="nft-art-svg" style="display:flex; justify-content:center; align-items:center; width:100%; height:100%;">
          ${nft.useSvgArt && nft.svg
            ? nft.svg
            : `<img src="metadata/images/${nft.id}.png" alt="${nft.name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px; position: relative; z-index: 10;" onerror="window.handleNftImageError(this, '${nft.id}')" />`
          }
        </div>
        <span class="nft-rarity-badge rarity-${nft.rarity}">${nft.rarity}</span>
      </div>
      <div class="nft-details">
        <h4 class="nft-name">${nft.name} ${qty > 1 ? `<span style="color:var(--color-primary); font-size:0.9rem;">(x${qty})</span>` : ''}</h4>
        <div style="display:flex; gap:6px; margin-bottom:8px; flex-wrap:wrap;">
          ${onchainQty > 0 ? `<span style="background:rgba(130,71,229,0.2); color:#b388ff; padding:2px 8px; border:1px solid rgba(130,71,229,0.5); border-radius:4px; font-size:0.75rem; font-weight:bold;">Polygon x${onchainQty}</span>` : ''}
          ${offchainQty > 0 ? `<span style="background:rgba(255,0,102,0.2); color:#ff4d88; padding:2px 8px; border:1px solid rgba(255,0,102,0.5); border-radius:4px; font-size:0.75rem; font-weight:bold;">In-Game x${offchainQty}</span>` : ''}
        </div>
        <div class="nft-bonus">
          ${bonuses.map(b => `<span>🚀 ${b}</span>`).join('<br>')}
        </div>
        <div class="nft-buy-footer" style="border:none; padding-top:0.5rem; margin-top:0.5rem; flex-wrap:wrap; gap:0.5rem;">
          ${nft.id === 'nft_vip_pass_t1'
            ? `<button class="btn-nft-action" style="width: 100%; background: #c0c0c0; color: #000; border-color: #c0c0c0; font-weight:700;" onclick="activateVipPass('nft_vip_pass_t1')">🥈 Activate 30 Days Silver VIP</button>`
            : nft.id === 'nft_vip_pass' 
            ? `<button class="btn-nft-action" style="width: 100%; background: var(--color-warning); color: #000; border-color: var(--color-warning); font-weight:700;" onclick="activateVipPass('nft_vip_pass')">👑 Activate 30 Days Gold VIP</button>`
            : nft.id === 'nft_vip_pass_yearly'
            ? `<button class="btn-nft-action" style="width: 100%; background: #ff00ff; color: #fff; border-color: #ff00ff; font-weight:700;" onclick="activateVipPass('nft_vip_pass_yearly')">👑 Activate 1-Year Gold VIP</button>`
            : `<span style="font-size: 0.8rem; font-weight: 700; color: ${isEquipped ? 'var(--color-accent)' : (nft.earnOnly ? '#ffd700' : 'var(--color-success)')}">
                ${isEquipped ? '⭐ Displayed on Profile' : (nft.earnOnly ? '👑 Prestige Trophy (Earned)' : '⚡ Active Boost (Passive)')}
               </span>
               <button class="btn-nft-action" onclick="toggleEquipNft('${nft.id}')">
                 ${isEquipped ? 'Undisplay' : 'Display NFT'}
               </button>`
          }
          ${offchainQty > 0 && nft.currency !== 'PGT' && nft.mintable !== false && (!nft.earnOnly || nft.mintable === true) ? `
            <button class="btn-nft-action" style="width:100%; background:linear-gradient(135deg, rgba(0,240,255,0.16), rgba(189,0,255,0.18)); border:1px solid var(--color-primary); color:#00f0ff; font-weight:800; font-size:0.78rem;" onclick="requestFreeNftMint('${nft.id}', '${safeName}')">
              🚀 Request Free On-Chain Mint (0 POL)
            </button>` : ''}
        </div>
      </div>
    `;
    const targetGroup = document.getElementById(`inv-group-${nft.group}`);
    if (targetGroup) {
      targetGroup.appendChild(card);
    } else {
      grid.appendChild(card);
    }
  });
}

export function toggleEquipNft(nftId) {
  const isEquipped = appState.state.equippedNft === nftId;
  const nextEquip = isEquipped ? null : nftId;
  const nftObj = NFT_REGISTRY.find(n => n.id === nftId);
  const nftName = nftObj ? nftObj.name : nftId;
  
  appState.update({
    equippedNft: nextEquip
  });

  sfx.playPowerUp();
  triggerToast(nextEquip ? `⭐ Displaying ${nftName} on public profile!` : "NFT display removed from profile", 'success');
  
  renderNftInventory();
  renderNftMarketplace();
}

export async function purchaseNft(nftId) {
  const nft = NFT_REGISTRY.find(n => n.id === nftId);
  if (!nft) return;

  if (nft.earnOnly) {
    triggerToast(`${nft.name} cannot be purchased — conquer Solar System #50 in PolySpace Galaxy to earn it!`, 'info');
    return;
  }

  if (nft.currency === 'PGT') {
    return buyOnsiteNft(nftId);
  }

  // 1. Check if connected to real Web3 provider (MetaMask or WalletConnect)
  const targetWallet = appState.getActiveWeb3Address() || appState.state.linkedWalletAddress || appState.state.walletAddress;
  const hasRealWallet = targetWallet && !targetWallet.startsWith('0xg') && !targetWallet.startsWith('0xpgt') && targetWallet.length === 42;

  const isExternalMobile = typeof window !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) && !window.ethereum;
  if (isExternalMobile) {
    triggerToast("💡 On-chain NFT purchases require a Web3 Browser. Please use PC Chrome or MetaMask Mobile Browser!", "warning");
    if (window.openModal) window.openModal('wallet');
    return;
  }

  if (!hasRealWallet) {
    triggerToast("Please link or connect a real Web3 wallet on Polygon to buy real NFTs!", "error");
    if (window.openModal) window.openModal('wallet');
    return;
  }

  const walletCtx = await ensureActiveWeb3Signer('buy NFTs', targetWallet);
  if (!walletCtx) return;
  const activeSigner = walletCtx.signer;

  if (!NFT_CONTRACT_ADDRESS || NFT_CONTRACT_ADDRESS.length !== 42) {
    triggerToast("Please deploy the NFT contract and paste the address in config.js!", "error");
    return;
  }

  try {
    // 2. Validate POL balance
    if (appState.state.balanceMatic < nft.price) {
      triggerToast(`Insufficient POL balance (Requires ${nft.price} POL)`, "error");
      return;
    }

    const nftContract = new ethers.Contract(NFT_CONTRACT_ADDRESS, [
      "function buyUtilityNFT(string memory nftTypeId) external payable returns (uint256)"
    ], activeSigner);

    triggerToast(`Buying ${nft.name}... Confirm in MetaMask`, "success");

    const priceWei = ethers.parseEther(nft.price.toString());

    const tx = await nftContract.buyUtilityNFT(nftId, {
      value: priceWei
    });

    triggerToast("Purchase pending on-chain. Please wait...", "success");
    await tx.wait();

    // Optimistically update local state
    const owned = [...(appState.state.ownedNfts || [])];
    const isConsumable = (nft.group === 'special' || nftId.startsWith('nft_vip_pass'));
    if (isConsumable) {
      owned.push(nftId);
    } else if (!owned.includes(nftId)) {
      owned.push(nftId);
    }

    appState.update({
      ownedNfts: owned,
      balanceMatic: Math.max(0, appState.state.balanceMatic - nft.price)
    });

    sfx.playPowerUp();
    triggerToast(`Success! Purchased ${nft.name} NFT!`, 'success');

    // Black Friday 2026 BOGO: Save eligible tx & open Free NFT Picker modal
    if (isBlackFridayBogoActive() && tx && tx.hash) {
      savePendingBlackFridayBogo({
        txHash: tx.hash,
        purchasedNftId: nftId,
        purchasedNftName: nft.name,
        purchasedPricePol: nft.price
      });
      setTimeout(() => {
        openBlackFridayBogoModal(tx.hash, nftId, nft.name, nft.price);
      }, 600);
    }

    // Sync on-chain NFT possession directly via authoritative Edge Function
    const buyerIdentifier = (appState.state.linkedWalletAddress || appState.state.walletAddress || (typeof appState.getPlayerId === 'function' ? appState.getPlayerId() : appState.state.playerId) || '').toLowerCase();
    const activeWallet = (appState.state.linkedWalletAddress || appState.state.walletAddress || '').toLowerCase();
    if (supabase && buyerIdentifier && activeWallet && activeWallet.startsWith('0x') && activeWallet.length === 42) {
      try {
        await supabase.functions.invoke('sync-assets', {
          body: {
            playerId: buyerIdentifier,
            walletAddress: activeWallet
          }
        });
      } catch (syncErr) {
        console.warn("NFT purchase sync-assets notice:", syncErr);
      }
    }

    // Credit 10% POL Referral Commission to parent referrer with authoritative on-chain verification
    if (supabase && buyerIdentifier && tx && tx.hash) {
      try {
        const { data: commRes, error: commErr } = await supabase.functions.invoke('nft-referral', {
          body: {
            buyerWallet: buyerIdentifier,
            nftId: nftId,
            txHash: tx.hash
          }
        });
        if (commErr) {
          console.warn("NFT referral commission notice:", commErr);
        } else if (commRes && !commRes.success) {
          console.warn("Referral commission notice:", commRes.reason);
        } else {
          if (window.POLY_DEBUG) console.log("Successfully credited 10% POL referral commission:", commRes);
        }
      } catch (err) {
        console.warn("Failed to credit 10% POL referral commission:", err);
      }
    }

    // Log to dedicated nft_sales table
    if (supabase && (appState.state.linkedWalletAddress || appState.state.walletAddress)) {
      try {
        await supabase.rpc('log_nft_sale', {
          p_buyer_wallet: (appState.state.linkedWalletAddress || appState.state.walletAddress).toLowerCase(),
          p_item_type: 'utility_nft',
          p_item_name: nft.name,
          p_price_pol: parseFloat(nft.price || 0),
          p_tx_hash: tx.hash || null
        });
      } catch (err) {
        console.warn("Failed to log NFT sale to nft_sales table:", err);
      }
    }
    
    appState.addActivity('You', `purchased ${nft.name} NFT on-chain`, `-${nft.price} POL`);
    
    renderNftMarketplace();
    renderNftInventory();

    appState.saveToDB(); // Save newly purchased NFT directly to Supabase DB

    // Refetch full list from chain in background to verify (merge with existing ownedNfts)
    const activeW = appState.state.linkedWalletAddress || appState.state.walletAddress;
    if (activeW && typeof getOwnedNftsFromChain === 'function') {
      getOwnedNftsFromChain(activeW).then(list => {
        if (Array.isArray(list)) {
          appState.update({ ownedNfts: list });
          appState.saveToDB();
          renderNftInventory();
        }
      }).catch(e => console.warn("Background chain NFT refresh error:", e));
    }

  } catch (err) {
    console.error("NFT purchase failed:", err);
    triggerToast("Purchase failed: " + (err.reason || err.message || err), "error");
  }
}


export function switchNftView(viewName) {
  const marketBtn = document.querySelector('.nft-tab[data-nft-view="market"]');
  const cratesBtn = document.querySelector('.nft-tab[data-nft-view="crates"]');
  const inventoryBtn = document.querySelector('.nft-tab[data-nft-view="inventory"]');
  const relicsBtn = document.querySelector('.nft-tab[data-nft-view="relics"]');
  
  const marketPanel = document.getElementById('nft-market-panel');
  const cratesPanel = document.getElementById('nft-crates-panel');
  const inventoryPanel = document.getElementById('nft-inventory-panel');
  const relicsPanel = document.getElementById('nft-relics-panel');

  if (marketBtn) marketBtn.classList.remove('active');
  if (cratesBtn) cratesBtn.classList.remove('active');
  if (inventoryBtn) inventoryBtn.classList.remove('active');
  if (relicsBtn) relicsBtn.classList.remove('active');

  if (marketPanel) marketPanel.style.display = 'none';
  if (cratesPanel) cratesPanel.style.display = 'none';
  if (inventoryPanel) inventoryPanel.style.display = 'none';
  if (relicsPanel) relicsPanel.style.display = 'none';

  if (viewName === 'crates') {
    if (cratesBtn) cratesBtn.classList.add('active');
    if (cratesPanel) cratesPanel.style.display = 'block';
    renderMysteryCrates();
  } else if (viewName === 'inventory') {
    if (inventoryBtn) inventoryBtn.classList.add('active');
    if (inventoryPanel) inventoryPanel.style.display = 'block';
    renderNftInventory();
  } else if (viewName === 'relics') {
    if (relicsBtn) relicsBtn.classList.add('active');
    if (relicsPanel) relicsPanel.style.display = 'block';
    if (typeof window.hydrateAndRenderRelicsVault === 'function') {
      window.hydrateAndRenderRelicsVault();
    } else if (typeof window.renderRelicsVault === 'function') {
      window.renderRelicsVault();
    }
  } else {
    // Default 'market'
    if (marketBtn) marketBtn.classList.add('active');
    if (marketPanel) marketPanel.style.display = 'block';
    renderNftMarketplace();
  }
}

/**
 * Calculates remaining Silver VIP duration and the converted Gold duration at 1:5 ratio
 */
export function getSilverToGoldConversionDetails(passType) {
  const now = Date.now();
  const vipUntilMs = new Date(appState?.state?.vipUntil || now).getTime();
  const remainingMs = Math.max(0, vipUntilMs - now);
  const remainingDays = remainingMs / (1000 * 60 * 60 * 24);
  const convertedGoldDays = remainingDays / 5.0;
  const passDays = passType === 'nft_vip_pass_yearly' ? 365 : 30;
  const totalGoldDays = passDays + convertedGoldDays;

  return {
    remainingMs,
    remainingDays,
    convertedGoldDays,
    passDays,
    totalGoldDays
  };
}
window.getSilverToGoldConversionDetails = getSilverToGoldConversionDetails;

/**
 * Prompts user with interactive modal confirming 1:5 conversion of Silver VIP to Gold VIP
 * @returns {Promise<boolean>} Resolves to true if user confirms, false if user cancels
 */
export function promptSilverToGoldConversion(passType) {
  return new Promise((resolve) => {
    const details = getSilverToGoldConversionDetails(passType);
    const modal = document.getElementById('modal-vip-upgrade');

    if (!modal) {
      const msg = `👑 UPGRADE TO VIP GOLD\n\n` +
        `You currently have active Silver VIP with ${details.remainingDays.toFixed(1)} days remaining.\n\n` +
        `Activating a Gold VIP Pass will convert your remaining Silver time into Gold VIP at a 1:5 ratio (+${details.convertedGoldDays.toFixed(1)} Days Gold VIP).\n\n` +
        `With your new ${details.passDays}-day Gold Pass, your new total will be: ${details.totalGoldDays.toFixed(1)} DAYS of VIP Gold (2.0x perks)!\n\n` +
        `Do you want to confirm this upgrade?`;
      resolve(window.confirm(msg));
      return;
    }

    const silverDaysEl = document.getElementById('vip-upgrade-silver-days');
    const convertedDaysEl = document.getElementById('vip-upgrade-converted-days');
    const passDaysEl = document.getElementById('vip-upgrade-pass-days');
    const totalDaysEl = document.getElementById('vip-upgrade-total-days');

    if (silverDaysEl) silverDaysEl.innerText = `${details.remainingDays.toFixed(1)} Days`;
    if (convertedDaysEl) convertedDaysEl.innerText = `+${details.convertedGoldDays.toFixed(1)} Days`;
    if (passDaysEl) passDaysEl.innerText = `+${details.passDays} Days`;
    if (totalDaysEl) totalDaysEl.innerText = `${details.totalGoldDays.toFixed(1)} Days (2.0x Perks)`;

    const btnConfirm = document.getElementById('btn-confirm-vip-upgrade');
    const btnCancel = document.getElementById('btn-cancel-vip-upgrade');
    const btnClose = document.getElementById('btn-close-vip-upgrade');

    let cleanedUp = false;
    const cleanup = (confirmed) => {
      if (cleanedUp) return;
      cleanedUp = true;
      if (typeof closeModal === 'function') {
        closeModal('vip-upgrade');
      } else {
        modal.style.display = 'none';
        modal.style.pointerEvents = 'none';
      }
      if (btnConfirm) btnConfirm.removeEventListener('click', onConfirm);
      if (btnCancel) btnCancel.removeEventListener('click', onCancel);
      if (btnClose) btnClose.removeEventListener('click', onCancel);
      modal.removeEventListener('click', onOverlay);
      resolve(confirmed);
    };

    const onConfirm = () => cleanup(true);
    const onCancel = () => cleanup(false);
    const onOverlay = (e) => {
      if (e.target === modal) cleanup(false);
    };

    if (btnConfirm) btnConfirm.addEventListener('click', onConfirm);
    if (btnCancel) btnCancel.addEventListener('click', onCancel);
    if (btnClose) btnClose.addEventListener('click', onCancel);
    modal.addEventListener('click', onOverlay);

    if (typeof openModal === 'function') {
      openModal('vip-upgrade');
    } else {
      modal.style.display = 'flex';
      modal.style.pointerEvents = 'auto';
    }
  });
}
window.promptSilverToGoldConversion = promptSilverToGoldConversion;

let _isActivatingVipPass = false;
export async function activateVipPass(passType) {
  if (_isActivatingVipPass) {
    triggerToast("VIP Pass activation already in progress, please wait...", "info");
    return;
  }
  _isActivatingVipPass = true;
  try {
    let isConvertingSilverToGold = false;

    // Tier cross-activation safeguard (Mutual Exclusion between Gold and Silver)
    if (appState.isVipActive && appState.isVipActive() && appState.state.vipUntil) {
      const currentLevel = (typeof appState.getVipLevel === 'function') ? appState.getVipLevel() : Number(appState.state.vipLevel || 2);
      const targetLevel = (passType === 'nft_vip_pass_t1') ? 1 : 2;

      if (currentLevel === 2 && targetLevel === 1) {
        triggerToast("⚠️ You already have active Gold VIP! You cannot activate a Silver Pass until your Gold status expires.", "warning");
        return;
      }
      if (currentLevel === 1 && targetLevel === 2) {
        const confirmed = await promptSilverToGoldConversion(passType);
        if (!confirmed) {
          triggerToast("Gold VIP activation cancelled. Your Silver VIP remains active.", "info");
          return;
        }
        isConvertingSilverToGold = true;
      }
    }

    const address = (appState.getActiveWeb3Address() || appState.state.linkedWalletAddress || appState.state.walletAddress || "").toLowerCase();
  
  try {
    // 1. Check for In-Game (Off-Chain) Pass first (saves gas!)
    let usedOffchain = false;
    let burnTxHash = null;
    const crates = [...(appState.state.crateNfts || [])];
    const offchainIndex = crates.findIndex(id => id === passType);
    
    if (offchainIndex !== -1) {
      usedOffchain = true;
      triggerToast("Consuming In-Game VIP Pass...", "info");
    } else {
      // 2. On-Chain (Wallet) Pass - Acquire or verify active Web3 signer
      const walletCtx = await ensureActiveWeb3Signer('burn your VIP Pass', address || null);
      if (!walletCtx) return;
      const activeSigner = walletCtx.signer;

      triggerToast("Locating your VIP Pass on Polygon...", "info");

      let targetTokenId = null;
      try {
        if (typeof getOwnedTokensDetailedFromChain === 'function') {
          const details = await getOwnedTokensDetailedFromChain(address);
          if (Array.isArray(details)) {
            const match = details.find(d => d.typeId === passType);
            if (match) targetTokenId = match.tokenId;
          }
        }
      } catch (scanErr) {
        console.warn("[activateVipPass] Detailed scan warning:", scanErr);
      }

      // Safe fallback if Multicall3 detailed scan returned no match
      if (!targetTokenId) {
        const nftContractReadOnly = new window.ethers.Contract(NFT_CONTRACT_ADDRESS, [
          "function ownerOf(uint256 tokenId) view returns (address)",
          "function tokenURI(uint256 tokenId) view returns (string)"
        ], activeSigner);
        for (let i = 1; i <= 350; i++) {
          try {
            const owner = await nftContractReadOnly.ownerOf(i);
            if (owner && owner.toLowerCase() === address.toLowerCase()) {
              const uri = await nftContractReadOnly.tokenURI(i);
              if (uri && uri.includes(passType)) {
                targetTokenId = i;
                break;
              }
            }
          } catch (e) {
            // Reverted or burned token: continue to scan subsequent tokens
            continue;
          }
        }
      }

      if (!targetTokenId) {
        triggerToast("No VIP Pass found in your backpack (In-Game or Polygon)!", "error");
        renderNftInventory();
        return;
      }

      const hasSession = await ensureValidSupabaseSession(true);
      if (!hasSession) {
        triggerToast("Session expired. Please sign in or reconnect your wallet before burning your VIP Pass.", "error");
        renderNftInventory();
        return;
      }

      const nftContract = new window.ethers.Contract(NFT_CONTRACT_ADDRESS, [
        "function burn(uint256 tokenId) external"
      ], activeSigner);

      triggerToast(`Burning Polygon VIP Pass #${targetTokenId}... Confirm in MetaMask`, "info");
      const tx = await nftContract.burn(targetTokenId);
      triggerToast("Burn transaction submitted! Waiting for Polygon confirmation...", "info");
      await tx.wait();
      burnTxHash = tx.hash;
    }

    const daysToAdd = passType === 'nft_vip_pass_yearly' ? 365 : 30;
    let serverConvertedDays = 0;
    
    let baseTime = Date.now();
    if (appState.isVipActive() && appState.state.vipUntil) {
      if (isConvertingSilverToGold) {
        const remainingMs = Math.max(0, new Date(appState.state.vipUntil).getTime() - Date.now());
        baseTime = Date.now() + (remainingMs / 5.0);
      } else {
        baseTime = new Date(appState.state.vipUntil).getTime();
      }
    }
    const fallbackVipUntil = new Date(baseTime + daysToAdd * 24 * 60 * 60 * 1000).toISOString();
    
    const client = (typeof supabase !== 'undefined' && supabase) ? supabase : (typeof window !== 'undefined' ? (window.supabaseClient || window.supabase) : null);
    const activeWallet = (appState.getPlayerId() || appState.state.linkedWalletAddress || appState.state.walletAddress || '').toLowerCase();
    let serverVipUntil = fallbackVipUntil;

    if (!client || typeof client.rpc !== 'function') {
      triggerToast("⚠️ Database connection unavailable. VIP could not be activated.", "error");
      renderNftInventory();
      return;
    }

    try {
      if (usedOffchain) {
        // Off-chain crate inventory: consume directly via secure RPC
        const { data: vipRes, error: vipErr } = await executeAuthenticatedRpc('activate_vip_pass', {
          p_player_id: activeWallet,
          p_pass_type: passType
        });
        if (vipErr || !vipRes || !vipRes.success) {
          const errMsg = vipErr?.message || vipRes?.error || "Activation failed on server";
          console.error("[activateVipPass] RPC failed:", vipErr || vipRes);
          triggerToast(`❌ Activation failed: ${errMsg}`, "error");
          renderNftInventory();
          return;
        }
        if (vipRes.vip_until) serverVipUntil = vipRes.vip_until;
        if (vipRes.crate_nfts) appState.state.crateNfts = vipRes.crate_nfts;
        if (vipRes.owned_nfts) appState.state.ownedNfts = vipRes.owned_nfts;
        if (vipRes.vip_level !== undefined) appState.state.vipLevel = vipRes.vip_level;
        if (vipRes.silver_converted_days) serverConvertedDays = parseFloat(vipRes.silver_converted_days);
      } else {
        // On-chain burn: verify cryptographically via verify-vip-burn Edge Function
        triggerToast("Verifying on-chain burn with Polygon...", "info");
        try { await ensureValidSupabaseSession(false); } catch (_) {}
        const { data: verifyRes, error: verifyErr } = await client.functions.invoke('verify-vip-burn', {
          body: {
            txHash: burnTxHash,
            playerId: activeWallet,
            passType: passType
          }
        });
        if (verifyErr || !verifyRes || !verifyRes.success) {
          const errMsg = await extractEdgeFunctionError(verifyRes, verifyErr, "On-chain verification failed");
          console.error("[activateVipPass] Edge Function failed:", { burnTxHash, errMsg, verifyErr, verifyRes });
          triggerToast(`❌ Verification failed (tx: ${burnTxHash}): ${errMsg}. Please share this tx hash on Discord so we can credit your VIP.`, "error");
          renderNftInventory();
          return;
        }
        if (verifyRes.vip_until) serverVipUntil = verifyRes.vip_until;
        if (verifyRes.vip_level !== undefined) appState.state.vipLevel = verifyRes.vip_level;
        if (verifyRes.silver_converted_days) serverConvertedDays = parseFloat(verifyRes.silver_converted_days);
      }
    } catch (rpcErr) {
      console.error("[activateVipPass] Exception:", rpcErr);
      triggerToast(`❌ Server error: ${rpcErr.message || rpcErr}`, "error");
      renderNftInventory();
      return;
    }
    
    const newVipLevel = (appState.state.vipLevel !== undefined)
      ? appState.state.vipLevel
      : (passType === 'nft_vip_pass_t1' ? 1 : 2);
    appState.update({ vipUntil: serverVipUntil, vipLevel: newVipLevel });

    if (serverConvertedDays > 0) {
      appState.addActivity('You', 'upgraded to VIP Gold (1:5 Silver conversion)', `+${daysToAdd}d Gold (+${serverConvertedDays}d converted)`);
      triggerToast(`🎉 VIP Gold Activated! Converted +${serverConvertedDays}d from Silver (+${daysToAdd}d pass)`, "success");
    } else {
      appState.addActivity('You', 'activated VIP Pass', `+${daysToAdd} Days VIP`);
      triggerToast(`🎉 VIP Pass Activated Successfully! (+${daysToAdd} Days)`, "success");
    }
    sfx.playSuccess();

    if (address && typeof getOwnedNftsFromChain === 'function') {
      getOwnedNftsFromChain(address).then(list => {
        if (Array.isArray(list)) {
          appState.update({ ownedNfts: list });
        }
        renderNftInventory();
      }).catch(() => renderNftInventory());
    } else {
      renderNftInventory();
    }
  } catch(err) {
    console.error("[activateVipPass] activation error:", err);
    const isUserRejection = err.code === 4001 || err.code === 'ACTION_REJECTED' || (err.message && (err.message.includes('user rejected') || err.message.includes('User denied') || err.message.includes('rejected transaction')));
    if (isUserRejection) {
      triggerToast("Transaction cancelled in wallet. Your VIP Pass remains safe in your backpack!", "info");
    } else {
      triggerToast("Failed to activate VIP pass: " + (err.reason || err.message || err), "error");
    }
    renderNftInventory();
  }
  } finally {
    _isActivatingVipPass = false;
  }
}

export async function syncNftBackpack() {
  const activeW = appState.getActiveWeb3Address() || appState.state.linkedWalletAddress || appState.state.walletAddress;
  const isWeb3 = Boolean(activeW && typeof activeW === 'string' && activeW.length >= 42 && !activeW.toLowerCase().startsWith('0xpgt') && !activeW.toLowerCase().startsWith('0xguest'));

  if (!activeW || !isWeb3) {
    triggerToast("Please connect your Web3 wallet (MetaMask) to sync on-chain Polygon NFTs!", "warning");
    if (window.openModal) window.openModal('wallet');
    return;
  }

  const syncBtn = document.getElementById('btn-sync-nft-backpack');
  const syncIcon = document.getElementById('sync-nft-icon');
  if (syncBtn) syncBtn.disabled = true;
  if (syncIcon) syncIcon.classList.add('rotating');

  triggerToast("🔄 Syncing backpack with Polygon blockchain...", "info");

  try {
    const chainNfts = await getOwnedNftsFromChain(activeW);
    if (chainNfts === null) {
      triggerToast("Network timeout: Polygon RPC was busy. Please try syncing again in a moment.", "error");
      return;
    }

    appState.update({ ownedNfts: chainNfts });

    // Authoritatively persist verified assets to database via sync-assets Edge Function
    if (supabase && activeW) {
      const targetPId = (appState.state.playerId || (typeof appState.getPlayerId === 'function' ? appState.getPlayerId() : null) || activeW).toLowerCase();
      supabase.functions.invoke('sync-assets', {
        body: {
          playerId: targetPId,
          walletAddress: activeW
        }
      }).catch(e => console.warn("[syncNftBackpack] Edge sync notice:", e));
    }

    renderNftInventory();
    sfx.playSuccess();
    triggerToast(`🎒 Backpack synchronized! Found ${chainNfts.length} verified on-chain NFT(s).`, "success");
  } catch (err) {
    console.error("[syncNftBackpack] error:", err);
    triggerToast("Failed to sync on-chain NFTs: " + (err.message || err), "error");
  } finally {
    if (syncBtn) syncBtn.disabled = false;
    if (syncIcon) syncIcon.classList.remove('rotating');
  }
}

// --- Mystery Box Logic ---

let _isBuyingPgtBox = false;
export async function buyPgtMysteryBox() {
  if (_isBuyingPgtBox) return;
  if (appState.state.balancePgt < 1000) {
    triggerToast("Insufficient PGT balance! (Requires 1,000 PGT)", "error");
    return;
  }

  const client = supabase || window.supabaseClient;
  if (!client || !appState.isPlayerConnected()) {
    triggerToast("Please sign in or connect your account to open Mystery Crates!", "error");
    if (typeof openModal === "function") openModal("wallet");
    return;
  }

  _isBuyingPgtBox = true;
  openModal('mystery-box');
  const animContainer = document.getElementById('mystery-box-anim-container');
  const resultContent = document.getElementById('mystery-box-result-content');
  if (animContainer) animContainer.style.display = 'block';
  if (resultContent) resultContent.style.display = 'none';

  try {
    const activeUser = (appState.state.playerId || appState.state.walletAddress || appState.state.linkedWalletAddress || '').toLowerCase();
    const { data, error } = await executeAuthenticatedRpc('open_pgt_mystery_box', {
      p_wallet: activeUser
    });

    if (error) throw error;

    if (data && data.success) {
      if (typeof window.recordGameMetrics === 'function') {
        window.recordGameMetrics('PGT Cyber Mystery Crate', 1000, data.reward_pgt || 0, 1);
      }
      setTimeout(() => {
        requestAnimationFrame(() => {
          showMysteryBoxResult(data, 'PGT Cyber Mystery Crate');
        });
      }, 1500);
    } else {
      closeModal('mystery-box');
      triggerToast("Opening failed: " + (data?.error || "Unknown error"), "error");
    }
  } catch (err) {
    console.error("PGT Mystery Box failed:", err);
    closeModal('mystery-box');
    triggerToast("Opening failed: " + (err.message || err), "error");
  } finally {
    _isBuyingPgtBox = false;
  }
}

export async function buyPolMysteryBox() {
  const linkedWallet = (appState.getActiveWeb3Address && appState.getActiveWeb3Address())
    || appState.state.linkedWalletAddress
    || (appState.state.walletAddress && /^0x[a-fA-F0-9]{40}$/.test(appState.state.walletAddress) ? appState.state.walletAddress : null);

  const walletCtx = await ensureActiveWeb3Signer('open POL Crates', linkedWallet);
  if (!walletCtx) return;
  const signer = walletCtx.signer;

  if (appState.state.balanceMatic < 50) {
    triggerToast(`Insufficient POL balance! (Requires 50 POL, You have ${appState.state.balanceMatic.toFixed(2)} POL)`, "error");
    return;
  }

  const hasSession = await ensureValidSupabaseSession(true);
  if (!hasSession) {
    triggerToast("Session expired. Please sign in or reconnect your wallet before opening a POL Crate.", "error");
    return;
  }

  try {
    triggerToast("Confirming 50 POL transaction in wallet...", "success");

    const receiver = "0x14791697260E4c9A71f18484C9f997B308e59325";
    const tx = await signer.sendTransaction({
      to: receiver,
      value: window.ethers.parseEther("50.0")
    });

    triggerToast("POL Payment Pending... Opening Crate!", "success");
    openModal('mystery-box');
    const animContainer = document.getElementById('mystery-box-anim-container');
    const resultContent = document.getElementById('mystery-box-result-content');
    if (animContainer) animContainer.style.display = 'block';
    if (resultContent) resultContent.style.display = 'none';

    await tx.wait();

    const client = supabase || window.supabaseClient;
    if (client) {
      const activeUser = (appState.state.playerId || appState.state.walletAddress || appState.state.linkedWalletAddress || '').toLowerCase();
      triggerToast("Verifying on-chain 50 POL payment...", "info");

      try { await ensureValidSupabaseSession(false); } catch (_) {}
      const { data, error } = await client.functions.invoke('open-pol-crate', {
        body: {
          txHash: tx.hash,
          playerId: activeUser
        }
      });

      if (data && data.success) {
        setTimeout(() => {
          requestAnimationFrame(() => {
            showMysteryBoxResult(data, 'POL Quantum Crate');
          });
        }, 1500);
      } else {
        const errMsg = await extractEdgeFunctionError(data, error, "Failed to verify transaction");
        closeModal('mystery-box');
        triggerToast(`Crate processing error (tx: ${tx.hash}): ${errMsg}`, "error");
      }
    }
  } catch (err) {
    console.error("POL Mystery Box failed:", err);
    closeModal('mystery-box');
    triggerToast("POL Crate failed: " + (err.reason || err.message || err), "error");
  }
}

export function showMysteryBoxResult(data, crateType = 'PGT Cyber Mystery Crate') {
  const animContainer = document.getElementById('mystery-box-anim-container');
  const resultContent = document.getElementById('mystery-box-result-content');
  const icon = document.getElementById('mystery-reward-icon');
  const title = document.getElementById('mystery-reward-title');
  const desc = document.getElementById('mystery-reward-desc');

  if (animContainer) animContainer.style.display = 'none';
  if (resultContent) resultContent.style.display = 'block';

  let unboxedNftId = data.nft_id || data.won_nft;
  if (unboxedNftId === 'nft_quantum_core') unboxedNftId = 'nft_gold_turbine';
  if (unboxedNftId === 'nft_hyper_drive') unboxedNftId = 'nft_pulse_blaster';

  if (data.reward_type === 'nft' || unboxedNftId) {
    const nft = NFT_REGISTRY.find(n => n.id === unboxedNftId);
    const nftName = data.nft_name || (nft ? nft.name : unboxedNftId);
    if (icon) icon.innerText = "💎";
    if (title) {
      title.innerText = "LEGENDARY NFT UNLOCKED!";
      title.style.color = "var(--color-warning)";
    }

    const allCrates = appState.state.crateNfts || [];
    const allOwned = appState.state.ownedNfts || [];
    const totalCount = allCrates.filter(id => id === unboxedNftId).length + allOwned.filter(id => id === unboxedNftId).length + 1;
    const countBadge = totalCount > 1 ? ` (You now own <strong>x${totalCount}</strong>)` : '';

    if (desc) desc.innerHTML = `You unboxed a rare Utility Core: <strong style="color:var(--color-primary);">${nftName}</strong>${countBadge}!<br>It has been added to your NFT Backpack.<br><button class="btn-primary" style="margin-top:1rem; padding:0.6rem 1.2rem;" onclick="closeModal('mystery-box'); switchNftView('inventory');">Open NFT Backpack 🎒</button>`;
    sfx.playSuccess();

    // Defer state mutation & DOM inventory render to rAF so setTimeout handler completes in <2ms
    requestAnimationFrame(() => {
      if (Array.isArray(data.crate_nfts)) {
        appState.update({ crateNfts: data.crate_nfts });
      } else if (unboxedNftId) {
        const crates = [...(appState.state.crateNfts || [])];
        crates.push(unboxedNftId);
        appState.update({ crateNfts: crates });
      }

      if (data.new_balance !== undefined) {
        appState.update({ balancePgt: Number(data.new_balance) });
      }

      appState.addActivity('You', `unboxed ${crateType} NFT: ${nftName}${totalCount > 1 ? ` (x${totalCount})` : ''}`, `🎉 ${nftName}`);
      renderNftInventory();
    });
  } else {
    const pgt = data.reward_pgt || 0;
    if (icon) icon.innerText = pgt >= 1000 ? "🎉" : "🪙";
    if (title) {
      title.innerText = pgt >= 1000 ? "MEGA PGT PROFIT!" : "PGT LOOT UNBOXED!";
      title.style.color = pgt >= 1000 ? "var(--color-accent)" : "var(--color-primary)";
    }
    if (desc) desc.innerHTML = `You received <strong style="color:var(--color-primary); font-size:1.3rem;">+${pgt} PGT</strong> directly into your account!`;
    sfx.playSuccess();

    // Defer balance update & activity feed to rAF to eliminate lag spikes
    requestAnimationFrame(() => {
      if (data.new_balance !== undefined) {
        appState.update({ balancePgt: Number(data.new_balance) });
      }
      appState.addActivity('You', `unboxed ${crateType}`, `+${pgt} PGT`);
    });
  }
}

// --- On-Site PGT NFT Purchases ---

export async function buyOnsiteNft(nftId) {
  const nft = NFT_REGISTRY.find(n => n.id === nftId);
  if (!nft) return;

  if (nft.earnOnly) {
    triggerToast(`${nft.name} cannot be purchased — conquer Solar System #50 in PolySpace Galaxy to earn it!`, 'info');
    return;
  }

  const combinedIds = [...(appState.state.ownedNfts || []), ...(appState.state.crateNfts || [])];
  if (combinedIds.includes(nftId)) {
    triggerToast(`You already own ${nft.name}! Multiplier is permanently active.`, "info");
    return;
  }

  const cost = nft.price || 1000000;
  if ((appState.state.balancePgt || 0) < cost) {
    triggerToast(`Insufficient PGT balance! Requires ${(cost).toLocaleString()} PGT (You have ${Math.floor(appState.state.balancePgt || 0).toLocaleString()} PGT)`, "error");
    return;
  }

  const confirmed = await confirmDialog({
    title: `🛒 Purchase ${nft.name}`,
    message: `Confirm purchasing ${nft.name} using your PGT balance.`,
    details: [
      { label: 'Cost', value: `${cost.toLocaleString()} PGT` },
      { label: 'Effect', value: 'Permanently doubles (2x) Quantum Relic spawn odds across arcade games and PolySpace missions' }
    ],
    confirmText: `Buy for ${cost.toLocaleString()} PGT`,
    cancelText: 'Cancel',
    tone: 'primary'
  });
  if (!confirmed) return;

  const client = supabase || window.supabaseClient;
  const activeUser = (appState.state.playerId || appState.state.walletAddress || appState.state.linkedWalletAddress || '').toLowerCase();

  if (!client || !activeUser || !appState.isPlayerConnected()) {
    triggerToast("Please sign in or connect your account to purchase NFTs!", "error");
    if (typeof openModal === 'function') openModal('wallet');
    return;
  }

  try {
    const { data, error } = await executeAuthenticatedRpc('buy_onsite_nft', {
      p_wallet: activeUser,
      p_nft_id: nftId
    });

    if (error || !data || !data.success) {
      triggerToast("Purchase failed: " + (data?.error || error?.message || "Purchase rejected by server"), "error");
      return;
    }

    if (data.new_balance !== undefined) {
      appState.state.balancePgt = Number(data.new_balance);
    }
    if (Array.isArray(data.crate_nfts)) {
      appState.state.crateNfts = data.crate_nfts;
    } else {
      const crates = [...(appState.state.crateNfts || [])];
      if (!crates.includes(nftId)) crates.push(nftId);
      appState.state.crateNfts = crates;
    }
    appState.syncUI();
    appState.saveToDB();

    sfx.playPowerUp();
    triggerToast(`🎉 ${nft.name} acquired! Quantum Relic spawn probability is now 2x!`, 'success');
    appState.addActivity('You', `purchased ${nft.name}`, `-${cost.toLocaleString()} PGT`);
    renderNftInventory();
    renderNftMarketplace();
  } catch (err) {
    console.error("buyOnsiteNft error:", err);
    triggerToast("Purchase failed: " + (err.message || err), "error");
  }
}

window.switchNftView = switchNftView;
window.purchaseNft = purchaseNft;
window.buyOnsiteNft = buyOnsiteNft;
window.toggleEquipNft = toggleEquipNft;
window.activateVipPass = activateVipPass;
window.syncNftBackpack = syncNftBackpack;
window.buyPgtMysteryBox = buyPgtMysteryBox;
window.buyPolMysteryBox = buyPolMysteryBox;
window.renderNftInventory = renderNftInventory;
window.renderMysteryCrates = renderMysteryCrates;
window.renderNftMarketplace = renderNftMarketplace;

const MULTICALL3_ADDRESS = "0xcA11bde05977b3631167028862bE2a173976CA11";
const MULTICALL3_ABI = [
  "function aggregate3(tuple(address target, bool allowFailure, bytes callData)[] calls) view returns (tuple(bool success, bytes returnData)[])"
];

// Detailed On-Chain NFT Scanner (Multicall3 Aggregate3 Architecture - Returns tokenIds and types)
export async function getOwnedTokensDetailedFromChain(address) {
  if (!address || address.toLowerCase().startsWith('0xpgt') || address.toLowerCase().startsWith('0xg')) {
    return [];
  }
  if (!NFT_CONTRACT_ADDRESS || NFT_CONTRACT_ADDRESS.length !== 42 || NFT_CONTRACT_ADDRESS === '0x0000000000000000000000000000000000000000') {
    return [];
  }

  const contractAbi = [
    "function balanceOf(address owner) view returns (uint256)",
    "function ownerOf(uint256 tokenId) view returns (address)",
    "function tokenURI(uint256 tokenId) view returns (string)"
  ];

  let balance = 0n;
  let provider = null;

  const rpcList = POLYGON_PUBLIC_RPCS;

  if (window.ethers) {
    // Priority 0: Direct browser provider via MetaMask (avoids public RPC rate-limits and CORS)
    if (typeof window !== 'undefined' && window.ethereum && typeof window.ethers.BrowserProvider === 'function') {
      try {
        const bp = new window.ethers.BrowserProvider(window.ethereum);
        const contract = new window.ethers.Contract(NFT_CONTRACT_ADDRESS, ["function balanceOf(address owner) view returns (uint256)"], bp);
        const b = await contract.balanceOf(address);
        if (b !== undefined && b !== null) {
          balance = BigInt(b);
          if (balance === 0n) return [];
          provider = bp;
        }
      } catch (bpErr) {
        console.warn("[getOwnedTokensDetailedFromChain] BrowserProvider scan notice:", bpErr);
      }
    }

    if (!provider && typeof window.ethers.JsonRpcProvider === 'function') {
      for (const rpcUrl of rpcList) {
        try {
          const p = new window.ethers.JsonRpcProvider(rpcUrl);
          const contract = new window.ethers.Contract(NFT_CONTRACT_ADDRESS, ["function balanceOf(address owner) view returns (uint256)"], p);
          const b = await contract.balanceOf(address);
          if (b !== undefined && b !== null) {
            balance = BigInt(b);
            if (balance === 0n) return [];
            provider = p;
            break;
          }
        } catch (e) {
          continue;
        }
      }
    }
  }

  // If all RPC providers failed or timed out, return null to signal scan failure (never wipe DB)
  if (!provider) return null;
  if (balance === 0n) return [];

  const targetLower = address.toLowerCase();
  const nftInterface = new window.ethers.Interface(contractAbi);
  const multicallContract = new window.ethers.Contract(MULTICALL3_ADDRESS, MULTICALL3_ABI, provider);

  const resolveNftTypeId = (uri, id) => {
    if (uri && typeof uri === 'string') {
      const lastPart = uri.split('/').pop().split('?')[0].split('#')[0].replace('.json', '');
      const clean = lastPart.replace(/[^a-zA-Z0-9_]/g, '');
      if (clean && clean.startsWith('nft_')) return clean;
    }
    return `token_${id}`;
  };

  try {
    // 1. Smart Chunked Multicall3 Scanner (Batches of 250 up to 1,500 tokens with dual early-stopping)
    const totalToFind = Number(balance);
    const ownedTokenIds = [];
    const BATCH_SIZE = 250;
    const MAX_TOKENS_CEILING = 1500;

    for (let startId = 1; startId <= MAX_TOKENS_CEILING; startId += BATCH_SIZE) {
      const endId = Math.min(startId + BATCH_SIZE - 1, MAX_TOKENS_CEILING);
      const calls = [];
      for (let tid = startId; tid <= endId; tid++) {
        calls.push({
          target: NFT_CONTRACT_ADDRESS,
          allowFailure: true,
          callData: nftInterface.encodeFunctionData('ownerOf', [tid])
        });
      }

      const ownerResults = await multicallContract.aggregate3(calls);
      let batchHasAnyMintedToken = false;

      if (Array.isArray(ownerResults)) {
        for (let i = 0; i < ownerResults.length; i++) {
          const res = ownerResults[i];
          const tokenId = startId + i;
          if (res && res.success && res.returnData && res.returnData !== '0x') {
            batchHasAnyMintedToken = true;
            try {
              const decoded = nftInterface.decodeFunctionResult('ownerOf', res.returnData);
              if (decoded && decoded[0] && typeof decoded[0] === 'string' && decoded[0].toLowerCase() === targetLower) {
                ownedTokenIds.push(tokenId);
                if (ownedTokenIds.length >= totalToFind) {
                  break; // Found all tokens owned by this player
                }
              }
            } catch (decErr) {}
          }
        }
      }

      // Early Stop 1: If we have already found all NFTs owned by the player, stop scanning further batches!
      if (ownedTokenIds.length >= totalToFind) {
        break;
      }

      // Early Stop 2: If an entire batch has 0 valid minted tokens, the collection has reached its end
      if (!batchHasAnyMintedToken) {
        break;
      }
    }

    if (ownedTokenIds.length === 0) return [];

    // 2. Fetch tokenURI for owned tokens in 1 single Multicall3 call
    const uriCalls = ownedTokenIds.map(tid => ({
      target: NFT_CONTRACT_ADDRESS,
      allowFailure: true,
      callData: nftInterface.encodeFunctionData('tokenURI', [tid])
    }));

    const uriResults = await multicallContract.aggregate3(uriCalls);
    const detailedList = [];

    if (Array.isArray(uriResults)) {
      uriResults.forEach((res, index) => {
        const tid = ownedTokenIds[index];
        let uriStr = null;
        if (res && res.success && res.returnData && res.returnData !== '0x') {
          try {
            const decoded = nftInterface.decodeFunctionResult('tokenURI', res.returnData);
            if (decoded && decoded[0]) uriStr = decoded[0];
          } catch (eUri) {}
        }
        const typeId = resolveNftTypeId(uriStr, tid);
        detailedList.push({ tokenId: tid, typeId, uri: uriStr });
      });
    }

    return detailedList;
  } catch (err) {
    console.warn("[getOwnedTokensDetailedFromChain] Multicall3 error:", err);
    return null;
  }
}
window.getOwnedTokensDetailedFromChain = getOwnedTokensDetailedFromChain;

// Decentralized On-Chain NFT Scanner (Multicall3 Aggregate3 Architecture - 0 Reverts, 0 HTTP 500s)
export async function getOwnedNftsFromChain(address) {
  const detailed = await getOwnedTokensDetailedFromChain(address);
  if (detailed === null) return null;
  return detailed.map(item => item.typeId);
}
window.getOwnedNftsFromChain = getOwnedNftsFromChain;

window.showMysteryBoxResult = showMysteryBoxResult;
