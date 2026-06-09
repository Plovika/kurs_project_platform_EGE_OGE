import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api/client";
import Loader from "../components/Loader";
import SectionHeading from "../components/SectionHeading";
import { useAuth } from "../hooks/useAuth";

export default function DashboardCoursePage() {
  const { id } = useParams();
  const { token } = useAuth();
  const [course, setCourse] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [progress, setProgress] = useState(null);
  const [hadEnrollment, setHadEnrollment] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const openCourse = async () => {
      try {
        const initialProgressPayload = await apiRequest("/progress", { token });
        const existingProgress = initialProgressPayload.courses.find((item) => String(item.course_id) === String(id)) || null;
        setHadEnrollment(Boolean(existingProgress));

        if (!existingProgress) {
          try {
            await apiRequest(`/courses/${id}/enroll`, { method: "POST", token });
          } catch {
            // Если курс уже добавился параллельно, просто продолжаем открытие.
          }
        }

        const [coursePayload, materialsPayload, progressPayload] = await Promise.all([
          apiRequest(`/courses/${id}`),
          apiRequest(`/courses/${id}/materials`, { token }),
          existingProgress ? Promise.resolve(initialProgressPayload) : apiRequest("/progress", { token })
        ]);

        setCourse(coursePayload);
        setMaterials(materialsPayload);
        setProgress(progressPayload.courses.find((item) => String(item.course_id) === String(id)) || null);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    openCourse();
  }, [id, token]);

  const slides = useMemo(() => {
    if (!course?.blocks?.length || !materials?.length) {
      return [];
    }

    return course.blocks.flatMap((block, blockIndex) => {
      const group = materials.find((item) => String(item.block_id) === String(block.id));
      const blockMaterials = group?.materials || [];

      return blockMaterials.map((material, materialIndex) => ({
        ...material,
        block_id: block.id,
        block_title: block.title,
        block_description: block.description,
        block_estimated_time: block.estimated_time,
        block_index: blockIndex,
        material_index: materialIndex
      }));
    });
  }, [course, materials]);

  const firstOpenSlide = useMemo(() => slides.find((slide) => !slide.is_completed) || null, [slides]);

  const completedSlides = useMemo(() => slides.filter((slide) => slide.is_completed).length, [slides]);
  const blockProgressMap = useMemo(
    () => new Map((progress?.blocks || []).map((block) => [String(block.block_id), block])),
    [progress?.blocks]
  );

  const primaryAction = useMemo(() => {
    if (!slides.length) {
      return null;
    }

    if (firstOpenSlide) {
      return {
        label: hadEnrollment ? "Продолжить курс" : "Начать курс",
        to: `/dashboard/courses/${id}/blocks/${firstOpenSlide.block_id}?material=${firstOpenSlide.id}`
      };
    }

    return {
      label: "Перейти к итоговому тестированию",
      to: `/dashboard/courses/${id}/placement-test`
    };
  }, [firstOpenSlide, hadEnrollment, id, slides.length]);

  if (loading) {
    return <Loader label="Открываем учебный маршрут..." />;
  }

  if (error) {
    return <div className="notification is-danger is-light">{error}</div>;
  }

  return (
    <div className="dashboard-section">
      <section className="glass-panel course-workspace-hero" style={{ "--accent": course.accent_color }}>
        <div className="workspace-copy">
          <h1 className="workspace-hero-title">{course.title}</h1>
          <p className="workspace-hero-description">
            {course.tagline} Курс открыт как спокойная последовательность теоретических слайдов: вы двигаетесь по одному материалу за раз,
            отмечаете его как изученный и продолжаете ровно с того места, на котором остановились.
          </p>
          <div className="hero-actions">
            {primaryAction ? (
              <Link className="button is-link is-rounded hero-action" to={primaryAction.to}>
                {primaryAction.label}
              </Link>
            ) : null}
            <Link className="button is-dark is-rounded" to={`/dashboard/courses/${id}/placement-test`}>
              Пройти входной тест
            </Link>
          </div>
        </div>

        <div className="workspace-progress-panel">
          <span className="progress-badge done workspace-status">
            {slides.length ? `${completedSlides} из ${slides.length} слайдов изучено` : "Маршрут готовится"}
          </span>
          <div className="workspace-focus-card">
            <h2 className="workspace-side-title">Как устроен маршрут</h2>
            <p className="workspace-side-copy">
              Каждый следующий блок посвящен одной теме. Так проще удерживать внимание, читать теорию без перегруза и видеть, какой
              материал уже пройден, а какой еще впереди.
            </p>
          </div>
          <div className="workspace-focus-card">
            <h2 className="workspace-side-title">Что дальше</h2>
            <p className="workspace-side-copy">
              {firstOpenSlide
                ? `Следующая следующий блок: «${firstOpenSlide.title}». После последнего теоретического слайда маршрут приведет к итоговому тестированию.`
                : "Все теоретические слайды уже отмечены как изученные. Можно перейти к итоговому тестированию и сравнить результат с входным тестом."}
            </p>
          </div>
        </div>
      </section>

      <SectionHeading
        eyebrow="Слайды курса"
        title="Структура прохождения"
        subtitle="Ниже показан весь маршрут по теории: один слайд — одна тема, а после завершения всех материалов открывается итоговый этап."
        size="compact"
      />

      <div className="course-slide-overview">
        {slides.map((slide, index) => {
          const isNext = firstOpenSlide && firstOpenSlide.id === slide.id;
          const slideProgress = slide.is_completed ? "Изучено" : isNext ? "Следующий шаг" : "Впереди";
          const blockProgress = blockProgressMap.get(String(slide.block_id));

          return (
            <article key={slide.id} className={`glass-panel slide-overview-card ${isNext ? "slide-overview-card--active" : ""}`}>
              <div className="slide-overview-card__topline">
                <span className="course-journey-card__index">{index + 1}</span>
                <div className="slide-overview-card__heading">
                  <span className="section-eyebrow">Слайд {index + 1}</span>
                  <h3 className="title is-4 mb-1">{slide.title}</h3>
                  <p className="helper-text">{slide.block_title}</p>
                </div>
                <span className={`progress-badge ${slide.is_completed ? "done" : isNext ? "warning" : ""}`}>{slideProgress}</span>
              </div>

              <div className="slide-overview-card__copy">
                <p className="card-copy">{slide.summary}</p>
                <p className="card-copy">
                  {slide.block_description} Этот экран открывается отдельно, чтобы ученик концентрировался на одной теме и возвращался к ней без
                  ощущения длинного сплошного полотна.
                </p>
              </div>

              {blockProgress ? (
                <div className="study-progress-strip">
                  <div className="study-progress-item">
                    <div className="study-progress-item__topline">
                      <span>Теория раздела</span>
                      <strong>
                        {blockProgress.materials_completed}/{blockProgress.materials_total}
                      </strong>
                    </div>
                    <progress className="progress is-link study-progress-item__bar" value={blockProgress.theory_progress} max="100">
                      {blockProgress.theory_progress}%
                    </progress>
                  </div>
                  <div className="study-progress-item">
                    <div className="study-progress-item__topline">
                      <span>Тесты раздела</span>
                      <strong>
                        {blockProgress.practice_correct}/{blockProgress.practice_total}
                      </strong>
                    </div>
                    <progress className="progress is-link study-progress-item__bar" value={blockProgress.practice_progress} max="100">
                      {blockProgress.practice_progress}%
                    </progress>
                  </div>
                </div>
              ) : null}

              <Link className="button is-dark is-rounded" to={`/dashboard/courses/${id}/blocks/${slide.block_id}?material=${slide.id}`}>
                {slide.is_completed ? "Открыть повторно" : isNext ? "Продолжить отсюда" : "Посмотреть слайд"}
              </Link>
            </article>
          );
        })}

        <article className="glass-panel slide-overview-card slide-overview-card--final">
          <div className="slide-overview-card__topline">
            <span className="course-journey-card__index">{slides.length + 1}</span>
            <div className="slide-overview-card__heading">
              <span className="section-eyebrow">Финальный этап</span>
              <h3 className="title is-4 mb-1">Итоговое тестирование</h3>
              <p className="helper-text">Заключительная проверка после всей теории</p>
            </div>
            <span className="progress-badge">Завершение курса</span>
          </div>

          <div className="slide-overview-card__copy">
            <p className="card-copy">
              После последнего слайда ученик переходит к тестированию, чтобы закрепить весь маршрут целиком и увидеть, насколько уверенно усвоены
              темы.
            </p>
            <p className="card-copy">
              Такой финальный шаг помогает закрыть курс логично: сначала последовательное изучение материала, затем проверка результата в одном
              понятном месте.
            </p>
          </div>

          <Link className="button is-link is-rounded hero-action" to={`/dashboard/courses/${id}/placement-test`}>
            Перейти к итоговому тесту
          </Link>
        </article>
      </div>
    </div>
  );
}
