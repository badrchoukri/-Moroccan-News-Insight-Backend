"""Cluster list/detail from MySQL or `clusters_output.json`."""

import math
from typing import Any

from mysql.connector import MySQLConnection

from backend_api.config import Settings
from backend_api.repositories import cluster_repo
from backend_api.repositories.json_store import all_cluster_blocks, load_clusters_json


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
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    offset = (page - 1) * page_size
    if settings.data_source == "json":
        data = load_clusters_json(settings.resolved_json_path())
        blocks = all_cluster_blocks(data)
        filtered = [b for b in blocks if int(b.get("article_count", 0)) >= min_articles]
        filtered.sort(key=lambda x: (-int(x.get("article_count", 0)), int(x.get("cluster_id", 0))))
        total = len(filtered)
        slice_ = filtered[offset : offset + page_size]
        out = [
            {
                "cluster_id": int(b["cluster_id"]),
                "article_count": int(b["article_count"]),
                "sources": list(b.get("sources") or []),
                "ai_summary": b.get("ai_summary"),
                "model_used": b.get("model_used"),
                "article_count_at_summary": b.get("article_count"),
            }
            for b in slice_
        ]
        return _pagination_meta(page, page_size, total), out

    assert conn is not None
    total = cluster_repo.count_clusters(conn, min_articles, min_sources, days_limit)
    rows = cluster_repo.list_clusters_page(conn, min_articles, offset, page_size, min_sources, days_limit)
    return _pagination_meta(page, page_size, total), rows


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
                            "published_date": a.get("published_date") or "",
                            "scraped_at": (a.get("scraped_at") or "").replace("T", " ").replace("Z", ""),
                            "body_preview": body,
                        }
                    )
                sources = list(b.get("sources") or [])
                return {
                    "cluster_id": cluster_id,
                    "article_count": int(b.get("article_count", len(articles))),
                    "sources": sources,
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
