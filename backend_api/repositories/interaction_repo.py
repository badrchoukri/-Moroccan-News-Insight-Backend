"""Repository for user_interactions table.

Handles:
- Inserting interactions (with dedup check)
- Querying interactions for profile building
- Querying disliked cluster IDs
- Popularity counts
"""

from datetime import datetime, timedelta
from typing import Any

from mysql.connector import MySQLConnection


# ── Constants (from implementation plan §3.1) ─────────────────────────────────
DWELL_TIME_CAP = 120          # seconds — clamp at ingestion
DEDUP_WINDOW_MINUTES = 5      # ignore duplicate (user, cluster, event) within this


# ── Deduplication ─────────────────────────────────────────────────────────────

def _has_recent_duplicate(
    conn: MySQLConnection,
    user_id: int,
    cluster_id: int,
    event_type: str,
) -> bool:
    """Check if identical interaction exists within DEDUP_WINDOW."""
    cur = conn.cursor()
    cur.execute(
        """
        SELECT 1 FROM user_interactions
        WHERE user_id = %s AND cluster_id = %s AND event_type = %s
          AND created_at > %s
        LIMIT 1
        """,
        (user_id, cluster_id, event_type,
         datetime.now() - timedelta(minutes=DEDUP_WINDOW_MINUTES)),
    )
    exists = cur.fetchone() is not None
    cur.close()
    return exists


# ── Like/Dislike idempotency ──────────────────────────────────────────────────

def _handle_like_dislike(
    conn: MySQLConnection,
    user_id: int,
    cluster_id: int,
    event_type: str,
) -> bool:
    """Handle idempotent like/dislike. Returns True if action was taken."""
    cur = conn.cursor()

    # Check if same sentiment already exists
    cur.execute(
        """
        SELECT id FROM user_interactions
        WHERE user_id = %s AND cluster_id = %s AND event_type = %s
        LIMIT 1
        """,
        (user_id, cluster_id, event_type),
    )
    if cur.fetchone():
        cur.close()
        return False  # already exists, idempotent no-op

    # Remove the opposite sentiment if it exists
    opposite = "dislike" if event_type == "like" else "like"
    cur.execute(
        """
        DELETE FROM user_interactions
        WHERE user_id = %s AND cluster_id = %s AND event_type = %s
        """,
        (user_id, cluster_id, opposite),
    )

    # Insert the new sentiment
    cur.execute(
        """
        INSERT INTO user_interactions (user_id, cluster_id, event_type)
        VALUES (%s, %s, %s)
        """,
        (user_id, cluster_id, event_type),
    )
    conn.commit()
    cur.close()
    return True


# ── Public API ────────────────────────────────────────────────────────────────

def insert_click(
    conn: MySQLConnection,
    user_id: int,
    cluster_id: int,
    event_type: str,
) -> bool:
    """Record a click/visit_source/like/dislike interaction.

    Returns True if inserted, False if deduplicated or idempotent no-op.
    """
    # Like/Dislike have special idempotent handling
    if event_type in ("like", "dislike"):
        return _handle_like_dislike(conn, user_id, cluster_id, event_type)

    # visit_source is always allowed (no dedup)
    if event_type != "visit_source":
        if _has_recent_duplicate(conn, user_id, cluster_id, event_type):
            return False

    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO user_interactions (user_id, cluster_id, event_type)
        VALUES (%s, %s, %s)
        """,
        (user_id, cluster_id, event_type),
    )
    conn.commit()
    cur.close()
    
    mark_interaction_in_logs(conn, user_id, cluster_id)
    return True


def insert_read(
    conn: MySQLConnection,
    user_id: int,
    cluster_id: int,
    dwell_time: int,
) -> bool:
    """Record a read_summary interaction with dwell_time.

    Clamps dwell_time to DWELL_TIME_CAP at ingestion.
    If a recent read exists with shorter dwell_time, updates it instead.
    """
    clamped = min(dwell_time, DWELL_TIME_CAP)

    cur = conn.cursor()

    # Check for recent read within dedup window
    cur.execute(
        """
        SELECT id, dwell_time FROM user_interactions
        WHERE user_id = %s AND cluster_id = %s AND event_type = 'read_summary'
          AND created_at > %s
        ORDER BY created_at DESC
        LIMIT 1
        """,
        (user_id, cluster_id,
         datetime.now() - timedelta(minutes=DEDUP_WINDOW_MINUTES)),
    )
    existing = cur.fetchone()

    if existing:
        existing_id, existing_dwell = existing
        if clamped > existing_dwell:
            # Upgrade the dwell_time (user returned and read more)
            cur.execute(
                "UPDATE user_interactions SET dwell_time = %s WHERE id = %s",
                (clamped, existing_id),
            )
            conn.commit()
            cur.close()
            return True
        else:
            cur.close()
            return False  # shorter dwell = no update
    else:
        cur.execute(
            """
            INSERT INTO user_interactions (user_id, cluster_id, event_type, dwell_time)
            VALUES (%s, %s, 'read_summary', %s)
            """,
            (user_id, cluster_id, clamped),
        )
        conn.commit()
        cur.close()
        
        mark_interaction_in_logs(conn, user_id, cluster_id)
        return True


# ── Queries for recommendation engine ─────────────────────────────────────────

def get_user_interactions(
    conn: MySQLConnection,
    user_id: int,
    history_days: int = 3,
) -> list[dict[str, Any]]:
    """Fetch all interactions within HISTORY_WINDOW, excluding dislikes.

    Returns list of dicts with: cluster_id, event_type, dwell_time, created_at, topic_label
    Joins with discovered_articles to get topic_label.
    """
    cur = conn.cursor(dictionary=True)
    cur.execute(
        """
        SELECT
            ui.cluster_id,
            ui.event_type,
            ui.dwell_time,
            ui.created_at,
            da.topic_label
        FROM user_interactions ui
        LEFT JOIN (
            SELECT cluster_id, MAX(topic_label) AS topic_label
            FROM discovered_articles
            WHERE is_active = TRUE
            GROUP BY cluster_id
        ) da ON ui.cluster_id = da.cluster_id
        WHERE ui.user_id = %s
          AND ui.event_type != 'dislike'
          AND ui.created_at > %s
        ORDER BY ui.created_at DESC
        """,
        (user_id, datetime.now() - timedelta(days=history_days)),
    )
    rows = cur.fetchall()
    cur.close()
    return [dict(r) for r in rows]


def get_disliked_cluster_ids(
    conn: MySQLConnection,
    user_id: int,
) -> set[int]:
    """Get all cluster IDs the user has disliked (permanent exclusion)."""
    cur = conn.cursor()
    cur.execute(
        """
        SELECT DISTINCT cluster_id FROM user_interactions
        WHERE user_id = %s AND event_type = 'dislike'
        """,
        (user_id,),
    )
    ids = {row[0] for row in cur.fetchall()}
    cur.close()
    return ids


def get_cluster_popularity(
    conn: MySQLConnection,
    cluster_ids: list[int],
    window_hours: int = 24,
) -> dict[int, int]:
    """Get interaction counts per cluster within the popularity window.

    Excludes dislike interactions from the count.
    """
    if not cluster_ids:
        return {}
    placeholders = ",".join(["%s"] * len(cluster_ids))
    cur = conn.cursor()
    cur.execute(
        f"""
        SELECT cluster_id, COUNT(*) AS cnt
        FROM user_interactions
        WHERE cluster_id IN ({placeholders})
          AND event_type != 'dislike'
          AND created_at > %s
        GROUP BY cluster_id
        """,
        (*cluster_ids, datetime.now() - timedelta(hours=window_hours)),
    )
    result = {row[0]: row[1] for row in cur.fetchall()}
    cur.close()
    return result


# ── Query for Penalties (§3.3) ────────────────────────────────────────────────

def get_seen_clusters(
    conn: MySQLConnection,
    user_id: int,
    lookback_days: int = 15,
) -> dict[int, datetime]:
    """Get all clusters the user has natively interacted with.
    
    Returns a dict mapping cluster_id to the timestamp of the *most recent* 
    interaction, used to calculate the time-decayed Seen Penalty.
    """
    cur = conn.cursor(dictionary=True)
    cur.execute(
        """
        SELECT cluster_id, MAX(created_at) AS last_seen
        FROM user_interactions
        WHERE user_id = %s
          AND created_at > %s
        GROUP BY cluster_id
        """,
        (user_id, datetime.now() - timedelta(days=lookback_days)),
    )
    result = {r["cluster_id"]: r["last_seen"] for r in cur.fetchall()}
    cur.close()
    return result


def get_ignored_clusters(
    conn: MySQLConnection,
    user_id: int,
    lookback_hours: int = 96,
) -> list[dict[str, Any]]:
    """Get all clusters recommended to the user that were visible but ignored.
    
    A cluster is ignored if was_visible = TRUE and was_interacted = FALSE.
    Returns a list of dicts with cluster_id, rank_position, and recommended_at
    for calculating the position-aware Ignored Penalty.
    """
    cur = conn.cursor(dictionary=True)
    cur.execute(
        """
        SELECT cluster_id, rank_position, recommended_at
        FROM recommendation_logs
        WHERE user_id = %s
          AND was_visible = TRUE
          AND was_interacted = FALSE
          AND recommended_at > %s
        ORDER BY recommended_at DESC
        """,
        (user_id, datetime.now() - timedelta(hours=lookback_hours)),
    )
    result = [dict(r) for r in cur.fetchall()]
    cur.close()
    return result


# ── Recommendation Logging (§6.1) ─────────────────────────────────────────────

def log_recommendation_batch(
    conn: MySQLConnection,
    user_id: int,
    config_version: str,
    model_version: str,
    recommendations: list[dict[str, Any]]
) -> None:
    """Async insert of a generated recommendation list into telemetry table."""
    if not recommendations:
        return
        
    cur = conn.cursor()
    query = """
        INSERT INTO recommendation_logs
        (user_id, cluster_id, config_version, model_version, rank_position, final_score)
        VALUES (%s, %s, %s, %s, %s, %s)
    """
    
    data = [
        (
            user_id,
            r["cluster_id"],
            config_version,
            model_version,
            r["rank_position"],
            r["final_score"]
        ) for r in recommendations
    ]
    
    cur.executemany(query, data)
    conn.commit()
    cur.close()


def update_visibility(
    conn: MySQLConnection,
    user_id: int,
    max_scroll_index: int,
    hours_lookback: int = 4,
) -> int:
    """Update was_visible flag for recommendations up to the scrolled rank position.
    
    Updates logs for the current user within a short lookback window to simulate 
    the active session. Note: in standard deployment this relies on `sendBeacon`.
    """
    cur = conn.cursor()
    cur.execute(
        """
        UPDATE recommendation_logs
        SET was_visible = TRUE
        WHERE user_id = %s
          AND rank_position <= %s
          AND recommended_at >= %s
          AND was_visible = FALSE
        """,
        (user_id, max_scroll_index, datetime.now() - timedelta(hours=hours_lookback)),
    )
    affected = cur.rowcount
    conn.commit()
    cur.close()
    return affected


def mark_interaction_in_logs(
    conn: MySQLConnection,
    user_id: int,
    cluster_id: int,
) -> None:
    """Mark a cluster as interacted in the recommendation logs."""
    cur = conn.cursor()
    cur.execute(
        """
        UPDATE recommendation_logs
        SET was_interacted = TRUE, was_visible = TRUE
        WHERE user_id = %s
          AND cluster_id = %s
        """,
        (user_id, cluster_id),
    )
    conn.commit()
    cur.close()
    
    
# ── Admin & Cleanup ──────────────────────────────────────────────────────────

def cleanup_old_recommendation_logs(
    conn: MySQLConnection,
    retention_days: int = 7,
) -> int:
    """Delete logs older than RECO_LOG_RETENTION days."""
    cur = conn.cursor()
    cur.execute(
        "DELETE FROM recommendation_logs WHERE recommended_at < %s",
        (datetime.now() - timedelta(days=retention_days),)
    )
    deleted = cur.rowcount
    conn.commit()
    cur.close()
    return deleted
