import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
  fetchMeRequest,
  getStoredToken,
  googleLoginRequest,
  loginRequest,
  registerRequest,
  setUnauthorizedHandler,
} from '../api/http.js';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => {
    const storedToken = getStoredToken();
    return storedToken ? readStoredUser() : null;
  });
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  const persistSession = useCallback((nextToken, nextUser) => {
    setToken(nextToken);
    setUser(nextUser);
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    } catch {
      // Ignore storage quota errors
    }
    if (typeof window !== 'undefined') {
      window.postMessage(
        { type: 'JOBTRACK_AUTH_SYNC', token: nextToken, user: nextUser },
        window.location.origin
      );
    }
  }, []);

  const logout = useCallback(() => {
    setToken('');
    setUser(null);
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
    if (typeof window !== 'undefined') {
      window.postMessage({ type: 'JOBTRACK_AUTH_LOGOUT' }, window.location.origin);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Validate any stored token once on mount
  useEffect(() => {
    const storedToken = getStoredToken();
    if (!storedToken) return undefined;

    const controller = new AbortController();

    fetchMeRequest({ token: storedToken, signal: controller.signal })
      .then((data) => {
        if (data?.user) {
          persistSession(storedToken, data.user);
        }
        setLoading(false);
      })
      .catch((error) => {
        if (error.name === 'AbortError') return;
        if (error.status === 401) {
          logout();
        }
        setLoading(false);
      });

    return () => controller.abort();
  }, [logout, persistSession]);

  const login = useCallback(
    async (email, password) => {
      const data = await loginRequest(email, password);
      persistSession(data.token, data.user);
      return data.user;
    },
    [persistSession]
  );

  const register = useCallback(
    async (name, email, password) => {
      const data = await registerRequest(name, email, password);
      persistSession(data.token, data.user);
      return data.user;
    },
    [persistSession]
  );

  const loginWithGoogle = useCallback(
    async (credential) => {
      const data = await googleLoginRequest(credential);
      persistSession(data.token, data.user);
      return data.user;
    },
    [persistSession]
  );

  return (
    <AuthContext.Provider
      value={{ user, token, loading, login, register, loginWithGoogle, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
