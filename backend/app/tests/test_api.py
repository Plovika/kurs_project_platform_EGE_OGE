def register_user(client, email="student@example.com"):
    response = client.post(
        "/api/auth/register",
        json={"name": "Ирина Смирнова", "email": email, "password": "secret123"},
    )
    assert response.status_code == 201
    return response.json()["access_token"]


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_register_login_and_duplicate_email(client):
    register_response = client.post(
        "/api/auth/register",
        json={"name": "Ирина Смирнова", "email": "student@example.com", "password": "secret123"},
    )
    assert register_response.status_code == 201
    assert register_response.json()["user"]["email"] == "student@example.com"

    duplicate_response = client.post(
        "/api/auth/register",
        json={"name": "Ирина Смирнова", "email": "student@example.com", "password": "secret123"},
    )
    assert duplicate_response.status_code == 409

    login_response = client.post(
        "/api/auth/login",
        json={"email": "student@example.com", "password": "secret123"},
    )
    assert login_response.status_code == 200
    assert login_response.json()["access_token"]


def test_course_enrollment_progress_and_autocheck(client):
    token = register_user(client)
    headers = auth_headers(token)

    courses = client.get("/api/courses")
    assert courses.status_code == 200
    assert len(courses.json()) == 3

    enroll = client.post("/api/courses/1/enroll", headers=headers)
    assert enroll.status_code == 200

    materials = client.get("/api/courses/1/materials", headers=headers)
    assert materials.status_code == 200
    first_material = materials.json()[0]["materials"][0]

    complete = client.post(f"/api/courses/materials/{first_material['id']}/complete", headers=headers)
    assert complete.status_code == 200
    assert complete.json()["block_progress"]["theory_progress"] > 0

    placement = client.get("/api/courses/1/placement-test", headers=headers)
    assert placement.status_code == 200
    questions = placement.json()
    placement_result = client.post(
        "/api/courses/1/placement-test/check",
        headers=headers,
        json={"answers": [{"question_id": item["id"], "answer": item["options"][0]} for item in questions]},
    )
    assert placement_result.status_code == 200
    assert placement_result.json()["total_questions"] == len(questions)

    practice = client.get("/api/courses/1/practice", headers=headers)
    assert practice.status_code == 200
    first_task = practice.json()[0]["tasks"][0]

    practice_result = client.post(
        "/api/practice/check",
        headers=headers,
        json={"practice_id": first_task["id"], "user_answer": "озарение"},
    )
    assert practice_result.status_code == 200
    assert practice_result.json()["is_correct"] is True
    assert practice_result.json()["block_progress"]["practice_correct"] >= 1

    progress = client.get("/api/progress", headers=headers)
    assert progress.status_code == 200
    payload = progress.json()
    assert len(payload["courses"]) == 1
    assert payload["courses"][0]["overall_progress"] > 0


def test_ai_history_with_mocked_service(client, monkeypatch):
    token = register_user(client, email="ai-student@example.com")
    headers = auth_headers(token)

    monkeypatch.setattr("app.api.routes.ai.generate_tutor_reply", lambda **kwargs: "Давай разберем тему по шагам.")

    ask = client.post(
        "/api/ai/ask",
        headers=headers,
        json={"message": "Помоги понять пунктуацию", "course_id": 1},
    )
    assert ask.status_code == 200
    assert ask.json()["assistant_message"] == "Давай разберем тему по шагам."

    history = client.get("/api/ai/history?course_id=1", headers=headers)
    assert history.status_code == 200
    assert len(history.json()) == 1
    assert history.json()[0]["user_message"] == "Помоги понять пунктуацию"


def test_ai_ask_returns_service_unavailable_when_gigachat_not_configured(client, monkeypatch):
    token = register_user(client, email="ai-config@example.com")
    headers = auth_headers(token)

    from app.services.ai_service import GigaChatConfigurationError

    def raise_config_error(**_kwargs):
        raise GigaChatConfigurationError("GigaChat не настроен.")

    monkeypatch.setattr("app.api.routes.ai.generate_tutor_reply", raise_config_error)

    response = client.post(
        "/api/ai/ask",
        headers=headers,
        json={"message": "Нужна помощь с заданием 8", "course_id": 1},
    )
    assert response.status_code == 503
    assert response.json()["detail"] == "GigaChat не настроен."


def test_ai_ask_trims_message_before_saving(client, monkeypatch):
    token = register_user(client, email="ai-trim@example.com")
    headers = auth_headers(token)

    monkeypatch.setattr("app.api.routes.ai.generate_tutor_reply", lambda **kwargs: "Разберем без спешки.")

    response = client.post(
        "/api/ai/ask",
        headers=headers,
        json={"message": "  Объясни правило  ", "course_id": 1},
    )
    assert response.status_code == 200
    assert response.json()["user_message"] == "Объясни правило"
