"""Authentication router — register, login, get current user."""

from fastapi import APIRouter, Depends, HTTPException
from mysql.connector import MySQLConnection

from backend_api.dependencies import get_mysql, get_current_user
from backend_api.schemas.auth import RegisterRequest, LoginRequest, TokenResponse, UserInfo
from backend_api.services.auth_service import (
    hash_password,
    verify_password,
    create_access_token,
)
from backend_api.repositories import user_repo

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=TokenResponse, status_code=201)
def register(
    body: RegisterRequest,
    conn: MySQLConnection | None = Depends(get_mysql),
) -> TokenResponse:
    if conn is None:
        raise HTTPException(status_code=503, detail="Database unavailable")

    # Check if user exists
    existing = user_repo.find_user_by_email(conn, body.email)
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")

    hashed = hash_password(body.password)
    user_id = user_repo.create_user(conn, body.email, hashed)
    token = create_access_token(user_id, body.email)

    return TokenResponse(access_token=token)


@router.post("/login", response_model=TokenResponse)
def login(
    body: LoginRequest,
    conn: MySQLConnection | None = Depends(get_mysql),
) -> TokenResponse:
    if conn is None:
        raise HTTPException(status_code=503, detail="Database unavailable")

    user = user_repo.find_user_by_email(conn, body.email)
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token(user["id"], user["email"])
    return TokenResponse(access_token=token)


@router.get("/me", response_model=UserInfo)
def get_me(user: dict = Depends(get_current_user)) -> UserInfo:
    """Get profile of current authenticated user (for mobile session restore)."""
    return UserInfo(id=user["id"], email=user["email"])
