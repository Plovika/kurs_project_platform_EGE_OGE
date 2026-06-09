import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api/client";
import Loader from "../components/Loader";
import SectionHeading from "../components/SectionHeading";
import { useAuth } from "../hooks/useAuth";

export default function CourseDetailPage() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest(`/courses/${id}`)
      .then(setCourse)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <Loader label="Открываем курс..." />;
  }

  if (!course) {
    return <div className="container"><div className="notification is-danger is-light">Курс не найден.</div></div>;
  }

  return (
    <section className="container section-block">
      <div className="course-detail-hero glass-panel" style={{ "--accent": course.accent_color }}>
        <div className="detail-copy workspace-copy">
          <span className="section-eyebrow">{course.hero_label}</span>
          <h1 className="workspace-hero-title">{course.title}</h1>
          <p className="workspace-hero-description">{course.description}</p>
          <div className="course-topline mb-4">
            <span className="pill-pill">{course.exam_type}</span>
            <span className="soft-tag">{course.subject}</span>
          </div>
          <div className="course-outcomes mb-5">
            {course.outcomes.map((item) => (
              <span key={item} className="outcome-chip">
                {item}
              </span>
            ))}
          </div>
          <div className="hero-actions">
            {isAuthenticated ? (
              <Link className="button is-link is-rounded is-medium hero-action" to={`/dashboard/courses/${id}`}>
                Начать курс
              </Link>
            ) : (
              <Link className="button is-link is-rounded is-medium hero-action" to="/login">
                Войти и начать
              </Link>
            )}
            <Link className="button is-dark is-rounded is-medium" to="/courses">
              Вернуться в каталог
            </Link>
          </div>
          {isAuthenticated ? <p className="helper-text mt-4">При первом входе курс автоматически добавится в ваш профиль.</p> : null}
        </div>
        <div className="detail-panel">
          <SectionHeading eyebrow="Структура курса" title="Что внутри" size="compact" />
          <div className="detail-block-list">
            {course.blocks.map((block) => (
              <div key={block.id} className="detail-block glass-panel compact-card">
                <div className="is-flex is-justify-content-space-between is-align-items-center mb-2">
                  <strong>{block.title}</strong>
                  <span className="soft-tag">{block.estimated_time}</span>
                </div>
                <p>{block.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
