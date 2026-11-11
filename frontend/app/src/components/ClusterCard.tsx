import { useEffect, useState } from 'react'
import { Clock, FileText } from 'lucide-react'
import type { Cluster } from '@/services/api'
import { CategoryFallback } from './CategoryGradient'
import { useVisibilityTracking } from '@/hooks/useEngagement'

interface ClusterCardProps {
  cluster: Cluster
  index: number
  onClick: (cluster: Cluster) => void
  style?: React.CSSProperties
}

function getRelativeTime(dateStr?: string): string {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  const diffHour = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHour / 24)

  if (diffMin < 1) return 'A l\'instant'
  if (diffMin < 60) return `Il y a ${diffMin}min`
  if (diffHour < 24) return `Il y a ${diffHour}h`
  if (diffDay < 7) return `Il y a ${diffDay}j`
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

function SourceChip({ name }: { name: string }) {
  const initials = name.slice(0, 2).toUpperCase()
  return (
    <div
      className="w-5 h-5 rounded-full bg-surface-muted flex items-center justify-center"
      title={name}
    >
      <span className="text-[9px] font-semibold text-text-secondary">{initials}</span>
    </div>
  )
}

export function ClusterCard({ cluster, index, onClick, style }: ClusterCardProps) {
  useVisibilityTracking(cluster.cluster_id, index)

  const [imageFailed, setImageFailed] = useState(false)

  useEffect(() => {
    setImageFailed(false)
  }, [cluster.cluster_id, cluster.image_url])

  const hasImage = !!cluster.image_url && !imageFailed
  const relativeTime = getRelativeTime(cluster.published_at)

  return (
    <article
      id={`cluster-card-${cluster.cluster_id}`}
      onClick={() => onClick(cluster)}
      style={style}
      className="cluster-card group bg-white border border-border-default rounded-card shadow-card hover:shadow-card-hover hover:scale-[1.005] hover:border-border-subtle transition-all duration-200 cursor-pointer overflow-hidden"
    >
      {/* Image Area */}
      <div className="relative w-full aspect-[16/9] overflow-hidden rounded-t-card">
        {hasImage ? (
          <img
            src={cluster.image_url}
            alt={cluster.headline}
            className="w-full h-full object-cover group-hover:scale-[1.04] group-hover:-translate-y-0.5 transition-transform duration-400"
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <CategoryFallback topicLabel={cluster.topic_label} className="rounded-t-card" />
        )}
        {/* Category Badge */}
        <div className="absolute top-3 left-3 px-2 py-1 bg-ink/70 backdrop-blur-sm rounded-chip">
          <span className="text-[10px] font-semibold text-white uppercase tracking-wider">
            {cluster.topic_label}
          </span>
        </div>
        {/* Recommended badge */}
        {cluster.rank_position !== undefined && (
          <div className="absolute top-3 right-3 px-2 py-1 bg-terracotta/90 backdrop-blur-sm rounded-chip">
            <span className="text-[10px] font-semibold text-white">Recommande</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-5 flex flex-col gap-3">
        {/* Headline */}
        <h3 className="font-sans text-base font-semibold text-text-primary line-clamp-2 leading-snug">
          {cluster.headline}
        </h3>

        {/* AI Summary */}
        {cluster.ai_summary && (
          <p className="text-[13px] text-text-secondary line-clamp-3 leading-relaxed">
            {cluster.ai_summary}
          </p>
        )}

        {/* Source Row */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-text-tertiary font-medium">Sources:</span>
          <div className="flex items-center gap-1">
            {cluster.sources.slice(0, 3).map((source) => (
              <SourceChip key={source} name={source} />
            ))}
            {cluster.sources.length > 3 && (
              <span className="text-[10px] text-text-tertiary bg-surface-muted px-1.5 py-0.5 rounded-chip font-medium">
                +{cluster.sources.length - 3}
              </span>
            )}
          </div>
        </div>

        {/* Meta Row */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1.5 text-text-tertiary">
            <FileText className="w-3.5 h-3.5" />
            <span className="text-[11px] font-medium">{cluster.article_count} articles</span>
          </div>
          {relativeTime && (
            <div className="flex items-center gap-1.5 text-text-tertiary">
              <Clock className="w-3.5 h-3.5" />
              <span className="text-[11px] font-medium">{relativeTime}</span>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
