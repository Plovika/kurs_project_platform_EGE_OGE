import { Link } from "react-router-dom";
import SectionHeading from "../components/SectionHeading";

const highlights = [
  {
    title: "Короткая теория",
    text: "Материалы открываются как отдельные слайды, чтобы ученик не сталкивался с перегрузом и мог шаг за шагом разбирать тему в удобном темпе."
  },
  {
    title: "Практика сразу после темы",
    text: "После каждой части теории идет практика с мгновенной проверкой. Это помогает сразу закрепить материал и видеть, где именно остается пробел."
  },
  {
    title: "Понятный учебный фокус",
    text: "Входная диагностика, маршрут по слайдам и накопленный прогресс помогают быстрее понять, на каких темах стоит сосредоточиться в первую очередь."
  }
];

const steps = [
  {
    title: "Выберите курс и откройте его",
    text: "После выбора курса вы попадаете в учебную структуру с блоками по темам."
  },
  {
    title: "Пройдите входной тест и начните теорию",
    text: "Входной тест помогает определить стартовый уровень, а затем ученик движется по теоретическим слайдам: одна тема, одна точка фокуса, понятный переход дальше."
  },
  {
    title: "Завершите прохождение курса итоговым тестированием",
    text: "В конце курса можно снова пройти тестирование и сравнить результат, чтобы увидеть прогресс и понять, насколько хорошо усвоены темы."
  }
];

export default function HomePage() {
  return (
    <>
      <section className="container hero-grid">
        <div className="hero-copy">
          <span className="section-eyebrow">Подготовка без перегруза</span>
          <h1 className="hero-title">Все для подготовки к ЕГЭ и ОГЭ в одном месте.</h1>
          <p className="hero-text">
            Платформа помогает учиться по понятному сценарию: выбрать курс, пройти входной тест, проходить теоретические слайды,
              закреплять каждую тему практикой и видеть прогресс.
          </p>

          <div className="hero-metrics">
            <div className="metric-card glass-panel">
              <strong>3</strong>
              <span>готовых курса для старта</span>
            </div>
            <div className="metric-card glass-panel">
              <strong>100%</strong>
              <span>бесплатный доступ</span>
            </div>
            <div className="metric-card glass-panel">
              <strong>AI</strong>
              <span>помощь по теме в моменте</span>
            </div>
          </div>
            <div className="hero-actions">

                <Link className="button is-dark is-rounded is-medium" to="/courses">
                    Посмотреть курсы
                </Link>
            </div>
        </div>

        <div className="hero-visual glass-panel">
          <span className="section-eyebrow">Что получает ученик</span>
          <div className="hero-stack">
            {highlights.map((item) => (
              <div key={item.title} className="floating-note">
                <strong>{item.title}</strong>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container section-block">
        <SectionHeading
          eyebrow="Как это работает"
          title="Три этапа до понятной подготовки"
          subtitle="Каждый шаг выстроен как отдельный этап учебного маршрута, чтобы пользователь видел структуру и не терялся по ходу курса."
        />
        <div className="timeline-grid">
          {steps.map((item, index) => (
            <article key={item.title} className="timeline-card glass-panel">
              <span className="timeline-step">{index + 1}</span>
              <strong>{item.title}</strong>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
