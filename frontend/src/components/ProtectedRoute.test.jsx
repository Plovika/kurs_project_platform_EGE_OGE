import { test, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import { AuthContext } from "../contexts/AuthContext";

function renderWithAuth(value) {
  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Routes>
          <Route path="/login" element={<div>Login page</div>} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <div>Private content</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

test("redirects unauthenticated user to login", () => {
  renderWithAuth({ loading: false, isAuthenticated: false });
  expect(screen.getByText("Login page")).toBeInTheDocument();
});

test("renders protected content for authenticated user", () => {
  renderWithAuth({ loading: false, isAuthenticated: true });
  expect(screen.getByText("Private content")).toBeInTheDocument();
});
