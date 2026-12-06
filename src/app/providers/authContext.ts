import { createContext } from 'react';
import type { LoginCredentials } from '@/services/authService';
import type { User } from '@/types';

export interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<User>;
  logout: () => Promise<void>;
  updateCurrentUser: (user: User) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
