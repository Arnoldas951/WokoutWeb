import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import * as authApi from '../api/auth';
import { clearTokens, getToken, setSessionExpiredHandler } from '../api/client';

const USERNAME_KEY = 'workout_logger_username';

interface AuthContextValue {
  isAuthenticated: boolean;
  username: string | null;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [username, setUsername] = useState<string | null>(() =>
    localStorage.getItem(USERNAME_KEY),
  );
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => !!getToken());

  const forgetSession = useCallback(() => {
    localStorage.removeItem(USERNAME_KEY);
    setUsername(null);
    setIsAuthenticated(false);
  }, []);

  // The API layer refreshes expired access tokens on its own. It only calls back
  // here when the refresh token itself is rejected, which means the session is
  // genuinely over and the UI has to drop back to the login screen.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      clearTokens();
      forgetSession();
    });

    return () => setSessionExpiredHandler(null);
  }, [forgetSession]);

  const login = useCallback(async (username: string, password: string) => {
    await authApi.login({ username, password });
    localStorage.setItem(USERNAME_KEY, username);
    setUsername(username);
    setIsAuthenticated(true);
  }, []);

  const register = useCallback(async (username: string, password: string) => {
    await authApi.register({ username, password });
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    forgetSession();
  }, [forgetSession]);

  return (
    <AuthContext.Provider value={{ isAuthenticated, username, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
