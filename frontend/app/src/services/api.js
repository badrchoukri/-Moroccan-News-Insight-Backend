/**
 * api.js — Central API client for the Moroccan News Discovery Engine.
 *
 * All fetch calls go through here. Two modes:
 *  - authedFetch(): injects Bearer token from localStorage (for personalized endpoints)
 *  - fetch directly: unauthenticated (for /clusters chronological feed)
 *
 * Telemetry functions use navigator.sendBeacon when called from beforeunload/
 * visibilitychange handlers (pass { useBeacon: true }).
 *
 * Client-side click deduplication mirrors the backend's 5-minute DEDUP_WINDOW.
 */

const API_BASE = '/api/v1';
const SESSION_KEY = 'newsai_session';
const CLICK_DEDUP_MS = 5 * 60 * 1000; // 5 minutes

// ── Session helpers ───────────────────────────────────────────────────────────

function getToken() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw).token : null;
  } catch {
    return null;
  }
}

// ── Core fetch helpers ────────────────────────────────────────────────────────

async function authedFetch(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const msg = await res.text().catch(() => res.statusText);
    throw new Error(`API error ${res.status}: ${msg}`);
  }
  return res.json();
}

/**
 * Send telemetry — uses sendBeacon for reliability on page unload,
 * falls back to regular fetch for in-session calls.
 */
function sendTelemetry(path, body, { useBeacon = false } = {}) {
  const token = getToken();
  const url = `${API_BASE}${path}`;
  const payload = JSON.stringify(body);

  if (useBeacon && typeof navigator.sendBeacon === 'function') {
    // sendBeacon doesn't support custom headers — send token in body as fallback
    // The backend will need to accept token in body OR we use a query param.
    // For now, we include it in the payload for the beacon path.
    const beaconPayload = JSON.stringify({ ...body, _token: token });
    const blob = new Blob([beaconPayload], { type: 'application/json' });
    navigator.sendBeacon(url, blob);
  } else {
    // Normal fetch — fire and forget (no await)
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
    fetch(url, { method: 'POST', headers, body: payload }).catch(() => {
      // Silently ignore telemetry failures
    });
  }
}

// ── Cluster endpoints ─────────────────────────────────────────────────────────

/**
 * Fetch personalized recommended clusters for the authenticated user.
 * @returns {Promise<{ clusters: Array, mode: string, count: number }>}
 */
export async function fetchRecommendedClusters() {
  return authedFetch('/clusters/recommended');
}

/**
 * Fetch paginated chronological clusters (no auth required).
 */
export async function fetchClusters({
  page = 1,
  page_size = 20,
  min_articles = 1,
  min_sources = 2,
  days_limit = 15,
} = {}) {
  const url = `${API_BASE}/clusters?page=${page}&page_size=${page_size}&min_articles=${min_articles}&min_sources=${min_sources}&days_limit=${days_limit}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch clusters: ${res.status} ${res.statusText}`);
  return res.json();
}

/**
 * Fetch full details (including articles array) for a single cluster.
 */
export async function fetchClusterDetail(clusterId) {
  const url = `${API_BASE}/clusters/${clusterId}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch cluster ${clusterId}: ${res.status} ${res.statusText}`);
  return res.json();
}

// ── Telemetry ─────────────────────────────────────────────────────────────────

// Client-side click deduplication state (mirrors backend 5-min DEDUP_WINDOW)
const _clickCooldowns = new Map(); // clusterId → timestamp

/**
 * Log a click interaction. Client-side dedup prevents duplicate calls
 * within 5 minutes (matching backend's DEDUP_WINDOW_MINUTES).
 *
 * @param {number} clusterId
 * @param {string} [eventType='click'] — 'click' or 'visit_source'
 */
export function logClick(clusterId, eventType = 'click') {
  const key = `${clusterId}:${eventType}`;
  const last = _clickCooldowns.get(key);
  if (last && Date.now() - last < CLICK_DEDUP_MS) return;
  _clickCooldowns.set(key, Date.now());
  sendTelemetry('/interactions/click', { cluster_id: clusterId, event_type: eventType });
}

/**
 * Log a read_summary interaction with dwell time.
 * Pre-clamps to 120s (matching backend DWELL_TIME_CAP).
 *
 * @param {number} clusterId
 * @param {number} dwellSeconds — raw accumulated dwell time in seconds
 * @param {{ useBeacon?: boolean }} options
 */
export function logRead(clusterId, dwellSeconds, options = {}) {
  const clamped = Math.min(Math.floor(dwellSeconds), 120);
  if (clamped < 5) return; // don't send trivial reads
  sendTelemetry('/interactions/read', { cluster_id: clusterId, dwell_time: clamped }, options);
}

/**
 * Log scroll visibility (max rank index the user scrolled to).
 * Used by backend to determine which recommended items were "seen" (for ignored penalty).
 *
 * @param {number} maxRankIndex — 1-based rank position of deepest visible cluster
 * @param {{ useBeacon?: boolean }} options
 */
export function logVisibility(maxRankIndex, options = {}) {
  if (maxRankIndex <= 0) return;
  sendTelemetry(
    '/interactions/visibility',
    { max_scroll_index: maxRankIndex },
    options
  );
}
