export interface AuthCredentials {
  username: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  /** Single use. Whatever comes back must replace what was stored. */
  refreshToken: string;
  /** Access token lifetime, so we can refresh before it expires. */
  expiresInSeconds: number;
}
