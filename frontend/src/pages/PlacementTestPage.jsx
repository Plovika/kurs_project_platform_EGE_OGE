import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api/client";
import Loader from "../components/Loader";
import SectionHeading from "../components/SectionHeading";
import { useAuth } from "../hooks/useAuth";

export default function PlacementTestPage() {
  const { id } = useParams();
  const { token } = useAuth();
  const [course, setCourse] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const preparePlacementTest = async () => {
      try {
        await apiRequest(`/courses/${id}/enroll`, { method: "POST", token });
      } catch {
        // Если курс уже добавлен в профиль, продолжаем без ошибки.
      }

      Promise.all([apiRequest(`/courses/${id}`), apiRequest(`/courses/${id}/placement-test`, { token })])
        .then(([coursePayload, questionsPayload]) => {
          setCourse(coursePayload);
          setQuestions(questionsPayload);
        })
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    };

    preparePlacementTest();
  }, [id, token]);

  const completion = useMemo(() => Object.keys(answers).length, [answers]);
  const completionPercent = useMemo(
    () => (questions.length ? Math.round((completion / questions.length) * 100) : 0),
    [completion, questions.length]
  );

  const handleSubmit = async () => {
    setSubmitting(true);
    setError("");
    try {
      const payload = await apiRequest(`/courses/${id}/placement-test/check`, {
        method: "POST",
        token,
        body: {
          answers: questions.map((question) => ({
            question_id: question.id,
            answer: answers[question.id] || ""
          }))
        }
      });
      setResult(payload);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <Loader label="Подготавливаем входной тест..." />;
  }

  return (
    <div className="dashboard-section">
      <SectionHeading
        eyebrow="Тестирование"
        title={`Диагностика и контроль: ${course?.title}`}
        subtitle="Тест можно пройти в начале, чтобы увидеть слабые темы, и повторно в конце курса, чтобы оценить, как изменился результат после прохождения всех теоретических слайдов."
      />

      <article className="glass-panel placement-summary mb-5">
        <div className="placement-summary__topline">
          <div>
            <span className="section-eyebrow">Прогресс теста</span>
            <h3 className="title is-4 mb-2">Отмечайте ответы по порядку</h3>
            <p className="card-copy mb-0">Счетчик ниже показывает, сколько вопросов уже заполнено и насколько вы близки к отправке результата.</p>
          </div>
          <div className="placement-summary__counter">
            <span className="placement-summary__counter-label">Отвечено</span>
            <strong className="placement-summary__counter-value">
              {completion} <span>из {questions.length}</span>
            </strong>
          </div>
        </div>
        <progress className="progress is-link placement-summary__progress" value={completionPercent} max="100">
          {completionPercent}%
        </progress>
        <div className="hero-actions">
          <button className="button is-link is-rounded" disabled={submitting} onClick={handleSubmit}>
            {submitting ? "Проверяем тест..." : "Проверить результат"}
          </button>
          <Link className="button is-dark is-rounded" to={`/dashboard/courses/${id}`}>
            Вернуться к курсу
          </Link>
        </div>
      </article>

      {error ? <div className="notification is-danger is-light">{error}</div> : null}
      {result ? (
        <article className="glass-panel placement-result mb-5">
          <h3 className="title is-4">Результат: {result.score} из {result.total_questions}</h3>
          {result.weak_block_titles.length ? (
            <div className="course-outcomes">
              {result.weak_block_titles.map((title) => (
                <span key={title} className="outcome-chip warning">
                  Усилить: {title}
                </span>
              ))}
            </div>
          ) : (
            <p className="card-copy">Отличный результат: явных слабых тем тест не обнаружил.</p>
          )}
        </article>
      ) : null}

      <div className="dashboard-course-grid">
        {questions.map((question) => (
          <article
            key={question.id}
            className={`glass-panel dashboard-course-tile placement-question-card ${answers[question.id] ? "placement-question-card--answered" : ""}`}
          >
            <h3 className="title is-5">{question.prompt}</h3>
            <div className="field mt-4">
              {question.options.map((option) => (
                <label key={option} className="radio-option">
                  <input
                    type="radio"
                    name={`question-${question.id}`}
                    checked={answers[question.id] === option}
                    onChange={() => setAnswers((current) => ({ ...current, [question.id]: option }))}
                  />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
