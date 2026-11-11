import { mockTrackInteraction, USE_MOCK_DATA } from './mockData'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'

// Token management
const TOKEN_KEY = 'aji_token'
const GUEST_KEY = 'aji_guest'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.removeItem(GUEST_KEY)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(GUEST_KEY)
}

export function isGuest(): boolean {
  return localStorage.getItem(GUEST_KEY) === 'true'
}

export function setGuest(): void {
  localStorage.setItem(GUEST_KEY, 'true')
  localStorage.removeItem(TOKEN_KEY)
}

// API request helper
interface ApiOptions {
  method?: string
  body?: Record<string, unknown>
  auth?: boolean
}

async function apiRequest<T>(endpoint: string, options: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = options
  const url = `${API_BASE_URL}${endpoint}`

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (auth) {
    const token = getToken()
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  if (response.status === 401) {
    clearToken()
    window.location.href = '/#/login'
    throw new Error('Session expirée')
  }

  if (!response.ok) {
    const errorText = await response.text()
    let errorMessage = 'Erreur serveur'
    try {
      const errorJson = JSON.parse(errorText)
      errorMessage = errorJson.detail || errorJson.message || errorMessage
    } catch {
      errorMessage = errorText || errorMessage
    }
    throw new Error(errorMessage)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json()
}

// Types
export interface Cluster {
  cluster_id: number
  topic_label: string
  headline: string
  article_count: number
  sources: string[]
  ai_summary: string
  model_used: string
  article_count_at_summary: number
  image_url?: string
  published_at?: string
  rank_position?: number
  final_score?: number
  debug?: {
    recency_score: number
    diversity_score: number
    engagement_score: number
  }
}

export interface ClusterResponse {
  items: Cluster[]
  total: number
  page: number
  page_size: number
  has_next: boolean
}

export interface Article {
  article_id: number
  title: string
  source: string
  url: string
  published_date: string
  scraped_at: string
  body_preview: string
}

export interface ClusterDetail extends Cluster {
  summary_updated_at: string
  articles: Article[]
}

export interface StatsData {
  total_articles: number
  active_sources: number
  topics_covered: number
  ai_summaries_generated: number
  articles_per_day: { date: string; count: number }[]
  top_topics: { topic: string; count: number }[]
}

export interface User {
  id: number
  name: string
  email: string
}

export interface AuthResponse {
  token: string
  user: User
}

// ===================== NEW SIDEBAR INTERFACES =====================

/** 60-Second Catch Up brief item */
export interface BriefingItem {
  id: number
  summary: string
  topic: string
  clusterId: number
}

/** Trending topic pill for sidebar */
export interface TrendingSidebarTopic {
  label: string
  count: number
}

/** Daily anchor widget data (date, forex, weather) */
export interface DailyAnchorData {
  date: string
  formattedDate: string
  dayName: string
  usdToMad: number
  eurToMad: number
  weather: {
    condition: 'sunny' | 'cloudy' | 'rainy' | 'windy' | 'partly-cloudy'
    temp: number
    feelsLike: number
    humidity: number
    windSpeed: number
  }
}

/** A single publisher and their top headline */
export interface PublisherNews {
  publisherId: string
  name: string
  initials: string
  color: string
  topHeadline: string
  topUrl: string
  articleCount: number
  updatedAt: string
}

/** Language distribution for analytics */
export interface LanguageSplit {
  arabic: number
  french: number
  english: number
  totalArticles: number
}

/** Full briefing payload for the left sidebar */
export interface DailyBriefingData {
  catchUp: BriefingItem[]
  trending: TrendingSidebarTopic[]
  anchor: DailyAnchorData
}

// API functions
export async function fetchClusters(
  page: number = 1,
  pageSize: number = 20,
  topic?: string
): Promise<ClusterResponse> {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
    min_articles: '2',
    min_sources: '1',
    days_limit: '5',
  })
  if (topic && topic !== 'Tous') {
    params.append('topic', topic)
  }
  const res = await apiRequest<any>(`/clusters?${params.toString()}`, { auth: false })
  return {
    items: res.clusters || [],
    total: res.meta?.total || 0,
    page: res.meta?.page || 1,
    page_size: res.meta?.page_size || 20,
    has_next: res.meta ? res.meta.page < res.meta.pages : false,
  }
}

export async function fetchClusterDetail(clusterId: number): Promise<ClusterDetail> {
  return apiRequest<ClusterDetail>(`/clusters/${clusterId}`, { auth: false })
}

export async function fetchStats(): Promise<StatsData> {
  const res = await apiRequest<any>('/stats', { auth: false })
  return {
    total_articles: res.total_articles || 0,
    active_sources: res.total_sources || 0,
    topics_covered: res.total_clusters || 0,
    ai_summaries_generated: res.total_clusters || 0,
    articles_per_day: [],
    top_topics: [],
  }
}

export interface SidebarData {
  publishers: PublisherNews[]
  briefing: BriefingItem[]
  trending: TrendingSidebarTopic[]
  language: LanguageSplit
}

export async function fetchSidebarData(): Promise<SidebarData> {
  return apiRequest<SidebarData>('/stats/sidebar', { auth: false })
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const res = await apiRequest<any>('/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  })
  return {
    token: res.access_token,
    user: {
      id: 0,
      name: email.split('@')[0],
      email: email,
    }
  }
}

export async function register(name: string, email: string, password: string): Promise<AuthResponse> {
  const res = await apiRequest<any>('/auth/register', {
    method: 'POST',
    body: { email, password },
    auth: false,
  })
  return {
    token: res.access_token,
    user: {
      id: 0,
      name: name || email.split('@')[0],
      email: email,
    }
  }
}

// Engagement tracking
const clickedClusters = new Set<number>()
const readClusters = new Set<number>()
const visibleClusters = new Set<number>()

export async function trackClick(clusterId: number): Promise<void> {
  if (clickedClusters.has(clusterId)) return
  clickedClusters.add(clusterId)
  if (USE_MOCK_DATA) {
    return mockTrackInteraction()
  }
  try {
    await apiRequest('/interactions/click', {
      method: 'POST',
      body: { cluster_id: clusterId, event_type: 'click' },
    })
  } catch {
    // Silent fail
  }
}

export async function trackRead(clusterId: number, dwellTimeMs: number): Promise<void> {
  if (readClusters.has(clusterId)) return
  if (dwellTimeMs < 3000) return
  readClusters.add(clusterId)
  if (USE_MOCK_DATA) {
    return mockTrackInteraction()
  }
  try {
    await apiRequest('/interactions/read', {
      method: 'POST',
      body: { cluster_id: clusterId, dwell_time: Math.round(dwellTimeMs / 1000) },
    })
  } catch {
    // Silent fail
  }
}

export async function trackVisibility(clusterId: number, position: number): Promise<void> {
  if (visibleClusters.has(clusterId)) return
  visibleClusters.add(clusterId)
  if (USE_MOCK_DATA) {
    return mockTrackInteraction()
  }
  setTimeout(async () => {
    try {
      await apiRequest('/interactions/visibility', {
        method: 'POST',
        body: { max_scroll_index: position },
      })
    } catch {
      // Silent fail
    }
  }, 1000)
}

export async function trackSourceVisit(clusterId: number, articleId: number): Promise<void> {
  if (USE_MOCK_DATA) {
    return mockTrackInteraction()
  }
  try {
    await apiRequest('/interactions/click', {
      method: 'POST',
      body: { cluster_id: clusterId, article_id: articleId, action: 'visit_source' },
    })
  } catch {
    // Silent fail
  }
}
