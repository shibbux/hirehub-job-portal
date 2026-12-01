import { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('hirehub_user')) || null;
    } catch (_) {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('hirehub_token');
    if (!token) {
      setLoading(false);
      return;
    }
    authApi
      .me()
      .then((fresh) => {
        setUser(fresh);
        localStorage.setItem('hirehub_user', JSON.stringify(fresh));
      })
      .catch(() => {
        localStorage.removeItem('hirehub_token');
        localStorage.removeItem('hirehub_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const persist = (data) => {
    const { token, ...profile } = data;
    localStorage.setItem('hirehub_token', token);
    localStorage.setItem('hirehub_user', JSON.stringify(profile));
    setUser(profile);
    return profile;
  };

  const login = async (email, password) => persist(await authApi.login({ email, password }));
  const register = async (payload) => persist(await authApi.register(payload));

  const logout = () => {
    localStorage.removeItem('hirehub_token');
    localStorage.removeItem('hirehub_user');
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const fresh = await authApi.me();
      setUser(fresh);
      localStorage.setItem('hirehub_user', JSON.stringify(fresh));
    } catch (_) {
      /* keep current state */
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, refreshUser, isEmployer: user?.role === 'employer', isCandidate: user?.role === 'candidate' }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
