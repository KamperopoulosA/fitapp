import { Capacitor } from '@capacitor/core';
import { clearAuthSession, getAuthToken, isDevTrustedAuthToken } from '../auth/authStorage';
import { NetworkError } from '../offline/workoutQueue';

const API_BASE_URL = resolveApiBaseUrl();

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  const requestToken = getAuthToken();
  if (!navigator.onLine) throw new NetworkError();

  try {
    const token = getAuthToken();
    const shouldSendToken = token && !isDevTrustedAuthToken(token);
    const headers = new Headers(init?.headers);
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (shouldSendToken && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
    });
  } catch (error) {
    throw new NetworkError(error instanceof Error ? error.message : undefined);
  }

  if (requestToken !== getAuthToken()) throw new ApiError('Account changed. Please retry.', 409);
  if (!response.ok) {
    if (response.status === 401 && !isDevTrustedAuthToken()) {
      window.dispatchEvent(new Event('density-auth-rejected'));
      clearAuthSession();
    }
    const message = await readErrorMessage(response);
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json() as T;
  if (requestToken !== getAuthToken()) throw new ApiError('Account changed. Please retry.', 409);
  return data;
}

async function readErrorMessage(response: Response) {
  try {
    const body = (await response.json()) as { message?: string; fieldErrors?: Array<{ field: string; message: string }> };
    if (body.fieldErrors?.length) {
      return body.fieldErrors.map((error) => `${error.field}: ${error.message}`).join(', ');
    }
    return body.message ?? `Request failed with ${response.status}`;
  } catch {
    return `Request failed with ${response.status}`;
  }
}

function resolveApiBaseUrl() {
  const configuredUrl = import.meta.env.VITE_API_BASE_URL;
  if (configuredUrl) {
    return configuredUrl;
  }

  if (Capacitor.isNativePlatform()) {
    return 'http://10.0.2.2:8081';
  }

  return '';
}
