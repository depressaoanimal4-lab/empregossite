import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../services/api';
import { Company, UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  candidate: Record<string, unknown> | null;
  company: Company | null;
  unreadNotifications: number;
  loading: boolean;
  refreshUser: () => Promise<void>;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (payload: Record<string, unknown>) => Promise<UserProfile>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [candidate, setCandidate] = useState<Record<string, unknown> | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setCandidate(null);
      setCompany(null);
      setUnreadNotifications(0);
      setLoading(false);
      return;
    }
    try {
      const data = await api.me();
      setUser(data.user);
      setCandidate(data.candidate);
      setCompany(data.company);
      setUnreadNotifications(data.unreadNotifications || 0);
    } catch {
      setStoredToken(null);
      setUser(null);
      setCandidate(null);
      setCompany(null);
      setUnreadNotifications(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await api.login(email, password);
    setStoredToken(res.token);
    await refreshUser();
    return res.user;
  };

  const register = async (payload: Record<string, unknown>) => {
    const res = await api.register(payload);
    setStoredToken(res.token);
    await refreshUser();
    return res.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setCandidate(null);
    setCompany(null);
    setUnreadNotifications(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        candidate,
        company,
        unreadNotifications,
        loading,
        refreshUser,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}
