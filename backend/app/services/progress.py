from __future__ import annotations

import re

from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.models import (
    Course,
    CourseBlock,
    CourseEnrollment,
    Material,
    MaterialCompletion,
    PlacementTestResult,
    PracticeAttempt,
    PracticeTask,
    UserBlockProgress,
)
from app.schemas import BlockProgressResponse, CourseProgressResponse, ProgressResponse


def normalize_answer(answer: str) -> str:
    compact = answer.strip().lower().replace("ё", "е")
    compact = re.sub(r"[^\w\s\-/+=().,:]", "", compact)
    compact = re.sub(r"\s+", " ", compact)
    return compact


def get_latest_placement_result(db: Session, user_id: int, course_id: int) -> PlacementTestResult | None:
    return db.scalar(
        select(PlacementTestResult)
        .where(
            PlacementTestResult.user_id == user_id,
            PlacementTestResult.course_id == course_id,
        )
        .order_by(PlacementTestResult.taken_at.desc())
        .limit(1)
    )


def get_focus_blocks(db: Session, user_id: int, course_id: int) -> set[int]:
    latest = get_latest_placement_result(db, user_id, course_id)
    return set(latest.weak_block_ids or []) if latest else set()


def ensure_block_progress(db: Session, user_id: int, block_id: int) -> UserBlockProgress:
    progress = db.scalar(
        select(UserBlockProgress).where(
            UserBlockProgress.user_id == user_id,
            UserBlockProgress.block_id == block_id,
        )
    )
    if progress:
        return progress

    progress = UserBlockProgress(user_id=user_id, block_id=block_id)
    db.add(progress)
    db.flush()
    return progress


def recalculate_block_progress(db: Session, user_id: int, block_id: int) -> UserBlockProgress:
    block = db.get(CourseBlock, block_id)
    progress = ensure_block_progress(db, user_id, block_id)

    material_total = db.scalar(select(func.count(Material.id)).where(Material.block_id == block_id)) or 0
    material_completed = (
        db.scalar(
            select(func.count(MaterialCompletion.id))
            .join(Material, Material.id == MaterialCompletion.material_id)
            .where(Material.block_id == block_id, MaterialCompletion.user_id == user_id)
        )
        or 0
    )

    practice_total = db.scalar(select(func.count(PracticeTask.id)).where(PracticeTask.block_id == block_id)) or 0
    attempt_rows = db.execute(
        select(
            PracticeAttempt.practice_task_id,
            func.max(case((PracticeAttempt.is_correct.is_(True), 1), else_=0)).label("best_result"),
        )
        .join(PracticeTask, PracticeTask.id == PracticeAttempt.practice_task_id)
        .where(PracticeTask.block_id == block_id, PracticeAttempt.user_id == user_id)
        .group_by(PracticeAttempt.practice_task_id)
    ).all()

    practice_solved = len(attempt_rows)
    practice_correct = int(sum(row.best_result for row in attempt_rows))
    theory_progress = round((material_completed / material_total) * 100, 1) if material_total else 0.0
    practice_progress = round((practice_correct / practice_total) * 100, 1) if practice_total else 0.0
    overall = round((theory_progress + practice_progress) / 2, 1)
    focus_blocks = get_focus_blocks(db, user_id, block.course_id)

    progress.theory_progress = theory_progress
    progress.practice_solved = practice_solved
    progress.practice_correct = practice_correct
    progress.overall_progress = overall
    progress.needs_focus = block_id in focus_blocks or (practice_solved > 0 and practice_progress < 50)
    db.flush()
    return progress


def recalculate_course_progress(db: Session, user_id: int, course_id: int) -> None:
    block_ids = db.scalars(select(CourseBlock.id).where(CourseBlock.course_id == course_id)).all()
    for block_id in block_ids:
        recalculate_block_progress(db, user_id, block_id)


def serialize_block_progress(db: Session, progress: UserBlockProgress) -> BlockProgressResponse:
    block = progress.block or db.get(CourseBlock, progress.block_id)
    material_total = db.scalar(select(func.count(Material.id)).where(Material.block_id == progress.block_id)) or 0
    material_completed = (
        db.scalar(
            select(func.count(MaterialCompletion.id))
            .join(Material, Material.id == MaterialCompletion.material_id)
            .where(Material.block_id == progress.block_id, MaterialCompletion.user_id == progress.user_id)
        )
        or 0
    )
    practice_total = db.scalar(select(func.count(PracticeTask.id)).where(PracticeTask.block_id == progress.block_id)) or 0
    practice_progress = round((progress.practice_correct / practice_total) * 100, 1) if practice_total else 0.0

    return BlockProgressResponse(
        block_id=progress.block_id,
        block_title=block.title,
        materials_completed=material_completed,
        materials_total=material_total,
        theory_progress=progress.theory_progress,
        practice_solved=progress.practice_solved,
        practice_correct=progress.practice_correct,
        practice_total=practice_total,
        practice_progress=practice_progress,
        overall_progress=progress.overall_progress,
        needs_focus=progress.needs_focus,
    )


def build_progress_payload(db: Session, user_id: int) -> ProgressResponse:
    enrollments = db.scalars(
        select(CourseEnrollment).where(CourseEnrollment.user_id == user_id).order_by(CourseEnrollment.enrolled_at.desc())
    ).all()

    course_payloads: list[CourseProgressResponse] = []
    for enrollment in enrollments:
        course: Course = enrollment.course
        recalculate_course_progress(db, user_id, course.id)
        records = db.scalars(
            select(UserBlockProgress)
            .join(CourseBlock, CourseBlock.id == UserBlockProgress.block_id)
            .where(UserBlockProgress.user_id == user_id, CourseBlock.course_id == course.id)
            .order_by(CourseBlock.sort_order)
        ).all()
        latest_result = get_latest_placement_result(db, user_id, course.id)
        overall = round(sum(item.overall_progress for item in records) / len(records), 1) if records else 0.0
        course_payloads.append(
            CourseProgressResponse(
                course_id=course.id,
                title=course.title,
                exam_type=course.exam_type,
                subject=course.subject,
                overall_progress=overall,
                placement_test_score=latest_result.score if latest_result else None,
                placement_test_total=latest_result.total_questions if latest_result else None,
                blocks=[serialize_block_progress(db, item) for item in records],
            )
        )

    return ProgressResponse(courses=course_payloads)
