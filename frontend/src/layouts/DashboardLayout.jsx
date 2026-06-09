import { Outlet } from "react-router-dom";
import AppFooter from "../components/AppFooter";
import AppHeader from "../components/AppHeader";

export default function DashboardLayout() {
  return (
    <div className="page-shell">
      <AppHeader />
      <main className="main-stage">
        <div className="container">
          <div className="dashboard-shell dashboard-shell--simple">
            <div className="dashboard-main">
              <div className="dashboard-content">
                <Outlet />
              </div>
            </div>
          </div>
        </div>
      </main>
      <AppFooter />
    </div>
  );
}
