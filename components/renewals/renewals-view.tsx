'use client';

/**
 * Admin-only member renewals, in the Playmakers look. Same data, filters and
 * behaviour as the admin panel's Playmakers page (GET /api/admin/playmakers/
 * renewals): who renews when, how healthy each member's year has been and
 * what drives the score. Read-only; Notion is the source of truth.
 */
import { useMemo, useState } from 'react';
import { HEALTH_META, daysUntil, fmtDate, kpis, renewalRunway, scoreHistogram } from '@/lib/renewals/model';
import type { PlaymakersMember, PlaymakersRenewalsResponse, RenewalHealth } from '@/lib/renewals/types';
import { HealthStrip, RunwayChart, ScoreHistogram } from './charts';
import { MemberDetail } from './member-detail';
import { MembersTable } from './members-table';

const ENGAGEMENT_INTRO =
  'Engagement Scores (0–100) show how actively members use Playmakers, based on attendance and introductions. The traffic light system translates engagement scores into Renewal Health Status: green is on track, yellow needs attention, red is at strong risk and needs proactive re-engagement.';

const DUE_WINDOWS = [
  { key: 'all', label: 'Any date' },
  { key: '30', label: 'Due ≤ 30 days' },
  { key: '90', label: 'Due ≤ 90 days' },
] as const;
type DueWindow = (typeof DUE_WINDOWS)[number]['key'];

const chip = (on: boolean) =>
  `rounded-full border px-3.5 py-1.5 font-label text-sm transition-colors ${on ? 'border-pm-indigo bg-pm-indigo text-white' : 'border-pm-indigo/20 text-pm-indigo hover:bg-band'}`;
const field = 'rounded-full border border-pm-indigo/20 bg-white px-4 py-2 font-sans text-sm text-pm-indigo outline-none focus:border-pm-indigo';

function Card({ title, meta, action, children, padded = true }: { title: string; meta?: string; action?: React.ReactNode; children: React.ReactNode; padded?: boolean }) {
  return (
    <section className="rounded-2xl border border-pm-indigo/10 bg-white">
      <div className="flex flex-wrap items-end justify-between gap-3 px-5 pt-5 md:px-6">
        <div>
          <h2 className="font-display text-[30px] leading-none uppercase">{title}</h2>
          {meta && <p className="mt-1 font-label text-xs text-pm-indigo/55">{meta}</p>}
        </div>
        {action}
      </div>
      <div className={padded ? 'p-5 md:p-6' : 'pt-4'}>{children}</div>
    </section>
  );
}

function Stat({ label, value, sub, tone }: { label: string; value: number | string; sub?: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <p className="font-label text-sm text-white/70">{label}</p>
      <p className="mt-1 font-display text-[44px] leading-none" style={tone ? { color: tone } : undefined}>
        {value}
      </p>
      {sub && <p className="mt-2 font-sans text-xs text-white/60">{sub}</p>}
    </div>
  );
}

function SetupNotice({ data }: { data: PlaymakersRenewalsResponse }) {
  const steps =
    data.status === 'no_access'
      ? ['Open the PLAYMAKERS – Sports Tech Founders Network page in Notion (needs Full access).', '“…” → Connections → Add connection → Atlas Admin – Playmakers → Confirm.', 'Come back here and press Refresh.']
      : data.status === 'not_configured'
        ? ['Add NOTION_PLAYMAKERS_KEY (the Atlas Admin – Playmakers token) to the server environment.', 'Restart the server, then press Refresh.']
        : ['Press Refresh in a minute. If it keeps failing, check the server logs.'];
  return (
    <div className="rounded-2xl border-t-4 border-pm-coral bg-white p-6">
      <p className="font-display text-[28px] leading-none uppercase">{data.status === 'error' ? 'Notion could not be reached' : 'Connect Notion to see renewals'}</p>
      {data.message && <p className="mt-2 text-sm text-pm-indigo/70">{data.message}</p>}
      <ol className="mt-3 list-decimal pl-5 text-sm leading-7">
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </div>
  );
}

/** "Core 1", "Core 1 and Core 3", "Core 1, Core 2 and Core 3". */
function listGroups(names: string[]): string {
  if (names.length <= 1) return names[0] ?? 'no Core Group';
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

export function RenewalsView({
  initial,
  reload,
  memberHref,
  badge,
  onSignOut,
  coachHref,
}: {
  initial: PlaymakersRenewalsResponse;
  /** Reads renewals again; `true` skips the server's 5-minute cache. */
  reload: (refresh: boolean) => Promise<PlaymakersRenewalsResponse>;
  /** Where a member's own dashboard opens (a new tab). */
  memberHref: (email: string) => string;
  /** Header badge, e.g. "Admin only" or "Coach view". */
  badge: string;
  onSignOut: () => void;
  /** Admins: where "view as coach" opens for a coach (a new tab). Shown when the feed lists coaches. */
  coachHref?: (email: string) => string;
}) {
  const [data, setData] = useState(initial);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshNote, setRefreshNote] = useState<string | null>(null);
  const [health, setHealth] = useState<RenewalHealth | null>(null);
  const [region, setRegion] = useState('');
  const [group, setGroup] = useState('');
  const [membership, setMembership] = useState<'' | 'founding' | 'regular'>('');
  const [due, setDue] = useState<DueWindow>('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<PlaymakersMember | null>(null);

  const members = data.members;
  const groupNames = useMemo(() => new Map(data.coreGroups.map((g) => [g.id, g.name])), [data]);
  const groupName = (m: PlaymakersMember): string | null =>
    m.coreGroupIds
      .map((id) => groupNames.get(id))
      .filter(Boolean)
      .join(', ') || null;
  const regions = useMemo(() => [...new Set(members.map((m) => m.region).filter((r): r is string => !!r))].sort(), [members]);

  const k = useMemo(() => kpis(members), [members]);
  const runway = useMemo(() => renewalRunway(members), [members]);
  const histogram = useMemo(() => scoreHistogram(members), [members]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return members.filter((m) => {
      if (health && m.health !== health) return false;
      if (region && m.region !== region) return false;
      if (group && !m.coreGroupIds.includes(group)) return false;
      if (membership && !!m.founding !== (membership === 'founding')) return false;
      if (due !== 'all') {
        const d = daysUntil(m.renewalDate);
        if (d === null || d < 0 || d > Number(due)) return false;
      }
      return !needle || `${m.startup} ${m.founder ?? ''} ${m.email ?? ''}`.toLowerCase().includes(needle);
    });
  }, [members, health, region, group, membership, due, q]);

  const refresh = async () => {
    setRefreshing(true);
    setRefreshNote(null);
    try {
      const fresh = await reload(true);
      setData(fresh);
      setRefreshNote(fresh.status === 'ok' ? `Read ${fresh.members.length} members from Notion` : 'Notion is not connected yet');
    } catch (e) {
      setRefreshNote(e instanceof Error ? e.message : 'Refresh failed');
    } finally {
      setRefreshing(false);
    }
  };

  const ok = data.status === 'ok';
  const filtersOn = !!(health || region || group || membership || due !== 'all' || q);
  const clearFilters = () => {
    setHealth(null);
    setRegion('');
    setGroup('');
    setMembership('');
    setDue('all');
    setQ('');
  };
  const readAt = data.fetchedAt ? new Date(data.fetchedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—';

  return (
    <main className="bg-band text-pm-indigo">
      <header className="bg-pm-indigo pt-[max(120px,calc(190*var(--k)))] pb-10 text-white">
        <div className="container-page">
          <p className="inline-block rounded-full border border-pm-coral/50 px-3 py-1 font-label text-xs tracking-[0.08em] text-pm-coral uppercase">{badge}</p>
          <div className="mt-5 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-label text-xs font-medium tracking-[0.12em] text-pm-coral uppercase">
                {ok ? `Scores as of ${fmtDate(data.dataAsOf)} · read ${readAt}` : 'Playmakers'}
              </p>
              <h1 className="mt-3 font-display text-[44px] leading-none uppercase md:text-[64px]">Member Engagement and Renewals</h1>
              <p className="mt-3 max-w-[640px] font-sans text-base text-white/70">
                {data.coach
                  ? `Showing ${data.coach.name}'s members in ${listGroups(data.coach.coreGroups.map((g) => g.name))}. ${ENGAGEMENT_INTRO} Click a member's name to open their individual membership dashboard.`
                  : `Showing active Playmakers members. ${ENGAGEMENT_INTRO} Read live from Notion; edit there. Click a member's name to open their individual membership dashboard.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {data.notionUrl && (
                <a href={data.notionUrl} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/25 px-5 py-2.5 font-label text-sm font-semibold hover:bg-white/10">
                  Open in Notion ↗
                </a>
              )}
              <button
                type="button"
                onClick={() => void refresh()}
                disabled={refreshing}
                className="rounded-full bg-pm-coral px-5 py-2.5 font-label text-sm font-semibold text-pm-indigo hover:opacity-90 disabled:opacity-60"
              >
                {refreshing ? 'Refreshing…' : 'Refresh'}
              </button>
              <button type="button" onClick={onSignOut} className="rounded-full border border-white/25 px-5 py-2.5 font-label text-sm font-semibold text-white hover:bg-white/10">
                Sign out
              </button>
            </div>
          </div>
          {coachHref && data.coaches && data.coaches.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-2 font-label text-sm">
              <span className="text-white/60">View as coach:</span>
              {data.coaches.map((c) => (
                <a
                  key={c.email}
                  href={coachHref(c.email)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-white/25 px-4 py-1.5 font-semibold text-white hover:bg-white/10"
                >
                  {c.name} · {listGroups(c.coreGroups)} ↗
                </a>
              ))}
            </div>
          )}
          {refreshNote && (
            <p className="mt-3 font-label text-sm text-white/70" role="status">
              {refreshNote}
            </p>
          )}
          {ok && (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Stat label="Average Engagement Score" value={k.avgScore ?? '—'} sub={`of ${k.total} active member${k.total === 1 ? '' : 's'}`} />
              <Stat label="At risk (red + yellow)" value={k.byHealth.red + k.byHealth.yellow} tone={HEALTH_META.red.color} sub={`${k.byHealth.red} red · ${k.byHealth.yellow} yellow`} />
              <Stat
                label="Renewing in 90 days"
                value={k.due90}
                tone="var(--pm-coral)"
                sub={k.due90 ? `${k.atRiskDue90} at risk · ${k.due30} within 30 days` : 'None in the next 90 days'}
              />
              <Stat label="On auto-renewal" value={k.autoRenew} sub={k.total ? `${Math.round((k.autoRenew / k.total) * 100)}% of members` : undefined} />
            </div>
          )}
        </div>
      </header>

      <div className="container-page space-y-6 py-10 md:py-14">
        {!ok && <SetupNotice data={data} />}
        {ok && (
          <>
            <Card
              title="Engagement Score Distribution"
              meta={`Members per 10 points, split by average score contribution${histogram.unscored ? ` · ${histogram.unscored} onboarding or unscored left out` : ''}`}
            >
              <ScoreHistogram buckets={histogram.buckets} />
            </Card>

            <Card title="Renewal Health Status" meta="Click a colour to filter the table">
              <HealthStrip counts={k.byHealth} total={k.total} active={health} onPick={setHealth} />
            </Card>

            <Card
              title="Renewal Runway"
              meta={`Next ${runway.buckets.length} months${runway.later ? ` · ${runway.later} later` : ''}${runway.overdue ? ` · ${runway.overdue} overdue` : ''}${runway.undated ? ` · ${runway.undated} without a date` : ''}`}
            >
              <RunwayChart buckets={runway.buckets} />
            </Card>

            <Card
              title="Engagement and Renewal Health by Member"
              meta={`${filtered.length} of ${members.length} · most at risk first`}
              padded={false}
              action={
                filtersOn ? (
                  <button type="button" onClick={clearFilters} className="font-label text-sm text-pm-indigo underline underline-offset-4 hover:text-pm-forest">
                    Clear filters
                  </button>
                ) : undefined
              }
            >
              <div className="flex flex-wrap items-center gap-2 border-b border-pm-indigo/10 px-5 pb-4 md:px-6">
                <input className={`${field} min-w-[240px]`} placeholder="Search startup, founder or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
                {(['red', 'yellow', 'green', 'onboarding'] as RenewalHealth[])
                  .filter((h) => k.byHealth[h] > 0)
                  .map((h) => (
                    <button key={h} type="button" className={chip(health === h)} onClick={() => setHealth(health === h ? null : h)}>
                      {HEALTH_META[h].label} · {k.byHealth[h]}
                    </button>
                  ))}
                {DUE_WINDOWS.map((w) => (
                  <button key={w.key} type="button" className={chip(due === w.key)} onClick={() => setDue(w.key)}>
                    {w.label}
                  </button>
                ))}
                {regions.length > 1 && (
                  <select className={field} value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Region">
                    <option value="">All regions</option>
                    {regions.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                )}
                {members.some((m) => m.founding) && (
                  <select className={field} value={membership} onChange={(e) => setMembership(e.target.value as '' | 'founding' | 'regular')} aria-label="Membership type">
                    <option value="">All memberships</option>
                    <option value="founding">Founding members</option>
                    <option value="regular">Other members</option>
                  </select>
                )}
                {data.coreGroups.length > 1 && (
                  <select className={field} value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Core group">
                    <option value="">All core groups</option>
                    {data.coreGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              {filtered.length ? (
                <MembersTable members={filtered} groupName={groupName} onOpen={setOpen} memberHref={memberHref} resetKey={`${health}|${region}|${group}|${membership}|${due}|${q}`} />
              ) : (
                <p className="p-6 text-center text-sm text-pm-indigo/55">No members match these filters.</p>
              )}
            </Card>
          </>
        )}
      </div>

      {open && <MemberDetail member={open} groupName={groupName(open)} memberHref={memberHref} onClose={() => setOpen(null)} />}
    </main>
  );
}
