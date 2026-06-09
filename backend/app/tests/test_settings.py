from app.core.config import Settings


def test_settings_accept_gigachat_auth_key_alias(monkeypatch):
    monkeypatch.setenv("GIGACHAT_AUTH_KEY", "new-key")
    monkeypatch.delenv("GIGACHAT_CREDENTIALS", raising=False)

    settings = Settings()

    assert settings.gigachat_auth_key == "new-key"


def test_settings_fallback_to_legacy_gigachat_credentials(monkeypatch):
    monkeypatch.delenv("GIGACHAT_AUTH_KEY", raising=False)
    monkeypatch.setenv("GIGACHAT_CREDENTIALS", "legacy-key")

    settings = Settings()

    assert settings.gigachat_auth_key == "legacy-key"
