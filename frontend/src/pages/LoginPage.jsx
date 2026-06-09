import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const destination = location.state?.from || "/dashboard";

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await login(form);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="container auth-wrap">
      <div className="auth-shell">
        <aside className="glass-panel auth-aside">
          <span className="section-eyebrow">Вход</span>
          <h1 className="title is-3 mt-2">Возвращаемся к подготовке</h1>
          <p className="card-copy">
            Войдите в кабинет, чтобы продолжить обучение с того места, где остановились.
          </p>

          <div className="info-list">
            <div className="info-list__item">
              <span className="info-list__marker" aria-hidden="true">
                •
              </span>
              <p>Доступ к подключенным курсам и истории прогресса в одном месте.</p>
            </div>
            <div className="info-list__item">
              <span className="info-list__marker" aria-hidden="true">
                •
              </span>
              <p>Спокойная подготовка в любое время суток за счет AI-помощника.</p>
            </div>
            <div className="info-list__item">
              <span className="info-list__marker" aria-hidden="true">
                •
              </span>
              <p>Единая навигация и спокойная визуальная среда для фокусной работы.</p>
            </div>
          </div>
        </aside>

        <form className="glass-panel auth-card" onSubmit={handleSubmit}>
          <span className="section-eyebrow">Авторизация</span>
          <h2 className="title is-3 mt-3">Войти в аккаунт</h2>
          <p className="card-copy mb-5">Введите почту и пароль, чтобы открыть сохраненный прогресс и курсы.</p>

          <div className="field">
            <label className="label">Email</label>
            <div className="control">
              <input
                className="input"
                type="email"
                placeholder="name@example.com"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                required
              />
            </div>
          </div>

          <div className="field">
            <label className="label">Пароль</label>
            <div className="control">
              <input
                className="input"
                type="password"
                minLength="6"
                placeholder="Введите пароль"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                required
              />
            </div>
          </div>

          {error ? <div className="notification is-danger is-light">{error}</div> : null}
          <button className="button is-link is-rounded is-fullwidth is-medium" type="submit" disabled={loading}>
            {loading ? "Входим..." : "Войти"}
          </button>

          <p className="helper-text mt-4 auth-link-row">
            Нет аккаунта? <Link to="/register">Создать бесплатно</Link>
          </p>
        </form>
      </div>
    </section>
  );
}
