// --- Web3 Configurations (Real Polygon Deployments) ---

// Deployed PGT ERC-20 contract address on Polygon:
export const TOKEN_CONTRACT_ADDRESS = "0x701100D19b1a93672cfe7291EA455b4220631209"; // Deployed on Polygon
export const NFT_CONTRACT_ADDRESS = "0x45D80Ea3a24978350ccC6A61A2d89B031435eCB8";   // Deployed on Polygon
export const RELICS_CONTRACT_ADDRESS = "0xdc7B10e6b765c28A276Cc3E95836217BdF7Da69e"; // Deployed PolyGameRelicsNFT on Polygon
export const STARSHIP_CONTRACT_ADDRESS = "0xDa8D9a452Ac8e7f3F29d0980fD1c642AeB036F99"; // Deployed PolyGameStarshipNFT on Polygon
export const STARSHIP_FORGE_CONTRACT_ADDRESS = "0x6036E8EC1E9B3bC484b27f021d84C670c201e87E"; // Deployed PolyGameStarshipForge on Polygon
export const TOKEN_1FLR_CONTRACT_ADDRESS = "0x5f0197Ba06860DaC7e31258BdF749F92b6a636d4";
export const WALLETCONNECT_PROJECT_ID = "00950c9a536e980dd84dbc015411baa7";
export const ADMIN_WALLET_ADDRESS = "0x10B9993990c9EF8a212c9557cB02aD94da9a654d"; // Master Admin Wallet
export const VAULT_RECEIVER_ADDRESS = "0x10B9993990c9EF8a212c9557cB02aD94da9a654d"; // 50% Treasury Pool (Master Admin)
export const BURN_RECEIVER_ADDRESS = "0x000000000000000000000000000000000000dEaD"; // 50% Deflationary Burn
export const APP_VERSION = "1.6.198"; // Fix iOS Safari and MetaMask Mobile crash/reload on Starforge Prime & Fusion (eliminate per-ship canvas OOM, cap DPR, pause background canvas & backdrop-filter, guard spurious MetaMask reload events, fix Hangar-to-Starforge routing)

// Unified High-Reliability Polygon Public JSON-RPC Endpoints (CORS-friendly, zero API key required)
export const POLYGON_PUBLIC_RPCS = [
  "https://polygon-bor-rpc.publicnode.com",
  "https://polygon.drpc.org",
  "https://1rpc.io/matic",
  "https://polygon.llamarpc.com"
];

/**
 * Executes a Polygon JSON-RPC POST request with automatic endpoint failover and AbortController timeout.
 * Returns `data.result` on success, or `null` if all endpoints fail/timeout.
 */
export async function fetchPolygonJsonRpc(method, params = [], timeoutMs = 4000) {
  for (const rpcUrl of POLYGON_PUBLIC_RPCS) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const resp = await fetch(rpcUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
        ...(controller ? { signal: controller.signal } : {})
      });
      if (!resp.ok) continue;
      const data = await resp.json();
      if (data && !data.error && data.result !== undefined && data.result !== null && data.result !== '0x') {
        return data.result;
      }
    } catch (_) {
      // Fail over to next RPC endpoint on timeout or network error
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  return null;
}

// Development / Debug Flag
export const POLY_DEBUG = (typeof window !== 'undefined' && (Boolean(window.POLY_DEBUG) || window.location?.search?.includes('debug=true')));
if (typeof window !== 'undefined') {
  window.POLY_DEBUG = POLY_DEBUG;
}

export function polyLog(...args) {
  if (typeof window !== 'undefined' && window.POLY_DEBUG) {
    console.log(...args);
  }
}
if (typeof window !== 'undefined') {
  window.polyLog = polyLog;
}

// Cloudflare Turnstile Anti-Bot Security Key
export const TURNSTILE_SITE_KEY = "0x4AAAAAAEtOatvXxoQxHwhg";

export let web3Provider = null;
export let realSigner = null;

export function setWeb3Provider(provider) {
  web3Provider = provider;
  if (typeof window !== 'undefined') window.web3Provider = provider;
}

export function setRealSigner(signer) {
  realSigner = signer;
  if (typeof window !== 'undefined') window.realSigner = signer;
}
// --- Supabase DB Configuration ---

// Connected to user's Supabase project
export const SUPABASE_URL = "https://jgtfnsufemvqkyytscgl.supabase.co";
export const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpndGZuc3VmZW12cWt5eXRzY2dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQzNjcwODAsImV4cCI6MjA5OTk0MzA4MH0.njyzkMMjsco4ZGrhIqOtPUwqj1_rM-VcLACm5Hdw-gA";
export let supabase = null;

if (typeof window !== 'undefined') {
  if (window.supabaseClient && typeof window.supabaseClient.from === 'function') {
    supabase = window.supabaseClient;
  } else if (window.supabase && typeof window.supabase.from === 'function') {
    supabase = window.supabase;
    window.supabaseClient = supabase;
  } else if (window.supabase && typeof window.supabase.createClient === 'function') {
    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    window.supabaseClient = supabase;
    window.supabase = supabase; // Expose active client instance directly on window.supabase for universal access
  }
}
