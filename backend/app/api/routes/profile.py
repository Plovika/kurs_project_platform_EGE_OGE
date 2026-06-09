from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.db import get_db
from app.models import User, UserProfile
from app.schemas import ProfileResponse, ProfileUpdateRequest

router = APIRouter(tags=["profile"])


@router.get("/profile", response_model=ProfileResponse)
def get_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> ProfileResponse:
    profile = current_user.profile or UserProfile(user_id=current_user.id, selected_exams=[])
    if not current_user.profile:
        db.add(profile)
        db.commit()
    return ProfileResponse(
        name=current_user.name,
        email=current_user.email,
        selected_exams=profile.selected_exams or [],
        study_goal=profile.study_goal,
    )


@router.patch("/profile", response_model=ProfileResponse)
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileResponse:
    profile = current_user.profile or UserProfile(user_id=current_user.id, selected_exams=[])
    if payload.selected_exams is not None:
        profile.selected_exams = payload.selected_exams
    if payload.study_goal is not None:
        profile.study_goal = payload.study_goal

    db.add(profile)
    db.commit()
    db.refresh(current_user)
    return ProfileResponse(
        name=current_user.name,
        email=current_user.email,
        selected_exams=profile.selected_exams or [],
        study_goal=profile.study_goal,
    )

