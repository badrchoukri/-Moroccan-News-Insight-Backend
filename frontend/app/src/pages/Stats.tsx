import { useNavigate } from 'react-router-dom'
import { FileText, Globe, Hash, Sparkles, TrendingUp, ArrowLeft } from 'lucide-react'
import { useStats } from '@/hooks/useClusters'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { DustParticles } from '@/components/DustParticles'
import { SkeletonCard } from '@/components/SkeletonCard'
import { ErrorState } from '@/components/ErrorState'
import { MoroccanStar } from '@/components/MoroccanStar'

function formatNumber(num: number): string {
  return num.toLocaleString('fr-FR')
}

export function Stats() {
  const navigate = useNavigate()
  const { data: stats, isLoading, isError, refetch } = useStats()

  const statCards = [
    {
      label: 'Articles analyses',
      value: stats?.total_articles || 0,
      icon: FileText,
      color: 'text-terracotta',
      bgColor: 'bg-terracotta/10',
    },
    {
      label: 'Sources actives',
      value: stats?.active_sources || 0,
      icon: Globe,
      color: 'text-olive',
      bgColor: 'bg-olive/10',
    },
    {
      label: 'Sujets couverts',
      value: stats?.topics_covered || 0,
      icon: Hash,
      color: 'text-gold',
      bgColor: 'bg-gold/10',
    },
    {
      label: 'Resumes IA generes',
      value: stats?.ai_summaries_generated || 0,
      icon: Sparkles,
      color: 'text-[#5B8DB8]',
      bgColor: 'bg-[#5B8DB8]/10',
    },
  ]

  const maxArticlesPerDay = stats?.articles_per_day
    ? Math.max(...stats.articles_per_day.map((d) => d.count))
    : 0

  return (
    <div className="min-h-screen bg-parchment relative">
      <DustParticles />

      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar searchQuery="" onSearchChange={() => {}} />

        <div className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 py-8 flex-1">
          {/* Header */}
          <div className="mb-8">
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 text-sm text-text-secondary hover:text-terracotta transition-colors mb-4"
            >
              <ArrowLeft className="w-4 h-4" />
              Retour au fil
            </button>
            <div className="flex items-center gap-3">
              <MoroccanStar size={28} className="text-terracotta" />
              <h1 className="font-serif text-4xl text-text-primary">Statistiques</h1>
            </div>
            <p className="text-sm text-text-secondary mt-2">
              Apercu de l'activite d'Aji News en temps reel
            </p>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : isError ? (
            <ErrorState onRetry={refetch} />
          ) : (
            <>
              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                {statCards.map((stat) => (
                  <div
                    key={stat.label}
                    className="bg-white rounded-card shadow-card p-6 flex items-start gap-4"
                  >
                    <div className={`w-12 h-12 rounded-card ${stat.bgColor} flex items-center justify-center shrink-0`}>
                      <stat.icon className={`w-6 h-6 ${stat.color}`} />
                    </div>
                    <div>
                      <span className="font-serif text-[28px] text-text-primary leading-none">
                        {formatNumber(stat.value)}
                      </span>
                      <p className="text-xs text-text-secondary mt-1">{stat.label}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Articles Per Day Chart */}
              {stats?.articles_per_day && stats.articles_per_day.length > 0 && (
                <div className="bg-white rounded-card shadow-card p-6 mb-8">
                  <h2 className="font-sans text-lg font-semibold text-text-primary mb-6">
                    Articles par jour (7 derniers jours)
                  </h2>
                  <div className="flex items-end gap-2 h-48">
                    {stats.articles_per_day.map((day) => {
                      const heightPercent = maxArticlesPerDay
                        ? (day.count / maxArticlesPerDay) * 100
                        : 0
                      const date = new Date(day.date)
                      const dayLabel = date.toLocaleDateString('fr-FR', {
                        weekday: 'short',
                        day: 'numeric',
                      })

                      return (
                        <div
                          key={day.date}
                          className="flex-1 flex flex-col items-center gap-2"
                        >
                          <span className="text-xs font-medium text-text-secondary">
                            {day.count}
                          </span>
                          <div
                            className="w-full bg-sand rounded-t-sm relative overflow-hidden"
                            style={{ height: `${Math.max(heightPercent, 8)}%` }}
                          >
                            <div
                              className="absolute inset-0 bg-terracotta/80 rounded-t-sm"
                              style={{ height: '100%' }}
                            />
                          </div>
                          <span className="text-[10px] text-text-tertiary capitalize">
                            {dayLabel}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Top Topics */}
              {stats?.top_topics && stats.top_topics.length > 0 && (
                <div className="bg-white rounded-card shadow-card p-6">
                  <div className="flex items-center gap-2 mb-6">
                    <TrendingUp className="w-5 h-5 text-gold" />
                    <h2 className="font-sans text-lg font-semibold text-text-primary">
                      Sujets les plus couverts
                    </h2>
                  </div>
                  <div className="space-y-3">
                    {stats.top_topics.map((topic, index) => (
                      <div key={topic.topic} className="flex items-center gap-4">
                        <span className="w-6 h-6 rounded-full bg-surface-muted flex items-center justify-center text-[10px] font-semibold text-text-tertiary shrink-0">
                          {index + 1}
                        </span>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-text-primary">
                              {topic.topic}
                            </span>
                            <span className="text-xs text-text-tertiary">
                              {topic.count} articles
                            </span>
                          </div>
                          <div className="w-full h-2 bg-sand rounded-full overflow-hidden">
                            <div
                              className="h-full bg-terracotta rounded-full transition-all"
                              style={{
                                width: `${(topic.count / (stats.top_topics[0]?.count || 1)) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <Footer />
      </div>
    </div>
  )
}
