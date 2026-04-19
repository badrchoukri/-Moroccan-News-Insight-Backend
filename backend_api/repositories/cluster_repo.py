"""Cluster aggregates from MySQL (`discovered_articles`, `cluster_summaries`)."""

from typing import Any
import re

from mysql.connector import MySQLConnection

def _map_topic_label(raw_label: str | None) -> str:
    if not raw_label or str(raw_label).strip() == "" or "misc" in str(raw_label).lower():
        return "Divers"
    
    label = str(raw_label).lower()
    
    # Heuristics for Moroccan context
    if any(k in label for k in ["gouvernement", "ministre", "roi", "élections", "lections", "parlement", "marocain", "diplomatie", "lgislatives", "souverain", "politique", "parti"]):
        return "Politique"
    elif any(k in label for k in ["dirham", "bourse", "croissance", "inflation", "banque", "économie", "entreprise", "investissement", "finance", "marché", "paiement", "cash"]):
        return "Économie"
    elif any(k in label for k in ["match", "équipe", "football", "coupe", "entraîneur", "championnat", "sport", "arbitres", "fifa", "caf"]):
        return "Sport"
    elif any(k in label for k in ["police", "drogue", "accident", "fraude", "tribunal", "santé", "grève", "syndicat", "société", "justice", "meurtre", "éducation", "jeunes"]):
        return "Société"
    elif any(k in label for k in ["israël", "gaza", "palestine", "france", "poutine", "états", "espagne", "guerre", "monde", "international"]):
        return "Monde"
    elif any(k in label for k in ["technologie", "ia", "intelligence", "données", "internet", "numérique"]):
        return "Technologie"
        
    return "Divers"


def count_clusters(
    conn: MySQLConnection,
    min_articles: int,
    min_sources: int = 1,
    days_limit: int | None = None,
) -> int:
    cur = conn.cursor()
    
    date_filter = ""
    params = []
    
    if days_limit is not None:
        date_filter = "AND published_date >= DATE_SUB(CURDATE(), INTERVAL %s DAY)"
        params.append(days_limit)
        
    params.extend([min_articles, min_sources])
    
    query = f"""
        SELECT COUNT(*) FROM (
            SELECT cluster_id
            FROM discovered_articles
            WHERE cluster_id IS NOT NULL AND is_active = TRUE {date_filter}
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
) -> list[dict[str, Any]]:
    cur = conn.cursor(dictionary=True)
    
    date_filter = ""
    params = []
    
    if days_limit is not None:
        date_filter = "AND published_date >= DATE_SUB(CURDATE(), INTERVAL %s DAY)"
        params.append(days_limit)
        
    params.extend([min_articles, min_sources, limit, offset])
    
    query = f"""
        SELECT
            cluster_id,
            COUNT(*) AS article_count,
            GROUP_CONCAT(DISTINCT source ORDER BY source SEPARATOR ',') AS sources_csv,
            MAX(published_date) AS latest_article_date,
            MAX(topic_label) AS topic_label
        FROM discovered_articles
        WHERE cluster_id IS NOT NULL AND is_active = TRUE {date_filter}
        GROUP BY cluster_id
        HAVING COUNT(*) >= %s AND COUNT(DISTINCT source) >= %s
        ORDER BY latest_article_date DESC, article_count DESC, cluster_id ASC
        LIMIT %s OFFSET %s
    """
    cur.execute(query, tuple(params))
    rows = cur.fetchall()
    cur.close()

    if not rows:
        return []

    ids = [int(r["cluster_id"]) for r in rows]
    summaries = _fetch_summaries_batch(conn, ids)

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
                "article_count": int(r["article_count"]),
                "sources": sources,
                "ai_summary": summ["summary"] if summ else None,
                "model_used": summ["model_used"] if summ else None,
                "article_count_at_summary": summ["article_count_at_summary"] if summ else None,
            }
        )
    return out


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
        SELECT cluster_id, topic_label, title, source, url, published_date, scraped_at, run_at, body_text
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
                "published_date": str(r["published_date"]) if r.get("published_date") else "",
                "scraped_at": str(r["scraped_at"]) if r.get("scraped_at") else "",
                "body_preview": (r.get("body_text") or "")[:500],
            }
        )

    detail: dict[str, Any] = {
        "cluster_id": cluster_id,
        "topic_label": _map_topic_label(rows[0].get("topic_label")) if rows else "Divers",
        "article_count": len(articles),
        "sources": sorted(sources_set),
        "articles": articles,
        "ai_summary": summ_row["summary"] if summ_row else None,
        "model_used": summ_row["model_used"] if summ_row else None,
        "article_count_at_summary": int(summ_row["article_count_at_summary"])
        if summ_row and summ_row.get("article_count_at_summary") is not None
        else None,
        "summary_updated_at": str(summ_row["updated_at"]) if summ_row and summ_row.get("updated_at") else None,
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
