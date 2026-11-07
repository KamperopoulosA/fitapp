import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { saveOfflineMutation, listOfflineMutations, removeOfflineMutations } from '../offline/offlineDb';
import { NetworkError } from '../offline/workoutQueue';
import { AuthProvider, useAuth } from './AuthProvider';
import { setAuthSession } from './authStorage';
import { saveOfflinePin } from './offlineUnlock';
import type { AuthUser } from './types';

const authApi = vi.hoisted(() => ({
  getMe: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
}));

vi.mock('./authApi', () => authApi);

let root: Root | undefined;
let container: HTMLDivElement | undefined;

afterEach(async () => {
  const mutationIds = (await listOfflineMutations()).map((mutation) => mutation.clientMutationId);
  await removeOfflineMutations(mutationIds);
  if (root) {
    act(() => root?.unmount());
  }
  localStorage.clear();
  root = undefined;
  container?.remove();
  container = undefined;
  vi.clearAllMocks();
});

function render(ui: ReactNode) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root?.render(ui));
  return container;
}

describe('AuthProvider', () => {
  const user: AuthUser = {
    id: 'user-1',
    email: 'user@example.com',
    displayName: 'User',
    role: 'USER',
  };

  it('clears a runtime login when the API rejects the token', async () => {
    authApi.login.mockResolvedValue({
      token: 'real-token',
      user,
    });

    const view = render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    await act(async () => {
      view.querySelector('button')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(view.textContent).toContain('user@example.com');

    act(() => {
      window.dispatchEvent(new Event('density-auth-rejected'));
    });

    expect(view.textContent).toContain('signed-out');
  });

  it('keeps the cached user locked for offline PIN unlock when /me fails due to network', async () => {
    setAuthSession('cached-token', user);
    await saveOfflinePin(user, '1234');
    authApi.getMe.mockRejectedValue(new NetworkError());

    const view = render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(view.textContent).toContain('user@example.com');
    expect(view.textContent).toContain('offlineLocked');

    await act(async () => {
      view.querySelector('[data-action="unlock"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    await waitForText(view, 'offlineAuthenticated');
  });

  it('clears auth on /me 401 without deleting queued offline mutations', async () => {
    setAuthSession('expired-token', user);
    await saveOfflineMutation({
      clientMutationId: 'mutation-1',
      operation: 'COMPLETE_SESSION',
      localEntityId: 'local-session-1',
      body: { sessionId: 'local-session-1' },
      createdAt: '2026-06-03T10:00:00.000Z',
    });
    authApi.getMe.mockRejectedValue(new ApiError('Unauthorized', 401));

    const view = render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(view.textContent).toContain('signed-out');
    expect(view.textContent).toContain('needsLogin');
    // The queue is hidden while signed out, and restored for its owner after login.
    await expect(listOfflineMutations()).resolves.toEqual([]);
    setAuthSession('renewed-token', user);
    await expect(listOfflineMutations()).resolves.toEqual(expect.arrayContaining([
      expect.objectContaining({ clientMutationId: 'mutation-1' }),
    ]));
  });
});

function Probe() {
  const auth = useAuth();

  return (
    <div>
      <span>{auth.user?.email ?? 'signed-out'}</span>
      <span>{auth.authStatus}</span>
      <button
        type="button"
        onClick={() => void auth.signIn({ email: 'user@example.com', password: 'password123' })}
      >
        Log in
      </button>
      <button
        data-action="unlock"
        type="button"
        onClick={() => void auth.unlockOffline('1234')}
      >
        Unlock
      </button>
    </div>
  );
}

async function waitForText(view: HTMLElement, text: string) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    if (view.textContent?.includes(text)) {
      return;
    }
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
  }
  expect(view.textContent).toContain(text);
}
