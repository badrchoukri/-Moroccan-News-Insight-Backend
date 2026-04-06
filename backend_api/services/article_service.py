"""Article listing from MySQL or flattened JSON."""

import math
from typing import Any

from mysql.connector import MySQLConnection

from backend_api.config import Settings
from backend_api.repositories import article_repo
from backend_api.repositories.json_store import all_cluster_blocks, load_clusters_json


def _pagination_meta(page: int, page_size: int, total: int) -> dict[str, Any]:
    pages = max(1, math.ceil(total / page_size)) if total else 1
    return {"page": page, "page_size": page_size, "total": total, "pages": pages}


def _flatten_json_articles(
    settings: Settings,
    cluster_id: int | None,
    source: str | None,
) -> list[dict[str, Any]]:
    data = load_clusters_json(settings.resolved_json_path())
    rows: list[dict[str, Any]] = []
    nid = 1
    for block in all_cluster_blocks(data):
        cid = int(block["cluster_id"])
        if cluster_id is not None and cid != cluster_id:
            continue
        for a in block.get("articles") or []:
            src = a.get("source") or ""
            if source and src != source:
                continue
            rows.append(
                {
                    "id": nid,
                    "cluster_id": cid,
                    "title": a.get("title") or "",
                    "source": src,
                    "url": a.get("url") or "",
                    "published_date": a.get("published_date"),
                    "scraped_at": a.get("scraped_at"),
                    "run_at": None,
                }
            )
            nid += 1
    return rows


def list_articles(
    settings: Settings,
    conn: MySQLConnection | None,
    page: int,
    page_size: int,
    cluster_id: int | None,
    source: str | None,
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    offset = (page - 1) * page_size
    if settings.data_source == "json":
        flat = _flatten_json_articles(settings, cluster_id, source)
        total = len(flat)
        slice_ = flat[offset : offset + page_size]
        return _pagination_meta(page, page_size, total), slice_

    assert conn is not None
    total = article_repo.count_articles(conn, cluster_id, source)
    rows = article_repo.list_articles_page(conn, cluster_id, source, offset, page_size)
    for r in rows:
        if r.get("published_date") is not None:
            r["published_date"] = str(r["published_date"])
        if r.get("scraped_at") is not None:
            r["scraped_at"] = str(r["scraped_at"])
        if r.get("run_at") is not None:
            r["run_at"] = str(r["run_at"])
    return _pagination_meta(page, page_size, total), rows
