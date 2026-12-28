import { authHttp } from '@/lib/http';

/**
 * These calls hit the FastAPI auth service that already exists.
 * That service verifies the JWT and login_method:
 * email for register/login, google for the OAuth callback, phone for OTP verify.
 */
import type {
  AuthSession,
  LoginHistory,
  MessageResponse,
  ProfileUpdate,
  RegisterEmailInput,
  UserProfile,
} from '@/types/auth';

export const authService = {
  async registerEmail(input: RegisterEmailInput): Promise<AuthSession> {
    const { data } = await authHttp.post<AuthSession>('/api/v1/auth/register/email', input);
    return data;
  },
  async loginEmail(email: string, password: string): Promise<AuthSession> {
    const { data } = await authHttp.post<AuthSession>('/api/v1/auth/login/email', {
      email,
      password,
    });
    return data;
  },
  async forgotPassword(email: string, redirectTo: string): Promise<MessageResponse> {
    const { data } = await authHttp.post<MessageResponse>('/api/v1/auth/password/forgot', {
      email,
      redirect_to: redirectTo,
    });
    return data;
  },
  async resetPassword(accessToken: string, newPassword: string): Promise<MessageResponse> {
    const { data } = await authHttp.post<MessageResponse>('/api/v1/auth/password/reset', {
      access_token: accessToken,
      new_password: newPassword,
    });
    return data;
  },
  async googleUrl(redirectTo: string): Promise<string> {
    const { data } = await authHttp.get<{ url: string }>('/api/v1/auth/google/url', {
      params: { redirect_to: redirectTo },
    });
    return data.url;
  },
  async googleCallback(body: {
    access_token: string;
    refresh_token?: string;
  }): Promise<AuthSession> {
    const { data } = await authHttp.post<AuthSession>('/api/v1/auth/google/callback', {
      access_token: body.access_token,
      refresh_token: body.refresh_token ?? '',
    });
    return data;
  },
  async sendPhoneOtp(input: {
    phone: string;
    mode: 'login' | 'register';
    first_name?: string;
    last_name?: string;
  }): Promise<MessageResponse> {
    const { data } = await authHttp.post<MessageResponse>('/api/v1/auth/phone/send-otp', {
      phone: input.phone,
      mode: input.mode,
      first_name: input.first_name ?? '',
      last_name: input.last_name ?? '',
    });
    return data;
  },
  async verifyPhoneOtp(phone: string, token: string): Promise<AuthSession> {
    const { data } = await authHttp.post<AuthSession>('/api/v1/auth/phone/verify-otp', {
      phone,
      token,
    });
    return data;
  },
  async logout(): Promise<void> {
    await authHttp.post('/api/v1/auth/logout');
  },
  async me(): Promise<UserProfile> {
    const { data } = await authHttp.get<UserProfile>('/api/v1/auth/me');
    return data;
  },
  async updateMe(input: ProfileUpdate): Promise<UserProfile> {
    const { data } = await authHttp.patch<UserProfile>('/api/v1/auth/me', input);
    return data;
  },
  async deleteAccount(): Promise<MessageResponse> {
    const { data } = await authHttp.delete<MessageResponse>('/api/v1/user/me', {
      headers: { 'Content-Type': 'application/json' },
    });
    return data;
  },
  async loginHistory(limit = 20): Promise<LoginHistory> {
    const { data } = await authHttp.get<LoginHistory>('/api/v1/auth/me/login-history', {
      params: { limit },
    });
    return data;
  },
};
