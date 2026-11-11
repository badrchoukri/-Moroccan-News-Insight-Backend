import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import {
  fetchClusters,
  fetchClusterDetail,
  fetchStats,
  fetchSidebarData,
  type ClusterDetail,
  type ClusterResponse,
  type StatsData,
  type SidebarData,
} from '@/services/api'
import {
  mockFetchClusters,
  mockFetchClusterDetail,
  mockFetchStats,
  USE_MOCK_DATA,
} from '@/services/mockData'

const CLUSTERS_KEY = 'clusters'
const CLUSTER_DETAIL_KEY = 'cluster-detail'
const STATS_KEY = 'stats'

// Helper: use mock data if flag is set, otherwise call real API directly
async function withMockFallback<T>(
  realFn: () => Promise<T>,
  mockFn: () => Promise<T>
): Promise<T> {
  if (USE_MOCK_DATA) {
    return mockFn()
  }
  return realFn()
}

export function useClusters(topic?: string) {
  return useInfiniteQuery<ClusterResponse, Error>({
    queryKey: [CLUSTERS_KEY, topic],
    queryFn: ({ pageParam = 1 }) =>
      withMockFallback(
        () => fetchClusters(pageParam as number, 20, topic),
        () => mockFetchClusters(pageParam as number, 20, topic)
      ),
    getNextPageParam: (lastPage) => {
      if (lastPage.has_next) {
        return lastPage.page + 1
      }
      return undefined
    },
    initialPageParam: 1,
    staleTime: 1000 * 60 * 3,   // 3 min — avoid re-fetch on tab switch
  })
}

export function useClusterDetail(clusterId: number | null) {
  return useQuery<ClusterDetail, Error>({
    queryKey: [CLUSTER_DETAIL_KEY, clusterId],
    queryFn: () =>
      withMockFallback(
        () => fetchClusterDetail(clusterId!),
        () => mockFetchClusterDetail(clusterId!)
      ),
    enabled: clusterId !== null,
  })
}

export function useStats() {
  return useQuery<StatsData, Error>({
    queryKey: [STATS_KEY],
    queryFn: () =>
      withMockFallback(
        fetchStats,
        mockFetchStats
      ),
    staleTime: 1000 * 60 * 10,
  })
}

const SIDEBAR_KEY = 'sidebar'

export function useSidebarData() {
  return useQuery<SidebarData, Error>({
    queryKey: [SIDEBAR_KEY],
    queryFn: fetchSidebarData,
    staleTime: 1000 * 60 * 5,
    retry: 1,
  })
}
