import { useSyncExternalStore } from 'react';

/**
 * "NEW since your last visit", remembered in the member's own browser (no
 * server or database storage). Times are stored as exact UTC instants, so the
 * comparison holds in any time zone.
 *
 * - localStorage keeps the last visit per member on this device.
 * - sessionStorage pins the "since" for the open tab, so reloading keeps the
 *   labels; the next fresh visit (a new tab) starts from this one.
 * - A first visit, or cleared storage, shows nothing as new.
 */
const LAST_SEEN = 'pm:dashboard:last-seen:';
const SINCE = 'pm:dashboard:since:';

function readSince(key: string): string | null {
  try {
    const pinned = sessionStorage.getItem(SINCE + key);
    if (pinned !== null) return pinned || null;
    const previous = localStorage.getItem(LAST_SEEN + key);
    sessionStorage.setItem(SINCE + key, previous ?? '');
    localStorage.setItem(LAST_SEEN + key, new Date().toISOString());
    return previous;
  } catch {
    // Storage blocked (private mode, settings): no NEW labels, nothing breaks.
    return null;
  }
}

const subscribe = () => () => {};

/**
 * When this member last opened their dashboard on this device, or null.
 * Pass null as the key for admin and coach previews: they neither record a
 * visit nor show labels.
 */
export function useLastSeen(key: string | null): string | null {
  return useSyncExternalStore(
    subscribe,
    () => (key ? readSince(key.toLowerCase()) : null),
    () => null,
  );
}

/** True when something dated `date` happened after `since` and is not in the future. */
export function isNewSince(since: string | null, date: string | null, now: number = Date.now()): boolean {
  if (!since || !date) return false;
  const t = Date.parse(date);
  const s = Date.parse(since);
  return !Number.isNaN(t) && !Number.isNaN(s) && t > s && t <= now;
}
