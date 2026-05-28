import { act, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../shared/api/client';
import type { SessionDto } from '../../shared/api/dtos';
import { useStartSessionMutation } from './hooks';
import type { WorkoutTemplate } from './types';

const sessionApi = vi.hoisted(() => ({
  cancelSession: vi.fn(),
  getActiveSession: vi.fn(),
  startSession: vi.fn(),
}));

vi.mock('../active-session/api/sessionsApi', () => sessionApi);

let root: Root | undefined;
let container: HTMLDivElement | undefined;

afterEach(() => {
  if (root) {
    act(() => root?.unmount());
  }
  root = undefined;
  container?.remove();
  container = undefined;
  vi.clearAllMocks();
});

function render(ui: ReactNode) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  act(() =>
    root?.render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>{ui}</MemoryRouter>
      </QueryClientProvider>,
    ),
  );
  return container;
}

describe('useStartSessionMutation', () => {
  it('resumes the active session on a 409 instead of cancelling it', async () => {
    sessionApi.startSession.mockRejectedValue(new ApiError('An active session already exists', 409));
    sessionApi.getActiveSession.mockResolvedValue(activeSession);

    const view = render(<StartSessionProbe />);

    await act(async () => {
      view.querySelector('button')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(sessionApi.startSession).toHaveBeenCalledTimes(1);
    expect(sessionApi.getActiveSession).toHaveBeenCalledTimes(1);
    expect(sessionApi.cancelSession).not.toHaveBeenCalled();
    expect(view.textContent).toContain('active-session-1');
  });
});

function StartSessionProbe() {
  const mutation = useStartSessionMutation();

  return (
    <div>
      <span>{mutation.data?.id ?? 'none'}</span>
      <button type="button" onClick={() => mutation.mutate(template)}>
        Start
      </button>
    </div>
  );
}

const template: WorkoutTemplate = {
  id: 'push-a',
  name: 'Push A',
  category: 'Push',
  focus: 'Push practice',
  intervalType: 'EMOM',
  durationMinutes: 20,
  plannedSets: 1,
  plannedTargetText: '1x8 Ring Push-Up',
  timing: {
    workSeconds: 45,
    restSeconds: 15,
  },
  exercises: [
    {
      id: 'ring-push-up',
      name: 'Ring Push-Up',
      target: { value: 8, unit: 'reps' },
      interval: 'Every minute',
      sets: 1,
    },
  ],
};

const activeSession: SessionDto = {
  id: 'active-session-1',
  templateId: 'push-b',
  templateName: 'Push B',
  status: 'ACTIVE',
  intervalType: 'EMOM',
  startedAt: '2026-05-28T10:00:00.000Z',
  plannedSets: [],
  setLogs: [],
};
