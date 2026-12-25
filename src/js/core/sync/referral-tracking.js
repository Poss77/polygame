// Auto-split from src/js/core/db-sync.js
import { supabase } from '../config.js';
import { getAppState } from './sync-helpers.js';

// --- Unauthenticated Guest Visit Tracker ---
export async function trackGuestVisit() {
  if (typeof window !== 'undefined' && typeof window.isAnyArcadeGamePlaying === 'function' && window.isAnyArcadeGamePlaying()) return;
  const activeState = getAppState();
  if (!supabase || (activeState && activeState.isPlayerConnected())) return;
  try {
    const visited = localStorage.getItem('polygame_guest_visit_logged');
    if (!visited) {
      const { data } = await supabase.rpc('record_guest_visit');
      if (data && (data.success || data.guest_visitors !== undefined)) {
        localStorage.setItem('polygame_guest_visit_logged', new Date().toISOString());
      }
    }
  } catch (e) {
    if (window.POLY_DEBUG) console.warn("Guest visit tracking skipped:", e);
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(trackGuestVisit, 2000));
  } else {
    setTimeout(trackGuestVisit, 2000);
  }
}

let _landingRefHandled = false;

export function sanitizeReferralSource(raw) {
  return String(raw || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 48);
}

export function sanitizeTrafficSource(raw) {
  return String(raw || '').trim().toLowerCase().replace(/[^a-z0-9._:-]/g, '').slice(0, 64);
}

export function isIgnoredReferrerHost(host) {
  const cleanHost = String(host || '').trim().toLowerCase().replace(/^www\./, '');
  if (!cleanHost) return true;
  if (typeof window !== 'undefined' && window.location && cleanHost === String(window.location.hostname || '').toLowerCase().replace(/^www\./, '')) {
    return true;
  }
  if (cleanHost === 'accounts.google.com' || cleanHost === 'appleid.apple.com' || cleanHost === 'challenges.cloudflare.com') {
    return true;
  }
  if (cleanHost.endsWith('.supabase.co')) return true;
  return false;
}

export function stripRefFromUrlString(href) {
  const url = new URL(href);
  url.searchParams.delete('ref');
  const searchStr = url.searchParams.toString();
  return url.pathname + (searchStr ? `?${searchStr}` : '') + (url.hash || '');
}

export function getSignupSource() {
  try {
    const src =
      sessionStorage.getItem('pg_referral_source') ||
      sessionStorage.getItem('pg_session_source') ||
      localStorage.getItem('pg_first_touch_source') ||
      'direct';
    return sanitizeTrafficSource(src) || 'direct';
  } catch (e) {
    return 'direct';
  }
}

export function initLandingReferralTracking() {
  if (_landingRefHandled || typeof window === 'undefined') return;
  _landingRefHandled = true;

  try {
    const params = new URLSearchParams(window.location.search || '');
    const rawRef = params.get('ref');
    const cleanRef = sanitizeReferralSource(rawRef);

    // Inspect UTM tags (e.g. a-ads:212585_2388131)
    let utmTag = '';
    try {
      const utmSource = (params.get('utm_source') || '').trim();
      const utmTerm = (params.get('utm_term') || '').trim();
      if (utmSource) {
        utmTag = sanitizeTrafficSource(
          (utmTerm && !utmTerm.includes('{{'))
            ? `${utmSource}:${utmTerm}`
            : utmSource
        );
        if (utmTag) sessionStorage.setItem('polygame_utm_tag', utmTag);
      } else {
        utmTag = sanitizeTrafficSource(sessionStorage.getItem('polygame_utm_tag'));
      }
    } catch (e) {}

    // Inspect external document.referrer while filtering out OAuth / CAPTCHA / self hops
    let externalReferrerHost = '';
    if (typeof document !== 'undefined' && document.referrer) {
      try {
        const u = new URL(document.referrer);
        const host = u.hostname ? u.hostname.replace(/^www\./, '').toLowerCase() : '';
        if (host && !isIgnoredReferrerHost(host)) {
          externalReferrerHost = sanitizeTrafficSource(host);
        }
      } catch (e) {}
    }

    if (cleanRef) {
      try {
        sessionStorage.setItem('pg_referral_source', cleanRef);
        if (!localStorage.getItem('polygame_pending_referral')) {
          localStorage.setItem('polygame_pending_referral', cleanRef);
        }
        if (!sessionStorage.getItem('polygame_pending_referral')) {
          sessionStorage.setItem('polygame_pending_referral', cleanRef);
        }
      } catch (e) {}

      // Immediately clean ?ref= from the address bar while preserving other query params and hash
      try {
        if (window.history && typeof window.history.replaceState === 'function') {
          const cleanPath = stripRefFromUrlString(window.location.href);
          window.history.replaceState({}, '', cleanPath);
        }
      } catch (e) {}
    }

    const landingSource = sanitizeTrafficSource(cleanRef || utmTag || externalReferrerHost || '');
    try {
      if (landingSource) {
        sessionStorage.setItem('pg_session_source', landingSource);
        const existingFirstTouch = localStorage.getItem('pg_first_touch_source');
        if (!existingFirstTouch || existingFirstTouch === 'direct') {
          localStorage.setItem('pg_first_touch_source', landingSource);
        }
      } else if (!localStorage.getItem('pg_first_touch_source')) {
        localStorage.setItem('pg_first_touch_source', 'direct');
      }
    } catch (e) {}
  } catch (e) {
    if (window.POLY_DEBUG) console.warn('[initLandingReferralTracking] Notice:', e);
  }
}
if (typeof window !== 'undefined') {
  window.initLandingReferralTracking = initLandingReferralTracking;
  window.getSignupSource = getSignupSource;
  initLandingReferralTracking();
}

// --- Native Privacy-First Daily Traffic & Guest Analytics ---

export async function trackDailyVisit() {
  if (typeof window !== 'undefined' && typeof window.isAnyArcadeGamePlaying === 'function' && window.isAnyArcadeGamePlaying()) return;
  if (!supabase) return;
  try {
    const today = new Date().toISOString().split('T')[0];
    const sessionKey = 'polygame_session_visit_' + today;
    if (sessionStorage.getItem(sessionKey)) {
      return; // Already recorded for this active browser session today
    }

    const activeSt = getAppState();
    const pid = activeSt?.state?.playerId || activeSt?.state?.walletAddress || localStorage.getItem('polygame_wallet_address') || '0xguest_anon';
    const isGuest = !activeSt?.state?.authUserId && !activeSt?.state?.walletConnected && String(pid).toLowerCase().startsWith('0xguest');

    // Prioritize incoming ?ref= source -> UTM source/term -> external referrer hostname (excluding OAuth hops) -> session/first-touch source -> 'direct'
    let savedRefSource = '';
    try {
      savedRefSource = sanitizeReferralSource(sessionStorage.getItem('pg_referral_source'));
    } catch (e) {}

    let utmRef = '';
    try {
      const params = new URLSearchParams(window.location.search || '');
      const utmSource = (params.get('utm_source') || '').trim();
      const utmTerm = (params.get('utm_term') || '').trim();
      if (utmSource) {
        utmRef = (utmTerm && !utmTerm.includes('{{'))
          ? `${utmSource.toLowerCase()}:${utmTerm}`
          : utmSource.toLowerCase();
        sessionStorage.setItem('polygame_utm_tag', utmRef);
      } else {
        utmRef = sessionStorage.getItem('polygame_utm_tag') || '';
      }
    } catch (e) {}

    let referrerHost = '';
    if (typeof document !== 'undefined' && document.referrer) {
      try {
        const u = new URL(document.referrer);
        const host = u.hostname ? u.hostname.replace(/^www\./, '').toLowerCase() : '';
        if (host && !isIgnoredReferrerHost(host)) {
          referrerHost = host;
        }
      } catch (e) {}
    }

    let persistedSource = '';
    try {
      const sessSrc = sessionStorage.getItem('pg_session_source') || '';
      const firstTouch = localStorage.getItem('pg_first_touch_source') || '';
      persistedSource = sessSrc || (firstTouch !== 'direct' ? firstTouch : '');
    } catch (e) {}

    const ref = (sanitizeTrafficSource(savedRefSource || utmRef || referrerHost || persistedSource) || 'direct').slice(0, 64);

    // Determine device category
    let dev = 'desktop';
    if (typeof navigator !== 'undefined' && navigator.userAgent) {
      const ua = navigator.userAgent;
      if (/tablet|ipad/i.test(ua)) dev = 'tablet';
      else if (/mobile|android|iphone|ipod/i.test(ua)) dev = 'mobile';
    }

    sessionStorage.setItem(sessionKey, '1');

    await supabase.rpc('record_daily_visit', {
      p_visitor_id: String(pid),
      p_is_guest: Boolean(isGuest),
      p_referrer: ref,
      p_device: dev
    });
  } catch (err) {
    if (window.POLY_DEBUG) console.warn('[trackDailyVisit] Analytics notice:', err);
  }
}
window.trackDailyVisit = trackDailyVisit;

export async function recordGuestGamePlay() {
  if (typeof window !== 'undefined' && typeof window.isAnyArcadeGamePlaying === 'function' && window.isAnyArcadeGamePlaying()) return;
  if (!supabase) return;
  try {
    const activeSt = getAppState();
    const isGuest = !activeSt?.state?.authUserId && !activeSt?.state?.walletConnected;
    if (isGuest) {
      await supabase.rpc('record_guest_game_play');
    }
  } catch (err) {
    if (window.POLY_DEBUG) console.warn('[recordGuestGamePlay] Notice:', err);
  }
}
window.recordGuestGamePlay = recordGuestGamePlay;

// Trigger lightweight daily visit tracking 1.2s after initial page bootstrap
if (typeof window !== 'undefined') {
  setTimeout(trackDailyVisit, 1200);
}
