import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setAuthSession } from '../auth/authStorage';
import { apiRequest } from './client';

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => false,
  },
}));

describe('apiRequest', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ ok: true }),
    }));
  });

  it('keeps auth and default headers when callers pass custom headers', async () => {
    setAuthSession('real-token', {
      id: 'user-1',
      email: 'user@example.com',
      displayName: 'User',
      role: 'USER',
    });

    await apiRequest('/api/v1/templates', {
      headers: {
        'X-Trace-Id': 'trace-1',
      },
    });

    const [, init] = vi.mocked(fetch).mock.calls[0] ?? [];
    const headers = new Headers(init?.headers);

    expect(headers.get('Authorization')).toBe('Bearer real-token');
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(headers.get('X-Trace-Id')).toBe('trace-1');
  });

  it('rejects a response if accounts change while its body is decoding', async () => {
    const user = { id: 'a', email: 'a@test.com', displayName: 'A', role: 'USER' as const };
    setAuthSession('token-a', user);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => {
      setAuthSession('token-b', { ...user, id: 'b' }); return { private: 'account-a' };
    } }));
    await expect(apiRequest('/api/v1/training/history')).rejects.toMatchObject({ status: 409 });
  });
});
