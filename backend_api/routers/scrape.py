import asyncio

from fastapi import APIRouter, Depends, HTTPException

from backend_api.config import Settings
from backend_api.dependencies import get_settings
from backend_api.schemas.scrape import ScrapeRunRequest, ScrapeRunResponse, ScrapedArticleOut
from backend_api.services.scrape_runner import run_scrape_sync

_VALID = frozenset({"hespress", "challenge", "aujourdhui", "le360"})
_run_lock = asyncio.Lock()

router = APIRouter(prefix="/scrape", tags=["scrape"])


@router.post("/run", response_model=ScrapeRunResponse)
async def run_scraper(payload: ScrapeRunRequest, settings: Settings = Depends(get_settings)) -> ScrapeRunResponse:
    sources = payload.sources
    if sources:
        bad = [s for s in sources if s not in _VALID]
        if bad:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid source keys: {bad}. Allowed: {sorted(_VALID)}",
            )

    async with _run_lock:
        try:
            rows = await asyncio.to_thread(
                run_scrape_sync,
                sources,
                payload.max_articles,
                settings,
            )
        except FileNotFoundError as e:
            raise HTTPException(status_code=500, detail=str(e)) from e
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Scrape failed: {e!s}") from e

    return ScrapeRunResponse(
        count=len(rows),
        message="Groq summaries when GROQ_API_KEYS is set; otherwise extractive fallback.",
        articles=[ScrapedArticleOut(**r) for r in rows],
    )
