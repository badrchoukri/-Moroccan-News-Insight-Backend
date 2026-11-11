"""Backfill missing discovered_articles.image_url values.

Usage:
  python -m backend_api.scripts.backfill_image_urls --max-rows 300
"""

from __future__ import annotations

import argparse
import html
import os
import re
from urllib.parse import urljoin

import httpx
from dotenv import load_dotenv
from mysql.connector import connect


META_PATTERNS = [
    r"<meta[^>]+property=[\"']og:image[\"'][^>]+content=[\"']([^\"']+)[\"']",
    r"<meta[^>]+content=[\"']([^\"']+)[\"'][^>]+property=[\"']og:image[\"']",
    r"<meta[^>]+name=[\"']twitter:image(?::src)?[\"'][^>]+content=[\"']([^\"']+)[\"']",
    r"<meta[^>]+content=[\"']([^\"']+)[\"'][^>]+name=[\"']twitter:image(?::src)?[\"']",
    r"<meta[^>]+itemprop=[\"']image[\"'][^>]+content=[\"']([^\"']+)[\"']",
    r"<link[^>]+rel=[\"']image_src[\"'][^>]+href=[\"']([^\"']+)[\"']",
]


def _extract_image_url(page_html: str, article_url: str) -> str | None:
    for pattern in META_PATTERNS:
        match = re.search(pattern, page_html, flags=re.IGNORECASE)
        if not match:
            continue

        candidate = html.unescape(match.group(1).strip())
        if not candidate:
            continue
        if candidate.startswith("data:"):
            continue

        absolute = urljoin(article_url, candidate)
        if absolute.startswith("http://") or absolute.startswith("https://"):
            return absolute
    return None


def run(max_rows: int, timeout_seconds: float) -> None:
    load_dotenv()
    conn = connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "moroccan_news"),
    )

    select_cur = conn.cursor(dictionary=True)
    select_cur.execute(
        """
        SELECT id, url
        FROM discovered_articles
        WHERE url IS NOT NULL
          AND url != ''
          AND (image_url IS NULL OR image_url = '')
        ORDER BY id DESC
        LIMIT %s
        """,
        (max_rows,),
    )
    rows = select_cur.fetchall()
    select_cur.close()

    if not rows:
        print("No rows to backfill.")
        conn.close()
        return

    print(f"Rows to process: {len(rows)}")

    updated = 0
    failed = 0

    with httpx.Client(
        timeout=timeout_seconds,
        follow_redirects=True,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/124.0.0.0 Safari/537.36"
            )
        },
    ) as client:
        update_cur = conn.cursor()
        for index, row in enumerate(rows, start=1):
            article_id = int(row["id"])
            article_url = (row.get("url") or "").strip()

            if not article_url:
                failed += 1
                continue

            try:
                response = client.get(article_url)
                if response.status_code >= 400:
                    failed += 1
                    continue

                image_url = _extract_image_url(response.text, article_url)
                if not image_url:
                    failed += 1
                    continue

                update_cur.execute(
                    "UPDATE discovered_articles SET image_url = %s WHERE id = %s",
                    (image_url, article_id),
                )
                updated += 1
            except Exception:
                failed += 1

            if index % 25 == 0:
                conn.commit()
                print(f"Processed {index}/{len(rows)} | updated={updated} failed={failed}")

        conn.commit()
        update_cur.close()

    print(f"Done. updated={updated} failed={failed} total={len(rows)}")
    conn.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Backfill missing image_url values")
    parser.add_argument(
        "--max-rows",
        type=int,
        default=300,
        help="Maximum number of missing rows to process in one run",
    )
    parser.add_argument(
        "--timeout-seconds",
        type=float,
        default=12.0,
        help="HTTP timeout per article page request",
    )
    args = parser.parse_args()
    run(max_rows=args.max_rows, timeout_seconds=args.timeout_seconds)


if __name__ == "__main__":
    main()
