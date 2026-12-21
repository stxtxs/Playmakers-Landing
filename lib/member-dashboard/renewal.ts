import { dayMonth, fullDate } from './format';
import type { MemberDashboard } from './types';

/** Playmakers' existing Stripe renewal link (Thomas, Dec 2026). */
export const RENEW_URL = 'https://buy.stripe.com/fZu00kf1L8Ep93v0Fhcwg0r';

/** Renewal opens this many days before the season ends (8 weeks). */
const RENEWAL_WINDOW_DAYS = 56;
/** From this many days left, the countdown switches from weeks to days. */
const DAYS_FROM = 14;

const DAY_MS = 86_400_000;

/** The Stripe link, with the member's email filled in when we know it. */
export function renewHref(email: string | null): string {
  return email ? `${RENEW_URL}?prefilled_email=${encodeURIComponent(email)}` : RENEW_URL;
}

export interface SeasonBadge {
  /** Mint outline and a Renew button: renewal is open, or the season has ended unrenewed. */
  open: boolean;
  icon: 'calendar' | 'check';
  title: string;
  sub: string;
  /** Hover text with the exact end date. */
  hover: string | null;
}

/** Today's date in Berlin as YYYY-MM-DD (seasons end on Berlin days). */
function berlinDay(now: Date): string {
  return now.toLocaleDateString('en-CA', { timeZone: 'Europe/Berlin' });
}

const utc = (day: string): number => Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10));

/** Whole months from `from` to `to`, rounded down (both YYYY-MM-DD). */
function wholeMonths(from: string, to: string): number {
  const [fy, fm, fd] = from.split('-').map(Number);
  const [ty, tm, td] = to.split('-').map(Number);
  const months = (ty - fy) * 12 + (tm - fm);
  return td < fd ? months - 1 : months;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * The season badge in the top panel (Thomas's renewal design, Dec 2026):
 * quiet for most of the season, "Renewal open" with a countdown in the last
 * 8 weeks (weeks, then days, then "Last day"), "Renewed" once the team ticks
 * "Renewed for next season" in Notion. Members on auto-renewal never see the
 * Renew button. Counted in calendar days, the last day included.
 *
 * `season.end` is Notion's "Renewal date": the day the next season starts
 * (1 Feb 2027), so the season's last day is the day before (31 Jan).
 */
export function seasonBadge(season: MemberDashboard['member']['season'], now: Date = new Date()): SeasonBadge {
  const { number: n, end: nextStart } = season;
  const quiet = (sub: string, hover: string | null = null): SeasonBadge => ({ open: false, icon: 'calendar', title: `Season ${n}`, sub, hover });
  if (!nextStart) return quiet('In progress');

  const end = new Date(utc(nextStart) - DAY_MS).toISOString().slice(0, 10);
  const hover = `Season ${n} ends ${fullDate(end)}`;

  if (season.renewed) {
    return { open: false, icon: 'check', title: 'Renewed', sub: `Season ${n + 1} from ${dayMonth(nextStart)}`, hover };
  }

  const today = berlinDay(now);
  const daysLeft = Math.round((utc(end) - utc(today)) / DAY_MS) + 1;

  if (daysLeft > RENEWAL_WINDOW_DAYS) return quiet(`${plural(wholeMonths(today, end), 'month')} to go`, hover);
  if (season.autoRenew) return quiet(daysLeft > 0 ? `Renews automatically ${dayMonth(nextStart)}` : 'Renewing automatically', hover);

  const open = (sub: string): SeasonBadge => ({ open: true, icon: 'calendar', title: 'Renewal open', sub, hover });
  if (daysLeft <= 0) return { open: true, icon: 'calendar', title: `Season ${n} ended`, sub: fullDate(end), hover };
  if (daysLeft === 1) return open(`Last day of season ${n}`);
  if (daysLeft <= DAYS_FROM) return open(`${daysLeft} days left`);
  return open(`${plural(Math.floor(daysLeft / 7), 'week')} left`);
}
