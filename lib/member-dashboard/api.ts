import type { IntroFeedback, IntroRequest, MemberDashboardPayload, Rsvp } from './types';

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

/**
 * POST /api/playmakers/me/connections/:introId/feedback: the member's answer on
 * one of their own completed intros. The backend checks the intro is theirs.
 */
export async function sendIntroFeedback(accessToken: string, introId: string, value: IntroFeedback, reason?: string): Promise<void> {
  if (!API_URL) throw new Error('The dashboard is not configured: NEXT_PUBLIC_API_URL is missing.');
  const url = new URL(`/api/playmakers/me/connections/${encodeURIComponent(introId)}/feedback`, API_URL);
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(reason ? { value, reason } : { value }),
  });
  if (!res.ok) throw new Error(`We could not save that (error ${res.status}). Please try again.`);
}

/**
 * POST /api/playmakers/me/events/:eventId/rsvp: RSVP (going) or cancel on an
 * upcoming Circle event from the member's own dashboard. Resolves to their new
 * state: going, invited (to confirm in Circle) or null after cancelling.
 */
export async function sendRsvp(accessToken: string, eventId: string, going: boolean): Promise<Rsvp> {
  if (!API_URL) throw new Error('The dashboard is not configured: NEXT_PUBLIC_API_URL is missing.');
  const url = new URL(`/api/playmakers/me/events/${encodeURIComponent(eventId)}/rsvp`, API_URL);
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ going }),
  });
  if (res.status === 429) throw new Error("You've changed a lot of RSVPs in the last hour. Please try again later.");
  if (!res.ok) throw new Error('We could not update your RSVP. Please try again, or RSVP in Circle.');
  const body = (await res.json()) as { rsvp: Rsvp };
  return body.rsvp ?? null;
}

/** POST /api/playmakers/me/intro-requests: the member asks the team for an introduction. */
export async function sendIntroRequest(accessToken: string, request: IntroRequest): Promise<void> {
  if (!API_URL) throw new Error('The dashboard is not configured: NEXT_PUBLIC_API_URL is missing.');
  const res = await fetch(new URL('/api/playmakers/me/intro-requests', API_URL), {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (res.status === 429) throw new Error("You've sent a lot of requests in the last hour. Please try again later.");
  if (!res.ok) throw new Error(`We could not send your request (error ${res.status}). Please try again.`);
}

export type CircleSignIn =
  | { ok: true; tokenHash: string; type: 'magiclink' }
  | { ok: false; reason: 'invalid' | 'not_member' | 'unavailable' };

/**
 * POST /api/playmakers/circle-sso: swaps the member's Circle identity token
 * (sent by the "Dashboard" button in Circle) for a one-time sign-in token.
 * No login needed: the Circle token, checked on the backend, proves who they are.
 */
export async function exchangeCircleToken(token: string): Promise<CircleSignIn> {
  if (!API_URL) return { ok: false, reason: 'unavailable' };
  try {
    const res = await fetch(new URL('/api/playmakers/circle-sso', API_URL), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    if (!res.ok) return { ok: false, reason: res.status === 400 ? 'invalid' : 'unavailable' };
    return (await res.json()) as CircleSignIn;
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}
