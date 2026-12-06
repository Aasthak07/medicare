import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import {
  api,
  getAuthToken,
  registerUnauthorizedHandler,
  setAuthToken,
} from '../lib/api.js';
import { useToast } from './ToastContext.jsx';

const AuthContext = createContext(null);

const ROLE_DASHBOARD_MAP = {
  PATIENT: '/patient',
  DOCTOR: '/doctor',
  PHARMACIST: '/pharmacist',
  ADMIN: '/admin',
};

export function getDashboardPathForRole(role) {
  return ROLE_DASHBOARD_MAP[role] || '/login';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getAuthToken()));
  const navigate = useNavigate();
  const toast = useToast();

  const logout = useCallback(
    (options = { redirect: true, silent: false }) => {
      setAuthToken(null);
      setUser(null);
      if (!options.silent) {
        toast.info('Signed out of MediCare.');
      }
      if (options.redirect) {
        navigate('/login', { replace: true });
      }
    },
    [navigate, toast]
  );

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setUser(null);
      toast.error('Session expired. Please sign in again.');
      navigate('/login', { replace: true });
    });
    return () => registerUnauthorizedHandler(null);
  }, [navigate, toast]);

  const refreshUser = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      return data.user;
    } catch {
      setAuthToken(null);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (getAuthToken()) {
      refreshUser();
    } else {
      setLoading(false);
    }
  }, [refreshUser]);

  const login = useCallback(async ({ email, password }) => {
    const { data } = await api.post('/auth/login', { email, password });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async ({ name, email, password, phone }) => {
    const { data } = await api.post('/auth/register', {
      name,
      email,
      password,
      phone,
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      refreshUser,
      setUser,
    }),
    [user, loading, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
