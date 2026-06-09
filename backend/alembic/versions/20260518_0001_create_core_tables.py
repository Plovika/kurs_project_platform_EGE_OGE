"""create core tables

Revision ID: 20260518_0001
Revises:
Create Date: 2026-05-18 19:02:00
"""

from alembic import op
import sqlalchemy as sa


revision = "20260518_0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    op.create_table(
        "courses",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("subject", sa.String(length=120), nullable=False),
        sa.Column("exam_type", sa.String(length=20), nullable=False),
        sa.Column("tagline", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("outcomes", sa.JSON(), nullable=False),
        sa.Column("accent_color", sa.String(length=40), nullable=False),
        sa.Column("hero_label", sa.String(length=100), nullable=False),
        sa.Column("is_popular", sa.Boolean(), nullable=False),
    )

    op.create_table(
        "user_profiles",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("selected_exams", sa.JSON(), nullable=False),
        sa.Column("study_goal", sa.String(length=255), nullable=True),
        sa.UniqueConstraint("user_id"),
    )

    op.create_table(
        "course_blocks",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("course_id", sa.Integer(), sa.ForeignKey("courses.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("estimated_time", sa.String(length=60), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False),
    )
    op.create_index("ix_course_blocks_course_id", "course_blocks", ["course_id"], unique=False)

    op.create_table(
        "materials",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("block_id", sa.Integer(), sa.ForeignKey("course_blocks.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("summary", sa.String(length=255), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("file_url", sa.String(length=255), nullable=True),
        sa.Column("sort_order", sa.Integer(), nullable=False),
    )
    op.create_index("ix_materials_block_id", "materials", ["block_id"], unique=False)

    op.create_table(
        "practice_tasks",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("block_id", sa.Integer(), sa.ForeignKey("course_blocks.id", ondelete="CASCADE"), nullable=False),
        sa.Column("prompt", sa.Text(), nullable=False),
        sa.Column("correct_answer", sa.String(length=255), nullable=False),
        sa.Column("explanation", sa.Text(), nullable=False),
        sa.Column("hint", sa.String(length=255), nullable=True),
        sa.Column("sort_order", sa.Integer(), nullable=False),
    )
    op.create_index("ix_practice_tasks_block_id", "practice_tasks", ["block_id"], unique=False)

    op.create_table(
        "course_enrollments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("course_id", sa.Integer(), sa.ForeignKey("courses.id", ondelete="CASCADE"), nullable=False),
        sa.Column("enrolled_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("user_id", "course_id", name="uq_course_enrollments_user_course"),
    )
    op.create_index("ix_course_enrollments_user_id", "course_enrollments", ["user_id"], unique=False)
    op.create_index("ix_course_enrollments_course_id", "course_enrollments", ["course_id"], unique=False)

    op.create_table(
        "placement_test_questions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("course_id", sa.Integer(), sa.ForeignKey("courses.id", ondelete="CASCADE"), nullable=False),
        sa.Column("block_id", sa.Integer(), sa.ForeignKey("course_blocks.id", ondelete="CASCADE"), nullable=False),
        sa.Column("prompt", sa.Text(), nullable=False),
        sa.Column("options", sa.JSON(), nullable=False),
        sa.Column("correct_answer", sa.String(length=255), nullable=False),
        sa.Column("explanation", sa.Text(), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False),
    )
    op.create_index("ix_placement_test_questions_course_id", "placement_test_questions", ["course_id"], unique=False)
    op.create_index("ix_placement_test_questions_block_id", "placement_test_questions", ["block_id"], unique=False)

    op.create_table(
        "placement_test_results",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("course_id", sa.Integer(), sa.ForeignKey("courses.id", ondelete="CASCADE"), nullable=False),
        sa.Column("score", sa.Integer(), nullable=False),
        sa.Column("total_questions", sa.Integer(), nullable=False),
        sa.Column("weak_block_ids", sa.JSON(), nullable=False),
        sa.Column("taken_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_placement_test_results_user_id", "placement_test_results", ["user_id"], unique=False)
    op.create_index("ix_placement_test_results_course_id", "placement_test_results", ["course_id"], unique=False)

    op.create_table(
        "material_completions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("material_id", sa.Integer(), sa.ForeignKey("materials.id", ondelete="CASCADE"), nullable=False),
        sa.Column("completed_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("user_id", "material_id", name="uq_material_completions_user_material"),
    )
    op.create_index("ix_material_completions_user_id", "material_completions", ["user_id"], unique=False)
    op.create_index("ix_material_completions_material_id", "material_completions", ["material_id"], unique=False)

    op.create_table(
        "practice_attempts",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("practice_task_id", sa.Integer(), sa.ForeignKey("practice_tasks.id", ondelete="CASCADE"), nullable=False),
        sa.Column("user_answer", sa.String(length=255), nullable=False),
        sa.Column("is_correct", sa.Boolean(), nullable=False),
        sa.Column("attempted_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_practice_attempts_user_id", "practice_attempts", ["user_id"], unique=False)
    op.create_index("ix_practice_attempts_practice_task_id", "practice_attempts", ["practice_task_id"], unique=False)

    op.create_table(
        "user_block_progress",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("block_id", sa.Integer(), sa.ForeignKey("course_blocks.id", ondelete="CASCADE"), nullable=False),
        sa.Column("theory_progress", sa.Float(), nullable=False),
        sa.Column("practice_solved", sa.Integer(), nullable=False),
        sa.Column("practice_correct", sa.Integer(), nullable=False),
        sa.Column("overall_progress", sa.Float(), nullable=False),
        sa.Column("needs_focus", sa.Boolean(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("user_id", "block_id", name="uq_user_block_progress_user_block"),
    )
    op.create_index("ix_user_block_progress_user_id", "user_block_progress", ["user_id"], unique=False)
    op.create_index("ix_user_block_progress_block_id", "user_block_progress", ["block_id"], unique=False)

    op.create_table(
        "ai_chats",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("course_id", sa.Integer(), sa.ForeignKey("courses.id", ondelete="SET NULL"), nullable=True),
        sa.Column("block_id", sa.Integer(), sa.ForeignKey("course_blocks.id", ondelete="SET NULL"), nullable=True),
        sa.Column("material_id", sa.Integer(), sa.ForeignKey("materials.id", ondelete="SET NULL"), nullable=True),
        sa.Column("user_message", sa.Text(), nullable=False),
        sa.Column("assistant_message", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_ai_chats_user_id", "ai_chats", ["user_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_ai_chats_user_id", table_name="ai_chats")
    op.drop_table("ai_chats")
    op.drop_index("ix_user_block_progress_block_id", table_name="user_block_progress")
    op.drop_index("ix_user_block_progress_user_id", table_name="user_block_progress")
    op.drop_table("user_block_progress")
    op.drop_index("ix_practice_attempts_practice_task_id", table_name="practice_attempts")
    op.drop_index("ix_practice_attempts_user_id", table_name="practice_attempts")
    op.drop_table("practice_attempts")
    op.drop_index("ix_material_completions_material_id", table_name="material_completions")
    op.drop_index("ix_material_completions_user_id", table_name="material_completions")
    op.drop_table("material_completions")
    op.drop_index("ix_placement_test_results_course_id", table_name="placement_test_results")
    op.drop_index("ix_placement_test_results_user_id", table_name="placement_test_results")
    op.drop_table("placement_test_results")
    op.drop_index("ix_placement_test_questions_block_id", table_name="placement_test_questions")
    op.drop_index("ix_placement_test_questions_course_id", table_name="placement_test_questions")
    op.drop_table("placement_test_questions")
    op.drop_index("ix_course_enrollments_course_id", table_name="course_enrollments")
    op.drop_index("ix_course_enrollments_user_id", table_name="course_enrollments")
    op.drop_table("course_enrollments")
    op.drop_index("ix_practice_tasks_block_id", table_name="practice_tasks")
    op.drop_table("practice_tasks")
    op.drop_index("ix_materials_block_id", table_name="materials")
    op.drop_table("materials")
    op.drop_index("ix_course_blocks_course_id", table_name="course_blocks")
    op.drop_table("course_blocks")
    op.drop_table("user_profiles")
    op.drop_table("courses")
    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")

