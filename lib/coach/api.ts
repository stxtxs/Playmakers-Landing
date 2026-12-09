import type { MemberDashboardPayload } from '@/lib/member-dashboard/types';
import type { CoachSummary, PlaymakersRenewalsResponse } from '@/lib/renewals/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export type PlaymakersRole = 'admin' | 'coach' | 'member';

export interface PlaymakersAccess {
  role: PlaymakersRole;
  /** Set when role is coach. */
  coach: CoachSummary | null;
}

/**
 * Coaches sign in like members. The server decides who is a coach (Facilitator
 * on a Core Group in Notion, matched by email) and only returns members of
 * their own groups; nothing is filtered in the page itself.
 */
async function authedGet<T>(path: string, token: string, params: Record<string, string | null | undefined> = {}): Promise<T> {
  if (!API_URL) throw new Error('The dashboard is not configured: NEXT_PUBLIC_API_URL is missing.');
  const url = new URL(path, API_URL);
  for (const [k, v] of Object.entries(params)) if (v) url.searchParams.set(k, v);
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
  if (res.status === 401) throw new Error('Your session has expired. Please sign in again.');
  if (res.status === 403) throw new Error('You do not have access to this page.');
  if (res.status === 503) throw new Error('Notion could not be reached. Please try again in a minute.');
  if (!res.ok) throw new Error(`We could not load this (error ${res.status}). Please try again.`);
  return (await res.json()) as T;
}

/** GET /api/playmakers/access: admin, coach or member. `as` is for admins viewing as someone. */
export const fetchAccess = (token: string, as?: string | null) =>
  authedGet<PlaymakersAccess>('/api/playmakers/access', token, { as });

/** GET /api/playmakers/coach/renewals: renewals for the coach's Core Groups only. */
export const fetchCoachRenewals = (token: string, refresh = false, as?: string | null) =>
  authedGet<PlaymakersRenewalsResponse>('/api/playmakers/coach/renewals', token, { refresh: refresh ? '1' : null, as });

/** GET /api/playmakers/coach/member: one member of the coach's groups, as that member sees it. */
export const fetchCoachMember = (token: string, email: string) =>
  authedGet<MemberDashboardPayload>('/api/playmakers/coach/member', token, { email });
