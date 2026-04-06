from pydantic import BaseModel, Field


class ScrapeRunRequest(BaseModel):
    sources: list[str] | None = Field(
        default=None,
        description='Subset of: "hespress", "challenge", "aujourdhui", "le360". Omit for all.',
    )
    max_articles: int = Field(
        default=40,
        ge=1,
        le=300,
        description="Cap rows after scrape (scraping itself still pulls full source batches; we trim for UI).",
    )


class ScrapedArticleOut(BaseModel):
    title: str
    source: str
    url: str
    published_date: str = ""
    summary: str
    summary_provider: str = ""


class ScrapeRunResponse(BaseModel):
    ok: bool = True
    count: int
    message: str = ""
    articles: list[ScrapedArticleOut]
