import type { AuthUser } from './types';
import { accountId, accountKey } from '../offline/accountScope';

const OFFLINE_UNLOCK_KEY = 'density.auth.offlineUnlock';
const PIN_ITERATIONS = 150_000;
const PIN_LOCKOUT_THRESHOLD = 5;
const PIN_LOCKOUT_MS = 5 * 60 * 1000;
const PIN_PATTERN = /^\d{4,8}$/;

export type OfflineUnlockRecord = {
  userId: string;
  email: string;
  salt: string;
  pinHash: string;
  iterations: number;
  hashAlgorithm: 'SHA-256';
  enabledAt: string;
  failedAttempts: number;
  lockUntil?: string;
};

export type OfflinePinVerification =
  | { ok: true }
  | { ok: false; message: string; lockedUntil?: string };

export function isOfflinePinFormatValid(pin: string) {
  return PIN_PATTERN.test(pin);
}

export function getOfflineUnlockRecord(userId = accountId()): OfflineUnlockRecord | null {
  const raw = localStorage.getItem(accountKey(OFFLINE_UNLOCK_KEY, userId)) ?? localStorage.getItem(OFFLINE_UNLOCK_KEY);
  if (!raw) {
    return null;
  }
  try {
    const record = JSON.parse(raw) as OfflineUnlockRecord;
    return record.userId === userId ? record : null;
  } catch {
    return null;
  }
}

export function hasOfflineUnlockFor(userId?: string) {
  const record = getOfflineUnlockRecord(userId);
  return Boolean(record && (!userId || record.userId === userId));
}

export async function saveOfflinePin(user: AuthUser, pin: string) {
  assertValidPin(pin);
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const record: OfflineUnlockRecord = {
    userId: user.id,
    email: user.email,
    salt: bytesToBase64(salt),
    pinHash: await hashPin(pin, salt, PIN_ITERATIONS),
    iterations: PIN_ITERATIONS,
    hashAlgorithm: 'SHA-256',
    enabledAt: new Date().toISOString(),
    failedAttempts: 0,
  };
  writeOfflineUnlockRecord(record);
}

export async function verifyOfflinePin(userId: string, pin: string): Promise<OfflinePinVerification> {
  const record = getOfflineUnlockRecord(userId);
  if (!record || record.userId !== userId) {
    return { ok: false, message: 'Offline unlock is not set up on this device.' };
  }

  const lockUntilMs = record.lockUntil ? new Date(record.lockUntil).getTime() : 0;
  if (lockUntilMs > Date.now()) {
    return {
      ok: false,
      message: 'Too many wrong PIN attempts. Try again in a few minutes.',
      lockedUntil: record.lockUntil,
    };
  }

  if (!isOfflinePinFormatValid(pin)) {
    return { ok: false, message: 'Enter the 4-8 digit offline PIN for this device.' };
  }

  const nextHash = await hashPin(pin, base64ToBytes(record.salt), record.iterations);
  if (constantTimeEqual(nextHash, record.pinHash)) {
    writeOfflineUnlockRecord({ ...record, failedAttempts: 0, lockUntil: undefined });
    return { ok: true };
  }

  const failedAttempts = record.failedAttempts + 1;
  const locked = failedAttempts >= PIN_LOCKOUT_THRESHOLD;
  const lockUntil = locked ? new Date(Date.now() + PIN_LOCKOUT_MS).toISOString() : undefined;
  writeOfflineUnlockRecord({ ...record, failedAttempts, lockUntil });
  if (lockUntil) {
    return {
      ok: false,
      message: 'Too many wrong PIN attempts. Try again in a few minutes.',
      lockedUntil: lockUntil,
    };
  }
  return {
    ok: false,
    message: `Wrong PIN. ${PIN_LOCKOUT_THRESHOLD - failedAttempts} attempts left before a temporary lock.`,
  };
}

export function clearOfflineUnlock(userId?: string) {
  const record = getOfflineUnlockRecord(userId);
  if (!record || !userId || record.userId === userId) {
    localStorage.removeItem(accountKey(OFFLINE_UNLOCK_KEY, userId ?? accountId()));
  }
}

function assertValidPin(pin: string) {
  if (!isOfflinePinFormatValid(pin)) {
    throw new Error('Use a 4-8 digit PIN for offline unlock.');
  }
}

function writeOfflineUnlockRecord(record: OfflineUnlockRecord) {
  localStorage.setItem(accountKey(OFFLINE_UNLOCK_KEY, record.userId), JSON.stringify(record));
}

async function hashPin(pin: string, salt: Uint8Array, iterations: number) {
  if (!crypto.subtle) {
    throw new Error('Secure PIN storage is unavailable on this device.');
  }
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: toArrayBuffer(salt),
      iterations,
    },
    keyMaterial,
    256,
  );
  return bytesToBase64(new Uint8Array(bits));
}

function toArrayBuffer(bytes: Uint8Array) {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

function bytesToBase64(bytes: Uint8Array) {
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function base64ToBytes(encoded: string) {
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function constantTimeEqual(left: string, right: string) {
  if (left.length !== right.length) {
    return false;
  }
  let diff = 0;
  for (let index = 0; index < left.length; index += 1) {
    diff |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return diff === 0;
}
