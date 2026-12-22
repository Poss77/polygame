import { sfx } from '../core/audio.js';
import { appState } from '../core/state.js';
import { triggerToast, escapeHtml, connectWeb3 } from '../core/ui.js';
import { supabase } from '../core/config.js';
import { ensureValidSupabaseSession, executeAuthenticatedRpc } from '../core/auth-web3.js';

// Re-export secure hash utility for backward compatibility
export { cyb53, CHECKSUM_SALT } from '../utils/crypto.js';

// Safe getter to resolve appState across ES module boundaries and window globals
function getAppState() {
  if (typeof window !== 'undefined' && window.appState && window.appState.state) {
    return window.appState;
  }
  if (typeof appState !== 'undefined' && appState && appState.state) {
    return appState;
  }
  return null;
}

// Copy ref link
const btnCopyRef = document.getElementById('btn-copy-ref-link');
if (btnCopyRef) {
  btnCopyRef.addEventListener('click', () => {
    const link = document.getElementById('ref-invite-link');
    if (link) {
      link.select();
      link.setSelectionRange(0, 99999); // mobile compatibility
      navigator.clipboard.writeText(link.value).then(() => {
        sfx.playCoin();
        triggerToast("Referral link copied to clipboard!", 'success');
      });
    }
  });
}

// Harvest Referral Rewards
const btnHarvestRef = document.getElementById('btn-harvest-ref-rewards');
if (btnHarvestRef) {
  btnHarvestRef.addEventListener('click', async () => {
    const activeSt = getAppState();
    if (!activeSt || !activeSt.state) return;
    const currentUnclaimed = parseFloat(activeSt.state.unclaimedReferralPgt || 0);
    if (currentUnclaimed <= 0) {
      triggerToast("No unclaimed referral rewards available yet!", "info");
      return;
    }

    // Step 1: Verify active, unexpired Supabase Auth session (prompts 1-click SIWE if expired on mobile)
    const isAuthenticated = await ensureValidSupabaseSession();
    if (!isAuthenticated) {
      triggerToast("🔒 Authentication Required: Please sign in with Google or authenticate your wallet to harvest referral rewards.", "warning");
      return;
    }

    if (!supabase) {
      triggerToast("Database connection unavailable. Please refresh and try again.", "error");
      return;
    }

    btnHarvestRef.disabled = true;
    btnHarvestRef.innerText = "Harvesting...";

    try {
      const targetWallet = (
        activeSt.state.linkedWalletAddress ||
        (typeof activeSt.getPlayerId === 'function' ? activeSt.getPlayerId() : null) ||
        activeSt.state.walletAddress ||
        activeSt.state.playerId ||
        ''
      ).toLowerCase();

      let { data: resData, error } = await executeAuthenticatedRpc('harvest_referral_rewards', {
        user_wallet: targetWallet
      });

      if (error) {
        console.error("[Harvest Referral Rewards] RPC Error:", error);
        throw new Error(error.message || "Failed to harvest referral rewards from database.");
      }

      const claimed = parseFloat(resData || 0);

      if (claimed <= 0) {
        triggerToast("No unclaimed referral rewards available to harvest!", "info");
        activeSt.update({ unclaimedReferralPgt: 0 });
        const unclaimedEl = document.getElementById('ref-stat-unclaimed');
        if (unclaimedEl) unclaimedEl.innerText = '0.00 PGT';
        return;
      }

      // Authoritative database mutation confirmed: update client state
      activeSt.update({
        balancePgt: (activeSt.state.balancePgt || 0) + claimed,
        unclaimedReferralPgt: 0
      });

      const unclaimedEl = document.getElementById('ref-stat-unclaimed');
      if (unclaimedEl) unclaimedEl.innerText = '0.00 PGT';
      if (typeof updateReferralUiStats === 'function') {
        updateReferralUiStats();
      }

      if (sfx && typeof sfx.playSuccess === 'function') sfx.playSuccess();
      triggerToast(`🌾 Harvested ${claimed.toFixed(2)} PGT referral rewards!`, "success");
    } catch (err) {
      console.error("Harvest referral rewards error:", err);
      triggerToast("Failed to harvest referral rewards: " + (err.message || err), "error");
    } finally {
      btnHarvestRef.disabled = false;
      btnHarvestRef.innerText = "Harvest PGT Rewards";
    }
  });
}

// Capture referral code from URL immediately and on DOMContentLoaded (supports search params, hash params, and OAuth redirects)
export function captureReferralCode() {
  try {
    let refCode = null;
    const url = window.location.href;
    
    // Parse ?ref=code, &ref=code, ?referrer=code, &referrer=code, #ref=code, or #view-games?ref=code
    const match = url.match(/[?&#](ref|referrer)=([a-zA-Z0-9_-]+)/i);
    if (match && match[2]) {
      refCode = match[2].trim();
    } else {
      const params = new URLSearchParams(window.location.search);
      refCode = params.get('ref') || params.get('referrer');
    }

    if (!refCode) {
      refCode = sessionStorage.getItem('pg_referral_source') || null;
    }

    if (refCode) {
      localStorage.setItem('polygame_pending_referral', refCode);
      sessionStorage.setItem('polygame_pending_referral', refCode);
      if (window.POLY_DEBUG) console.log("[captureReferralCode] Captured pending referral code:", refCode);
    }
  } catch (e) {
    console.warn("Failed to parse referral URL:", e);
  }
}

captureReferralCode();
if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', captureReferralCode);
}




// Request POL Referral Payout
export async function requestPolReferralPayout() {
  const activeSt = getAppState();
  if (!activeSt || !activeSt.state || !activeSt.isPlayerConnected()) {
    triggerToast("Please connect your Web3 wallet to request POL referral payouts!", "error");
    return;
  }

  const unclaimed = activeSt.state.unclaimedReferralPol || 0;
  if (unclaimed <= 0) {
    triggerToast("No unclaimed POL referral rewards available!", "info");
    return;
  }

  const wallet = (activeSt.state.linkedWalletAddress || activeSt.state.walletAddress || (typeof activeSt.getPlayerId === 'function' ? activeSt.getPlayerId() : activeSt.state.playerId) || '').toLowerCase();
  const btn = document.getElementById('btn-request-pol-payout');
  if (btn) { btn.disabled = true; btn.innerText = "Submitting Request..."; }

  try {
    const { data: res, error } = await executeAuthenticatedRpc('request_pol_referral_payout', {
      p_user_wallet: wallet,
      p_amount: unclaimed
    });

    if (error) throw error;

    if (res && res.success) {
      activeSt.update({ unclaimedReferralPol: 0 });
      if (sfx && sfx.playSuccess) sfx.playSuccess();
      triggerToast(`🎉 POL Payout request of ${unclaimed.toFixed(4)} POL submitted! Master Admin will review and send your payment on-chain.`, "success");
      updateReferralUiStats();

      // Dispatch urgent alert to Master Admin private Discord channel
      import('../utils/discord.js').then(({ sendAdminAlert }) => {
        sendAdminAlert({
          title: "New 10% POL Referral Payout Request",
          description: `Player **${activeSt.state.username || wallet.substring(0, 8)}** requested a referral payout of **${unclaimed.toFixed(4)} POL**!`,
          category: "PAYOUT",
          color: 0x00FF88,
          fields: [
            { name: "Wallet Address", value: wallet, inline: true },
            { name: "Amount", value: `${unclaimed.toFixed(4)} POL`, inline: true }
          ]
        }).catch(() => {});
      }).catch(() => {});
    } else {
      triggerToast("Payout request failed: " + (res?.reason || "Unknown error"), "error");
    }
  } catch (err) {
    console.error("POL Payout Request Exception:", err);
    triggerToast("Failed to submit payout request: " + (err.message || err), "error");
  } finally {
    if (btn) { btn.disabled = false; btn.innerText = "💸 Request POL Payout"; }
  }
}
window.requestPolReferralPayout = requestPolReferralPayout;

export function updateReferralUiStats() {
  const activeSt = getAppState();
  const pgtUnclaimedEl = document.getElementById('ref-stat-unclaimed');
  const polUnclaimedEl = document.getElementById('ref-stat-unclaimed-pol');
  const polTotalEl = document.getElementById('ref-stat-total-pol');

  if (pgtUnclaimedEl) pgtUnclaimedEl.innerText = `${(activeSt?.state?.unclaimedReferralPgt || 0).toFixed(2)} PGT`;
  if (polUnclaimedEl) polUnclaimedEl.innerText = `${(activeSt?.state?.unclaimedReferralPol || 0).toFixed(4)} POL`;
  if (polTotalEl) polTotalEl.innerText = `${(activeSt?.state?.totalReferralPol || 0).toFixed(4)} POL`;

  const nftMultEl = document.getElementById('referral-nft-multiplier-val');
  if (nftMultEl && activeSt) {
    const multis = typeof activeSt.getMultipliers === 'function' ? activeSt.getMultipliers() : {};
    const multVal = multis.rawNftReferralMultiplier || multis.nftReferralMultiplier || 1.0;
    const bonusPct = Math.round((multVal - 1.0) * 100);
    nftMultEl.innerText = `${multVal.toFixed(2)}x (+${bonusPct}%)`;
  }

  const totalMultEl = document.getElementById('referral-total-multiplier-val');
  if (totalMultEl && activeSt) {
    const multis = typeof activeSt.getMultipliers === 'function' ? activeSt.getMultipliers() : {};
    const totalVal = multis.totalReferralMultiplier || 1.0;
    totalMultEl.innerText = `${totalVal.toFixed(2)}x`;
  }

  const vipBadge = document.getElementById('referral-vip-badge');
  if (vipBadge && activeSt && typeof activeSt.isVipActive === 'function') {
    vipBadge.style.display = activeSt.isVipActive() ? 'block' : 'none';
  }

  const ambBadge = document.getElementById('referral-ambassador-badge');
  if (ambBadge && activeSt) {
    ambBadge.style.display = !!activeSt.state?.isAmbassador ? 'block' : 'none';
  }

  if (typeof loadMyDownlineNetwork === 'function') {
    loadMyDownlineNetwork();
  }
}
window.updateReferralUiStats = updateReferralUiStats;

let refLedgerTab = 'earnings'; // 'earnings' (default) or 'network' (Top Performers)
let cachedReferralAnalytics = null;
let cachedAnalyticsFallbackNote = false;

function formatRelativeTime(ts) {
  if (!ts) return 'Recent';
  const d = new Date(ts);
  if (isNaN(d.getTime())) return String(ts);
  const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const days = Math.floor(diffSec / 86400);
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString();
}

function getActivityBadgeMeta(level, isRecruit = false) {
  if (isRecruit) return { label: '🌱 Recruit', color: '#10b981' };
  const lvl = parseInt(level || 0, 10);
  if (lvl === 5) return { label: '👑 L5 Apex', color: '#ffd700' };
  if (lvl === 4) return { label: '💎 L4 Elite', color: '#00ff88' };
  if (lvl === 3) return { label: '🥇 L3 Veteran', color: '#ffaa00' };
  if (lvl === 2) return { label: '🥈 L2 Contender', color: '#c084fc' };
  if (lvl === 1) return { label: '🥉 L1 Scout', color: '#38bdf8' };
  return { label: '⚪ Member', color: '#94a3b8' };
}

function getTierColor(tier) {
  const t = Number(tier || 1);
  if (t === 2) return 'var(--color-accent)';
  if (t === 3) return '#c084fc';
  if (t === 4) return 'var(--color-warning)';
  return 'var(--color-primary)';
}

function getTierRate(tier) {
  const t = Number(tier || 1);
  if (t === 2) return 5;
  if (t === 3) return 2;
  if (t === 4) return 1;
  return 10;
}

function cleanActionLabel(actionName, commVal) {
  if (actionName === 'Vault Yield' || actionName === 'Vault Harvest') return 'Staking Yield';
  if (!actionName || actionName === 'General' || actionName === 'General Activity' || actionName === 'Referral Commission') {
    if (commVal > 0 && commVal < 2.5) return 'Staking Yield';
    if (commVal >= 5.0) return 'Faucet Claim';
    return 'Activity Reward';
  }
  if (actionName === 'Faucet Claim' && commVal < 2.5) return 'Staking Yield';
  return String(actionName);
}

export function switchReferralLedgerTab(tab) {
  refLedgerTab = tab;
  const tabEarnings = document.getElementById('tab-ref-ledger-earnings');
  const tabNetwork = document.getElementById('tab-ref-ledger-network');
  const descEl = document.getElementById('ref-ledger-desc');

  if (tabEarnings && tabNetwork) {
    tabEarnings.classList.remove('active');
    tabNetwork.classList.remove('active');

    if (tab === 'earnings') {
      tabEarnings.classList.add('active');
      if (descEl) descEl.innerText = 'Live anonymized feed of commissions earned across your 4-tier network — referral usernames remain private.';
    } else {
      tabNetwork.classList.add('active');
      if (descEl) descEl.innerText = 'Highest-earning anonymous contributors across your 4-tier downline (usernames & wallets hidden).';
    }
  }

  renderReferralLedger();
}
window.switchReferralLedgerTab = switchReferralLedgerTab;

function applyAnalyticsToDom(analytics, activeSt) {
  const s = analytics?.summary || {};
  const tiers = Array.isArray(analytics?.tiers) ? analytics.tiers : [];
  const t1Act = analytics?.tier1_activity || {};

  // Update appState counters from authoritative server snapshot
  if (activeSt && activeSt.state) {
    activeSt.state.referralsCount = Number(s.total_network || 0);
    tiers.forEach(t => {
      if (t.tier === 1) activeSt.state.referralsL1 = Number(t.referrals_count || 0);
      if (t.tier === 2) activeSt.state.referralsL2 = Number(t.referrals_count || 0);
      if (t.tier === 3) activeSt.state.referralsL3 = Number(t.referrals_count || 0);
      if (t.tier === 4) activeSt.state.referralsL4 = Number(t.referrals_count || 0);
    });
    if (s.unclaimed_pgt !== undefined) activeSt.state.unclaimedReferralPgt = parseFloat(s.unclaimed_pgt || 0);
    if (s.lifetime_pgt !== undefined) activeSt.state.totalReferralCommission = parseFloat(s.lifetime_pgt || 0);
    if (s.unclaimed_pol !== undefined) activeSt.state.unclaimedReferralPol = parseFloat(s.unclaimed_pol || 0);
    if (s.lifetime_pol !== undefined) activeSt.state.totalReferralPol = parseFloat(s.lifetime_pol || 0);
  }

  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };

  setText('ref-stat-count', Number(s.total_network || 0).toLocaleString());
  setText('ref-stat-commission', `${Number(s.lifetime_pgt || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PGT`);
  setText('ref-stat-unclaimed', `${Number(s.unclaimed_pgt || 0).toFixed(2)} PGT`);
  setText('ref-stat-unclaimed-pol', `${Number(s.unclaimed_pol || 0).toFixed(4)} POL`);
  setText('ref-stat-total-pol', `${Number(s.lifetime_pol || 0).toFixed(4)} POL`);

  // 4-Tier strip counts + earned
  for (let i = 1; i <= 4; i++) {
    const tObj = tiers.find(t => Number(t.tier) === i) || {};
    setText(`ref-level-${i}-count`, Number(tObj.referrals_count || 0).toLocaleString());
    const earnedStr = `${Number(tObj.earned_pgt || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PGT`;
    setText(`ref-level-${i}-earned`, i === 1 && Number(tObj.earned_pol || 0) > 0 ? `${earnedStr} • ${Number(tObj.earned_pol).toFixed(4)} POL` : earnedStr);
  }

  // Tier 1 Weekly Activity counts + 7d earned
  const buckets = ['l0', 'recruit', 'l1', 'l2', 'l3', 'l4', 'l5'];
  buckets.forEach(key => {
    const b = t1Act[key] || { count: 0, earned_7d_pgt: 0 };
    setText(`ref-tier-${key}-count`, Number(b.count || 0).toLocaleString());
    const e7 = Number(b.earned_7d_pgt || 0);
    setText(`ref-tier-${key}-earned`, e7 > 0 ? `+${e7.toLocaleString(undefined, { maximumFractionDigits: 0 })} PGT (7d)` : '0 PGT');
  });

  renderReferralAnalytics(analytics);
}

export function renderReferralAnalytics(analytics) {
  if (!analytics) return;
  const s = analytics.summary || {};
  const tiers = Array.isArray(analytics.tiers) ? analytics.tiers : [];
  const sources = Array.isArray(analytics.sources_30d) ? analytics.sources_30d : [];

  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };

  setText('ref-kpi-network', `${Number(s.total_network || 0).toLocaleString()} Members`);
  setText('ref-kpi-network-sub', `+${Number(s.new_7d || 0)} this week • +${Number(s.new_30d || 0)} (30d)`);
  setText('ref-kpi-active', `${Number(s.active_7d || 0)} / ${Number(s.total_network || 0)}`);
  setText('ref-kpi-active-sub', `${Number(s.active_pct || 0)}% active this week`);
  setText('ref-kpi-earned7d', `+${Number(s.earned_7d_pgt || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PGT`);
  setText('ref-kpi-earned7d-sub', `+${Number(s.earned_7d_pol || 0).toFixed(4)} POL (7d)`);
  setText('ref-kpi-perks', `👑 ${Number(s.vip_count || 0)} VIPs`);
  setText('ref-kpi-perks-sub', `🎨 ${Number(s.nft_holders || 0)} NFT holders`);

  // 4-Tier Performance Table
  const tierBody = document.getElementById('ref-tier-breakdown-body');
  if (tierBody) {
    tierBody.innerHTML = tiers.map(t => {
      const color = getTierColor(t.tier);
      const share = Math.min(100, Math.max(0, Number(t.share_pct || 0)));
      const polLine = (Number(t.tier) === 1 && Number(t.earned_pol || 0) > 0)
        ? `<div style="font-size:0.68rem; color:#c084fc; font-weight:700;">+${Number(t.earned_pol).toFixed(4)} POL</div>`
        : '';
      return `
        <div class="ref-tier-row">
          <div>
            <span style="display:inline-block; font-size:0.72rem; font-weight:800; color:${color};">Tier ${t.tier} (${t.rate_pct}%)</span>
            <div style="font-size:0.68rem; color:var(--text-dim);">${Number(t.referrals_count || 0)} refs • ${Number(t.active_7d_count || 0)} active</div>
          </div>
          <div>
            <div class="ref-bar-track">
              <div class="ref-bar-fill" style="width:${share}%; background:${color};"></div>
            </div>
            <div style="display:flex; justify-content:space-between; font-size:0.66rem; color:var(--text-dim); margin-top:0.2rem;">
              <span>${share.toFixed(1)}% share</span>
              <span>Avg ${Number(t.avg_per_active_7d || 0).toFixed(1)}/wk</span>
            </div>
          </div>
          <div class="ref-tier-row-earn" style="text-align:right; white-space:nowrap;">
            <div style="font-size:0.84rem; font-weight:900; color:var(--color-success);">${Number(t.earned_pgt || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PGT</div>
            <div style="font-size:0.66rem; color:var(--text-dim);">7d: +${Number(t.earned_7d_pgt || 0).toLocaleString(undefined, { maximumFractionDigits: 1 })}</div>
            ${polLine}
          </div>
        </div>
      `;
    }).join('');
  }

  // Earnings by Source (30d)
  const srcBody = document.getElementById('ref-source-breakdown-body');
  if (srcBody) {
    const srcColors = {
      arcade: '#00f2fe',
      polyspace: '#c084fc',
      faucet: '#00ff88',
      staking: '#ffd700',
      other: '#94a3b8'
    };
    if (sources.length === 0 || sources.every(x => Number(x.earned_pgt || 0) <= 0)) {
      srcBody.innerHTML = `<div style="text-align:center; padding:0.9rem 0; color:var(--text-dim); font-size:0.8rem;">${cachedAnalyticsFallbackNote ? 'Deploy referral analytics SQL RPC to unlock 30-day source breakdowns.' : 'No commission activity recorded in the last 30 days.'}</div>`;
    } else {
      srcBody.innerHTML = sources.map(src => {
        const share = Math.min(100, Math.max(0, Number(src.share_pct || 0)));
        const col = srcColors[src.key] || '#38bdf8';
        return `
          <div class="ref-source-row">
            <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.76rem; gap:0.5rem;">
              <span style="color:#fff; font-weight:700;">${escapeHtml(src.icon || '✨')} ${escapeHtml(src.label || src.key)}</span>
              <span style="color:var(--text-muted); font-weight:700;">${Number(src.earned_pgt || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PGT <span style="color:${col};">(${share.toFixed(0)}%)</span></span>
            </div>
            <div class="ref-bar-track">
              <div class="ref-bar-fill" style="width:${share}%; background:${col};"></div>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  const velEl = document.getElementById('ref-velocity-footer');
  if (velEl) {
    velEl.innerHTML = `
      <div>Today (UTC): <strong>+${Number(s.earned_today_pgt || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PGT</strong></div>
      <div>30d Total: <strong>+${Number(s.earned_30d_pgt || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PGT</strong></div>
      <div>Avg / Active (7d): <strong>${Number(s.avg_per_active_7d || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PGT</strong></div>
      <div>Best Day (30d): <strong>+${Number(s.best_day_30d_pgt || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PGT</strong></div>
    `;
  }
}

export async function loadMyDownlineNetwork() {
  const activeSt = getAppState();
  if (!activeSt || !activeSt.state || !supabase) return;

  const playerId = activeSt.state.playerId ? activeSt.state.playerId.toLowerCase() : '';
  const walletAddr = activeSt.state.walletAddress ? activeSt.state.walletAddress.toLowerCase() : '';
  const linkedAddr = activeSt.state.linkedWalletAddress ? activeSt.state.linkedWalletAddress.toLowerCase() : '';
  const myAddrs = Array.from(new Set([playerId, walletAddr, linkedAddr].filter(Boolean)));
  if (myAddrs.length === 0) return;

  // 1. Primary path: privacy-first server RPC (never returns downline usernames/wallets/player_ids)
  try {
    const { data: rpcData, error: rpcErr } = await executeAuthenticatedRpc('get_my_referral_analytics', {
      p_player_id: playerId || walletAddr
    });

    if (!rpcErr && rpcData && rpcData.success) {
      cachedAnalyticsFallbackNote = false;
      cachedReferralAnalytics = rpcData;
      applyAnalyticsToDom(rpcData, activeSt);
      renderReferralLedger();
      return;
    }
    if (rpcErr) {
      console.warn('[loadMyDownlineNetwork] get_my_referral_analytics fallback:', rpcErr.message || rpcErr);
    }
  } catch (err) {
    console.warn('[loadMyDownlineNetwork] get_my_referral_analytics exception:', err);
  }

  // 2. Privacy-safe fallback (if RPC is not yet deployed): NEVER select or display downline usernames or balances
  try {
    cachedAnalyticsFallbackNote = true;
    const filters = [];
    myAddrs.forEach(addr => {
      filters.push(`referred_by_l1.ilike.${addr}`);
      filters.push(`referred_by_l2.ilike.${addr}`);
      filters.push(`referred_by_l3.ilike.${addr}`);
      filters.push(`referred_by_l4.ilike.${addr}`);
    });

    const [downlinesRes, userRes] = await Promise.all([
      supabase.from('users')
        .select('created_at, referred_by_l1, referred_by_l2, referred_by_l3, referred_by_l4, last_weekly_active_tier, weekly_active_tier, vip_until')
        .or(filters.join(',')),
      supabase.from('users')
        .select('referrals_list, unclaimed_referral_pgt, total_referral_commission, unclaimed_referral_pol, total_referral_pol')
        .or(`player_id.ilike.${playerId || walletAddr},linked_wallet_address.ilike.${linkedAddr || walletAddr}`)
        .order('created_at', { ascending: true })
        .limit(1)
    ]);

    const userData = (Array.isArray(userRes?.data) && userRes.data.length > 0) ? userRes.data[0] : null;
    if (userData?.referrals_list) activeSt.state.referralsList = userData.referrals_list;

    const isMyAddr = (addr) => addr && myAddrs.includes(String(addr).toLowerCase());
    const downlines = downlinesRes.data || [];
    const tierCounts = { 1: 0, 2: 0, 3: 0, 4: 0 };
    const tierActive = { 1: 0, 2: 0, 3: 0, 4: 0 };
    const tierNew7d = { 1: 0, 2: 0, 3: 0, 4: 0 };
    const t1Buckets = { l0: 0, recruit: 0, l1: 0, l2: 0, l3: 0, l4: 0, l5: 0 };
    const nowMs = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    let vipCount = 0;

    downlines.forEach(u => {
      let tier = 4;
      if (isMyAddr(u.referred_by_l1)) tier = 1;
      else if (isMyAddr(u.referred_by_l2)) tier = 2;
      else if (isMyAddr(u.referred_by_l3)) tier = 3;

      tierCounts[tier]++;
      const isRecent = u.created_at && (new Date(u.created_at).getTime() >= nowMs - sevenDaysMs);
      if (isRecent) tierNew7d[tier]++;
      const activeLvl = Math.max(parseInt(u.weekly_active_tier || 0, 10), parseInt(u.last_weekly_active_tier || 0, 10));
      if (activeLvl > 0 || isRecent) tierActive[tier]++;
      if (u.vip_until && new Date(u.vip_until).getTime() > nowMs) vipCount++;

      if (tier === 1) {
        if (isRecent) t1Buckets.recruit++;
        else if (activeLvl >= 1 && activeLvl <= 5) t1Buckets[`l${activeLvl}`]++;
        else t1Buckets.l0++;
      }
    });

    const rawFeed = Array.isArray(activeSt.state.referralsList) ? activeSt.state.referralsList : [];
    const tierEarned = { 1: 0, 2: 0, 3: 0, 4: 0 };
    let feedTotal = 0;
    const anonymizedFeed = rawFeed.map(item => {
      const tier = Math.min(4, Math.max(1, Number(item.level || 1)));
      const amt = parseFloat(item.commission || item.amount || 0);
      const isPol = String(item.currency || '').toUpperCase() === 'POL' || String(item.action || '').toUpperCase().includes('NFT');
      if (!isPol) {
        tierEarned[tier] += amt;
        feedTotal += amt;
      }
      return {
        tier,
        rate_pct: getTierRate(tier),
        activity_tier: 0,
        is_vip: false,
        is_recruit: false,
        action: cleanActionLabel(item.action, amt),
        amount: amt,
        currency: isPol ? 'POL' : 'PGT',
        created_at: item.created_at || item.time || null
      };
    });

    const totalNetwork = tierCounts[1] + tierCounts[2] + tierCounts[3] + tierCounts[4];
    const totalActive = tierActive[1] + tierActive[2] + tierActive[3] + tierActive[4];

    const fallbackAnalytics = {
      summary: {
        total_network: totalNetwork,
        active_7d: totalActive,
        active_pct: totalNetwork > 0 ? Math.round((totalActive / totalNetwork) * 100) : 0,
        new_7d: tierNew7d[1] + tierNew7d[2] + tierNew7d[3] + tierNew7d[4],
        new_30d: 0,
        vip_count: vipCount,
        nft_holders: 0,
        unclaimed_pgt: parseFloat(userData?.unclaimed_referral_pgt ?? activeSt.state.unclaimedReferralPgt ?? 0),
        lifetime_pgt: parseFloat(userData?.total_referral_commission ?? activeSt.state.totalReferralCommission ?? 0),
        earned_today_pgt: 0,
        earned_7d_pgt: feedTotal,
        earned_30d_pgt: feedTotal,
        best_day_30d_pgt: 0,
        avg_per_active_7d: totalActive > 0 ? (feedTotal / totalActive) : 0,
        unclaimed_pol: parseFloat(userData?.unclaimed_referral_pol ?? activeSt.state.unclaimedReferralPol ?? 0),
        lifetime_pol: parseFloat(userData?.total_referral_pol ?? activeSt.state.totalReferralPol ?? 0),
        earned_7d_pol: 0,
        earned_30d_pol: 0
      },
      tiers: [1, 2, 3, 4].map(t => ({
        tier: t,
        rate_pct: getTierRate(t),
        referrals_count: tierCounts[t],
        active_7d_count: tierActive[t],
        new_7d_count: tierNew7d[t],
        earned_pgt: tierEarned[t],
        earned_7d_pgt: tierEarned[t],
        earned_pol: t === 1 ? parseFloat(userData?.total_referral_pol ?? 0) : 0,
        share_pct: feedTotal > 0 ? (tierEarned[t] / feedTotal) * 100 : 0,
        avg_per_active_7d: tierActive[t] > 0 ? (tierEarned[t] / tierActive[t]) : 0
      })),
      tier1_activity: {
        l0: { count: t1Buckets.l0, earned_7d_pgt: 0 },
        recruit: { count: t1Buckets.recruit, earned_7d_pgt: 0 },
        l1: { count: t1Buckets.l1, earned_7d_pgt: 0 },
        l2: { count: t1Buckets.l2, earned_7d_pgt: 0 },
        l3: { count: t1Buckets.l3, earned_7d_pgt: 0 },
        l4: { count: t1Buckets.l4, earned_7d_pgt: 0 },
        l5: { count: t1Buckets.l5, earned_7d_pgt: 0 }
      },
      sources_30d: [],
      recent_feed: anonymizedFeed,
      top_performers: []
    };

    cachedReferralAnalytics = fallbackAnalytics;
    applyAnalyticsToDom(fallbackAnalytics, activeSt);
    renderReferralLedger();
  } catch (err) {
    console.error("Failed to load privacy-safe referral analytics:", err);
  }
}
window.loadMyDownlineNetwork = loadMyDownlineNetwork;

export function renderReferralLedger() {
  const container = document.getElementById('ref-downline-ledger');
  if (!container) return;

  const analytics = cachedReferralAnalytics;

  // 1. RECENT ANONYMIZED COMMISSIONS FEED (Default)
  if (refLedgerTab === 'earnings') {
    const feed = Array.isArray(analytics?.recent_feed) ? analytics.recent_feed : [];

    if (feed.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 2rem 1rem; color: var(--text-dim); font-size: 0.85rem;">
          <div style="font-size: 2rem; margin-bottom: 0.5rem; opacity: 0.6;">💸</div>
          <strong style="color: #fff; display: block; margin-bottom: 0.3rem;">No Commission Earnings Recorded Yet</strong>
          When players in your 4-tier downline claim the 24h Faucet, play Arcade games, or launch PolySpace fleets, anonymized commissions will stream here!
        </div>
      `;
      return;
    }

    container.innerHTML = feed.map(item => {
      const tier = Number(item.tier || 1);
      const ratePct = Number(item.rate_pct || getTierRate(tier));
      const tierColor = getTierColor(tier);
      const badge = getActivityBadgeMeta(item.activity_tier, item.is_recruit);
      const vipTag = item.is_vip
        ? `<span style="font-size:0.64rem; font-weight:800; padding:0.1rem 0.32rem; border-radius:4px; background:rgba(255,215,0,0.12); color:#ffd700; border:1px solid rgba(255,215,0,0.4);">👑 VIP</span>`
        : '';
      const commVal = parseFloat(item.amount || 0);
      const isPol = String(item.currency || '').toUpperCase() === 'POL';
      const currencyLabel = isPol ? 'POL' : 'PGT';
      const commColor = isPol ? '#c084fc' : 'var(--color-success)';
      const decimals = isPol ? 4 : 2;
      const actionLabel = cleanActionLabel(item.action, commVal);
      const timeStr = formatRelativeTime(item.created_at);

      return `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:0.65rem 0.85rem; background:rgba(255,255,255,0.02); border:1px solid var(--border-glass); border-radius:8px; margin-bottom:0.45rem; gap:0.75rem;">
          <div style="display:flex; align-items:center; gap:0.6rem; flex-wrap:wrap; min-width:0;">
            <span style="font-size:0.7rem; font-weight:800; padding:0.18rem 0.45rem; border-radius:4px; background:rgba(255,255,255,0.06); color:${tierColor}; border:1px solid ${tierColor}; white-space:nowrap;">
              Tier ${tier} (${ratePct}%)
            </span>
            <span style="font-size:0.68rem; font-weight:700; padding:0.14rem 0.4rem; border-radius:4px; background:rgba(255,255,255,0.04); color:${badge.color}; border:1px solid rgba(255,255,255,0.1); white-space:nowrap;">
              ${badge.label}
            </span>
            ${vipTag}
            <div style="min-width:0;">
              <strong style="color:#fff; font-size:0.84rem;">${escapeHtml(actionLabel)}</strong>
              <span style="font-size:0.7rem; color:var(--text-dim); margin-left:0.4rem;">• ${escapeHtml(timeStr)}</span>
            </div>
          </div>
          <div style="text-align:right; white-space:nowrap;">
            <div style="font-size:0.9rem; font-weight:900; color:${commColor};">+${commVal.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} ${currencyLabel}</div>
            <div style="font-size:0.66rem; color:var(--text-dim);">${isPol ? 'POL Store Commission' : 'Commission'}</div>
          </div>
        </div>
      `;
    }).join('');
    return;
  }

  // 2. ANONYMIZED TOP PERFORMERS VIEW
  const performers = Array.isArray(analytics?.top_performers) ? analytics.top_performers : [];
  if (performers.length === 0) {
    container.innerHTML = `<div style="text-align: center; padding: 1.5rem 0; color: var(--text-dim); font-size: 0.85rem;">${cachedAnalyticsFallbackNote ? 'Deploy the referral analytics SQL RPC to view anonymized Top Performers.' : 'No referral contributor stats recorded yet. Share your invite link above to grow your network!'}</div>`;
    return;
  }

  container.innerHTML = performers.map(p => {
    const rank = Number(p.rank || 1);
    const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
    const tier = Number(p.tier || 1);
    const tierColor = getTierColor(tier);
    const badge = getActivityBadgeMeta(p.activity_tier, p.is_recruit);
    const vipTag = p.is_vip
      ? `<span style="font-size:0.64rem; font-weight:800; padding:0.1rem 0.32rem; border-radius:4px; background:rgba(255,215,0,0.12); color:#ffd700; border:1px solid rgba(255,215,0,0.4);">👑 VIP</span>`
      : '';
    const lastActive = p.last_active_at ? formatRelativeTime(p.last_active_at) : 'Recently';
    const joinedDays = Number(p.days_since_join || 0);

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; padding:0.65rem 0.85rem; background:rgba(255,255,255,0.02); border:1px solid var(--border-glass); border-radius:8px; margin-bottom:0.45rem; gap:0.75rem;">
        <div style="display:flex; align-items:center; gap:0.6rem; flex-wrap:wrap; min-width:0;">
          <span style="font-size:0.95rem; font-weight:900; min-width:28px; text-align:center;">${medal}</span>
          <div>
            <div style="display:flex; align-items:center; gap:0.4rem; flex-wrap:wrap;">
              <strong style="color:#fff; font-size:0.84rem;">Anonymous Member #${rank}</strong>
              <span style="font-size:0.68rem; font-weight:800; padding:0.12rem 0.38rem; border-radius:4px; background:rgba(255,255,255,0.06); color:${tierColor}; border:1px solid ${tierColor};">Tier ${tier}</span>
              <span style="font-size:0.68rem; font-weight:700; padding:0.12rem 0.38rem; border-radius:4px; background:rgba(255,255,255,0.04); color:${badge.color}; border:1px solid rgba(255,255,255,0.1);">${badge.label}</span>
              ${vipTag}
            </div>
            <div style="font-size:0.7rem; color:var(--text-dim); margin-top:0.18rem;">
              Joined ${joinedDays}d ago • Active ${escapeHtml(lastActive)} • ${Number(p.events_count || 0)} commissions
            </div>
          </div>
        </div>
        <div style="text-align:right; white-space:nowrap;">
          <div style="font-size:0.9rem; font-weight:900; color:var(--color-success);">+${Number(p.earned_pgt || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PGT</div>
          <div style="font-size:0.66rem; color:var(--text-dim);">7d: +${Number(p.earned_7d_pgt || 0).toLocaleString(undefined, { maximumFractionDigits: 1 })} • ${Number(p.share_pct || 0).toFixed(1)}% share</div>
        </div>
      </div>
    `;
  }).join('');
}
window.renderReferralLedger = renderReferralLedger;

export let activeReferralLeaderboardMode = 'pgt'; // 'pgt' or 'pol'

let cachedRefLb = { pgt: null, pol: null };
let lastRefLbFetchTime = { pgt: 0, pol: 0 };
const REF_LB_CACHE_TTL_MS = 90 * 1000;

export function invalidateReferralsLeaderboardCache() {
  cachedRefLb = { pgt: null, pol: null };
  lastRefLbFetchTime = { pgt: 0, pol: 0 };
}
window.invalidateReferralsLeaderboardCache = invalidateReferralsLeaderboardCache;

export async function loadTopReferrersLeaderboard(mode = activeReferralLeaderboardMode, forceRefresh = false) {
  activeReferralLeaderboardMode = mode;
  const container = document.getElementById('leaderboard-ref-container');
  if (!container) return;

  const now = Date.now();
  if (!forceRefresh && cachedRefLb[mode] && (now - (lastRefLbFetchTime[mode] || 0) < REF_LB_CACHE_TTL_MS)) {
    renderTopReferrersRows(cachedRefLb[mode], mode, container);
    return;
  }

  container.innerHTML = '<div style="text-align:center; padding:1.5rem; color:var(--text-dim);">Loading top referrers...</div>';

  try {
    const sortCol = mode === 'pol' ? 'total_referral_pol' : 'total_referral_commission';
    const { data: users, error } = await supabase
      .from('users')
      .select('player_id, linked_wallet_address, username, total_referral_commission, total_referral_pol, referrals_count, is_banned')
      .gt(sortCol, 0)
      .or('is_banned.is.null,is_banned.eq.false')
      .order(sortCol, { ascending: false })
      .limit(10);

    if (error) throw error;

    cachedRefLb[mode] = users || [];
    lastRefLbFetchTime[mode] = Date.now();
    renderTopReferrersRows(cachedRefLb[mode], mode, container);
  } catch (err) {
    console.error("Failed to load top referrers leaderboard:", err);
    container.innerHTML = '<div style="text-align:center; padding:1.5rem; color:var(--color-danger);">Failed to load leaderboard.</div>';
  }
}

function renderTopReferrersRows(users, mode, container) {
  if (!users || users.length === 0) {
    container.innerHTML = `<div style="text-align:center; padding:1.5rem; color:var(--text-dim);">No ${mode.toUpperCase()} referral earners recorded yet. Be the first!</div>`;
    return;
  }

  let html = '';
  users.forEach((u, idx) => {
    const rank = idx + 1;
    const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
    const isInternal = (addr) => !addr || addr.toLowerCase().startsWith('0xpgt') || addr.toLowerCase().startsWith('0xg');
    const w = u.linked_wallet_address || u.player_id || u.wallet_address || '';
    const name = u.username || (!isInternal(w) && w.length >= 42 ? `${w.substring(0,6)}...${w.substring(w.length - 4)}` : `Player_${w.length >= 4 ? w.substring(w.length - 4) : rank}`);
    const val = mode === 'pol' 
      ? `${parseFloat(u.total_referral_pol || 0).toFixed(4)} POL`
      : `${parseFloat(u.total_referral_commission || 0).toFixed(2)} PGT`;

    html += `
      <div style="display:flex; justify-content:space-between; align-items:center; padding:0.6rem 0.75rem; background:rgba(0,0,0,0.2); border:1px solid var(--border-glass); border-radius:6px; margin-bottom:0.4rem;">
        <div style="display:flex; align-items:center; gap:0.5rem;">
          <span style="font-weight:800; font-size:0.9rem; min-width:24px;">${medal}</span>
          <span style="font-size:0.85rem; font-weight:700; color:#fff; cursor:pointer; text-decoration:underline; text-decoration-color:rgba(0,240,255,0.3);" onclick="openPublicProfile('${encodeURIComponent(w)}')" title="Click to view public profile">${escapeHtml(name)}</span>
        </div>
        <div style="text-align:right;">
          <div style="font-size:0.85rem; font-weight:800; color:${mode==='pol'?'var(--color-primary)':'var(--color-accent)'};">${val}</div>
          <div style="font-size:0.7rem; color:var(--text-muted);">${u.referrals_count || 0} Downlines</div>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}
window.loadTopReferrersLeaderboard = loadTopReferrersLeaderboard;


export function switchReferralLeaderboardTab(mode) {
  const pgtBtn = document.getElementById('btn-ref-tab-pgt');
  const polBtn = document.getElementById('btn-ref-tab-pol');
  if (mode === 'pol') {
    if (pgtBtn) pgtBtn.classList.remove('active');
    if (polBtn) polBtn.classList.add('active');
  } else {
    if (pgtBtn) pgtBtn.classList.add('active');
    if (polBtn) polBtn.classList.remove('active');
  }
  loadTopReferrersLeaderboard(mode);
}
window.switchReferralLeaderboardTab = switchReferralLeaderboardTab;
