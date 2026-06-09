from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user
from app.core.db import get_db
from app.models import (
    Course,
    CourseEnrollment,
    Material,
    MaterialCompletion,
    PlacementTestQuestion,
    PlacementTestResult,
    PracticeTask,
    User,
)
from app.schemas import (
    CourseCardResponse,
    CourseDetailResponse,
    EnrollmentResponse,
    MaterialBlockResponse,
    MaterialCompleteResponse,
    MaterialResponse,
    PlacementCheckRequest,
    PlacementCheckResponse,
    PlacementQuestionResponse,
    PracticeBlockResponse,
    PracticeTaskResponse,
)
from app.services.progress import normalize_answer, recalculate_block_progress, recalculate_course_progress, serialize_block_progress

router = APIRouter(prefix="/courses", tags=["courses"])


def _get_course_or_404(db: Session, course_id: int) -> Course:
    course = db.scalar(select(Course).where(Course.id == course_id).options(selectinload(Course.blocks)))
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Курс не найден")
    return course


def _ensure_enrolled(db: Session, user_id: int, course_id: int) -> None:
    enrollment = db.scalar(
        select(CourseEnrollment).where(
            CourseEnrollment.user_id == user_id,
            CourseEnrollment.course_id == course_id,
        )
    )
    if not enrollment:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Сначала добавьте курс в личный кабинет")


@router.get("", response_model=list[CourseCardResponse])
def list_courses(db: Session = Depends(get_db)) -> list[CourseCardResponse]:
    courses = db.scalars(select(Course).order_by(Course.is_popular.desc(), Course.id.asc())).all()
    return [CourseCardResponse.model_validate(course) for course in courses]


@router.get("/{course_id}", response_model=CourseDetailResponse)
def course_detail(course_id: int, db: Session = Depends(get_db)) -> CourseDetailResponse:
    course = _get_course_or_404(db, course_id)
    return CourseDetailResponse(
        **CourseCardResponse.model_validate(course).model_dump(),
        blocks=[
            {
                "id": block.id,
                "title": block.title,
                "description": block.description,
                "estimated_time": block.estimated_time,
                "sort_order": block.sort_order,
            }
            for block in course.blocks
        ],
    )


@router.post("/{course_id}/enroll", response_model=EnrollmentResponse)
def enroll_course(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EnrollmentResponse:
    _get_course_or_404(db, course_id)
    enrollment = db.scalar(
        select(CourseEnrollment).where(
            CourseEnrollment.user_id == current_user.id,
            CourseEnrollment.course_id == course_id,
        )
    )
    if enrollment:
        return EnrollmentResponse(status="ok", message="Курс уже добавлен в личный кабинет", course_id=course_id)

    enrollment = CourseEnrollment(user_id=current_user.id, course_id=course_id)
    db.add(enrollment)
    db.flush()
    recalculate_course_progress(db, current_user.id, course_id)
    db.commit()
    return EnrollmentResponse(status="ok", message="Курс добавлен в личный кабинет", course_id=course_id)


@router.get("/{course_id}/materials", response_model=list[MaterialBlockResponse])
def get_materials(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[MaterialBlockResponse]:
    course = _get_course_or_404(db, course_id)
    _ensure_enrolled(db, current_user.id, course_id)
    completed_ids = set(
        db.scalars(
            select(MaterialCompletion.material_id)
            .join(Material, Material.id == MaterialCompletion.material_id)
            .where(MaterialCompletion.user_id == current_user.id, Material.block_id.in_([block.id for block in course.blocks]))
        ).all()
    )

    return [
        MaterialBlockResponse(
            block_id=block.id,
            block_title=block.title,
            materials=[
                MaterialResponse(
                    id=material.id,
                    title=material.title,
                    summary=material.summary,
                    content=material.content,
                    file_url=material.file_url,
                    sort_order=material.sort_order,
                    is_completed=material.id in completed_ids,
                )
                for material in block.materials
            ],
        )
        for block in course.blocks
    ]


@router.post("/materials/{material_id}/complete", response_model=MaterialCompleteResponse)
def complete_material(
    material_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MaterialCompleteResponse:
    material = db.get(Material, material_id)
    if not material:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Материал не найден")

    _ensure_enrolled(db, current_user.id, material.block.course_id)
    completion = db.scalar(
        select(MaterialCompletion).where(
            MaterialCompletion.user_id == current_user.id,
            MaterialCompletion.material_id == material.id,
        )
    )
    if not completion:
        db.add(MaterialCompletion(user_id=current_user.id, material_id=material.id))
        db.flush()

    progress = recalculate_block_progress(db, current_user.id, material.block_id)
    db.commit()
    db.refresh(progress)
    return MaterialCompleteResponse(
        status="ok",
        message="Материал отмечен как изученный",
        block_progress=serialize_block_progress(db, progress),
    )


@router.get("/{course_id}/practice", response_model=list[PracticeBlockResponse])
def get_practice(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[PracticeBlockResponse]:
    course = _get_course_or_404(db, course_id)
    _ensure_enrolled(db, current_user.id, course_id)
    return [
        PracticeBlockResponse(
            block_id=block.id,
            block_title=block.title,
            tasks=[
                PracticeTaskResponse(
                    id=task.id,
                    prompt=task.prompt,
                    hint=task.hint,
                    sort_order=task.sort_order,
                )
                for task in block.practice_tasks
            ],
        )
        for block in course.blocks
    ]


@router.get("/{course_id}/placement-test", response_model=list[PlacementQuestionResponse])
def get_placement_test(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[PlacementQuestionResponse]:
    _get_course_or_404(db, course_id)
    _ensure_enrolled(db, current_user.id, course_id)
    questions = db.scalars(
        select(PlacementTestQuestion)
        .where(PlacementTestQuestion.course_id == course_id)
        .order_by(PlacementTestQuestion.sort_order.asc(), PlacementTestQuestion.id.asc())
    ).all()
    return [PlacementQuestionResponse.model_validate(question) for question in questions]


@router.post("/{course_id}/placement-test/check", response_model=PlacementCheckResponse)
def check_placement_test(
    course_id: int,
    payload: PlacementCheckRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PlacementCheckResponse:
    course = _get_course_or_404(db, course_id)
    _ensure_enrolled(db, current_user.id, course_id)
    questions = {
        question.id: question
        for question in db.scalars(select(PlacementTestQuestion).where(PlacementTestQuestion.course_id == course_id)).all()
    }
    weak_block_ids: list[int] = []
    score = 0

    for answer in payload.answers:
        question = questions.get(answer.question_id)
        if not question:
            continue
        if normalize_answer(answer.answer) == normalize_answer(question.correct_answer):
            score += 1
        else:
            weak_block_ids.append(question.block_id)

    weak_block_ids = list(dict.fromkeys(weak_block_ids))
    result = PlacementTestResult(
        user_id=current_user.id,
        course_id=course.id,
        score=score,
        total_questions=len(questions),
        weak_block_ids=weak_block_ids,
    )
    db.add(result)
    db.flush()
    recalculate_course_progress(db, current_user.id, course.id)
    db.commit()

    weak_titles = [block.title for block in course.blocks if block.id in weak_block_ids]
    return PlacementCheckResponse(
        score=score,
        total_questions=len(questions),
        weak_block_ids=weak_block_ids,
        weak_block_titles=weak_titles,
    )
