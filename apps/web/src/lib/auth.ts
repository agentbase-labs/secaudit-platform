import { apiFetch, setAccessToken } from './api-client';
import type { PublicUser, PlanSlug, BillingCycle } from '@cs-platform/shared';

export interface LoginResult {
  accessToken: string;
  user: PublicUser;
}

/**
 * Response from `/auth/register`. When email verification is disabled
 * server-side, the API auto-logs the user in and returns the same shape as
 * login. When verification is required, only `{ userId, message }` comes
 * back.
 */
export interface RegisterResult {
  userId?: string;
  message?: string;
  accessToken?: string;
  user?: PublicUser;
}

/**
 * Presence-only session marker cookie. Used by the Next.js edge middleware
 * to detect logged-in state on frontend paths (the real refresh cookie is
 * HttpOnly and `Path=/api/v1/auth`, so it cannot be read here).
 *
 * No JWT, no role data, no PII — just `cs_session=1`.
 */
const SESSION_MARKER = 'cs_session';
const SESSION_MARKER_MAX_AGE = 60 * 60 * 24 * 7; // 7 days, matches refresh TTL default

export function setSessionMarker(): void {
  if (typeof document === 'undefined') return;
  const isHttps = window.location.protocol === 'https:';
  document.cookie =
    `${SESSION_MARKER}=1; path=/; max-age=${SESSION_MARKER_MAX_AGE}; samesite=lax` +
    (isHttps ? '; secure' : '');
}

export function clearSessionMarker(): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${SESSION_MARKER}=; path=/; max-age=0; samesite=lax`;
}

export async function loginRequest(email: string, password: string): Promise<LoginResult> {
  const res = await apiFetch<LoginResult>('/auth/login', {
    method: 'POST',
    body: { email, password },
    skipAuth: true,
  });
  setAccessToken(res.accessToken);
  setSessionMarker();
  return res;
}

export async function logoutRequest(): Promise<void> {
  try {
    await apiFetch<void>('/auth/logout', { method: 'POST' });
  } finally {
    setAccessToken(null);
    clearSessionMarker();
  }
}

export async function meRequest(): Promise<PublicUser> {
  return apiFetch<PublicUser>('/auth/me');
}

export async function registerRequest(input: {
  fullName: string;
  email: string;
  password: string;
  companyName?: string;
  /** Plan slug from the picker. Server falls back to `free` when omitted. */
  planId?: PlanSlug;
  /** Billing cycle for paid plans. Ignored server-side for `free` / `enterprise`. */
  billingCycle?: BillingCycle;
}): Promise<RegisterResult> {
  const res = await apiFetch<RegisterResult>('/auth/register', {
    method: 'POST',
    body: input,
    skipAuth: true,
  });
  // If the backend auto-logged us in (EMAIL_VERIFICATION_REQUIRED=false),
  // wire up the access token + session marker so the user is fully signed
  // in on the way back from the request.
  if (res.accessToken) {
    setAccessToken(res.accessToken);
    setSessionMarker();
  }
  return res;
}

export async function verifyEmailRequest(token: string): Promise<void> {
  await apiFetch('/auth/verify-email', { method: 'POST', body: { token }, skipAuth: true });
}

export async function forgotPasswordRequest(email: string): Promise<void> {
  await apiFetch('/auth/forgot-password', { method: 'POST', body: { email }, skipAuth: true });
}

export async function resetPasswordRequest(token: string, password: string): Promise<void> {
  await apiFetch('/auth/reset-password', {
    method: 'POST',
    body: { token, password },
    skipAuth: true,
  });
}
