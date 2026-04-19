"""Stage 1 Recommendation Engine.

Implements the Minimal Viable Recommender from Phase 0 of the implementation plan:
  Score = 0.50 × SimilarityScore + 0.30 × FreshnessScore + 0.20 × PopularityScore

Features:
- User profile construction (UserVector from embedding-weighted interactions)
- 3-signal scoring (Similarity, Freshness, Popularity)
- Cold-start trending fallback
- Dislike hard exclusion
- Diversity constraint (MAX_PER_TOPIC = 3)
- Debug logging per cluster per request
"""

import json
import logging
import math
from datetime import datetime, timedelta, timezone
from typing import Any

import numpy as np
from mysql.connector import MySQLConnection

from backend_api.repositories import interaction_repo, cluster_repo

# ── Logging ───────────────────────────────────────────────────────────────────
logger = logging.getLogger("recommender")
logger.setLevel(logging.DEBUG)

# ── Constants (from implementation plan §3.1) ─────────────────────────────────
HISTORY_WINDOW_DAYS = 3
PROFILE_DECAY_HALF_LIFE_HOURS = 24
DWELL_TIME_CAP = 120
DWELL_TIME_THRESHOLD = 15          # seconds, for embedding learning
FRESHNESS_LAMBDA = math.log(2) / 12  # half-life of 12 hours
POPULARITY_WINDOW_HOURS = 24
COLD_START_MIN_INTERACTIONS = 3
COLD_START_MIN_TIME_SPREAD_MINUTES = 10
MAX_PER_TOPIC = 5
RESULT_LIMIT = 20
MAX_CANDIDATE_AGE_HOURS = 72

# Stage 3 weights
WEIGHT_SIMILARITY = 0.40
WEIGHT_CATEGORY = 0.25
WEIGHT_FRESHNESS = 0.20
WEIGHT_POPULARITY = 0.10
WEIGHT_NOVELTY = 0.05

# Cold start weights
COLD_WEIGHT_FRESHNESS = 0.60
COLD_WEIGHT_POPULARITY = 0.40

# Interaction weights for profile building
EVENT_WEIGHTS: dict[str, float] = {
    "click": 1.0,
    "read_summary": 2.0,
    "visit_source": 3.0,
    "like": 4.0,
    # dislike is never scored
}


# ── User Profile Construction (§3.2) ─────────────────────────────────────────

def build_user_profile(
    conn: MySQLConnection,
    user_id: int,
) -> dict[str, Any]:
    """Build the user's profile from their interaction history.

    Returns dict with:
        - user_vector: np.ndarray or None (L2-normalised embedding)
        - is_cold_start: bool
        - interaction_count: int
        - mode: 'cold_start' | 'sparse' | 'full'
    """
    interactions = interaction_repo.get_user_interactions(
        conn, user_id, history_days=HISTORY_WINDOW_DAYS,
    )

    if not interactions:
        return {
            "user_vector": None,
            "topic_affinity": {},
            "total_weight": 0.0,
            "is_cold_start": True,
            "interaction_count": 0,
            "mode": "cold_start",
        }

    # Step 2 — Defensive dwell_time re-clamp
    for ix in interactions:
        ix["dwell_time"] = min(ix.get("dwell_time") or 0, DWELL_TIME_CAP)

    # Step 3 — Compute time-decayed weight for each interaction
    now = datetime.now()
    for ix in interactions:
        created = ix["created_at"]
        if isinstance(created, str):
            created = datetime.fromisoformat(created)
        # Make naive for comparison if needed
        if created.tzinfo is not None:
            created = created.replace(tzinfo=None)
        age_hours = max((now - created).total_seconds() / 3600, 0)
        base_weight = EVENT_WEIGHTS.get(ix["event_type"], 1.0)
        ix["decayed_weight"] = base_weight * (2 ** (-age_hours / PROFILE_DECAY_HALF_LIFE_HOURS))

    # Check cold start conditions
    count = len(interactions)

    # Burst detection: time spread
    timestamps = [ix["created_at"] for ix in interactions]
    timestamps = [
        t if isinstance(t, datetime) else datetime.fromisoformat(str(t))
        for t in timestamps
    ]
    time_spread_minutes = (max(timestamps) - min(timestamps)).total_seconds() / 60

    # Step 4 — Build Topic Affinity
    # All interactions contribute to topic affinity based on their decayed weight
    topic_affinity = {}
    total_weight = 0.0
    
    # We need to map cluster_id to topic_label
    cluster_ids = list({ix["cluster_id"] for ix in interactions})
    cluster_topics = _fetch_cluster_topics(conn, cluster_ids)
    
    for ix in interactions:
        cid = ix["cluster_id"]
        topic = cluster_topics.get(cid, "Unknown")
        w = ix["decayed_weight"]
        topic_affinity[topic] = topic_affinity.get(topic, 0.0) + w
        total_weight += w

    if count < COLD_START_MIN_INTERACTIONS or time_spread_minutes < COLD_START_MIN_TIME_SPREAD_MINUTES:
        return {
            "user_vector": None,
            "topic_affinity": topic_affinity,
            "total_weight": total_weight,
            "is_cold_start": True,
            "interaction_count": count,
            "mode": "cold_start",
        }

    # Step 5 — Build User Embedding Vector
    # Only interactions with dwell_time > threshold participate
    user_vector = _build_embedding_vector(conn, interactions)

    if user_vector is None:
        return {
            "user_vector": None,
            "topic_affinity": topic_affinity,
            "total_weight": total_weight,
            "is_cold_start": True,
            "interaction_count": count,
            "mode": "cold_start",
        }

    # Count deep-reading interactions for sparse detection
    deep_count = sum(
        1 for ix in interactions
        if ix.get("dwell_time", 0) > DWELL_TIME_THRESHOLD
    )
    mode = "full" if deep_count >= 3 else "sparse"

    return {
        "user_vector": user_vector,
        "topic_affinity": topic_affinity,
        "total_weight": total_weight,
        "is_cold_start": False,
        "interaction_count": count,
        "mode": mode,
    }


def _build_embedding_vector(
    conn: MySQLConnection,
    interactions: list[dict],
) -> np.ndarray | None:
    """Build L2-normalised user embedding from interaction history.

    Only interactions with dwell_time > DWELL_TIME_THRESHOLD contribute.
    """
    # Get cluster centroids
    qualifying = [
        ix for ix in interactions
        if ix.get("dwell_time", 0) > DWELL_TIME_THRESHOLD
    ]

    if not qualifying:
        return None

    cluster_ids = list({ix["cluster_id"] for ix in qualifying})
    centroids = _fetch_centroids(conn, cluster_ids)

    if not centroids:
        return None

    weighted_sum = None
    valid_count = 0

    for ix in qualifying:
        cid = ix["cluster_id"]
        if cid not in centroids:
            continue

        vec = np.array(centroids[cid], dtype=np.float64)

        # Validate: skip zero-norm or NaN vectors
        norm = np.linalg.norm(vec)
        if norm == 0 or np.isnan(norm):
            logger.warning(f"Skipping centroid {cid}: zero-norm or NaN embedding")
            continue

        # L2-normalise
        vec_normed = vec / norm
        weighted = ix["decayed_weight"] * vec_normed

        if weighted_sum is None:
            weighted_sum = weighted
        else:
            weighted_sum += weighted
        valid_count += 1

    if weighted_sum is None or valid_count == 0:
        return None

    # Final L2-normalisation
    final_norm = np.linalg.norm(weighted_sum)
    if final_norm == 0:
        return None

    return weighted_sum / final_norm


def _fetch_centroids(
    conn: MySQLConnection,
    cluster_ids: list[int],
) -> dict[int, list[float]]:
    """Fetch centroid vectors from cluster_centroids table."""
    if not cluster_ids:
        return {}
    placeholders = ",".join(["%s"] * len(cluster_ids))
    cur = conn.cursor()
    cur.execute(
        f"SELECT cluster_id, centroid FROM cluster_centroids WHERE cluster_id IN ({placeholders})",
        tuple(cluster_ids),
    )
    result = {}
    for row in cur.fetchall():
        try:
            result[int(row[0])] = json.loads(row[1])
        except (json.JSONDecodeError, TypeError):
            logger.warning(f"Could not parse centroid for cluster {row[0]}")
    cur.close()
    return result


def _fetch_cluster_topics(
    conn: MySQLConnection, 
    cluster_ids: list[int],
) -> dict[int, str]:
    """Fetch the most common topic label for each given cluster_id."""
    if not cluster_ids:
        return {}
    placeholders = ",".join(["%s"] * len(cluster_ids))
    cur = conn.cursor(dictionary=True)
    cur.execute(
        f"""
        SELECT cluster_id, MAX(topic_label) as topic_label 
        FROM discovered_articles 
        WHERE cluster_id IN ({placeholders})
        GROUP BY cluster_id
        """,
        tuple(cluster_ids)
    )
    result = {r["cluster_id"]: r["topic_label"] for r in cur.fetchall()}
    cur.close()
    return result


# ── Scoring (§3.4 — Stage 3) ─────────────────────────────────────────────────

def _similarity_score(user_vector: np.ndarray | None, candidate_vec: list[float]) -> float:
    """Cosine similarity rescaled to [0, 1]. Returns 0 if user_vector is None."""
    if user_vector is None:
        return 0.0

    vec = np.array(candidate_vec, dtype=np.float64)
    norm = np.linalg.norm(vec)
    if norm == 0:
        return 0.0

    vec_normed = vec / norm
    dot = float(np.dot(user_vector, vec_normed))
    # Rescale from [-1, 1] to [0, 1]
    return (dot + 1) / 2


def _freshness_score(scraped_at: datetime | None) -> float:
    """Exponential decay freshness. Returns value in (0, 1]."""
    if scraped_at is None:
        return 0.0

    now = datetime.now()
    if isinstance(scraped_at, str):
        scraped_at = datetime.fromisoformat(str(scraped_at))
    if scraped_at.tzinfo is not None:
        scraped_at = scraped_at.replace(tzinfo=None)

    age_hours = max((now - scraped_at).total_seconds() / 3600, 0)
    return math.exp(-FRESHNESS_LAMBDA * age_hours)


def _popularity_score(interaction_count: int, max_count: int) -> float:
    """Log-scaled popularity normalised against batch max or global P95.
    
    Stage 3 uses global P95 if provided (max_count = P95).
    """
    if interaction_count <= 0:
        return 0.0
    raw = math.log2(1 + interaction_count)
    if max_count <= 0:
        return 0.0
    max_raw = math.log2(1 + max_count)
    if max_raw == 0:
        return 0.0
    return min(raw / max_raw, 1.0)


def _category_score(
    topic: str, 
    topic_affinity: dict[str, float], 
    total_weight: float,
) -> float:
    """Category Bias (Score_cat) from Implementation Plan §3.4.

    Computes semantic frequency of the topic in the user's history, 
    smoothed dynamically using AFFINITY_SMOOTHING_RATE.
    """
    if total_weight <= 0:
        return 0.0
        
    AFFINITY_SMOOTHING_RATE = 0.05
    affinity_smooth = total_weight * AFFINITY_SMOOTHING_RATE
    
    match_weight = topic_affinity.get(topic, 0.0)
    return match_weight / (total_weight + affinity_smooth)


def _novelty_boost_score(
    cluster_id: int, 
    article_count: int, 
) -> float:
    """Calculates structural density per Implementation Plan.
    
    Note: Ideally novelty includes 'distance to user vector', 
    but for pure structural novelty, small well-defined clusters get a boost.
    """
    if article_count <= 0:
        return 1.0
    
    # 5 articles -> 0.43, 10 articles -> 0.30, 20 articles -> 0.22 
    # Rare clusters score higher novelty.
    # We clip it to [0, 1.0] max.
    return min(1.0, 1.0 / math.sqrt(article_count))


# ── Candidate Generation & Ranking ───────────────────────────────────────────

def get_recommendations(
    conn: MySQLConnection,
    user_id: int,
) -> list[dict[str, Any]]:
    """Main entry point: get top-N recommended clusters for a user.

    Returns list of cluster dicts with scores and debug info.
    """
    profile = build_user_profile(conn, user_id)
    disliked = interaction_repo.get_disliked_cluster_ids(conn, user_id)

    # Fetch active candidates
    candidates = _fetch_candidates(conn, disliked)

    if not candidates:
        logger.info(f"[RECO] user={user_id} no_candidates")
        return []

    # Fetch history for penalties
    seen_history = interaction_repo.get_seen_clusters(conn, user_id)
    ignored_history = interaction_repo.get_ignored_clusters(conn, user_id)

    # Cold start: trending fallback
    if profile["is_cold_start"]:
        results = _cold_start_ranking(conn, user_id, candidates, profile, seen_history, ignored_history)
    else:
        # Full/sparse profile: 3-signal scoring
        results = _scored_ranking(conn, user_id, candidates, profile, seen_history, ignored_history)
        
    # Enrich with AI summaries and format sources array
    if not results:
        return []
        
    cluster_ids = [r["cluster_id"] for r in results]
    summaries = cluster_repo._fetch_summaries_batch(conn, cluster_ids)
    
    for r in results:
        cid = r["cluster_id"]
        
        # Parse sources CSV into list
        src_csv = r.get("sources_csv") or ""
        r["sources"] = [s.strip() for s in src_csv.split(",") if s.strip()]
        
        # Attach summary data
        summ = summaries.get(cid)
        r["ai_summary"] = summ["summary"] if summ else None
        r["model_used"] = summ["model_used"] if summ else None
        
    return results


def _fetch_candidates(
    conn: MySQLConnection,
    disliked: set[int],
) -> list[dict[str, Any]]:
    """Fetch all active clusters within MAX_CANDIDATE_AGE, excluding disliked."""
    cur = conn.cursor(dictionary=True)
    cur.execute(
        """
        SELECT
            da.cluster_id,
            MAX(da.topic_label) AS topic_label,
            MAX(da.scraped_at) AS latest_scraped_at,
            COUNT(*) AS article_count,
            GROUP_CONCAT(DISTINCT da.source ORDER BY da.source SEPARATOR ',') AS sources_csv
        FROM discovered_articles da
        WHERE da.is_active = TRUE
          AND da.cluster_id IS NOT NULL
          AND da.scraped_at > NOW() - INTERVAL %s HOUR
        GROUP BY da.cluster_id
        ORDER BY latest_scraped_at DESC
        """,
        (MAX_CANDIDATE_AGE_HOURS,),
    )
    rows = cur.fetchall()
    cur.close()

    # Filter out disliked clusters
    return [dict(r) for r in rows if r["cluster_id"] not in disliked]


def _fetch_global_p95_popularity(conn: MySQLConnection, cluster_ids: list[int]) -> float:
    """Stage 3: Fetch the 95th percentile of interaction counts for active clusters."""
    if not cluster_ids:
        return 1.0
        
    pop = interaction_repo.get_cluster_popularity(conn, cluster_ids)
    if not pop:
        return 1.0
        
    # Python 3.12 doesn't have an exact percentile in math, so use numpy
    counts = list(pop.values())
    p95 = float(np.percentile(counts, 95))
    return max(p95, 1.0)


def _cold_start_ranking(
    conn: MySQLConnection,
    user_id: int,
    candidates: list[dict],
    profile: dict,
    seen_history: dict[int, datetime],
    ignored_history: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """Trending fallback: ColdScore = 0.60 × Freshness + 0.40 × Popularity."""
    cluster_ids = [c["cluster_id"] for c in candidates]
    popularity = interaction_repo.get_cluster_popularity(conn, cluster_ids)
    p95_pop = _fetch_global_p95_popularity(conn, cluster_ids)

    scored = []
    for c in candidates:
        cid = c["cluster_id"]
        freshness = _freshness_score(c.get("latest_scraped_at"))
        pop_count = popularity.get(cid, 0)
        pop = _popularity_score(pop_count, p95_pop)

        base_score = COLD_WEIGHT_FRESHNESS * freshness + COLD_WEIGHT_POPULARITY * pop
        
        seen_pen, ignored_pen = _calculate_penalties(cid, seen_history, ignored_history)
        final_score = base_score * seen_pen * ignored_pen

        scored.append({
            **c,
            "final_score": final_score,
            "similarity_score": 0.0,
            "freshness_score": freshness,
            "popularity_score": pop,
            "seen_penalty": seen_pen,
            "ignored_penalty": ignored_pen,
            "mode": "cold_start",
        })

        logger.debug(
            f"[RECO] user={user_id} cluster={cid} "
            f"similarity=0.00 freshness={freshness:.3f} popularity={pop:.3f} "
            f"→ raw={base_score:.4f} seen_penalty={seen_pen:.3f} ignored_penalty={ignored_pen:.3f} "
            f"→ final={final_score:.4f} mode=cold_start"
        )

    return _apply_diversity_and_sort(scored)


def _scored_ranking(
    conn: MySQLConnection,
    user_id: int,
    candidates: list[dict],
    profile: dict,
    seen_history: dict[int, datetime],
    ignored_history: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """Stage 3 full-scoring for authenticated users."""
    user_vector = profile["user_vector"]
    topic_affinity = profile["topic_affinity"]
    total_weight = profile["total_weight"]
    mode = profile["mode"]

    # Fetch centroids for similarity
    cluster_ids = [c["cluster_id"] for c in candidates]
    centroids = _fetch_centroids(conn, cluster_ids)

    # Fetch popularity
    popularity = interaction_repo.get_cluster_popularity(conn, cluster_ids)
    p95_pop = _fetch_global_p95_popularity(conn, cluster_ids)

    scored = []
    for c in candidates:
        cid = c["cluster_id"]
        topic = c.get("topic_label", "Unknown")

        # SimilarityScore
        sim = _similarity_score(user_vector, centroids.get(cid))

        # CategoryScore
        cat = _category_score(topic, topic_affinity, total_weight)

        # FreshnessScore
        freshness = _freshness_score(c.get("latest_scraped_at"))

        # PopularityScore
        pop_count = popularity.get(cid, 0)
        pop = _popularity_score(pop_count, p95_pop)

        # NoveltyBoost (structural density)
        article_count = c.get("article_count", 1)
        novelty = _novelty_boost_score(cid, article_count)

        # Combined raw score (Stage 3 formula)
        raw_score = (
            WEIGHT_SIMILARITY * sim
            + WEIGHT_CATEGORY * cat
            + WEIGHT_FRESHNESS * freshness
            + WEIGHT_POPULARITY * pop
            + WEIGHT_NOVELTY * novelty
        )
        
        seen_pen, ignored_pen = _calculate_penalties(cid, seen_history, ignored_history)
        final_score = raw_score * seen_pen * ignored_pen

        scored.append({
            **c,
            "final_score": final_score,
            "similarity_score": sim,
            "category_score": cat,
            "freshness_score": freshness,
            "popularity_score": pop,
            "novelty_score": novelty,
            "seen_penalty": seen_pen,
            "ignored_penalty": ignored_pen,
            "mode": mode,
        })

        logger.debug(
            f"[RECO] user={user_id} cluster={cid} "
            f"similarity={sim:.3f} category={cat:.3f} freshness={freshness:.3f} popularity={pop:.3f} novelty={novelty:.3f} "
            f"→ raw={raw_score:.4f} seen_pen={seen_pen:.3f} ignored_pen={ignored_pen:.3f} "
            f"→ final={final_score:.4f} mode={mode}"
        )

    return _apply_diversity_and_sort(scored)


def _calculate_penalties(
    cluster_id: int, 
    seen_history: dict[int, datetime], 
    ignored_history: list[dict[str, Any]]
) -> tuple[float, float]:
    """Calculate the multiplicative penalty factors for a candidate cluster.
    
    Returns (seen_penalty, ignored_penalty) where 1.0 means no penalty.
    """
    now = datetime.now()
    seen_pen = 1.0
    ignored_pen = 1.0
    
    # 1. Seen Penalty
    if cluster_id in seen_history:
        seen_at = seen_history[cluster_id]
        if isinstance(seen_at, str):
            seen_at = datetime.fromisoformat(str(seen_at))
        if seen_at.tzinfo is not None:
            seen_at = seen_at.replace(tzinfo=None)
            
        age_hours = max((now - seen_at).total_seconds() / 3600, 0)
        # Cap at 0.9 to ensure recent interaction always drops score by at least 10%
        seen_pen = min(0.9, 0.5 + 0.4 * min(age_hours / 36.0, 1.0))
        
    # 2. Ignored Penalty
    # A cluster might have been ignored multiple times. We take the strongest penalty (lowest multiplier).
    for log in ignored_history:
        if log["cluster_id"] == cluster_id:
            rec_at = log["recommended_at"]
            if isinstance(rec_at, str):
                rec_at = datetime.fromisoformat(rec_at)
            if rec_at.tzinfo is not None:
                rec_at = rec_at.replace(tzinfo=None)
                
            age_hours = max((now - rec_at).total_seconds() / 3600, 0)
            rank = log.get("rank_position", 10)
            
            # Implementation Plan §3.3 formula: sqrt rank, scale 0.5
            pos_weight = min(1.0, 0.5 + 0.5 * (1.0 - math.exp(-math.sqrt(rank) / 3.0)))
            time_decay = 0.3 * min(age_hours / 96.0, 1.0)
            
            p = min(0.95, pos_weight + time_decay)
            if p < ignored_pen:
                ignored_pen = p
                
    return seen_pen, ignored_pen


# ── Diversity & Exploration (§3.7) ────────────────────────────────────────

def _apply_diversity_and_sort(
    scored: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """Sort by score, apply Softmax Exploration, and enforce diversity.
    
    1. Pool the top EXPLORATION_TOP_K elements.
    2. Sample RESULT_LIMIT elements using Boltzmann softmax probability.
    3. Ensure no more than MAX_PER_TOPIC clusters per topic are selected.
    """
    EXPLORATION_TOP_K = 30
    EXPLORATION_TEMPERATURE = 0.2
    
    # 1. Sort deterministically first (Score DESC, Freshness DESC, cluster_id ASC)
    scored.sort(
        key=lambda x: (-x["final_score"], -x.get("freshness_score", 0), x["cluster_id"]),
    )
    
    # Take the top K pool
    pool = scored[:EXPLORATION_TOP_K]
    if not pool:
        return []
        
    # 2. Compute Softmax probabilities
    # subtract max for numerical stability
    scores = np.array([c["final_score"] for c in pool], dtype=np.float64)
    max_score = np.max(scores)
    exp_scores = np.exp((scores - max_score) / EXPLORATION_TEMPERATURE)
    probs = exp_scores / np.sum(exp_scores)
    
    # We sample indices without replacement based on probabilities
    pool_indices = np.arange(len(pool))
    
    # If the pool is smaller than we need, just safely use deterministic shuffle-less
    sample_size = min(len(pool), RESULT_LIMIT * 2) # Sample extra in case diversity filter drops them
    
    # Fix for np.random.choice to handle very small prob variations natively
    # Some older numpy versions have issues if sum != 1.0000 exactly
    probs = probs / np.sum(probs) 
    
    # Seed based on user profile? No, stochastic per request is desired
    sampled_indices = np.random.choice(
        pool_indices, 
        size=sample_size, 
        replace=False, 
        p=probs
    )
    
    # 3. Apply Diversity Filter on the sampled items
    topic_counts: dict[str, int] = {}
    result: list[dict[str, Any]] = []

    for idx in sampled_indices:
        c = pool[idx]
        topic = c.get("topic_label") or "Unknown"
        if topic_counts.get(topic, 0) >= MAX_PER_TOPIC:
            continue
            
        topic_counts[topic] = topic_counts.get(topic, 0) + 1
        result.append(c)
        if len(result) >= RESULT_LIMIT:
            break

    # If the diversity filter rejected too many and we fell short of RESULT_LIMIT, 
    # we backfill from the deterministic deterministic list safely
    if len(result) < RESULT_LIMIT:
        used_ids = {c["cluster_id"] for c in result}
        for c in scored:
            if c["cluster_id"] not in used_ids:
                topic = c.get("topic_label") or "Unknown"
                if topic_counts.get(topic, 0) >= MAX_PER_TOPIC:
                    continue
                topic_counts[topic] = topic_counts.get(topic, 0) + 1
                result.append(c)
                if len(result) >= RESULT_LIMIT:
                    break

    # Assign rank positions
    for i, c in enumerate(result):
        c["rank_position"] = i + 1

    return result
