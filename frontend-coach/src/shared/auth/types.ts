export type AuthRole = 'USER' | 'ADMIN';

export type AuthUser = {
  id: string;
  email: string;
  displayName: string;
  role: AuthRole;
};

export type AuthResponse = {
  token: string;
  user: AuthUser;
};
