import { env } from '@/lib/env';
import { apiRequest } from '@/services/apiClient';
import { readMockStore, simulateLatency } from '@/services/mockStore';
import type { User } from '@/types';

const AUTH_STORAGE_KEY = 'cargoflow_ai_auth_session_v1';

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface AuthSession {
  user: User;
  authenticatedAt: string;
  rememberMe: boolean;
}

export const DEMO_CREDENTIALS = {
  email: 'elena.vance@meridianfreight.example',
  password: 'CargoFlowDemo2026!',
} as const;

export const authService = {
  async getSession(): Promise<AuthSession | null> {
    if (!env.useMockData) {
      return apiRequest<AuthSession | null>('/auth/session');
    }
    try {
      const raw =
        window.localStorage.getItem(AUTH_STORAGE_KEY) ||
        window.sessionStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AuthSession;
    } catch {
      return null;
    }
  },

  async login(credentials: LoginCredentials): Promise<AuthSession> {
    if (!env.useMockData) {
      return apiRequest<AuthSession>('/auth/login', {
        method: 'POST',
        body: credentials,
      });
    }

    await simulateLatency(350);

    const trimmedEmail = credentials.email.trim().toLowerCase();
    if (!trimmedEmail || credentials.password.length < 6) {
      throw new Error('Invalid email or password. Password must be at least 6 characters.');
    }

    const store = readMockStore();
    const matchedMember = store.teamMembers.find(
      (member) => member.email.toLowerCase() === trimmedEmail,
    );

    const user: User = matchedMember
      ? {
          ...store.settings.userProfile,
          id: matchedMember.id,
          name: matchedMember.name,
          email: matchedMember.email,
          role: matchedMember.role,
          region: matchedMember.region,
          avatarColor: matchedMember.avatarColor,
        }
      : {
          ...store.settings.userProfile,
          email: trimmedEmail,
        };

    const session: AuthSession = {
      user,
      authenticatedAt: new Date().toISOString(),
      rememberMe: credentials.rememberMe,
    };

    try {
      const serialized = JSON.stringify(session);
      if (credentials.rememberMe) {
        window.localStorage.setItem(AUTH_STORAGE_KEY, serialized);
        window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
      } else {
        window.sessionStorage.setItem(AUTH_STORAGE_KEY, serialized);
        window.localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }

    return session;
  },

  async logout(): Promise<void> {
    if (!env.useMockData) {
      await apiRequest<void>('/auth/logout', { method: 'POST' });
      return;
    }
    await simulateLatency(120);
    try {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  },

  async requestPasswordReset(email: string): Promise<{ sent: boolean; message: string }> {
    if (!env.useMockData) {
      return apiRequest<{ sent: boolean; message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: { email },
      });
    }
    await simulateLatency(300);
    return {
      sent: true,
      message: `If an account exists for ${email}, a password reset link has been queued (mock mode).`,
    };
  },
};
