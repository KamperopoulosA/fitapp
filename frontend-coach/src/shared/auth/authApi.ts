import { apiRequest } from '../api/client';
import type { AuthResponse, AuthUser } from './types';

export type LoginInput = {
  email: string;
  password: string;
};

export type RegisterInput = LoginInput & {
  displayName: string;
};

export function login(input: LoginInput) {
  return apiRequest<AuthResponse>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function register(input: RegisterInput) {
  return apiRequest<AuthResponse>('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getMe() {
  return apiRequest<AuthUser>('/api/v1/auth/me');
}

export function changePassword(input: { currentPassword: string; newPassword: string }) {
  return apiRequest<void>('/api/v1/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
