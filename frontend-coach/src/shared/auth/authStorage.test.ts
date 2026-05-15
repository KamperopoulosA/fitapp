import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAuthSession,
  DEV_TRUSTED_ADMIN_TOKEN,
  getAuthToken,
  getStoredUser,
  isDevTrustedAdminEnabled,
  isDevTrustedAuthSession,
  setAuthSession,
  setDevTrustedAdminSession,
} from './authStorage';

describe('auth storage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.unstubAllEnvs();
  });

  it('stores a normal auth session and clears dev trusted state', () => {
    localStorage.setItem('density.auth.devTrusted', 'true');

    setAuthSession('real-token', {
      id: 'user-1',
      email: 'user@example.com',
      displayName: 'User',
      role: 'USER',
    });

    expect(getAuthToken()).toBe('real-token');
    expect(getStoredUser()?.role).toBe('USER');
    expect(isDevTrustedAuthSession()).toBe(false);
  });

  it('creates a local dev admin session only when the env flag is enabled', () => {
    vi.stubEnv('VITE_DEV_TRUSTED_ADMIN', 'true');

    const user = setDevTrustedAdminSession();

    expect(isDevTrustedAdminEnabled()).toBe(true);
    expect(getAuthToken()).toBe(DEV_TRUSTED_ADMIN_TOKEN);
    expect(user.role).toBe('ADMIN');
    expect(getStoredUser()?.email).toBe('admin@densitycoach.local');
    expect(isDevTrustedAuthSession()).toBe(true);
  });

  it('removes stored auth data on clear', () => {
    vi.stubEnv('VITE_DEV_TRUSTED_ADMIN', 'true');
    setDevTrustedAdminSession();

    clearAuthSession();

    expect(getAuthToken()).toBeNull();
    expect(getStoredUser()).toBeNull();
    expect(isDevTrustedAuthSession()).toBe(false);
  });
});
