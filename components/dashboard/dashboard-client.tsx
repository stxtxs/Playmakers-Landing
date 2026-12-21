'use client';

import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase/client';
import { fetchMyDashboard, sendIntroFeedback, sendIntroRequest, sendRsvp } from '@/lib/member-dashboard/api';
import type { MemberDashboardPayload } from '@/lib/member-dashboard/types';
import { fullDate } from '@/lib/member-dashboard/format';
import { renewHref } from '@/lib/member-dashboard/renewal';
import { fetchRenewals } from '@/lib/renewals/api';
import { fetchAccess, fetchCoachMember, fetchCoachRenewals } from '@/lib/coach/api';
import type { PlaymakersRenewalsResponse } from '@/lib/renewals/types';
import { RenewalsView } from '@/components/renewals/renewals-view';
import { AuthGate } from './auth-gate';
import { MemberDashboard } from './member-dashboard';
import { NEW_TAB } from './ui';

const CONTACT_EMAIL = 'playmakers@sportstechx.com';

/** Who opened someone else's member dashboard: an admin (`?as=`) or a coach (`?member=`). */
type Preview = { by: 'admin' | 'coach'; email: string };

type LoadState =
  | { kind: 'loading' }
  | { kind: 'renewals'; data: PlaymakersRenewalsResponse }
  | { kind: 'coach'; data: PlaymakersRenewalsResponse; viewingAs: string | null }
  | { kind: 'loaded'; payload: MemberDashboardPayload; preview: Preview | null }
  | { kind: 'failed'; message: string };

/**
 * Who sees what after sign-in. The server decides the role (GET
 * /api/playmakers/access) and every route checks it again:
 * - Admins land on all member renewals, with links to view as each coach.
 * - Coaches (Facilitator on a Core Group in Notion) land on renewals for their
 *   own Core Groups. /dashboard?member=<email> opens one of their members.
 * - Everyone else gets their own member dashboard.
 * - /dashboard?as=<email> is an admin seeing a coach's view or a member's
 *   dashboard exactly as that person does; the server refuses `as` from
 *   anyone but an admin.
 */
async function load(token: string, as: string | null, member: string | null): Promise<LoadState> {
  if (member) {
    return { kind: 'loaded', payload: await fetchCoachMember(token, member), preview: { by: 'coach', email: member } };
  }
  const access = await fetchAccess(token, as);
  if (access.role === 'admin') return { kind: 'renewals', data: await fetchRenewals(token) };
  if (access.role === 'coach') return { kind: 'coach', data: await fetchCoachRenewals(token, false, as), viewingAs: as };
  return { kind: 'loaded', payload: await fetchMyDashboard(token, as), preview: as ? { by: 'admin', email: as } : null };
}

const asHref = (email: string) => `/dashboard?as=${encodeURIComponent(email)}`;
const memberOfCoachHref = (email: string) => `/dashboard?member=${encodeURIComponent(email)}`;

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
    const params = new URLSearchParams(window.location.search);
    load(token, params.get('as'), params.get('member'))
      .then((next) => { if (live) setState(next); })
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

  if (state.kind === 'renewals') {
    return (
      <>
        <RenewalsView
          initial={state.data}
          reload={(refresh) => fetchRenewals(token, refresh)}
          memberHref={asHref}
          coachHref={asHref}
          badge="Admin only"
          onSignOut={signOut}
        />
        <SignOutBar email={session.user.email} />
      </>
    );
  }

  if (state.kind === 'coach') {
    const { data, viewingAs } = state;
    return (
      <>
        {viewingAs && (
          <PreviewBar>
            Admin view · you are seeing <strong>{data.coach?.name ?? viewingAs}</strong>&apos;s coach view exactly as they see it
          </PreviewBar>
        )}
        <RenewalsView
          initial={data}
          reload={(refresh) => fetchCoachRenewals(token, refresh, viewingAs)}
          memberHref={viewingAs ? asHref : memberOfCoachHref}
          badge="Coach view"
          onSignOut={signOut}
        />
        <SignOutBar email={session.user.email} />
      </>
    );
  }

  const { payload, preview } = state;
  if (payload.status === 'ok' && payload.dashboard) {
    return (
      <>
        {preview && (
          <PreviewBar>
            {preview.by === 'admin' ? 'Admin' : 'Coach'} view · you are seeing <strong>{preview.email}</strong>&apos;s dashboard exactly as they see it
          </PreviewBar>
        )}
        <MemberDashboard
          data={payload.dashboard}
          onSignOut={signOut}
          visitKey={preview ? null : (session.user.email ?? null)}
          onFeedback={preview ? undefined : (introId, value, reason) => sendIntroFeedback(token, introId, value, reason)}
          onRequestIntro={preview ? undefined : (request) => sendIntroRequest(token, request)}
          onRsvp={preview ? undefined : (eventId, going) => sendRsvp(token, eventId, going)}
        />
        <SignOutBar email={session.user.email} />
      </>
    );
  }
  if (payload.status === 'season_ended') {
    const renew = preview ? null : renewHref(session.user.email ?? null);
    return (
      <Notice
        title="Your membership season has ended"
        body={`Your season ended on ${fullDate(payload.seasonEndedOn ?? null)}. Renew to keep your dashboard and your place in Playmakers. Questions? Email ${CONTACT_EMAIL}.`}
        action={
          renew ? (
            <a href={renew} {...NEW_TAB} className="inline-block rounded-full bg-pm-coral px-6 py-3.5 font-label text-sm font-semibold text-pm-indigo transition-opacity hover:opacity-90">
              Renew your membership
            </a>
          ) : undefined
        }
      />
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

/** Pinned bar on a page opened from renewals: someone else's dashboard or coach view. */
function PreviewBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 bg-pm-coral font-label text-sm text-pm-indigo">
      <div className="container-page flex flex-wrap items-center justify-between gap-2 py-2.5">
        <span>{children}</span>
        <a href="/dashboard" className="font-semibold underline underline-offset-4">
          Back to renewals
        </a>
      </div>
    </div>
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
