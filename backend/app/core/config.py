from pathlib import Path

from pydantic import AliasChoices, Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "HappyEx API"
    api_prefix: str = "/api"
    secret_key: str = "change-me"
    access_token_expire_minutes: int = 120
    database_url: str = "postgresql+psycopg://postgres:Asdqer9876543_@localhost:5432/platform_ege_v2"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    gigachat_auth_key: str | None = Field(
        default=None,
        validation_alias=AliasChoices("GIGACHAT_AUTH_KEY", "GIGACHAT_CREDENTIALS"),
    )
    gigachat_scope: str = "GIGACHAT_API_PERS"
    gigachat_model: str | None = "GigaChat-2-Pro"
    gigachat_verify_ssl: bool = True
    gigachat_ca_bundle_file: str | None = None
    gigachat_base_url: str | None = None
    gigachat_auth_url: str | None = None
    gigachat_ignore_env_proxy: bool = True
    gigachat_history_limit: int = 6
    gigachat_system_prompt_file: str = "app/prompts/tutor_system_prompt.txt"

    @field_validator(
        "gigachat_auth_key",
        "gigachat_model",
        "gigachat_ca_bundle_file",
        "gigachat_base_url",
        "gigachat_auth_url",
        mode="before",
    )
    @classmethod
    def empty_strings_to_none(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @property
    def system_prompt_path(self) -> Path:
        candidate = Path(self.gigachat_system_prompt_file)
        if candidate.is_absolute():
            return candidate
        return Path(__file__).resolve().parents[2] / candidate

    @property
    def cors_origin_list(self) -> list[str]:
        return [item.strip() for item in self.cors_origins.split(",") if item.strip()]


settings = Settings()
