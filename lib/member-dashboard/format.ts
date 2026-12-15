import type { InvolvementState } from './types';

/** Playmakers sessions are scheduled on Berlin time. */
const TZ = 'Europe/Berlin';

/** en-GB writes September as "Sept"; the brand uses three letters for every month. */
const tidy = (s: string): string => s.replace('Sept', 'Sep');

const parse = (iso: string | null): Date | null => {
  if (!iso) return null;
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** Brand date style, day first: "18 Mar". */
export function dayMonth(iso: string | null): string {
  const d = parse(iso);
  return d ? tidy(d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: TZ })) : '';
}

/** "18 Mar 2026". */
export function fullDate(iso: string | null): string {
  const d = parse(iso);
  return d ? tidy(d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ })) : '';
}

/** "Feb 2026", for the season range. */
export function monthYear(iso: string | null): string {
  const d = parse(iso);
  return d ? tidy(d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: TZ })) : '';
}

/** "17:00 CET" on Berlin time. Empty when the date has no time. */
export function timeOfDay(iso: string | null): string {
  const d = parse(iso);
  if (!d || !iso || iso.length === 10) return '';
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TZ, timeZoneName: 'short' });
  return time.replace('GMT+1', 'CET').replace('GMT+2', 'CEST');
}

/** "Wed, 14 Jan · 17:00 CET", for the next Core Group session. Date only when no time is known. */
export function sessionWhen(iso: string | null): string {
  const d = parse(iso);
  if (!d) return '';
  const date = tidy(d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: TZ }));
  const time = timeOfDay(iso);
  return time ? `${date} · ${time}` : date;
}

/** Whole months from today until the season ends: "2 months to go". Null when unknown or past. */
export function monthsToGo(end: string | null, today: Date = new Date()): string | null {
  const d = parse(end);
  if (!d) return null;
  const months = (d.getFullYear() - today.getFullYear()) * 12 + (d.getMonth() - today.getMonth());
  if (d.getTime() < today.getTime()) return null;
  if (months <= 0) return 'Renews this month';
  return `${months} ${months === 1 ? 'month' : 'months'} to go`;
}

/**
 * The member-facing involvement states (Thomas, Dec 2026). Each is the
 * translation of the internal traffic light: green, yellow, red, onboarding.
 * Members never see a score, rank or colour. Wording is Thomas's, from the
 * wireframe; sentences never claim a specific activity was done.
 */
export const STATE_COPY: Record<InvolvementState, { label: string; step: number | null; sentence: string }> = {
  fully_involved: {
    label: 'Fully involved',
    step: 2,
    sentence:
      "You're making the most of your membership this season, drawing on the rich experience of your fellow members and adding to theirs. Below is your season so far and what's coming up next.",
  },
  involved: {
    label: 'Involved',
    step: 1,
    sentence:
      "You're an active part of the network this season. Each online session, in-person event, and one-on-one connection adds to what you gain from your fellow members, and what they gain from you.",
  },
  ready_for_more: {
    label: 'Ready for more',
    step: 0,
    sentence:
      'There is more value waiting for you this season. Each online session, in-person event, and one-on-one connection adds to what you gain from your fellow members, and what they gain from you.',
  },
  getting_started: {
    label: 'Getting started',
    step: null,
    sentence:
      'Welcome to your first season. The more you take part, the more you gain from your fellow members, and they from you. Your involvement level appears after three Core Group sessions.',
  },
};

/** The scale shown beside the state; "Getting started" has none. */
export const STATE_STEPS = ['Ready for more', 'Involved', 'Fully involved'] as const;
