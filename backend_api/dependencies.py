from collections.abc import Generator
from functools import lru_cache
from typing import Annotated

from fastapi import Depends
from mysql.connector import MySQLConnection

from backend_api.config import Settings
from backend_api.repositories.base import mysql_connection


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
