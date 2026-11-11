import { Zap, TrendingUp, Calendar, DollarSign, CloudSun } from 'lucide-react'
import { useSidebarData } from '@/hooks/useClusters'

// Static anchor data (date, forex, weather kept as-is since no live API)
function getTodayAnchor() {
  const now = new Date()
  const dayNames = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
  return {
    dayName: dayNames[now.getDay()],
    formattedDate: now.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }),
    usdToMad: 9.96,
    eurToMad: 10.89,
  }
}

export function DailyBriefing() {
  const { data, isLoading } = useSidebarData()
  const briefing = data?.briefing || []
  const trending = data?.trending || []
  const anchor = getTodayAnchor()

  if (isLoading) return <DailyBriefingSkeleton />

  return (
    <aside className="sidebar-sticky flex flex-col gap-4 pr-1">
      {/* 60-Second Catch Up */}
      <div className="sidebar-glass rounded-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 rounded-chip bg-terracotta/10 flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 text-terracotta" />
          </div>
          <h3 className="font-sans text-sm font-semibold text-text-primary">
            Le rappel 60s
          </h3>
        </div>
        <ul className="flex flex-col gap-3">
          {briefing.map((item, i) => (
            <li key={item.id} className="flex gap-3">
              <span className="shrink-0 w-5 h-5 rounded-full bg-terracotta/10 text-terracotta text-[10px] font-bold flex items-center justify-center mt-0.5">
                {i + 1}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[12px] text-text-primary leading-relaxed">
                  {item.summary}
                </p>
                <span className="inline-block mt-1 px-1.5 py-0.5 bg-surface-muted rounded text-[10px] font-medium text-text-tertiary uppercase tracking-wider">
                  {item.topic}
                </span>
              </div>
            </li>
          ))}
          {briefing.length === 0 && (
            <li className="text-[12px] text-text-tertiary italic">Revenez plus tard...</li>
          )}
        </ul>
      </div>

      {/* Trending Topics */}
      <div className="sidebar-glass rounded-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 rounded-chip bg-gold/10 flex items-center justify-center">
            <TrendingUp className="w-3.5 h-3.5 text-gold" />
          </div>
          <h3 className="font-sans text-sm font-semibold text-text-primary">
            Tendances
          </h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {trending.map((topic) => (
            <button
              key={topic.label}
              className="group flex items-center gap-1 px-2.5 py-1 bg-surface-muted/60 hover:bg-terracotta/10 border border-border-default/50 hover:border-terracotta/30 rounded-chip transition-all duration-150"
            >
              <span className="text-[11px] font-medium text-text-secondary group-hover:text-terracotta transition-colors">
                {topic.label}
              </span>
              <span className="text-[9px] text-text-tertiary bg-surface-muted px-1 rounded-full">
                {topic.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Daily Anchor */}
      <div className="sidebar-glass rounded-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <Calendar className="w-3.5 h-3.5 text-text-tertiary" />
          <span className="sidebar-section-label">{"Aujourd'hui"}</span>
        </div>

        <div className="mb-3">
          <p className="text-xs text-text-tertiary capitalize">{anchor.dayName}</p>
          <p className="font-serif text-lg text-text-primary leading-tight">{anchor.formattedDate}</p>
        </div>

        <div className="flex flex-col gap-1.5 mb-3 py-3 border-t border-b border-border-subtle">
          <div className="flex items-center gap-1.5">
            <DollarSign className="w-3 h-3 text-olive" />
            <span className="text-[11px] text-text-secondary font-medium">Forex</span>
          </div>
          <div className="flex gap-4">
            <div>
              <span className="text-[10px] text-text-tertiary">USD / MAD</span>
              <p className="text-sm font-semibold text-text-primary">{anchor.usdToMad.toFixed(2)}</p>
            </div>
            <div>
              <span className="text-[10px] text-text-tertiary">EUR / MAD</span>
              <p className="text-sm font-semibold text-text-primary">{anchor.eurToMad.toFixed(2)}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <CloudSun className="w-4 h-4 text-gold" />
          <div className="flex-1">
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-semibold text-text-primary">22°C</span>
              <span className="text-[10px] text-text-tertiary">ressenti 20°</span>
            </div>
            <p className="text-[11px] text-text-secondary">Partiellement nuageux · Casablanca</p>
          </div>
        </div>
      </div>
    </aside>
  )
}

function DailyBriefingSkeleton() {
  return (
    <aside className="sidebar-sticky flex flex-col gap-4 pr-1">
      <div className="sidebar-glass rounded-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 rounded-chip bg-surface-muted animate-skeleton-pulse" />
          <div className="h-3.5 w-24 bg-surface-muted rounded animate-skeleton-pulse" />
        </div>
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex gap-3 mb-3 last:mb-0">
            <div className="shrink-0 w-5 h-5 rounded-full bg-surface-muted animate-skeleton-pulse" />
            <div className="flex-1 h-8 bg-surface-muted rounded animate-skeleton-pulse" />
          </div>
        ))}
      </div>
    </aside>
  )
}
