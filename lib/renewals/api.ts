import type { PlaymakersRenewalsResponse } from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

/** Thrown when the signed-in person is not an admin (the server answers 403). */
export class NotAdminError extends Error {
  constructor() {
    super('Admins only');
  }
}

/**
 * GET /api/admin/playmakers/renewals with the Supabase access token. The server
 * only answers admins; everyone else gets 403, which is how the dashboard
 * decides to show the member view instead. `refresh` skips the 5-minute cache.
 */
export async function fetchRenewals(accessToken: string, refresh = false): Promise<PlaymakersRenewalsResponse> {
  if (!API_URL) throw new Error('The dashboard is not configured: NEXT_PUBLIC_API_URL is missing.');
  const url = new URL('/api/admin/playmakers/renewals', API_URL);
  if (refresh) url.searchParams.set('refresh', '1');
  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` }, cache: 'no-store' });
  if (res.status === 403) throw new NotAdminError();
  if (res.status === 401) throw new Error('Your session has expired. Please sign in again.');
  if (!res.ok) throw new Error(`We could not load renewals (error ${res.status}). Please try again.`);
  return (await res.json()) as PlaymakersRenewalsResponse;
}
