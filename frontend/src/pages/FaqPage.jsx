import SectionHeading from "../components/SectionHeading";

const faqItems = [
  {
    question: "Нужно ли платить за курс?",
    answer: "Нет. В текущей версии проекта курсы, теория, практика, прогресс и AI-оболочка доступны без оплаты."
  },
  {
    question: "Что происходит после регистрации?",
    answer: "Вы добавляете курс в кабинет, проходите входной тест, изучаете материалы по слайдам, решаете практику и видите прогресс по всему курсу."
  },
  {
    question: "Как работает практика?",
    answer: "Вы вводите ответ прямо в карточке задания, система сразу сравнивает его с правильным вариантом, показывает пояснение и обновляет прогресс."
  },
  {
    question: "Зачем нужен AI-помощник?",
    answer: "AI помогает разобрать конкретный материал или трудное задание, когда нужен быстрый и понятный комментарий без долгого поиска объяснений."
  }
];

export default function FaqPage() {
  return (
    <section className="container section-block">
      <div className="faq-layout">
        <div className="faq-main">
          <SectionHeading
            eyebrow="FAQ"
            title="Частые вопросы по работе платформы"
            subtitle="Короткие ответы на важные вещи: что бесплатно, как работает автопроверка и где сохраняется прогресс."
          />
          <div className="faq-stack">
            {faqItems.map((item) => (
              <details key={item.question} className="glass-panel faq-item">
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>

        <aside className="glass-panel faq-callout">
          <span className="section-eyebrow">Важно знать</span>
          <h3 className="title is-4">Поддержка без лишних сложностей</h3>
          <p className="card-copy">
            Платформа построена так, чтобы ученик быстро понимал следующий шаг: выбрать курс, пройти диагностику, изучить тему и увидеть результат.
          </p>
          <div className="info-list">
            <div className="info-list__item">
              <span className="info-list__marker" aria-hidden="true">
                •
              </span>
              <p>Вопросы собраны в одном месте и не разрастаются в длинную перегруженную справку.</p>
            </div>
            <div className="info-list__item">
              <span className="info-list__marker" aria-hidden="true">
                •
              </span>
              <p>Формулировки короткие и понятные, чтобы важная информация считывалась быстро.</p>
            </div>
            <div className="info-list__item">
              <span className="info-list__marker" aria-hidden="true">
                •
              </span>
              <p>Если функция уже есть на платформе, ее можно найти без обхода лишних страниц и ссылок.</p>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
