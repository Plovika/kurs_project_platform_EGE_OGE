import { useState } from "react";

export default function PracticeCard({ task, onCheck }) {
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await onCheck(task.id, answer);
      setFeedback(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <article className="glass-panel practice-card">
      <h4 className="title is-5">{task.prompt}</h4>
      {task.hint ? <p className="helper-text">Подсказка: {task.hint}</p> : null}
      <div className="field">
        <label className="label">Ваш ответ</label>
        <div className="control">
          <input
            className="input is-medium"
            placeholder="Введите ответ"
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
          />
        </div>
      </div>
      {error ? <p className="has-text-danger">{error}</p> : null}
      <button className={`button is-rounded ${feedback?.is_correct ? "is-success" : "is-link"}`} onClick={handleSubmit} disabled={loading || !answer.trim()}>
        {loading ? "Проверяем..." : "Проверить сразу"}
      </button>

      {feedback ? (
        <div className={`feedback-panel ${feedback.is_correct ? "is-success" : "is-warning"}`}>
          <p className="feedback-title">{feedback.is_correct ? "Ответ верный" : "Есть ошибка"}</p>
          <p className="mb-2">Правильный ответ: {feedback.correct_answer}</p>
          <p>{feedback.explanation}</p>
        </div>
      ) : null}
    </article>
  );
}

