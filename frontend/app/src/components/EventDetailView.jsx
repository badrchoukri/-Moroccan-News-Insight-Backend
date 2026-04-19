import { useEffect, useRef, useState } from 'react';
import { X, ExternalLink, Calendar, Newspaper, Sparkles, Users, Loader2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { getTopicColor } from '../data/mockClusters';
import { fetchClusterDetail } from '../services/api';
import { logClick, logRead } from '../services/api';
import { useDwellTimer } from '../hooks/useDwellTimer';
import { useAuth } from '../context/AuthContext';

export function EventDetailView({ cluster, isOpen, onClose }) {
  const overlayRef = useRef(null);
  const contentRef = useRef(null);
  const { incrementInteraction } = useAuth();

  // Full cluster detail (with articles) fetched from the API
  const [detail, setDetail] = useState(null);
  const [isFetching, setIsFetching] = useState(false);
  const [fetchError, setFetchError] = useState(null);

  // Dwell timer — tracks active reading time
  const { progressSeconds, engagementThreshold, isEngaged } = useDwellTimer(
    cluster?.cluster_id ?? null,
    isOpen
  );

  // Lock body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleEscape = (e) => { if (e.key === 'Escape' && isOpen) onClose(); };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  // Fetch full detail whenever a cluster is opened
  useEffect(() => {
    if (isOpen && cluster?.cluster_id) {
      setDetail(null);
      setFetchError(null);
      setIsFetching(true);

      // Log a click interaction when modal opens
      logClick(cluster.cluster_id, 'click');
      incrementInteraction();

      fetchClusterDetail(cluster.cluster_id)
        .then(data => setDetail(data))
        .catch(err => setFetchError(err.message || 'Erreur lors du chargement.'))
        .finally(() => setIsFetching(false));
    }
  }, [isOpen, cluster?.cluster_id]);

  const handleOverlayClick = (e) => {
    if (e.target === overlayRef.current) onClose();
  };

  const handleArticleClick = (clusterId) => {
    logClick(clusterId, 'visit_source');
    incrementInteraction();
  };

  if (!cluster) return null;

  // Use fetched detail when available, fall back to the summary from feed
  const data = detail || cluster;
  const topicColor = getTopicColor(data.topic_label);

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  // Compute engagement progress bar width (0–100%)
  const progressPct = Math.min((progressSeconds / engagementThreshold) * 100, 100);

  return (
    <div
      ref={overlayRef}
      onClick={handleOverlayClick}
      className={`fixed inset-0 z-50 flex justify-end transition-all duration-500 ${
        isOpen ? 'visible' : 'invisible'
      }`}
    >
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity duration-500 ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Offcanvas Panel */}
      <div
        ref={contentRef}
        className={`relative w-full max-w-2xl h-full bg-dark-card border-l border-dark-border overflow-y-auto transition-transform duration-500 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-dark-card/95 backdrop-blur-md border-b border-dark-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className={`px-3 py-1 rounded-full text-xs font-medium border ${topicColor.bg} ${topicColor.text} ${topicColor.border}`}>
                {data.topic_label}
              </span>
              <span className="text-white/50 text-sm flex items-center gap-1.5">
                <Users className="w-4 h-4" />
                {data.article_count} médias
              </span>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">

          {/* Loading state */}
          {isFetching && (
            <div className="flex flex-col items-center justify-center py-24 gap-4">
              <Loader2 className="w-10 h-10 text-white/30 animate-spin" />
              <p className="text-white/40 text-sm">Chargement des articles...</p>
            </div>
          )}

          {/* Error state */}
          {fetchError && !isFetching && (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <AlertTriangle className="w-8 h-8 text-red-400" />
              <p className="text-white/50 text-sm text-center">{fetchError}</p>
            </div>
          )}

          {/* Main content — shown only when data is loaded */}
          {!isFetching && !fetchError && (
            <>
              {/* AI Briefing Section */}
              <div className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-ai/30 to-ai/10 flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-ai" />
                  </div>
                  <span className="label-text text-ai">BRIEFING IA</span>
                </div>
                <div className="p-5 rounded-xl bg-gradient-to-br from-ai/10 to-ai/5 border border-ai/20">
                  <p className="text-white/90 leading-relaxed text-base">
                    {data.ai_summary}
                  </p>
                  <div className="mt-4 flex items-center gap-2 text-xs text-white/40">
                    <span>Généré par</span>
                    <span className="px-2 py-0.5 bg-white/10 rounded text-white/60 uppercase">
                      {data.model_used}
                    </span>
                  </div>
                </div>

                {/* ── Engagement Indicator ── */}
                <div className="mt-3">
                  {isEngaged ? (
                    <div className="flex items-center gap-2 text-xs text-emerald-400/80 animate-fade-in">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Profil mis à jour</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-0.5 bg-white/5 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-ai/50 rounded-full transition-all duration-500"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <span className="text-xs text-white/20 whitespace-nowrap">
                        Lecture en cours…
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Sources Tags */}
              <div className="mb-8">
                <h4 className="label-text text-white/40 mb-3">SOURCES</h4>
                <div className="flex flex-wrap gap-2">
                  {(data.sources || []).map((source, index) => (
                    <span
                      key={index}
                      className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-sm text-white/70"
                    >
                      {source}
                    </span>
                  ))}
                </div>
              </div>

              {/* Articles List */}
              <div>
                <h4 className="label-text text-white/40 mb-4">
                  ARTICLES SOURCES ({(data.articles || []).length})
                </h4>
                <div className="space-y-3">
                  {(data.articles || []).map((article, index) => (
                    <a
                      key={index}
                      href={article.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => handleArticleClick(data.cluster_id)}
                      className="group block p-4 rounded-xl bg-white/[0.03] border border-white/5 hover:bg-white/[0.06] hover:border-white/10 transition-all"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <h5 className="text-white font-medium mb-2 line-clamp-2 group-hover:text-ai transition-colors">
                            {article.title}
                          </h5>
                          <div className="flex items-center gap-4 text-xs text-white/50 mb-2">
                            <span className="flex items-center gap-1.5">
                              <Newspaper className="w-3.5 h-3.5" />
                              {article.source}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5" />
                              {formatDate(article.published_date)}
                            </span>
                          </div>
                          <p className="text-sm text-white/50 line-clamp-2">
                            {article.body_preview}
                          </p>
                        </div>
                        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-white/30 group-hover:text-ai group-hover:bg-ai/10 transition-all">
                          <ExternalLink className="w-4 h-4" />
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            </>
          )}

        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-dark-card/95 backdrop-blur-md border-t border-dark-border px-6 py-4">
          <div className="flex items-center justify-between">
            <span className="text-white/40 text-sm">
              Cluster #{data.cluster_id}
            </span>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white/70 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
