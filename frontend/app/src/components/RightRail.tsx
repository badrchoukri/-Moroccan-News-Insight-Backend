import { useNavigate } from 'react-router-dom'
import { TrendingUp, FileText, Globe, Hash, Sparkles } from 'lucide-react'
import { useStats } from '@/hooks/useClusters'

function formatNumber(num: number): string {
  if (num >= 1000) {
    return num.toLocaleString('fr-FR')
  }
  return String(num)
}

export function RightRail() {
  const { data: stats, isLoading } = useStats()
  const navigate = useNavigate()

  const trendingTopics = [
    { rank: 1, topic: 'Reforme fiscale 2025' },
    { rank: 2, topic: 'Coupe du Trone' },
    { rank: 3, topic: 'Investissements etrangers' },
    { rank: 4, topic: 'Chaleur estivale' },
    { rank: 5, topic: 'Elections regionales' },
  ]

  return (
    <aside className="hidden lg:flex flex-col gap-4 w-[320px] shrink-0">
      {/* Stats Card */}
      <div className="bg-white rounded-card shadow-card p-5">
        <h3 className="font-sans text-lg font-semibold text-text-primary mb-4">Statistiques</h3>
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 bg-surface-muted rounded animate-skeleton-pulse" />
            ))}
          </div>
        ) : (
          <>
            <div className="space-y-0">
              <div className="flex items-center justify-between py-3 border-b border-border-subtle">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-text-tertiary" />
                  <span className="text-xs text-text-secondary">Articles analyses</span>
                </div>
                <span className="font-serif text-2xl text-text-primary">
                  {formatNumber(stats?.total_articles || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between py-3 border-b border-border-subtle">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-text-tertiary" />
                  <span className="text-xs text-text-secondary">Sources actives</span>
                </div>
                <span className="font-serif text-2xl text-text-primary">
                  {formatNumber(stats?.active_sources || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between py-3">
                <div className="flex items-center gap-2">
                  <Hash className="w-4 h-4 text-text-tertiary" />
                  <span className="text-xs text-text-secondary">Sujets couverts</span>
                </div>
                <span className="font-serif text-2xl text-text-primary">
                  {formatNumber(stats?.topics_covered || 0)}
                </span>
              </div>
            </div>
            <button
              onClick={() => navigate('/stats')}
              className="mt-3 text-xs text-terracotta font-medium hover:underline"
            >
              Voir plus
            </button>
          </>
        )}
      </div>

      {/* Trending Card */}
      <div className="bg-white rounded-card shadow-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-gold" />
          <h3 className="font-sans text-lg font-semibold text-text-primary">Tendances</h3>
        </div>
        <div className="flex flex-col gap-2">
          {trendingTopics.map((item) => (
            <div
              key={item.rank}
              className="flex items-center gap-3 py-2 hover:bg-sand/50 rounded-button px-2 -mx-2 cursor-pointer transition-colors"
            >
              <span className="w-5 h-5 rounded-full bg-surface-muted flex items-center justify-center text-[10px] font-semibold text-text-tertiary shrink-0">
                {item.rank}
              </span>
              <span className="text-sm text-text-primary truncate">{item.topic}</span>
            </div>
          ))}
        </div>
      </div>

      {/* AI Summary Card */}
      <div className="bg-white rounded-card shadow-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-olive" />
          <h3 className="font-sans text-sm font-semibold text-text-primary">Resume IA</h3>
        </div>
        <p className="text-xs text-text-secondary leading-relaxed">
          Chaque sujet est resume automatiquement a partir de plusieurs sources pour vous donner une vision complete.
        </p>
      </div>
    </aside>
  )
}
