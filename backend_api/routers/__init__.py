from fastapi import APIRouter

from .health import router as health_router
from .scrape import router as scrape_router
from .clusters import router as clusters_router
from .articles import router as articles_router
from .summaries import router as summaries_router
from .admin import router as admin_router
from .stats import router as stats_router
from .auth import router as auth_router
from .interactions import router as interactions_router
from .recommendations import router as recommendations_router

api_router = APIRouter()

api_router.include_router(health_router)
api_router.include_router(scrape_router)
api_router.include_router(recommendations_router)
api_router.include_router(clusters_router)
api_router.include_router(articles_router)
api_router.include_router(summaries_router)
api_router.include_router(admin_router)
api_router.include_router(stats_router)
api_router.include_router(auth_router)
api_router.include_router(interactions_router)
