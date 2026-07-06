'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  AuthUser,
  getStoredUser,
  login as apiLogin,
  logout as apiLogout,
  register as apiRegister,
} from '@/lib/auth';

interface AuthContextValue {
  user: AuthUser | null;
  ready: boolean; // já hidratou do localStorage
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>');
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setUser(getStoredUser());
    setReady(true);
  }, []);

  const login = async (email: string, password: string) => {
    setUser(await apiLogin(email, password));
  };
  const register = async (name: string, email: string, password: string) => {
    setUser(await apiRegister(name, email, password));
  };
  const logout = () => {
    apiLogout();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, ready, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
