import type { Metadata } from 'next';
import { DashboardClient } from '@/components/dashboard/dashboard-client';
import { Footer } from '@/components/sections/footer';

export const metadata: Metadata = {
  // Bare title: the root layout supplies the ' — Playmakers' template.
  title: 'Your dashboard',
  description: 'Your Playmakers membership season: sessions, events and introductions.',
  // Personal, behind a login: keep it out of search engines.
  robots: { index: false, follow: false },
};

/**
 * Member dashboard. Members sign in first (Supabase, same project as Atlas).
 * Signed in, it loads the member's own season from the backend (Notion data).
 */
export default function DashboardPage() {
  return (
    <>
      <DashboardClient />
      <Footer />
    </>
  );
}
