import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const footerLinks = [
  { to: "/", label: "Главная" },
  { to: "/courses", label: "Курсы" },
  { to: "/faq", label: "FAQ" }
];

export default function AppFooter() {
  const { isAuthenticated } = useAuth();

  return (
    <footer className="shell-footer">
      <div className="container">
        <div className="footer-panel">
          <Link className="footer-brand" to="/">
            <span className="brand-orb brand-orb--small" />
            <div>
              <span className="brand-title">HappyEx</span>
            </div>
          </Link>

          <p className="footer-copy">
            Качественная подготовка к экзамену: курс, практика, прогресс и AI-помощник :)
          </p>


        </div>
      </div>
    </footer>
  );
}
