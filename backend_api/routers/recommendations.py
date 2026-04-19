"""Recommendation router — personalised cluster feed."""

import logging
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from mysql.connector import MySQLConnection

from backend_api.dependencies import get_mysql, get_settings, get_current_user
from backend_api.repositories.base import mysql_connection
from backend_api.services.recommender import get_recommendations
from backend_api.repositories.interaction_repo import log_recommendation_batch, cleanup_old_recommendation_logs
from backend_api.repositories.cluster_repo import _map_topic_label

logger = logging.getLogger("recommender")

router = APIRouter(prefix="/clusters", tags=["recommendations"])

def _background_log_batch(user_id: int, config_version: str, model_version: str, recommendations: list[dict]):
    """Background wrapper that retrieves its own DB connection since Depends(get_mysql) closes too early."""
    settings = get_settings()
    with mysql_connection(
        host=settings.db_host,
        port=settings.db_port,
        user=settings.db_user,
        password=settings.db_password,
        database=settings.db_name,
    ) as conn:
        log_recommendation_batch(conn, user_id, config_version, model_version, recommendations)


@router.get("/recommended")
def recommended_clusters(
    background_tasks: BackgroundTasks,
    conn: MySQLConnection | None = Depends(get_mysql),
    user: dict = Depends(get_current_user),
) -> dict[str, Any]:
    if conn is None:
        raise HTTPException(status_code=503, detail="Database unavailable")

    results = get_recommendations(conn, user["id"])

    if not results:
        return {
            "clusters": [],
            "reason": "no_candidates",
            "mode": "cold_start",
        }

    mode = results[0].get("mode", "unknown") if results else "unknown"

    # Clean up internal fields before returning
    clusters = []
    for r in results:
        clusters.append({
            "cluster_id": r["cluster_id"],
            "topic_label": _map_topic_label(r.get("topic_label")),
            "article_count": r.get("article_count", 0),
            "rank_position": r.get("rank_position"),
            "ai_summary": r.get("ai_summary"),
            "model_used": r.get("model_used"),
            "sources": r.get("sources", []),
            "final_score": round(r.get("final_score", 0), 4),
            "debug": {
                "similarity": round(r.get("similarity_score", 0), 4),
                "category": round(r.get("category_score", 0), 4),
                "freshness": round(r.get("freshness_score", 0), 4),
                "popularity": round(r.get("popularity_score", 0), 4),
                "novelty": round(r.get("novelty_score", 0), 4),
                "seen_penalty": round(r.get("seen_penalty", 1.0), 3),
                "ignored_penalty": round(r.get("ignored_penalty", 1.0), 3),
            },
        })

    # Dispatch telemetry logging to background so we don't block the API return
    # Create background task with an isolated connection
    background_tasks.add_task(
        _background_log_batch,
        user_id=user["id"],
        config_version="v3", # We are on v3!
        model_version="v1",
        recommendations=results, # The actual result objects containing final_score, cluster_id, rank
    )

    return {
        "clusters": clusters,
        "mode": mode,
        "count": len(clusters),
    }


@router.delete("/logs/cleanup", status_code=200)
def cleanup_logs(
    retention_days: int = 7,
    conn: MySQLConnection | None = Depends(get_mysql),
    # In a real app we would restrict this to Admin user here
) -> dict[str, Any]:
    if conn is None:
        raise HTTPException(status_code=503, detail="Database unavailable")

    deleted = cleanup_old_recommendation_logs(conn, retention_days)
    return {
        "status": "success",
        "deleted_rows": deleted,
        "retention_days": retention_days,
    }
