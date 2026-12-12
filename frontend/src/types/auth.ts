export type LastLogin = {
  last_sign_in_at: string | null;
  last_event_at: string | null;
  method: string | null;
  user_agent: string | null;
};

export type UserProfile = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  mobile: string | null;
  role: string;
  avatar_path: string | null;
  created_at: string;
  login_method: string | null;
  last_login: LastLogin | null;
};

export type AuthSession = {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  expires_at: number;
  user: UserProfile;
  email_confirmation_required: boolean;
};

export type LoginEvent = {
  id: number;
  user_id: string;
  method: string;
  user_agent: string | null;
  created_at: string;
};

export type LoginHistory = {
  user_id: string;
  last_sign_in_at: string | null;
  events: LoginEvent[];
};

export type RegisterEmailInput = {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  mobile: string;
};

export type ProfileUpdate = {
  first_name?: string;
  last_name?: string;
  mobile?: string;
  avatar_path?: string;
};

export type MessageResponse = {
  message?: string;
  detail?: unknown;
};
