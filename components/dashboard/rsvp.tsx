'use client';

import { useState } from 'react';
import type { Rsvp, UpcomingItem } from '@/lib/member-dashboard/types';
import { NEW_TAB } from './ui';

/** Saves the member's RSVP (going) or cancels it; resolves to their new state in Circle. */
export type SendRsvp = (eventId: string, going: boolean) => Promise<Rsvp>;

/**
 * RSVP state for the whole dashboard, so the tile and the programme card for
 * the same event always agree. Without `onRsvp` (admin and coach previews)
 * nothing can be changed and the buttons link out to Circle instead.
 */
export function useRsvps(onRsvp?: SendRsvp) {
  const [saved, setSaved] = useState<Record<string, Rsvp>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<{ id: string; message: string } | null>(null);

  const stateOf = (item: UpcomingItem): Rsvp => (item.id in saved ? saved[item.id] : item.rsvp);
  const canChange = (item: UpcomingItem) => !!onRsvp && item.canRsvp;

  async function change(item: UpcomingItem, going: boolean) {
    if (!onRsvp || busy) return;
    setBusy(item.id);
    setError(null);
    try {
      const next = await onRsvp(item.id, going);
      setSaved((s) => ({ ...s, [item.id]: next }));
    } catch (e) {
      setError({ id: item.id, message: (e as Error).message });
    } finally {
      setBusy(null);
    }
  }

  return { stateOf, canChange, change, busy, error };
}

export type Rsvps = ReturnType<typeof useRsvps>;

const TONES = {
  primary: 'bg-pm-forest text-white hover:bg-pm-forest/90',
  outline: 'border border-pm-indigo/20 hover:bg-pm-indigo/5',
  light: 'bg-white text-pm-indigo hover:bg-white/90',
  /** A small underlined link on the green "Next session" card. */
  inline: '!p-0 !text-left text-xs text-white underline underline-offset-2 hover:text-white/80',
  /** The same small link on a light card (later "Upcoming" sessions). */
  link: '!p-0 !text-left text-xs text-pm-forest underline underline-offset-2 hover:text-pm-forest/80',
} as const;

/**
 * One event's RSVP control: "Confirm participation" / "RSVP" until the member
 * is going, then "You're going ✓" with a small "Can't make it". When Circle
 * only invited them (the event needs confirming there), it says so and links
 * to the event. Falls back to a plain link when RSVP isn't possible here.
 * Core Group sessions from the Google Calendar (`via: 'calendar'`) are
 * confirmed by accepting the invite in the member's own calendar, so they
 * only show the answer: going, "Accept your calendar invite", or "Not going".
 */
export function RsvpAction({
  item,
  rsvps,
  label,
  href,
  tone,
  className = '',
}: {
  item: UpcomingItem | null;
  rsvps: Rsvps;
  label: string;
  href: string;
  tone: keyof typeof TONES;
  className?: string;
}) {
  const base = `rounded-lg px-3 py-2.5 text-center font-label text-sm font-semibold transition-colors ${className}`;
  const state = item ? rsvps.stateOf(item) : null;
  const onDark = tone === 'light' || tone === 'inline';
  const small = tone === 'inline' || tone === 'link';
  const muted = onDark ? 'text-white/80' : 'text-stone';

  if (item?.via === 'calendar' && state !== 'going') {
    return (
      <span className={`${base} ${small ? `!p-0 !text-left text-xs ${onDark ? 'text-white/90' : 'text-stone'}` : onDark ? 'bg-white/15 text-white' : 'bg-pm-indigo/5 text-stone'}`}>
        {state === 'declined' ? 'Not going' : small ? 'Accept your invite' : 'Accept your calendar invite'}
      </span>
    );
  }

  if (item && state === 'going') {
    return (
      <div className={`flex flex-col gap-1 ${small ? 'items-start' : 'items-center'} ${className}`}>
        <span className={`w-full ${base} ${small ? `!p-0 !text-left text-xs ${onDark ? 'text-white' : 'text-pm-forest'}` : onDark ? 'bg-white/15 text-white' : 'bg-pm-forest/10 text-pm-forest'}`}>
          You&apos;re going ✓
        </span>
        {rsvps.canChange(item) && (
          <button
            type="button"
            onClick={() => rsvps.change(item, false)}
            disabled={rsvps.busy === item.id}
            className={`font-label text-xs underline underline-offset-2 disabled:opacity-60 ${muted}`}
          >
            {rsvps.busy === item.id ? 'Saving…' : "Can't make it"}
          </button>
        )}
        <RsvpError item={item} rsvps={rsvps} muted={muted} />
      </div>
    );
  }

  if (item && state === 'invited') {
    return (
      <a href={item.url ?? href} {...NEW_TAB} className={`${base} ${TONES[tone]}`}>
        {small ? 'Confirm in Circle ↗' : 'Invitation sent: confirm in Circle ↗'}
      </a>
    );
  }

  if (!item || !rsvps.canChange(item)) {
    return (
      <a href={item?.url ?? href} {...NEW_TAB} className={`${base} ${TONES[tone]}`}>
        {label}
      </a>
    );
  }

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <button
        type="button"
        onClick={() => rsvps.change(item, true)}
        disabled={rsvps.busy === item.id}
        className={`w-full ${base} ${TONES[tone]} disabled:opacity-60`}
      >
        {rsvps.busy === item.id ? 'Saving…' : label}
      </button>
      <RsvpError item={item} rsvps={rsvps} muted={muted} />
    </div>
  );
}

function RsvpError({ item, rsvps, muted }: { item: UpcomingItem; rsvps: Rsvps; muted: string }) {
  if (rsvps.error?.id !== item.id) return null;
  return (
    <p role="alert" className={`text-center font-sans text-xs ${muted}`}>
      {rsvps.error.message}
    </p>
  );
}
