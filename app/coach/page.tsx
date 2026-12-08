import type { Metadata } from 'next';
import { CoachClient } from '@/components/coach/coach-client';
import { Footer } from '@/components/sections/footer';

export const metadata: Metadata = {
  // Bare title: the root layout supplies the ' — Playmakers' template.
  title: 'Coach login',
  description: 'Member renewals and dashboards for Playmakers coaches.',
  // Behind a password: keep it out of search engines.
  robots: { index: false, follow: false },
};

/** Coaches sign in with the shared coach password and see member renewals. */
export default function CoachPage() {
  return (
    <>
      <CoachClient />
      <Footer />
    </>
  );
}
