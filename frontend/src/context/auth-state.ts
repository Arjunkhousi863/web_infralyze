import { createContext } from 'react';
import type { LoginMethod } from '@/lib/storage';
import { authService } from '@/services/auth.service';
import type { AuthSession, ProfileUpdate, RegisterEmailInput, UserProfile } from '@/types/auth';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export type AuthContextValue = {
  user: UserProfile | null;
  status: AuthStatus;
  forcedLogout: boolean;
  loginWithEmail: (email: string, password: string) => Promise<AuthSession>;
  registerWithEmail: (input: RegisterEmailInput) => Promise<AuthSession>;
  completeSession: (session: AuthSession, method?: LoginMethod) => AuthSession;
  sendPhoneOtp: (input: {
    phone: string;
    mode: 'login' | 'register';
    first_name?: string;
    last_name?: string;
  }) => ReturnType<typeof authService.sendPhoneOtp>;
  verifyPhoneOtp: (phone: string, token: string) => Promise<AuthSession>;
  forgotPassword: (email: string) => ReturnType<typeof authService.forgotPassword>;
  logout: () => Promise<void>;
  clearLocalSession: () => void;
  deleteAccount: () => Promise<void>;
  updateProfile: (input: ProfileUpdate) => Promise<UserProfile>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
