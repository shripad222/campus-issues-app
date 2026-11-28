import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  switchDemoUser: (email: string) => Promise<void>;
  demoApprove: (target: { user_id?: number; identifier?: string; email?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Only check session on initial mount, NOT on every login
  useEffect(() => {
    async function initSession() {
      const savedToken = localStorage.getItem('token');
      if (savedToken) {
        try {
          const me = await api.getMe();
          setUser(me);
          setToken(savedToken);
        } catch (err) {
          console.error("Session expired or invalid:", err);
          localStorage.removeItem('token');
          setToken(null);
          setUser(null);
        }
      }
      setIsLoading(false);
    }
    initSession();
  }, []);

  const DEMO_EMAILS = [
    'rahul.sharma@college.edu', 'priya.patel@college.edu', 'aditya.rao@college.edu',
    'ananya.sen@college.edu', 'vikram.malhotra@college.edu', 'elec.head@college.edu',
    'it.head@college.edu', 'sunil.elec@college.edu', 'ramesh.elec@college.edu',
    'neha.it@college.edu', 'karthik.it@college.edu', 'dean@college.edu', 'vicedean@college.edu'
  ];

  const trackCustomAccount = (u: User) => {
    if (!DEMO_EMAILS.includes(u.email)) {
      localStorage.setItem('customUserAccount', JSON.stringify({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        identifier: u.identifier
      }));
    }
  };

  const login = async (email: string, password: string) => {
    const res = await api.login(email, password);
    localStorage.setItem('token', res.access_token);
    setToken(res.access_token);
    setUser(res.user);
    trackCustomAccount(res.user);
  };

  const register = async (data: any) => {
    const res = await api.register(data);
    localStorage.setItem('token', res.access_token);
    setToken(res.access_token);
    setUser(res.user);
    trackCustomAccount(res.user);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  const switchDemoUser = async (email: string) => {
    try {
      const res = await api.switchUser(email);
      localStorage.setItem('token', res.access_token);
      setToken(res.access_token);
      setUser(res.user);
    } catch {
      await login(email, 'password123');
    }
  };

  const demoApprove = async (target: { user_id?: number; identifier?: string; email?: string }) => {
    const res = await api.demoApproveAccount(target);
    localStorage.setItem('token', res.access_token);
    setToken(res.access_token);
    setUser(res.user);
    trackCustomAccount(res.user);
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout, switchDemoUser, demoApprove }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
