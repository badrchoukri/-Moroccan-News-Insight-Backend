import { BarChart3 } from 'lucide-react'
import { useSidebarData } from '@/hooks/useClusters'

const LANG_CONFIG = {
  arabic: {
    label: 'Arabe',
    bgClass: 'bg-terracotta',
    mutedBg: 'bg-terracotta/10',
    textClass: 'text-terracotta',
  },
  french: {
    label: 'Francais',
    bgClass: 'bg-[#5B8DB8]',
    mutedBg: 'bg-[#5B8DB8]/10',
    textClass: 'text-[#5B8DB8]',
  },
  english: {
    label: 'Anglais',
    bgClass: 'bg-olive',
    mutedBg: 'bg-olive/10',
    textClass: 'text-olive',
  },
} as const

export function LanguageAnalytics() {
  const { data, isLoading } = useSidebarData()

  if (isLoading) return <LanguageSkeleton />
  if (!data?.language) return null

  const lang = data.language
  const total = (lang.arabic + lang.french + lang.english) || 1

  // Convert raw counts to percentages for display
  const pct = {
    arabic: Math.round((lang.arabic / total) * 100),
    french: Math.round((lang.french / total) * 100),
    english: Math.round((lang.english / total) * 100),
  }

  return (
    <div className="sidebar-glass rounded-card p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-chip bg-gold/10 flex items-center justify-center">
          <BarChart3 className="w-3.5 h-3.5 text-gold" />
        </div>
        <h3 className="font-sans text-sm font-semibold text-text-primary">
          Langues du jour
        </h3>
      </div>

      {/* Distribution bar */}
      <div className="mini-bar-track flex mb-3">
        <div className="lang-segment bg-terracotta rounded-l-sm" style={{ width: `${pct.arabic}%` }} />
        <div className="lang-segment bg-[#5B8DB8]" style={{ width: `${pct.french}%` }} />
        <div className="lang-segment bg-olive rounded-r-sm" style={{ width: `${pct.english}%` }} />
      </div>

      {/* Legend */}
      <div className="flex flex-col gap-2">
        {(Object.keys(LANG_CONFIG) as Array<keyof typeof LANG_CONFIG>).map((key) => {
          const cfg = LANG_CONFIG[key]
          return (
            <div key={key} className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${cfg.bgClass}`} />
              <span className="text-[11px] text-text-secondary flex-1">{cfg.label}</span>
              <div className={`${cfg.mutedBg} px-1.5 py-0.5 rounded text-[10px] font-semibold ${cfg.textClass}`}>
                {pct[key]}%
              </div>
              <span className="text-[10px] text-text-tertiary w-10 text-right">{lang[key]}</span>
            </div>
          )
        })}
      </div>

      {/* Total */}
      <div className="mt-3 pt-2.5 border-t border-border-subtle/60 flex items-center justify-between">
        <span className="text-[10px] text-text-tertiary uppercase tracking-wider font-medium">Total articles</span>
        <span className="text-sm font-semibold text-text-primary">{lang.totalArticles}</span>
      </div>
    </div>
  )
}

function LanguageSkeleton() {
  return (
    <div className="sidebar-glass rounded-card p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-chip bg-surface-muted animate-skeleton-pulse" />
        <div className="h-3.5 w-24 bg-surface-muted rounded animate-skeleton-pulse" />
      </div>
      <div className="mini-bar-track mb-3">
        <div className="h-full w-full bg-surface-muted animate-skeleton-pulse rounded-sm" />
      </div>
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-2 mb-2">
          <div className="w-2 h-2 rounded-full bg-surface-muted animate-skeleton-pulse" />
          <div className="h-3 flex-1 bg-surface-muted rounded animate-skeleton-pulse" />
        </div>
      ))}
    </div>
  )
}
