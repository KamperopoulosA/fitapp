import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from './AuthProvider';

const authApi = vi.hoisted(() => ({
  getMe: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
}));

vi.mock('./authApi', () => authApi);

let root: Root | undefined;
let container: HTMLDivElement | undefined;

afterEach(() => {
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
  it('clears a runtime login when the API rejects the token', async () => {
    authApi.login.mockResolvedValue({
      token: 'real-token',
      user: {
        id: 'user-1',
        email: 'user@example.com',
        displayName: 'User',
        role: 'USER',
      },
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
});

function Probe() {
  const auth = useAuth();

  return (
    <div>
      <span>{auth.user?.email ?? 'signed-out'}</span>
      <button
        type="button"
        onClick={() => void auth.signIn({ email: 'user@example.com', password: 'password123' })}
      >
        Log in
      </button>
    </div>
  );
}
