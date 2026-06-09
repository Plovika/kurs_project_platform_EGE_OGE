from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.db import get_db
from app.models import AIChat, User
from app.schemas import AIHistoryItem, AITurnRequest
from app.services.ai_service import GigaChatConfigurationError, generate_tutor_reply

router = APIRouter(prefix="/ai", tags=["ai"])


@router.get("/history", response_model=list[AIHistoryItem])
def get_ai_history(
    course_id: int | None = Query(default=None),
    block_id: int | None = Query(default=None),
    material_id: int | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AIHistoryItem]:
    query = select(AIChat).where(AIChat.user_id == current_user.id).order_by(AIChat.created_at.asc())
    if course_id is not None:
        query = query.where(AIChat.course_id == course_id)
    if block_id is not None:
        query = query.where(AIChat.block_id == block_id)
    if material_id is not None:
        query = query.where(AIChat.material_id == material_id)
    return [AIHistoryItem.model_validate(item) for item in db.scalars(query).all()]


@router.post("/ask", response_model=AIHistoryItem)
def ask_ai(
    payload: AITurnRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AIHistoryItem:
    try:
        reply = generate_tutor_reply(
            db=db,
            user_id=current_user.id,
            message=payload.message,
            course_id=payload.course_id,
            block_id=payload.block_id,
            material_id=payload.material_id,
        )
    except GigaChatConfigurationError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc))

    chat = AIChat(
        user_id=current_user.id,
        course_id=payload.course_id,
        block_id=payload.block_id,
        material_id=payload.material_id,
        user_message=payload.message,
        assistant_message=reply,
    )
    db.add(chat)
    db.commit()
    db.refresh(chat)
    return AIHistoryItem.model_validate(chat)

