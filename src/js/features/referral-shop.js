/**
 * Polygon Gaming - Referral Adoption Marketplace
 * Allows players to inspect unreferred players by weekly activity tier and adopt them
 * using POL (Polygon Web3) or PGT Token balance, with volume and VIP tier discounts.
 */

import { supabase, SUPABASE_URL, SUPABASE_KEY, ADMIN_WALLET_ADDRESS, setRealSigner, setWeb3Provider } from '../core/config.js';
import { triggerToast, openModal, closeModal } from '../core/ui.js';
import { appState } from '../core/state.js';
import { fetchPolPriceUsd } from './dex.js';

// Configuration of the 7 Referral Adoption Categories with baseline & max boost yield
export const REFERRAL_TIERS = [
  {
    level: 5,
    name: 'Apex Legend',
    badge: '👑 L5 Apex',
    color: '#ffd700',
    border: 'rgba(255, 215, 0, 0.4)',
    bg: 'linear-gradient(135deg, rgba(255, 215, 0, 0.08), rgba(255, 215, 0, 0.02))',
    reqText: '6+ Faucets • 50+ Games / week',
    desc: 'Ultra-active downline player with peak daily faucet and arcade engagement. Maximum commission yield.',
    fictivePriceUSD: 8.00,
    estWeeklyPgt: '150 - 400 PGT/wk',
    maxWeeklyPgt: 'Up to 4,000 PGT/wk (Max Boost)',
    basePgtYield: 150,
    icon: '👑'
  },
  {
    level: 4,
    name: 'Elite Champion',
    badge: '💎 L4 Elite',
    color: '#00ff88',
    border: 'rgba(0, 255, 136, 0.4)',
    bg: 'linear-gradient(135deg, rgba(0, 255, 136, 0.08), rgba(0, 255, 136, 0.02))',
    reqText: '5+ Faucets • 25+ Games / week',
    desc: 'High-frequency weekly player. Consistent daily earner across arcade leaderboards and faucet claims.',
    fictivePriceUSD: 5.00,
    estWeeklyPgt: '80 - 200 PGT/wk',
    maxWeeklyPgt: 'Up to 2,000 PGT/wk (Max Boost)',
    basePgtYield: 80,
    icon: '💎'
  },
  {
    level: 3,
    name: 'Veteran',
    badge: '🥇 L3 Veteran',
    color: '#ffaa00',
    border: 'rgba(255, 170, 0, 0.4)',
    bg: 'linear-gradient(135deg, rgba(255, 170, 0, 0.08), rgba(255, 170, 0, 0.02))',
    reqText: '3+ Faucets • 5+ Games / week',
    desc: 'Steady weekly participant with recurring claims and regular arcade sessions.',
    fictivePriceUSD: 2.50,
    estWeeklyPgt: '40 - 100 PGT/wk',
    maxWeeklyPgt: 'Up to 1,000 PGT/wk (Max Boost)',
    basePgtYield: 40,
    icon: '🥇'
  },
  {
    level: 2,
    name: 'Contender',
    badge: '🥈 L2 Contender',
    color: '#c084fc',
    border: 'rgba(192, 132, 252, 0.4)',
    bg: 'linear-gradient(135deg, rgba(192, 132, 252, 0.08), rgba(192, 132, 252, 0.02))',
    reqText: '2+ Faucets • 1+ Game / week',
    desc: 'Casual active player checking in multiple times per week.',
    fictivePriceUSD: 1.25,
    estWeeklyPgt: '20 - 50 PGT/wk',
    maxWeeklyPgt: 'Up to 500 PGT/wk (Max Boost)',
    basePgtYield: 20,
    icon: '🥈'
  },
  {
    level: 1,
    name: 'Scout',
    badge: '🥉 L1 Scout',
    color: '#38bdf8',
    border: 'rgba(56, 189, 248, 0.4)',
    bg: 'linear-gradient(135deg, rgba(56, 189, 248, 0.08), rgba(56, 189, 248, 0.02))',
    reqText: '1+ Faucet or Game / week',
    desc: 'Proven active player with verified weekly faucet claims or arcade sessions. Consistent baseline earner.',
    fictivePriceUSD: 0.60,
    estWeeklyPgt: '10 - 25 PGT/wk',
    maxWeeklyPgt: 'Up to 250 PGT/wk (Max Boost)',
    basePgtYield: 10,
    icon: '🥉'
  },
  {
    level: 'recruit',
    name: 'New Recruit',
    badge: '🌱 Fresh Recruit (<7d)',
    color: '#10b981',
    border: 'rgba(16, 185, 129, 0.4)',
    bg: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08), rgba(16, 185, 129, 0.02))',
    reqText: 'Registered < 7 days ago',
    desc: 'Brand new unreferred player registered within the last 7 days. High discovery upside with potential to scale to L3–L5.',
    fictivePriceUSD: 0.60,
    estWeeklyPgt: '10 - 25 PGT/wk',
    maxWeeklyPgt: 'Up to 250 PGT/wk (Max Boost)',
    basePgtYield: 10,
    icon: '🌱'
  },
  {
    level: 0,
    name: 'Dormant (>7d)',
    badge: '⚪ L0 Dormant (>7d)',
    color: '#94a3b8',
    border: 'rgba(148, 163, 184, 0.25)',
    bg: 'linear-gradient(135deg, rgba(148, 163, 184, 0.05), rgba(148, 163, 184, 0.01))',
    reqText: 'Registered >7d ago • 0 weekly claims',
    desc: 'Registered unreferred player idle for over a week. Budget adoption cost with reactivation upside.',
    fictivePriceUSD: 0.15,
    estWeeklyPgt: 'Reactivation Upside',
    maxWeeklyPgt: 'Reactivation Upside',
    basePgtYield: 0,
    icon: '⚪'
  }
];

// Live state
let availableCensus = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0, 0: 0, recruit: 0 };
let cartQuantities = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0, 0: 0, recruit: 0 };
let isFetchingCensus = false;
let selectedPaymentMethod = 'pol'; // 'pol' or 'pgt'

/**
 * Safely resolves the active Supabase client instance
 */
function getActiveSupabase() {
  if (supabase && typeof supabase.from === 'function') return supabase;
  if (typeof window !== 'undefined') {
    if (window.supabaseClient && typeof window.supabaseClient.from === 'function') return window.supabaseClient;
    if (window.supabase && typeof window.supabase.from === 'function') return window.supabase;
    if (window.supabase && typeof window.supabase.createClient === 'function') {
      try {
        window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
        return window.supabaseClient;
      } catch (e) {}
    }
  }
  return null;
}

let livePolPriceUsd = 0.058;

async function refreshLivePolPrice() {
  try {
    const price = await fetchPolPriceUsd();
    if (price && price > 0) {
      livePolPriceUsd = price;
      updateOrderSummary();
      const checkoutModal = document.getElementById('modal-buy-referrals-checkout');
      if (checkoutModal && checkoutModal.classList.contains('active')) {
        let subtotal = 0.0;
        REFERRAL_TIERS.forEach(tier => {
          subtotal += (cartQuantities[tier.level] || 0) * tier.fictivePriceUSD;
        });
        const disc = calculateDiscounts(subtotal);
        const elModalPol = document.getElementById('modal-ref-cost-pol');
        if (elModalPol) elModalPol.innerText = `${disc.finalPricePOL.toFixed(2)} POL`;
        selectPaymentMethod(selectedPaymentMethod || 'pol');
      }
    }
  } catch (err) {
    console.warn('[ReferralShop] Failed to refresh live POL/USD price:', err);
  }
  return livePolPriceUsd;
}

/**
 * Calculate volume and VIP tier discounts
 * - Purchases >= $20: -10% volume discount
 * - Purchases >= $100: -20% volume discount
 * - VIP Members: +10% additional discount
 */
export function calculateDiscounts(subtotalUSD) {
  const isVip = Boolean(appState && typeof appState.isVipActive === 'function' ? appState.isVipActive() : false);

  let volumePercent = 0;
  if (subtotalUSD >= 100.0) {
    volumePercent = 20;
  } else if (subtotalUSD >= 20.0) {
    volumePercent = 10;
  }

  const vipPercent = isVip ? 10 : 0;
  const totalPercent = Math.min(volumePercent + vipPercent, 30);
  const discountUSD = Math.round((subtotalUSD * (totalPercent / 100.0)) * 100) / 100;
  const finalPriceUSD = Math.max(0, Math.round((subtotalUSD - discountUSD) * 100) / 100);

  // Conversions: Live Chainlink POL/USD oracle | 1 PGT = $0.002 USD (500 PGT / $1)
  const polPriceUsd = (livePolPriceUsd && livePolPriceUsd > 0) ? livePolPriceUsd : 0.058;
  const finalPricePOL = Math.round((finalPriceUSD / polPriceUsd) * 100) / 100;
  const finalPricePGT = Math.round(finalPriceUSD * 500);

  return {
    subtotalUSD,
    volumePercent,
    vipPercent,
    totalPercent,
    discountUSD,
    finalPriceUSD,
    finalPricePOL,
    finalPricePGT,
    polPriceUsd,
    isVip
  };
}
window.calculateDiscounts = calculateDiscounts;

/**
 * Fetch unreferred player counts grouped by weekly activity tier
 */
export async function fetchUnreferredCensus(forceRefresh = false) {
  if (isFetchingCensus && !forceRefresh) return;
  isFetchingCensus = true;

  const btnRefresh = document.getElementById('btn-refresh-referral-shop');
  if (btnRefresh) {
    btnRefresh.classList.add('loading-spin');
    btnRefresh.disabled = true;
  }

  try {
    const client = getActiveSupabase();
    if (!client) {
      console.warn('[ReferralShop] Supabase client not ready yet, retrying...');
      setTimeout(() => fetchUnreferredCensus(forceRefresh), 400);
      return;
    }

    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0, 0: 0, recruit: 0 };
    let fetchedViaRpc = false;
    const buyerId = (appState?.state?.playerId || appState?.state?.walletAddress || '').trim().toLowerCase() || null;

    // 1. Fast server-side aggregation RPC (excludes buyer & full upline chain when p_buyer_id is supported)
    try {
      let rpcRes = await client.rpc('get_unreferred_census', buyerId ? { p_buyer_id: buyerId } : {});
      if (rpcRes.error && buyerId) {
        // Graceful fallback if DB migration hasn't been applied yet
        rpcRes = await client.rpc('get_unreferred_census');
      }
      const { data: rpcCounts, error: rpcErr } = rpcRes;
      if (!rpcErr && rpcCounts && typeof rpcCounts === 'object') {
        counts[0] = parseInt(rpcCounts['0'] || 0, 10);
        counts[1] = parseInt(rpcCounts['1'] || 0, 10);
        counts[2] = parseInt(rpcCounts['2'] || 0, 10);
        counts[3] = parseInt(rpcCounts['3'] || 0, 10);
        counts[4] = parseInt(rpcCounts['4'] || 0, 10);
        counts[5] = parseInt(rpcCounts['5'] || 0, 10);
        counts['recruit'] = parseInt(rpcCounts['recruit'] || 0, 10);
        fetchedViaRpc = true;
      }
    } catch (e) {
      // Fallback to table scan
    }

    // 2. Fallback to direct table scan if RPC unavailable
    if (!fetchedViaRpc) {
      const { data, error } = await client
        .from('users')
        .select('player_id, linked_wallet_address, weekly_active_tier, last_weekly_active_tier, is_banned, is_simulated, created_at')
        .or('referred_by_l1.is.null,referred_by_l1.eq.');

      if (error) {
        console.warn('[ReferralShop] Census query notice:', error);
      }

      if (Array.isArray(data)) {
        const excludedSet = new Set([
          '0xpgt85c8416473bd6a8c45ada81ac85aeabb',
          '0x10b9993990c9ef8a212c9557cb02ad94da9a654d',
          '0x14791697260e4c9a71f18484c9f997b308e59325'
        ]);
        const addExcl = (v) => {
          const clean = String(v || '').trim().toLowerCase();
          if (clean) excludedSet.add(clean);
        };
        addExcl(buyerId);
        addExcl(appState?.state?.linkedWalletAddress);
        addExcl(appState?.state?.referredByL1);
        addExcl(appState?.state?.referredByL2);
        addExcl(appState?.state?.referredByL3);
        addExcl(appState?.state?.referredByL4);

        const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        data.forEach(row => {
          if (row.is_banned || row.is_simulated) return;
          if (row.player_id && row.player_id.toLowerCase().startsWith('test_')) return;
          if (row.player_id && excludedSet.has(row.player_id.trim().toLowerCase())) return;
          if (row.linked_wallet_address && excludedSet.has(row.linked_wallet_address.trim().toLowerCase())) return;

          // Fresh signup within the last 7 days -> Recruit
          if (row.created_at) {
            const createdAtMs = new Date(row.created_at).getTime();
            if (!isNaN(createdAtMs) && createdAtMs >= sevenDaysAgo) {
              counts['recruit'] = (counts['recruit'] || 0) + 1;
              return;
            }
          }

          let lvl = Math.max(
            parseInt(row.weekly_active_tier || 0, 10),
            parseInt(row.last_weekly_active_tier || 0, 10)
          );
          lvl = parseInt(lvl, 10);
          if (isNaN(lvl) || lvl < 0) lvl = 0;
          if (lvl > 5) lvl = 5;

          counts[lvl] = (counts[lvl] || 0) + 1;
        });
      }
    }

    availableCensus = counts;
    // Clamp any selected cart quantities to live eligible stock
    Object.keys(cartQuantities).forEach(lvlKey => {
      const k = lvlKey === 'recruit' ? 'recruit' : parseInt(lvlKey, 10);
      const maxAvail = counts[k] || 0;
      if ((cartQuantities[lvlKey] || 0) > maxAvail) {
        cartQuantities[lvlKey] = maxAvail;
      }
    });
    renderReferralShopTiers();
    updateOrderSummary();
    updateShopHeroStats();
  } catch (err) {
    console.error('[ReferralShop] Error loading census:', err);
  } finally {
    isFetchingCensus = false;
    if (btnRefresh) {
      btnRefresh.classList.remove('loading-spin');
      btnRefresh.disabled = false;
    }
  }
}
window.fetchUnreferredCensus = fetchUnreferredCensus;

/**
 * Update top hero statistics
 */
function updateShopHeroStats() {
  const totalAvailable = Object.values(availableCensus).reduce((a, b) => a + (typeof b === 'number' ? b : 0), 0);
  const activeAvailable = (availableCensus[1] || 0) + (availableCensus[2] || 0) + (availableCensus[3] || 0) + (availableCensus[4] || 0) + (availableCensus[5] || 0) + (availableCensus['recruit'] || 0);
  const dormantAvailable = availableCensus[0] || 0;
  const myL1 = appState?.state?.referralsL1 || 0;

  const elTotal = document.getElementById('shop-stat-total-available');
  const elActive = document.getElementById('shop-stat-active-available');
  const elDormant = document.getElementById('shop-stat-dormant-available');
  const elMyL1 = document.getElementById('shop-stat-my-l1');

  if (elTotal) elTotal.innerText = totalAvailable.toLocaleString();
  if (elActive) elActive.innerText = activeAvailable.toLocaleString();
  if (elDormant) elDormant.innerText = dormantAvailable.toLocaleString();
  if (elMyL1) elMyL1.innerText = myL1.toLocaleString();
}

/**
 * Render the tier listing cards
 */
export function renderReferralShopTiers() {
  const container = document.getElementById('referral-shop-tiers-container');
  if (!container) return;

  let html = '';

  REFERRAL_TIERS.forEach(tier => {
    const lvl = tier.level;
    const available = availableCensus[lvl] || 0;
    const inCart = cartQuantities[lvl] || 0;
    const subtotal = (inCart * tier.fictivePriceUSD).toFixed(2);
    const isOutOfStock = available <= 0;

    html += `
      <div class="ref-shop-card ${isOutOfStock ? 'is-out-of-stock' : ''}" style="border: 1px solid ${tier.border}; background: ${tier.bg};">
        <!-- Card Header -->
        <div class="ref-shop-card-head">
          <div style="display: flex; align-items: center; gap: 0.6rem;">
            <span class="ref-shop-tier-badge" style="background: rgba(255,255,255,0.06); color: ${tier.color}; border: 1px solid ${tier.color};">
              ${tier.badge}
            </span>
            <strong style="color: #fff; font-size: 1.05rem;">${tier.name}</strong>
          </div>
          <div class="ref-shop-stock-badge ${isOutOfStock ? 'stock-empty' : 'stock-available'}">
            ${isOutOfStock ? '⚠️ 0 Available' : `🟢 ${available} In Pool`}
          </div>
        </div>

        <!-- Tier Info & Requirements -->
        <div class="ref-shop-meta-row">
          <div class="ref-shop-req-pill">
            <span style="color: var(--text-dim); font-size: 0.72rem;">CRITERIA:</span>
            <strong style="font-size: 0.78rem; color: #fff;">${tier.reqText}</strong>
          </div>
          <div class="ref-shop-yield-pill" style="color: ${tier.color}; text-align: right;">
            <span style="font-size: 0.7rem; color: var(--text-dim); display: block;">EST. COMMISSION</span>
            <strong style="font-size: 0.78rem; display: block;">${tier.estWeeklyPgt}</strong>
            ${tier.maxWeeklyPgt && tier.maxWeeklyPgt !== tier.estWeeklyPgt ? `
              <span style="font-size: 0.67rem; color: #00ff88; font-weight: 700; display: block; margin-top: 1px;">
                ⚡ ${tier.maxWeeklyPgt}
              </span>
            ` : ''}
          </div>
        </div>

        <p class="ref-shop-desc">${tier.desc}</p>

        <!-- Pricing & Quantity Controls -->
        <div class="ref-shop-bottom-row">
          <div class="ref-shop-price-box">
            <span style="font-size: 0.7rem; color: var(--text-dim); text-transform: uppercase;">Adoption Price</span>
            <div style="font-size: 1.25rem; font-weight: 800; color: #fff;">
              $${tier.fictivePriceUSD.toFixed(2)}
              <span style="font-size: 0.72rem; color: var(--text-muted); font-weight: 400;">/ player</span>
            </div>
          </div>

          <div class="ref-shop-stepper-box">
            <button class="ref-shop-btn-step" onclick="window.stepReferralShopCart('${lvl}', -1)" ${inCart <= 0 ? 'disabled' : ''}>-</button>
            <input type="number" 
                   id="ref-shop-input-${lvl}" 
                   class="ref-shop-input-qty" 
                   value="${inCart}" 
                   min="0" 
                   max="${available}" 
                   ${isOutOfStock ? 'disabled' : ''}
                   onchange="window.setReferralShopQtyDirect('${lvl}', this.value)">
            <button class="ref-shop-btn-step" onclick="window.stepReferralShopCart('${lvl}', 1)" ${isOutOfStock || inCart >= available ? 'disabled' : ''}>+</button>
            <button class="ref-shop-btn-max" onclick="window.maxReferralShopCart('${lvl}')" ${isOutOfStock || inCart >= available ? 'disabled' : ''}>Max</button>
          </div>
        </div>

        ${inCart > 0 ? `
          <div class="ref-shop-subtotal-bar">
            <span>Selected: <strong>${inCart} × $${tier.fictivePriceUSD.toFixed(2)}</strong></span>
            <span style="color: var(--color-primary); font-weight: 800;">$${subtotal} USD</span>
          </div>
        ` : ''}
      </div>
    `;
  });

  container.innerHTML = html;
}
window.renderReferralShopTiers = renderReferralShopTiers;

/**
 * Increment or decrement cart quantity for a tier
 */
export function stepReferralShopCart(level, delta) {
  const available = availableCensus[level] || 0;
  const current = cartQuantities[level] || 0;
  let next = current + delta;
  if (next < 0) next = 0;
  if (next > available) next = available;

  cartQuantities[level] = next;
  renderReferralShopTiers();
  updateOrderSummary();
}
window.stepReferralShopCart = stepReferralShopCart;

/**
 * Set max available for a tier
 */
export function maxReferralShopCart(level) {
  const available = availableCensus[level] || 0;
  cartQuantities[level] = available;
  renderReferralShopTiers();
  updateOrderSummary();
}
window.maxReferralShopCart = maxReferralShopCart;

/**
 * Handle direct number input
 */
export function setReferralShopQtyDirect(level, val) {
  const available = availableCensus[level] || 0;
  let parsed = parseInt(val, 10);
  if (isNaN(parsed) || parsed < 0) parsed = 0;
  if (parsed > available) parsed = available;

  cartQuantities[level] = parsed;
  renderReferralShopTiers();
  updateOrderSummary();
}
window.setReferralShopQtyDirect = setReferralShopQtyDirect;

/**
 * Clear all cart selections
 */
export function clearReferralShopCart() {
  cartQuantities = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0, 0: 0, recruit: 0 };
  renderReferralShopTiers();
  updateOrderSummary();
  triggerToast("Referral selections cleared", "info");
}
window.clearReferralShopCart = clearReferralShopCart;

/**
 * Update the sticky order summary sidebar with volume and VIP discounts
 */
export function updateOrderSummary() {
  let totalCount = 0;
  let subtotalUSD = 0.0;
  let projectedBaseYield = 0;
  const breakdownList = [];

  REFERRAL_TIERS.forEach(tier => {
    const qty = cartQuantities[tier.level] || 0;
    if (qty > 0) {
      totalCount += qty;
      const cost = qty * tier.fictivePriceUSD;
      subtotalUSD += cost;
      projectedBaseYield += qty * (tier.basePgtYield || 0);
      breakdownList.push({
        badge: tier.badge,
        name: tier.name,
        color: tier.color,
        qty: qty,
        cost: cost.toFixed(2)
      });
    }
  });

  const disc = calculateDiscounts(subtotalUSD);

  // DOM elements
  const elTotalCount = document.getElementById('shop-summary-total-count');
  const elSubtotalPrice = document.getElementById('shop-summary-subtotal-price');
  const elDiscountRow = document.getElementById('shop-summary-discount-row');
  const elDiscountBadge = document.getElementById('shop-summary-discount-badge');
  const elTotalPrice = document.getElementById('shop-summary-total-price');
  const elPricePol = document.getElementById('shop-summary-price-pol');
  const elPricePgt = document.getElementById('shop-summary-price-pgt');
  const elItemsList = document.getElementById('shop-summary-items-list');
  const btnCheckout = document.getElementById('btn-shop-checkout');

  if (elTotalCount) elTotalCount.innerText = `${totalCount} ${totalCount === 1 ? 'Player' : 'Players'}`;
  if (elSubtotalPrice) elSubtotalPrice.innerText = `$${disc.subtotalUSD.toFixed(2)} USD`;
  
  if (elDiscountRow && elDiscountBadge) {
    if (disc.totalPercent > 0) {
      elDiscountRow.style.display = 'flex';
      let tags = [];
      if (disc.volumePercent > 0) tags.push(`-${disc.volumePercent}% Volume`);
      if (disc.vipPercent > 0) tags.push(`-${disc.vipPercent}% 👑 VIP`);
      elDiscountBadge.innerHTML = `<span style="color: #00ff88; font-weight: 800;">${tags.join(' + ')} (-$${disc.discountUSD.toFixed(2)})</span>`;
    } else {
      elDiscountRow.style.display = 'none';
    }
  }

  if (elTotalPrice) elTotalPrice.innerText = `$${disc.finalPriceUSD.toFixed(2)} USD`;
  if (elPricePol) elPricePol.innerText = `≈ ${disc.finalPricePOL.toFixed(2)} POL`;
  if (elPricePgt) elPricePgt.innerText = `≈ ${disc.finalPricePGT.toLocaleString()} PGT`;

  if (elItemsList) {
    if (breakdownList.length === 0) {
      elItemsList.innerHTML = `
        <div style="text-align: center; padding: 1.5rem 0.5rem; color: var(--text-dim); font-size: 0.85rem;">
          🛒 No referrals selected yet.<br>
          <span style="font-size: 0.75rem; color: var(--text-muted);">Use the +/- steppers on the left to select active players.</span>
        </div>
      `;
    } else {
      let bHtml = '';
      breakdownList.forEach(item => {
        bHtml += `
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.4rem 0.6rem; background: rgba(255,255,255,0.02); border-radius: 6px; margin-bottom: 0.35rem; border: 1px solid rgba(255,255,255,0.05);">
            <div style="display: flex; align-items: center; gap: 0.4rem;">
              <span style="font-size: 0.7rem; font-weight: 800; color: ${item.color};">${item.badge}</span>
              <span style="font-size: 0.8rem; color: #fff;">${item.name}</span>
            </div>
            <div style="text-align: right;">
              <strong style="color: #fff; font-size: 0.85rem;">${item.qty}x</strong>
              <span style="font-size: 0.75rem; color: var(--color-primary); margin-left: 0.4rem;">$${item.cost}</span>
            </div>
          </div>
        `;
      });
      // Calculate player active referral bonuses
      let bonusHtml = '';
      if (projectedBaseYield > 0) {
        const multis = typeof appState?.getMultipliers === 'function' ? appState.getMultipliers() : {};
        const userRefMult = multis.totalReferralMultiplier || 1.0;

        bonusHtml = `
          <div style="margin-top: 0.6rem; padding: 0.5rem 0.6rem; background: rgba(0, 255, 136, 0.06); border: 1px solid rgba(0, 255, 136, 0.22); border-radius: 6px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="font-size: 0.7rem; color: var(--text-dim); text-transform: uppercase;">Est. Base Commission:</span>
              <strong style="font-size: 0.78rem; color: #fff;">~${projectedBaseYield.toLocaleString()} PGT/wk</strong>
            </div>
            ${userRefMult > 1.0 ? `
              <div style="font-size: 0.72rem; color: #00ff88; font-weight: 700; margin-top: 3px; text-align: right;">
                🔥 With Your ${userRefMult.toFixed(2)}x Boosts: ~${Math.round(projectedBaseYield * userRefMult).toLocaleString()} PGT/wk
              </div>
            ` : `
              <div style="font-size: 0.68rem; color: #00ff88; font-weight: 600; margin-top: 3px; text-align: right;">
                🚀 Up to ~${(projectedBaseYield * 10).toLocaleString()} PGT/wk with Max Boosts
              </div>
            `}
          </div>
        `;
      }
      elItemsList.innerHTML = bHtml + bonusHtml;
    }
  }

  if (btnCheckout) {
    btnCheckout.disabled = (totalCount === 0);
  }
}
window.updateOrderSummary = updateOrderSummary;

/**
 * Open the interactive checkout modal with POL & PGT payment selection
 */
export function openReferralCheckoutModal() {
  const totalCount = Object.values(cartQuantities).reduce((a, b) => a + b, 0);
  if (totalCount === 0) {
    triggerToast("Please select at least 1 referral to proceed", "warning");
    return;
  }

  let subtotal = 0.0;
  const listItems = [];
  REFERRAL_TIERS.forEach(tier => {
    const qty = cartQuantities[tier.level] || 0;
    if (qty > 0) {
      const cost = qty * tier.fictivePriceUSD;
      subtotal += cost;
      listItems.push(`<strong>${qty}x ${tier.badge}</strong> ($${cost.toFixed(2)})`);
    }
  });

  const disc = calculateDiscounts(subtotal);

  const elModalCount = document.getElementById('modal-ref-checkout-count');
  const elModalBreakdown = document.getElementById('modal-ref-checkout-breakdown');
  const elModalSubtotal = document.getElementById('modal-ref-checkout-subtotal');
  const elModalDiscount = document.getElementById('modal-ref-checkout-discount');
  const elModalTotal = document.getElementById('modal-ref-checkout-total');
  const elModalPol = document.getElementById('modal-ref-cost-pol');
  const elModalPgt = document.getElementById('modal-ref-cost-pgt');

  if (elModalCount) elModalCount.innerText = `${totalCount} Players`;
  if (elModalBreakdown) elModalBreakdown.innerHTML = listItems.join(', ');
  if (elModalSubtotal) elModalSubtotal.innerText = `$${disc.subtotalUSD.toFixed(2)} USD`;

  if (elModalDiscount) {
    if (disc.totalPercent > 0) {
      elModalDiscount.innerHTML = `<span style="color: #00ff88; font-weight: 800;">-${disc.totalPercent}% (-$${disc.discountUSD.toFixed(2)})</span>`;
    } else {
      elModalDiscount.innerText = '$0.00';
    }
  }

  if (elModalTotal) elModalTotal.innerText = `$${disc.finalPriceUSD.toFixed(2)} USD`;
  if (elModalPol) elModalPol.innerText = `${disc.finalPricePOL.toFixed(2)} POL`;
  if (elModalPgt) elModalPgt.innerText = `${disc.finalPricePGT.toLocaleString()} PGT`;

  selectPaymentMethod(selectedPaymentMethod || 'pol');
  openModal('buy-referrals-checkout');
  refreshLivePolPrice();
}
window.openReferralCheckoutModal = openReferralCheckoutModal;

/**
 * Select payment method in the checkout modal (strictly 'pol')
 */
export function selectPaymentMethod(method = 'pol') {
  selectedPaymentMethod = 'pol';

  const cardPol = document.getElementById('pay-method-pol');
  if (cardPol) cardPol.classList.add('selected');

  const btnConfirm = document.getElementById('btn-confirm-ref-purchase');
  if (btnConfirm) {
    let subtotal = 0;
    REFERRAL_TIERS.forEach(t => { subtotal += (cartQuantities[t.level] || 0) * t.fictivePriceUSD; });
    const disc = calculateDiscounts(subtotal);
    btnConfirm.innerHTML = `🟣 Pay <strong>${disc.finalPricePOL.toFixed(2)} POL</strong> (Web3)`;
  }
}
window.selectPaymentMethod = selectPaymentMethod;

/**
 * Execute on-chain POL payment and adopt the selected referrals
 */
export async function executeReferralAdoption() {
  const totalCount = Object.values(cartQuantities).reduce((a, b) => a + b, 0);
  if (totalCount === 0) {
    triggerToast("Please select at least 1 referral to proceed", "warning");
    return;
  }

  let subtotal = 0.0;
  REFERRAL_TIERS.forEach(tier => {
    subtotal += (cartQuantities[tier.level] || 0) * tier.fictivePriceUSD;
  });

  const buyerId = (appState?.state?.playerId || appState?.state?.walletAddress || '').toLowerCase();
  if (!buyerId) {
    triggerToast("Please connect your wallet first", "error");
    return;
  }

  const btnConfirm = document.getElementById('btn-confirm-ref-purchase');
  if (btnConfirm) {
    btnConfirm.disabled = true;
    btnConfirm.innerText = "Processing POL Payment...";
  }

  let confirmedTxHash = null;

  try {
    await refreshLivePolPrice();
    const disc = calculateDiscounts(subtotal);
    // --- POL ON-CHAIN PAYMENT (Polygon Web3) ---
    if (!window.ethereum) {
      triggerToast("Please connect MetaMask or a Web3 wallet on Polygon!", "error");
      if (btnConfirm) {
        btnConfirm.disabled = false;
        selectPaymentMethod('pol');
      }
      return;
    }

    triggerToast(`Confirming ${disc.finalPricePOL.toFixed(2)} POL payment in wallet...`, "info");
    let signer = null;
    let signerAddr = '';
    try {
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      const provider = new window.ethers.BrowserProvider(window.ethereum);
      signer = await provider.getSigner();
      signerAddr = (await signer.getAddress()).toLowerCase();
      setWeb3Provider(provider);
      setRealSigner(signer);
      appState.update({ walletConnected: true });
    } catch (connErr) {
      console.warn("[ReferralShop] Wallet reconnect failed:", connErr);
      triggerToast("Wallet session expired or locked. Please unlock MetaMask and reconnect to complete your purchase.", "error");
      if (btnConfirm) {
        btnConfirm.disabled = false;
        selectPaymentMethod('pol');
      }
      if (typeof openModal === 'function') openModal('wallet');
      return;
    }

    const linkedWallet = (appState.getActiveWeb3Address && appState.getActiveWeb3Address())
      || appState.state.linkedWalletAddress
      || null;
    const cleanLinked = (linkedWallet && /^0x[a-fA-F0-9]{40}$/.test(linkedWallet))
      ? linkedWallet.toLowerCase()
      : null;
    if (cleanLinked && signerAddr !== cleanLinked) {
      triggerToast(
        `Wrong MetaMask account active (${signerAddr.slice(0, 6)}...${signerAddr.slice(-4)}). Please switch to your linked wallet (${cleanLinked.slice(0, 6)}...${cleanLinked.slice(-4)}) to complete your purchase.`,
        "error"
      );
      if (btnConfirm) {
        btnConfirm.disabled = false;
        selectPaymentMethod('pol');
      }
      return;
    }

    const client = getActiveSupabase();

    // Verify active Supabase login session BEFORE sending any POL on-chain
    let accessToken = null;
    if (client && client.auth) {
      try {
        let { data: sessData } = await client.auth.getSession();
        if (!sessData?.session?.access_token) {
          const refRes = await client.auth.refreshSession();
          sessData = refRes?.data;
        }
        accessToken = sessData?.session?.access_token || null;
      } catch (sessErr) {
        console.warn("[ReferralShop] Session check warning:", sessErr);
      }
      if (!accessToken) {
        triggerToast("Your login session has expired. Please sign in again before sending POL.", "error");
        if (btnConfirm) {
          btnConfirm.disabled = false;
          selectPaymentMethod('pol');
        }
        return;
      }
    }

    // Pre-payment live stock verification (excludes buyer & upline chain) BEFORE spending POL
    if (client) {
      try {
        let checkRes = await client.rpc('get_unreferred_census', { p_buyer_id: buyerId });
        if (checkRes.error) {
          checkRes = await client.rpc('get_unreferred_census');
        }
        if (!checkRes.error && checkRes.data && typeof checkRes.data === 'object') {
          const freshCounts = {
            0: parseInt(checkRes.data['0'] || 0, 10),
            1: parseInt(checkRes.data['1'] || 0, 10),
            2: parseInt(checkRes.data['2'] || 0, 10),
            3: parseInt(checkRes.data['3'] || 0, 10),
            4: parseInt(checkRes.data['4'] || 0, 10),
            5: parseInt(checkRes.data['5'] || 0, 10),
            recruit: parseInt(checkRes.data['recruit'] || 0, 10)
          };
          let shortTierLabel = null;
          let shortAvail = 0;
          for (const tier of REFERRAL_TIERS) {
            const qty = cartQuantities[tier.level] || 0;
            if (qty > 0 && (freshCounts[tier.level] || 0) < qty) {
              shortTierLabel = tier.badge;
              shortAvail = freshCounts[tier.level] || 0;
              break;
            }
          }
          if (shortTierLabel !== null) {
            availableCensus = freshCounts;
            REFERRAL_TIERS.forEach(tier => {
              const maxAvail = freshCounts[tier.level] || 0;
              if ((cartQuantities[tier.level] || 0) > maxAvail) {
                cartQuantities[tier.level] = maxAvail;
              }
            });
            renderReferralShopTiers();
            updateOrderSummary();
            updateShopHeroStats();
            closeModal('buy-referrals-checkout');
            triggerToast(
              `Stock changed before payment: only ${shortAvail} eligible player(s) available for ${shortTierLabel} (excluding your own upline/account). Cart updated — no POL was spent.`,
              "error"
            );
            return;
          }
        }
      } catch (stockErr) {
        console.warn("[ReferralShop] Pre-payment stock check warning:", stockErr);
      }
    }

    const receiver = ADMIN_WALLET_ADDRESS || "0x10B9993990c9EF8a212c9557cB02aD94da9a654d";
    const tx = await signer.sendTransaction({
      to: receiver,
      value: window.ethers.parseEther(disc.finalPricePOL.toFixed(4))
    });

    triggerToast("POL payment submitted to Polygon! Awaiting on-chain confirmation...", "info");
    await tx.wait();
    confirmedTxHash = tx.hash;

    const prevTotal = appState.state.referralsCount || 0;
    let adoptedCount = totalCount;
    let updatedL1 = (appState.state.referralsL1 || 0) + adoptedCount;
    let updatedL2 = appState.state.referralsL2 || 0;
    let updatedL3 = appState.state.referralsL3 || 0;
    let updatedL4 = appState.state.referralsL4 || 0;
    let updatedTotal = (appState.state.referralsCount || 0) + adoptedCount;

    if (client && client.functions) {
      triggerToast("Verifying on-chain POL transaction...", "info");
      const invokeOptions = {
        body: {
          txHash: tx.hash,
          playerId: buyerId,
          quantities: {
            5: cartQuantities[5] || 0,
            4: cartQuantities[4] || 0,
            3: cartQuantities[3] || 0,
            2: cartQuantities[2] || 0,
            1: cartQuantities[1] || 0,
            0: cartQuantities[0] || 0,
            recruit: cartQuantities['recruit'] || 0
          }
        }
      };
      if (accessToken) {
        invokeOptions.headers = { Authorization: `Bearer ${accessToken}` };
      }
      const { data, error } = await client.functions.invoke('adopt-referrals', invokeOptions);

      if (data && data.success) {
        adoptedCount = (typeof data.adopted_count === 'number') ? data.adopted_count : totalCount;
        if (data.referrals_l1 !== undefined) updatedL1 = data.referrals_l1;
        if (data.referrals_l2 !== undefined) updatedL2 = data.referrals_l2;
        if (data.referrals_l3 !== undefined) updatedL3 = data.referrals_l3;
        if (data.referrals_l4 !== undefined) updatedL4 = data.referrals_l4;
        if (data.referrals_count !== undefined) updatedTotal = data.referrals_count;
      } else {
        let errDetail = data?.error || error?.message || "Failed to verify on-chain POL payment.";
        if (!data?.error && error?.context && typeof error.context.json === 'function') {
          try {
            const parsedErr = await error.context.json();
            if (parsedErr?.error) errDetail = parsedErr.error;
          } catch (_) {}
        }
        throw new Error(errDetail);
      }
    }

    // Instantly decrement local inventory census to update pool cards in real time
    Object.keys(cartQuantities).forEach(lvlStr => {
      const key = lvlStr === 'recruit' ? 'recruit' : parseInt(lvlStr, 10);
      if (availableCensus[key] !== undefined) {
        availableCensus[key] = Math.max(0, availableCensus[key] - (cartQuantities[lvlStr] || 0));
      }
    });

    appState.update({
      referralsL1: updatedL1,
      referralsL2: updatedL2,
      referralsL3: updatedL3,
      referralsL4: updatedL4,
      referralsCount: updatedTotal
    });

    if (typeof appState.addActivity === 'function') {
      appState.addActivity('You', `adopted ${adoptedCount} referrals with on-chain POL`, `-${disc.finalPricePOL.toFixed(2)} POL`);
    }

    closeModal('buy-referrals-checkout');
    clearReferralShopCart();
    renderReferralShopTiers();
    updateShopHeroStats();

    if (typeof window.confetti === 'function') {
      window.confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
    }

    const inheritedSubRefs = Math.max(0, (updatedTotal - prevTotal) - adoptedCount);
    const subRefMsg = inheritedSubRefs > 0 ? ` (+${inheritedSubRefs} inherited sub-referrals!)` : '';
    if (adoptedCount < totalCount) {
      triggerToast(
        `⚠️ Partial fulfillment: ${adoptedCount} of ${totalCount} player(s) were eligible and added (tx: ${confirmedTxHash}). Please share this tx hash on Discord to receive a refund or replacement for the remaining ${totalCount - adoptedCount} slot(s).`,
        "warning"
      );
    } else {
      triggerToast(`🎉 POL Payment Confirmed! ${adoptedCount} active player${adoptedCount > 1 ? 's' : ''}${subRefMsg} added to your downline network!`, "success");
    }
    
    if (typeof window.loadMyDownlineNetwork === 'function') {
      window.loadMyDownlineNetwork();
    }
    fetchUnreferredCensus(true);
  } catch (err) {
    console.error("[ReferralShop] Adoption error:", err, confirmedTxHash ? { confirmedTxHash } : undefined);
    if (confirmedTxHash) {
      triggerToast(`POL payment confirmed on-chain (tx: ${confirmedTxHash}), but referral verification failed: ${err.message || err}. Please share this tx hash on Discord for manual credit.`, "error");
    } else {
      triggerToast("Payment cancelled or failed: " + (err.reason || err.message || err), "error");
    }
  } finally {
    if (btnConfirm) {
      btnConfirm.disabled = false;
      selectPaymentMethod('pol');
    }
  }
}
window.executeReferralAdoption = executeReferralAdoption;

/**
 * Initialize the Referral Shop view when routed
 */
export function initReferralShop() {
  refreshLivePolPrice();
  fetchUnreferredCensus();
}
window.initReferralShop = initReferralShop;
