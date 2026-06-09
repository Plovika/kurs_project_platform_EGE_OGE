import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function CourseCard({ course, actionLabel, actionHref, onAction, compact = false }) {
  const { isAuthenticated } = useAuth();
  const detailHref = `/courses/${course.id}`;
  const primaryHref = isAuthenticated ? `/dashboard/courses/${course.id}` : detailHref;
  const primaryLabel = isAuthenticated ? "Начать курс" : "Открыть программу";

  return (
    <article className={`course-card glass-panel ${compact ? "compact-card" : ""}`} style={{ "--accent": course.accent_color }}>
      <div className="course-topline">
        <span className="pill-pill">{course.exam_type}</span>
        <span className="soft-tag">{course.subject}</span>
        {course.is_popular ? <span className="soft-tag is-accent">Популярный</span> : null}
      </div>
      <h3 className="title is-4 course-title">{course.title}</h3>
      <p className="card-kicker">{course.tagline}</p>
      <p className="card-copy">{course.description}</p>
      <div className="course-outcomes">
        {course.outcomes.slice(0, compact ? 1 : 2).map((item) => (
          <span key={item} className="outcome-chip">
            {item}
          </span>
        ))}
      </div>
      <div className="course-actions">
        <Link className="button is-link is-rounded hero-action" to={primaryHref}>
          {primaryLabel}
        </Link>
        {onAction ? (
          <button className="button is-link is-rounded hero-action" onClick={onAction}>
            {actionLabel || "Добавить в кабинет"}
          </button>
        ) : actionHref ? (
          <Link className="button is-dark is-rounded" to={actionHref}>
            {actionLabel || "Перейти"}
          </Link>
        ) : null}
      </div>
    </article>
  );
}
