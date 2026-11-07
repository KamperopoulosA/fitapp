import type { AuthUser } from './types';

const TOKEN_KEY = 'density.auth.token';
const USER_KEY = 'density.auth.user';
const DEV_TRUSTED_KEY = 'density.auth.devTrusted';
export const DEV_TRUSTED_ADMIN_TOKEN = 'dev-local-admin-token';

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthSession(token: string, user: AuthUser) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.removeItem(DEV_TRUSTED_KEY);
}

export function setDevTrustedAdminSession() {
  const user: AuthUser = {
    id: 'local-dev-admin',
    email: 'admin@densitycoach.local',
    displayName: 'Local Dev Admin',
    role: 'ADMIN',
  };
  localStorage.setItem(TOKEN_KEY, DEV_TRUSTED_ADMIN_TOKEN);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.setItem(DEV_TRUSTED_KEY, 'true');
  return user;
}

export function getStoredUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function clearAuthSession() {
  window.dispatchEvent(new Event('density-account-locked'));
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(DEV_TRUSTED_KEY);
}

export function isDevTrustedAdminEnabled() {
  return import.meta.env.VITE_DEV_TRUSTED_ADMIN === 'true';
}

export function isDevTrustedAuthToken(token = getAuthToken()) {
  return token === DEV_TRUSTED_ADMIN_TOKEN;
}

export function isDevTrustedAuthSession() {
  return isDevTrustedAdminEnabled() && isDevTrustedAuthToken() && localStorage.getItem(DEV_TRUSTED_KEY) === 'true';
}
