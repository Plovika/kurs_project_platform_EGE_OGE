from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.db import get_db
from app.models import CourseEnrollment, PracticeAttempt, PracticeTask, User
from app.schemas import PracticeCheckRequest, PracticeCheckResponse
from app.services.progress import normalize_answer, recalculate_block_progress, serialize_block_progress

router = APIRouter(prefix="/practice", tags=["practice"])


@router.post("/check", response_model=PracticeCheckResponse)
def check_practice(
    payload: PracticeCheckRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PracticeCheckResponse:
    task = db.get(PracticeTask, payload.practice_id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Задание не найдено")

    enrollment = db.scalar(
        select(CourseEnrollment).where(
            CourseEnrollment.user_id == current_user.id,
            CourseEnrollment.course_id == task.block.course_id,
        )
    )
    if not enrollment:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Сначала добавьте курс в личный кабинет")

    is_correct = normalize_answer(payload.user_answer) == normalize_answer(task.correct_answer)
    attempt = PracticeAttempt(
        user_id=current_user.id,
        practice_task_id=task.id,
        user_answer=payload.user_answer.strip(),
        is_correct=is_correct,
    )
    db.add(attempt)
    db.flush()
    progress = recalculate_block_progress(db, current_user.id, task.block_id)
    db.commit()
    db.refresh(progress)

    return PracticeCheckResponse(
        is_correct=is_correct,
        correct_answer=task.correct_answer,
        explanation=task.explanation,
        block_progress=serialize_block_progress(db, progress),
    )

