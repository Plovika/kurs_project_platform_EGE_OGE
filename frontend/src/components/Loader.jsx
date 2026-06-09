export default function Loader({ label = "Загружаем данные..." }) {
  return (
    <div className="loader-wrap">
      <span className="loader-ring" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

