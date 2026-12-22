import { supabase, SUPABASE_URL, SUPABASE_KEY } from '../core/config.js';

/**
 * 🛡️ Relays notifications securely through the Supabase Edge Function.
 * Webhook URLs remain 100% hidden in the database/serverless layer,
 * completely preventing clients and user-scripts from viewing or abusing them.
 */
export async function relayDiscordNotification(payload) {
  try {
    const edgeFunctionUrl = `${SUPABASE_URL}/functions/v1/discord-relay`;
    const res = await fetch(edgeFunctionUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    return data;
  } catch (err) {
    console.warn("[relayDiscordNotification] Relay notice:", err);
    return { success: false, error: err.message || err };
  }
}
if (typeof window !== 'undefined') {
  window.relayDiscordNotification = relayDiscordNotification;
}

/**
 * Protected Webhook Resolver:
 * Accessible only to authorized Master Admin sessions in the Admin Panel.
 * Regular players receive empty string: webhook URLs are locked behind RLS.
 */
export async function getDiscordWebhook(type = 'main') {
  if (window.appState && window.appState.state && window.appState.state.discordWebhooks) {
    const hook = window.appState.state.discordWebhooks[type];
    if (hook && hook.startsWith('http')) return hook;
  }
  return '';
}

/**
 * Sends a rich embedded notification to the Official Discord Announcements Channel
 */
export async function sendDiscordAnnouncement({ title, description, color = 0xFFAA00, fields = [] }) {
  const adminPasskey = (typeof window.getAdminPasskey === 'function' && window.getAdminPasskey()) 
    ? window.getAdminPasskey() 
    : (sessionStorage.getItem('polygame_admin_passkey') || localStorage.getItem('polygame_admin_passkey') || '');

  // 1. Try secure Edge Function relay with adminPasskey authorization (if provided)
  if (adminPasskey) {
    const res = await relayDiscordNotification({
      action: 'admin_announcement',
      channel: 'announcements',
      adminPasskey,
      title,
      description,
      color,
      fields
    });

    if (res && res.success) return;
  }

  // 2. Direct fallback if Master Admin already has webhooks loaded in Admin Panel memory
  const directHook = await getDiscordWebhook('announcements') || await getDiscordWebhook('main');
  if (directHook && directHook.startsWith('http')) {
    const embed = {
      title: title,
      description: description,
      color: color,
      fields: fields,
      footer: {
        text: "PolyGame Announcements 📢 • https://polygongaming.io/",
        icon_url: "https://polygongaming.io/src/assets/logo.svg"
      },
      timestamp: new Date().toISOString()
    };

    const payload = JSON.stringify({
      username: "PolyGame Official 📢",
      avatar_url: "https://polygongaming.io/src/assets/logo.svg",
      embeds: [embed]
    });

    try {
      await fetch(directHook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload
      });
    } catch (err) {
      console.warn("Direct announcement send notice:", err);
    }
  }
}
window.sendDiscordAnnouncement = sendDiscordAnnouncement;

/**
 * Sends a rich embedded notification to Discord Announcer Channel
 */
export async function sendDiscordAlert({ title, description, color = 0x00F0FF, fields = [] }) {
  const username = window.appState?.state?.username;
  const address = window.appState?.state?.walletAddress;
  const linked = window.appState?.state?.linkedWalletAddress;
  const pid = window.appState?.state?.playerId;

  const targetAddr = (linked && !linked.startsWith('0xpgt') && !linked.startsWith('0xg') && linked.length >= 42) 
    ? linked 
    : (address || pid || '');

  let hexTag = targetAddr.toLowerCase();
  if (hexTag.startsWith('0xpgt')) hexTag = hexTag.substring(5);
  else if (hexTag.startsWith('0xguest')) hexTag = hexTag.substring(7);
  else if (hexTag.startsWith('0x')) hexTag = hexTag.substring(2);

  const playerTag = `Player_${hexTag.substring(0, 6)}`;

  const provider = window.appState?.state?.walletProvider || '';
  const isGoogle = !!(window.appState?.state?.authUserEmail || (window.appState?.state?.authProvider === 'google'));
  const isWeb3 = !!(targetAddr && !targetAddr.startsWith('0xg') && targetAddr.length >= 42);

  let accountBadge = "👤 Guest";
  if (isWeb3 && isGoogle) accountBadge = "🦊 Web3 + 📧 Google";
  else if (isWeb3) accountBadge = "🦊 Web3";
  else if (isGoogle) accountBadge = "📧 Google";

  let player = `**${playerTag}** (${accountBadge})`;
  if (username && username.trim() !== '' && username !== 'Anonymous Player') {
    player = `**${username}** (${accountBadge} • \`${playerTag}\`)`;
  }

  // 🛡️ Route through Edge Function Relay (Webhook URL remains hidden)
  await relayDiscordNotification({
    action: 'admin_alert',
    channel: 'admin',
    category: 'ALERT',
    title,
    description,
    color,
    fields: [
      { name: "👤 Player", value: player, inline: true },
      ...fields
    ]
  });
}
window.sendDiscordAlert = sendDiscordAlert;

/**
 * Sends an urgent Admin Security & Anomaly alert to the private Admin Discord Channel
 */
export async function sendAdminAlert({ title, description, category = 'SECURITY', color = 0xFF0033, fields = [] }) {
  const username = window.appState?.state?.username;
  const address = window.appState?.state?.walletAddress;
  let player = "Guest / Unknown";
  if (username && address) {
    const shortAddr = `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
    player = `**${username}** (${shortAddr})`;
  } else if (username) {
    player = username;
  } else if (address) {
    player = `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  }

  const adminPasskey = (typeof window.getAdminPasskey === 'function' && window.getAdminPasskey()) 
    ? window.getAdminPasskey() 
    : (sessionStorage.getItem('polygame_admin_passkey') || localStorage.getItem('polygame_admin_passkey') || '');

  // 1. Route through Edge Function Relay (Admin Webhook URL remains hidden)
  const res = await relayDiscordNotification({
    action: 'admin_alert',
    channel: 'admin',
    adminPasskey,
    category,
    title,
    description,
    color,
    fields: [
      { name: "👤 User / Wallet", value: player, inline: true },
      ...fields
    ]
  });

  if (res && res.success) return;

  // 2. Direct fallback if Master Admin already has webhooks loaded in Admin Panel memory
  const directHook = await getDiscordWebhook('admin') || await getDiscordWebhook('main');
  if (directHook && directHook.startsWith('http')) {
    const embed = {
      title: `🛡️ [ADMIN ${category}] ${title.replace(/\[ADMIN\]/gi, '')}`,
      description: description,
      color: color,
      fields: [
        { name: "👤 User / Wallet", value: player, inline: true },
        ...fields
      ],
      footer: {
        text: "PolyGame Security Sentinel • https://polygongaming.io/"
      },
      timestamp: new Date().toISOString()
    };

    try {
      await fetch(directHook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "PolyGame Security Sentinel 🛡️",
          avatar_url: "https://polygongaming.io/src/assets/logo.svg",
          embeds: [embed]
        })
      });
    } catch (err) {
      console.warn("Direct admin alert send notice:", err);
    }
  }
}
window.sendAdminAlert = sendAdminAlert;

// Configurable Discord announcement thresholds (defaults: Earn > 20 PGT, Bet Win > 100 PGT)
export let DISCORD_MIN_EARN_THRESHOLD = 20.0;
export let DISCORD_MIN_WIN_THRESHOLD = 100.0;

export function setDiscordEarnThreshold(val) {
  const num = parseFloat(val);
  if (!isNaN(num) && num >= 0) DISCORD_MIN_EARN_THRESHOLD = num;
}
export function setDiscordWinThreshold(val) {
  const num = parseFloat(val);
  if (!isNaN(num) && num >= 0) DISCORD_MIN_WIN_THRESHOLD = num;
}
window.setDiscordEarnThreshold = setDiscordEarnThreshold;
window.setDiscordWinThreshold = setDiscordWinThreshold;

/**
 * Helper to trigger Mini-Game (Earn) Announcements
 * Triggers ONLY if earnedPgt > DISCORD_MIN_EARN_THRESHOLD (default: 20 PGT)
 */
export function sendDiscordEarnAnnouncement(gameName, score, earnedPgt, sessionId = null) {
  if (typeof window !== 'undefined' && window.appState && typeof window.appState.isPlayerConnected === 'function') {
    if (!window.appState.isPlayerConnected()) return;
  }
  const pgtAmt = parseFloat(earnedPgt || 0);
  const minEarn = (window.appState?.state?.discordMinEarnThreshold !== undefined)
    ? parseFloat(window.appState.state.discordMinEarnThreshold)
    : DISCORD_MIN_EARN_THRESHOLD;

  if (pgtAmt <= minEarn) return;

  // 🛡️ Test-Mode Guard: Skip Discord announcement if game is currently in test mode
  const gameKeyMap = {
    'astrododge': 'astrododge',
    'cyber invaders': 'invaders',
    'invaders': 'invaders',
    'cyber drift': 'drift',
    'drift': 'drift',
    'cyber stacker': 'stacker',
    'stacker': 'stacker',
    'cyber skeet': 'skeet',
    'skeet': 'skeet',
    'cyber 2048': 'q2048',
    '2048': 'q2048',
    'q2048': 'q2048',
    'cyber defense': 'defense',
    'defense': 'defense',
    'cyber runner': 'runner',
    'runner': 'runner',
    'cyber tetris': 'tetris',
    'tetris': 'tetris',
    'cyber bubble': 'bubble',
    'bubble trouble': 'bubble',
    'bubble': 'bubble'
  };
  const normKey = gameKeyMap[(gameName || '').toLowerCase().trim()];
  if (normKey && window.appState?.state?.gamePayoutSettings?.[normKey]?.test_mode === true) {
    return;
  }

  const scorePts = Math.floor(parseFloat(score || 0));
  const username = window.appState?.state?.username;
  const player = (username && username !== 'Anonymous Player') ? username : 'PolyGame Pilot';
  const resolvedSessionId = sessionId || (typeof window !== 'undefined' ? window.lastCompletedArcadeSessionId : null) || null;

  relayDiscordNotification({
    action: 'earn_announcement',
    channel: 'main',
    gameName,
    score: scorePts,
    earnedPgt: pgtAmt,
    player,
    sessionId: resolvedSessionId
  });
}
window.sendDiscordEarnAnnouncement = sendDiscordEarnAnnouncement;

/**
 * Helper to trigger Mini-Game (Bet) Win Announcements
 * Triggers ONLY if net profit (winAmount - betAmount) > DISCORD_MIN_WIN_THRESHOLD (default: 100 PGT)
 */
export function sendDiscordBetWinAnnouncement(gameName, betAmount, winAmount, multiplier = 1) {
  if (typeof window !== 'undefined' && window.appState && typeof window.appState.isPlayerConnected === 'function') {
    if (!window.appState.isPlayerConnected()) return;
  }
  const winPgt = parseFloat(winAmount || 0);
  const betPgt = parseFloat(betAmount || 0);
  const profitPgt = Math.max(0, Math.round((winPgt - betPgt) * 100) / 100);
  const minWin = (window.appState?.state?.discordMinWinThreshold !== undefined)
    ? parseFloat(window.appState.state.discordMinWinThreshold)
    : DISCORD_MIN_WIN_THRESHOLD;

  if (profitPgt <= minWin) return;

  const multVal = parseFloat(multiplier || 1);
  const username = window.appState?.state?.username;
  const player = (username && username !== 'Anonymous Player') ? username : 'PolyGame Pilot';

  relayDiscordNotification({
    action: 'win_announcement',
    channel: 'main',
    gameName,
    wager: betPgt,
    payout: winPgt,
    profit: profitPgt,
    multiplier: multVal.toFixed(2),
    player
  });
}
window.sendDiscordBetWinAnnouncement = sendDiscordBetWinAnnouncement;

// Backward-compatibility wrappers
export function sendDiscordHighScore(gameName, score, rewardPgt) {
  sendDiscordEarnAnnouncement(gameName, score, rewardPgt);
}
window.sendDiscordHighScore = sendDiscordHighScore;

export function sendDiscordBigWin(gameName, betAmount, winAmount, multiplier = 1) {
  sendDiscordBetWinAnnouncement(gameName, betAmount, winAmount, multiplier);
}
window.sendDiscordBigWin = sendDiscordBigWin;

/**
 * Helper for Global Progressive Jackpot Win!
 */
export function sendDiscordJackpotWin(winAmount, gameName = 'Casino Game', winnerName = 'A Player') {
  relayDiscordNotification({
    action: 'jackpot_announcement',
    channel: 'main',
    gameName,
    winAmount: parseFloat(winAmount || 0),
    winnerName: winnerName || 'A Player'
  });
}
window.sendDiscordJackpotWin = sendDiscordJackpotWin;

/**
 * Whitelisted Admin & Testing IPs
 * Exempt from multi-account IP collision warnings and spam sentinel alerts.
 */
export const WHITELISTED_ADMIN_IPS = new Set([
  '127.0.0.1',
  'localhost',
  '::1'
]);
if (typeof window !== 'undefined') {
  window.WHITELISTED_ADMIN_IPS = WHITELISTED_ADMIN_IPS;
}

/**
 * Whitelisted Admin Test Accounts
 * Exempt from multi-account IP collision warnings and default IP cluster audits
 * regardless of dynamic public IP changes.
 */
export const WHITELISTED_ADMIN_TEST_ACCOUNTS = new Set([
  '0xpgt85c8416473bd6a8c45ada81ac85aeabb', // Origin
  '0xpgt8312e02d37185b5983e6922d1dae1cce', // Poss
  '0xg0761cd80ab9048fb97cc1b43a80e9f7b0000000', // Fill
  '0xpgt4f647c90' // FOD
]);
if (typeof window !== 'undefined') {
  window.WHITELISTED_ADMIN_TEST_ACCOUNTS = WHITELISTED_ADMIN_TEST_ACCOUNTS;
}

/**
 * Multi-Account IP Sentinel: Checks if > 2 accounts share the same public IP address.
 * Triggers an Admin Discord Alert if a multi-account IP cluster is detected.
 * @param {string} walletAddress
 */
export async function checkMultiAccountIP(playerIdOrAddress, linkedAddress = null) {
  const activePid = (window.appState && window.appState.getPlayerId && window.appState.getPlayerId()) || 
                    (window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress)) || 
                    playerIdOrAddress;
  if (!activePid || !window.supabase) return;
  const normalizedPid = activePid.toLowerCase();
  const linkedAddr = (linkedAddress || (window.appState && window.appState.state && window.appState.state.linkedWalletAddress) || '').toLowerCase();

  // Throttle user_ips lookup & upsert to once per 30 minutes per player_id across all tabs
  const ipSyncKey = `polygame_ip_synced_ts_${normalizedPid}`;
  try {
    const lastSyncTs = parseInt(localStorage.getItem(ipSyncKey) || '0', 10);
    if (lastSyncTs && (Date.now() - lastSyncTs < 30 * 60 * 1000)) {
      return;
    }
    localStorage.setItem(ipSyncKey, String(Date.now()));
  } catch (_) {}

  try {
    // 1. Fetch public IP address via ipify API
    let ip = window._userPublicIP;
    if (!ip) {
      const res = await fetch('https://api.ipify.org?format=json');
      const data = await res.json();
      ip = data ? data.ip : null;
      if (ip) window._userPublicIP = ip;
    }
    if (!ip) return;

    // Check if IP is in whitelist (Master Admin, local dev, or globally whitelisted)
    const isWhitelisted = WHITELISTED_ADMIN_IPS.has(ip) || 
      (window.appState?.state?.whitelistedIps && Array.isArray(window.appState.state.whitelistedIps) && window.appState.state.whitelistedIps.includes(ip));

    // 2. Sync IP record and check shared cluster via server-side SECURITY DEFINER RPC
    const client = supabase || window.supabase || window.supabaseClient;
    if (!client || typeof client.rpc !== 'function') return;

    let uniquePlayers = [normalizedPid];
    const { data: rpcRes, error: rpcErr } = await client.rpc('sync_player_ip', {
      p_player_id: normalizedPid,
      p_ip_address: ip
    });

    if (!rpcErr && rpcRes && Array.isArray(rpcRes.shared_players)) {
      uniquePlayers = [...new Set(rpcRes.shared_players.map(p => String(p || '').toLowerCase()).filter(Boolean))];
    } else if (rpcErr) {
      return;
    }

    // 5. Exclude whitelisted admin test accounts, then alert if > 2 remaining accounts share this IP
    const flaggedPlayers = uniquePlayers.filter(p => !WHITELISTED_ADMIN_TEST_ACCOUNTS.has(p));
    if (flaggedPlayers.length > 2) {
      // If whitelisted, suppress Discord alert
      if (isWhitelisted) {
        if (window.POLY_DEBUG) console.log(`[checkMultiAccountIP] IP ${ip} is whitelisted (${flaggedPlayers.length} accounts). Alert suppressed.`);
        return;
      }

      const sessionKey = `alert_multi_ip_${ip}_${flaggedPlayers.length}`;
      if (sessionStorage.getItem(sessionKey)) return;
      sessionStorage.setItem(sessionKey, 'sent');

      if (typeof window.sendAdminAlert === 'function') {
        window.sendAdminAlert({
          category: 'MULTI_ACCOUNT',
          title: '🚨 IP Shared Across > 2 Accounts!',
          description: `Multiple distinct player accounts are active from the **exact same public IP address** (\`${ip}\`).`,
          color: 0xFF0033,
          fields: [
            { name: "🌐 Shared IP Address", value: `\`${ip}\``, inline: true },
            { name: "👥 Total Accounts", value: `**${flaggedPlayers.length} Accounts**`, inline: true },
            { name: "📜 Linked Player IDs", value: flaggedPlayers.map(w => `• \`${w.length > 14 ? w.substring(0, 8) + '...' + w.substring(w.length - 4) : w}\``).join('\n'), inline: false }
          ]
        });
      }
    }
  } catch (err) {
    console.warn("Multi-account IP check error:", err);
  }
}
window.checkMultiAccountIP = checkMultiAccountIP;

/**
 * Browser Console Forensic Audit: Scans Supabase for all accounts sharing an IP address with their usernames.
 * Run in DevTools console:
 *   await auditSharedIPs()                      // View all clusters with >= 2 accounts
 *   await auditSharedIPs({ user: 'Nower' })     // View all accounts on same IP as 'Nower'
 *   await auditSharedIPs({ ip: '160.19.227.159' }) // View all accounts on a specific IP
 */
export async function auditSharedIPs({ minAccounts = 2, user = null, ip = null, ignoreWhitelisted = true } = {}) {
  const client = window.supabase || window.supabaseClient;
  if (!client) {
    console.warn("Supabase client unavailable.");
    return;
  }
  console.log("🔍 Scanning IP records and account usernames...");
  try {
    const [{ data: ipRecords }, { data: userProfiles }] = await Promise.all([
      client.from('user_ips').select('player_id,ip_address,created_at,last_seen'),
      client.from('users').select('player_id,username,linked_wallet_address,balance_pgt,created_at')
    ]);

    const userMap = new Map((userProfiles || []).map(u => [(u.player_id || '').toLowerCase(), u]));
    const ipMap = new Map();

    for (const r of (ipRecords || [])) {
      const rawIp = r.ip_address;
      const pid = (r.player_id || '').toLowerCase();
      if (!rawIp || !pid) continue;
      if (ignoreWhitelisted && !user && WHITELISTED_ADMIN_TEST_ACCOUNTS.has(pid)) continue;
      if (!ipMap.has(rawIp)) ipMap.set(rawIp, new Map());
      ipMap.get(rawIp).set(pid, r);
    }

    const results = [];
    for (const [rawIp, pidsMap] of ipMap.entries()) {
      if (ignoreWhitelisted && window.WHITELISTED_ADMIN_IPS && window.WHITELISTED_ADMIN_IPS.has(rawIp)) continue;
      if (ip && rawIp !== ip) continue;
      if (pidsMap.size < minAccounts && !ip && !user) continue;

      const accounts = [];
      let hasUserMatch = false;
      for (const [pid, ipInfo] of pidsMap.entries()) {
        const u = userMap.get(pid) || {};
        const uname = u.username || '(No username)';
        if (user && (pid.includes(user.toLowerCase()) || uname.toLowerCase().includes(user.toLowerCase()))) {
          hasUserMatch = true;
        }
        accounts.push({
          Username: uname,
          'Player ID': pid.length > 14 ? `${pid.slice(0, 6)}...${pid.slice(-4)}` : pid,
          Wallet: u.linked_wallet_address ? `${u.linked_wallet_address.slice(0, 6)}...${u.linked_wallet_address.slice(-4)}` : '-',
          'PGT Balance': Number(u.balance_pgt || 0).toLocaleString(undefined, { minimumFractionDigits: 2 }),
          'Last Seen': ipInfo.last_seen ? ipInfo.last_seen.substring(0, 16).replace('T', ' ') : '-'
        });
      }

      if (user && !hasUserMatch) continue;

      console.group(`🌐 IP: ${rawIp} (${accounts.length} Accounts)`);
      console.table(accounts);
      console.groupEnd();
      results.push({ ip: rawIp, count: accounts.length, accounts });
    }

    console.log(`✅ Audit complete: ${results.length} IP cluster(s) found.`);
    return results;
  } catch (err) {
    console.error("Error in auditSharedIPs:", err);
  }
}
window.auditSharedIPs = auditSharedIPs;
