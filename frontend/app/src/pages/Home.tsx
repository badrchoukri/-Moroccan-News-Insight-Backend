import { useState, useCallback, useRef, lazy, Suspense } from 'react'
import { useClusters, useClusterDetail } from '@/hooks/useClusters'
import { useClickTracking } from '@/hooks/useEngagement'
import type { Cluster } from '@/services/api'
// Critical path — loaded immediately
import { Navbar } from '@/components/Navbar'
import { TopicFilter } from '@/components/TopicFilter'
import { ClusterCard } from '@/components/ClusterCard'
import { SkeletonCard } from '@/components/SkeletonCard'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { Footer } from '@/components/Footer'
// Non-critical — lazy loaded to cut initial bundle
const ClusterDrawer    = lazy(() => import('@/components/ClusterDrawer').then(m => ({ default: m.ClusterDrawer })))
const DustParticles    = lazy(() => import('@/components/DustParticles').then(m => ({ default: m.DustParticles })))
const DailyBriefing    = lazy(() => import('@/components/sidebar/DailyBriefing').then(m => ({ default: m.DailyBriefing })))
const PublisherSpotlight = lazy(() => import('@/components/sidebar/PublisherSpotlight').then(m => ({ default: m.PublisherSpotlight })))
const LanguageAnalytics  = lazy(() => import('@/components/sidebar/LanguageAnalytics').then(m => ({ default: m.LanguageAnalytics })))
const MobileSidebars     = lazy(() => import('@/components/sidebar/MobileSidebars').then(m => ({ default: m.MobileSidebars })))

export function Home() {
  const [activeTopic, setActiveTopic] = useState('Tous')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedClusterId, setSelectedClusterId] = useState<number | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const feedRef = useRef<HTMLDivElement>(null)

  const trackClick = useClickTracking()

  // Clusters
  const {
    data: recentData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    refetch,
  } = useClusters(activeTopic !== 'Tous' ? activeTopic : undefined)

  // Cluster detail
  const { data: clusterDetail } = useClusterDetail(selectedClusterId)

  const handleClusterClick = useCallback((cluster: Cluster) => {
    trackClick(cluster.cluster_id)
    setSelectedClusterId(cluster.cluster_id)
    setDrawerOpen(true)
  }, [trackClick])

  const handleCloseDrawer = useCallback(() => {
    setDrawerOpen(false)
    setTimeout(() => setSelectedClusterId(null), 350)
  }, [])

  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage()
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const displayClusters = recentData?.pages.flatMap((page) => page.items) || []

  // Filter by search query
  const filteredClusters = displayClusters.filter((c) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      return (
        c.headline?.toLowerCase().includes(q) ||
        c.ai_summary?.toLowerCase().includes(q) ||
        c.topic_label.toLowerCase().includes(q)
      )
    }

    return true
  })

  return (
    <div className="min-h-screen bg-parchment relative">
      <Suspense fallback={null}><DustParticles /></Suspense>

      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar searchQuery={searchQuery} onSearchChange={setSearchQuery} />

        <TopicFilter activeTopic={activeTopic} onTopicChange={setActiveTopic} />

        {/* ===================== 3-COLUMN LAYOUT ===================== */}
        {/* Mobile: accordions collapse above feed; Desktop: sidebars flank the feed */}
        <div className="max-w-[1440px] mx-auto w-full px-4 sm:px-6 lg:px-4 py-6 flex-1">

          {/* Mobile sidebars (accordions) — visible below 1024px */}
          <div className="lg:hidden">
            <Suspense fallback={null}><MobileSidebars /></Suspense>
          </div>

          <div className="flex gap-5">
            {/* LEFT SIDEBAR — Daily Briefing: sticky, hidden below 1280px */}
            <div className="hidden xl:block w-[260px] shrink-0">
              <Suspense fallback={null}><DailyBriefing /></Suspense>
            </div>

            {/* CENTER — Main Feed */}
            <div className="flex-1 min-w-0" ref={feedRef}>
              {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <SkeletonCard key={i} />
                  ))}
                </div>
              ) : isError ? (
                <ErrorState onRetry={() => refetch()} />
              ) : filteredClusters.length === 0 ? (
                <EmptyState
                  message={
                    searchQuery
                      ? "Aucun resultat pour cette recherche"
                      : "Aucun article trouve"
                  }
                  subMessage={
                    searchQuery
                      ? "Essayez un autre terme de recherche"
                      : "Essayez un autre filtre ou revenez plus tard"
                  }
                />
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {filteredClusters.map((cluster, index) => (
                      <ClusterCard
                        key={cluster.cluster_id}
                        cluster={cluster}
                        index={index}
                        onClick={handleClusterClick}
                      />
                    ))}
                  </div>

                  {/* Load More */}
                  {hasNextPage && (
                    <div className="flex justify-center mt-8">
                      <button
                        onClick={handleLoadMore}
                        disabled={isFetchingNextPage}
                        className="px-6 py-2.5 border border-border-default text-sm text-text-secondary rounded-button hover:bg-surface-muted transition-colors disabled:opacity-50"
                      >
                        {isFetchingNextPage ? 'Chargement...' : 'Charger plus'}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* RIGHT SIDEBAR — Publisher Spotlight + Language Analytics: sticky, hidden below 1024px */}
            <div className="hidden lg:block w-[280px] shrink-0">
              <div className="sidebar-sticky flex flex-col gap-4">
                <Suspense fallback={null}><PublisherSpotlight /></Suspense>
                <Suspense fallback={null}><LanguageAnalytics /></Suspense>
              </div>
            </div>
          </div>
        </div>

        <Footer />
      </div>

      {/* Detail Drawer — lazy loaded, only mounts when user opens a cluster */}
      <Suspense fallback={null}>
        <ClusterDrawer
          cluster={clusterDetail || null}
          isOpen={drawerOpen}
          onClose={handleCloseDrawer}
        />
      </Suspense>
    </div>
  )
}
