import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getMe, login, register, type LoginInput, type RegisterInput } from './authApi';
import {
  clearAuthSession,
  getAuthToken,
  getStoredUser,
  isDevTrustedAuthSession,
  setAuthSession,
  setDevTrustedAdminSession,
} from './authStorage';
import type { AuthUser } from './types';

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  devTrusted: boolean;
  signIn: (input: LoginInput) => Promise<void>;
  signUp: (input: RegisterInput) => Promise<void>;
  continueAsDevTrustedAdmin: () => void;
  connectRealAccount: () => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(getStoredUser());
  const [devTrusted, setDevTrusted] = useState(isDevTrustedAuthSession());
  const [loading, setLoading] = useState(Boolean(getAuthToken()) && !isDevTrustedAuthSession());

  useEffect(() => {
    let active = true;
    const onRejected = () => {
      clearAuthSession();
      setUser(null);
      setDevTrusted(false);
    };
    window.addEventListener('density-auth-rejected', onRejected);

    if (isDevTrustedAuthSession()) {
      setDevTrusted(true);
      setLoading(false);
    } else if (!getAuthToken()) {
      setLoading(false);
    } else {
      getMe()
        .then((nextUser) => {
          if (active) {
            setUser(nextUser);
          }
        })
        .catch(() => {
          clearAuthSession();
          if (active) {
            setUser(null);
          }
        })
        .finally(() => {
          if (active) {
            setLoading(false);
          }
        });
    }

    return () => {
      active = false;
      window.removeEventListener('density-auth-rejected', onRejected);
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      devTrusted,
      async signIn(input) {
        const response = await login(input);
        setAuthSession(response.token, response.user);
        setDevTrusted(false);
        setUser(response.user);
      },
      async signUp(input) {
        const response = await register(input);
        setAuthSession(response.token, response.user);
        setDevTrusted(false);
        setUser(response.user);
      },
      continueAsDevTrustedAdmin() {
        const nextUser = setDevTrustedAdminSession();
        setDevTrusted(true);
        setUser(nextUser);
      },
      connectRealAccount() {
        clearAuthSession();
        setDevTrusted(false);
        setUser(null);
        window.history.replaceState(null, '', '/login');
      },
      signOut() {
        clearAuthSession();
        setDevTrusted(false);
        setUser(null);
      },
    }),
    [devTrusted, loading, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return value;
}
