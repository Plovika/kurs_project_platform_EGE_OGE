import { createContext, useEffect, useMemo, useState } from "react";
import { apiRequest } from "../api/client";

const TOKEN_KEY = "happyex_token";
const USER_KEY = "happyex_user";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    apiRequest("/auth/me", { token })
      .then((payload) => {
        if (!cancelled) {
          setUser(payload);
          localStorage.setItem(USER_KEY, JSON.stringify(payload));
        }
      })
      .catch(() => {
        if (!cancelled) {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const saveAuth = (payload) => {
    setToken(payload.access_token);
    setUser(payload.user);
    localStorage.setItem(TOKEN_KEY, payload.access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(payload.user));
  };

  const login = async (credentials) => {
    const payload = await apiRequest("/auth/login", { method: "POST", body: credentials });
    saveAuth(payload);
    return payload;
  };

  const register = async (credentials) => {
    const payload = await apiRequest("/auth/register", { method: "POST", body: credentials });
    saveAuth(payload);
    return payload;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  };

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      isAuthenticated: Boolean(token),
      login,
      register,
      logout
    }),
    [loading, token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

