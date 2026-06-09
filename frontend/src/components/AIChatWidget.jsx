import { useEffect, useMemo, useState } from "react";
import { apiRequest, buildQuery } from "../api/client";
import { useAuth } from "../hooks/useAuth";
import MarkdownMessage from "./MarkdownMessage";

export default function AIChatWidget({ courseId, blockId, materialId, materialTitle, embedded = false, hideHeader = false }) {
  const { token } = useAuth();
  const [history, setHistory] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const historyPath = useMemo(
    () => `/ai/history${buildQuery({ course_id: courseId, block_id: blockId, material_id: materialId })}`,
    [blockId, courseId, materialId]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiRequest(historyPath, { token })
      .then((payload) => {
        if (!cancelled) {
          setHistory(payload);
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [historyPath, token]);

  const handleSend = async () => {
    setSending(true);
    setError("");
    try {
      const payload = await apiRequest("/ai/ask", {
        method: "POST",
        token,
        body: {
          message,
          course_id: courseId,
          block_id: blockId,
          material_id: materialId
        }
      });
      setHistory((current) => [...current, payload]);
      setMessage("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <section className={embedded ? "ai-panel ai-panel--embedded" : "glass-panel ai-panel"}>
      {!hideHeader ? (
        <div className="ai-panel__header mb-4">
          <div className="ai-panel__intro">
            {!embedded ? <span className="section-eyebrow">AI-помощник</span> : null}
            <h3 className={`title ${embedded ? "is-5" : "is-4"} ${embedded ? "mb-1" : "mt-2 mb-1"}`}>Разбор темы в моменте</h3>
            <p className="helper-text">
              {materialTitle ? `Контекст: ${materialTitle}` : "Задавайте вопросы по текущему блоку или материалу."}
            </p>
          </div>
          {!embedded ? (
            <div className="ai-panel__meta">
              <span className="soft-tag is-accent">GigaChat</span>
              <span className="ai-status-pill">{history.length ? "История активна" : "Новый диалог"}</span>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="chat-history">
        {loading ? <p className="helper-text">Загружаем историю чата...</p> : null}
        {!loading && history.length === 0 ? (
          <div className="ai-empty-state">
            <strong>История пока пустая</strong>
            <p>Начните с короткого вопроса по теме, и помощник сразу подстроится под текущий материал.</p>
          </div>
        ) : null}
        {history.map((item) => (
          <div key={item.id} className="chat-thread">
            <div className="bubble bubble-user">{item.user_message}</div>
            <div className="bubble bubble-ai markdown-answer">
              <MarkdownMessage content={item.assistant_message} />
            </div>
          </div>
        ))}
      </div>

      {error ? <div className="notification is-warning is-light mt-4">{error}</div> : null}

      <div className="field mt-4 ai-compose">
        <label className="label">Ваш вопрос</label>
        <div className="control">
          <textarea
            className="textarea"
            rows="4"
            placeholder="Например: объясни, почему здесь ставится запятая."
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
        </div>
      </div>
      <button className="button is-link is-rounded is-fullwidth" disabled={sending || !message.trim()} onClick={handleSend}>
        {sending ? "Отправляем вопрос..." : "Получить объяснение"}
      </button>
    </section>
  );
}
