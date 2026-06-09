import os

from app.models import AIChat
from app.core.config import settings
from app.services.ai_service import _build_messages, _proxy_env_guard


def test_proxy_env_guard_temporarily_clears_proxy_vars(monkeypatch):
    monkeypatch.setattr(settings, "gigachat_ignore_env_proxy", True)
    monkeypatch.setenv("HTTPS_PROXY", "http://127.0.0.1:9")
    monkeypatch.setenv("HTTP_PROXY", "http://127.0.0.1:9")

    with _proxy_env_guard():
        assert os.environ.get("HTTPS_PROXY") is None
        assert os.environ.get("HTTP_PROXY") is None

    assert os.environ.get("HTTPS_PROXY") == "http://127.0.0.1:9"
    assert os.environ.get("HTTP_PROXY") == "http://127.0.0.1:9"


def test_proxy_env_guard_keeps_proxy_vars_when_disabled(monkeypatch):
    monkeypatch.setattr(settings, "gigachat_ignore_env_proxy", False)
    monkeypatch.setenv("HTTPS_PROXY", "http://127.0.0.1:9")

    with _proxy_env_guard():
        assert os.environ.get("HTTPS_PROXY") == "http://127.0.0.1:9"


def test_build_messages_keeps_single_system_message_first():
    history = [
        AIChat(user_message="Первый вопрос", assistant_message="Первый ответ"),
    ]

    messages = _build_messages(
        system_prompt="Ты тьютор.",
        context_parts=["Курс: Русский язык ЕГЭ", "Текущий блок: Пунктуация"],
        history=history,
        message="Объясни правило",
    )

    assert len(messages) == 4
    assert messages[0].role == "system"
    assert "Контекст текущего диалога:" in messages[0].content
    assert messages[1].role == "user"
    assert messages[2].role == "assistant"
    assert messages[3].role == "user"
