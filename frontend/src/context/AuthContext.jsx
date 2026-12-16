import { createContext, useContext, useEffect, useState } from "react";
import { api, clearToken, getToken } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    let ignore = false;
    api
      .me()
      .then((profile) => {
        if (!ignore) setUser(profile);
      })
      .catch((error) => {
        if (ignore) return;
        if (error?.response?.status === 401) clearToken();
        else setSessionError(true);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => { ignore = true; };
  }, [attempt]);

  const retrySession = () => {
    setSessionError(false);
    setLoading(true);
    setAttempt((previous) => previous + 1);
  };

  const login = async (email, password) => {
    await api.login(email, password);
    setUser(await api.me());
  };

  const register = async (email, password, name) => {
    await api.register(email, password, name);
    await login(email, password);
  };

  const logout = () => {
    clearToken();
    setUser(null);
    setSessionError(false);
    setLoading(false);
  };

  return (
    <AuthContext.Provider value={{ user, loading, sessionError, retrySession, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
