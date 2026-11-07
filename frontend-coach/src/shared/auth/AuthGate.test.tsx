import { describe, expect, it } from 'vitest';
import { NetworkError } from '../offline/workoutQueue';
import { authErrorMessage } from './AuthGate';

describe('authErrorMessage', () => {
  it('uses offline unlock copy when login fails because the backend is unavailable', () => {
    expect(authErrorMessage(new NetworkError('Failed to fetch'), 'login', true)).toBe(
      'Backend unavailable. Unlock offline or reconnect.',
    );
  });

  it('makes clear that account creation needs the backend', () => {
    expect(authErrorMessage(new NetworkError('Failed to fetch'), 'register', true)).toBe(
      'Backend unavailable. Create account requires the backend, so reconnect and try again.',
    );
  });
});
