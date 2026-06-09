import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { apiRequest } from "../api/client";
import AIChatWidget from "../components/AIChatWidget";
import Loader from "../components/Loader";
import PracticeCard from "../components/PracticeCard";
import SectionHeading from "../components/SectionHeading";
import { useAuth } from "../hooks/useAuth";

export default function BlockPage() {
  const { id, blockId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { token } = useAuth();
  const [course, setCourse] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [practice, setPractice] = useState([]);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedMaterialId, setSelectedMaterialId] = useState(null);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  useEffect(() => {
    const openCourseFlow = async () => {
      try {
        await apiRequest(`/courses/${id}/enroll`, { method: "POST", token });
      } catch {
        // Если курс уже есть в кабинете, просто продолжаем загрузку.
      }

      Promise.all([
        apiRequest(`/courses/${id}`),
        apiRequest(`/courses/${id}/materials`, { token }),
        apiRequest(`/courses/${id}/practice`, { token }),
        apiRequest("/progress", { token })
      ])
        .then(([coursePayload, materialsPayload, practicePayload, progressPayload]) => {
          setCourse(coursePayload);
          setMaterials(materialsPayload);
          setPractice(practicePayload);
          setProgress(progressPayload.courses.find((item) => String(item.course_id) === String(id)) || null);
        })
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    };

    openCourseFlow();
  }, [id, token]);

  const slides = useMemo(() => {
    if (!course?.blocks?.length || !materials?.length) {
      return [];
    }

    return course.blocks.flatMap((block, blockIndex) => {
      const practiceTasks = practice.find((item) => String(item.block_id) === String(block.id))?.tasks || [];
      const blockMaterials = materials.find((item) => String(item.block_id) === String(block.id))?.materials || [];

      return blockMaterials.map((material, materialIndex) => ({
        ...material,
        block_id: block.id,
        block_title: block.title,
        block_description: block.description,
        block_estimated_time: block.estimated_time,
        block_index: blockIndex,
        material_index: materialIndex,
        practice_tasks: practiceTasks
      }));
    });
  }, [course, materials, practice]);

  const requestedMaterialId = searchParams.get("material");

  const activeSlide = useMemo(() => {
    if (!slides.length) {
      return null;
    }

    if (requestedMaterialId) {
      const requestedSlide = slides.find((slide) => String(slide.id) === String(requestedMaterialId));
      if (requestedSlide) {
        return requestedSlide;
      }
    }

    const blockSlides = slides.filter((slide) => String(slide.block_id) === String(blockId));
    return blockSlides.find((slide) => !slide.is_completed) || blockSlides[0] || slides.find((slide) => !slide.is_completed) || slides[0];
  }, [blockId, requestedMaterialId, slides]);

  const activeSlideIndex = useMemo(
    () => (activeSlide ? slides.findIndex((slide) => slide.id === activeSlide.id) : -1),
    [activeSlide, slides]
  );

  const previousSlide = useMemo(
    () => (activeSlideIndex > 0 ? slides[activeSlideIndex - 1] : null),
    [activeSlideIndex, slides]
  );

  const nextSlide = useMemo(
    () => (activeSlideIndex >= 0 ? slides[activeSlideIndex + 1] || null : null),
    [activeSlideIndex, slides]
  );

  const activeBlockProgress = useMemo(
    () => progress?.blocks?.find((item) => String(item.block_id) === String(activeSlide?.block_id)) || null,
    [activeSlide?.block_id, progress]
  );

  const completedSlides = useMemo(() => slides.filter((slide) => slide.is_completed).length, [slides]);
  const slideProgressPercent = useMemo(
    () => (slides.length ? Math.round((completedSlides / slides.length) * 100) : 0),
    [completedSlides, slides.length]
  );

  useEffect(() => {
    if (!activeSlide) {
      return;
    }

    setSelectedMaterialId(activeSlide.id);

    const isSameMaterial = requestedMaterialId && String(requestedMaterialId) === String(activeSlide.id);
    const isSameBlock = String(blockId) === String(activeSlide.block_id);

    if (!isSameMaterial || !isSameBlock) {
      navigate(`/dashboard/courses/${id}/blocks/${activeSlide.block_id}?material=${activeSlide.id}`, { replace: true });
    }
  }, [activeSlide, blockId, id, navigate, requestedMaterialId]);

  const updateBlockProgress = (currentProgress, updatedBlockProgress) => {
    if (!currentProgress) {
      return currentProgress;
    }

    const hasBlock = currentProgress.blocks.some((item) => item.block_id === updatedBlockProgress.block_id);
    const blocks = hasBlock
      ? currentProgress.blocks.map((item) => (item.block_id === updatedBlockProgress.block_id ? updatedBlockProgress : item))
      : [...currentProgress.blocks, updatedBlockProgress];

    return {
      ...currentProgress,
      blocks
    };
  };

  const goToSlide = (slide) => {
    if (!slide) {
      navigate(`/dashboard/courses/${id}/placement-test`);
      return;
    }

    navigate(`/dashboard/courses/${id}/blocks/${slide.block_id}?material=${slide.id}`);
  };

  const handleCompleteMaterial = async () => {
    if (!activeSlide || activeSlide.is_completed || isCompleting) {
      return;
    }

    setIsCompleting(true);

    try {
      const payload = await apiRequest(`/courses/materials/${activeSlide.id}/complete`, { method: "POST", token });

      setMaterials((current) =>
        current.map((group) => ({
          ...group,
          materials: group.materials.map((material) =>
            material.id === activeSlide.id ? { ...material, is_completed: true } : material
          )
        }))
      );

      setProgress((current) => updateBlockProgress(current, payload.block_progress));

      if (nextSlide) {
        goToSlide(nextSlide);
      } else {
        navigate(`/dashboard/courses/${id}/placement-test`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsCompleting(false);
    }
  };

  const handleCheckPractice = async (practiceId, answer) => {
    const payload = await apiRequest("/practice/check", {
      method: "POST",
      token,
      body: { practice_id: practiceId, user_answer: answer }
    });

    setProgress((current) => updateBlockProgress(current, payload.block_progress));
    return payload;
  };

  if (loading) {
    return <Loader label="Открываем учебный слайд..." />;
  }

  if (error) {
    return <div className="notification is-danger is-light">{error}</div>;
  }

  if (!activeSlide) {
    return <div className="notification is-warning is-light">Для этого курса пока не найдено теоретических слайдов.</div>;
  }

  return (
    <div className="dashboard-section block-page-shell">
      <section className="glass-panel course-workspace-hero">
        <div className="workspace-copy">
          <span className="section-eyebrow">{course?.title}</span>
          <h1 className="workspace-hero-title">{activeSlide.title}</h1>
          <p className="workspace-hero-description">
            {activeSlide.summary}
          </p>
          <div className="hero-actions">
            <button className="button is-link is-rounded hero-action" type="button" onClick={handleCompleteMaterial} disabled={activeSlide.is_completed || isCompleting}>
              {activeSlide.is_completed ? "Слайд уже изучен" : isCompleting ? "Сохраняем прогресс..." : "Отметить слайд как изученный"}
            </button>
            <Link className="button is-dark is-rounded" to={`/dashboard/courses/${id}`}>
              Назад к курсу
            </Link>
          </div>
        </div>

        <div className="workspace-progress-panel">
          <span className={`progress-badge workspace-status ${activeSlide.is_completed ? "done" : "warning"}`}>
            Слайд {activeSlideIndex + 1} из {slides.length}
          </span>
          <div className="workspace-focus-card">
            <h2 className="workspace-side-title">Где вы сейчас</h2>
            <p className="workspace-side-copy">
              Текущая тема относится к разделу «{activeSlide.block_title}». После завершения этого слайда система переведет вас к следующему
              теоретическому экрану или к итоговому тестированию, если курс уже пройден до конца.
            </p>
          </div>
          <div className="workspace-focus-card">
            <h2 className="workspace-side-title">Общий прогресс по теории</h2>
            <p className="workspace-side-copy">
              Изучено {completedSlides} из {slides.length} теоретических блоков. Прогресс текущего раздела: {activeBlockProgress?.overall_progress || 0}%.
            </p>
            <p className="workspace-side-copy">
              По тестовым заданиям раздела решено {activeBlockProgress?.practice_solved || 0} из {activeBlockProgress?.practice_total || 0}, верно —
              {" "}
              {activeBlockProgress?.practice_correct || 0}.
            </p>
          </div>
        </div>
      </section>

      <div className={`course-ai-dock-shell ${isAiOpen ? "is-open" : ""}`}>
        <div className="course-ai-dock">
          <button
            className="course-ai-dock__launcher"
            type="button"
            onClick={() => setIsAiOpen((value) => !value)}
            aria-expanded={isAiOpen}
            aria-label={isAiOpen ? "Скрыть AI-помощника" : "Открыть AI-помощника"}
          >
            <span className="course-ai-dock__icon">AI</span>
            <div className="course-ai-dock__launcher-copy">
              <strong>Помощник</strong>
              <small>{activeSlide.title}</small>
            </div>
          </button>

          {isAiOpen ? (
            <div className="course-ai-dock__panel">
              <div className="course-ai-dock__panel-top">
                <span className="course-ai-dock__context">{activeSlide.title}</span>
                <button className="course-ai-dock__close" type="button" onClick={() => setIsAiOpen(false)} aria-label="Закрыть AI-помощника">
                  Закрыть
                </button>
              </div>

              <AIChatWidget
                embedded
                hideHeader
                courseId={Number(id)}
                blockId={Number(activeSlide.block_id)}
                materialId={selectedMaterialId || null}
                materialTitle={activeSlide.title}
              />
            </div>
          ) : null}
        </div>
      </div>

      <div className="learning-grid learning-grid--single">
        <div className="learning-main">
          <div className="workspace-utilities">
            <details className="glass-panel collapsible-panel" open>
              <summary className="collapsible-trigger">
                <div className="collapsible-trigger-copy">
                  <span className="section-eyebrow">Маршрут</span>
                  <h3 className="collapsible-title">Прогресс по курсу</h3>
                </div>
                <span className="collapsible-meta">{slideProgressPercent}%</span>
              </summary>

              <div className="collapsible-content">
                <progress className="progress is-link" value={slideProgressPercent} max="100">
                  {slideProgressPercent}%
                </progress>
                {activeBlockProgress ? (
                  <div className="study-progress-strip">
                    <div className="study-progress-item">
                      <div className="study-progress-item__topline">
                        <span>Теория раздела</span>
                        <strong>
                          {activeBlockProgress.materials_completed}/{activeBlockProgress.materials_total}
                        </strong>
                      </div>
                      <progress className="progress is-link study-progress-item__bar" value={activeBlockProgress.theory_progress} max="100">
                        {activeBlockProgress.theory_progress}%
                      </progress>
                    </div>
                    <div className="study-progress-item">
                      <div className="study-progress-item__topline">
                        <span>Тесты раздела</span>
                        <strong>
                          {activeBlockProgress.practice_correct}/{activeBlockProgress.practice_total}
                        </strong>
                      </div>
                      <progress className="progress is-link study-progress-item__bar" value={activeBlockProgress.practice_progress} max="100">
                        {activeBlockProgress.practice_progress}%
                      </progress>
                    </div>
                  </div>
                ) : null}
                <div className="collapsible-stats">
                  <p className="helper-text">Теоретических слайдов пройдено: {completedSlides}</p>
                  <p className="helper-text">Текущий раздел: {activeSlide.block_title}</p>
                  <p className="helper-text">Оценка времени на раздел: {activeSlide.block_estimated_time}</p>
                </div>
              </div>
            </details>
          </div>

          <section className="glass-panel theory-slide-card">
            <div className="theory-slide-card__topline">
              <div>
                <span className="section-eyebrow">Теория</span>
                <h2 className="title is-3 theory-slide-card__title">{activeSlide.title}</h2>
                <p className="card-kicker">{activeSlide.summary}</p>
              </div>
              {activeSlide.is_completed ? <span className="progress-badge done">Изучено</span> : <span className="progress-badge">В процессе</span>}
            </div>

            <div className="theory-slide-card__meta">
              <span className="soft-tag">Слайд {activeSlideIndex + 1}</span>
              <span className="soft-tag">{activeSlide.block_title}</span>
              <span className="soft-tag">{activeSlide.block_estimated_time}</span>
            </div>

            <div className="theory-slide-card__body">
              <p>{activeSlide.content}</p>
              <p>
                В этом фрагменте важно не просто прочитать теорию, а связать ее с общей логикой раздела: {activeSlide.block_description}
              </p>
              <p>
                После чтения можно сразу отметить текущий материал как изученный и перейти дальше. Если потребуется, к этому блоку всегда можно
                вернуться позже и освежить тему перед итоговым тестом.
              </p>
            </div>
          </section>

          {activeSlide.practice_tasks?.length ? (
            <details className="glass-panel collapsible-panel collapsible-panel--accent">
              <summary className="collapsible-trigger">
                <div className="collapsible-trigger-copy">
                  <span className="section-eyebrow">Практика</span>
                  <h3 className="collapsible-title">Задания по текущему разделу</h3>
                </div>
                <span className="collapsible-meta">{activeSlide.practice_tasks.length} шт.</span>
              </summary>

              <div className="collapsible-content">
                <p className="helper-text">
                  Основной маршрут курса теперь идет по теоретическим слайдам, а эта практика остается рядом как дополнительное закрепление по
                  текущей теме без перегруза основного экрана.
                </p>
                <div className="stack-grid">
                  {activeSlide.practice_tasks.map((task) => (
                    <PracticeCard key={task.id} task={task} onCheck={handleCheckPractice} />
                  ))}
                </div>
              </div>
            </details>
          ) : null}

          <section className="glass-panel slide-navigation-panel">
            <SectionHeading
              eyebrow="Навигация"
              title="Продолжение маршрута"
              subtitle="Переходите между теоретическими слайдами по порядку. После последнего материала курс сам приведет вас к итоговому тестированию."
              size="compact"
            />

            <div className="slide-navigation-panel__actions">
              {previousSlide ? (
                <button className="button is-dark is-rounded" type="button" onClick={() => goToSlide(previousSlide)}>
                  Назад к слайду {activeSlideIndex}
                </button>
              ) : (
                <Link className="button is-dark is-rounded" to={`/dashboard/courses/${id}`}>
                  К структуре курса
                </Link>
              )}

              <button className="button is-link is-rounded hero-action" type="button" onClick={() => goToSlide(nextSlide)}>
                {nextSlide ? `Далее к слайду ${activeSlideIndex + 2}` : "Перейти к итоговому тесту"}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
