'use client';

import { useState, type FormEvent } from 'react';
import { getSupabase } from '@/lib/supabase/client';

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent'; email: string } | { kind: 'error'; message: string };

/** Local development only: Next replaces NODE_ENV at build time, so this is never in the live site. */
const IS_LOCAL_DEV = process.env.NODE_ENV === 'development';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Where Supabase sends the member back to after the email link or Google. */
const returnUrl = () => `${window.location.origin}/dashboard`;

export function SignIn() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  const sendLink = async (e: FormEvent) => {
    e.preventDefault();
    const address = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(address)) {
      setStatus({ kind: 'error', message: 'Please enter a valid email address.' });
      return;
    }
    setStatus({ kind: 'sending' });
    try {
      const { error } = await getSupabase().auth.signInWithOtp({ email: address, options: { emailRedirectTo: returnUrl() } });
      if (error) throw error;
      setStatus({ kind: 'sent', email: address });
    } catch (err) {
      setStatus({ kind: 'error', message: err instanceof Error ? err.message : 'We could not send the link. Please try again.' });
    }
  };

  const google = async () => {
    try {
      const { error } = await getSupabase().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: returnUrl() } });
      if (error) throw error;
    } catch (err) {
      setStatus({ kind: 'error', message: err instanceof Error ? err.message : 'Google sign-in failed. Please try again.' });
    }
  };

  return (
    <main className="bg-pm-indigo text-white">
      <div className="container-page flex min-h-[80vh] items-center pt-[max(120px,calc(190*var(--k)))] pb-24">
        <div className="w-full max-w-[440px]">
          <p className="font-label text-xs font-medium tracking-[0.12em] text-pm-coral uppercase">Member dashboard</p>
          <h1 className="mt-3 font-display text-[44px] leading-none uppercase md:text-[56px]">Sign in</h1>
          <p className="mt-3 font-sans text-base text-white/70">
            Use the email address you joined Playmakers with to see your membership season.
          </p>

          {status.kind === 'sent' ? (
            <div className="mt-8 rounded-xl border border-pm-coral/50 bg-white/5 p-5" role="status">
              <p className="font-label text-sm font-semibold">Check your inbox</p>
              <p className="mt-2 font-sans text-sm text-white/70">
                We sent a sign-in link to <span className="text-white">{status.email}</span>. Open it on this device.
              </p>
              <button type="button" onClick={() => setStatus({ kind: 'idle' })} className="mt-4 font-label text-sm text-pm-coral underline-offset-4 hover:underline">
                Use a different email
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => void google()}
                className="mt-8 flex w-full items-center justify-center gap-3 rounded-full bg-white px-6 py-3.5 font-label text-sm font-semibold text-pm-indigo transition-opacity hover:opacity-90"
              >
                <GoogleMark /> Continue with Google
              </button>

              <div className="my-6 flex items-center gap-4 font-label text-xs text-white/50 uppercase">
                <span className="h-px flex-1 bg-white/15" /> or <span className="h-px flex-1 bg-white/15" />
              </div>

              <form onSubmit={(e) => void sendLink(e)} noValidate>
                <label htmlFor="email" className="font-label text-sm text-white/80">Email address</label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="mt-2 w-full rounded-full border border-white/20 bg-white/5 px-5 py-3.5 font-sans text-base text-white placeholder:text-white/40 focus:border-pm-coral focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={status.kind === 'sending'}
                  className="mt-3 w-full rounded-full bg-pm-coral px-6 py-3.5 font-label text-sm font-semibold text-pm-indigo transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {status.kind === 'sending' ? 'Sending…' : 'Email me a sign-in link'}
                </button>
              </form>
            </>
          )}

          {IS_LOCAL_DEV && <DevPasswordSignIn />}

          <div className="mt-10 border-t border-white/15 pt-6">
            <p className="font-label text-sm text-white/60">Are you a Playmakers coach?</p>
            <a href="/coach" className="mt-2 inline-block font-label text-sm font-semibold text-pm-coral underline underline-offset-4 hover:text-white">
              Coach login →
            </a>
          </div>

          {status.kind === 'error' && (
            <p className="mt-4 font-sans text-sm text-pm-coral" role="alert">{status.message}</p>
          )}
        </div>
      </div>
    </main>
  );
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/**
 * Local testing only: password sign-in, so an admin account (which has no Google
 * login) can sign in and use ?as=<member email>. Not rendered outside `next dev`.
 */
function DevPasswordSignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { error: authError } = await getSupabase().auth.signInWithPassword({ email: email.trim(), password });
      if (authError) throw authError;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="mt-10 rounded-xl border border-dashed border-white/30 p-5">
      <p className="font-label text-xs tracking-[0.08em] text-white/60 uppercase">Local testing only · password sign-in</p>
      <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email"
        className="mt-3 w-full rounded-full border border-white/20 bg-white/5 px-5 py-3 font-sans text-sm text-white placeholder:text-white/40 focus:border-pm-coral focus:outline-none" />
      <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password"
        className="mt-2 w-full rounded-full border border-white/20 bg-white/5 px-5 py-3 font-sans text-sm text-white placeholder:text-white/40 focus:border-pm-coral focus:outline-none" />
      <button type="submit" disabled={busy} className="mt-3 w-full rounded-full border border-white/40 px-6 py-3 font-label text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-60">
        {busy ? 'Signing in…' : 'Sign in with password'}
      </button>
      {error && <p className="mt-3 font-sans text-sm text-pm-coral" role="alert">{error}</p>}
    </form>
  );
}
