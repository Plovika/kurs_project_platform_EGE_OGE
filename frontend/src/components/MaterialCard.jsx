export default function MaterialCard({ material, onComplete, onAsk }) {
  return (
    <article className="glass-panel material-card">
      <div className="is-flex is-justify-content-space-between is-align-items-flex-start is-flex-wrap-wrap gap-12">
        <div>
          <h4 className="title is-5 mb-2">{material.title}</h4>
          <p className="card-kicker mb-3">{material.summary}</p>
        </div>
        {material.is_completed ? <span className="progress-badge done">Изучено</span> : <span className="progress-badge">Теория</span>}
      </div>
      <div className="content rich-content">
        <p>{material.content}</p>
      </div>
      <div className="is-flex is-justify-content-space-between is-align-items-center is-flex-wrap-wrap gap-12">
        <button className="button is-link is-light is-rounded" onClick={() => onAsk(material.id)}>
          Спросить AI по теме
        </button>
        <button
          className="button is-dark is-rounded"
          disabled={material.is_completed}
          onClick={() => onComplete(material.id)}
        >
          {material.is_completed ? "Уже отмечено" : "Отметить как изученный"}
        </button>
      </div>
    </article>
  );
}

