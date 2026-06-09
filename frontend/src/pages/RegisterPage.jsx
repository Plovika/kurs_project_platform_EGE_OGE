import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await register(form);
      navigate("/dashboard", { replace: true });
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
          <span className="section-eyebrow">Регистрация</span>
          <h1 className="title is-3 mt-3 ">Создайте аккаунт и начните подготовку прямо сейчас!</h1>
          <p className="card-copy">
            После регистрации вы сможете подключить курс, пройти входной тест и просматривать прогресс.
          </p>

          <div className="info-list">
            <div className="info-list__item">
              <span className="info-list__marker" aria-hidden="true">
                •
              </span>
              <p>Один аккаунт для курсов, результатов тестов, практики и AI-помощника.</p>
            </div>
            <div className="info-list__item">
              <span className="info-list__marker" aria-hidden="true">
                •
              </span>
              <p>Комфортный личный кабинет,в котором можно легко продолжить учебу в любой момент.</p>
            </div>
            <div className="info-list__item">
              <span className="info-list__marker" aria-hidden="true">
                •
              </span>
              <p>Легкое пользование платформой: регистрация, выбор курса, входной тест, теоретические блоки и итоговая проверка.</p>
            </div>
          </div>
        </aside>

        <form className="glass-panel auth-card" onSubmit={handleSubmit}>
          <span className="section-eyebrow">Аккаунт</span>
          <h2 className="title is-3 mt-3">Создать профиль</h2>
          <p className="card-copy mb-5">Заполните короткую форму, чтобы перейти в кабинет и начать обучение.</p>

          <div className="field">
            <label className="label">Имя</label>
            <div className="control">
              <input
                className="input"
                placeholder="Как к вам обращаться"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                required
              />
            </div>
          </div>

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
                placeholder="Минимум 6 символов"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                required
              />
            </div>
          </div>

          {error ? <div className="notification is-danger is-light">{error}</div> : null}
          <button className="button is-link is-rounded is-fullwidth is-medium" type="submit" disabled={loading}>
            {loading ? "Создаем аккаунт..." : "Зарегистрироваться"}
          </button>

          <p className="helper-text mt-4 auth-link-row">
            Уже есть аккаунт? <Link to="/login">Войти</Link>
          </p>
        </form>
      </div>
    </section>
  );
}
