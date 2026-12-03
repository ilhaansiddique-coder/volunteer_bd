'use client';

export interface SessionUser {
  id: string;
  email?: string | null;
  name: string;
  phone?: string | null;
  role: string;
  fatherName?: string | null;
  motherName?: string | null;
  nidNo?: string | null;
  birthDate?: string | null;
  gender?: string | null;
  bloodGroup?: string | null;
  photo?: string | null;
  presentAddress?: string | null;
  permanentAddress?: string | null;
  education?: string | null;
  profession?: string | null;
  institution?: string | null;
  emergencyContact?: string | null;
  emergencyMobile?: string | null;
  volunteerExperience?: string | null;
  reference?: string | null;
  fbLink?: string | null;
}

const TOKEN_KEY = 'vbt_user_token';
const USER_KEY = 'vbt_user';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getUser(): SessionUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

export function setSession(token: string, user: SessionUser) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
}

export function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}