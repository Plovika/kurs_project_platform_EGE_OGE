from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.db import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now, nullable=False)

    profile: Mapped["UserProfile"] = relationship(back_populates="user", uselist=False, cascade="all, delete-orphan")
    enrollments: Mapped[list["CourseEnrollment"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    practice_attempts: Mapped[list["PracticeAttempt"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    material_completions: Mapped[list["MaterialCompletion"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    placement_results: Mapped[list["PlacementTestResult"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    ai_chats: Mapped[list["AIChat"]] = relationship(back_populates="user", cascade="all, delete-orphan")


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    selected_exams: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    study_goal: Mapped[str | None] = mapped_column(String(255), nullable=True)

    user: Mapped["User"] = relationship(back_populates="profile")


class Course(Base):
    __tablename__ = "courses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    subject: Mapped[str] = mapped_column(String(120), nullable=False)
    exam_type: Mapped[str] = mapped_column(String(20), nullable=False)
    tagline: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    outcomes: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    accent_color: Mapped[str] = mapped_column(String(40), nullable=False, default="#4f46e5")
    hero_label: Mapped[str] = mapped_column(String(100), nullable=False, default="Бесплатный курс")
    is_popular: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    blocks: Mapped[list["CourseBlock"]] = relationship(back_populates="course", cascade="all, delete-orphan", order_by="CourseBlock.sort_order")
    enrollments: Mapped[list["CourseEnrollment"]] = relationship(back_populates="course", cascade="all, delete-orphan")
    placement_questions: Mapped[list["PlacementTestQuestion"]] = relationship(back_populates="course", cascade="all, delete-orphan")
    placement_results: Mapped[list["PlacementTestResult"]] = relationship(back_populates="course", cascade="all, delete-orphan")
    ai_chats: Mapped[list["AIChat"]] = relationship(back_populates="course")


class CourseBlock(Base):
    __tablename__ = "course_blocks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    course_id: Mapped[int] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    estimated_time: Mapped[str] = mapped_column(String(60), nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    course: Mapped["Course"] = relationship(back_populates="blocks")
    materials: Mapped[list["Material"]] = relationship(back_populates="block", cascade="all, delete-orphan", order_by="Material.sort_order")
    practice_tasks: Mapped[list["PracticeTask"]] = relationship(back_populates="block", cascade="all, delete-orphan", order_by="PracticeTask.sort_order")
    placement_questions: Mapped[list["PlacementTestQuestion"]] = relationship(back_populates="block")
    progress_records: Mapped[list["UserBlockProgress"]] = relationship(back_populates="block", cascade="all, delete-orphan")
    ai_chats: Mapped[list["AIChat"]] = relationship(back_populates="block")


class Material(Base):
    __tablename__ = "materials"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    block_id: Mapped[int] = mapped_column(ForeignKey("course_blocks.id", ondelete="CASCADE"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    summary: Mapped[str] = mapped_column(String(255), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    file_url: Mapped[str | None] = mapped_column(String(255), nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    block: Mapped["CourseBlock"] = relationship(back_populates="materials")
    completions: Mapped[list["MaterialCompletion"]] = relationship(back_populates="material", cascade="all, delete-orphan")
    ai_chats: Mapped[list["AIChat"]] = relationship(back_populates="material")


class PracticeTask(Base):
    __tablename__ = "practice_tasks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    block_id: Mapped[int] = mapped_column(ForeignKey("course_blocks.id", ondelete="CASCADE"), nullable=False, index=True)
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    correct_answer: Mapped[str] = mapped_column(String(255), nullable=False)
    explanation: Mapped[str] = mapped_column(Text, nullable=False)
    hint: Mapped[str | None] = mapped_column(String(255), nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    block: Mapped["CourseBlock"] = relationship(back_populates="practice_tasks")
    attempts: Mapped[list["PracticeAttempt"]] = relationship(back_populates="practice_task", cascade="all, delete-orphan")


class CourseEnrollment(Base):
    __tablename__ = "course_enrollments"
    __table_args__ = (UniqueConstraint("user_id", "course_id", name="uq_course_enrollments_user_course"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    course_id: Mapped[int] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"), nullable=False, index=True)
    enrolled_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now, nullable=False)

    user: Mapped["User"] = relationship(back_populates="enrollments")
    course: Mapped["Course"] = relationship(back_populates="enrollments")


class PlacementTestQuestion(Base):
    __tablename__ = "placement_test_questions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    course_id: Mapped[int] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"), nullable=False, index=True)
    block_id: Mapped[int] = mapped_column(ForeignKey("course_blocks.id", ondelete="CASCADE"), nullable=False, index=True)
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    options: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    correct_answer: Mapped[str] = mapped_column(String(255), nullable=False)
    explanation: Mapped[str] = mapped_column(Text, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    course: Mapped["Course"] = relationship(back_populates="placement_questions")
    block: Mapped["CourseBlock"] = relationship(back_populates="placement_questions")


class PlacementTestResult(Base):
    __tablename__ = "placement_test_results"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    course_id: Mapped[int] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"), nullable=False, index=True)
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    total_questions: Mapped[int] = mapped_column(Integer, nullable=False)
    weak_block_ids: Mapped[list[int]] = mapped_column(JSON, default=list, nullable=False)
    taken_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now, nullable=False)

    user: Mapped["User"] = relationship(back_populates="placement_results")
    course: Mapped["Course"] = relationship(back_populates="placement_results")


class MaterialCompletion(Base):
    __tablename__ = "material_completions"
    __table_args__ = (UniqueConstraint("user_id", "material_id", name="uq_material_completions_user_material"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    material_id: Mapped[int] = mapped_column(ForeignKey("materials.id", ondelete="CASCADE"), nullable=False, index=True)
    completed_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now, nullable=False)

    user: Mapped["User"] = relationship(back_populates="material_completions")
    material: Mapped["Material"] = relationship(back_populates="completions")


class PracticeAttempt(Base):
    __tablename__ = "practice_attempts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    practice_task_id: Mapped[int] = mapped_column(ForeignKey("practice_tasks.id", ondelete="CASCADE"), nullable=False, index=True)
    user_answer: Mapped[str] = mapped_column(String(255), nullable=False)
    is_correct: Mapped[bool] = mapped_column(Boolean, nullable=False)
    attempted_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now, nullable=False)

    user: Mapped["User"] = relationship(back_populates="practice_attempts")
    practice_task: Mapped["PracticeTask"] = relationship(back_populates="attempts")


class UserBlockProgress(Base):
    __tablename__ = "user_block_progress"
    __table_args__ = (UniqueConstraint("user_id", "block_id", name="uq_user_block_progress_user_block"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    block_id: Mapped[int] = mapped_column(ForeignKey("course_blocks.id", ondelete="CASCADE"), nullable=False, index=True)
    theory_progress: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    practice_solved: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    practice_correct: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    overall_progress: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    needs_focus: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now, onupdate=utc_now, nullable=False)

    block: Mapped["CourseBlock"] = relationship(back_populates="progress_records")


class AIChat(Base):
    __tablename__ = "ai_chats"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    course_id: Mapped[int | None] = mapped_column(ForeignKey("courses.id", ondelete="SET NULL"), nullable=True)
    block_id: Mapped[int | None] = mapped_column(ForeignKey("course_blocks.id", ondelete="SET NULL"), nullable=True)
    material_id: Mapped[int | None] = mapped_column(ForeignKey("materials.id", ondelete="SET NULL"), nullable=True)
    user_message: Mapped[str] = mapped_column(Text, nullable=False)
    assistant_message: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now, nullable=False)

    user: Mapped["User"] = relationship(back_populates="ai_chats")
    course: Mapped["Course"] = relationship(back_populates="ai_chats")
    block: Mapped["CourseBlock"] = relationship(back_populates="ai_chats")
    material: Mapped["Material"] = relationship(back_populates="ai_chats")
