'use client';

import { useEffect, useState, useSyncExternalStore, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { WrongPasswordError, coachPassword, fetchCoachMember, fetchCoachRenewals } from '@/lib/coach/api';
import type { MemberDashboardPayload } from '@/lib/member-dashboard/types';
import type { PlaymakersRenewalsResponse } from '@/lib/renewals/types';
import { MemberDashboard } from '@/components/dashboard/member-dashboard';
import { RenewalsView } from '@/components/renewals/renewals-view';

/**
 * Coach login: one shared password (no Atlas account), checked by the server
 * on every request. Signed in, coaches get the same renewals view admins get;
 * /coach?member=<email> opens one member's dashboard as that member sees it.
 */

const CHANGE = 'pm-coach-password-change';
const subscribe = (cb: () => void) => {
  window.addEventListener('storage', cb);
  window.addEventListener(CHANGE, cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener(CHANGE, cb);
  };
};
const remember = (pw: string) => {
  coachPassword.set(pw);
  window.dispatchEvent(new Event(CHANGE));
};
const forget = () => {
  coachPassword.clear();
  window.dispatchEvent(new Event(CHANGE));
};
const memberHref = (email: string) => `/coach?member=${encodeURIComponent(email)}`;

type View =
  | { kind: 'loading' }
  | { kind: 'renewals'; data: PlaymakersRenewalsResponse }
  | { kind: 'member'; email: string; payload: MemberDashboardPayload }
  | { kind: 'failed'; message: string };

export function CoachClient() {
  const password = useSyncExternalStore(subscribe, coachPassword.get, () => null);
  return password ? <CoachSignedIn key={password} password={password} /> : <CoachLogin />;
}

function CoachSignedIn({ password }: { password: string }) {
  const router = useRouter();
  const signOut = () => {
    router.replace('/coach');
    forget();
  };
  const [view, setView] = useState<View>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    const email = new URLSearchParams(window.location.search).get('member');
    const load: Promise<View> = email
      ? fetchCoachMember(password, email).then((payload) => ({ kind: 'member', email, payload }))
      : fetchCoachRenewals(password).then((data) => ({ kind: 'renewals', data }));
    load
      .then((next) => {
        if (live) setView(next);
      })
      .catch((err: unknown) => {
        if (!live) return;
        if (err instanceof WrongPasswordError) return forget(); // password changed since: ask again
        setView({ kind: 'failed', message: err instanceof Error ? err.message : 'Something went wrong.' });
      });
    return () => {
      live = false;
    };
  }, [password, attempt]);

  if (view.kind === 'loading') return <Shell title="Loading" busy />;
  if (view.kind === 'failed') {
    return (
      <Shell title="Something went wrong" body={view.message}>
        <CoralButton onClick={() => { setView({ kind: 'loading' }); setAttempt((n) => n + 1); }}>Try again</CoralButton>
      </Shell>
    );
  }
  if (view.kind === 'renewals') {
    return (
      <>
        <RenewalsView initial={view.data} reload={(refresh) => fetchCoachRenewals(password, refresh)} memberHref={memberHref} badge="Coach view" onSignOut={signOut} />
        <SignOutBar />
      </>
    );
  }
  const { payload, email } = view;
  if (payload.status === 'ok' && payload.dashboard) {
    return (
      <>
        <div className="fixed inset-x-0 bottom-0 z-40 bg-pm-coral font-label text-sm text-pm-indigo">
          <div className="container-page flex flex-wrap items-center justify-between gap-2 py-2.5">
            <span>
              Coach view · you are seeing <strong>{email}</strong>&apos;s dashboard exactly as they see it
            </span>
            <a href="/coach" className="font-semibold underline underline-offset-4">
              Back to renewals
            </a>
          </div>
        </div>
        <MemberDashboard data={payload.dashboard} onSignOut={signOut} />
        <SignOutBar />
      </>
    );
  }
  return <Shell title="Dashboard not available" body={payload.message ?? `We could not find an active membership for ${email}.`} />;
}

function CoachLogin() {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const pw = value.trim();
    if (!pw) return;
    setBusy(true);
    setError(null);
    try {
      await fetchCoachRenewals(pw); // checked by the server before anything is shown
      remember(pw);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
      setBusy(false);
    }
  };

  return (
    <Shell title="Coach login" body="For Playmakers coaches. Enter the coach password you were given to see member renewals and dashboards.">
      <form onSubmit={(e) => void submit(e)} className="max-w-[420px]">
        <label htmlFor="coach-password" className="font-label text-sm text-white/70">
          Coach password
        </label>
        <input
          id="coach-password"
          type="password"
          autoComplete="current-password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="mt-2 w-full rounded-full border border-white/20 bg-white/5 px-5 py-3.5 font-sans text-base text-white placeholder:text-white/40 focus:border-pm-coral focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !value.trim()}
          className="mt-3 w-full rounded-full bg-pm-coral px-6 py-3.5 font-label text-sm font-semibold text-pm-indigo transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {busy ? 'Checking…' : 'Sign in as coach'}
        </button>
        {error && (
          <p className="mt-4 font-sans text-sm text-pm-coral" role="alert">
            {error}
          </p>
        )}
        <a href="/dashboard" className="mt-8 inline-block font-label text-sm text-white/60 underline underline-offset-4 hover:text-white">
          Member or admin? Sign in here
        </a>
      </form>
    </Shell>
  );
}

function Shell({ title, body, busy = false, children }: { title: string; body?: string; busy?: boolean; children?: React.ReactNode }) {
  return (
    <main className="bg-pm-indigo text-white" aria-busy={busy}>
      <div className="container-page min-h-[70vh] pt-[max(120px,calc(190*var(--k)))] pb-24">
        <p className="font-label text-xs font-medium tracking-[0.12em] text-pm-coral uppercase">Playmakers coaches</p>
        <h1 className="mt-3 font-display text-[44px] leading-none uppercase md:text-[56px]">{title}</h1>
        {body && <p className="mt-4 max-w-[560px] font-sans text-base text-white/70">{body}</p>}
        {children && <div className="mt-8">{children}</div>}
      </div>
    </main>
  );
}

function CoralButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="rounded-full bg-pm-coral px-6 py-3.5 font-label text-sm font-semibold text-pm-indigo transition-opacity hover:opacity-90">
      {children}
    </button>
  );
}

function SignOutBar() {
  const router = useRouter();
  return (
    <div className="bg-band">
      <div className="container-page flex flex-wrap items-center justify-between gap-3 py-6 font-label text-sm text-pm-indigo/70">
        <span>Signed in as a coach</span>
        <button
          type="button"
          onClick={() => {
            router.replace('/coach');
            forget();
          }}
          className="text-pm-indigo underline underline-offset-4 hover:text-pm-forest"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
