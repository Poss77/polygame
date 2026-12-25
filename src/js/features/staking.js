import { TOKEN_CONTRACT_ADDRESS, TOKEN_1FLR_CONTRACT_ADDRESS, web3Provider, realSigner, setRealSigner, setWeb3Provider, VAULT_RECEIVER_ADDRESS, BURN_RECEIVER_ADDRESS, supabase } from '../core/config.js';
import { sfx } from '../core/audio.js';
import { getSecureNow } from './faucet.js';
import { cyb53, CHECKSUM_SALT } from '../utils/crypto.js';
import { appState } from '../core/state.js';
import { triggerToast } from '../core/ui.js';
import { executeAuthenticatedRpc, ensureValidSupabaseSession } from '../core/auth-web3.js';

// --- Staking Yield Accumulation Cycle ---

export let yieldInterval = null;
export let activeStakingPool = 'pgt';
export let activeStakingTier = 'day';

export function getStakingWalletAddress() {
  if (!appState || !appState.state) return '';
  const pid = appState.state.playerId || appState.state.walletAddress || '';
  const linked = appState.state.linkedWalletAddress || '';
  const isInternal = (addr) => addr && (addr.startsWith('0xpgt') || addr.startsWith('0xg'));
  
  if (pid && isInternal(pid)) {
    return pid.toLowerCase();
  }
  if (linked && isInternal(linked)) {
    return linked.toLowerCase();
  }
  return (pid || linked || '').toLowerCase();
}
window.getStakingWalletAddress = getStakingWalletAddress;

export function initStakingCycle() {
  if (yieldInterval) clearInterval(yieldInterval);
  
  yieldInterval = setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) return;
    if (typeof window !== 'undefined' && typeof window.isAnyArcadeGamePlaying === 'function' && window.isAnyArcadeGamePlaying()) return;

    // Only accrue & repaint Staking UI DOM elements when staking view is actually visible
    const stakingView = document.getElementById('view-staking');
    const isStakingViewActive = stakingView && stakingView.classList.contains('active');
    if (!isStakingViewActive) return;

    const secondsInYear = 365 * 24 * 3600;
    const list = appState.state.stakes || [];
    if (list.length > 0) {
      const now = getSecureNow();
      list.forEach(stake => {
        const lastTime = stake.lastHarvest || stake.stakedAt || now;
        const isFlexibleDay = (stake.tier || 'day').toLowerCase() === 'day';
        const effectiveEnd = (!isFlexibleDay && stake.lockUntil) ? Math.min(now, stake.lockUntil) : now;
        const secondsPassed = Math.max(0, (effectiveEnd - lastTime) / 1000);
        stake.interest = stake.amount * (stake.apy / 100) * (secondsPassed / secondsInYear);
      });
    }

    // Sync total unclaimed interest in UI
    let activeInterest = 0;
    list.forEach(stake => {
      if (stake.pool === activeStakingPool) {
        activeInterest += stake.interest;
      }
    });
    
    const yieldLabel = document.getElementById('staking-live-yield');
    if (yieldLabel) {
      yieldLabel.innerText = parseFloat(activeInterest || 0).toFixed(6);
    }

    // Sync lock status countdown & active positions list
    updateStakingLockCountdownUI();
    if (typeof renderStakingLedger === 'function') {
      renderStakingLedger();
    }
  }, 1000);
}

// Pool switching tab triggers
export function switchStakingPool(pool) {
  activeStakingPool = pool;
  
  const btnPgt = document.getElementById('btn-staking-pool-pgt');
  const btn1flr = document.getElementById('btn-staking-pool-1flr');
  const hubTitle = document.getElementById('staking-hub-title');
  const inputAmt = document.getElementById('staking-input-amount');
  
  if (!btnPgt || !btn1flr) return;
  
  if (pool === 'pgt') {
    btnPgt.classList.add('active');
    btn1flr.classList.remove('active');
    if (hubTitle) hubTitle.innerText = "⚡ PGT Staking Vault";
  } else {
    btnPgt.classList.add('active'); // keep tab background classes consistent
    btnPgt.classList.remove('active');
    btn1flr.classList.add('active');
    if (hubTitle) hubTitle.innerText = "🔥 1FLR Staking Vault";
  }
  
  // Re-adjust selector visual states
  document.getElementById('btn-staking-pool-pgt').className = `games-tab ${pool === 'pgt' ? 'active' : ''}`;
  document.getElementById('btn-staking-pool-1flr').className = `games-tab ${pool === '1flr' ? 'active' : ''}`;

  if (inputAmt) inputAmt.value = '';
  
  calculateStakingReward();
  appState.syncUI();
}
window.switchStakingPool = switchStakingPool;

// Tier duration triggers
export function selectStakingTier(tier) {
  activeStakingTier = tier;
  
  const btnDay = document.getElementById('btn-stake-tier-day');
  const btnMonth = document.getElementById('btn-stake-tier-month');
  const btnYear = document.getElementById('btn-stake-tier-year');
  
  if (!btnDay || !btnMonth || !btnYear) return;
  
  btnDay.classList.remove('active');
  btnMonth.classList.remove('active');
  btnYear.classList.remove('active');
  
  if (tier === 'day') btnDay.classList.add('active');
  else if (tier === 'month') btnMonth.classList.add('active');
  else if (tier === 'year') btnYear.classList.add('active');
  
  calculateStakingReward();
}
window.selectStakingTier = selectStakingTier;

// Lock status timers updater
export function updateStakingLockCountdownUI() {
  const lockBox = document.getElementById('staking-lock-status-box');
  const countdownLabel = document.getElementById('staking-lock-countdown');
  if (!lockBox || !countdownLabel) return;
  
  const targetState = (typeof appState !== 'undefined' && appState && appState.state) ? appState : (typeof window !== 'undefined' && window.appState ? window.appState : null);
  if (!targetState || !targetState.state) return;

  const pool = 'pgt';
  const lockUntil = targetState.state.stakingLockUntilPgt;
  const stakedAmt = targetState.state.stakedBalancePgt;
  
  if (stakedAmt > 0 && lockUntil) {
    const diff = lockUntil - getSecureNow();
    if (diff > 0) {
      lockBox.style.display = 'block';
      
      const days = Math.floor(diff / (86400 * 1000));
      const hrs = Math.floor((diff % (86400 * 1000)) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      countdownLabel.innerText = days > 0 ? `${days}d ${hrs}h ${mins}m ${secs}s` : `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    } else {
      lockBox.style.display = 'block';
      countdownLabel.innerText = "UNLOCKED (Expired)";
      countdownLabel.style.color = "var(--color-accent)";
    }
  } else {
    lockBox.style.display = 'none';
  }
}

export function renderStakingLedger() {
  const body = document.getElementById('staking-ledger-body');
  const countLabel = document.getElementById('staking-active-count');
  if (!body) return;

  const targetState = (typeof appState !== 'undefined' && appState && appState.state) ? appState : (typeof window !== 'undefined' && window.appState ? window.appState : null);
  if (!targetState || !targetState.state) return;

  const stakes = (targetState.state.stakes || []).filter(s => (s.pool || 'pgt').toLowerCase() === activeStakingPool);
  if (countLabel) countLabel.innerText = stakes.length;

  if (stakes.length === 0) {
    body.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 1.5rem; color: var(--text-dim);">No active stakes found. Select pool and deposit above!</td>
      </tr>
    `;
    return;
  }

  body.innerHTML = '';
  const now = getSecureNow();

  stakes.forEach(stake => {
    const isPgt = stake.pool === 'pgt';
    const symbol = isPgt ? 'PGT' : '1FLR';
    const icon = isPgt ? '⚡' : '🔥';
    
    const isFlexibleDay = (stake.tier || 'day').toLowerCase() === 'day';
    // Calculate time remaining
    const diff = stake.lockUntil - now;
    let timeStr = '';
    
    if (diff <= 0) {
      timeStr = isFlexibleDay
        ? '<span class="status-badge success" style="color:var(--color-primary); font-weight:700;">Unlocked • Earning</span>'
        : '<span class="status-badge success" style="color:var(--color-primary); font-weight:700;">Unlocked</span>';
    } else {
      const days = Math.floor(diff / (86400 * 1000));
      const hrs = Math.floor((diff % (86400 * 1000)) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      timeStr = days > 0 ? `🔒 ${days}d ${hrs}h ${mins}m ${secs}s` : `🔒 ${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    const row = document.createElement('tr');
    row.style.borderBottom = '1px solid var(--border-glass)';
    row.innerHTML = `
      <td style="padding: 0.75rem 0.5rem; font-weight: 700;">${icon} ${symbol}</td>
      <td style="padding: 0.75rem 0.5rem;">${parseFloat(stake.amount || 0).toFixed(2)} ${symbol}</td>
      <td style="padding: 0.75rem 0.5rem; color: var(--color-accent); font-weight: 700;">${parseFloat(stake.apy || 0).toFixed(2)}%</td>
      <td style="padding: 0.75rem 0.5rem;">${timeStr}</td>
      <td style="padding: 0.75rem 0.5rem; color: var(--color-primary); font-weight: 700;">${parseFloat(stake.interest || 0).toFixed(6)} ${symbol}</td>
      <td style="padding: 0.75rem 0.5rem; text-align: right; white-space: nowrap;">
        <button class="btn-primary" style="padding: 0.25rem 0.5rem; font-size: 0.75rem; margin-right: 0.25rem; background: var(--color-primary); color: black; border: none; cursor: pointer;" onclick="harvestIndividualStake('${stake.id}')" ${stake.interest < 0.0001 ? 'disabled style="opacity:0.4; cursor:not-allowed;"' : ''}>Harvest</button>
        ${(diff <= 0 && !isFlexibleDay) ? `<button class="btn-primary" style="padding: 0.25rem 0.5rem; font-size: 0.75rem; margin-right: 0.25rem; background: linear-gradient(135deg, #00ff88, #00f0ff); color: #000; font-weight: 800; border: none; cursor: pointer;" onclick="restakePosition('${stake.id}')" title="Restake with the same duration (${(stake.tier || 'day').toUpperCase()})">🔄 Restake</button>` : ''}
        <button class="btn-secondary" style="padding: 0.25rem 0.5rem; font-size: 0.75rem; border: 1px solid var(--border-glass); cursor: pointer;" onclick="unstakeIndividualPosition('${stake.id}')">Unstake</button>
      </td>
    `;
    body.appendChild(row);
  });
}
window.renderStakingLedger = renderStakingLedger;

const processingHarvestIds = new Set();

export async function harvestIndividualStake(id) {
  if (processingHarvestIds.has(id)) {
    console.warn(`[Staking] Re-entrancy blocked for harvest ID: ${id}`);
    return;
  }

  const stakes = appState.state.stakes || [];
  const stake = stakes.find(s => s.id == id);
  if (!stake) return;

  const interest = stake.interest || 0;
  if (interest <= 0.0001) {
    triggerToast("No substantial yield accumulated yet", "error");
    return;
  }

  processingHarvestIds.add(id);
  const btnEl = document.querySelector(`button[onclick*="${id}"]`);
  let origText = '';
  if (btnEl) {
    btnEl.disabled = true;
    btnEl.style.opacity = '0.5';
    origText = btnEl.innerText;
    btnEl.innerText = '...';
  }

  try {

  // 1. Web3 Connected Mode
  if (appState.state.walletConnected && supabase && typeof id === 'string' && id.includes('-')) {
    try {
      let { data: res, error } = await executeAuthenticatedRpc('harvest_yield', {
        p_wallet: getStakingWalletAddress(),
        p_stake_id: id
      });
      
      if (Array.isArray(res)) res = res[0];
      if (res && res.success) {
        const updates = { stakes: [...stakes] };
        const targetStake = updates.stakes.find(s => s.id == id);
        if (targetStake) {
          targetStake.interest = 0.0;
          targetStake.lastHarvest = Date.now();
        }

        updates.balancePgt = (appState.state.balancePgt || 0) + res.yield;
        updates.totalStakingYield = (appState.state.totalStakingYield || 0) + res.yield;
        appState.update(updates);
        sfx.playSuccess();
        triggerToast(`Harvested +${res.yield.toFixed(4)} ${stake.pool.toUpperCase()} rewards!`, 'success');
        appState.addActivity('You', `harvested stake position yield`, `+${res.yield.toFixed(2)} ${stake.pool.toUpperCase()}`);
        return;
      }
    } catch(err) {
      console.warn("DB harvest RPC failed, using local fallback...", err);
    }
  }

  // 2. Local Fallback / Guest Mode Harvest
  const harvestedYield = interest;
  const updates = { stakes: [...stakes] };
  const targetStake = updates.stakes.find(s => s.id == id);
  if (targetStake) {
    targetStake.interest = 0.0;
    targetStake.lastHarvest = Date.now();
  }

  updates.balancePgt = (appState.state.balancePgt || 0) + harvestedYield;
  updates.totalStakingYield = (appState.state.totalStakingYield || 0) + harvestedYield;
  appState.update(updates);
  sfx.playSuccess();
  triggerToast(`Harvested +${harvestedYield.toFixed(4)} ${stake.pool.toUpperCase()} rewards!`, 'success');
  appState.addActivity('You', `harvested stake position yield`, `+${harvestedYield.toFixed(2)} ${stake.pool.toUpperCase()}`);
  } catch (err) {
    console.error("Harvest failed:", err);
    triggerToast("Harvest error: " + (err.message || err), "error");
  } finally {
    processingHarvestIds.delete(id);
    if (btnEl) {
      btnEl.disabled = false;
      btnEl.style.opacity = '1';
      btnEl.innerText = origText || 'Harvest';
    }
  }
}
window.harvestIndividualStake = harvestIndividualStake;

export async function unstakeIndividualPosition(id) {
  if (!appState.isPlayerConnected() || !supabase) return;
  if (processingHarvestIds.has(id)) {
    triggerToast("Unstake already in progress...", "info");
    return;
  }
  const stakes = appState.state.stakes || [];
  const stake = stakes.find(s => s.id === id);
  if (!stake) return;

  const now = getSecureNow();
  if (stake.lockUntil && now < stake.lockUntil) {
    const diff = stake.lockUntil - now;
    const mins = Math.ceil(diff / 60000);
    triggerToast(`Stake is locked! Try again in ${mins} minute(s) or use Fast Forward.`, "error");
    sfx.playError();
    return;
  }

  processingHarvestIds.add(id);
  try {
    let { data: res, error } = await executeAuthenticatedRpc('unstake_position', {
      p_wallet: getStakingWalletAddress(),
      p_stake_id: id
    });
    
    if (Array.isArray(res)) res = res[0];
    if (res && res.success) {
      const updates = { stakes: stakes.filter(s => s.id !== id) };
      updates.balancePgt = (appState.state.balancePgt || 0) + res.payback;
      updates.totalStakingYield = (appState.state.totalStakingYield || 0) + res.yield;
      appState.update(updates);
      sfx.playError();
      triggerToast(`Unstaked position & yields! (+${res.payback.toFixed(2)} ${stake.pool.toUpperCase()})`, 'success');
      appState.addActivity('You', `withdrew staked ${stake.pool.toUpperCase()} position`, `+${res.payback.toFixed(2)} ${stake.pool.toUpperCase()}`);
    } else {
      triggerToast(error ? error.message : res.error, "error");
    }
  } catch (err) {
    console.error(err);
  } finally {
    processingHarvestIds.delete(id);
  }
}
window.unstakeIndividualPosition = unstakeIndividualPosition;

export async function restakePosition(id) {
  if (processingHarvestIds.has(id)) {
    triggerToast("Transaction already in progress...", "info");
    return;
  }

  const stakes = appState.state.stakes || [];
  const idx = stakes.findIndex(s => s.id === id);
  if (idx === -1) return;

  const stake = stakes[idx];
  const now = getSecureNow();
  if (now < stake.lockUntil) {
    triggerToast("Stake position is still locked!", "warning");
    return;
  }

  processingHarvestIds.add(id);
  try {
    if (appState.isPlayerConnected() && supabase) {
      let { data: res, error } = await executeAuthenticatedRpc('restake_position', {
        p_wallet: getStakingWalletAddress(),
        p_stake_id: id
      });

      if (error || !res || !res.success) {
        triggerToast(res?.error || error?.message || "Restake failed", "error");
        return;
      }

      stake.apy = parseFloat(res.apy || stake.apy);
      stake.stakedAt = res.staked_at ? new Date(res.staked_at).getTime() : Date.now();
      stake.lockUntil = res.lock_until ? new Date(res.lock_until).getTime() : (Date.now() + 86400000);
      stake.lastHarvest = stake.stakedAt;
      stake.interest = 0;

      const yieldAmt = parseFloat(res.yield || 0);
      const updates = { stakes };
      if (yieldAmt > 0) {
        updates.balancePgt = res.new_balance !== undefined ? parseFloat(res.new_balance) : ((appState.state.balancePgt || 0) + yieldAmt);
        updates.totalStakingYield = (appState.state.totalStakingYield || 0) + yieldAmt;
      }
      appState.update(updates);
      appState.save(true);
      if (sfx && sfx.playSuccess) sfx.playSuccess();
      const yieldMsg = yieldAmt > 0 ? ` (+${yieldAmt.toFixed(4)} PGT yield harvested)` : '';
      triggerToast(`🔄 Restaked ${parseFloat(stake.amount || 0).toFixed(2)} PGT for ${(stake.tier || 'day').toUpperCase()} @ ${stake.apy.toFixed(2)}% APY${yieldMsg}!`, 'success');
      appState.addActivity('You', `restaked ${parseFloat(stake.amount || 0).toFixed(2)} PGT (${stake.tier || 'day'})`, `${stake.apy.toFixed(2)}% APY`);
      renderStakingLedger();
      return;
    }

    // Local Guest Mode Fallback
    const tier = (stake.tier || 'day').toLowerCase();
    const durMs = tier === 'year' ? 365 * 86400000 : (tier === 'month' ? 30 * 86400000 : 86400000);
    const interest = parseFloat(stake.interest || 0);
    stake.stakedAt = now;
    stake.lockUntil = now + durMs;
    stake.lastHarvest = now;
    stake.interest = 0;
    const updates = { stakes };
    if (interest > 0) {
      updates.balancePgt = (appState.state.balancePgt || 0) + interest;
      updates.totalStakingYield = (appState.state.totalStakingYield || 0) + interest;
    }
    appState.update(updates);
    appState.save(true);
    if (sfx && sfx.playSuccess) sfx.playSuccess();
    triggerToast(`🔄 Restaked ${parseFloat(stake.amount || 0).toFixed(2)} PGT (${tier.toUpperCase()})!`, 'success');
    renderStakingLedger();
  } catch (err) {
    console.error("restakePosition exception:", err);
    triggerToast("Network error during restake", "error");
  } finally {
    processingHarvestIds.delete(id);
  }
}
window.restakePosition = restakePosition;

// Fast forward simulator
export async function fastForwardStakingLock() {
  if (!appState.isPlayerConnected() || !supabase) return;
  const pool = activeStakingPool;
  
  try {
    let { data: res } = await executeAuthenticatedRpc('fast_forward_staking_locks', {
      p_wallet: getStakingWalletAddress(),
      p_pool: pool
    });
    
    if (Array.isArray(res)) res = res[0];
    if (res && res.success) {
      const now = getSecureNow();
      const stakes = appState.state.stakes || [];
      const updates = {
        stakes: stakes.map(s => {
          if (s.pool === pool) return { ...s, lockUntil: now + 60000 };
          return s;
        })
      };
      appState.update(updates);
      sfx.playSuccess();
      triggerToast(`All active ${pool.toUpperCase()} positions fast-forwarded! Expiry in 60s.`, "success");
    }
  } catch(err) {
    console.error(err);
  }
}
window.fastForwardStakingLock = fastForwardStakingLock;

// Staking Deposit Actions
const btnDeposit = document.getElementById('btn-staking-deposit');
if (btnDeposit) {
  btnDeposit.addEventListener('click', async () => {
    if (btnDeposit.disabled) return;
    const inputAmt = document.getElementById('staking-input-amount');
    if (!inputAmt || !appState.isPlayerConnected() || !supabase) {
      triggerToast("Wallet not connected", "error");
      return;
    }
    
    const amt = parseFloat(inputAmt.value) || 0;
    if (amt <= 0) {
      triggerToast("Enter a valid amount to stake", "error");
      return;
    }

    const stakes = appState.state.stakes || [];
    if (stakes.length >= 25) {
      triggerToast("Maximum limit of 25 active stakes reached!", "error");
      return;
    }

    const pool = 'pgt';
    const balance = appState.state.balancePgt || 0;
    
    if (balance < amt) {
      triggerToast(`Insufficient PGT token balance`, "error");
      return;
    }

    btnDeposit.disabled = true;
    const origText = btnDeposit.innerText;
    btnDeposit.innerText = 'Staking...';

    const multis = appState.getMultipliers();
    const baseApy = activeStakingTier === 'day' ? 1.0 : (activeStakingTier === 'month' ? 2.0 : 3.0);
    const vipLevel = typeof appState.getVipLevel === 'function' ? appState.getVipLevel() : 2;
    const vipStakingMult = (multis.vipStakingBoost !== undefined) ? multis.vipStakingBoost : (appState.isVipActive() ? (vipLevel >= 2 ? 2.0 : 1.25) : 1.0);
    let finalApy = baseApy * multis.nftStakingBoost * (multis.ambassadorStakingBoost || 1.0) * vipStakingMult;

    let durationMs = 86400 * 1000;
    if (activeStakingTier === 'month') durationMs = 30 * 86400 * 1000;
    else if (activeStakingTier === 'year') durationMs = 365 * 86400 * 1000;

    try {
      let { data: res, error } = await executeAuthenticatedRpc('deposit_stake', {
        p_wallet: getStakingWalletAddress(),
        p_pool: pool,
        p_amount: amt,
        p_tier: activeStakingTier,
        p_apy: finalApy,
        p_duration_ms: durationMs
      });

      if (Array.isArray(res)) res = res[0];
      if (res && res.success) {
        const now = getSecureNow();
        const serverApy = (res.apy !== undefined && res.apy !== null) ? parseFloat(res.apy) : finalApy;
        const newStake = {
          id: res.stake_id,
          pool: pool,
          amount: amt,
          tier: activeStakingTier,
          apy: serverApy,
          stakedAt: now,
          lockUntil: now + durationMs,
          lastHarvest: now,
          interest: 0.0
        };

        const currentStakes = appState.state.stakes || [];
        const updates = { stakes: [...currentStakes, newStake] };
        updates.balancePgt = Math.max(0, (appState.state.balancePgt || 0) - amt);
        updates.stakedBalancePgt = (appState.state.stakedBalancePgt || 0) + amt;

        const finalStakes = (res.stakes && Array.isArray(res.stakes) && res.stakes.length > 0) ? res.stakes : [...currentStakes, newStake];
        updates.stakes = finalStakes;

        appState.addActivity('You', `staked ${pool.toUpperCase()} tokens in Vault (${activeStakingTier})`, `-${amt.toFixed(2)} ${pool.toUpperCase()}`);
        appState.update(updates);

        if (typeof renderStakingLedger === 'function') {
          renderStakingLedger();
        }
        updateStakingLockCountdownUI();

        inputAmt.value = '';
        sfx.playSuccess();
        triggerToast(`🎉 Staking Confirmed! Locked +${amt.toFixed(2)} ${pool.toUpperCase()} in Vault (${activeStakingTier})!`, 'success');
      } else {
        triggerToast(error ? error.message : (res ? res.error : "Deposit failed"), "error");
      }
    } catch (err) {
      console.error(err);
    } finally {
      btnDeposit.disabled = false;
      btnDeposit.innerText = origText;
    }
  });
}

export async function harvestAllYield() {
  const btnHarvest = document.getElementById('btn-staking-harvest');
  if (btnHarvest && btnHarvest.disabled) return;
  
  const origText = btnHarvest ? btnHarvest.innerText : 'Harvest Yield';
  if (btnHarvest) {
    btnHarvest.disabled = true;
    btnHarvest.innerText = 'Harvesting...';
  }

  try {
    const allStakes = appState.state.stakes || [];
    const stakes = allStakes.filter(s => (s.pool || 'pgt').toLowerCase() === 'pgt');
    if (stakes.length === 0) {
      triggerToast("No active PGT stakes to harvest", "error");
      return;
    }

    // Calculate real-time pending yield across all positions
    const nowMs = Date.now();
    let totalPending = 0;
    stakes.forEach(s => {
      const lastH = s.lastHarvest || s.stakedAt || s.createdAt || nowMs;
      const isFlexibleDay = (s.tier || 'day').toLowerCase() === 'day';
      const effectiveEnd = (!isFlexibleDay && s.lockUntil) ? Math.min(nowMs, s.lockUntil) : nowMs;
      const elapsedSec = Math.max(0, (effectiveEnd - lastH) / 1000);
      const apy = s.apy || 1.0;
      const amount = parseFloat(s.amount || 0);
      const calcYield = (amount * (apy / 100.0) * (elapsedSec / 31536000.0));
      totalPending += Math.max(calcYield, parseFloat(s.interest || 0));
    });

    if (totalPending <= 0.000001) {
      triggerToast("No substantial yield accumulated yet", "error");
      return;
    }

    // 1. Web3 Connected Mode via Supabase RPC
    if (appState.isPlayerConnected() && supabase) {
      try {
        let { data: res, error } = await executeAuthenticatedRpc('harvest_all_yield', {
          p_wallet: getStakingWalletAddress(),
          p_pool: 'pgt'
        });
        
        if (Array.isArray(res)) res = res[0];
        if (res && res.success && (res.total_yield > 0 || res.yield > 0)) {
          const harvestedAmt = parseFloat(res.total_yield || res.yield || 0);
          const updates = {
            stakes: allStakes.map(s => (s.pool || 'pgt').toLowerCase() === 'pgt' ? { ...s, interest: 0.0, lastHarvest: nowMs } : s)
          };

          updates.balancePgt = (appState.state.balancePgt || 0) + harvestedAmt;
          updates.totalStakingYield = (appState.state.totalStakingYield || 0) + harvestedAmt;

          appState.addActivity('You', `harvested all staking yield`, `+${harvestedAmt.toFixed(2)} PGT`);
          appState.update(updates);
          renderStakingLedger();

          sfx.playSuccess();
          triggerToast(`Harvested +${harvestedAmt.toFixed(4)} PGT rewards from all positions!`, 'success');
          return;
        }
      } catch (err) {
        console.warn("DB harvest_all_yield RPC error, using local fallback...", err);
      }
    }

    // 2. Fallback / Local Mode Harvest All
    const updates = {
      stakes: allStakes.map(s => (s.pool || 'pgt').toLowerCase() === 'pgt' ? { ...s, interest: 0.0, lastHarvest: nowMs } : s)
    };
    updates.balancePgt = (appState.state.balancePgt || 0) + totalPending;
    updates.totalStakingYield = (appState.state.totalStakingYield || 0) + totalPending;
    
    appState.addActivity('You', `harvested all staking yield`, `+${totalPending.toFixed(2)} PGT`);
    appState.update(updates);
    renderStakingLedger();

    sfx.playSuccess();
    triggerToast(`Harvested +${totalPending.toFixed(4)} PGT rewards from all positions!`, 'success');

  } catch (err) {
    console.error("Harvest all error:", err);
    triggerToast("Harvest failed: " + (err.message || err), "error");
  } finally {
    if (btnHarvest) {
      btnHarvest.disabled = false;
      btnHarvest.innerText = origText;
    }
  }
}
window.harvestAllYield = harvestAllYield;

const btnHarvest = document.getElementById('btn-staking-harvest');
if (btnHarvest) {
  btnHarvest.addEventListener('click', harvestAllYield);
}

let _isUnstakingAll = false;
export async function unstakeAllPositions(targetPool = null) {
  if (_isUnstakingAll) return { success: false, error: 'Unstake already in progress' };
  const pool = targetPool || activeStakingPool;
  const isPgt = pool === 'pgt';
  if (!appState.isPlayerConnected() || !supabase) return { success: false, error: 'Wallet not connected' };

  _isUnstakingAll = true;
  try {
    let res = null;
    let error = null;

    const rpcRes = await executeAuthenticatedRpc('unstake_all', {
      p_wallet: getStakingWalletAddress(),
      p_pool: pool
    });

    if (rpcRes.error && rpcRes.error.message && rpcRes.error.message.includes('function public.unstake_all')) {
      const fallbackRes = await executeAuthenticatedRpc('unstake_all_matured', {
        p_wallet: getStakingWalletAddress(),
        p_pool: pool
      });
      res = fallbackRes.data;
      error = fallbackRes.error;
    } else {
      res = rpcRes.data;
      error = rpcRes.error;
    }

    if (Array.isArray(res)) res = res[0];
    const unstakedCount = (res && res.success) ? (res.count || res.unstaked_count || 0) : 0;

    if (res && res.success && unstakedCount > 0) {
      const now = getSecureNow();
      const stakes = appState.state.stakes || [];
      // Only remove stakes that had NO TIME LEFT
      const maturedPoolStakes = stakes.filter(s => s.pool === pool && (!s.lockUntil || now >= s.lockUntil));
      const unstakedAmountSum = maturedPoolStakes.reduce((acc, s) => acc + (s.amount || 0), 0);
      const yieldPortion = Math.max(0, (res.payback || res.total_payout || 0) - unstakedAmountSum);

      const updates = {
        stakes: stakes.filter(s => s.pool !== pool || (s.lockUntil && now < s.lockUntil))
      };

      const payout = parseFloat(res.payback || res.total_payout || 0);

      updates.balancePgt = (appState.state.balancePgt || 0) + payout;
      updates.stakedBalancePgt = Math.max(0, (appState.state.stakedBalancePgt || 0) - unstakedAmountSum);
      if (yieldPortion > 0) {
        updates.totalStakingYield = (appState.state.totalStakingYield || 0) + yieldPortion;
      }

      appState.addActivity('You', `unstaked matured ${pool.toUpperCase()} positions`, `+${payout.toFixed(2)} ${pool.toUpperCase()}`);
      appState.update(updates);
      renderStakingLedger();
      updateStakingLockCountdownUI();

      sfx.playSuccess ? sfx.playSuccess() : (sfx.playError && sfx.playError());
      triggerToast(`Unstaked ${unstakedCount} matured ${pool.toUpperCase()} positions! (+${payout.toFixed(2)} ${pool.toUpperCase()})`, 'success');
      return { success: true, count: unstakedCount, payout: payout };
    } else {
      const errMsg = error ? error.message : (res && res.error ? res.error : "No matured stakes found (all active positions still have time remaining).");
      triggerToast(errMsg, "warning");
      return { success: false, error: errMsg };
    }
  } catch (err) {
    console.error("[unstakeAllPositions] Error:", err);
    return { success: false, error: err.message };
  } finally {
    _isUnstakingAll = false;
  }
}
window.unstakeAllPositions = unstakeAllPositions;

const btnUnstake = document.getElementById('btn-staking-unstake');
if (btnUnstake) {
  btnUnstake.addEventListener('click', async () => {
    if (btnUnstake.disabled) return;
    btnUnstake.disabled = true;
    const origText = btnUnstake.innerText;
    btnUnstake.innerText = 'Unstaking...';

    try {
      await unstakeAllPositions(activeStakingPool);
    } finally {
      btnUnstake.disabled = false;
      btnUnstake.innerText = origText;
    }
  });
}

// Staking Max clickers
const btnStakingMax = document.getElementById('staking-wallet-max');
if (btnStakingMax) {
  btnStakingMax.addEventListener('click', () => {
    let maxVal = appState ? (appState.state.balancePgt || 0) : 0;
    const amountEl = document.getElementById('staking-input-amount');
    if (amountEl) amountEl.value = Math.floor(maxVal);
    calculateStakingReward();
  });
}
const btnStakingHalf = document.getElementById('staking-fill-half');
if (btnStakingHalf) {
  btnStakingHalf.addEventListener('click', () => {
    let maxVal = appState ? (appState.state.balancePgt || 0) : 0;
    const amountEl = document.getElementById('staking-input-amount');
    if (amountEl) amountEl.value = Math.floor(maxVal * 0.5);
    calculateStakingReward();
  });
}

// Staking Reward calculator
export const stakeInput = document.getElementById('staking-input-amount');

export function calculateStakingReward() {
  const inputAmt = document.getElementById('staking-input-amount');
  const estReward = document.getElementById('calc-est-reward');
  const estTotal = document.getElementById('calc-est-total');
  if (!inputAmt || !estReward || !estTotal) return;

  const amt = parseFloat(inputAmt.value) || 0;
  
  const multis = appState.getMultipliers();
  const baseApy = activeStakingTier === 'day' ? 1.0 : (activeStakingTier === 'month' ? 2.0 : 3.0);
  const vipLevel = typeof appState.getVipLevel === 'function' ? appState.getVipLevel() : 2;
  const isVip = appState.isVipActive();
  const vipStakingMult = (multis.vipStakingBoost !== undefined) ? multis.vipStakingBoost : (isVip ? (vipLevel >= 2 ? 2.0 : 1.25) : 1.0);
  let finalApy = baseApy * multis.nftStakingBoost * (multis.ambassadorStakingBoost || 1.0) * vipStakingMult;
  
  const currentApy = finalApy / 100;
  
  let fraction = 1 / 365;
  if (activeStakingTier === 'month') fraction = 30 / 365;
  else if (activeStakingTier === 'year') fraction = 1.0;
  
  const interest = amt * currentApy * fraction;
  const tokenSymbol = 'PGT';
  
  estReward.innerText = `${interest.toFixed(4)} ${tokenSymbol}`;
  estTotal.innerText = `${(amt + interest).toFixed(4)} ${tokenSymbol}`;
  
  // Dynamically update APY Breakdown labels based on selected tier
  const activeApyLabel = document.getElementById('staking-active-apy');
  const baseEl = document.getElementById('staking-breakdown-base');
  const nftEl = document.getElementById('staking-breakdown-nft');
  const vipRow = document.getElementById('staking-breakdown-vip-row');
  const vipLabel = document.getElementById('staking-breakdown-vip-label');
  const vipVal = document.getElementById('staking-breakdown-vip-val');
  const finalEl = document.getElementById('staking-breakdown-final');
  
  if (activeApyLabel) activeApyLabel.innerText = `${finalApy.toFixed(2)}%`;
  if (baseEl) baseEl.innerText = `${baseApy.toFixed(1)}%`;
  if (nftEl) {
    const nftBonusAbsolute = baseApy * (multis.nftStakingBoost - 1.0);
    nftEl.innerText = `+${nftBonusAbsolute.toFixed(2)}%`;
  }
  const ambRow = document.getElementById('staking-breakdown-ambassador-row');
  if (ambRow) ambRow.style.display = appState.state.isAmbassador ? 'flex' : 'none';
  if (vipRow) vipRow.style.display = isVip ? 'flex' : 'none';
  if (vipLabel) vipLabel.innerText = vipLevel >= 2 ? '👑 Gold VIP Multiplier' : '🥈 Silver VIP Multiplier';
  if (vipVal) vipVal.innerText = vipLevel >= 2 ? 'x2.0 (+100%)' : 'x1.25 (+25%)';
  if (finalEl) finalEl.innerText = `${finalApy.toFixed(2)}%`;
}

if (stakeInput) {
  stakeInput.addEventListener('input', calculateStakingReward);
}


export async function executePgtDeposit() {
  const inputEl = document.getElementById('deposit-amount-input');
  const amt = parseFloat(inputEl ? inputEl.value : 0);

  if (isNaN(amt) || amt <= 0) {
    triggerToast("Please enter a valid PGT amount to deposit.", "error");
    return;
  }

  if (!appState.state.walletConnected) {
    triggerToast("Please sign in or connect your Web3 wallet first.", "error");
    return;
  }

  const btn = document.getElementById('btn-confirm-deposit');
  if (btn) { btn.disabled = true; btn.innerText = '🦊 Confirm in MetaMask...'; }

  try {
    const ethers = window.ethers || (typeof window.ethers !== 'undefined' ? window.ethers : null);
    
    const isExternalMobile = typeof window !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) && !window.ethereum;
    if (isExternalMobile) {
      triggerToast("💡 On-chain Deposits require a Web3 Browser. Please use PC Chrome or MetaMask Mobile Browser!", "warning");
      if (typeof window.openModal === 'function') window.openModal('wallet');
      return;
    }

    // STRICT REQUIREMENT: Web3 Signer & Provider must be active
    let activeSigner = realSigner;
    if (!activeSigner && window.ethereum && window.ethers) {
      try {
        await window.ethereum.request({ method: 'eth_requestAccounts' });
        const provider = new window.ethers.BrowserProvider(window.ethereum);
        activeSigner = await provider.getSigner();
        setWeb3Provider(provider);
        setRealSigner(activeSigner);
      } catch (connErr) {
        console.warn("[Deposit] Wallet reconnect failed:", connErr);
        triggerToast("Wallet session expired or locked. Please unlock MetaMask and reconnect to deposit.", "error");
        if (typeof window.openModal === 'function') window.openModal('wallet');
        return;
      }
    }

    if (!activeSigner || !ethers) {
      triggerToast("Web3 wallet not detected or disconnected. Please unlock MetaMask or reconnect your wallet.", "error");
      if (typeof window.openModal === 'function') window.openModal('wallet');
      return;
    }

    const expectedWallet = (appState.state.linkedWalletAddress || appState.state.walletAddress || '').trim().toLowerCase();
    if (!/^0x[a-f0-9]{40}$/.test(expectedWallet) || expectedWallet.startsWith('0xpgt') || expectedWallet.startsWith('0xg')) {
      triggerToast("Please link a real Web3 wallet to your account before depositing PGT.", "error");
      if (typeof window.openModal === 'function') window.openModal('wallet');
      return;
    }

    if (!TOKEN_CONTRACT_ADDRESS || TOKEN_CONTRACT_ADDRESS.length !== 42) {
      triggerToast("On-chain PGT contract address is not configured.", "error");
      return;
    }

    let signerAddr = '';
    try {
      signerAddr = (await activeSigner.getAddress()).toLowerCase();
    } catch (addrErr) {
      console.warn("[Deposit] Could not read active signer address:", addrErr);
      triggerToast("Wallet session expired or locked. Please unlock MetaMask and reconnect to deposit.", "error");
      if (typeof window.openModal === 'function') window.openModal('wallet');
      return;
    }

    if (signerAddr !== expectedWallet) {
      triggerToast(`Wrong MetaMask account active (${signerAddr.slice(0, 6)}...${signerAddr.slice(-4)}). Please switch to your linked wallet (${expectedWallet.slice(0, 6)}...${expectedWallet.slice(-4)}) to deposit.`, "error");
      return;
    }

    const pgtContract = new ethers.Contract(
      TOKEN_CONTRACT_ADDRESS,
      [
        "function transfer(address to, uint256 amount) public returns (bool)",
        "function decimals() view returns (uint8)",
        "function balanceOf(address owner) view returns (uint256)"
      ],
      activeSigner
    );

    const parseFn = ethers.parseUnits || (ethers.utils && ethers.utils.parseUnits);
    const parsedAmt = parseFn ? parseFn(amt.toString(), 18) : (amt * 1e18);

    try {
      const onChainBal = await pgtContract.balanceOf(expectedWallet);
      if (BigInt(onChainBal) < BigInt(parsedAmt)) {
        const humanBal = ethers.formatUnits ? Number(ethers.formatUnits(onChainBal, 18)).toFixed(2) : (Number(onChainBal) / 1e18).toFixed(2);
        triggerToast(`Insufficient on-chain PGT in your wallet (${humanBal} PGT available, ${amt} PGT required).`, "error");
        return;
      }
    } catch (balErr) {
      console.warn("[Deposit] Could not pre-check PGT balanceOf:", balErr);
    }

    const hasSession = await ensureValidSupabaseSession(true);
    if (!hasSession) {
      triggerToast("Session expired. Please sign in or reconnect your wallet before depositing PGT.", "error");
      return;
    }

    const adminAddress = VAULT_RECEIVER_ADDRESS || "0x10B9993990c9EF8a212c9557cB02aD94da9a654d";

    // Single-transaction PGT Deposit to Admin Treasury Wallet
    triggerToast("🦊 Confirm PGT deposit transfer in MetaMask...", "info");
    const tx = await pgtContract.transfer(adminAddress, parsedAmt);
    if (btn) btn.innerText = 'Waiting for transaction confirmation...';
    const receipt = await tx.wait();

    if (!receipt || receipt.status !== 1) {
      throw new Error("Deposit transaction failed on-chain.");
    }

    triggerToast("✅ On-chain PGT transaction confirmed on Polygon!", "success");

    // Instant modal close right after confirmation
    if (typeof window.closeModal === 'function') {
      window.closeModal('deposit');
      window.closeModal('wallet');
    }

    if (tx && tx.hash) {
      try { localStorage.setItem('polygame_pending_deposit_tx', tx.hash); } catch (e) {}
    }

    if (supabase) {
      try {
        try { await ensureValidSupabaseSession(false); } catch (_) {}
        const playerId = appState.getPlayerId() || appState.state.walletAddress || '';
        let { data: res, error } = await supabase.functions.invoke('deposit-pgt', {
          body: {
            txHash: tx ? tx.hash : '',
            playerId: playerId
          }
        });

        if (error) {
          throw new Error(error.message || "Failed to invoke deposit verification function");
        }

        if (res && res.success && typeof res.newBalance === 'number') {
          try { localStorage.removeItem('polygame_pending_deposit_tx'); } catch (e) {}
          appState.update({ balancePgt: res.newBalance });
          sfx.playSuccess();
          triggerToast(`🎉 Successfully deposited +${Number(res.deposited).toFixed(2)} PGT on-chain!`, "success");
          appState.addActivity('You', `deposited PGT tokens on-chain`, `+${Number(res.deposited).toFixed(2)} PGT`);
        } else {
          const errMsg = res ? (res.error || res.message) : "Deposit verification failed";
          console.error("Deposit verification error:", errMsg);
          triggerToast(`⚠️ Transfer confirmed on Polygon (${tx.hash.slice(0, 10)}...), but credit pending: ${errMsg}`, "warning");
        }
      } catch (invokeErr) {
        console.error("Deposit verification exception:", invokeErr);
        triggerToast(`⚠️ Transfer confirmed on Polygon (${tx.hash.slice(0, 10)}...), verification pending: ${invokeErr.message || invokeErr}.`, "warning");
      }
    } else {
      triggerToast(`⚠️ On-chain transfer confirmed (${tx.hash.slice(0, 10)}...), but database connection is unavailable.`, "warning");
    }

    if (typeof window.refreshOnChainBalances === 'function') {
      window.refreshOnChainBalances();
    }
  } catch (err) {
    console.error("Deposit error:", err);
    triggerToast(err.reason || err.message || "MetaMask deposit cancelled or failed.", "error");
  } finally {
    if (btn) { btn.disabled = false; btn.innerText = 'Confirm & Deposit PGT'; }
  }
}
window.executePgtDeposit = executePgtDeposit;

export async function verifyDepositByTxHash(manualTxHash = null) {
  const hashInput = (manualTxHash || document.getElementById('deposit-verify-tx-input')?.value || localStorage.getItem('polygame_pending_deposit_tx') || '').trim();
  if (!hashInput || !/^0x[a-fA-F0-9]{64}$/.test(hashInput)) {
    triggerToast("Please enter a valid 66-character Polygon transaction hash (0x...)", "error");
    return;
  }

  const btnVerify = document.getElementById('btn-verify-deposit-tx');
  const origText = btnVerify ? btnVerify.innerText : '';
  if (btnVerify) {
    btnVerify.disabled = true;
    btnVerify.innerText = 'Verifying on Polygon...';
  }

  try {
    const playerId = appState.getPlayerId() || appState.state.walletAddress || '';
    if (!playerId) {
      triggerToast("Please connect your wallet first.", "error");
      return;
    }

    triggerToast("🔍 Verifying on-chain transaction receipt on Polygon Bor...", "info");
    const hasSession = await ensureValidSupabaseSession(true);
    if (!hasSession) {
      triggerToast("Session expired. Please sign in or reconnect your wallet to verify your deposit.", "error");
      return;
    }
    const { data: res, error } = await supabase.functions.invoke('deposit-pgt', {
      body: {
        txHash: hashInput,
        playerId: playerId
      }
    });

    if (error) {
      throw new Error(error.message || "Failed to invoke deposit verification");
    }

    if (res && res.success && typeof res.newBalance === 'number') {
      try { localStorage.removeItem('polygame_pending_deposit_tx'); } catch (e) {}
      appState.update({ balancePgt: res.newBalance });
      if (sfx?.playSuccess) sfx.playSuccess();
      triggerToast(`🎉 Successfully verified and credited +${Number(res.deposited).toFixed(2)} PGT!`, "success");
      appState.addActivity('You', `deposited PGT tokens on-chain`, `+${Number(res.deposited).toFixed(2)} PGT`);
      if (typeof window.closeModal === 'function') {
        window.closeModal('deposit');
      }
      if (typeof window.refreshOnChainBalances === 'function') {
        window.refreshOnChainBalances();
      }
    } else {
      const errMsg = res ? (res.error || res.message) : "Deposit verification failed";
      triggerToast(`⚠️ Verification failed: ${errMsg}`, "error");
    }
  } catch (err) {
    console.error("verifyDepositByTxHash exception:", err);
    triggerToast(`⚠️ Verification error: ${err.message || err}`, "error");
  } finally {
    if (btnVerify) {
      btnVerify.disabled = false;
      btnVerify.innerText = origText;
    }
  }
}
window.verifyDepositByTxHash = verifyDepositByTxHash;
