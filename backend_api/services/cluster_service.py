"""Cluster list/detail from MySQL or `clusters_output.json`."""

import math
import time
import threading
from typing import Any

from mysql.connector import MySQLConnection

from backend_api.config import Settings
from backend_api.repositories import cluster_repo
from backend_api.repositories.json_store import all_cluster_blocks, load_clusters_json

# ── Simple TTL cache ───────────────────────────────────────────────────────────
# Avoids repeated DB full-scans for the public cluster feed.
# Cache is keyed by (page, page_size, min_articles, min_sources, days_limit, topic).
_CACHE_TTL_SECONDS = 180   # 3 minutes
_cache: dict[tuple, tuple[float, Any]] = {}
_cache_lock = threading.Lock()


def _cache_get(key: tuple) -> Any | None:
    with _cache_lock:
        entry = _cache.get(key)
        if entry and (time.monotonic() - entry[0]) < _CACHE_TTL_SECONDS:
            return entry[1]
        if entry:
            del _cache[key]
    return None


def _cache_set(key: tuple, value: Any) -> None:
    with _cache_lock:
        _cache[key] = (time.monotonic(), value)


def invalidate_cluster_cache() -> None:
    """Call this after pipeline writes to flush stale results immediately."""
    with _cache_lock:
        _cache.clear()


def _pagination_meta(page: int, page_size: int, total: int) -> dict[str, Any]:
    pages = max(1, math.ceil(total / page_size)) if total else 1
    return {"page": page, "page_size": page_size, "total": total, "pages": pages}


def list_clusters(
    settings: Settings,
    conn: MySQLConnection | None,
    page: int,
    page_size: int,
    min_articles: int,
    min_sources: int = 1,
    days_limit: int | None = None,
    topic: str | None = None,
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    offset = (page - 1) * page_size
    if settings.data_source == "json":
        data = load_clusters_json(settings.resolved_json_path())
        blocks = all_cluster_blocks(data)
        filtered = [b for b in blocks if int(b.get("article_count", 0)) >= min_articles]
        if topic:
            filtered = [b for b in filtered if topic.lower() in (b.get("topic_label") or "").lower()]
        filtered.sort(key=lambda x: (-int(x.get("article_count", 0)), int(x.get("cluster_id", 0))))
        total = len(filtered)
        slice_ = filtered[offset : offset + page_size]
        out = [
            {
                "cluster_id": int(b["cluster_id"]),
                "topic_label": b.get("topic_label") or "Divers",
                "category": b.get("category") or "Divers",
                "keywords": b.get("keywords") or "Divers",
                "article_count": int(b["article_count"]),
                "sources": list(b.get("sources") or []),
                "ai_summary": b.get("ai_summary"),
                "model_used": b.get("model_used"),
                "article_count_at_summary": b.get("article_count"),
                "image_url": b.get("image_url"),
            }
            for b in slice_
        ]
        return _pagination_meta(page, page_size, total), out

    assert conn is not None
    cache_key = ("list", page, page_size, min_articles, min_sources, days_limit, topic)
    cached = _cache_get(cache_key)
    if cached is not None:
        return cached

    total = cluster_repo.count_clusters(conn, min_articles, min_sources, days_limit, topic)
    rows = cluster_repo.list_clusters_page(conn, min_articles, offset, page_size, min_sources, days_limit, topic)
    result = _pagination_meta(page, page_size, total), rows
    _cache_set(cache_key, result)
    return result


def get_cluster(
    settings: Settings,
    conn: MySQLConnection | None,
    cluster_id: int,
) -> dict[str, Any] | None:
    if settings.data_source == "json":
        data = load_clusters_json(settings.resolved_json_path())
        for b in all_cluster_blocks(data):
            if int(b["cluster_id"]) == cluster_id:
                articles_raw = b.get("articles") or []
                articles = []
                for a in articles_raw:
                    body = ""
                    articles.append(
                        {
                            "title": a.get("title") or "",
                            "source": a.get("source") or "",
                            "url": a.get("url") or "",
                            "image_url": a.get("image_url") or "",
                            "published_date": a.get("published_date") or "",
                            "scraped_at": (a.get("scraped_at") or "").replace("T", " ").replace("Z", ""),
                            "body_preview": body,
                        }
                    )
                sources = list(b.get("sources") or [])
                return {
                    "cluster_id": cluster_id,
                    "topic_label": b.get("topic_label") or "Divers",
                    "category": b.get("category") or "Divers",
                    "keywords": b.get("keywords") or "Divers",
                    "article_count": int(b.get("article_count", len(articles))),
                    "sources": sources,
                    "image_url": b.get("image_url"),
                    "articles": articles,
                    "ai_summary": b.get("ai_summary"),
                    "model_used": b.get("model_used"),
                    "article_count_at_summary": b.get("article_count"),
                    "summary_updated_at": None,
                }
        return None

    assert conn is not None
    return cluster_repo.get_cluster_detail(conn, cluster_id)


def get_summary_only(
    settings: Settings,
    conn: MySQLConnection | None,
    cluster_id: int,
) -> dict[str, Any] | None:
    if settings.data_source == "json":
        detail = get_cluster(settings, conn, cluster_id)
        if not detail:
            return None
        return {
            "cluster_id": cluster_id,
            "ai_summary": detail.get("ai_summary"),
            "model_used": detail.get("model_used"),
            "article_count_at_summary": detail.get("article_count_at_summary"),
            "summary_updated_at": detail.get("summary_updated_at"),
        }

    assert conn is not None
    return cluster_repo.get_summary_only(conn, cluster_id)
