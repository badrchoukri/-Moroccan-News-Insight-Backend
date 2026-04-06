from collections.abc import Generator
from contextlib import contextmanager
from typing import Any

import mysql.connector
from mysql.connector import MySQLConnection


def connect_mysql(
    host: str,
    port: int,
    user: str,
    password: str,
    database: str,
) -> MySQLConnection:
    return mysql.connector.connect(
        host=host,
        port=port,
        user=user,
        password=password,
        database=database,
        charset="utf8mb4",
        collation="utf8mb4_unicode_ci",
        use_unicode=True,
    )


@contextmanager
def mysql_connection(
    host: str,
    port: int,
    user: str,
    password: str,
    database: str,
) -> Generator[MySQLConnection, None, None]:
    conn = connect_mysql(host, port, user, password, database)
    try:
        yield conn
    finally:
        conn.close()


def ping_mysql(
    host: str,
    port: int,
    user: str,
    password: str,
    database: str,
) -> bool:
    try:
        conn = connect_mysql(host, port, user, password, database)
        cur = conn.cursor()
        cur.execute("SELECT 1")
        cur.fetchone()
        cur.close()
        conn.close()
        return True
    except Exception:
        return False
