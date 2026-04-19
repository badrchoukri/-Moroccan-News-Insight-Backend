from collections.abc import Generator
from functools import lru_cache
from typing import Annotated

from fastapi import Depends, HTTPException, Header
from mysql.connector import MySQLConnection

from backend_api.config import Settings
from backend_api.repositories.base import mysql_connection
from backend_api.services.auth_service import decode_access_token
from backend_api.repositories import user_repo


@lru_cache
def get_settings() -> Settings:
    return Settings()


def get_mysql(
    settings: Annotated[Settings, Depends(get_settings)],
) -> Generator[MySQLConnection | None, None, None]:
    if settings.data_source == "json":
        yield None
        return
    with mysql_connection(
        settings.db_host,
        settings.db_port,
        settings.db_user,
        settings.db_password,
        settings.db_name,
    ) as conn:
        yield conn


def get_current_user(
    conn: MySQLConnection | None = Depends(get_mysql),
    authorization: str | None = Header(default=None),
) -> dict:
    """Extract and validate the JWT from the Authorization header.

    Returns a dict with at least 'id' and 'email' keys.
    Raises 401 if the token is missing, invalid, or the user doesn't exist.
    """
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing authorization header")

    # Accept "Bearer <token>" format
    parts = authorization.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(status_code=401, detail="Invalid authorization format. Use: Bearer <token>")

    token = parts[1]
    payload = decode_access_token(token)
    if payload is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    user_id = int(payload["sub"])

    if conn is None:
        raise HTTPException(status_code=503, detail="Database unavailable")

    user = user_repo.find_user_by_id(conn, user_id)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")

    return user
