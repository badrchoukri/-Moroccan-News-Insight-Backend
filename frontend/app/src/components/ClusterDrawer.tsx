import { useEffect, useCallback, useState } from 'react'
import { X, ExternalLink, FileText, Clock } from 'lucide-react'
import type { ClusterDetail } from '@/services/api'
import { useDwellTracking } from '@/hooks/useEngagement'

interface ClusterDrawerProps {
  cluster: ClusterDetail | null
  isOpen: boolean
  onClose: () => void
}

const SOURCE_BORDER_COLORS = [
  'rgba(200, 84, 61, 0.4)',
  'rgba(122, 139, 92, 0.4)',
  'rgba(201, 168, 76, 0.4)',
  'rgba(91, 141, 184, 0.4)',
  'rgba(155, 107, 158, 0.4)',
  'rgba(90, 155, 143, 0.4)',
]

function getRelativeTime(dateStr: string): string {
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

export function ClusterDrawer({ cluster, isOpen, onClose }: ClusterDrawerProps) {
  useDwellTracking(cluster?.cluster_id ?? null)
  const [imageFailed, setImageFailed] = useState(false)

  const handleEscape = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose()
  }, [onClose])

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      document.body.style.overflow = 'hidden'
    }
    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = ''
    }
  }, [isOpen, handleEscape])

  useEffect(() => {
    setImageFailed(false)
  }, [cluster?.cluster_id, cluster?.image_url])

  if (!cluster) return null

  const hasImage = !!cluster.image_url && !imageFailed
  const segmentWidth = cluster.sources.length > 0 ? 100 / cluster.sources.length : 100

  return (
    <div className="fixed inset-0 z-[100]">
      {/* Overlay */}
      <div
        className={`absolute inset-0 bg-ink/30 transition-opacity duration-200 ${isOpen ? 'open' : ''} drawer-overlay`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className={`absolute right-0 top-0 h-full w-full sm:w-[640px] bg-white shadow-drawer overflow-y-auto drawer ${isOpen ? 'open' : ''}`}
        style={{ borderRadius: '16px 0 0 16px' }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="sticky top-4 float-right mr-4 z-10 w-8 h-8 rounded-full bg-surface-muted flex items-center justify-center hover:bg-border-default transition-colors"
        >
          <X className="w-4 h-4 text-text-secondary" />
        </button>

        <div className="p-6 pt-16">
          {/* Header Image */}
          {hasImage && (
            <div className="w-full aspect-[16/9] rounded-card overflow-hidden mb-6">
              <img
                src={cluster.image_url}
                alt={cluster.headline}
                className="w-full h-full object-cover"
                onError={() => setImageFailed(true)}
              />
            </div>
          )}

          {/* Category Badge */}
          <div className="inline-flex px-2.5 py-1 bg-olive/10 rounded-chip mb-3">
            <span className="text-[11px] font-semibold text-olive uppercase tracking-wider">
              {cluster.topic_label}
            </span>
          </div>

          {/* Headline */}
          <h1 className="font-serif text-[28px] sm:text-[32px] leading-tight text-text-primary mb-3">
            {cluster.headline}
          </h1>

          {/* Meta Row */}
          <div className="flex items-center gap-3 text-text-tertiary mb-4">
            <div className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              <span className="text-xs font-medium">{cluster.article_count} articles</span>
            </div>
            {cluster.published_at && (
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span className="text-xs font-medium">{getRelativeTime(cluster.published_at)}</span>
              </div>
            )}
          </div>

          {/* Source Diversity Bar */}
          <div className="mb-2">
            <span className="text-[11px] text-text-tertiary font-medium uppercase tracking-wider">Sources</span>
          </div>
          <div className="flex h-1 rounded-full overflow-hidden mb-3 bg-surface-muted">
            {cluster.sources.map((_, i) => (
              <div
                key={i}
                className="h-full"
                style={{
                  width: `${segmentWidth}%`,
                  backgroundColor: SOURCE_BORDER_COLORS[i % SOURCE_BORDER_COLORS.length],
                }}
              />
            ))}
          </div>

          {/* Source Pills */}
          <div className="flex flex-wrap gap-1.5 mb-8">
            {cluster.sources.map((source, i) => (
              <span
                key={source}
                className="px-2.5 py-1 text-xs font-medium text-text-secondary border rounded-chip"
                style={{ borderColor: SOURCE_BORDER_COLORS[i % SOURCE_BORDER_COLORS.length] }}
              >
                {source}
              </span>
            ))}
          </div>

          {/* AI Summary Section */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-[11px] font-semibold text-text-tertiary uppercase tracking-widest">Resume IA</span>
            </div>
            <div className="bg-sand rounded-card p-5">
              <p className="text-[15px] text-text-secondary leading-relaxed">
                {cluster.ai_summary}
              </p>
            </div>
          </div>

          {/* Source Articles Section */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-[11px] font-semibold text-text-tertiary uppercase tracking-widest">Articles sources</span>
              <span className="text-[11px] text-text-tertiary">({cluster.articles.length})</span>
            </div>

            <div className="flex flex-col gap-3">
              {cluster.articles.map((article) => (
                <a
                  key={article.article_id}
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block bg-sand rounded-card p-4 hover:bg-surface-muted transition-colors duration-150 group"
                >
                  <div className="flex flex-col gap-2">
                    <span className="text-[11px] font-semibold text-terracotta uppercase tracking-wider">
                      {article.source}
                    </span>
                    <h4 className="text-sm font-medium text-text-primary line-clamp-2 leading-snug">
                      {article.title}
                    </h4>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-text-tertiary">
                        {article.published_date
                          ? new Date(article.published_date).toLocaleDateString('fr-FR', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : ''}
                      </span>
                      <span className="flex items-center gap-1 text-[11px] text-terracotta font-medium group-hover:underline">
                        Lire l'article
                        <ExternalLink className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </div>

          {/* Footer Close Button */}
          <button
            onClick={onClose}
            className="w-full mt-8 h-11 bg-sand text-text-secondary font-medium rounded-button hover:bg-surface-muted transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  )
}
