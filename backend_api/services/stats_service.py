from typing import Any
from mysql.connector import MySQLConnection
from backend_api.config import Settings
from backend_api.repositories.json_store import all_cluster_blocks, load_clusters_json

# Assign a colour per publisher for the UI
_PUBLISHER_COLORS = [
    "#C8543D", "#7A8B5C", "#C9A84C", "#5B8DB8", "#9B6B9E",
    "#5A9B8F", "#D4846A", "#6B8E23", "#8B7355", "#4682B4",
]

def get_dashboard_stats(settings: Settings, conn: MySQLConnection | None) -> dict[str, Any]:
    if settings.data_source == "json":
        data = load_clusters_json(settings.resolved_json_path())
        blocks = all_cluster_blocks(data)
        total_clusters = len(blocks)
        sources_set = set()
        total_articles = 0
        for b in blocks:
            arts = b.get("articles") or []
            total_articles += len(arts)
            for s in (b.get("sources") or []):
                sources_set.add(s)
        return {
            "total_articles": total_articles,
            "total_clusters": total_clusters,
            "total_sources": len(sources_set),
        }

    assert conn is not None
    cursor = conn.cursor(dictionary=True)
    
    cursor.execute("SELECT COUNT(*) as c FROM discovered_articles")
    articles_count = cursor.fetchone()["c"]

    cursor.execute("SELECT COUNT(DISTINCT cluster_id) as c FROM discovered_articles WHERE cluster_id IS NOT NULL")
    clusters_count = cursor.fetchone()["c"]

    cursor.execute("SELECT COUNT(DISTINCT source) as c FROM discovered_articles")
    sources_count = cursor.fetchone()["c"]
    cursor.close()

    return {
        "total_articles": articles_count,
        "total_clusters": clusters_count,
        "total_sources": sources_count,
    }


def get_sidebar_stats(conn: MySQLConnection) -> dict[str, Any]:
    """Fetch all sidebar widget data in a single call."""
    return {
        "publishers": _get_publisher_spotlight(conn),
        "briefing":   _get_daily_briefing(conn),
        "trending":   _get_trending_topics(conn),
        "language":   _get_language_split(conn),
    }


def _get_publisher_spotlight(conn: MySQLConnection) -> list[dict]:
    """Top publishers by article count with their latest headline."""
    cur = conn.cursor(dictionary=True)
    cur.execute("""
        SELECT
            source,
            COUNT(*) AS article_count,
            MAX(scraped_at) AS latest_at,
            SUBSTRING_INDEX(
                GROUP_CONCAT(title ORDER BY scraped_at DESC SEPARATOR '|||'),
                '|||', 1
            ) AS top_headline,
            SUBSTRING_INDEX(
                GROUP_CONCAT(url ORDER BY scraped_at DESC SEPARATOR '|||'),
                '|||', 1
            ) AS top_url
        FROM discovered_articles
        WHERE is_active = 1
          AND cluster_id IS NOT NULL
          AND scraped_at > NOW() - INTERVAL 7 DAY
        GROUP BY source
        ORDER BY article_count DESC
        LIMIT 8
    """)
    rows = cur.fetchall()
    cur.close()

    result = []
    for i, r in enumerate(rows):
        name = r["source"] or "Unknown"
        initials = "".join(w[0].upper() for w in name.split()[:2])
        result.append({
            "publisherId": name.lower().replace(" ", "-"),
            "name": name,
            "initials": initials[:2],
            "color": _PUBLISHER_COLORS[i % len(_PUBLISHER_COLORS)],
            "topHeadline": r["top_headline"] or "",
            "topUrl": r["top_url"] or "",
            "articleCount": int(r["article_count"]),
            "updatedAt": str(r["latest_at"]) if r["latest_at"] else "",
        })
    return result


def _get_daily_briefing(conn: MySQLConnection) -> list[dict]:
    """Latest AI-generated summaries as briefing bullets."""
    cur = conn.cursor(dictionary=True)
    cur.execute("""
        SELECT cs.cluster_id, cs.summary, MAX(da.topic_label) AS topic_label
        FROM cluster_summaries cs
        JOIN discovered_articles da ON da.cluster_id = cs.cluster_id
        WHERE da.is_active = 1
          AND da.scraped_at > NOW() - INTERVAL 7 DAY
        GROUP BY cs.cluster_id, cs.summary
        ORDER BY cs.cluster_id DESC
        LIMIT 5
    """)
    rows = cur.fetchall()
    cur.close()

    result = []
    for r in rows:
        topic = r.get("topic_label") or "Divers"
        topic = _map_topic_simple(topic)
        # Truncate summary to first sentence or 160 chars
        summary = (r["summary"] or "").strip()
        summary = summary[:200] + ("..." if len(summary) > 200 else "")
        result.append({
            "id": r["cluster_id"],
            "clusterId": r["cluster_id"],
            "summary": summary,
            "topic": topic,
        })
    return result


def _get_trending_topics(conn: MySQLConnection) -> list[dict]:
    """Trending clusters by article count in the last 48h."""
    cur = conn.cursor(dictionary=True)
    cur.execute("""
        SELECT topic_label, COUNT(*) AS cnt
        FROM discovered_articles
        WHERE is_active = 1
          AND cluster_id IS NOT NULL
          AND scraped_at > NOW() - INTERVAL 7 DAY
        GROUP BY topic_label
        ORDER BY cnt DESC
        LIMIT 12
    """)
    rows = cur.fetchall()
    cur.close()

    result = []
    seen = set()
    for r in rows:
        label = (r["topic_label"] or "").strip()
        if not label or label in seen:
            continue
        seen.add(label)
        # Trim very long labels
        if len(label) > 30:
            label = label[:30]
        result.append({"label": label, "count": int(r["cnt"])})
    return result[:10]


def _get_language_split(conn: MySQLConnection) -> dict:
    """Estimate language distribution by source name heuristics."""
    cur = conn.cursor(dictionary=True)
    cur.execute("""
        SELECT source, COUNT(*) as cnt
        FROM discovered_articles
        WHERE is_active = 1 AND scraped_at > NOW() - INTERVAL 7 DAY
        GROUP BY source
    """)
    rows = cur.fetchall()
    cur.close()

    arabic_sources = {"hespress ar", "hespress arabic", "al aoula", "2m arabic", "arryada"}
    english_sources = {"hespress en", "morocco world news", "north africa post", "the north africa journal"}

    arabic = french = english = 0
    for r in rows:
        src = (r["source"] or "").lower()
        cnt = int(r["cnt"])
        if any(a in src for a in arabic_sources):
            arabic += cnt
        elif any(e in src for e in english_sources):
            english += cnt
        else:
            french += cnt

    total = arabic + french + english or 1
    return {"arabic": arabic, "french": french, "english": english, "totalArticles": total}


def _map_topic_simple(label: str) -> str:
    label = label.lower()
    if any(k in label for k in ["sport", "football", "match", "botola", "coupe"]):
        return "SPORT"
    if any(k in label for k in ["économie", "finance", "bourse", "investissement", "dirham"]):
        return "ECONOMIE"
    if any(k in label for k in ["politique", "gouvernement", "ministre", "roi", "parlement"]):
        return "POLITIQUE"
    if any(k in label for k in ["monde", "international", "gaza", "guerre"]):
        return "MONDE"
    if any(k in label for k in ["société", "santé", "éducation", "justice"]):
        return "SOCIETE"
    if any(k in label for k in ["tech", "numérique", "intelligence", "ia"]):
        return "TECH"
    return "DIVERS"
