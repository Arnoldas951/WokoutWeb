import { apiRequest, clearTokens, getRefreshToken, setTokens } from './client';
import type { AuthCredentials, AuthResponse } from '../types/auth';

export async function register(credentials: AuthCredentials): Promise<void> {
  await apiRequest<void>('/api/auth/register', {
    method: 'POST',
    body: credentials,
    auth: false,
  });
}

export async function login(credentials: AuthCredentials): Promise<void> {
  const auth = await apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: credentials,
    auth: false,
  });
  setTokens(auth);
}

export async function logout(): Promise<void> {
  const refreshToken = getRefreshToken();

  // Clear locally first. Whether the server call succeeds or not, the user asked
  // to be signed out and this device should forget the tokens either way.
  clearTokens();

  if (!refreshToken) return;

  try {
    await apiRequest<void>('/api/auth/logout', {
      method: 'POST',
      body: { refreshToken },
      auth: false,
    });
  } catch {
    // Offline, or the token had already expired. Nothing useful to do: it dies
    // on its own, and local state is already gone.
  }
}
