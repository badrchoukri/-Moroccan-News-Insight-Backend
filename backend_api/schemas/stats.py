from pydantic import BaseModel

class StatsResponse(BaseModel):
    total_articles: int
    total_clusters: int
    total_sources: int
