import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client";
import Loader from "../components/Loader";
import SectionHeading from "../components/SectionHeading";
import { useAuth } from "../hooks/useAuth";

export default function DashboardPage() {
  const { token, user } = useAuth();
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest("/progress", { token })
      .then((progressPayload) => {
        setProgress(progressPayload);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const metrics = useMemo(() => {
    const courses = progress?.courses || [];
    const weakBlocks = courses.flatMap((course) => course.blocks.filter((block) => block.needs_focus)).length;
    return {
      totalCourses: courses.length,
      weakBlocks
    };
  }, [progress]);

  if (loading) {
    return <Loader label="Собираем ваш кабинет..." />;
  }

  return (
    <div className="dashboard-section">
      <section className="glass-panel dashboard-stage dashboard-stage--overview">
        <div className="dashboard-stage__marker">
          <span>Обзор кабинета</span>
        </div>
        <div className="dashboard-stage__header">
          <SectionHeading
            eyebrow="Кабинет"
            title="Ваши курсы и текущий учебный фокус"
            subtitle="Здесь собраны следующие показатели: сколько курсов уже подключено и каким темам сейчас стоит уделить внимание в первую очередь."
            size="compact"
          />
          {user ? (
            <aside className="dashboard-stage__aside dashboard-stage__aside--profile">
              <span className="section-eyebrow">Профиль</span>
              <div className="profile-chip">
                <span className="profile-chip__avatar" aria-hidden="true">
                  {user.name?.trim()?.[0]?.toUpperCase() || "U"}
                </span>
                <div>
                  <p className="profile-chip__name">{user.name}</p>
                  <p className="profile-chip__email">{user.email}</p>
                </div>
              </div>

            </aside>
          ) : null}
        </div>

        <div className="metrics-grid dashboard-metrics-grid">
          <article className="glass-panel metric-panel dashboard-metric-panel">
            <span className="section-eyebrow">Курсы</span>
            <strong>{metrics.totalCourses}</strong>
            <p>подключено в кабинет</p>
          </article>
          <article className="glass-panel metric-panel dashboard-metric-panel">
            <span className="section-eyebrow">Фокус</span>
            <strong>{metrics.weakBlocks}</strong>
            <p>тем требуют внимания после тестов</p>
          </article>
        </div>
      </section>

      <section className="glass-panel dashboard-stage dashboard-stage--courses">
        <div className="dashboard-stage__marker dashboard-stage__marker--courses">
          <span>Добавленные курсы</span>
        </div>
        <SectionHeading
          eyebrow="Мои курсы"
          title="Подключенные курсы"
          subtitle="Здесь можно открыть нужный предмет и продолжить обучение с того места, где вы остановились."
          size="compact"
        />
        {progress?.courses?.length ? (
          <div className="dashboard-course-grid">
            {progress.courses.map((course) => (
              <div key={course.course_id} className="dashboard-course-tile glass-panel">
                <div className="is-flex is-justify-content-space-between is-align-items-center mb-3">
                  <div>
                    <h3 className="title is-4 mb-1">{course.title}</h3>
                    <p className="helper-text">
                      {course.exam_type} • {course.subject}
                    </p>
                  </div>
                  <span className="progress-badge">{course.overall_progress}%</span>
                </div>
                <progress className="progress is-link" value={course.overall_progress} max="100">
                  {course.overall_progress}%
                </progress>
                <div className="course-outcomes mb-4">
                  {course.blocks.filter((block) => block.needs_focus).map((block) => (
                    <span key={block.block_id} className="outcome-chip warning">
                      Фокус: {block.block_title}
                    </span>
                  ))}
                  {!course.blocks.some((block) => block.needs_focus) ? <span className="outcome-chip">Слабые темы пока не обнаружены</span> : null}
                </div>
                <Link className="button is-app" to={`/dashboard/courses/${course.course_id}`}>
                  Открыть курс
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <article className="glass-panel empty-state">
            <h3 className="title is-4">Курсы пока не подключены</h3>
            <p className="card-copy mb-4">Перейдите в каталог, выберите предмет и добавьте его в кабинет, чтобы начать обучение.</p>
            <Link className="button is-app" to="/courses">
              Открыть каталог
            </Link>
          </article>
        )}
      </section>
    </div>
  );
}
