import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiError } from '../api/client';
import { NetworkError } from '../offline/workoutQueue';
import { getMe, login, register, type LoginInput, type RegisterInput } from './authApi';
import {
  clearAuthSession,
  getAuthToken,
  getStoredUser,
  isDevTrustedAuthSession,
  setAuthSession,
  setDevTrustedAdminSession,
} from './authStorage';
import {
  clearOfflineUnlock,
  hasOfflineUnlockFor,
  saveOfflinePin,
  verifyOfflinePin,
} from './offlineUnlock';
import type { AuthUser } from './types';

export type AuthStatus =
  | 'loading'
  | 'unauthenticated'
  | 'onlineAuthenticated'
  | 'offlineLocked'
  | 'offlineAuthenticated'
  | 'needsLogin'
  | 'syncBlockedNeedsLogin';

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  devTrusted: boolean;
  authStatus: AuthStatus;
  onlineAuthenticated: boolean;
  offlineLocked: boolean;
  offlineAuthenticated: boolean;
  needsLogin: boolean;
  syncBlockedNeedsLogin: boolean;
  offlineUnlockAvailable: boolean;
  offlinePinSetupRequired: boolean;
  signIn: (input: LoginInput) => Promise<void>;
  signUp: (input: RegisterInput) => Promise<void>;
  setupOfflinePin: (pin: string) => Promise<void>;
  unlockOffline: (pin: string) => Promise<void>;
  continueAsDevTrustedAdmin: () => void;
  connectRealAccount: () => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const storedUser = getStoredUser();
  const storedToken = getAuthToken();
  const [user, setUser] = useState<AuthUser | null>(storedToken ? storedUser : null);
  const [devTrusted, setDevTrusted] = useState(isDevTrustedAuthSession());
  const [authStatus, setAuthStatus] = useState<AuthStatus>(
    storedToken && !isDevTrustedAuthSession()
      ? 'loading'
      : storedToken && storedUser
        ? 'onlineAuthenticated'
        : 'unauthenticated',
  );
  const [offlineUnlockAvailable, setOfflineUnlockAvailable] = useState(Boolean(storedUser && hasOfflineUnlockFor(storedUser.id)));
  const [offlinePinSetupRequired, setOfflinePinSetupRequired] = useState(false);
  const loading = authStatus === 'loading';

  useEffect(() => {
    let active = true;
    const onRejected = () => {
      const rejectedUser = getStoredUser();
      clearAuthSession();
      clearOfflineUnlock(rejectedUser?.id);
      setUser(null);
      setDevTrusted(false);
      setOfflineUnlockAvailable(false);
      setOfflinePinSetupRequired(false);
      setAuthStatus('syncBlockedNeedsLogin');
    };
    window.addEventListener('density-auth-rejected', onRejected);

    if (isDevTrustedAuthSession()) {
      setDevTrusted(true);
      setAuthStatus('onlineAuthenticated');
    } else if (!getAuthToken()) {
      setAuthStatus('unauthenticated');
    } else {
      const cachedUser = getStoredUser();
      getMe()
        .then((nextUser) => {
          if (active) {
            setUser(nextUser);
            setAuthStatus('onlineAuthenticated');
            setOfflineUnlockAvailable(hasOfflineUnlockFor(nextUser.id));
            setOfflinePinSetupRequired(!hasOfflineUnlockFor(nextUser.id));
          }
        })
        .catch((error) => {
          if (active) {
            if (error instanceof NetworkError && cachedUser) {
              const hasUnlock = hasOfflineUnlockFor(cachedUser.id);
              setUser(hasUnlock ? cachedUser : null);
              setOfflineUnlockAvailable(hasUnlock);
              setOfflinePinSetupRequired(false);
              setAuthStatus(hasUnlock ? 'offlineLocked' : 'needsLogin');
              return;
            }

            if (error instanceof ApiError && error.status === 401) {
              clearOfflineUnlock(cachedUser?.id);
              clearAuthSession();
              setUser(null);
              setOfflineUnlockAvailable(false);
              setOfflinePinSetupRequired(false);
              setAuthStatus('needsLogin');
              return;
            }

            clearAuthSession();
            setUser(null);
            setOfflineUnlockAvailable(false);
            setOfflinePinSetupRequired(false);
            setAuthStatus('needsLogin');
          }
        })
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
      authStatus,
      onlineAuthenticated: authStatus === 'onlineAuthenticated',
      offlineLocked: authStatus === 'offlineLocked',
      offlineAuthenticated: authStatus === 'offlineAuthenticated',
      needsLogin: authStatus === 'needsLogin' || authStatus === 'syncBlockedNeedsLogin',
      syncBlockedNeedsLogin: authStatus === 'syncBlockedNeedsLogin',
      offlineUnlockAvailable,
      offlinePinSetupRequired,
      async signIn(input) {
        const response = await login(input);
        setAuthSession(response.token, response.user);
        setDevTrusted(false);
        setUser(response.user);
        setAuthStatus('onlineAuthenticated');
        setOfflineUnlockAvailable(hasOfflineUnlockFor(response.user.id));
        setOfflinePinSetupRequired(!hasOfflineUnlockFor(response.user.id));
      },
      async signUp(input) {
        const response = await register(input);
        setAuthSession(response.token, response.user);
        setDevTrusted(false);
        setUser(response.user);
        setAuthStatus('onlineAuthenticated');
        setOfflineUnlockAvailable(hasOfflineUnlockFor(response.user.id));
        setOfflinePinSetupRequired(!hasOfflineUnlockFor(response.user.id));
      },
      async setupOfflinePin(pin) {
        if (!user) {
          throw new Error('Log in online before enabling offline unlock.');
        }
        await saveOfflinePin(user, pin);
        setOfflineUnlockAvailable(true);
        setOfflinePinSetupRequired(false);
      },
      async unlockOffline(pin) {
        const cachedUser = user ?? getStoredUser();
        if (!cachedUser) {
          throw new Error('No cached account is available on this device.');
        }
        const result = await verifyOfflinePin(cachedUser.id, pin);
        if (!result.ok) {
          throw new Error(result.message);
        }
        setUser(cachedUser);
        setOfflineUnlockAvailable(true);
        setOfflinePinSetupRequired(false);
        setAuthStatus('offlineAuthenticated');
      },
      continueAsDevTrustedAdmin() {
        const nextUser = setDevTrustedAdminSession();
        setDevTrusted(true);
        setUser(nextUser);
        setAuthStatus('onlineAuthenticated');
        setOfflineUnlockAvailable(false);
        setOfflinePinSetupRequired(false);
      },
      connectRealAccount() {
        const currentUser = getStoredUser();
        clearAuthSession();
        clearOfflineUnlock(currentUser?.id);
        setDevTrusted(false);
        setUser(null);
        setAuthStatus('unauthenticated');
        setOfflineUnlockAvailable(false);
        setOfflinePinSetupRequired(false);
        window.history.replaceState(null, '', '/login');
      },
      signOut() {
        const currentUser = getStoredUser();
        clearAuthSession();
        clearOfflineUnlock(currentUser?.id);
        setDevTrusted(false);
        setUser(null);
        setAuthStatus('unauthenticated');
        setOfflineUnlockAvailable(false);
        setOfflinePinSetupRequired(false);
      },
    }),
    [authStatus, devTrusted, loading, offlinePinSetupRequired, offlineUnlockAvailable, user],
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
