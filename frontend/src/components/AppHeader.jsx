import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const navItems = [
  { to: "/", label: "Главная" },
  { to: "/courses", label: "Курсы" },
  { to: "/faq", label: "FAQ" }
];

export default function AppHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { isAuthenticated, logout } = useAuth();

  return (
    <header className="shell-header">
      <div className="container">
        <nav className="top-nav">
          <Link className="brand-mark" to="/">
            <span className="brand-orb" />
            <div>
              <span className="brand-title">HappyEx</span>
              <span className="brand-subtitle">Подготовка без лишнего стресса</span>
            </div>
          </Link>

          <button
            className="menu-toggle"
            onClick={() => setMenuOpen((value) => !value)}
            type="button"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Закрыть навигацию" : "Открыть навигацию"}
          >
            {menuOpen ? "Закрыть" : "Меню"}
          </button>

          <div className={`top-nav-panel ${menuOpen ? "is-open" : ""}`}>
            <div className="top-nav-links">
              {navItems.map((item) => (
                <NavLink key={item.to} className="nav-pill" to={item.to} onClick={() => setMenuOpen(false)}>
                  {item.label}
                </NavLink>
              ))}
            </div>

            <div className="top-nav-actions">
              {isAuthenticated ? (
                <>
                  <Link className="button is-app" to="/dashboard" onClick={() => setMenuOpen(false)}>
                    Мой кабинет
                  </Link>
                  <button className="button is-app is-app-secondary" onClick={logout} type="button">
                    Выйти
                  </button>
                </>
              ) : (
                <>
                  <Link className="button is-app is-app-secondary" to="/login" onClick={() => setMenuOpen(false)}>
                    Войти
                  </Link>
                  <Link className="button is-app" to="/register" onClick={() => setMenuOpen(false)}>
                    Начать
                  </Link>
                </>
              )}
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}
