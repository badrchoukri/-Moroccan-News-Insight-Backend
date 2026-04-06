"""Run `discovery_engine.scraper.scrape_all` and attach summaries."""

from __future__ import annotations

import sys
from pathlib import Path


def _ensure_discovery_import_path() -> Path:
    root = Path(__file__).resolve().parent.parent.parent
    de = root / "discovery_engine"
    if not de.is_dir():
        raise FileNotFoundError(f"discovery_engine not found at {de}")
    s = str(de)
    if s not in sys.path:
        sys.path.insert(0, s)
    return de


def run_scrape_sync(
    sources: list[str] | None,
    max_articles: int,
    settings,
) -> list[dict]:
    """
    Execute scrape_all (may take minutes). Returns list of
    {title, source, url, published_date, summary, summary_provider}.
    """
    _ensure_discovery_import_path()
    from scraper import scrape_all  # type: ignore  # noqa: WPS433

    articles = scrape_all(sources=sources, skip_urls=None)
    if max_articles > 0:
        articles = articles[:max_articles]

    from backend_api.services.article_summarizer import summarize_article

    rows: list[dict] = []
    for art in articles:
        title = art.get("title") or ""
        text = art.get("text") or ""
        source = art.get("source") or ""
        summary, provider = summarize_article(settings, title, text, source)
        rows.append(
            {
                "title": title,
                "source": source,
                "url": art.get("url") or "",
                "published_date": art.get("published_date") or "",
                "summary": summary,
                "summary_provider": provider,
            }
        )
    return rows
