import { redirect } from 'next/navigation';

/**
 * Coaches now sign in like members, with the email on their Notion account, and
 * see their own Core Groups. Old /coach links land on the shared sign-in.
 */
export default function CoachPage() {
  redirect('/dashboard');
}
