'use client';

import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase/client';
import { fetchMyDashboard } from '@/lib/member-dashboard/api';
import type { MemberDashboardPayload } from '@/lib/member-dashboard/types';
import { AuthGate } from './auth-gate';
import { MemberDashboard } from './member-dashboard';

const CONTACT_EMAIL = 'playmakers@sportstechx.com';

type LoadState = { kind: 'loading' } | { kind: 'loaded'; payload: MemberDashboardPayload } | { kind: 'failed'; message: string };

export function DashboardClient() {
  return <AuthGate>{(session) => <SignedIn session={session} />}</AuthGate>;
}

const signOut = () => void getSupabase().auth.signOut();

function SignedIn({ session }: { session: Session }) {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const token = session.access_token;

  // Re-runs on retry and when Supabase refreshes the token; the current view
  // stays on screen until the new response arrives, so a refresh is silent.
  useEffect(() => {
    let live = true;
    const as = new URLSearchParams(window.location.search).get('as');
    fetchMyDashboard(token, as)
      .then((payload) => { if (live) setState({ kind: 'loaded', payload }); })
      .catch((err: unknown) => {
        if (live) setState({ kind: 'failed', message: err instanceof Error ? err.message : 'We could not load your dashboard.' });
      });
    return () => { live = false; };
  }, [token, attempt]);

  const retry = () => {
    setState({ kind: 'loading' });
    setAttempt((n) => n + 1);
  };

  if (state.kind === 'loading') {
    return <Notice title="Loading your season" busy />;
  }
  if (state.kind === 'failed') {
    return <Notice title="Something went wrong" body={state.message} action={<PrimaryButton onClick={retry}>Try again</PrimaryButton>} />;
  }

  const { payload } = state;
  if (payload.status === 'ok' && payload.dashboard) {
    return (
      <>
        <MemberDashboard data={payload.dashboard} />
        <SignOutBar email={session.user.email} />
      </>
    );
  }
  if (payload.status === 'not_member') {
    return (
      <Notice
        title="No membership found"
        body={payload.message ?? `We could not find an active Playmakers membership for ${session.user.email}.`}
        action={<PrimaryButton onClick={signOut}>Sign in with a different email</PrimaryButton>}
      />
    );
  }
  return (
    <Notice
      title="Your dashboard is not available right now"
      body={payload.message ?? `Please try again in a few minutes. If it keeps happening, email ${CONTACT_EMAIL}.`}
      action={<PrimaryButton onClick={retry}>Try again</PrimaryButton>}
    />
  );
}

function Notice({ title, body, action, busy = false }: { title: string; body?: string; action?: React.ReactNode; busy?: boolean }) {
  return (
    <main className="bg-pm-indigo text-white" aria-busy={busy}>
      <div className="container-page min-h-[70vh] pt-[max(120px,calc(190*var(--k)))] pb-24">
        <p className="font-label text-xs font-medium tracking-[0.12em] text-pm-coral uppercase">Member dashboard</p>
        <h1 className="mt-3 font-display text-[40px] leading-none uppercase md:text-[52px]">{title}</h1>
        {body && <p className="mt-4 max-w-[560px] font-sans text-base text-white/70">{body}</p>}
        {action && <div className="mt-8">{action}</div>}
      </div>
    </main>
  );
}

function PrimaryButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="rounded-full bg-pm-coral px-6 py-3.5 font-label text-sm font-semibold text-pm-indigo transition-opacity hover:opacity-90">
      {children}
    </button>
  );
}

function SignOutBar({ email }: { email: string | undefined }) {
  return (
    <div className="bg-band">
      <div className="container-page flex flex-wrap items-center justify-between gap-3 py-6 font-label text-sm text-pm-indigo/70">
        <span>Signed in{email ? ` as ${email}` : ''}</span>
        <button type="button" onClick={signOut} className="text-pm-indigo underline underline-offset-4 hover:text-pm-forest">Sign out</button>
      </div>
    </div>
  );
}
