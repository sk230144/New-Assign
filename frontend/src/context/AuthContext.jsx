import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';

const AuthContext = createContext(null);

const storageKey = 'video-platform-auth';

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(() => {
    const stored = localStorage.getItem(storageKey);
    return stored ? JSON.parse(stored) : { token: null, user: null };
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (authState.token) {
      api.defaults.headers.common.Authorization = `Bearer ${authState.token}`;
      localStorage.setItem(storageKey, JSON.stringify(authState));
    } else {
      delete api.defaults.headers.common.Authorization;
      localStorage.removeItem(storageKey);
    }
  }, [authState]);

  const authenticate = async (mode, payload) => {
    setLoading(true);
    try {
      const { data } = await api.post(`/auth/${mode}`, payload);
      setAuthState(data);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => setAuthState({ token: null, user: null });

  const value = useMemo(
    () => ({
      token: authState.token,
      user: authState.user,
      loading,
      login: (payload) => authenticate('login', payload),
      register: (payload) => authenticate('register', payload),
      logout,
    }),
    [authState, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
