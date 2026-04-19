"""JWT authentication service.

Handles password hashing, JWT token creation/verification.
Uses HS256 with a configurable secret key from Settings.
"""

from datetime import datetime, timedelta, timezone

import jwt
import bcrypt

# Module-level cache for settings (loaded once on first use)
_settings = None


def _get_jwt_config() -> tuple[str, int]:
    """Get JWT secret and expiration from Settings (lazy-loaded)."""
    global _settings
    if _settings is None:
        from backend_api.dependencies import get_settings
        _settings = get_settings()
    return _settings.jwt_secret, _settings.jwt_expiration_hours


# ── Password helpers ──────────────────────────────────────────────────────────

def hash_password(plain: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(plain.encode('utf-8'), salt)
    return hashed.decode('utf-8')


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode('utf-8'), hashed.encode('utf-8'))
    except ValueError:
        return False


# ── JWT helpers ───────────────────────────────────────────────────────────────

JWT_ALGORITHM = "HS256"


def create_access_token(user_id: int, email: str) -> str:
    secret, exp_hours = _get_jwt_config()
    payload = {
        "sub": str(user_id),
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=exp_hours),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, secret, algorithm=JWT_ALGORITHM)


def decode_access_token(token: str) -> dict | None:
    """Decode and validate a JWT. Returns the payload dict or None on failure."""
    secret, _ = _get_jwt_config()
    try:
        payload = jwt.decode(token, secret, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None
