"""Application settings (env-driven). Never commit real API keys — use `.env` locally."""

from pathlib import Path
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    db_host: str = Field(default="localhost", validation_alias="DB_HOST")
    db_port: int = Field(default=3306, validation_alias="DB_PORT")
    db_user: str = Field(default="root", validation_alias="DB_USER")
    db_password: str = Field(default="", validation_alias="DB_PASSWORD")
    db_name: str = Field(default="moroccan_news", validation_alias="DB_NAME")

    cors_origins: str = Field(default="*", validation_alias="CORS_ORIGINS")

    jwt_secret: str = Field(default="change-me-in-production", validation_alias="JWT_SECRET")
    jwt_expiration_hours: int = Field(default=24, validation_alias="JWT_EXPIRATION_HOURS")

    data_source: Literal["mysql", "json"] = Field(
        default="mysql",
        validation_alias="DATA_SOURCE",
    )
    json_data_path: str = Field(
        default="discovery_engine/clusters_output.json",
        validation_alias="JSON_DATA_PATH",
    )

    groq_api_keys: str = Field(default="", validation_alias="GROQ_API_KEYS")
    cerebras_api_keys: str = Field(default="", validation_alias="CEREBRAS_API_KEYS")
    openrouter_api_keys: str = Field(default="", validation_alias="OPENROUTER_API_KEYS")

    def cors_origin_list(self) -> list[str]:
        raw = self.cors_origins.strip()
        if raw == "*":
            return ["*"]
        return [x.strip() for x in raw.split(",") if x.strip()]

    def resolved_json_path(self) -> Path:
        return Path(self.json_data_path).resolve()

    def ai_providers_configured(self) -> dict[str, bool]:
        return {
            "groq": bool(self.groq_api_keys.strip()),
            "cerebras": bool(self.cerebras_api_keys.strip()),
            "openrouter": bool(self.openrouter_api_keys.strip()),
        }
