import { useState } from 'react';
import { Newspaper, ChevronRight, Sparkles } from 'lucide-react';
import { getTopicColor } from '../data/mockClusters';

export function ClusterCard({ cluster, index, onClick }) {
  const [isHovered, setIsHovered] = useState(false);
  const topicColor = getTopicColor(cluster.topic_label);

  // Defensive fallbacks — the recommendation API may omit these fields
  const sources = Array.isArray(cluster.sources) ? cluster.sources : [];
  const displaySources = sources.slice(0, 4);
  const remainingSources = Math.max(0, sources.length - 4);

  return (
    <div
      className="cluster-card card-glow bg-dark-card border border-dark-border rounded-xl overflow-hidden opacity-0 animate-fade-in-up cursor-pointer group relative"
      style={{ animationDelay: `${index * 100}ms`, animationFillMode: 'forwards' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
    >
      <div className="p-5">
        {/* Header: Topic Badge + Article Count */}
        <div className="flex items-center justify-between mb-4">
          <span className={`px-3 py-1 rounded-full text-xs font-medium border ${topicColor.bg} ${topicColor.text} ${topicColor.border}`}>
            {cluster.topic_label}
          </span>
          <div className="flex items-center gap-2 text-sm text-white/60">
            <Newspaper className="w-4 h-4" />
            <span className="font-display font-medium">
              Couvert par <span className="text-white">{cluster.article_count}</span> médias
            </span>
          </div>
        </div>

        {/* AI Summary - Truncated to 3 lines */}
        <div className="mb-5">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-5 h-5 rounded-full bg-ai/20 flex items-center justify-center">
              <Sparkles className="w-3 h-3 text-ai" />
            </div>
            <span className="text-xs text-ai font-medium uppercase tracking-wider">Résumé IA</span>
          </div>
          <p className={`leading-relaxed line-clamp-3 ${cluster.ai_summary ? 'text-white/70' : 'text-white/40 italic'}`}>
            {cluster.ai_summary || "Résumé en cours de rédaction par l'IA..."}
          </p>
        </div>

        {/* Sources Tags */}
        <div className="mb-4">
          <div className="flex flex-wrap gap-2">
            {displaySources.map((source, idx) => (
              <span
                key={idx}
                className="px-2.5 py-1 bg-white/5 border border-white/10 rounded-md text-xs text-white/60"
              >
                {source}
              </span>
            ))}
            {remainingSources > 0 && (
              <span className="px-2.5 py-1 bg-white/5 border border-white/10 rounded-md text-xs text-white/40">
                +{remainingSources}
              </span>
            )}
          </div>
        </div>

        {/* Action Button */}
        <div className="flex items-center justify-between pt-4 border-t border-dark-border">
          <span className="text-xs text-white/40">
            Cluster #{cluster.cluster_id}
          </span>
          <div 
            className={`flex items-center gap-2 text-sm font-medium transition-all duration-300 ${
              isHovered ? 'text-ai translate-x-1' : 'text-white/60'
            }`}
          >
            <span>Voir le détail</span>
            <ChevronRight 
              className={`w-4 h-4 transition-transform duration-300 ${
                isHovered ? 'translate-x-1' : ''
              }`} 
            />
          </div>
        </div>
      </div>

      {/* Hover Glow Effect */}
      <div 
        className={`absolute inset-0 rounded-xl transition-opacity duration-300 pointer-events-none ${
          isHovered ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background: 'radial-gradient(circle at 50% 0%, rgba(59, 130, 246, 0.08) 0%, transparent 50%)',
        }}
      />
    </div>
  );
}
