import type { Metadata } from 'next';
import { MemberDashboard } from '@/components/dashboard/member-dashboard';
import { Footer } from '@/components/sections/footer';
import { sampleDashboard } from '@/lib/member-dashboard/sample';

export const metadata: Metadata = {
  // Bare title: the root layout supplies the ' — Playmakers' template.
  title: 'Your dashboard',
  description: 'Your Playmakers membership season: sessions, events and introductions.',
  // Personal, behind a login: keep it out of search engines.
  robots: { index: false, follow: false },
};

/**
 * Member dashboard. For now it renders a made-up sample member so the design
 * can be reviewed; sign-in and the member's live data come next.
 */
export default function DashboardPage() {
  return (
    <>
      <MemberDashboard data={sampleDashboard} preview />
      <Footer />
    </>
  );
}
