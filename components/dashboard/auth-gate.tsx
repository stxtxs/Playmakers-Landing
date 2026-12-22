'use client';

import { useEffect, useState, type ReactNode } from 'react';
import type { EmailOtpType, Session, SupabaseClient } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase/client';
import { exchangeCircleToken } from '@/lib/member-dashboard/api';
import { SignIn } from './sign-in';

type AuthState = { kind: 'checking' } | { kind: 'signed_out' } | { kind: 'signed_in'; session: Session } | { kind: 'error'; message: string };

/**
 * Shows the sign-in screen until the member has a Supabase session, then renders
 * the dashboard. The session comes back from Google (the browser client exchanges
 * the code in the URL on load), from the email link, or from Circle's
 * "Dashboard" button (both verified below).
 */
export function AuthGate({ children }: { children: (session: Session) => ReactNode }) {
  const [state, setState] = useState<AuthState>(() => {
    try {
      getSupabase();
      return { kind: 'checking' };
    } catch (err) {
      return { kind: 'error', message: err instanceof Error ? err.message : 'Sign-in is not available.' };
    }
  });
  const configured = state.kind !== 'error';

  useEffect(() => {
    if (!configured) return;
    const supabase = getSupabase();
    // Until a sign-in from the address (Circle or email link) has finished, a
    // "no session yet" event must not flash the sign-in screen.
    let completing = true;
    const apply = (session: Session | null) => setState(session ? { kind: 'signed_in', session } : { kind: 'signed_out' });
    completeFromAddress(supabase)
      .then(() => supabase.auth.getSession())
      .then(({ data }) => apply(data.session))
      .catch((err: unknown) => setState({ kind: 'error', message: err instanceof Error ? err.message : 'Sign-in failed. Please try again.' }))
      .finally(() => { completing = false; });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (completing && !session) return;
      apply(session);
    });
    return () => sub.subscription.unsubscribe();
  }, [configured]);

  if (state.kind === 'checking') {
    return <main className="min-h-[80vh] bg-pm-indigo" aria-busy="true" />;
  }
  if (state.kind === 'error') {
    return (
      <main className="bg-pm-indigo text-white">
        <div className="container-page min-h-[60vh] pt-[max(120px,calc(190*var(--k)))]">
          <p className="font-sans text-base text-white/70" role="alert">{state.message}</p>
          <a href="/dashboard" className="mt-6 inline-block font-label text-sm text-pm-coral underline underline-offset-4">Back to sign in</a>
        </div>
      </main>
    );
  }
  if (state.kind === 'signed_out') return <SignIn />;
  return <>{children(state.session)}</>;
}

/**
 * One sign-in from the address per page load. React may run the effect twice
 * (development); both runs must wait for the same sign-in, or the second one
 * sees the token already gone and briefly shows the sign-in screen.
 */
let fromAddress: Promise<void> | null = null;
function completeFromAddress(supabase: SupabaseClient): Promise<void> {
  fromAddress ??= completeCircleSignIn(supabase).then(() => completeEmailLink(supabase));
  return fromAddress;
}

const EMAIL_LINK_TYPES: readonly EmailOtpType[] = ['magiclink', 'signup', 'email'];

/**
 * Sign-in emails link to /dashboard?token_hash=…&type=… (built by the backend's
 * auth hook). Verify it here, in the browser, so link previews in mail clients
 * can't use up the one-time token. Then drop the token from the address bar.
 */
async function completeEmailLink(supabase: SupabaseClient): Promise<void> {
  const url = new URL(window.location.href);
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type') as EmailOtpType | null;
  if (!tokenHash || !type || !EMAIL_LINK_TYPES.includes(type)) return;

  url.searchParams.delete('token_hash');
  url.searchParams.delete('type');
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);

  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  if (error) throw new Error('This sign-in link has expired or was already used. Please request a new one.');
}

/**
 * Circle's "Dashboard" button sends members to /dashboard#circle=<token>, where
 * the token is Circle's signed proof of who they are (it lives in the #fragment,
 * so it never reaches any server log). The backend checks it and returns a
 * one-time sign-in, completed here. Any failure just leaves the normal sign-in
 * screen, so a member is never stuck.
 */
async function completeCircleSignIn(supabase: SupabaseClient): Promise<void> {
  const params = new URLSearchParams(window.location.hash.slice(1));
  const token = params.get('circle');
  if (!token) return;

  params.delete('circle');
  const rest = params.toString();
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${rest ? `#${rest}` : ''}`);

  const res = await exchangeCircleToken(token);
  if (!res.ok) return;
  const { error } = await supabase.auth.verifyOtp({ token_hash: res.tokenHash, type: res.type });
  if (error) console.warn('Circle sign-in could not be completed:', error.message);
}
