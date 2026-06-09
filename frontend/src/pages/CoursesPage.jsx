import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";
import CourseCard from "../components/CourseCard";
import Loader from "../components/Loader";
import SectionHeading from "../components/SectionHeading";

const libraryHighlights = [
  { value: "3", label: "готовых курса для старта" },
  { value: "1", label: "единый кабинет для прогресса" },
  { value: "AI", label: "подсказки по теме в моменте" }
];

export default function CoursesPage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest("/courses")
      .then(setCourses)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="container section-block">
      <div className="catalog-hero catalog-hero--single">
        <div className="glass-panel catalog-hero__copy">
          <SectionHeading
            eyebrow="Каталог курсов"
            title="Все направления доступны бесплатно"
            subtitle="Выбирайте предмет, смотрите структуру курса и переходите к изучению без лишних шагов."
          />
          <div className="library-metrics">
            {libraryHighlights.map((item) => (
              <article key={item.label} className="library-metric">
                <strong>{item.value}</strong>
                <span>{item.label}</span>
              </article>
            ))}
          </div>
        </div>
      </div>

      {loading ? <Loader /> : null}
      {error ? <div className="notification is-danger is-light">{error}</div> : null}
      {!loading && !error ? (
        <div className="course-grid">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      ) : null}
    </section>
  );
}
