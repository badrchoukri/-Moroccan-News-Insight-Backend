import { Newspaper, ExternalLink } from 'lucide-react'
import { useSidebarData } from '@/hooks/useClusters'

function getRelativeTime(dateStr: string): string {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const now = new Date()
  const diffMin = Math.floor((now.getTime() - date.getTime()) / 60000)
  if (diffMin < 1) return "A l'instant"
  if (diffMin < 60) return `Il y a ${diffMin}min`
  return `Il y a ${Math.floor(diffMin / 60)}h`
}

export function PublisherSpotlight() {
  const { data, isLoading } = useSidebarData()
  const publishers = data?.publishers || []

  if (isLoading) return <PublisherSkeleton />
  if (!publishers.length) return null

  return (
    <div className="sidebar-glass rounded-card p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-chip bg-olive/10 flex items-center justify-center">
          <Newspaper className="w-3.5 h-3.5 text-olive" />
        </div>
        <h3 className="font-sans text-sm font-semibold text-text-primary">
          A la une
        </h3>
      </div>

      <div className="flex flex-col">
        {publishers.map((pub, index) => (
          <div
            key={pub.publisherId}
            className={`group py-2.5 ${index < publishers.length - 1 ? 'border-b border-border-subtle/60' : ''}`}
          >
            <div className="flex items-start gap-2.5">
              <div
                className="shrink-0 w-7 h-7 rounded-chip flex items-center justify-center mt-0.5"
                style={{ backgroundColor: pub.color + '15' }}
              >
                <span className="text-[9px] font-bold" style={{ color: pub.color }}>
                  {pub.initials}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="text-[11px] font-semibold text-text-primary">{pub.name}</span>
                  <span className="text-[9px] text-text-tertiary">{pub.articleCount} art.</span>
                </div>
                <div 
                  onClick={() => { if (pub.topUrl) window.open(pub.topUrl, '_blank', 'noopener,noreferrer') }}
                  className="cursor-pointer group/link"
                >
                  <p className="text-[11px] text-text-secondary leading-snug line-clamp-2 group-hover/link:text-terracotta transition-colors">
                    {pub.topHeadline}
                  </p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[9px] text-text-tertiary">{getRelativeTime(pub.updatedAt)}</span>
                    <ExternalLink className="w-3 h-3 text-text-tertiary opacity-0 group-hover/link:opacity-100 transition-opacity" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function PublisherSkeleton() {
  return (
    <div className="sidebar-glass rounded-card p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-chip bg-surface-muted animate-skeleton-pulse" />
        <div className="h-3.5 w-20 bg-surface-muted rounded animate-skeleton-pulse" />
      </div>
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex gap-2.5 py-2.5">
          <div className="shrink-0 w-7 h-7 rounded-chip bg-surface-muted animate-skeleton-pulse" />
          <div className="flex-1">
            <div className="h-3 w-16 bg-surface-muted rounded animate-skeleton-pulse mb-1" />
            <div className="h-6 bg-surface-muted rounded animate-skeleton-pulse" />
          </div>
        </div>
      ))}
    </div>
  )
}
