import { useState, useEffect, useCallback } from 'react';
import { Activity, Filter, Loader2, AlertTriangle, RefreshCw } from 'lucide-react';
import { ClusterCard } from './ClusterCard';
import { EventDetailView } from './EventDetailView';
import { fetchClusters } from '../services/api';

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
const MIN_SOURCES = 2;   // lowered to 2 to avoid returning 0 clusters
const DAYS_LIMIT = 15;   // "within 15 days"

export function ClusterFeed() {
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedCluster, setSelectedCluster] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // API state
  const [clusters, setClusters] = useState([]);
  const [meta, setMeta] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const loadClusters = useCallback(async (page = 1, append = false) => {
    try {
      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
        setError(null);
      }

      const data = await fetchClusters({ 
        page, 
        page_size: PAGE_SIZE, 
        min_articles: MIN_ARTICLES,
        min_sources: MIN_SOURCES,
        days_limit: DAYS_LIMIT
      });

      setMeta(data.meta);
      setClusters(prev => append ? [...prev, ...data.clusters] : data.clusters);
      setCurrentPage(page);
    } catch (err) {
      setError(err.message || 'Une erreur est survenue en récupérant les clusters.');
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadClusters(1, false);
  }, [loadClusters]);

  const handleLoadMore = () => {
    if (meta && currentPage < meta.pages) {
      loadClusters(currentPage + 1, true);
    }
  };

  const filteredClusters = clusters.filter((cluster) => {
    if (activeFilter === 'all') return true;
    const rawLabel = cluster.topic_label || 'Divers';
    const label = String(rawLabel).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const cleanFilter = String(activeFilter).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    
    console.log('Filter check', { raw: rawLabel, preppedLabel: label, filterToMatch: cleanFilter, match: label === cleanFilter });
    return label === cleanFilter;
  });

  const handleClusterClick = (cluster) => {
    setSelectedCluster(cluster);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setTimeout(() => setSelectedCluster(null), 500);
  };

  const totalArticles = clusters.reduce((acc, c) => acc + (c.article_count || 0), 0);

  return (
    <section id="clusters" className="py-20 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-12">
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
              {isLoading
                ? 'Chargement des clusters...'
                : `${totalArticles} articles analysés • ${meta?.total ?? clusters.length} clusters actifs`}
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-2 flex-wrap">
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
        </div>

        {/* Loading skeleton */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <Loader2 className="w-10 h-10 text-white/40 animate-spin" />
            <p className="text-white/50 text-sm">Connexion au moteur de découverte...</p>
          </div>
        )}

        {/* Error state */}
        {error && !isLoading && (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-red-400" />
            </div>
            <h3 className="text-xl text-white">Impossible de charger les clusters</h3>
            <p className="text-white/50 text-sm max-w-md text-center">{error}</p>
            <button
              onClick={() => loadClusters(1, false)}
              className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white/70 hover:bg-white/10 hover:text-white transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              Réessayer
            </button>
          </div>
        )}

        {/* Clusters Grid */}
        {!isLoading && !error && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredClusters.map((cluster, index) => (
                <ClusterCard
                  key={cluster.cluster_id}
                  cluster={cluster}
                  index={index}
                  onClick={() => handleClusterClick(cluster)}
                />
              ))}
            </div>

            {/* Empty State (filtered) */}
            {filteredClusters.length === 0 && clusters.length > 0 && (
              <div className="text-center py-20">
                <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Filter className="w-8 h-8 text-white/40" />
                </div>
                <h3 className="text-xl text-white mb-2">Aucun cluster trouvé</h3>
                <p className="text-white/60">Essayez un autre filtre</p>
              </div>
            )}

            {/* Load More */}
            {meta && currentPage < meta.pages && filteredClusters.length > 0 && (
              <div className="mt-12 text-center">
                <button
                  onClick={handleLoadMore}
                  disabled={isLoadingMore}
                  className="btn-secondary flex items-center gap-2 mx-auto disabled:opacity-50"
                >
                  {isLoadingMore ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Chargement...
                    </>
                  ) : (
                    `Charger plus de clusters (page ${currentPage + 1}/${meta.pages})`
                  )}
                </button>
              </div>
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
