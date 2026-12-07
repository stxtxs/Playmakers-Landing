import type { MemberDashboardPayload } from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

/**
 * GET /api/playmakers/me on the SportsTechX backend with the member's Supabase
 * access token. `as` lets an admin preview another member (the backend ignores
 * it for everyone else).
 */
export async function fetchMyDashboard(accessToken: string, as?: string | null): Promise<MemberDashboardPayload> {
  if (!API_URL) throw new Error('The dashboard is not configured: NEXT_PUBLIC_API_URL is missing.');
  const url = new URL('/api/playmakers/me', API_URL);
  if (as) url.searchParams.set('as', as);
  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` }, cache: 'no-store' });
  if (res.status === 401) throw new Error('Your session has expired. Please sign in again.');
  if (!res.ok) throw new Error(`We could not load your dashboard (error ${res.status}). Please try again.`);
  return (await res.json()) as MemberDashboardPayload;
}
