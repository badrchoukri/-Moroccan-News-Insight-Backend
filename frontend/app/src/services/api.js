/**
 * api.js — Central API client for the Moroccan News Discovery Engine.
 * All fetch calls go through here so the base URL is managed in one place.
 *
 * In dev mode, Vite proxies /api → http://localhost:8000/api (see vite.config.js).
 * In production (served by FastAPI), requests go to the same origin.
 */

const API_BASE = '/api/v1';

/**
 * Fetch a paginated list of clusters.
 * @param {object} params
 * @param {number} params.page
 * @param {number} params.page_size
 * @param {number} params.min_articles
 * @returns {Promise<{meta: object, clusters: Array}>}
 */
export async function fetchClusters({ page = 1, page_size = 20, min_articles = 1, min_sources = 2, days_limit = 15 } = {}) {
  const url = `${API_BASE}/clusters?page=${page}&page_size=${page_size}&min_articles=${min_articles}&min_sources=${min_sources}&days_limit=${days_limit}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch clusters: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

/**
 * Fetch full details (including articles array) for a single cluster.
 * @param {number} clusterId
 * @returns {Promise<object>}
 */
export async function fetchClusterDetail(clusterId) {
  const url = `${API_BASE}/clusters/${clusterId}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch cluster ${clusterId}: ${res.status} ${res.statusText}`);
  }
  return res.json();
}
