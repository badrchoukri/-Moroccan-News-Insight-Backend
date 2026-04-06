"""Article listing from `discovered_articles`."""

from typing import Any

from mysql.connector import MySQLConnection


def count_articles(
    conn: MySQLConnection,
    cluster_id: int | None,
    source: str | None,
) -> int:
    where, params = _filters(cluster_id, source)
    cur = conn.cursor()
    cur.execute(f"SELECT COUNT(*) FROM discovered_articles {where}", params)
    row = cur.fetchone()
    cur.close()
    return int(row[0]) if row else 0


def list_articles_page(
    conn: MySQLConnection,
    cluster_id: int | None,
    source: str | None,
    offset: int,
    limit: int,
) -> list[dict[str, Any]]:
    where, params = _filters(cluster_id, source)
    cur = conn.cursor(dictionary=True)
    cur.execute(
        f"""
        SELECT id, cluster_id, title, source, url, published_date, scraped_at, run_at
        FROM discovered_articles
        {where}
        ORDER BY scraped_at DESC, id DESC
        LIMIT %s OFFSET %s
        """,
        (*params, limit, offset),
    )
    rows = cur.fetchall()
    cur.close()
    return [dict(r) for r in rows]


def _filters(
    cluster_id: int | None,
    source: str | None,
) -> tuple[str, tuple[Any, ...]]:
    parts: list[str] = []
    params: list[Any] = []
    if cluster_id is not None:
        parts.append("cluster_id = %s")
        params.append(cluster_id)
    if source:
        parts.append("source = %s")
        params.append(source)
    if not parts:
        return "", ()
    return "WHERE " + " AND ".join(parts), tuple(params)
