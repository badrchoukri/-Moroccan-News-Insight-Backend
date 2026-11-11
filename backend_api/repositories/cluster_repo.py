"""Cluster aggregates from MySQL (`discovered_articles`, `cluster_summaries`)."""

from typing import Any
import re

from mysql.connector import MySQLConnection


def _map_topic_label(raw_label: str | None) -> str:
    """Map raw BERTopic keywords to a clean category name."""
    if not raw_label:
        return "Divers"
    
    words = set(raw_label.lower().split())
    
    def has_any(keywords: list[str]) -> bool:
        return any(kw in words for kw in keywords)

    if has_any(["gouvernement", "ministre", "parlement", "roi", "politique", "akhannouch", "élections", "parti"]):
        return "Politique"
    if has_any(["match", "équipe", "foot", "coupe", "sport", "hakimi", "regragui", "botola", "caf", "championnat", "finale", "bounou", "marocain"]):
        return "Sport"
    if has_any(["dirham", "banque", "économie", "economie", "bourse", "inflation", "prix", "marché", "investissement", "entreprise", "finance"]):
        return "Economie"
    if has_any(["police", "drogue", "arrestation", "meurtre", "prison", "tribunal", "accident", "crime", "vol", "enquête"]):
        return "Faits Divers"
    if has_any(["film", "festival", "musique", "art", "culture", "cinéma", "théâtre", "livre", "auteur"]):
        return "Culture"
    if has_any(["israël", "gaza", "palestine", "monde", "international", "onu", "france", "espagne", "guerre", "macron", "biden"]):
        return "International"
    if has_any(["santé", "hôpital", "médecin", "maladie", "virus", "vaccin"]):
        return "Santé"
    if has_any(["technologie", "ia", "internet", "startup", "numérique"]):
        return "Technologie"
    return "Divers"


def count_clusters(
    conn: MySQLConnection,
    min_articles: int,
    min_sources: int = 1,
    days_limit: int | None = None,
    topic: str | None = None,
) -> int:
    cur = conn.cursor()
    
    filters = ["cluster_id IS NOT NULL", "is_active = TRUE"]
    params = []
    
    if days_limit is not None:
        filters.append("scraped_at >= DATE_SUB(NOW(), INTERVAL %s DAY)")
        params.append(days_limit)

    if topic:
        filters.append("LOWER(topic_label) LIKE LOWER(%s)")
        params.append(f"%{topic}%")
        
    where = " AND ".join(filters)
    params.extend([min_articles, min_sources])
    
    query = f"""
        SELECT COUNT(*) FROM (
            SELECT cluster_id
            FROM discovered_articles
            WHERE {where}
            GROUP BY cluster_id
            HAVING COUNT(*) >= %s AND COUNT(DISTINCT source) >= %s
        ) t
    """
    cur.execute(query, tuple(params))
    row = cur.fetchone()
    cur.close()
    return int(row[0]) if row else 0


def list_clusters_page(
    conn: MySQLConnection,
    min_articles: int,
    offset: int,
    limit: int,
    min_sources: int = 1,
    days_limit: int | None = None,
    topic: str | None = None,
) -> list[dict[str, Any]]:
    cur = conn.cursor(dictionary=True)
    
    # Build dynamic WHERE clause
    where_parts = ["cluster_id IS NOT NULL", "is_active = TRUE"]
    params = []
    if days_limit is not None:
        where_parts.append("scraped_at >= DATE_SUB(NOW(), INTERVAL %s DAY)")
        params.append(days_limit)
    if topic:
        where_parts.append("LOWER(topic_label) LIKE LOWER(%s)")
        params.append(f"%{topic}%")
    where_clause = " AND ".join(where_parts)

    params.extend([min_articles, min_sources, limit, offset])

    query = f"""
        SELECT
            cluster_id,
            COUNT(*) AS article_count,
            GROUP_CONCAT(DISTINCT source ORDER BY source SEPARATOR ',') AS sources_csv,
            MAX(published_date) AS latest_article_date,
            MAX(scraped_at) AS latest_scraped_at,
            MAX(topic_label) AS topic_label,
            SUBSTRING_INDEX(GROUP_CONCAT(title ORDER BY scraped_at DESC SEPARATOR '|||'), '|||', 1) AS headline
        FROM discovered_articles
        WHERE {where_clause}
        GROUP BY cluster_id
        HAVING COUNT(*) >= %s AND COUNT(DISTINCT source) >= %s
        ORDER BY latest_scraped_at DESC, article_count DESC, cluster_id ASC
        LIMIT %s OFFSET %s
    """
    cur.execute(query, tuple(params))
    rows = cur.fetchall()
    cur.close()

    if not rows:
        return []

    ids = [int(r["cluster_id"]) for r in rows]
    summaries = _fetch_summaries_batch(conn, ids)
    images = _fetch_cluster_images(conn, ids)

    out: list[dict[str, Any]] = []
    for r in rows:
        cid = int(r["cluster_id"])
        src_csv = r.get("sources_csv") or ""
        sources = [s.strip() for s in src_csv.split(",") if s.strip()]
        summ = summaries.get(cid)
        out.append(
            {
                "cluster_id": cid,
                "topic_label": _map_topic_label(r.get("topic_label")),
                "category": _map_topic_label(r.get("topic_label")),
                "keywords": r.get("topic_label") or "Divers",
                "headline": r.get("headline"),
                "article_count": int(r["article_count"]),
                "sources": sources,
                "ai_summary": summ["summary"] if summ else None,
                "model_used": summ["model_used"] if summ else None,
                "article_count_at_summary": summ["article_count_at_summary"] if summ else None,
                "image_url": images.get(cid),
                "published_at": str(r["latest_scraped_at"]) if r.get("latest_scraped_at") else None,
            }
        )
    return out


def _fetch_cluster_images(
    conn: MySQLConnection,
    cluster_ids: list[int],
) -> dict[int, str | None]:
    """Return the most recent valid image_url for each cluster_id.

    Uses MAX(scraped_at) subquery to pick the newest article's image
    rather than MIN(image_url) which would pick alphabetically.
    """
    if not cluster_ids:
        return {}
    placeholders = ",".join(["%s"] * len(cluster_ids))
    cur = conn.cursor(dictionary=True)
    cur.execute(
        f"""
        SELECT da.cluster_id, MAX(da.image_url) AS image_url
        FROM discovered_articles da
        INNER JOIN (
            SELECT cluster_id, MAX(scraped_at) AS latest
            FROM discovered_articles
            WHERE cluster_id IN ({placeholders})
              AND image_url IS NOT NULL
              AND image_url != ''
              AND image_url NOT LIKE '%%placeholder%%'
            GROUP BY cluster_id
        ) best ON da.cluster_id = best.cluster_id AND da.scraped_at = best.latest
        WHERE da.image_url IS NOT NULL AND da.image_url != ''
        GROUP BY da.cluster_id
        """,
        tuple(cluster_ids),
    )
    result = {int(r["cluster_id"]): r["image_url"] for r in cur.fetchall()}
    cur.close()
    return result



def _fetch_summaries_batch(
    conn: MySQLConnection,
    cluster_ids: list[int],
) -> dict[int, dict[str, Any]]:
    if not cluster_ids:
        return {}
    placeholders = ",".join(["%s"] * len(cluster_ids))
    cur = conn.cursor(dictionary=True)
    cur.execute(
        f"""
        SELECT cluster_id, summary, article_count_at_summary, model_used
        FROM cluster_summaries
        WHERE cluster_id IN ({placeholders})
        """,
        tuple(cluster_ids),
    )
    rows = cur.fetchall()
    cur.close()
    return {int(r["cluster_id"]): dict(r) for r in rows}


def get_cluster_detail(
    conn: MySQLConnection,
    cluster_id: int,
) -> dict[str, Any] | None:
    cur = conn.cursor(dictionary=True)
    cur.execute(
        """
        SELECT cluster_id, topic_label, title, source, url, published_date, scraped_at, run_at, body_text, image_url
        FROM discovered_articles
        WHERE cluster_id = %s AND is_active = TRUE
        ORDER BY published_date DESC, scraped_at DESC
        """,
        (cluster_id,),
    )
    rows = cur.fetchall()
    cur.close()
    if not rows:
        return None

    # ── Fetch the canonical topic_label using MAX() ───────────────────────
    # This mirrors exactly what list_clusters_page uses (MAX in GROUP BY),
    # so the drawer badge always matches the feed card badge.
    cur_label = conn.cursor()
    cur_label.execute(
        "SELECT MAX(topic_label) FROM discovered_articles WHERE cluster_id = %s AND is_active = TRUE",
        (cluster_id,),
    )
    label_row = cur_label.fetchone()
    cur_label.close()
    canonical_raw_label = label_row[0] if label_row else None
    mapped_label = _map_topic_label(canonical_raw_label)

    cur2 = conn.cursor(dictionary=True)
    cur2.execute(
        """
        SELECT cluster_id, summary, article_count_at_summary, model_used, updated_at
        FROM cluster_summaries
        WHERE cluster_id = %s
        """,
        (cluster_id,),
    )
    summ_row = cur2.fetchone()
    cur2.close()

    articles = []
    sources_set: set[str] = set()
    for r in rows:
        if r.get("source"):
            sources_set.add(r["source"])
        articles.append(
            {
                "title": r.get("title") or "",
                "source": r.get("source") or "",
                "url": r.get("url") or "",
                "image_url": r.get("image_url") or "",
                "published_date": str(r["published_date"]) if r.get("published_date") else "",
                "scraped_at": str(r["scraped_at"]) if r.get("scraped_at") else "",
                "body_preview": (r.get("body_text") or "")[:500],
            }
        )

    cluster_image = next((a["image_url"] for a in articles if a.get("image_url")), None)
    detail: dict[str, Any] = {
        "cluster_id": cluster_id,
        "topic_label": mapped_label,
        "category": mapped_label,
        "keywords": canonical_raw_label or "Divers",
        "headline": rows[0].get("title") if rows else None,
        "image_url": cluster_image,
        "article_count": len(articles),
        "sources": sorted(sources_set),
        "articles": articles,
        "ai_summary": summ_row["summary"] if summ_row else None,
        "model_used": summ_row["model_used"] if summ_row else None,
        "article_count_at_summary": int(summ_row["article_count_at_summary"])
        if summ_row and summ_row.get("article_count_at_summary") is not None
        else None,
        "summary_updated_at": str(summ_row["updated_at"]) if summ_row and summ_row.get("updated_at") else None,
        "published_at": str(rows[0]["scraped_at"]) if rows and rows[0].get("scraped_at") else None,
    }
    return detail



def cluster_exists(conn: MySQLConnection, cluster_id: int) -> bool:
    cur = conn.cursor()
    cur.execute(
        "SELECT 1 FROM discovered_articles WHERE cluster_id = %s AND is_active = TRUE LIMIT 1",
        (cluster_id,),
    )
    ok = cur.fetchone() is not None
    cur.close()
    return ok


def get_summary_only(conn: MySQLConnection, cluster_id: int) -> dict[str, Any] | None:
    cur = conn.cursor(dictionary=True)
    cur.execute(
        """
        SELECT cluster_id, summary, article_count_at_summary, model_used, updated_at
        FROM cluster_summaries
        WHERE cluster_id = %s
        """,
        (cluster_id,),
    )
    row = cur.fetchone()
    cur.close()
    if not row:
        return None
    
    return {
        "cluster_id": cluster_id,
        "ai_summary": row["summary"],
        "model_used": row["model_used"],
        "article_count_at_summary": int(row["article_count_at_summary"]) if row.get("article_count_at_summary") is not None else None,
        "summary_updated_at": str(row["updated_at"]) if row.get("updated_at") else None,
    }
