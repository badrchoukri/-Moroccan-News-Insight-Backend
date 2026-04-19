/**
 * useDwellTimer — tracks active reading time for a modal.
 *
 * Features:
 *  - Pauses when the browser tab goes to the background (document.hidden)
 *  - Accumulates across multiple open/close cycles of the same cluster
 *  - Pre-clamps to 120s (matching backend DWELL_TIME_CAP)
 *  - Fires a beforeunload sendBeacon as a backup on browser close
 *  - Returns progressSeconds (0–15) to drive the "profile update" indicator
 *
 * @param {number|null} clusterId — null when no cluster is selected
 * @param {boolean} isOpen — whether the modal is currently open
 * @param {Function} onRead — called with (clusterId, dwellSec) when modal closes
 */

import { useEffect, useRef, useState } from 'react';
import { logRead } from '../services/api';

const DWELL_CAP_SEC = 120;
const MIN_READ_SEC = 5;          // below this, don't log (too brief to be meaningful)
const ENGAGEMENT_THRESHOLD = 15; // seconds — when profile gets updated

export function useDwellTimer(clusterId, isOpen) {
  // Total accumulated dwell in milliseconds across all open cycles
  const totalMs = useRef(0);
  // Timestamp of when the current active segment started
  const segmentStart = useRef(null);
  // Whether we're currently counting (tab is visible AND modal is open)
  const isActive = useRef(false);
  // Track which cluster we're timing (to reset on cluster change)
  const timedCluster = useRef(null);

  // Progress seconds for the engagement indicator (0–15, shown in UI)
  const [progressSeconds, setProgressSeconds] = useState(0);

  // ── Segment management ──────────────────────────────────────────────────────

  function startSegment() {
    if (!isActive.current) {
      segmentStart.current = Date.now();
      isActive.current = true;
    }
  }

  function pauseSegment() {
    if (isActive.current && segmentStart.current !== null) {
      totalMs.current += Date.now() - segmentStart.current;
      segmentStart.current = null;
      isActive.current = false;
    }
  }

  function getTotalSec() {
    const extra = isActive.current && segmentStart.current !== null
      ? Date.now() - segmentStart.current
      : 0;
    return Math.min(Math.floor((totalMs.current + extra) / 1000), DWELL_CAP_SEC);
  }

  function flush(useBeacon = false) {
    pauseSegment();
    const sec = getTotalSec();
    if (clusterId && sec >= MIN_READ_SEC) {
      logRead(clusterId, sec, { useBeacon });
    }
    // Reset for next open
    totalMs.current = 0;
    setProgressSeconds(0);
  }

  // ── Modal open/close effect ─────────────────────────────────────────────────

  useEffect(() => {
    if (isOpen && clusterId) {
      // Reset if switching to a different cluster
      if (timedCluster.current !== clusterId) {
        totalMs.current = 0;
        setProgressSeconds(0);
        timedCluster.current = clusterId;
      }
      // Start timing if tab is visible
      if (!document.hidden) startSegment();
    } else if (!isOpen && timedCluster.current) {
      // Modal closed — flush dwell time
      flush(false);
    }
  }, [isOpen, clusterId]);

  // ── visibilitychange (tab switching) ───────────────────────────────────────

  useEffect(() => {
    function handleVisibility() {
      if (!isOpen) return;
      if (document.hidden) {
        pauseSegment();
      } else {
        startSegment();
      }
    }
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [isOpen]);

  // ── Progress indicator ticker ───────────────────────────────────────────────

  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => {
      const sec = getTotalSec();
      setProgressSeconds(Math.min(sec, ENGAGEMENT_THRESHOLD));
    }, 500);
    return () => clearInterval(interval);
  }, [isOpen]);

  // ── beforeunload beacon (backup on browser close) ───────────────────────────

  useEffect(() => {
    function handleUnload() {
      if (isOpen && clusterId) flush(true);
    }
    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  }, [isOpen, clusterId]);

  return {
    progressSeconds,
    engagementThreshold: ENGAGEMENT_THRESHOLD,
    isEngaged: progressSeconds >= ENGAGEMENT_THRESHOLD,
  };
}
