from typing import Any
from mysql.connector import MySQLConnection
from backend_api.config import Settings
from backend_api.repositories.json_store import all_cluster_blocks, load_clusters_json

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
