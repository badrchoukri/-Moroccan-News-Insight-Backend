import { useRef, useCallback, useEffect } from 'react'
import { trackClick, trackRead, trackVisibility, trackSourceVisit } from '@/services/api'

// Track click on cluster card
export function useClickTracking() {
  return useCallback((clusterId: number) => {
    trackClick(clusterId)
  }, [])
}

// Track dwell time in drawer
export function useDwellTracking(clusterId: number | null) {
  const startTimeRef = useRef<number | null>(null)

  useEffect(() => {
    if (clusterId !== null) {
      startTimeRef.current = Date.now()
    }
    return () => {
      if (clusterId !== null && startTimeRef.current !== null) {
        const dwellTime = Date.now() - startTimeRef.current
        trackRead(clusterId, dwellTime)
      }
      startTimeRef.current = null
    }
  }, [clusterId])
}

// Track visibility with IntersectionObserver
export function useVisibilityTracking(clusterId: number, position: number) {
  const hasTrackedRef = useRef(false)

  useEffect(() => {
    if (hasTrackedRef.current) return

    const element = document.getElementById(`cluster-card-${clusterId}`)
    if (!element) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasTrackedRef.current) {
            hasTrackedRef.current = true
            trackVisibility(clusterId, position)
            observer.disconnect()
          }
        })
      },
      { threshold: 0.5 }
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [clusterId, position])
}

// Track source article click
export function useSourceVisitTracking() {
  return useCallback((clusterId: number, articleId: number) => {
    trackSourceVisit(clusterId, articleId)
  }, [])
}
