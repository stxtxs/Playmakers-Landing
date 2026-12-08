import type { MemberDashboardPayload } from '@/lib/member-dashboard/types';
import type { PlaymakersRenewalsResponse } from '@/lib/renewals/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const STORAGE_KEY = 'pm-coach-password';

/** Thrown when the server rejects the coach password (401). */
export class WrongPasswordError extends Error {
  constructor() {
    super('That password is not right. Please try again.');
  }
}

/**
 * The shared coach password is kept in this browser (localStorage) so member
 * dashboards opened in new tabs work too. Signing out clears it. The server
 * checks it on every request; nothing is unlocked in the page itself.
 */
export const coachPassword = {
  get: (): string | null => (typeof window === 'undefined' ? null : window.localStorage.getItem(STORAGE_KEY)),
  set: (pw: string) => window.localStorage.setItem(STORAGE_KEY, pw),
  clear: () => window.localStorage.removeItem(STORAGE_KEY),
};

async function coachGet<T>(path: string, password: string, params: Record<string, string> = {}): Promise<T> {
  if (!API_URL) throw new Error('The dashboard is not configured: NEXT_PUBLIC_API_URL is missing.');
  const url = new URL(path, API_URL);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, { headers: { 'X-Coach-Password': password }, cache: 'no-store' });
  if (res.status === 401) throw new WrongPasswordError();
  if (res.status === 429) throw new Error('Too many attempts. Please wait a minute and try again.');
  if (res.status === 503) throw new Error('Coach login is not switched on yet. Please contact playmakers@sportstechx.com.');
  if (!res.ok) throw new Error(`We could not load this (error ${res.status}). Please try again.`);
  return (await res.json()) as T;
}

/** GET /api/playmakers/coach/renewals: the same renewals admins see. */
export const fetchCoachRenewals = (password: string, refresh = false) =>
  coachGet<PlaymakersRenewalsResponse>('/api/playmakers/coach/renewals', password, refresh ? { refresh: '1' } : {});

/** GET /api/playmakers/coach/member: one member's dashboard, exactly as they see it. */
export const fetchCoachMember = (password: string, email: string) =>
  coachGet<MemberDashboardPayload>('/api/playmakers/coach/member', password, { email });
