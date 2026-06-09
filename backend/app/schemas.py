from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr


class AuthRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)


class RegisterRequest(AuthRequest):
    name: str = Field(min_length=2, max_length=120)


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserSummary


class ProfileResponse(BaseModel):
    name: str
    email: EmailStr
    selected_exams: list[str]
    study_goal: str | None


class ProfileUpdateRequest(BaseModel):
    selected_exams: list[str] | None = None
    study_goal: str | None = None


class BlockSummary(BaseModel):
    id: int
    title: str
    description: str
    estimated_time: str
    sort_order: int


class CourseCardResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    subject: str
    exam_type: str
    tagline: str
    description: str
    outcomes: list[str]
    accent_color: str
    hero_label: str
    is_popular: bool


class CourseDetailResponse(CourseCardResponse):
    blocks: list[BlockSummary]


class EnrollmentResponse(BaseModel):
    status: str
    message: str
    course_id: int


class MaterialResponse(BaseModel):
    id: int
    title: str
    summary: str
    content: str
    file_url: str | None
    sort_order: int
    is_completed: bool


class MaterialBlockResponse(BaseModel):
    block_id: int
    block_title: str
    materials: list[MaterialResponse]


class PracticeTaskResponse(BaseModel):
    id: int
    prompt: str
    hint: str | None
    sort_order: int


class PracticeBlockResponse(BaseModel):
    block_id: int
    block_title: str
    tasks: list[PracticeTaskResponse]


class PlacementQuestionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    block_id: int
    prompt: str
    options: list[str]
    sort_order: int


class PlacementAnswer(BaseModel):
    question_id: int
    answer: str


class PlacementCheckRequest(BaseModel):
    answers: list[PlacementAnswer]


class PlacementCheckResponse(BaseModel):
    score: int
    total_questions: int
    weak_block_ids: list[int]
    weak_block_titles: list[str]


class PracticeCheckRequest(BaseModel):
    practice_id: int
    user_answer: str


class BlockProgressResponse(BaseModel):
    block_id: int
    block_title: str
    materials_completed: int
    materials_total: int
    theory_progress: float
    practice_solved: int
    practice_correct: int
    practice_total: int
    practice_progress: float
    overall_progress: float
    needs_focus: bool


class PracticeCheckResponse(BaseModel):
    is_correct: bool
    correct_answer: str
    explanation: str
    block_progress: BlockProgressResponse


class MaterialCompleteResponse(BaseModel):
    status: str
    message: str
    block_progress: BlockProgressResponse


class CourseProgressResponse(BaseModel):
    course_id: int
    title: str
    exam_type: str
    subject: str
    overall_progress: float
    placement_test_score: int | None
    placement_test_total: int | None
    blocks: list[BlockProgressResponse]


class ProgressResponse(BaseModel):
    courses: list[CourseProgressResponse]


class AITurnRequest(BaseModel):
    message: str = Field(min_length=2)
    course_id: int | None = None
    block_id: int | None = None
    material_id: int | None = None

    @field_validator("message")
    @classmethod
    def normalize_message(cls, value: str) -> str:
        normalized = value.strip()
        if len(normalized) < 2:
            raise ValueError("Сообщение должно содержать минимум 2 символа.")
        return normalized


class AIHistoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    course_id: int | None
    block_id: int | None
    material_id: int | None
    user_message: str
    assistant_message: str
    created_at: datetime
