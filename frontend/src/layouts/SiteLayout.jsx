import { Outlet } from "react-router-dom";
import AppFooter from "../components/AppFooter";
import AppHeader from "../components/AppHeader";

export default function SiteLayout() {
  return (
    <div className="page-shell">
      <AppHeader />

      <main className="main-stage">
        <Outlet />
      </main>

      <AppFooter />
    </div>
  );
}
