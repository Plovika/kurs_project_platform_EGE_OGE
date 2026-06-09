from __future__ import annotations

import os
from contextlib import contextmanager
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import AIChat, Course, CourseBlock, Material

PROXY_ENV_KEYS = (
    "HTTP_PROXY",
    "HTTPS_PROXY",
    "ALL_PROXY",
    "NO_PROXY",
    "http_proxy",
    "https_proxy",
    "all_proxy",
    "no_proxy",
)


class GigaChatConfigurationError(RuntimeError):
    pass


def _load_system_prompt() -> str:
    path: Path = settings.system_prompt_path
    if path.exists():
        return path.read_text(encoding="utf-8")
    return (
        "Ты — AI-тьютор по подготовке к ЕГЭ и ОГЭ. "
        "Помогай ученику спокойно, понятно и пошагово на русском языке. "
        "Форматируй ответы в Markdown, а математические формулы записывай в LaTeX через $...$ и $$...$$."
    )


def _build_context_parts(
    db: Session,
    course_id: int | None = None,
    block_id: int | None = None,
    material_id: int | None = None,
) -> list[str]:
    context_parts: list[str] = []

    if course_id is not None:
        course = db.get(Course, course_id)
        if course:
            context_parts.append(f"Курс: {course.title}")
            context_parts.append(f"Предмет: {course.subject}, экзамен: {course.exam_type}")

    if block_id is not None:
        block = db.get(CourseBlock, block_id)
        if block:
            context_parts.append(f"Текущий блок: {block.title}")
            context_parts.append(f"Описание блока: {block.description}")

    if material_id is not None:
        material = db.get(Material, material_id)
        if material:
            context_parts.append(f"Текущий материал: {material.title}")
            context_parts.append(f"Краткая выжимка: {material.summary}")
            context_parts.append(f"Содержимое: {material.content[:1800]}")

    return context_parts


def _load_history(
    db: Session,
    user_id: int,
    course_id: int | None = None,
    block_id: int | None = None,
    material_id: int | None = None,
) -> list[AIChat]:
    history_query = select(AIChat).where(AIChat.user_id == user_id)
    if course_id is not None:
        history_query = history_query.where(AIChat.course_id == course_id)
    if block_id is not None:
        history_query = history_query.where(AIChat.block_id == block_id)
    if material_id is not None:
        history_query = history_query.where(AIChat.material_id == material_id)

    history_query = history_query.order_by(AIChat.created_at.desc()).limit(settings.gigachat_history_limit)
    return list(reversed(db.scalars(history_query).all()))


@contextmanager
def _proxy_env_guard() -> None:
    if not settings.gigachat_ignore_env_proxy:
        yield
        return

    backup = {key: os.environ.get(key) for key in PROXY_ENV_KEYS}
    try:
        for key in PROXY_ENV_KEYS:
            os.environ.pop(key, None)
        yield
    finally:
        for key, value in backup.items():
            if value is None:
                os.environ.pop(key, None)
            else:
                os.environ[key] = value


def _build_messages(
    *,
    system_prompt: str,
    context_parts: list[str],
    history: list[AIChat],
    message: str,
):
    from gigachat.models import Messages, MessagesRole

    system_parts = [system_prompt]
    if context_parts:
        system_parts.append("Контекст текущего диалога:\n" + "\n".join(context_parts))

    messages = [Messages(role=MessagesRole.SYSTEM, content="\n\n".join(system_parts))]
    for item in history:
        messages.append(Messages(role=MessagesRole.USER, content=item.user_message))
        messages.append(Messages(role=MessagesRole.ASSISTANT, content=item.assistant_message))
    messages.append(Messages(role=MessagesRole.USER, content=message))
    return messages


def generate_tutor_reply(
    db: Session,
    user_id: int,
    message: str,
    course_id: int | None = None,
    block_id: int | None = None,
    material_id: int | None = None,
) -> str:
    if not settings.gigachat_auth_key:
        raise GigaChatConfigurationError(
            "GigaChat не настроен. Заполните GIGACHAT_AUTH_KEY в backend/.env и при необходимости укажите сертификат Минцифры."
        )

    try:
        from gigachat import GigaChat
        from gigachat.models import Chat
    except ImportError as exc:
        raise GigaChatConfigurationError("Пакет gigachat не установлен в backend-окружении.") from exc

    normalized_message = message.strip()
    context_parts = _build_context_parts(
        db=db,
        course_id=course_id,
        block_id=block_id,
        material_id=material_id,
    )
    history = _load_history(
        db=db,
        user_id=user_id,
        course_id=course_id,
        block_id=block_id,
        material_id=material_id,
    )

    messages = _build_messages(
        system_prompt=_load_system_prompt(),
        context_parts=context_parts,
        history=history,
        message=normalized_message,
    )
    payload = Chat(messages=messages)

    giga_kwargs = {
        "credentials": settings.gigachat_auth_key,
        "scope": settings.gigachat_scope,
        "verify_ssl_certs": settings.gigachat_verify_ssl,
        "timeout": 60,
    }
    if settings.gigachat_model:
        giga_kwargs["model"] = settings.gigachat_model
    if settings.gigachat_ca_bundle_file:
        giga_kwargs["ca_bundle_file"] = settings.gigachat_ca_bundle_file
    if settings.gigachat_base_url:
        giga_kwargs["base_url"] = settings.gigachat_base_url
    if settings.gigachat_auth_url:
        giga_kwargs["auth_url"] = settings.gigachat_auth_url

    try:
        with _proxy_env_guard():
            with GigaChat(**giga_kwargs) as giga:
                response = giga.chat(payload)
        content = response.choices[0].message.content if response.choices else ""
        if not content:
            raise RuntimeError("GigaChat вернул пустой ответ.")
        return content
    except Exception as exc:  # pragma: no cover - depends on remote provider
        raise RuntimeError(
            "Не удалось получить ответ от GigaChat. Проверьте Authorization key, сертификаты Минцифры и сетевое подключение."
        ) from exc
