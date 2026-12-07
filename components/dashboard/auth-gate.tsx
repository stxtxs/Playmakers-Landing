'use client';

import { useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase/client';
import { SignIn } from './sign-in';

type AuthState = { kind: 'checking' } | { kind: 'signed_out' } | { kind: 'signed_in'; session: Session } | { kind: 'error'; message: string };

/**
 * Shows the sign-in screen until the member has a Supabase session, then renders
 * the dashboard. The session comes back from the email link or Google redirect
 * (the browser client exchanges the code in the URL on load).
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
    const apply = (session: Session | null) => setState(session ? { kind: 'signed_in', session } : { kind: 'signed_out' });
    supabase.auth.getSession().then(({ data }) => apply(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => apply(session));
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
        </div>
      </main>
    );
  }
  if (state.kind === 'signed_out') return <SignIn />;
  return <>{children(state.session)}</>;
}
