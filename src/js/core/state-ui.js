// ============================================================
// POLYGAME: STATE DOM UI SYNCHRONIZATION
// Extracted from PolyState (src/js/core/state.js) so state logic
// and heavy dashboard DOM painting live in separate modules.
// Invoked via .call(this) from PolyState.prototype.syncUI() and
// PolyState.prototype.updateQuickStartStrip().
// ============================================================

import { escapeHtml } from './ui.js';
import { renderStakingLedger, activeStakingTier, updateStakingLockCountdownUI } from '../features/staking.js';
import { syncProfileView } from '../features/profile.js';
import { updateRoshamboWagerLabels } from '../features/roshambo.js';
import { isSeason1ApexUnlocked, getSeason1Progress, getSeason2Progress } from '../features/relics.js';
import { getActiveSeasonalEvent } from '../features/seasonal-events.js';

export function syncStateUI() {
  if (typeof window !== 'undefined') {
    window.appState = this;
  }
  // If not on main portal (e.g. standalone admin.html or contact.html), skip game dashboard DOM sync
  if (typeof document !== 'undefined' && !document.getElementById('view-dashboard')) {
    return;
  }
  // Balances
  const balPgt = document.getElementById('balance-pgt');
  if (balPgt) balPgt.innerText = parseFloat(this.state.balancePgt || 0).toFixed(2);
  const balMatic = document.getElementById('balance-matic');
  if (balMatic) balMatic.innerText = parseFloat(this.state.balanceMatic || 0).toFixed(2);
  
  const hasWeb3 = !!(this.state.walletConnected || this.getActiveWeb3Address() || (this.state.onchainBalancePgt && this.state.onchainBalancePgt > 0));
  const onchainPill = document.getElementById('token-pill-pgt-onchain');
  const onchainLabel = document.getElementById('balance-pgt-onchain');
  if (onchainPill && onchainLabel) {
    if (hasWeb3) {
      onchainPill.style.display = 'flex';
      const displayVal = (this.state.onchainBalancePgt != null ? this.state.onchainBalancePgt : (this.state.onchainPgtBalance || 0));
      onchainLabel.innerText = Number(displayVal).toFixed(2);
    } else {
      onchainPill.style.display = 'none';
    }
  }
  
  const onchainFlrPill = document.getElementById('token-pill-1flr-onchain');
  const onchainFlrLabel = document.getElementById('balance-1flr-onchain');
  if (onchainFlrPill && onchainFlrLabel) {
    if (hasWeb3) {
      onchainFlrPill.style.display = 'flex';
      onchainFlrLabel.innerText = (this.state.onchainBalance1flr || 0).toFixed(2);
    } else {
      onchainFlrPill.style.display = 'none';
    }
  }
  
  // Header address & wallet toggle
  const addrDisplay = document.getElementById('wallet-address-display');
  const connectBtn = document.getElementById('btn-wallet-connect');
  const headerVip = document.getElementById('header-vip-badge');
  const joinVipBtn = document.getElementById('btn-header-join-vip');
  const headerLogout = document.getElementById('btn-header-logout');
  
  if (this.isUserAuthenticated()) {
    if (addrDisplay) addrDisplay.style.display = 'inline-block';
    if (headerLogout) headerLogout.style.display = 'inline-block';
    if (headerVip) headerVip.style.display = 'none';
    if (joinVipBtn) {
      joinVipBtn.style.display = 'inline-block';
      const remStr = this.getVipTimeRemainingStr();
      const level = this.getVipLevel();
      const prefix = level === 1 ? 'SILVER' : 'GOLD';
      joinVipBtn.innerText = this.isVipActive() ? (remStr ? `${prefix} (${remStr})` : `${prefix} ACTIVE`) : 'Join VIP';
      if (this.isVipActive()) {
        joinVipBtn.title = 'Click to view VIP remaining time details in My Profile';
        joinVipBtn.style.background = level === 1 ? 'rgba(154, 163, 178, 0.16)' : '';
        joinVipBtn.style.color = level === 1 ? '#f3f5f8' : '';
        joinVipBtn.style.borderColor = level === 1 ? 'rgba(154, 163, 178, 0.35)' : '';
      } else {
        joinVipBtn.style.background = '';
        joinVipBtn.style.color = '';
        joinVipBtn.style.borderColor = '';
      }
    }
    const linked = this.state.linkedWalletAddress;
    const primary = this.state.walletAddress;
    if (addrDisplay) {
      if (this.state.username && this.state.username.trim() !== '') {
        addrDisplay.innerText = this.state.username;
      } else {
        const isInternal = (addr) => !addr || addr.startsWith('0xpgt') || addr.startsWith('0xg');
        const realWeb3 = (linked && linked.length >= 42 && !isInternal(linked)) ? linked : (!isInternal(primary) ? primary : null);
        if (realWeb3 && realWeb3.length >= 42) {
          addrDisplay.innerText = 'Player_' + realWeb3.substring(0, 6) + '...' + realWeb3.substring(realWeb3.length - 4);
        } else if (this.state.authUserEmail) {
          addrDisplay.innerText = this.state.authUserEmail.split('@')[0];
        } else {
          const tag = (primary && primary.length >= 4) ? primary.substring(primary.length - 4) : 'User';
          addrDisplay.innerText = 'Player_' + tag;
        }
      }
    }
    if (connectBtn) connectBtn.style.display = 'none';
  } else {
    if (addrDisplay) addrDisplay.style.display = 'none';
    if (headerLogout) headerLogout.style.display = 'none';
    if (headerVip) headerVip.style.display = 'none';
    if (joinVipBtn) {
      joinVipBtn.style.display = 'inline-block';
      const remStr = this.getVipTimeRemainingStr();
      const level = this.getVipLevel();
      const prefix = level === 1 ? 'SILVER' : 'GOLD';
      joinVipBtn.innerText = this.isVipActive() ? (remStr ? `${prefix} (${remStr})` : `${prefix} ACTIVE`) : 'Join VIP';
      if (this.isVipActive()) {
        joinVipBtn.style.background = level === 1 ? 'rgba(154, 163, 178, 0.16)' : '';
        joinVipBtn.style.color = level === 1 ? '#f3f5f8' : '';
        joinVipBtn.style.borderColor = level === 1 ? 'rgba(154, 163, 178, 0.35)' : '';
      } else {
        joinVipBtn.style.background = '';
        joinVipBtn.style.color = '';
        joinVipBtn.style.borderColor = '';
      }
    }
    if (connectBtn) connectBtn.style.display = 'flex';
  }

  // VIP Profile Card UI
  const vipStatusBadge = document.getElementById('vip-status-badge');
  const vipExpiryText = document.getElementById('vip-expiry-text');
  const vipExpiryDate = document.getElementById('vip-expiry-date');
  const btnBuyVip = document.getElementById('btn-buy-vip');
  
  if (vipStatusBadge && btnBuyVip) {
    if (this.isVipActive()) {
      const remStr = this.getVipTimeRemainingStr();
      const level = this.getVipLevel();
      const tierName = level === 1 ? 'SILVER VIP' : 'GOLD VIP';
      vipStatusBadge.innerText = remStr ? `${tierName} (${remStr})` : `${tierName} ACTIVE`;
      vipStatusBadge.style.color = '#000';
      vipStatusBadge.style.background = level === 1 ? '#c0c0c0' : 'var(--color-warning)';
      
      btnBuyVip.innerText = `${tierName} ACTIVE`;
      btnBuyVip.style.background = level === 1 ? '#c0c0c0' : 'var(--color-warning)';
      
      if (vipExpiryText && vipExpiryDate) {
        vipExpiryText.style.display = 'block';
        const expDateStr = new Date(this.state.vipUntil).toLocaleDateString() + ' ' + new Date(this.state.vipUntil).toLocaleTimeString();
        vipExpiryDate.innerText = remStr ? `${expDateStr} (${remStr})` : expDateStr;
      }
    } else {
      vipStatusBadge.innerText = 'INACTIVE';
      vipStatusBadge.style.color = 'var(--text-muted)';
      vipStatusBadge.style.background = 'rgba(255,255,255,0.1)';
      
      btnBuyVip.innerText = 'BUY 30-DAY VIP PASS NFT';
      btnBuyVip.style.background = 'var(--color-warning)';
      
      if (vipExpiryText) {
        vipExpiryText.style.display = 'none';
      }
    }
  }

  // Feature-specific VIP badges
  const faucetBadge = document.getElementById('faucet-vip-badge');
  if (faucetBadge) faucetBadge.style.display = this.isVipActive() ? 'block' : 'none';
  
  const stakingBadge = document.getElementById('staking-vip-badge');
  if (stakingBadge) stakingBadge.style.display = this.isVipActive() ? 'block' : 'none';

  const stakingAmbBadge = document.getElementById('staking-ambassador-badge');
  if (stakingAmbBadge) stakingAmbBadge.style.display = !!this.state.isAmbassador ? 'block' : 'none';
  
  const refBadge = document.getElementById('referral-vip-badge');
  if (refBadge) refBadge.style.display = this.isVipActive() ? 'block' : 'none';

  // Dashboard quick stats (safe null guards for replaced hero pills)
  const multis = this.getMultipliers();
  const elClaims = document.getElementById('stats-total-claims');
  if (elClaims) elClaims.innerText = this.state.totalClaims;
  const elBoost = document.getElementById('stats-active-boost');
  if (elBoost) elBoost.innerText = `+${multis.totalFaucetBoostPercent}%`;
  const elHighScore = document.getElementById('stats-game-highscore');
  if (elHighScore) elHighScore.innerText = this.state.gameHighScore;
  const elRefs = document.getElementById('stats-referrals-count');
  if (elRefs) elRefs.innerText = this.state.referralsCount;

  // Faucet UI stats
  const elNftBoost = document.getElementById('faucet-multiplier-nft');
  if (elNftBoost) elNftBoost.innerText = `+${multis.nftFaucetBoost}%`;
  const elRefBoost = document.getElementById('faucet-multiplier-referral');
  if (elRefBoost) elRefBoost.innerText = `+${multis.referralBoost}%`;
  const elStreakBoost = document.getElementById('faucet-multiplier-streak');
  if (elStreakBoost) elStreakBoost.innerText = `+${multis.streakBoost}%`;

  // Faucet Referral Bonus Progress Bar & Milestone Subtext (Strictly Level 1 / Direct Referrals)
  const refFill = document.getElementById('faucet-ref-progress-fill');
  const refCountEl = document.getElementById('faucet-ref-progress-count');
  const refNextEl = document.getElementById('faucet-ref-progress-next');

  if (refFill && refCountEl && refNextEl) {
    const refCount = Math.max(0, parseInt(this.state.referralsL1 || 0, 10));
    if (refCount < 20) {
      const pct = Math.min(100, Math.max(0, (refCount / 20) * 100));
      refFill.style.width = `${pct}%`;
      refFill.style.background = 'linear-gradient(90deg, #00f2fe, #4facfe)';
      refCountEl.innerText = `${refCount} / 20 Tier 1 Referrals`;
      refNextEl.innerText = `Next: +${refCount + 1}% (+1%/Tier 1 ref)`;
    } else if (refCount < 100) {
      const pct = Math.min(100, Math.max(20, (refCount / 100) * 100));
      refFill.style.width = `${pct}%`;
      refFill.style.background = 'linear-gradient(90deg, #4facfe, #a855f7)';
      refCountEl.innerText = `${refCount} / 100 Tier 1 Referrals`;
      refNextEl.innerText = `${100 - refCount} more for Final Step (+30%)`;
    } else {
      refFill.style.width = '100%';
      refFill.style.background = 'linear-gradient(90deg, #ffd700, #f59e0b)';
      refCountEl.innerText = `${refCount} Tier 1 Referrals`;
      refNextEl.innerText = '🏆 Final Step Unlocked: +30% MAX';
    }
  }
  
  const isVip = this.isVipActive();
  const faucetVipVal = document.getElementById('faucet-multiplier-vip');
  if (faucetVipVal) {
    if (isVip) {
      const vLvl = this.getVipLevel();
      if (vLvl >= 2) {
        faucetVipVal.innerHTML = `<span style="color: #ffd700; font-weight: 800;">👑 x2.5 (+150%)</span>`;
      } else {
        faucetVipVal.innerHTML = `<span style="color: #c0c0c0; font-weight: 800;">🥈 x1.5 (+50%)</span>`;
      }
    } else {
      faucetVipVal.innerHTML = `<span style="color: var(--text-muted); font-weight: 600;">+0% <span style="font-size: 0.8em; opacity: 0.75;">(x1.5 / x2.5 VIP)</span></span>`;
    }
  }
  const faucetVipRow = document.getElementById('faucet-multiplier-vip-row');
  if (faucetVipRow) faucetVipRow.style.display = 'flex';

  const isAmb = !!this.state.isAmbassador;
  const faucetAmbVal = document.getElementById('faucet-multiplier-ambassador');
  if (faucetAmbVal) {
    if (isAmb) {
      faucetAmbVal.innerHTML = `<span style="color: var(--color-warning); font-weight: 800;">x2 (+100%)</span>`;
    } else {
      faucetAmbVal.innerHTML = `<span style="color: var(--text-muted); font-weight: 600;">+0% <span style="font-size: 0.8em; opacity: 0.75;">(x2 possible)</span></span>`;
    }
  }
  const faucetAmbRow = document.getElementById('faucet-multiplier-ambassador-row');
  if (faucetAmbRow) faucetAmbRow.style.display = 'flex';
  
  const basePayout = (typeof this.state.faucetBasePgt === 'number' && this.state.faucetBasePgt >= 0)
    ? this.state.faucetBasePgt
    : 50.0;
  
  const basePol = (typeof this.state.vipFaucetBasePol === 'number' && this.state.vipFaucetBasePol > 0)
    ? this.state.vipFaucetBasePol
    : 0.01;
  
  const basePayoutEl = document.getElementById('faucet-base-payout-display');
  if (basePayoutEl) {
    basePayoutEl.innerHTML = `<span style="color: var(--color-primary); font-weight: 700;">${basePayout} PGT</span> <span style="color: var(--text-dim); margin: 0 4px;">|</span> <span style="color: #ffd700; font-weight: 700;">${basePol.toFixed(4)} POL</span>`;
  }

  let totalEst = basePayout * (1 + multis.totalFaucetBoostPercent / 100);
  let totalEstPol = basePol * (1 + multis.totalFaucetBoostPercent / 100);
  
  // Tiered DEX Liquidity Provider Bonus ($50 = 1.1x, $100 = 1.2x, $150 = 1.3x)
  const lpUsd = Math.max(parseFloat(this.state.dexLiquidityUsd || 0), parseFloat(this.state.liquidityUsdAmount || 0));
  
  let lpMult = 1.0;
  if (lpUsd >= 150) {
    lpMult = 1.30;
  } else if (lpUsd >= 100) {
    lpMult = 1.20;
  } else if (lpUsd >= 50) {
    lpMult = 1.10;
  }
  this.state.liquidityMultiplier = lpMult;

  const elLp = document.getElementById('faucet-multiplier-lp');
  if (elLp) {
    if (lpMult > 1.0) {
      elLp.innerText = `+${Math.round((lpMult - 1.0) * 100)}% (${lpMult.toFixed(1)}x)`;
      elLp.style.color = (lpMult >= 1.3) ? '#ffd700' : (lpMult >= 1.2 ? '#38bdf8' : 'var(--color-primary)');
    } else {
      elLp.innerText = '+0% (1.1x–1.3x)';
      elLp.style.color = 'var(--text-muted)';
    }
  }

  // Faucet DEX Liquidity Progress Bar & Milestone Subtext
  const lpFill = document.getElementById('faucet-lp-progress-fill');
  const lpCountEl = document.getElementById('faucet-lp-progress-count');
  const lpNextEl = document.getElementById('faucet-lp-progress-next');

  if (lpFill && lpCountEl && lpNextEl) {
    const displayUsd = lpUsd;
    const pct = Math.min(100, Math.max(0, (displayUsd / 150) * 100));
    lpFill.style.width = `${pct}%`;

    if (displayUsd < 50) {
      lpFill.style.background = 'linear-gradient(90deg, #00f2fe, #38bdf8)';
      lpCountEl.innerText = `$${displayUsd.toFixed(2)} / $150 Liquidity`;
      lpNextEl.innerText = `Next: +10% (1.1x at $50)`;
    } else if (displayUsd < 100) {
      lpFill.style.background = 'linear-gradient(90deg, #38bdf8, #818cf8)';
      lpCountEl.innerText = `$${displayUsd.toFixed(2)} / $150 Liquidity`;
      lpNextEl.innerText = `Next: +20% (1.2x at $100)`;
    } else if (displayUsd < 150) {
      lpFill.style.background = 'linear-gradient(90deg, #818cf8, #c084fc)';
      lpCountEl.innerText = `$${displayUsd.toFixed(2)} / $150 Liquidity`;
      lpNextEl.innerText = `Next: +30% (1.3x at $150)`;
    } else {
      lpFill.style.background = 'linear-gradient(90deg, #ffd700, #f59e0b)';
      lpCountEl.innerText = `$${displayUsd.toFixed(2)} / $150 Liquidity`;
      lpNextEl.innerText = '🏆 Max Tier Unlocked: +30% (1.3x)';
    }
  }

  const staked1Y = this.getStakedPgt1YearTotal();
  const pgtStakerMult = this.getStakedPgtMultiplier();
  const isPgtOnchainWhale = this.isPgtWhale();

  const elPgt = document.getElementById('faucet-multiplier-pgt');
  if (elPgt) {
    if (pgtStakerMult > 1.0) {
      const pctBoost = Math.round((pgtStakerMult - 1.0) * 100);
      elPgt.innerText = `+${pctBoost}% (${Number(pgtStakerMult.toFixed(2))}x)`;
      elPgt.style.color = (pgtStakerMult >= 1.30) ? '#ffd700' : (pgtStakerMult >= 1.20 ? '#38bdf8' : 'var(--color-success)');
    } else {
      elPgt.innerText = '+0% (1.1x–1.3x)';
      elPgt.style.color = 'var(--text-muted)';
    }
  }

  // Faucet 1Y PGT Staker Progress Bar & Milestone Subtext (5% steps per 500k from 500k to 2.5M)
  const pgtFill = document.getElementById('faucet-pgt-progress-fill');
  const pgtCountEl = document.getElementById('faucet-pgt-progress-count');
  const pgtNextEl = document.getElementById('faucet-pgt-progress-next');

  if (pgtFill && pgtCountEl && pgtNextEl) {
    const pct = Math.min(100, Math.max(0, (staked1Y / 2500000) * 100));
    pgtFill.style.width = `${pct}%`;
    const fmt1Y = Math.floor(staked1Y).toLocaleString();

    if (staked1Y < 500000) {
      pgtFill.style.background = 'linear-gradient(90deg, #00f2fe, #38bdf8)';
      pgtCountEl.innerText = `${fmt1Y} / 2,500,000 PGT (1Y)`;
      pgtNextEl.innerText = 'Next: +10% (1.1x at 500k)';
    } else if (staked1Y < 1000000) {
      pgtFill.style.background = 'linear-gradient(90deg, #38bdf8, #60a5fa)';
      pgtCountEl.innerText = `${fmt1Y} / 2,500,000 PGT (1Y)`;
      pgtNextEl.innerText = 'Next: +15% (1.15x at 1M)';
    } else if (staked1Y < 1500000) {
      pgtFill.style.background = 'linear-gradient(90deg, #60a5fa, #818cf8)';
      pgtCountEl.innerText = `${fmt1Y} / 2,500,000 PGT (1Y)`;
      pgtNextEl.innerText = 'Next: +20% (1.2x at 1.5M)';
    } else if (staked1Y < 2000000) {
      pgtFill.style.background = 'linear-gradient(90deg, #818cf8, #c084fc)';
      pgtCountEl.innerText = `${fmt1Y} / 2,500,000 PGT (1Y)`;
      pgtNextEl.innerText = 'Next: +25% (1.25x at 2M)';
    } else if (staked1Y < 2500000) {
      pgtFill.style.background = 'linear-gradient(90deg, #c084fc, #f59e0b)';
      pgtCountEl.innerText = `${fmt1Y} / 2,500,000 PGT (1Y)`;
      pgtNextEl.innerText = 'Next: +30% (1.3x at 2.5M)';
    } else {
      pgtFill.style.background = 'linear-gradient(90deg, #ffd700, #f59e0b)';
      pgtCountEl.innerText = `${fmt1Y} / 2,500,000 PGT (1Y)`;
      pgtNextEl.innerText = '🏆 Max Tier Unlocked: +30% (1.3x)';
    }
  }

  const elPgtOnchain = document.getElementById('faucet-multiplier-pgt-onchain');
  if (elPgtOnchain) {
    elPgtOnchain.innerText = isPgtOnchainWhale ? '+10%' : '+0%';
    elPgtOnchain.style.color = isPgtOnchainWhale ? 'var(--color-success)' : 'var(--text-muted)';
  }

  const elRelics = document.getElementById('faucet-multiplier-relics');
  if (elRelics) {
    const s1Prog = getSeason1Progress(this.state.relics || {});
    const s2Prog = getSeason2Progress(this.state.relics || {});
    const fRelicMult = multis.faucetRelicMultiplier || 1.0;
    const fCompletedSets = multis.completedRelicSets || 0;
    if (fRelicMult > 1.0) {
      const pct = Math.round((fRelicMult - 1) * 100);
      elRelics.innerText = `x${fRelicMult} (+${pct}%) (${fCompletedSets}/2 Sets)`;
      elRelics.style.color = fCompletedSets >= 2 ? '#00ff88' : '#ffd700';
    } else {
      elRelics.innerText = `+0% (S1: ${s1Prog.ownedCount}/17 • S2: ${s2Prog.ownedCount}/18)`;
      elRelics.style.color = 'var(--text-muted)';
    }
  }

  if (lpMult > 1.0) {
    totalEst *= lpMult;
    totalEstPol *= lpMult;
  }
  if (pgtStakerMult > 1.0) {
    totalEst *= pgtStakerMult;
    totalEstPol *= pgtStakerMult;
  }
  if (isPgtOnchainWhale) {
    totalEst *= 1.10;
    totalEstPol *= 1.10;
  }
  if ((multis.faucetRelicMultiplier || 1.0) > 1.0) {
    totalEst *= multis.faucetRelicMultiplier;
    totalEstPol *= multis.faucetRelicMultiplier;
  }

  // Dynamic Seasonal Event Bonus (Halloween, Christmas, Easter, etc.)
  const seasonalEvent = this.getActiveSeasonalEvent();
  if (seasonalEvent && seasonalEvent.bonusPercent > 0) {
    totalEst *= (1.0 + seasonalEvent.bonusPercent / 100);
    totalEstPol *= (1.0 + seasonalEvent.bonusPercent / 100);
  }

  const vipFaucetMult = this.isVipActive() ? (this.getVipLevel() >= 2 ? 2.5 : 1.5) : 1.0;
  const vipPolMult = this.isVipActive() ? (this.getVipLevel() >= 2 ? 2.5 : 1.0) : 1.0;
  totalEst *= vipFaucetMult;
  totalEstPol *= vipPolMult;
  if (!!this.state.isAmbassador) {
    totalEst *= 2;
    totalEstPol *= 2;
  }

  totalEst = Math.min(totalEst, 2500.0);
  totalEstPol = Math.min(totalEstPol, 0.500000);
  
  // Toggle Seasonal Theme & Skin on Faucet View
  const faucetView = document.getElementById('view-faucet');
  if (faucetView) {
    // Clean previous seasonal skins, then add current active skin if any
    faucetView.classList.remove('halloween-skin', 'christmas-skin', 'easter-skin');
    if (seasonalEvent && seasonalEvent.skinClass) {
      faucetView.classList.add(seasonalEvent.skinClass);
    }
  }

  // Dynamic Multiplier Row
  const elSeasonalRow = document.getElementById('faucet-multiplier-seasonal-row') || document.getElementById('faucet-multiplier-halloween-row');
  const elSeasonalName = document.getElementById('faucet-multiplier-seasonal-name');
  const elSeasonalVal = document.getElementById('faucet-multiplier-seasonal-val') || document.getElementById('faucet-multiplier-halloween');
  if (elSeasonalRow) {
    elSeasonalRow.style.display = seasonalEvent ? 'flex' : 'none';
    if (seasonalEvent) {
      if (elSeasonalName) elSeasonalName.innerHTML = `${seasonalEvent.icon} ${seasonalEvent.name} Bonus`;
      if (elSeasonalVal) elSeasonalVal.innerText = `+${seasonalEvent.bonusPercent}%`;
    }
  }

  // Seasonal Badge on PGT Card
  const elSeasonalBadge = document.getElementById('faucet-seasonal-badge') || document.getElementById('faucet-halloween-badge');
  if (elSeasonalBadge) {
    elSeasonalBadge.style.display = seasonalEvent ? 'inline-block' : 'none';
    if (seasonalEvent) {
      elSeasonalBadge.innerText = seasonalEvent.badgeText || `${seasonalEvent.icon} +${seasonalEvent.bonusPercent}% Bonus Active!`;
    }
  }

  // Seasonal Event Top Banner
  const elSeasonalBanner = document.getElementById('faucet-seasonal-banner') || document.getElementById('faucet-halloween-banner');
  if (elSeasonalBanner) {
    elSeasonalBanner.style.display = seasonalEvent ? 'block' : 'none';
    if (seasonalEvent) {
      const titleEl = document.getElementById('seasonal-banner-title');
      const subEl = document.getElementById('seasonal-banner-sub');
      const iconLeftEl = document.getElementById('seasonal-banner-icon-left');
      const iconRightEl = document.getElementById('seasonal-banner-icon-right');
      if (titleEl) titleEl.innerHTML = `${seasonalEvent.icon} ${seasonalEvent.bannerTitle} ${seasonalEvent.icon}`;
      if (subEl) subEl.innerHTML = seasonalEvent.bannerSubtitle;
      if (iconLeftEl) iconLeftEl.innerText = seasonalEvent.bannerIconsLeft || seasonalEvent.icon;
      if (iconRightEl) iconRightEl.innerText = seasonalEvent.bannerIconsRight || seasonalEvent.icon;
    }
  }

  const estText = `${totalEst.toFixed(2)} PGT`;
  const estElem = document.getElementById('faucet-estimated-claim');
  if (estElem) estElem.innerText = estText;

  const estPolElem = document.getElementById('faucet-estimated-claim-pol');
  if (estPolElem) estPolElem.innerText = `👑 ${totalEstPol.toFixed(4)} POL`;

  const btnClaim = document.getElementById('btn-claim-faucet');
  if (btnClaim && !btnClaim.disabled) {
    btnClaim.innerText = seasonalEvent ? `${seasonalEvent.icon} Claim ${estText}` : `Claim ${estText}`;
  }

  const btnClaimVip = document.getElementById('btn-claim-vip-faucet');
  if (btnClaimVip && !btnClaimVip.disabled) {
    btnClaimVip.innerText = `👑 Claim ${totalEstPol.toFixed(4)} POL`;
  }

  // Activity Feed render
  const feed = document.getElementById('activity-feed');
  if (feed) {
    feed.innerHTML = '';
    
    // Fill up activity stream (if empty, populate some default logs)
    const logsToDraw = this.state.activities.length > 0 ? this.state.activities : this.getMockActivities();
    logsToDraw.forEach(log => {
      const item = document.createElement('div');
      item.className = 'activity-item';
      const safeUser = typeof escapeHtml === 'function' ? escapeHtml(log.user) : (log.user || '');
      const safeAction = typeof escapeHtml === 'function' ? escapeHtml(log.action) : (log.action || '');
      const safeReward = typeof escapeHtml === 'function' ? escapeHtml(log.reward) : (log.reward || '');
      const safeTime = typeof escapeHtml === 'function' ? escapeHtml(log.time) : (log.time || '');
      item.innerHTML = `
        <div>
          <span class="activity-user">${safeUser}</span>
          <span class="activity-action">${safeAction}</span>
          <span class="activity-reward">${safeReward}</span>
        </div>
        <span class="activity-time">${safeTime}</span>
      `;
      feed.appendChild(item);
    });
  }

  // Staking UI Stats (PGT Pool only — exclude PolySpace Ore stakes)
  let stakedVal = 0;
  (this.state.stakes || []).forEach(stake => {
    const pool = String(stake.pool || 'pgt').toLowerCase();
    if (pool === 'pgt' && stake.active !== false) {
      stakedVal += parseFloat(stake.amount || 0);
    }
  });

  let walletMax = this.state.balancePgt || 0;
  const tokenName = 'PGT';

  // Determine APY based on active lock tier
  const baseApy = activeStakingTier === 'day' ? 1.0 : (activeStakingTier === 'month' ? 2.0 : 3.0);
  const vipLevel = this.getVipLevel();
  const vipStakingMult = (multis.vipStakingBoost !== undefined) ? multis.vipStakingBoost : (this.isVipActive() ? (vipLevel >= 2 ? 2.0 : 1.25) : 1.0);
  let finalApy = baseApy * multis.nftStakingBoost * (multis.ambassadorStakingBoost || 1.0) * vipStakingMult;

  document.getElementById('staking-balance-staked').innerText = `${parseFloat(stakedVal || 0).toFixed(2)} ${tokenName}`;
  
  const activeApyLabel = document.getElementById('staking-active-apy');
  if (activeApyLabel) activeApyLabel.innerText = `${parseFloat(finalApy || 0).toFixed(2)}%`;
  
  // Update APY breakdown UI
  const baseEl = document.getElementById('staking-breakdown-base');
  const nftEl = document.getElementById('staking-breakdown-nft');
  const stakingVipRow = document.getElementById('staking-breakdown-vip-row');
  const stakingVipLabel = document.getElementById('staking-breakdown-vip-label');
  const stakingVipVal = document.getElementById('staking-breakdown-vip-val');
  const finalEl = document.getElementById('staking-breakdown-final');
  
  if (baseEl) baseEl.innerText = `${parseFloat(baseApy || 0).toFixed(1)}%`;
  if (nftEl) {
    const nftBonusAbsolute = baseApy * (multis.nftStakingBoost - 1.0);
    nftEl.innerText = `+${parseFloat(nftBonusAbsolute || 0).toFixed(2)}%`;
    nftEl.style.color = multis.nftStakingBoost > 1.0 ? 'var(--color-success)' : 'var(--text-muted)';
  }
  const stakingAmbRow = document.getElementById('staking-breakdown-ambassador-row');
  if (stakingAmbRow) stakingAmbRow.style.display = !!this.state.isAmbassador ? 'flex' : 'none';
  if (stakingVipRow) stakingVipRow.style.display = this.isVipActive() ? 'flex' : 'none';
  if (stakingVipLabel) stakingVipLabel.innerText = vipLevel >= 2 ? '👑 Gold VIP Multiplier' : '🥈 Silver VIP Multiplier';
  if (stakingVipVal) stakingVipVal.innerText = vipLevel >= 2 ? 'x2.0 (+100%)' : 'x1.25 (+25%)';
  if (finalEl) finalEl.innerText = `${parseFloat(finalApy || 0).toFixed(2)}%`;
  document.getElementById('staking-wallet-max').innerText = `${parseFloat(walletMax || 0).toFixed(2)} ${tokenName}`;
  document.getElementById('staking-input-token-label').innerText = tokenName;
  
  const yieldHarvestedEl = document.getElementById('staking-total-harvested');
  if (yieldHarvestedEl) {
    yieldHarvestedEl.innerText = `${parseFloat(this.state.totalStakingYield || 0).toFixed(6)} PGT`;
  }
  
  // Update live lock box display and the list ledger
  updateStakingLockCountdownUI();
  if (typeof renderStakingLedger === 'function') {
    renderStakingLedger();
  }

  // Referral stats (Multi-Level Tiers)
  const origin = window.location.origin;
  let path = window.location.pathname.replace(/\/index\.html$/i, '/').replace(/\/[^\/]+\.html$/i, '/');
  if (!path.endsWith('/')) path += '/';
  const cleanBaseUrl = origin + path;
  if (!this.state.referralCode || this.state.referralCode === 'EMPTY') {
    this.state.referralCode = Math.random().toString(16).substring(2, 10);
  }
  const refInput = document.getElementById('ref-invite-link');
  if (refInput) {
    refInput.value = `${cleanBaseUrl}?ref=${this.state.referralCode}`;
  }
  const isConn = this.isPlayerConnected();
  const bonusSpins = Math.max(0, parseInt(this.state.bonusWheelSpins || 0, 10));
  const welcomePromoEl = document.getElementById('dashboard-welcome-spins-promo');
  const bannerPrimaryBtn = document.getElementById('btn-banner-action');
  const bannerSigninBtn = document.getElementById('btn-banner-signin');
  const bannerSecondaryBtn = document.getElementById('btn-banner-faucet');
  const bannerBonusSpinsBtn = document.getElementById('btn-banner-bonus-spins');
  if (welcomePromoEl) {
    welcomePromoEl.style.display = isConn ? 'none' : 'flex';
  }
  if (bannerSigninBtn) {
    bannerSigninBtn.style.display = isConn ? 'none' : 'inline-flex';
    if (!isConn) bannerSigninBtn.textContent = '🎁 Sign In — 5 Free Spins';
  }
  if (bannerBonusSpinsBtn) {
    if (isConn && bonusSpins > 0) {
      bannerBonusSpinsBtn.style.display = 'inline-flex';
      bannerBonusSpinsBtn.textContent = `🎡 Bonus Wheel (${bonusSpins} Free)`;
    } else {
      bannerBonusSpinsBtn.style.display = 'none';
    }
  }
  if (bannerPrimaryBtn) {
    if (isConn) {
      bannerPrimaryBtn.setAttribute('onclick', "switchTab('faucet')");
      bannerPrimaryBtn.textContent = 'Claim 24h Faucet';
    } else {
      bannerPrimaryBtn.setAttribute('onclick', "if(window.launchInstantDemo){ window.launchInstantDemo(); } else { switchTab('games', 'earn'); }");
      bannerPrimaryBtn.textContent = 'Play Free Now';
    }
  }
  if (bannerSecondaryBtn) {
    if (isConn) {
      bannerSecondaryBtn.setAttribute('onclick', "switchTab('games', 'earn')");
      bannerSecondaryBtn.textContent = 'Play Arcade Games';
    } else {
      bannerSecondaryBtn.setAttribute('onclick', "switchTab('faucet')");
      bannerSecondaryBtn.textContent = '24h Faucet';
    }
  }
  const dashRefAuth = document.getElementById('dashboard-ref-auth-row');
  const dashRefGuest = document.getElementById('dashboard-ref-guest-row');
  if (dashRefAuth) dashRefAuth.style.display = isConn ? 'flex' : 'none';
  if (dashRefGuest) dashRefGuest.style.display = isConn ? 'none' : 'flex';

  const heroCopyRefBtn = document.getElementById('btn-hero-copy-ref');
  if (heroCopyRefBtn) heroCopyRefBtn.style.display = isConn ? 'inline-flex' : 'none';

  const profileQuickCopyRefBtn = document.getElementById('btn-profile-quick-copy-ref');
  if (profileQuickCopyRefBtn) profileQuickCopyRefBtn.style.display = isConn ? 'inline-flex' : 'none';

  const dashRef = document.getElementById('dashboard-ref-link');
  if (dashRef && isConn) {
    dashRef.value = `${cleanBaseUrl}?ref=${this.state.referralCode}`;
  }

  this.updateQuickStartStrip();
  
  const l1 = document.getElementById('ref-level-1-count');
  const l2 = document.getElementById('ref-level-2-count');
  const l3 = document.getElementById('ref-level-3-count');
  const l4 = document.getElementById('ref-level-4-count');
  if (l1 && l2 && l3 && l4) {
    l1.innerText = this.state.referralsL1 || 0;
    l2.innerText = this.state.referralsL2 || 0;
    l3.innerText = this.state.referralsL3 || 0;
    l4.innerText = this.state.referralsL4 || 0;
  }

  const refUnclaimedEl = document.getElementById('ref-stat-unclaimed');
  if (refUnclaimedEl) {
    refUnclaimedEl.innerText = `${parseFloat(this.state.unclaimedReferralPgt || 0).toFixed(2)} PGT`;
  }
  const refCommissionEl = document.getElementById('ref-stat-commission');
  if (refCommissionEl) {
    refCommissionEl.innerText = `${parseFloat(this.state.totalReferralCommission || 0).toFixed(2)} PGT`;
  }

  // Render Referred Downline Ledger list via feature module
  if (typeof window.renderReferralLedger === 'function') {
    try {
      window.renderReferralLedger();
    } catch (err) {
      console.warn("Failed to render referral ledger:", err);
    }
  }
  
  // Inventory Badge
  const totalInventoryCount = ((this.state.ownedNfts || []).length) + ((this.state.crateNfts || []).length);
  const invBadge = document.getElementById('inventory-count-badge');
  if (invBadge) invBadge.innerText = totalInventoryCount;

  // Profile updates sync
  syncProfileView();

  // Roshambo, Blackjack & Slots sync
  updateRoshamboWagerLabels();
  if (typeof window.updateBlackjackWagerLabels === 'function') window.updateBlackjackWagerLabels();
  if (typeof window.updateSlotsWagerLabels === 'function') window.updateSlotsWagerLabels();

  // Live Arcade HUD boost labels sync
  const nftMult = 1 + ((multis.nftGameMultiplier || 0) / 100);
  const hudIsVip = this.isVipActive();
  const hudVipLevel = typeof this.getVipLevel === 'function' ? this.getVipLevel() : (hudIsVip ? 2 : 0);
  const vipMult = hudIsVip ? (hudVipLevel >= 2 ? 2.0 : 1.5) : 1.0;
  const ambMult = !!this.state.isAmbassador ? 2.0 : 1.0;
  const apexMult = (multis.isApexUnlocked || multis.isSeason1ApexUnlocked) ? 1.5 : 1.0;
  const baseArcadeMult = nftMult * vipMult * ambMult * apexMult;
  const getFeatMult = (key) => (typeof window !== 'undefined' && typeof window.getFeaturedMultiplierForGame === 'function')
    ? window.getFeaturedMultiplierForGame(key)
    : 1.0;
  const formatBoostHtml = (mult, featMult) => {
    const featBadge = featMult > 1.0 ? ' <span style="color:#00ff88; font-size:0.75rem;">(⭐ +10%)</span>' : '';
    return `${mult.toFixed(2)}x${featBadge}`;
  };

  // Astro-Dodge also applies the equipped NFT Starship earn multiplier
  let astroStarshipMult = 1.0;
  if (typeof window !== 'undefined' && window.PolyHangar && typeof window.PolyHangar.getEquippedStarshipBoosts === 'function') {
    const shipBoosts = window.PolyHangar.getEquippedStarshipBoosts();
    const shipMultVal = Number(shipBoosts && (shipBoosts.tierEarnMultiplier || shipBoosts.earnMultiplier) || 1.0);
    if (shipBoosts && shipBoosts.isEquipped && shipMultVal > 1.0) {
      astroStarshipMult = shipMultVal;
    }
  }
  const astroBoostEl = document.getElementById('game-nft-boost-label');
  if (astroBoostEl) {
    const astroFeatMult = getFeatMult('astrododge');
    astroBoostEl.innerHTML = formatBoostHtml(baseArcadeMult * astroStarshipMult * astroFeatMult, astroFeatMult);
  }

  [
    ['invaders-nft-boost-label', 'invaders'],
    ['drift-nft-boost-label', 'drift'],
    ['stacker-nft-boost-label', 'stacker'],
    ['bubble-nft-boost-label', 'bubble']
  ].forEach(([id, gKey]) => {
    const el = document.getElementById(id);
    if (el) {
      const featMult = getFeatMult(gKey);
      el.innerHTML = formatBoostHtml(baseArcadeMult * featMult, featMult);
    }
  });

  if (typeof window !== 'undefined' && window.PolyArcadeHost && typeof window.PolyArcadeHost.refreshMultiplierPill === 'function') {
    window.PolyArcadeHost.refreshMultiplierPill();
  }

  // Faucet Navigation Ready Badge Sync
  if (typeof window !== 'undefined' && typeof window.checkFaucetCooldown === 'function') {
    try {
      window.checkFaucetCooldown();
    } catch (err) {
      console.warn('[PolyState.syncUI] checkFaucetCooldown notice:', err);
    }
  }

  // VIP POL Faucet UI & Timer Sync
  if (typeof window !== 'undefined') {
    if (typeof window.checkVipFaucetCooldown === 'function') {
      try {
        window.checkVipFaucetCooldown();
      } catch (err) {
        console.warn('[PolyState.syncUI] checkVipFaucetCooldown notice:', err);
      }
    }
    if (typeof window.renderVipFaucetUI === 'function') {
      try {
        window.renderVipFaucetUI();
      } catch (err) {
        console.warn('[PolyState.syncUI] renderVipFaucetUI notice:', err);
      }
    }
  }
}

export function updateQuickStartStripUI() {
  const strip = document.getElementById('dashboard-quickstart-strip');
  if (!strip) return;

  let dismissed = false;
  let dailyLocalDone = false;
  let refCopied = false;
  try {
    dismissed = localStorage.getItem('pg_quickstart_dismissed') === '1';
    dailyLocalDone = localStorage.getItem('pg_qs_daily_done') === '1';
    refCopied = localStorage.getItem('pg_qs_ref_copied') === '1';
  } catch (_) {}

  if (!this.isPlayerConnected() || dismissed) {
    strip.style.display = 'none';
    return;
  }

  const st = this.state || {};
  const cachedHub = (typeof window !== 'undefined' && typeof window.getCachedDailyHubStatus === 'function')
    ? window.getCachedDailyHubStatus()
    : null;

  const faucetDone = Boolean(st.lastClaimTime);
  const arcadeDone = Boolean(
    (st.weeklyGamesPlayed || 0) > 0 ||
    (st.questGamesPlayed || 0) > 0 ||
    (st.highScore || 0) > 0 ||
    (st.invadersHighScore || 0) > 0 ||
    (st.driftHighScore || 0) > 0 ||
    (st.runnerHighScore || 0) > 0 ||
    (st.bubbleHighScore || 0) > 0 ||
    (st.stackerHighScore || 0) > 0 ||
    (st.skeetHighScore || 0) > 0 ||
    (st.defenseHighScore || 0) > 0 ||
    (st.q2048HighScore || 0) > 0 ||
    (st.tetrisHighScore || 0) > 0
  );
  const dailyDone = Boolean(
    (cachedHub && ((cachedHub.wordle && (cachedHub.wordle.is_solved || cachedHub.wordle.claimed)) || (cachedHub.sudoku && cachedHub.sudoku.is_completed))) ||
    (st.dailyLogicStreak || 0) > 0 ||
    dailyLocalDone
  );
  const hasLinkedWallet = Boolean(
    st.linkedWalletAddress &&
    /^0x[a-fA-F0-9]{40}$/.test(st.linkedWalletAddress) &&
    !st.linkedWalletAddress.startsWith('0xpgt') &&
    !st.linkedWalletAddress.startsWith('0xg')
  );
  const walletOrRefDone = hasLinkedWallet || refCopied;

  const steps = [
    ['qs-step-faucet', faucetDone],
    ['qs-step-arcade', arcadeDone],
    ['qs-step-daily', dailyDone],
    ['qs-step-wallet', walletOrRefDone]
  ];

  let doneCount = 0;
  steps.forEach(([id, isDone]) => {
    if (isDone) doneCount++;
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('done', isDone);
    const check = el.querySelector('.quickstart-step-check');
    if (check) check.textContent = isDone ? '✓' : '○';
  });

  if (doneCount >= steps.length) {
    strip.style.display = 'none';
    return;
  }

  const pill = document.getElementById('quickstart-progress-pill');
  if (pill) pill.textContent = `${doneCount} / ${steps.length} Done`;
  const fill = document.getElementById('quickstart-progress-fill');
  if (fill) fill.style.width = `${Math.round((doneCount / steps.length) * 100)}%`;
  strip.style.display = 'block';
}
