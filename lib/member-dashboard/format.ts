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

/** Copy for each involvement state. Members never see a score, rank or colour. */
export const STATE_COPY: Record<InvolvementState, { label: string; step: number; sentence: string }> = {
  getting_started: {
    label: 'Getting started',
    step: 0,
    sentence:
      'Plenty of opportunities are still open to you this membership season, from your Core Group to in-person events and introductions.',
  },
  involved: {
    label: 'Involved',
    step: 1,
    sentence:
      "You've taken part in your Core Group, Masterclasses and in-person events this membership season. Here's where you stand, and what's coming up next.",
  },
  fully_involved: {
    label: 'Fully involved',
    step: 2,
    sentence: "You've taken part in almost everything Playmakers has offered this membership season. Here's what's coming up next.",
  },
};

export const STATE_STEPS = ['Getting started', 'Involved', 'Fully involved'] as const;
