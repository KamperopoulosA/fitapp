import { beforeEach, describe, expect, it } from 'vitest';
import {
  getOfflineUnlockRecord,
  hasOfflineUnlockFor,
  saveOfflinePin,
  verifyOfflinePin,
} from './offlineUnlock';
import type { AuthUser } from './types';

const user: AuthUser = {
  id: 'user-1',
  email: 'user@example.com',
  displayName: 'User',
  role: 'USER',
};

describe('offline unlock', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('stores a salted PIN hash and verifies the correct PIN', async () => {
    await saveOfflinePin(user, '1234');

    const record = getOfflineUnlockRecord('user-1');
    expect(record).toMatchObject({ userId: 'user-1', email: 'user@example.com', failedAttempts: 0 });
    expect(record?.pinHash).not.toBe('1234');
    expect(record?.salt).toBeTruthy();
    expect(hasOfflineUnlockFor('user-1')).toBe(true);

    await expect(verifyOfflinePin('user-1', '1234')).resolves.toEqual({ ok: true });
  });

  it('rejects invalid setup PINs', async () => {
    await expect(saveOfflinePin(user, '12ab')).rejects.toThrow('4-8 digit PIN');
  });

  it('locks offline unlock after repeated wrong PIN attempts', async () => {
    await saveOfflinePin(user, '1234');

    for (let attempt = 0; attempt < 4; attempt += 1) {
      const result = await verifyOfflinePin('user-1', '9999');
      expect(result.ok).toBe(false);
      expect(result).not.toHaveProperty('lockedUntil');
    }

    const locked = await verifyOfflinePin('user-1', '9999');
    expect(locked.ok).toBe(false);
    expect(locked).toHaveProperty('lockedUntil');

    const stillLocked = await verifyOfflinePin('user-1', '1234');
    expect(stillLocked.ok).toBe(false);
    expect(stillLocked).toHaveProperty('lockedUntil');
  });
});
