import { useState, useEffect, useCallback, useRef } from 'react';
import { Activity, Filter, Loader2, AlertTriangle, RefreshCw, Clock, Sparkles } from 'lucide-react';
import { ClusterCard } from './ClusterCard';
import { EventDetailView } from './EventDetailView';
import { fetchClusters, fetchRecommendedClusters, logVisibility } from '../services/api';
import { useAuth } from '../context/AuthContext';

const filterOptions = [
  { id: 'all', label: 'Tous' },
  { id: 'politique', label: 'Politique' },
  { id: 'economie', label: 'Économie' },
  { id: 'sport', label: 'Sport' },
  { id: 'technologie', label: 'Technologie' },
  { id: 'societe', label: 'Société' },
];

const PAGE_SIZE = 20;
const MIN_ARTICLES = 1;
const MIN_SOURCES = 2;
const DAYS_LIMIT = 15;
const REFRESH_COOLDOWN_MS = 30_000; // 30 seconds between recommender refreshes

export function ClusterFeed() {
  const { token, getColdStartLabel } = useAuth();

  // Tab state: 'recommended' | 'latest'
  const [activeTab, setActiveTab] = useState('recommended');
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedCluster, setSelectedCluster] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // "Pour vous" (recommended) state
  const [recClusters, setRecClusters] = useState([]);
  const [recMode, setRecMode] = useState('cold_start');
  const [recLoading, setRecLoading] = useState(false);
  const [recError, setRecError] = useState(null);
  const [canRefresh, setCanRefresh] = useState(true);
  const lastRefreshRef = useRef(0);

  // "Récents" (chronological) state
  const [latestClusters, setLatestClusters] = useState([]);
  const [latestMeta, setLatestMeta] = useState(null);
  const [latestPage, setLatestPage] = useState(1);
  const [latestLoading, setLatestLoading] = useState(false);
  const [latestLoadingMore, setLatestLoadingMore] = useState(false);
  const [latestError, setLatestError] = useState(null);

  // Scroll / visibility tracking for the recommended tab
  const maxObservedRank = useRef(0);
  const cardRefs = useRef({}); // clusterId → DOM element ref
  const observerRef = useRef(null);

  // ── Recommended Feed ────────────────────────────────────────────────────────

  const loadRecommended = useCallback(async () => {
    if (!token) return;
    setRecLoading(true);
    setRecError(null);
    try {
      const data = await fetchRecommendedClusters();
      setRecClusters(data.clusters || []);
      setRecMode(data.mode || 'cold_start');
      maxObservedRank.current = 0; // reset scroll tracking on new batch
    } catch (err) {
      setRecError(err.message || 'Erreur lors du chargement.');
    } finally {
      setRecLoading(false);
    }
  }, [token]);

  // Load recommended on mount and when token becomes available
  useEffect(() => {
    if (token) loadRecommended();
  }, [token, loadRecommended]);

  const handleRefresh = () => {
    const now = Date.now();
    if (now - lastRefreshRef.current < REFRESH_COOLDOWN_MS) return;
    lastRefreshRef.current = now;
    setCanRefresh(false);
    loadRecommended().finally(() => {
      // Re-enable after cooldown
      setTimeout(() => setCanRefresh(true), REFRESH_COOLDOWN_MS);
    });
  };

  // ── Chronological Feed ──────────────────────────────────────────────────────

  const loadLatest = useCallback(async (page = 1, append = false) => {
    try {
      if (append) setLatestLoadingMore(true);
      else { setLatestLoading(true); setLatestError(null); }

      const data = await fetchClusters({
        page,
        page_size: PAGE_SIZE,
        min_articles: MIN_ARTICLES,
        min_sources: MIN_SOURCES,
        days_limit: DAYS_LIMIT,
      });

      setLatestMeta(data.meta);
      setLatestClusters(prev => append ? [...prev, ...data.clusters] : data.clusters);
      setLatestPage(page);
    } catch (err) {
      setLatestError(err.message || 'Erreur lors du chargement.');
    } finally {
      setLatestLoading(false);
      setLatestLoadingMore(false);
    }
  }, []);

  // Load chronological feed when switching to it (lazy load)
  useEffect(() => {
    if (activeTab === 'latest' && latestClusters.length === 0) {
      loadLatest(1, false);
    }
  }, [activeTab, latestClusters.length, loadLatest]);

  // ── Scroll / Visibility Tracking (recommended tab only) ────────────────────

  // Set up IntersectionObserver on recommended cluster cards
  useEffect(() => {
    if (activeTab !== 'recommended' || recClusters.length === 0) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const rank = parseInt(entry.target.dataset.rank || '0', 10);
            if (rank > maxObservedRank.current) {
              maxObservedRank.current = rank;
            }
          }
        });
      },
      { threshold: 0.5 }
    );

    // Observe all card elements
    Object.values(cardRefs.current).forEach(el => {
      if (el) observerRef.current.observe(el);
    });

    return () => {
      if (observerRef.current) observerRef.current.disconnect();
    };
  }, [activeTab, recClusters]);

  // Flush visibility on tab switch or unmount
  function flushVisibility() {
    if (maxObservedRank.current > 0) {
      logVisibility(maxObservedRank.current, { useBeacon: false });
      maxObservedRank.current = 0;
    }
  }

  useEffect(() => {
    // Send visibility data when tab becomes hidden or component unmounts
    const handleVisChange = () => {
      if (document.hidden && activeTab === 'recommended') {
        logVisibility(maxObservedRank.current, { useBeacon: true });
      }
    };
    document.addEventListener('visibilitychange', handleVisChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisChange);
      if (activeTab === 'recommended') flushVisibility();
    };
  }, [activeTab]);

  // ── Modal handlers ──────────────────────────────────────────────────────────

  const handleClusterClick = (cluster) => {
    setSelectedCluster(cluster);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setTimeout(() => setSelectedCluster(null), 500);
  };

  // ── Filtering (latest tab only) ─────────────────────────────────────────────

  const filteredLatest = latestClusters.filter((cluster) => {
    if (activeFilter === 'all') return true;
    const label = String(cluster.topic_label || 'Divers').trim().toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const filter = String(activeFilter).trim().toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return label === filter;
  });

  // ── Cold-start status label ─────────────────────────────────────────────────

  const coldStartStatus = getColdStartLabel(recMode);

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <section id="clusters" className="py-20 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-8">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <h2 className="font-serif text-4xl sm:text-5xl text-white">
                Clusters en Direct
              </h2>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-reliable/10 border border-reliable/20 rounded-full">
                <Activity className="w-4 h-4 text-reliable live-dot" />
                <span className="text-sm text-reliable font-medium">Live</span>
              </div>
            </div>
            <p className="text-white/60 text-lg">
              {activeTab === 'recommended'
                ? recLoading
                  ? 'Calcul de votre feed…'
                  : `${recClusters.length} clusters sélectionnés`
                : latestLoading
                ? 'Chargement des clusters...'
                : `${latestMeta?.total ?? latestClusters.length} clusters actifs`}
            </p>
          </div>

          {/* Tab switcher */}
          <div className="flex items-center gap-2">
            <button
              id="tab-recommended"
              onClick={() => setActiveTab('recommended')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'recommended'
                  ? 'bg-ai/20 border border-ai/40 text-ai'
                  : 'bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              Pour vous
            </button>
            <button
              id="tab-latest"
              onClick={() => setActiveTab('latest')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'latest'
                  ? 'bg-white/10 border border-white/20 text-white'
                  : 'bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10'
              }`}
            >
              <Clock className="w-4 h-4" />
              Récents
            </button>
          </div>
        </div>

        {/* ── RECOMMENDED TAB ─────────────────────────────────────────────── */}
        {activeTab === 'recommended' && (
          <>
            {/* Cold-start / personalization banner */}
            <div className={`flex items-center justify-between mb-6 px-4 py-3 rounded-xl border transition-all ${
              coldStartStatus.isPersonalized
                ? 'bg-ai/5 border-ai/20 text-ai'
                : 'bg-white/3 border-white/10 text-white/50'
            }`}>
              <span className="text-sm font-medium">{coldStartStatus.label}</span>
              <button
                id="btn-refresh-feed"
                onClick={handleRefresh}
                disabled={!canRefresh || recLoading}
                title={canRefresh ? 'Recalculer votre feed' : 'Veuillez attendre 30 secondes'}
                className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-all ${
                  canRefresh && !recLoading
                    ? 'bg-white/5 border-white/10 text-white/60 hover:text-white hover:bg-white/10 cursor-pointer'
                    : 'bg-white/3 border-white/5 text-white/20 cursor-not-allowed'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${recLoading ? 'animate-spin' : ''}`} />
                {recLoading ? 'Calcul…' : 'Actualiser'}
              </button>
            </div>

            {/* Loading */}
            {recLoading && (
              <div className="flex flex-col items-center justify-center py-24 gap-4">
                <Loader2 className="w-10 h-10 text-white/40 animate-spin" />
                <p className="text-white/50 text-sm">Exploration stochastique en cours…</p>
              </div>
            )}

            {/* Error */}
            {recError && !recLoading && (
              <div className="flex flex-col items-center justify-center py-24 gap-4">
                <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center">
                  <AlertTriangle className="w-8 h-8 text-red-400" />
                </div>
                <h3 className="text-xl text-white">Impossible de charger le feed</h3>
                <p className="text-white/50 text-sm max-w-md text-center">{recError}</p>
                <button
                  onClick={loadRecommended}
                  className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white/70 hover:bg-white/10 hover:text-white transition-all"
                >
                  <RefreshCw className="w-4 h-4" />
                  Réessayer
                </button>
              </div>
            )}

            {/* Recommended grid */}
            {!recLoading && !recError && (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {recClusters.map((cluster, index) => (
                  <div
                    key={cluster.cluster_id}
                    data-rank={cluster.rank_position ?? index + 1}
                    ref={el => { cardRefs.current[cluster.cluster_id] = el; }}
                  >
                    <ClusterCard
                      cluster={cluster}
                      index={index}
                      onClick={() => handleClusterClick(cluster)}
                    />
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ── LATEST TAB ──────────────────────────────────────────────────── */}
        {activeTab === 'latest' && (
          <>
            {/* Filter Tabs */}
            <div className="flex items-center gap-2 flex-wrap mb-6">
              <Filter className="w-4 h-4 text-white/40 mr-2" />
              {filterOptions.map((option) => (
                <button
                  key={option.id}
                  onClick={() => setActiveFilter(option.id)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    activeFilter === option.id
                      ? 'bg-white text-black'
                      : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {/* Loading */}
            {latestLoading && (
              <div className="flex flex-col items-center justify-center py-24 gap-4">
                <Loader2 className="w-10 h-10 text-white/40 animate-spin" />
                <p className="text-white/50 text-sm">Connexion au moteur de découverte...</p>
              </div>
            )}

            {/* Error */}
            {latestError && !latestLoading && (
              <div className="flex flex-col items-center justify-center py-24 gap-4">
                <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center">
                  <AlertTriangle className="w-8 h-8 text-red-400" />
                </div>
                <h3 className="text-xl text-white">Impossible de charger les clusters</h3>
                <p className="text-white/50 text-sm max-w-md text-center">{latestError}</p>
                <button
                  onClick={() => loadLatest(1, false)}
                  className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white/70 hover:bg-white/10 hover:text-white transition-all"
                >
                  <RefreshCw className="w-4 h-4" />
                  Réessayer
                </button>
              </div>
            )}

            {/* Latest grid */}
            {!latestLoading && !latestError && (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                  {filteredLatest.map((cluster, index) => (
                    <ClusterCard
                      key={cluster.cluster_id}
                      cluster={cluster}
                      index={index}
                      onClick={() => handleClusterClick(cluster)}
                    />
                  ))}
                </div>

                {/* Empty filtered state */}
                {filteredLatest.length === 0 && latestClusters.length > 0 && (
                  <div className="text-center py-20">
                    <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Filter className="w-8 h-8 text-white/40" />
                    </div>
                    <h3 className="text-xl text-white mb-2">Aucun cluster trouvé</h3>
                    <p className="text-white/60">Essayez un autre filtre</p>
                  </div>
                )}

                {/* Load More */}
                {latestMeta && latestPage < latestMeta.pages && filteredLatest.length > 0 && (
                  <div className="mt-12 text-center">
                    <button
                      onClick={() => loadLatest(latestPage + 1, true)}
                      disabled={latestLoadingMore}
                      className="btn-secondary flex items-center gap-2 mx-auto disabled:opacity-50"
                    >
                      {latestLoadingMore ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Chargement...
                        </>
                      ) : (
                        `Charger plus de clusters (page ${latestPage + 1}/${latestMeta.pages})`
                      )}
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>

      {/* Event Detail Modal */}
      <EventDetailView
        cluster={selectedCluster}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />
    </section>
  );
}
