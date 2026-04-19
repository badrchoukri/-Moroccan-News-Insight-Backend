"""Repository for users table and user_interactions table.

Handles:
- User CRUD (register, find by email/id)
- Table creation (users + user_interactions with indexes)
"""

from typing import Any

from mysql.connector import MySQLConnection


# ── Table DDL ─────────────────────────────────────────────────────────────────

_CREATE_USERS = """
CREATE TABLE IF NOT EXISTS users (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    email         VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
"""

_CREATE_INTERACTIONS = """
CREATE TABLE IF NOT EXISTS user_interactions (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    user_id     INT NOT NULL,
    cluster_id  INT NOT NULL,
    event_type  ENUM('click', 'read_summary', 'visit_source', 'like', 'dislike') NOT NULL,
    dwell_time  INT DEFAULT 0 COMMENT 'seconds, clamped to 120 at ingestion',
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_created (user_id, created_at),
    INDEX idx_user_cluster_event (user_id, cluster_id, event_type),
    INDEX idx_cluster_created (cluster_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
"""

_CREATE_RECOMMENDATION_LOGS = """
CREATE TABLE IF NOT EXISTS recommendation_logs (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    user_id        INT NOT NULL,
    cluster_id     INT NOT NULL,
    config_version VARCHAR(50) DEFAULT 'v1',
    model_version  VARCHAR(50) DEFAULT 'v1',
    rank_position  INT NOT NULL,
    final_score    FLOAT NOT NULL,
    was_visible    BOOLEAN DEFAULT FALSE,
    was_interacted BOOLEAN DEFAULT FALSE,
    recommended_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_log_lookup (user_id, cluster_id, recommended_at),
    INDEX idx_log_cleanup (recommended_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
"""


def ensure_tables(conn: MySQLConnection) -> None:
    """Create users, user_interactions, and recommendation_logs tables if they don't exist."""
    cur = conn.cursor()
    cur.execute(_CREATE_USERS)
    cur.execute(_CREATE_INTERACTIONS)
    cur.execute(_CREATE_RECOMMENDATION_LOGS)
    conn.commit()
    cur.close()


# ── User CRUD ─────────────────────────────────────────────────────────────────

def create_user(conn: MySQLConnection, email: str, password_hash: str) -> int:
    """Insert a new user. Returns the new user ID."""
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO users (email, password_hash) VALUES (%s, %s)",
        (email, password_hash),
    )
    conn.commit()
    user_id = cur.lastrowid
    cur.close()
    return user_id


def find_user_by_email(conn: MySQLConnection, email: str) -> dict[str, Any] | None:
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT id, email, password_hash FROM users WHERE email = %s", (email,))
    row = cur.fetchone()
    cur.close()
    return dict(row) if row else None


def find_user_by_id(conn: MySQLConnection, user_id: int) -> dict[str, Any] | None:
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT id, email FROM users WHERE id = %s", (user_id,))
    row = cur.fetchone()
    cur.close()
    return dict(row) if row else None
