import { syncProfileWithDb } from './db-sync.js';
import { authenticateWeb3Wallet, hasValidWeb3Session } from './auth-web3.js';
import { TOKEN_CONTRACT_ADDRESS, NFT_CONTRACT_ADDRESS, TOKEN_1FLR_CONTRACT_ADDRESS, WALLETCONNECT_PROJECT_ID, POLYGON_PUBLIC_RPCS, fetchPolygonJsonRpc, web3Provider, realSigner, setWeb3Provider, setRealSigner } from './config.js';
// WalletConnect is loaded dynamically inside connectWeb3() to prevent
// the esm.sh CDN fetch from crashing the entire module chain on mobile.
import { sfx } from './audio.js';
import { appState } from './state.js';
import { getOwnedNftsFromChain } from '../features/nft.js';

const getAppState = () => (typeof appState !== 'undefined' && appState && appState.state) ? appState : (typeof window !== 'undefined' && window.appState && window.appState.state ? window.appState : null);

// Universal Anti-XSS Sanitizer
export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
if (typeof window !== 'undefined') {
  window.escapeHtml = escapeHtml;
}

// --- Notification Toast Manager ---

export function triggerToast(message, type = 'success') {
  // Suppress outside toast notifications during active arcade gameplay to prevent distraction & UI overlap
  try {
    const activeContainer = document.getElementById('active-game-container');
    const isGameOpen = activeContainer && activeContainer.classList.contains('active-game') && activeContainer.style.display !== 'none';
    const isGameFullscreen = document.body && (
      document.body.classList.contains('game-fullscreen-open') ||
      document.body.classList.contains('mobile-fullscreen-active') ||
      document.body.classList.contains('game-active')
    );
    if (isGameOpen || isGameFullscreen) {
      return;
    }
  } catch (e) {}

  let container = document.getElementById('notification-stack') || document.getElementById('toast-container');
  const fsEl = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement;
  const targetParent = fsEl || document.body;

  if (!container) {
    container = document.createElement('div');
    container.id = 'notification-stack';
    container.className = 'notification-container';
    targetParent.appendChild(container);
  } else if (container.parentElement !== targetParent) {
    targetParent.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `notification ${type}`;
  toast.innerHTML = `
    <span class="notification-content">${message}</span>
    <button class="btn-notification-close" onclick="this.parentElement.remove()">&times;</button>
  `;

  container.appendChild(toast);
  
  // Audio feedback (guarded against browser autoplay restrictions)
  try {
    if (typeof sfx !== 'undefined' && sfx) {
      if (type === 'success' && typeof sfx.playSuccess === 'function') {
        sfx.playSuccess();
      } else if (typeof sfx.playError === 'function') {
        sfx.playError();
      }
    }
  } catch (e) {
    // Audio feedback silent fallback
  }

  // Self destroy
  setTimeout(() => {
    if (toast.parentElement) {
      toast.remove();
    }
  }, 4000);
}

export function openMetaMaskMobileDeepLink() {
  const rawUrl = window.location.href.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const isAndroid = /Android/i.test(navigator.userAgent);
  const universalUrl = `https://metamask.app.link/dapp/${rawUrl}`;
  const androidIntentUrl = `intent://dapp/${rawUrl}#Intent;scheme=metamask;package=io.metamask;end;`;
  
  triggerToast("Opening MetaMask App...", "success");

  try {
    if (isAndroid) {
      // Android Native Intent directly targets io.metamask package, bypassing Chrome activity picker loop
      window.location.href = androidIntentUrl;
    } else {
      // iOS / Universal Link
      window.location.href = universalUrl;
    }
  } catch (e) {
    console.warn("Direct deep link navigation failed:", e);
    window.location.href = universalUrl;
  }

  // Floating fallback button on mobile if auto-redirect is delayed or blocked by browser
  setTimeout(() => {
    if (document.visibilityState === 'visible') {
      const old = document.getElementById('mm-deeplink-fallback-btn');
      if (old) old.remove();

      const fallbackBtn = document.createElement('a');
      fallbackBtn.href = isAndroid ? androidIntentUrl : universalUrl;
      fallbackBtn.style.cssText = 'position:fixed; bottom:24px; left:50%; transform:translateX(-50%); z-index:999999; background:linear-gradient(135deg, #ff8800, #ff5500); color:#ffffff; font-weight:900; padding:14px 28px; border-radius:30px; box-shadow:0 0 20px rgba(255,136,0,0.7); text-decoration:none; font-size:15px; text-align:center; border: 2px solid #ffffff; cursor:pointer; animation: pulse 2s infinite;';
      fallbackBtn.innerText = '🦊 Tap Here to Open MetaMask App';
      fallbackBtn.id = 'mm-deeplink-fallback-btn';
      
      document.body.appendChild(fallbackBtn);

      setTimeout(() => {
        if (fallbackBtn.parentElement) fallbackBtn.remove();
      }, 12000);
    }
  }, 800);
}
window.openMetaMaskMobileDeepLink = openMetaMaskMobileDeepLink;

export function resetWalletModalUI() {
  const tempLoader = document.getElementById('modal-loader-real-web3');
  if (tempLoader) tempLoader.remove();

  const selectState = document.getElementById('wallet-select-state');
  const connectedState = document.getElementById('wallet-connected-state');
  const modalTitle = document.getElementById('wallet-modal-title');

  const activeSt = getAppState();
  const isGoogle = activeSt && activeSt.state && !!(activeSt.state.authUserEmail || (activeSt.state.authProvider === 'google'));
  const isWeb3 = activeSt && activeSt.state && (activeSt.state.authProvider === 'web3' || (activeSt.state.walletConnected && window.realSigner));

  if (isGoogle || isWeb3) {
    if (modalTitle) modalTitle.innerText = isWeb3 ? "Wallet Integrated" : "Account Manager";
    if (selectState) selectState.style.display = 'none';
    if (connectedState) {
      connectedState.style.display = 'block';
      const addrEl = document.getElementById('wallet-addr-full');
      if (addrEl) {
        if (isGoogle) {
          const email = activeSt.state.authUserEmail || 'Connected';
          const linkedW = activeSt.state.linkedWalletAddress;
          const isInternal = (a) => !a || a.startsWith('0xpgt') || a.startsWith('0xg');
          const hasLinked = linkedW && !isInternal(linkedW) && linkedW.length >= 42;

          addrEl.innerHTML = `
            <div style="color: var(--color-success); font-weight: 700; font-size: 1.05rem;">Connected with Google</div>
            <div style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.25rem;">${email}</div>
            ${hasLinked ? `<div style="font-size: 0.75rem; color: var(--color-accent); margin-top: 0.4rem; font-family: monospace;">Linked Wallet: ${linkedW.substring(0, 6)}...${linkedW.substring(linkedW.length - 4)}</div>` : '<div style="font-size: 0.75rem; color: var(--text-dim); margin-top: 0.4rem;">No Web3 Wallet Connected</div>'}
          `;
        } else {
          addrEl.innerText = activeSt.state.walletAddress;
        }
      }

      const btnLinkGoogleModal = document.getElementById('btn-link-google-action');
      if (btnLinkGoogleModal) {
        if (!isGoogle) {
          btnLinkGoogleModal.style.display = 'block';
        } else {
          btnLinkGoogleModal.style.display = 'none';
        }
      }
    }
  } else {
    if (modalTitle) modalTitle.innerText = "Connect Crypto Wallet";
    if (connectedState) connectedState.style.display = 'none';
    if (selectState) selectState.style.display = 'block';

    // Highlight or adapt option cards based on whether window.ethereum is present
    const injectedOpt = document.getElementById('wallet-opt-injected');
    const appOpt = document.getElementById('wallet-opt-metamask-app');
    const hasInjected = typeof window.ethereum !== 'undefined';

    if (injectedOpt) {
      injectedOpt.style.display = hasInjected ? 'flex' : 'flex';
    }
    if (appOpt) {
      appOpt.style.display = hasInjected ? 'none' : 'flex';
    }
  }
}
window.resetWalletModalUI = resetWalletModalUI;

export function preloadWalletConnect() {
  if (window._wcPreloaded || window.globalWCProvider) return;
  window._wcPreloaded = true;
  import('https://esm.sh/@walletconnect/ethereum-provider@2.17.0')
    .then((m) => {
      if (window.POLY_DEBUG) console.log("[WalletConnect] Module pre-cached successfully.");
      const exp = (m && (m.EthereumProvider || m.default)) || m;
      if (exp) window.WalletConnectEthereumProvider = exp;
    })
    .catch(() => {});
}
if (typeof window !== 'undefined') {
  window.preloadWalletConnect = preloadWalletConnect;
}

export function openModal(modalId) {
  sfx.init();

  if (modalId === 'vip' || modalId === 'vip-pass') {
    unlockVipPass();
    return;
  }

  const overlay = document.getElementById(`modal-${modalId}`);
  if (overlay) {
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement;
    const targetParent = fsEl || document.body;
    if (overlay.parentElement !== targetParent) {
      targetParent.appendChild(overlay);
    }
    overlay.classList.add('active');
    overlay.style.pointerEvents = 'auto';
    overlay.style.display = 'flex';
  }

  if (modalId === 'wallet') {
    localStorage.removeItem('polygame_user_logged_out');
    resetWalletModalUI();
    preloadWalletConnect();
    const noticeEl = document.getElementById('mobile-browser-web3-notice');
    if (noticeEl) {
      const isMobileExternal = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) && !window.ethereum;
      noticeEl.style.display = isMobileExternal ? 'block' : 'none';
    }
  }

  if (modalId === 'withdraw') {
    if (typeof window.syncWithdrawModalUI === 'function') {
      window.syncWithdrawModalUI();
    } else {
      const label = document.getElementById('withdraw-available-label');
      if (label) label.innerText = `${appState.state.balancePgt.toFixed(2)} PGT`;
      const input = document.getElementById('withdraw-input-amount');
      if (input) input.value = Math.min(100, Math.floor(appState.state.balancePgt));
    }
  }
}
window.openModal = openModal;

export function unlockVipPass() {
  if (typeof closeModal === 'function') {
    closeModal('vip-lock');
  } else if (typeof window.closeModal === 'function') {
    window.closeModal('vip-lock');
  }

  if (typeof window.switchTab === 'function') {
    window.switchTab('nft');
    if (typeof window.switchNftView === 'function') {
      window.switchNftView('market');
    }
    setTimeout(() => {
      const target = document.getElementById('nft-group-special') || document.getElementById('nft-market-grid');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        target.style.transition = 'box-shadow 0.4s ease';
        target.style.boxShadow = '0 0 25px rgba(255, 215, 0, 0.4)';
        setTimeout(() => {
          if (target) target.style.boxShadow = 'none';
        }, 1500);
      }
    }, 150);
  }
}
window.unlockVipPass = unlockVipPass;

export function openInfoModal(type) {
  const title = document.getElementById('info-modal-title');
  const body = document.getElementById('info-modal-body');
  
  if (!title || !body) return;
  
  if (type === 'privacy') {
    title.innerText = '🛡️ Privacy Policy & Data Protection';
    body.innerHTML = `
      <div style="background: rgba(0, 255, 136, 0.08); border-left: 3px solid var(--color-success); padding: 0.75rem 1rem; border-radius: 0 8px 8px 0; margin-bottom: 1rem; font-size: 0.85rem; color: #e6fff2;">
        <strong>Zero Data Monetization Guarantee:</strong> Polygon Gaming is built on Web3 data minimization. We never sell your data, we never collect private keys, and we do not use third-party advertising cookies.
      </div>

      <h4 style="color: var(--color-primary); margin-bottom: 0.35rem; font-size: 0.95rem;">1. What We Collect</h4>
      <p style="margin-bottom: 0.75rem; font-size: 0.85rem; color: var(--text-muted);">Public Web3 wallet address (<code>0x...</code>), on-chain transaction hashes, game session scores, tournament ranks, and multi-tier referral connections. (Optional: Google email/avatar for social recovery).</p>

      <h4 style="color: var(--color-danger); margin-bottom: 0.35rem; font-size: 0.95rem;">2. What We NEVER Collect</h4>
      <p style="margin-bottom: 0.75rem; font-size: 0.85rem; color: var(--text-muted);">Private keys, seed phrases, wallet passwords, credit card numbers, or physical personal identifiers. External wallets are strictly non-custodial.</p>

      <h4 style="color: var(--color-accent); margin-bottom: 0.35rem; font-size: 0.95rem;">3. GDPR & CCPA Rights</h4>
      <p style="margin-bottom: 1rem; font-size: 0.85rem; color: var(--text-muted);">You retain full right of access, rectification, and erasure ("Right to be Forgotten") for all off-chain profile data. Inactive guest profiles are purged after 12 months.</p>

      <div style="margin-top: 1.25rem; text-align: center; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 1rem;">
        <a href="privacy.html" target="_blank" class="btn-primary" style="display: inline-flex; align-items: center; gap: 0.5rem; text-decoration: none; padding: 0.55rem 1.25rem; font-size: 0.85rem; border-radius: 8px; font-weight: 700;">
          🔒 Open Complete Privacy Policy (Full Document) ↗
        </a>
      </div>
    `;
  } else if (type === 'terms') {
    title.innerText = '📜 Terms of Service & Fair Play';
    body.innerHTML = `
      <div style="background: rgba(0, 240, 255, 0.08); border-left: 3px solid var(--color-accent); padding: 0.75rem 1rem; border-radius: 0 8px 8px 0; margin-bottom: 1rem; font-size: 0.85rem; color: #e2e8f0;">
        <strong>Summary:</strong> By interacting with polygongaming.io or our smart contracts on Polygon, you agree to these Terms. Polygon Gaming is a Web3 entertainment arcade, not an investment platform.
      </div>

      <h4 style="color: var(--color-danger); margin-bottom: 0.35rem; font-size: 0.95rem;">1. Strictly 1 Account & One Game at a Time (Anti-Cheat)</h4>
      <p style="margin-bottom: 0.75rem; font-size: 0.85rem; color: var(--text-muted);">Zero tolerance for multi-accounting, playing multiple games at once across tabs/windows, automated farming bots, sybil networks, cheat engines, or memory tampering. Violations trigger automatic database tripwires, immediate account bans, and forfeiture of unclaimed rewards.</p>

      <h4 style="color: var(--color-warning); margin-bottom: 0.35rem; font-size: 0.95rem;">2. Virtual Assets & Financial Disclaimer</h4>
      <p style="margin-bottom: 0.75rem; font-size: 0.85rem; color: var(--text-muted);">PGT tokens, relics, starships, and NFTs are strictly gameplay utilities and do NOT represent securities, equity, or investments. No expectation of financial profit.</p>

      <h4 style="color: var(--color-success); margin-bottom: 0.35rem; font-size: 0.95rem;">3. Non-Custodial Architecture</h4>
      <p style="margin-bottom: 1rem; font-size: 0.85rem; color: var(--text-muted);">You retain exclusive custody of your external Web3 wallet and keys. On-chain Polygon transactions and gas fees are final and irreversible.</p>

      <div style="margin-top: 1.25rem; text-align: center; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 1rem;">
        <a href="terms.html" target="_blank" class="btn-primary" style="display: inline-flex; align-items: center; gap: 0.5rem; text-decoration: none; padding: 0.55rem 1.25rem; font-size: 0.85rem; border-radius: 8px; font-weight: 700;">
          📜 Open Complete Terms of Service (12 Sections) ↗
        </a>
      </div>
    `;
  } else if (type === 'tokenomics') {
    title.innerText = 'Tokenomics & Distribution';
    body.innerHTML = `
      <h4 style="color: var(--color-warning); margin-bottom: 0.5rem;">PolyGame Token (PGT)</h4>
      <p style="margin-bottom: 1rem;">PGT is the utility, reward, and governance token of the Polygon Gaming ecosystem. Total Max Supply: <strong>1,000,000,000 PGT (1 Billion Tokens)</strong>.</p>
      
      <h5 style="color: var(--color-accent); margin-top: 1rem; margin-bottom: 0.75rem;">📊 Official Token Distribution</h5>
      <div style="display: flex; flex-direction: column; gap: 0.5rem; background: rgba(0, 240, 255, 0.05); border: 1px solid var(--border-cyan); border-radius: 8px; padding: 1rem; margin-bottom: 1.25rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom: 1px dashed rgba(255,255,255,0.1); padding-bottom: 0.4rem;">
          <span>🎮 <strong>Player Rewards & Gameplay</strong></span>
          <strong style="color: var(--color-success); font-size: 1.05rem;">70% (700M PGT)</strong>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom: 1px dashed rgba(255,255,255,0.1); padding-bottom: 0.4rem;">
          <span>📣 <strong>Publicity & Marketing</strong></span>
          <strong style="color: var(--color-accent); font-size: 1.05rem;">10% (100M PGT)</strong>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom: 1px dashed rgba(255,255,255,0.1); padding-bottom: 0.4rem;">
          <span>💻 <strong>Developer & Ecosystem</strong></span>
          <strong style="color: var(--color-warning); font-size: 1.05rem;">10% (100M PGT)</strong>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <a href="https://dapp.quickswap.exchange/swap?type=best&from=ETH&to=0x701100D19b1a93672cfe7291EA455b4220631209&chainId=137" target="_blank" rel="noopener noreferrer" style="color: inherit; text-decoration: none; display: flex; align-items: center; gap: 0.35rem;" title="Trade PGT on QuickSwap">
            <span>💧 <strong>Liquidity Pool</strong> <span style="color: #ff00ff; font-size: 0.75rem;">↗</span></span>
          </a>
          <a href="https://dapp.quickswap.exchange/swap?type=best&from=ETH&to=0x701100D19b1a93672cfe7291EA455b4220631209&chainId=137" target="_blank" rel="noopener noreferrer" style="color: #ff00ff; text-decoration: none; font-size: 1.05rem; font-weight: 700;" title="Trade PGT on QuickSwap">
            10% (100M PGT)
          </a>
        </div>
      </div>

      <ul style="margin-left: 1rem; margin-bottom: 1rem; list-style-type: disc;">
        <li style="margin-bottom: 0.5rem;"><strong>Utility:</strong> Used for Arcade Game rewards, PolySpace fleet mining expeditions, and high-yield APY staking.</li>
        <li style="margin-bottom: 0.5rem;"><strong>Decreasing Emissions:</strong> Token reward distribution automatically reduces over time across faucets and games to curb inflation and support long-term token price growth.</li>
        <li style="margin-bottom: 0.5rem;"><strong>Player-First Distribution:</strong> 70% of total token supply is allocated directly to players via faucets, arcade tournaments, and fleet missions!</li>
      </ul>

      <!-- 10-Year Emission Simulation Box & Visual Chart -->
      <div style="background: rgba(0, 0, 0, 0.4); border: 1px solid rgba(0, 240, 255, 0.3); border-radius: 8px; padding: 1rem; margin-bottom: 1.25rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0.5rem; flex-wrap: wrap; gap: 0.4rem;">
          <strong style="color: var(--color-accent); font-size: 0.9rem;">📉 10-Year Token Distribution Schedule (Simulation)</strong>
          <span style="color: #00ff88; font-weight: 700; font-size: 0.7rem; background: rgba(0,255,136,0.1); border: 1px solid rgba(0,255,136,0.3); padding: 0.15rem 0.5rem; border-radius: 4px;">1.5x Annual Reduction</span>
        </div>
        
        <div style="font-size: 0.75rem; color: var(--text-dim); line-height: 1.4; margin-bottom: 0.85rem; border-left: 3px solid var(--color-accent); padding: 0.4rem 0.6rem; background: rgba(0, 240, 255, 0.04); border-radius: 0 4px 4px 0;">
          ℹ️ <strong>Economic Simulation Model:</strong> Assumes a baseline of 1,000 active players compounding at +20% annually with an annual 1.5x reward reduction across faucets & leaderboards. <em>Actual distribution timeline and circulating supply will vary dynamically depending on the total number of active players and gameplay volume.</em>
        </div>

        <!-- Visual Bar Chart Graph -->
        <div style="display: flex; flex-direction: column; gap: 0.45rem; margin-bottom: 1rem; font-size: 0.75rem;">
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span style="width: 48px; color: var(--text-muted); font-weight: 700;">Year 1</span>
            <div style="flex-grow: 1; background: rgba(255,255,255,0.06); border-radius: 4px; height: 14px; overflow: hidden; display: flex;">
              <div style="width: 100%; background: linear-gradient(90deg, #00f0ff, #00ff88); height: 100%; border-radius: 4px;"></div>
            </div>
            <span style="width: 75px; text-align: right; color: var(--color-accent); font-weight: 800;">109.2M PGT</span>
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span style="width: 48px; color: var(--text-muted); font-weight: 700;">Year 2</span>
            <div style="flex-grow: 1; background: rgba(255,255,255,0.06); border-radius: 4px; height: 14px; overflow: hidden; display: flex;">
              <div style="width: 73.3%; background: linear-gradient(90deg, #00f0ff, #00ff88); height: 100%; border-radius: 4px;"></div>
            </div>
            <span style="width: 75px; text-align: right; color: var(--color-accent); font-weight: 800;">80.1M PGT</span>
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span style="width: 48px; color: var(--text-muted); font-weight: 700;">Year 3</span>
            <div style="flex-grow: 1; background: rgba(255,255,255,0.06); border-radius: 4px; height: 14px; overflow: hidden; display: flex;">
              <div style="width: 54.2%; background: linear-gradient(90deg, #00f0ff, #00ff88); height: 100%; border-radius: 4px;"></div>
            </div>
            <span style="width: 75px; text-align: right; color: var(--color-accent); font-weight: 800;">59.2M PGT</span>
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span style="width: 48px; color: var(--text-muted); font-weight: 700;">Year 4</span>
            <div style="flex-grow: 1; background: rgba(255,255,255,0.06); border-radius: 4px; height: 14px; overflow: hidden; display: flex;">
              <div style="width: 40.4%; background: linear-gradient(90deg, #00f0ff, #00ff88); height: 100%; border-radius: 4px;"></div>
            </div>
            <span style="width: 75px; text-align: right; color: var(--color-accent); font-weight: 800;">44.1M PGT</span>
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span style="width: 48px; color: var(--text-muted); font-weight: 700;">Year 5</span>
            <div style="flex-grow: 1; background: rgba(255,255,255,0.06); border-radius: 4px; height: 14px; overflow: hidden; display: flex;">
              <div style="width: 30.4%; background: linear-gradient(90deg, #00f0ff, #00ff88); height: 100%; border-radius: 4px;"></div>
            </div>
            <span style="width: 75px; text-align: right; color: var(--color-accent); font-weight: 800;">33.2M PGT</span>
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span style="width: 48px; color: var(--text-muted); font-weight: 700;">Year 7</span>
            <div style="flex-grow: 1; background: rgba(255,255,255,0.06); border-radius: 4px; height: 14px; overflow: hidden; display: flex;">
              <div style="width: 17.5%; background: linear-gradient(90deg, #00f0ff, #00ff88); height: 100%; border-radius: 4px;"></div>
            </div>
            <span style="width: 75px; text-align: right; color: var(--color-accent); font-weight: 800;">19.1M PGT</span>
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span style="width: 48px; color: var(--text-muted); font-weight: 700;">Year 10</span>
            <div style="flex-grow: 1; background: rgba(255,255,255,0.06); border-radius: 4px; height: 14px; overflow: hidden; display: flex;">
              <div style="width: 8.0%; background: linear-gradient(90deg, #00f0ff, #00ff88); height: 100%; border-radius: 4px;"></div>
            </div>
            <span style="width: 75px; text-align: right; color: var(--color-accent); font-weight: 800;">8.8M PGT</span>
          </div>
        </div>

        <!-- Summary Metric Boxes -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 0.5rem; text-align: center; font-size: 0.75rem;">
          <div style="background: rgba(0, 255, 136, 0.08); border: 1px solid rgba(0, 255, 136, 0.25); border-radius: 6px; padding: 0.45rem;">
            <div style="color: var(--text-dim); font-size: 0.68rem;">10-Year Distributed</div>
            <strong style="color: #00ff88; font-size: 0.9rem;">~404.7M PGT</strong>
            <div style="color: var(--text-dim); font-size: 0.62rem;">(57.8% of Pool)</div>
          </div>
          <div style="background: rgba(0, 240, 255, 0.08); border: 1px solid rgba(0, 240, 255, 0.25); border-radius: 6px; padding: 0.45rem;">
            <div style="color: var(--text-dim); font-size: 0.68rem;">Remaining Reserve</div>
            <strong style="color: var(--color-accent); font-size: 0.9rem;">~295.3M PGT</strong>
            <div style="color: var(--text-dim); font-size: 0.62rem;">(Permanent Runway)</div>
          </div>
          <div style="background: rgba(255, 170, 0, 0.08); border: 1px solid rgba(255, 170, 0, 0.25); border-radius: 6px; padding: 0.45rem;">
            <div style="color: var(--text-dim); font-size: 0.68rem;">Active Players</div>
            <strong style="color: var(--color-warning); font-size: 0.9rem;">1,000 ➔ 5,160+</strong>
            <div style="color: var(--text-dim); font-size: 0.62rem;">(+20% Compound)</div>
          </div>
        </div>
      </div>

      <div style="background: rgba(0,0,0,0.3); border: 1px solid var(--border-cyan); border-radius: 6px; padding: 0.75rem; font-size: 0.85rem; word-break: break-all;">
        <div style="color: var(--text-dim); margin-bottom: 0.25rem;">⚡ Polygon Smart Contract Address:</div>
        <a href="https://polygonscan.com/token/0x701100D19b1a93672cfe7291EA455b4220631209" target="_blank" rel="noopener noreferrer" style="color: var(--color-primary); font-family: monospace; font-weight: 700; text-decoration: underline;">
          0x701100D19b1a93672cfe7291EA455b4220631209
        </a>
      </div>
    `;
  } else if (type === 'contact') {
    title.innerText = 'Contact Us & Official Support';
    body.innerHTML = `
      <div style="margin-bottom: 1.25rem;">
        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem;">
          <span style="font-size: 1.2rem;">💬</span>
          <h4 style="color: #5865F2; margin: 0; font-size: 1.05rem;">Official Discord Community</h4>
        </div>
        <p style="color: var(--text-muted); font-size: 0.85rem; line-height: 1.4; margin-bottom: 0.75rem;">
          The fastest way to get in touch with our team for 24/7 community assistance, technical support, bug reports, and direct contact with the Founder:
        </p>
        <a href="https://discord.gg/bdeK7Kv8Y2" target="_blank" rel="noopener noreferrer" style="display: inline-flex; align-items: center; gap: 0.4rem; background: #5865F2; color: #fff; text-decoration: none; font-weight: 700; padding: 0.5rem 1rem; border-radius: 6px; font-size: 0.85rem;">
          Join Discord Community (discord.gg/bdeK7Kv8Y2) ↗
        </a>
      </div>

      <div style="border-top: 1px solid var(--border-glass); padding-top: 1rem; margin-bottom: 1.25rem;">
        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem;">
          <span style="font-size: 1.2rem;">✉️</span>
          <h4 style="color: var(--color-primary); margin: 0; font-size: 1.05rem;">Direct Email Inquiries</h4>
        </div>
        <p style="color: var(--text-muted); font-size: 0.85rem; line-height: 1.4; margin-bottom: 0.75rem;">
          For business partnerships, sponsorship opportunities, account recovery, or security disclosures:
        </p>
        <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
          <a href="mailto:posscrypto@gmail.com" style="color: #fff; font-family: monospace; font-weight: 700; background: rgba(0, 240, 255, 0.08); border: 1px solid var(--border-cyan); padding: 0.45rem 0.8rem; border-radius: 6px; text-decoration: none; font-size: 0.9rem;">
            posscrypto@gmail.com
          </a>
          <button class="btn-secondary" onclick="copyToClipboard('posscrypto@gmail.com', 'Email Address')" style="font-size: 0.8rem; padding: 0.45rem 0.75rem;">
            📋 Copy
          </button>
        </div>
      </div>

      <div style="border-top: 1px solid var(--border-glass); padding-top: 1rem;">
        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem;">
          <span style="font-size: 1.15rem; font-weight: 900;">𝕏</span>
          <h4 style="color: #fff; margin: 0; font-size: 1.05rem;">Official X (Twitter)</h4>
        </div>
        <p style="color: var(--text-muted); font-size: 0.85rem; line-height: 1.4; margin-bottom: 0.75rem;">
          Follow the founder's official X account for live platform updates, game announcements, and DMs:
        </p>
        <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
          <a href="https://x.com/PossCrypto" target="_blank" rel="noopener noreferrer" style="color: #fff; font-family: monospace; font-weight: 700; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.3); padding: 0.45rem 0.8rem; border-radius: 6px; text-decoration: none; font-size: 0.9rem;">
            @PossCrypto ↗
          </a>
          <button class="btn-secondary" onclick="copyToClipboard('@PossCrypto', 'X Handle')" style="font-size: 0.8rem; padding: 0.45rem 0.75rem;">
            📋 Copy
          </button>
        </div>
      </div>
    `;
  }
  
  openModal('info');
}
window.openInfoModal = openInfoModal;

export function closeModal(modalId) {
  if (modalId) {
    const overlay = document.getElementById(`modal-${modalId}`);
    if (overlay) {
      overlay.classList.remove('active');
      overlay.style.pointerEvents = 'none';
      overlay.style.display = 'none';
      if (overlay.parentElement !== document.body) {
        document.body.appendChild(overlay);
      }
    }
    if (modalId === 'withdraw' && typeof window.resetWithdrawTurnstile === 'function') {
      window.resetWithdrawTurnstile();
    }
    if (modalId === 'captcha' && typeof window.cleanupFaucetTurnstile === 'function') {
      window.cleanupFaucetTurnstile();
    }
    if (modalId === 'turnstile-arcade' && window.arcadeSecurity && typeof window.arcadeSecurity.abortVerification === 'function') {
      window.arcadeSecurity.abortVerification();
    }
    if (modalId === 'hyperdrive-boost' && window.polySpace && typeof window.polySpace.stopHyperdriveLoop === 'function') {
      window.polySpace.stopHyperdriveLoop();
    }
  } else {
    // Only sweep unactive modal overlays if no specific modal ID passed
    document.querySelectorAll('.modal-overlay:not(.active)').forEach(el => {
      el.style.pointerEvents = 'none';
      el.style.display = 'none';
      if (el.parentElement !== document.body) {
        document.body.appendChild(el);
      }
    });
  }
}
window.closeModal = closeModal;

// Global HTML5 Fullscreen Modal & Toast Top-Layer Sync
if (typeof document !== 'undefined') {
  const syncFullscreenTopLayers = () => {
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement;
    if (!fsEl) {
      document.querySelectorAll('.modal-overlay, .notification-container').forEach(el => {
        if (el.parentElement !== document.body) {
          document.body.appendChild(el);
        }
      });
    } else {
      document.querySelectorAll('.modal-overlay.active, .notification-container').forEach(el => {
        if (el.parentElement !== fsEl) {
          fsEl.appendChild(el);
        }
      });
    }
  };

  ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach(evt => {
    document.addEventListener(evt, syncFullscreenTopLayers);
  });
}

const isRealEvmAddress = (addr) => addr && typeof addr === 'string' && !addr.startsWith('0xpgt') && !addr.startsWith('0xg') && /^0x[a-fA-F0-9]{40}$/.test(addr);

// Global Direct JSON-RPC Helpers for Mobile & Desktop
export async function getDirectPolygonPOLBalance(address) {
  if (!isRealEvmAddress(address)) return 0.0;

  // 1. Try injected provider (MetaMask) fast-path if available
  if (typeof window !== 'undefined' && window.ethereum) {
    try {
      const res = await window.ethereum.request({
        method: 'eth_getBalance',
        params: [address.toLowerCase(), 'latest']
      });
      if (res) {
        return parseFloat(ethers.formatEther(BigInt(res)));
      }
    } catch (e) {}
  }

  const result = await fetchPolygonJsonRpc('eth_getBalance', [address.toLowerCase(), 'latest'], 4000);
  if (result) {
    try {
      return parseFloat(ethers.formatEther(BigInt(result)));
    } catch (_) {}
  }
  return 0.0;
}
window.getDirectPolygonPOLBalance = getDirectPolygonPOLBalance;

export async function getDirectPolygonPGTBalance(address) {
  if (!isRealEvmAddress(address)) return 0.0;
  const pgtAddress = TOKEN_CONTRACT_ADDRESS || "0x701100D19b1a93672cfe7291EA455b4220631209";
  const cleanAddr = address.toLowerCase().replace('0x', '').padStart(64, '0');
  const dataHex = '0x70a08231' + cleanAddr; // balanceOf(address)

  // 1. Try injected provider (MetaMask) fast-path if available
  if (typeof window !== 'undefined' && window.ethereum) {
    try {
      const res = await window.ethereum.request({
        method: 'eth_call',
        params: [{ to: pgtAddress, data: dataHex }, 'latest']
      });
      if (res && res !== '0x') {
        return parseFloat(ethers.formatUnits(BigInt(res), 18));
      }
    } catch (e) {}
  }

  const result = await fetchPolygonJsonRpc('eth_call', [{ to: pgtAddress, data: dataHex }, 'latest'], 4000);
  if (result) {
    try {
      return parseFloat(ethers.formatUnits(BigInt(result), 18));
    } catch (_) {}
  }
  return 0.0;
}
window.getDirectPolygonPGTBalance = getDirectPolygonPGTBalance;

export async function getDirectPolygon1FLRBalance(address) {
  if (!isRealEvmAddress(address)) return 0.0;
  const flrAddress = TOKEN_1FLR_CONTRACT_ADDRESS || "0x5f0197Ba06860DaC7e31258BdF749F92b6a636d4";
  if (!flrAddress || flrAddress.length !== 42) return 0.0;
  const cleanAddr = address.toLowerCase().replace('0x', '').padStart(64, '0');
  const dataHex = '0x70a08231' + cleanAddr; // balanceOf(address)

  const result = await fetchPolygonJsonRpc('eth_call', [{ to: flrAddress, data: dataHex }, 'latest'], 4000);
  if (result) {
    try {
      return parseFloat(ethers.formatUnits(BigInt(result), 18));
    } catch (_) {}
  }
  return 0.0;
}
window.getDirectPolygon1FLRBalance = getDirectPolygon1FLRBalance;

// Connect real wallet via MetaMask or WalletConnect
export async function connectWeb3(isAutoConnect = false, forceWalletConnect = false) {
    if (typeof ethers === 'undefined') {
      if (!isAutoConnect) triggerToast("Web3 tools not loaded!", "error");
      return;
    }

    if (window._isConnectingWeb3) {
      if (window.POLY_DEBUG) console.log("[connectWeb3] Connection request already in progress. Ignoring duplicate call.");
      return;
    }
    window._isConnectingWeb3 = true;

    try {
      if (isAutoConnect && localStorage.getItem('polygame_user_logged_out') === 'true') {
        if (window.POLY_DEBUG) console.log("[connectWeb3] Auto-connect skipped because user explicitly logged out.");
        return;
      }
      if (!isAutoConnect) {
        localStorage.removeItem('polygame_user_logged_out');
      }
    
      const selectState = document.getElementById('wallet-select-state');
      const connectedState = document.getElementById('wallet-connected-state');
      const modalTitle = document.getElementById('wallet-modal-title');

      // Clean any existing loader first
      const existingLoader = document.getElementById('modal-loader-real-web3');
      if (existingLoader) existingLoader.remove();

      // Close wallet modal overlay immediately so native popup stream opens cleanly without backdrop conflicts
      if (!isAutoConnect) {
        closeModal('wallet');
      }
    
      let providerToUse = null;
      let primaryAddress = null;

      const isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      const isMetaMaskAppBrowser = typeof window.ethereum !== 'undefined' && (window.ethereum.isMetaMask || navigator.userAgent.includes('MetaMask'));

      // 1. Injected Provider Path (Desktop Extensions & MetaMask Mobile App Browser ONLY)
      if (typeof window.ethereum !== 'undefined' && !forceWalletConnect && (!isMobileDevice || isMetaMaskAppBrowser)) {
        let injected = window.ethereum;
        if (window.ethereum.providers && window.ethereum.providers.length > 0) {
          injected = window.ethereum.providers.find(p => p.isMetaMask) || window.ethereum.providers[0];
        }

        try {
          const methodToUse = isAutoConnect ? 'eth_accounts' : 'eth_requestAccounts';
          let accounts = [];
          
          // Wrap request in a timeout Promise.race to prevent mobile browser hang when extension/app doesn't respond
          const requestPromise = (injected.request)
            ? injected.request({ method: methodToUse })
            : (typeof injected.enable === 'function' ? injected.enable() : Promise.reject("Provider enable missing"));

          const timeoutMs = isAutoConnect ? 4000 : 10000;
          const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => {
              reject(new Error("Wallet connection timed out after 10 seconds."));
            }, timeoutMs);
          });

          try {
            accounts = await Promise.race([requestPromise, timeoutPromise]);
          } catch (rErr) {
            if (!isAutoConnect && typeof injected.enable === 'function' && !rErr.message?.includes('timed out')) {
              accounts = await injected.enable();
            } else {
              throw rErr;
            }
          }

          if (isAutoConnect && (!accounts || accounts.length === 0)) {
            resetWalletModalUI();
            return;
          }
          providerToUse = injected;
          if (accounts && accounts.length > 0) primaryAddress = accounts[0];
        } catch (reqErr) {
          if (isAutoConnect) {
            resetWalletModalUI();
            return;
          }
          const errMsg = (reqErr && reqErr.message) ? reqErr.message.toLowerCase() : '';
          const errCode = reqErr ? reqErr.code : null;
          if (errCode === -32002 || errMsg.includes('already pending')) {
            triggerToast("Wallet request pending! Please check your wallet window/app to approve.", "error");
            throw new Error("Connection request pending.");
          }
          
          // Mobile browser / Brave Shields fallback to WalletConnect modal
          console.warn("Injected wallet request failed or timed out. Falling back to WalletConnect modal...", reqErr);
          triggerToast("Opening WalletConnect modal...", "info");
          window._isConnectingWeb3 = false;
          return connectWeb3(false, true);
        }
      } 
      // 2. WalletConnect Path (For Chrome Mobile / External Wallets / Explicit WalletConnect)
      else {
        // If user tapped "MetaMask (In-Browser / Extension)" on Chrome Mobile where window.ethereum is undefined
        if (!forceWalletConnect && typeof window.ethereum === 'undefined') {
          triggerToast("Opening WalletConnect modal...", "info");
          window._isConnectingWeb3 = false;
          return connectWeb3(false, true);
        }

        closeModal('wallet');
        triggerToast("Initializing WalletConnect...", "info");

        let ProviderClass = window.WalletConnectEthereumProvider || window.EthereumProvider;
        if (ProviderClass && ProviderClass.EthereumProvider) ProviderClass = ProviderClass.EthereumProvider;
        if (ProviderClass && ProviderClass.default) ProviderClass = ProviderClass.default;

        if (!ProviderClass || typeof ProviderClass.init !== 'function') {
          const cdnUrls = [
            'https://esm.sh/@walletconnect/ethereum-provider@2.17.0',
            'https://esm.sh/@walletconnect/ethereum-provider@2.23.10?bundle'
          ];

          for (const url of cdnUrls) {
            try {
              const wcModule = await import(url);
              const exp = (wcModule && (wcModule.EthereumProvider || wcModule.default)) || wcModule;
              if (exp && typeof exp.init === 'function') {
                ProviderClass = exp;
                window.WalletConnectEthereumProvider = exp;
                break;
              }
            } catch (importErr) {
              console.warn(`[WalletConnect] Failed loading from ${url}:`, importErr);
            }
          }
        }
        
        if (!ProviderClass || typeof ProviderClass.init !== 'function') {
          console.error("WalletConnect module could not be initialized.");
          triggerToast("Unable to load WalletConnect. Please check your connection and try again.", "error");
          resetWalletModalUI();
          return;
        }

        // Use existing active provider session if already connected
        if (window.globalWCProvider && window.globalWCProvider.session) {
          providerToUse = window.globalWCProvider;
        } else {
          if (window.globalWCProvider) {
            try {
              await window.globalWCProvider.disconnect();
            } catch (e) {}
            window.globalWCProvider = null;
          }

          const activeProjectId = (typeof WALLETCONNECT_PROJECT_ID !== 'undefined' && WALLETCONNECT_PROJECT_ID) 
            ? WALLETCONNECT_PROJECT_ID 
            : '00950c9a536e980dd84dbc015411baa7';

          const wcInitConfig = {
            projectId: activeProjectId,
            showQrModal: true,
            chains: [137], // Polygon Mainnet
            optionalChains: [137, 1],
            rpcMap: {
              137: 'https://polygon-bor-rpc.publicnode.com',
              1: 'https://ethereum-rpc.publicnode.com'
            },
            metadata: {
              name: 'PolyGame',
              description: 'Play-to-Earn Web3 Arcade Gaming Portal',
              url: typeof window !== 'undefined' ? window.location.origin : 'https://polygongaming.io',
              icons: [(typeof window !== 'undefined' ? window.location.origin : 'https://polygongaming.io') + '/src/assets/logo.svg']
            },
            qrModalOptions: {
              themeMode: 'dark'
            }
          };

          const wcProvider = await ProviderClass.init(wcInitConfig);
          window.globalWCProvider = wcProvider;

          if (!wcProvider || typeof wcProvider.connect !== 'function') {
            window.globalWCProvider = null;
            triggerToast("Failed to initialize WalletConnect.", "error");
            resetWalletModalUI();
            return;
          }

          try {
            await wcProvider.connect();
            providerToUse = wcProvider;
          } catch (connErr) {
            window.globalWCProvider = null;
            resetWalletModalUI();
            const msg = (connErr && connErr.message) ? connErr.message : String(connErr);
            if (window.POLY_DEBUG) console.log("[WalletConnect] Connection request ended:", msg);
            triggerToast("WalletConnect connection cancelled.", "info");
            return;
          }
        }
      }

      setWeb3Provider(new ethers.BrowserProvider(providerToUse));

      let address = primaryAddress;
      if (!address && providerToUse.accounts && providerToUse.accounts.length > 0) {
        address = providerToUse.accounts[0];
      }

      if (!address && providerToUse.request) {
        try {
          const accs = await providerToUse.request({ method: 'eth_accounts' });
          if (accs && accs.length > 0) address = accs[0];
        } catch (e) {}
      }

      try {
        const signer = await web3Provider.getSigner();
        if (signer) {
          setRealSigner(signer);
          if (!address) address = await signer.getAddress();
        }
      } catch (signerErr) {
        console.warn("web3Provider.getSigner() warning, falling back to direct address:", signerErr);
      }

      if (!address || !isRealEvmAddress(address)) {
        throw new Error("Unable to retrieve a valid Web3 wallet address from provider.");
      }

      address = address.toLowerCase();

      // Cryptographic Web3 Signature Authentication (7-Day SIWE Session)
      const currentSigner = realSigner || (web3Provider ? await web3Provider.getSigner() : null);
      const isAuthenticated = await authenticateWeb3Wallet(address, currentSigner, isAutoConnect, providerToUse);
      if (!isAuthenticated) {
        if (isAutoConnect) {
          if (window.POLY_DEBUG) console.log(`[connectWeb3] Auto-connect silently paused for unauthenticated session (${address}).`);
          resetWalletModalUI();
          return;
        }
        throw new Error("Wallet ownership verification could not be completed.");
      }

      // Persist state immediately upon verified wallet connection
      const activeSt = getAppState();
      if (activeSt && activeSt.state) {
        activeSt.state.walletConnected = true;
        activeSt.state.linkedWalletAddress = address;
        if (!activeSt.state.authUserId && !activeSt.state.authUserEmail) {
          activeSt.state.walletProvider = 'metamask';
          activeSt.state.walletAddress = address;
        }
        if (typeof activeSt.save === 'function') activeSt.save();
      }

      // Auto-switch wallet to Polygon Mainnet (Chain 137 / 0x89) for injected window.ethereum
      if (providerToUse === window.ethereum && providerToUse.request) {
        try {
          const chainId = await providerToUse.request({ method: 'eth_chainId' }).catch(() => null);
          if (chainId && chainId !== '0x89' && chainId !== '137') {
            try {
              await providerToUse.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: '0x89' }]
              });
            } catch (switchError) {
              const code = switchError ? switchError.code : null;
              if (code === 4902 || code === -32603 || code === 4001) {
                try {
                  await providerToUse.request({
                    method: 'wallet_addEthereumChain',
                    params: [{
                      chainId: '0x89',
                      chainName: 'Polygon Mainnet',
                      nativeCurrency: { name: 'POL', symbol: 'POL', decimals: 18 },
                      rpcUrls: POLYGON_PUBLIC_RPCS.slice(0, 2),
                      blockExplorerUrls: ['https://polygonscan.com/']
                    }]
                  });
                } catch (addErr) {
                  console.warn("Polygon network add warning:", addErr);
                }
              }
            }
          }
        } catch (err) {
          console.warn("Polygon network switch error:", err);
        }
      }

      if (modalTitle) modalTitle.innerText = "Connecting Ledger...";
      if (!isAutoConnect) triggerToast("Reading token balances...", "success");

      // Fetch POL, PGT, 1FLR balances in parallel via fast direct JSON-RPC (<100ms)
      const [maticBalance, pgtBalance, flrBalance] = await Promise.all([
        getDirectPolygonPOLBalance(address).catch(() => 0),
        getDirectPolygonPGTBalance(address).catch(() => 0),
        getDirectPolygon1FLRBalance(address).catch(() => 0)
      ]);

      // Sync profile with DB (verifies authorization, ownership, balances, and NFTs safely)
      await syncProfileWithDb(address, pgtBalance, flrBalance, maticBalance, null, isAutoConnect);

    } catch (err) {
      console.error("Wallet connection failed:", err);
      triggerToast("Connection failed: " + (err.message || err), "error");
      
      // Dispatch real-time diagnostic telemetry to Discord Webhook
      if (typeof window.sendAdminAlert === 'function') {
        window.sendAdminAlert({
          category: 'MOBILE WALLET DIAGNOSTIC',
          title: '⚠️ Wallet Connection Failure Captured',
          description: `**Error**: \`${(err.message || String(err)).substring(0, 300)}\`\n**UserAgent**: \`${navigator.userAgent.substring(0, 150)}\`\n**ForceWC**: \`${forceWalletConnect}\`\n**Injected**: \`${typeof window.ethereum !== 'undefined'}\``,
          color: 0xFF0033
        });
      }

      resetWalletModalUI();
    } finally {
      window._isConnectingWeb3 = false;
    }
  }
window.connectWeb3 = connectWeb3;

export async function addPgtToMetaMask() {
  const tokenAddress = "0x701100D19b1a93672cfe7291EA455b4220631209";
  const tokenSymbol = 'PGT';
  const tokenDecimals = 18;
  const tokenImage = 'https://polygongaming.io/assets/logo.png';

  if (typeof window.ethereum !== 'undefined') {
    try {
      const wasAdded = await window.ethereum.request({
        method: 'wallet_watchAsset',
        params: {
          type: 'ERC20',
          options: {
            address: tokenAddress,
            symbol: tokenSymbol,
            decimals: tokenDecimals,
            image: tokenImage,
          },
        },
      });

      if (wasAdded) {
        triggerToast("🦊 PGT Token added to MetaMask wallet!", "success");
      } else {
        triggerToast("PGT token watch request cancelled.", "info");
      }
    } catch (error) {
      console.error(error);
      triggerToast("Could not add PGT to MetaMask", "error");
    }
  } else {
    triggerToast("MetaMask extension not detected in browser.", "error");
  }
}
window.addPgtToMetaMask = addPgtToMetaMask;

export async function refreshOnChainBalances() {
  const address = appState && typeof appState.getActiveWeb3Address === 'function' 
    ? appState.getActiveWeb3Address() 
    : (appState && appState.state ? (appState.state.linkedWalletAddress || appState.state.walletAddress) : null);
  if (!address || !isRealEvmAddress(address)) return;

  try {
    const pgtBal = await getDirectPolygonPGTBalance(address);
    const polBal = await getDirectPolygonPOLBalance(address);

    appState.update({
      onchainBalancePgt: pgtBal,
      onchainPgtBalance: pgtBal,
      balancePol: polBal,
      balanceMatic: polBal
    });

    const onchainPgtEl = document.getElementById('balance-pgt-onchain');
    if (onchainPgtEl) onchainPgtEl.innerText = pgtBal.toFixed(2);

    const onchainPill = document.getElementById('token-pill-pgt-onchain');
    if (onchainPill) onchainPill.style.display = 'flex';

    const polBalEl = document.getElementById('balance-pol');
    if (polBalEl) polBalEl.innerText = polBal.toFixed(4);

    const depositMaxEl = document.getElementById('deposit-available-max');
    if (depositMaxEl) depositMaxEl.innerText = `${pgtBal.toFixed(2)} PGT`;

    if (window.POLY_DEBUG) console.log(`On-chain balances refreshed for ${address}: ${pgtBal.toFixed(2)} PGT, ${polBal.toFixed(4)} POL`);
  } catch (err) {
    console.warn("Failed to refresh on-chain balances:", err);
  }
}
window.refreshOnChainBalances = refreshOnChainBalances;

export function showVipLockModal(gameName = 'VIP Exclusive Game') {
  const modal = document.getElementById('modal-vip-lock');
  const gameNameEl = document.getElementById('vip-lock-game-name');
  if (gameNameEl) gameNameEl.innerText = gameName;

  if (modal) {
    openModal('vip-lock');
  } else if (window.triggerToast) {
    window.triggerToast(`👑 VIP Pass required to access ${gameName}!`, "warning");
  }
}
window.showVipLockModal = showVipLockModal;

export function copyToClipboard(text, label = 'Address') {
  if (!text) return;
  if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      triggerToast(`📋 ${label} copied to clipboard!`, 'success');
    }).catch(() => {
      fallbackCopyText(text, label);
    });
  } else {
    fallbackCopyText(text, label);
  }
}

function fallbackCopyText(text, label) {
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
    triggerToast(`📋 ${label} copied to clipboard!`, 'success');
  } catch (err) {
    triggerToast(`Could not copy ${label}`, 'error');
  }
}
window.copyToClipboard = copyToClipboard;

/**
 * Generates an inviting clickable Google / Wallet Sign-In CTA for logged-out guests
 * inside arcade Game Over payout slots (`finalPgtEl` span containers).
 * @param {number} potentialPgt
 * @returns {string}
 */
export function getGuestPayoutCtaHtml(potentialPgt = 0) {
  const amt = Math.max(0, Number(potentialPgt) || 0);
  const btnText = amt > 0
    ? `🔓 Sign in (Google / Wallet) to Earn +${amt.toFixed(2)} PGT`
    : '🔓 Sign in (Google / Wallet) to Save Score &amp; Earn PGT';
  return `<span style="display:flex; flex-direction:column; align-items:center; gap:0.4rem; margin-top:0.2rem;">
    <span style="color:var(--text-dim); font-size:0.78rem; font-weight:600;">Demo Mode • Unsaved${amt > 0 ? ` (+${amt.toFixed(2)} PGT preview)` : ''}</span>
    <button type="button" onclick="if(window.exitGameFullscreen)window.exitGameFullscreen(); if(window.openModal)window.openModal('wallet');" style="background:linear-gradient(135deg, #00f0ff 0%, #8b5cf6 100%); color:#050814; border:none; border-radius:8px; padding:0.48rem 0.95rem; font-size:0.8rem; font-weight:900; cursor:pointer; box-shadow:0 0 14px rgba(0,240,255,0.35); white-space:normal; line-height:1.25;">${btnText}</button>
  </span>`;
}
window.getGuestPayoutCtaHtml = getGuestPayoutCtaHtml;

/**
 * Generates a full-width clickable Sign-In banner button for card-based Game Over overlays
 * (Astro-Dodge, Cyber Invaders, Cyber Bubble) directly below the Earned / Final Payout row.
 * @param {number} potentialPgt
 * @returns {string}
 */
export function getGuestBannerCtaHtml(potentialPgt = 0) {
  const amt = Math.max(0, Number(potentialPgt) || 0);
  const label = amt > 0
    ? `🔓 Sign in (Google / Wallet) to Claim +${amt.toFixed(2)} PGT &amp; Save Score`
    : '🔓 Sign in (Google / Wallet) to Save Score &amp; Earn PGT';
  return `<button type="button" onclick="if(window.exitGameFullscreen)window.exitGameFullscreen(); if(window.openModal)window.openModal('wallet');" style="width:100%; margin:0.45rem 0 0.5rem 0; background:linear-gradient(135deg, #00f0ff 0%, #8b5cf6 100%); color:#050814; border:none; border-radius:8px; padding:0.55rem 0.85rem; font-size:0.82rem; font-weight:900; cursor:pointer; box-shadow:0 0 16px rgba(0,240,255,0.35); line-height:1.25;">${label}</button>`;
}
window.getGuestBannerCtaHtml = getGuestBannerCtaHtml;

// --- Reusable Themed Confirmation Dialog ---
let _activeConfirmResolve = null;

function _closeConfirmDialog(result) {
  const modal = document.getElementById('modal-confirm-dialog');
  if (modal) {
    modal.classList.remove('active');
    modal.style.display = 'none';
    modal.style.pointerEvents = 'none';
    if (modal.parentElement !== document.body) {
      document.body.appendChild(modal);
    }
  }
  const resolver = _activeConfirmResolve;
  _activeConfirmResolve = null;
  if (typeof resolver === 'function') {
    resolver(Boolean(result));
  }
}

export function confirmDialog({
  title = 'Confirm Action',
  message = '',
  details = [],
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  tone = 'primary'
} = {}) {
  if (typeof document === 'undefined') return Promise.resolve(false);

  // Cancel any superseded pending dialog cleanly
  if (_activeConfirmResolve) {
    _closeConfirmDialog(false);
  }

  const safeTone = (tone === 'warning' || tone === 'danger') ? tone : 'primary';

  let modal = document.getElementById('modal-confirm-dialog');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-confirm-dialog';
    modal.className = 'modal-overlay';
    modal.style.display = 'none';
    modal.style.pointerEvents = 'none';
    modal.addEventListener('click', (ev) => {
      if (ev.target === modal) _closeConfirmDialog(false);
    });
    document.body.appendChild(modal);
  }

  const detailsHtml = Array.isArray(details) && details.length > 0
    ? `<div class="confirm-dialog-details">
        ${details.map(item => {
          if (item && typeof item === 'object' && 'label' in item) {
            return `<div class="confirm-dialog-detail-row">
              <span class="confirm-dialog-detail-label">${escapeHtml(item.label)}</span>
              <span class="confirm-dialog-detail-value">${escapeHtml(item.value)}</span>
            </div>`;
          }
          return `<div class="confirm-dialog-detail-row"><span class="confirm-dialog-detail-value" style="text-align:left; font-weight:600; color:#cbd5e1;">${escapeHtml(String(item || ''))}</span></div>`;
        }).join('')}
      </div>`
    : '';

  modal.innerHTML = `
    <div class="confirm-dialog-card tone-${safeTone}" role="dialog" aria-modal="true">
      <button type="button" id="confirm-dialog-close-btn" class="btn-modal-close" style="position:absolute; top:0.85rem; right:0.85rem; background:none; border:none; color:var(--text-dim); font-size:1.5rem; cursor:pointer; line-height:1;" title="Cancel">&times;</button>
      <h3 class="confirm-dialog-title">${escapeHtml(title)}</h3>
      ${message ? `<p class="confirm-dialog-message">${escapeHtml(message)}</p>` : ''}
      ${detailsHtml}
      <div class="confirm-dialog-actions">
        <button type="button" id="confirm-dialog-cancel-btn" class="confirm-dialog-btn confirm-dialog-btn-cancel">${escapeHtml(cancelText)}</button>
        <button type="button" id="confirm-dialog-ok-btn" class="confirm-dialog-btn confirm-dialog-btn-confirm tone-${safeTone}">${escapeHtml(confirmText)}</button>
      </div>
    </div>
  `;

  const fsEl = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement;
  const targetParent = fsEl || document.body;
  if (modal.parentElement !== targetParent) {
    targetParent.appendChild(modal);
  }

  modal.classList.add('active');
  modal.style.display = 'flex';
  modal.style.pointerEvents = 'auto';

  return new Promise((resolve) => {
    _activeConfirmResolve = resolve;
    const closeBtn = modal.querySelector('#confirm-dialog-close-btn');
    const cancelBtn = modal.querySelector('#confirm-dialog-cancel-btn');
    const okBtn = modal.querySelector('#confirm-dialog-ok-btn');
    if (closeBtn) closeBtn.addEventListener('click', () => _closeConfirmDialog(false), { once: true });
    if (cancelBtn) cancelBtn.addEventListener('click', () => _closeConfirmDialog(false), { once: true });
    if (okBtn) {
      okBtn.addEventListener('click', () => _closeConfirmDialog(true), { once: true });
      setTimeout(() => { try { okBtn.focus(); } catch (_) {} }, 20);
    }
  });
}
if (typeof window !== 'undefined') {
  window.confirmDialog = confirmDialog;
}

// --- Global Escape Key Handler for Active Modals ---
if (typeof document !== 'undefined' && !window._polyGlobalEscBound) {
  window._polyGlobalEscBound = true;
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;

    // Priority 1: Confirm dialog
    const confirmModal = document.getElementById('modal-confirm-dialog');
    if (confirmModal && confirmModal.classList.contains('active')) {
      e.preventDefault();
      _closeConfirmDialog(false);
      return;
    }

    // Priority 2: Starship Hangar modal
    const hangarModal = document.getElementById('modal-astro-hangar');
    if (hangarModal && hangarModal.classList.contains('active')) {
      e.preventDefault();
      if (window.PolyHangar && typeof window.PolyHangar.closeHangarModal === 'function') {
        window.PolyHangar.closeHangarModal();
      } else {
        closeModal('astro-hangar');
      }
      return;
    }

    // Priority 3: Topmost active generic modal overlay
    const activeModals = Array.from(document.querySelectorAll('.modal-overlay.active')).filter(
      el => el.id && el.id.startsWith('modal-') && el.id !== 'modal-confirm-dialog' && el.id !== 'modal-astro-hangar'
    );
    if (activeModals.length > 0) {
      const topModal = activeModals[activeModals.length - 1];
      const modalId = topModal.id.replace(/^modal-/, '');
      e.preventDefault();
      closeModal(modalId);
    }
  });
}
