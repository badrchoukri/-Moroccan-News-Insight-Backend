from fastapi import APIRouter

from .health import router as health_router
from .clusters import router as clusters_router
from .articles import router as articles_router
from .stats import router as stats_router
from .auth import router as auth_router
from .interactions import router as interactions_router

api_router = APIRouter()

api_router.include_router(health_router)
api_router.include_router(clusters_router)
api_router.include_router(articles_router)
api_router.include_router(stats_router)
api_router.include_router(auth_router)
api_router.include_router(interactions_router)
