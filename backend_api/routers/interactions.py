"""Interaction tracking router — click, read, tracking reset."""

import logging

from fastapi import APIRouter, Depends, HTTPException
from mysql.connector import MySQLConnection

from backend_api.dependencies import get_mysql, get_current_user
from backend_api.schemas.interaction import ClickRequest, ReadRequest, VisibilityRequest
from backend_api.repositories import interaction_repo

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/interactions", tags=["interactions"])


@router.post("/click", status_code=201)
def record_click(
    body: ClickRequest,
    conn: MySQLConnection | None = Depends(get_mysql),
    user: dict = Depends(get_current_user),
) -> dict:
    if conn is None:
        raise HTTPException(status_code=503, detail="Database unavailable")

    inserted = interaction_repo.insert_click(
        conn,
        user_id=user["id"],
        cluster_id=body.cluster_id,
        event_type=body.event_type.value,
    )

    return {
        "status": "created" if inserted else "deduplicated",
        "cluster_id": body.cluster_id,
        "event_type": body.event_type.value,
    }


@router.post("/read", status_code=201)
def record_read(
    body: ReadRequest,
    conn: MySQLConnection | None = Depends(get_mysql),
    user: dict = Depends(get_current_user),
) -> dict:
    if conn is None:
        raise HTTPException(status_code=503, detail="Database unavailable")

    inserted = interaction_repo.insert_read(
        conn,
        user_id=user["id"],
        cluster_id=body.cluster_id,
        dwell_time=body.dwell_time,
    )

    return {
        "status": "created" if inserted else "deduplicated",
        "cluster_id": body.cluster_id,
        "dwell_time_clamped": min(body.dwell_time, 120),
    }


@router.post("/visibility", status_code=200)
def record_visibility(
    body: VisibilityRequest,
    conn: MySQLConnection | None = Depends(get_mysql),
    user: dict = Depends(get_current_user),
) -> dict:
    if conn is None:
        raise HTTPException(status_code=503, detail="Database unavailable")

    affected = interaction_repo.update_visibility(
        conn,
        user_id=user["id"],
        max_scroll_index=body.max_scroll_index,
    )

    return {
        "status": "updated",
        "affected_rows": affected,
        "max_scroll_index": body.max_scroll_index,
    }
