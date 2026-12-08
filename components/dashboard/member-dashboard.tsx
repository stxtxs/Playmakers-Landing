'use client';

import { useState } from 'react';
import type { ConnectionItem, MemberDashboard as Data, SessionItem } from '@/lib/member-dashboard/types';
import { STATE_COPY, STATE_STEPS, dayMonth, fullDate, monthYear } from '@/lib/member-dashboard/format';
import { EVENTS_URL, INTRO_REQUEST_URL, coreGroupLinks } from '@/lib/member-dashboard/circle';

/**
 * The Playmakers member dashboard: one member's own season. Built on the
 * Playmakers brand palette (Coral, Indigo, Forest) and the site's type
 * (Teko display, Space Grotesk labels, Inter body). Dates are day first.
 *
 * Read-only for now: actions link out to Circle (RSVP, sessions, recordings)
 * or email (introductions) until the in-dashboard versions ship.
 */
export function MemberDashboard({ data, preview = false, onSignOut }: { data: Data; preview?: boolean; onSignOut?: () => void }) {
  const { member, involvement, coreGroup, masterclasses, inPerson, upcoming, connections } = data;
  const links = coreGroupLinks(member.coreGroup?.name);
  const state = STATE_COPY[involvement.state];
  const nextInPerson = upcoming.find((u) => u.kind === 'in_person') ?? null;
  const nextSession = upcoming.find((u) => u.kind === 'core_group') ?? null;
  const nextMasterclass = upcoming.find((u) => u.kind === 'masterclass') ?? null;
  const season = member.season;

  return (
    <main className="bg-band text-pm-indigo">
      <header className="bg-pm-indigo pt-[max(120px,calc(190*var(--k)))] text-white">
        <div className="container-page">
          {onSignOut && (
            <div className="mb-4 flex justify-end">
              <button type="button" onClick={onSignOut} className="rounded-full border border-white/25 px-5 py-2.5 font-label text-sm font-semibold text-white hover:bg-white/10">
                Sign out
              </button>
            </div>
          )}
          {preview && (
            <p className="mb-6 inline-block rounded-full border border-pm-coral/50 px-3 py-1 font-label text-xs tracking-[0.08em] text-pm-coral uppercase">
              Design preview · sample data
            </p>
          )}
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-label text-xs font-medium tracking-[0.12em] text-pm-coral uppercase">
                Membership season {season.number}
                {season.start && season.end && ` · ${monthYear(season.start)} – ${monthYear(season.end)}`}
              </p>
              <h1 className="mt-3 font-display text-[44px] leading-none uppercase md:text-[64px]">
                Welcome back{member.firstName ? `, ${member.firstName}` : ''}
              </h1>
              {member.coreGroup && (
                <p className="mt-4 inline-flex flex-wrap items-center gap-x-2 rounded-full bg-white/10 px-4 py-1.5 font-label text-sm text-white">
                  You&apos;re in <strong className="text-pm-coral">{member.coreGroup.name}</strong>
                  {member.coreGroup.coach && (
                    <>
                      with Coach <strong className="text-pm-coral">{member.coreGroup.coach}</strong>
                    </>
                  )}
                </p>
              )}
              <p className="mt-3 font-sans text-base text-white/70">
                Here&apos;s how your membership season is going, and what&apos;s still ahead.
              </p>
            </div>
            {season.month !== null && (
              <div className="w-full max-w-[280px]">
                <div className="flex justify-between font-label text-xs text-white/70">
                  <span>Membership season progress</span>
                  <span>
                    Month {season.month} of {season.months}
                  </span>
                </div>
                <Bar value={season.month} max={season.months} className="mt-2" fill="bg-pm-coral" track="bg-white/15" />
              </div>
            )}
          </div>
          <nav aria-label="Dashboard sections" className="mt-8 flex gap-6 font-label text-sm">
            {[
              ['Overview', '#overview'],
              ['Your sessions', '#sessions'],
              ['Your connections', '#connections'],
            ].map(([label, href], i) => (
              <a
                key={href}
                href={href}
                className={`border-b-2 pb-3 transition-colors ${i === 0 ? 'border-pm-coral text-white' : 'border-transparent text-white/60 hover:text-white'}`}
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <div className="container-page space-y-14 py-10 md:py-14">
        {/* ── Overview ── */}
        <section id="overview" className="scroll-mt-32 rounded-2xl bg-pm-indigo p-6 text-white md:p-8">
          <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-start">
            <div>
              <Label className="text-white/60">Your involvement this membership season</Label>
              <h2 className="mt-2 font-display text-[40px] leading-none uppercase md:text-[52px]">{state.label}</h2>
              <p className="mt-3 max-w-[560px] font-sans text-base leading-relaxed text-white/80">{state.sentence}</p>
            </div>
            <div>
              <div className="grid grid-cols-3 gap-1.5">
                {STATE_STEPS.map((step, i) => (
                  <div
                    key={step}
                    className={`h-2 rounded-full ${i === state.step ? 'bg-pm-coral' : i < state.step ? 'bg-pm-coral/40' : 'bg-white/15'}`}
                  />
                ))}
              </div>
              <div className="mt-2 grid grid-cols-3 font-label text-xs text-white/60">
                {STATE_STEPS.map((step, i) => (
                  <span
                    key={step}
                    className={`${i === 1 ? 'text-center' : i === 2 ? 'text-right' : ''} ${i === state.step ? 'font-semibold text-white' : ''}`}
                  >
                    {step}
                  </span>
                ))}
              </div>
              <p className="mt-3 font-sans text-xs text-white/50">
                Based on your Core Groups, Masterclasses, in-person events and introductions this season.
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Core Groups"
              value={coreGroup.attended}
              of={coreGroup.held}
              note={coreGroup.held ? `${coreGroup.held - coreGroup.attended} missed · recaps in your group space` : 'Your first session is coming up'}
              action={{ label: 'Your Core Group sessions', href: links.sessions, primary: true }}
            />
            <StatCard
              title="Masterclasses"
              value={masterclasses.attended}
              of={masterclasses.held}
              note={
                masterclasses.held - masterclasses.attended > 0
                  ? `${masterclasses.held - masterclasses.attended} to catch up on`
                  : 'All caught up'
              }
              action={
                nextMasterclass
                  ? { label: `RSVP · ${dayMonth(nextMasterclass.date)}`, href: nextMasterclass.url ?? EVENTS_URL }
                  : { label: 'Upcoming Masterclasses', href: EVENTS_URL }
              }
            />
            <StatCard
              title="In-person events"
              value={inPerson.attended}
              note={
                inPerson.attended
                  ? `${inPerson.membersMet} ${inPerson.membersMet === 1 ? 'member' : 'members'} met in person`
                  : 'Meet members at the next one'
              }
              action={{
                label: nextInPerson ? `RSVP · ${dayMonth(nextInPerson.date)}` : 'See upcoming events',
                href: nextInPerson?.url ?? EVENTS_URL,
              }}
            />
            <StatCard
              title="Connections"
              value={connections.total}
              split={{ a: connections.members, b: connections.external }}
              note={
                `${connections.members} ${connections.members === 1 ? 'member' : 'members'} · ${connections.external} external` +
                (connections.inProgress ? ` · ${connections.inProgress} in progress` : '')
              }
              action={{ label: 'Request an introduction', href: INTRO_REQUEST_URL }}
            />
          </div>
        </section>

        {/* ── Sessions ── */}
        <section id="sessions" className="scroll-mt-32 space-y-5">
          <SectionTitle>Your sessions</SectionTitle>

          <Card>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-label text-lg font-semibold">
                Core Group season{member.coreGroup ? ` · ${member.coreGroup.name}` : ''}
              </h3>
              <span className="font-sans text-sm text-stone">Your personal board of advisors</span>
            </div>
            <ul className="mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-9">
              {coreGroup.sessions.map((s) => (
                <SessionTile key={s.id} session={s} recapUrl={links.recordings} />
              ))}
              <li>
                <a
                  href={nextSession?.url ?? links.sessions}
                  className="flex h-full min-h-[88px] flex-col justify-between rounded-xl border-2 border-pm-forest bg-white p-3 transition-colors hover:bg-pm-forest/5"
                >
                  <span className="font-label text-xs font-semibold text-pm-forest">
                    Next{nextSession ? ` · ${dayMonth(nextSession.date)}` : ''}
                  </span>
                  <span className="font-label text-sm font-semibold">{nextSession ? 'RSVP' : 'See schedule'}</span>
                </a>
              </li>
            </ul>
            <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 font-sans text-xs text-stone">
              <span>Filled: attended</span>
              <span>Dashed: missed, recap available</span>
            </p>
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <h3 className="font-label text-lg font-semibold">Masterclasses</h3>
              {masterclasses.items.length ? (
                <ul className="mt-3 divide-y divide-pm-indigo/10">
                  {[...masterclasses.items].reverse().map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-4 py-3">
                      <div>
                        <p className="font-sans text-sm font-semibold">{m.title}</p>
                        <p className="font-sans text-xs text-stone">{monthYear(m.date)}</p>
                      </div>
                      {m.attended ? (
                        <span className="shrink-0 font-label text-xs font-semibold text-pm-forest">Attended</span>
                      ) : (
                        <span className="shrink-0 font-label text-xs text-stone">Missed</span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>No Masterclasses yet this season.</Empty>
              )}
            </Card>

            <Card>
              <h3 className="font-label text-lg font-semibold">In-person events</h3>
              {nextInPerson && (
                <div className="mt-3 rounded-xl border-2 border-pm-coral bg-pm-coral/10 p-4">
                  <p className="font-label text-xs font-semibold text-pm-forest">Coming up · {dayMonth(nextInPerson.date)}</p>
                  <p className="mt-1 font-sans text-sm font-semibold">{nextInPerson.title}</p>
                  <a
                    href={nextInPerson.url ?? EVENTS_URL}
                    className="mt-3 inline-block rounded-lg bg-pm-forest px-4 py-2 font-label text-sm font-semibold text-white hover:bg-pm-forest/90"
                  >
                    RSVP
                  </a>
                </div>
              )}
              {inPerson.items.length ? (
                <ul className="mt-2 divide-y divide-pm-indigo/10">
                  {[...inPerson.items].reverse().map((e) => (
                    <li key={e.id} className="flex items-center justify-between gap-4 py-3">
                      <div>
                        <p className="font-sans text-sm font-semibold">{e.title}</p>
                        <p className="font-sans text-xs text-stone">{fullDate(e.date)}</p>
                      </div>
                      <span className="shrink-0 font-label text-xs font-semibold text-pm-forest">
                        {e.membersMet} {e.membersMet === 1 ? 'member' : 'members'} met
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>You haven&apos;t joined an in-person event yet this season.</Empty>
              )}
            </Card>
          </div>
        </section>

        {/* ── Connections ── */}
        <Connections items={connections.items} counts={connections} />

        <p className="font-sans text-xs text-stone">
          Your activity comes from the Playmakers team&apos;s records. Something missing?{' '}
          <a href="mailto:playmakers@sportstechx.com" className="underline underline-offset-2">
            playmakers@sportstechx.com
          </a>
        </p>
      </div>
    </main>
  );
}

function Connections({ items, counts }: { items: ConnectionItem[]; counts: Data['connections'] }) {
  const [filter, setFilter] = useState<'all' | 'member' | 'external'>('all');
  const shown = filter === 'all' ? items : items.filter((c) => c.type === filter);
  const tabs: Array<[typeof filter, string]> = [
    ['all', `All ${items.length}`],
    ['member', `Members ${items.filter((c) => c.type === 'member').length}`],
    ['external', `External ${items.filter((c) => c.type === 'external').length}`],
  ];

  return (
    <section id="connections" className="scroll-mt-32 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionTitle>Your connections</SectionTitle>
        <div role="tablist" className="flex gap-1 rounded-xl bg-pm-indigo/5 p-1 font-label text-sm">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key)}
              className={`rounded-lg px-3 py-1.5 ${filter === key ? 'bg-white font-semibold shadow-sm' : 'text-stone hover:text-pm-indigo'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <Card className="p-0 md:p-0">
        {shown.length ? (
          <ul className="divide-y divide-pm-indigo/10">
            {shown.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 md:px-6">
                <span
                  aria-hidden
                  className={`grid size-11 shrink-0 place-items-center rounded-full font-label text-sm font-semibold ${c.type === 'member' ? 'bg-pm-forest/10 text-pm-forest' : 'bg-pm-coral/25 text-pm-indigo'}`}
                >
                  {initials(c.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-sans text-sm font-semibold">{c.name}</p>
                  <p className="truncate font-sans text-xs text-stone">
                    {[c.detail, c.date && (c.dateIsEstimate ? `added ${monthYear(c.date)}` : monthYear(c.date))]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <div className="flex w-full flex-wrap gap-2 pl-[60px] sm:w-auto sm:shrink-0 sm:justify-end sm:pl-0">
                  {c.status === 'in_progress' && <Badge tone="coral">In progress</Badge>}
                  <Badge tone={c.type === 'member' ? 'forest' : 'indigo'}>{c.type === 'member' ? 'Member' : 'External'}</Badge>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-6">
            <Empty>No introductions here yet.</Empty>
          </div>
        )}
      </Card>

      <Card className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="font-label text-lg font-semibold">Who would you like to meet next?</h3>
          <p className="mt-1 font-sans text-sm text-stone">
            A fellow member, or someone outside Playmakers: investors, sports organisations, partners.
            {counts.total === 0 && ' Your first introduction is a good place to start.'}
          </p>
        </div>
        <a
          href={INTRO_REQUEST_URL}
          className="shrink-0 rounded-lg bg-pm-forest px-5 py-3 text-center font-label text-sm font-semibold text-white hover:bg-pm-forest/90"
        >
          Request an introduction
        </a>
      </Card>
    </section>
  );
}

function SessionTile({ session: s, recapUrl }: { session: SessionItem; recapUrl: string | null }) {
  const date = dayMonth(s.date);
  if (s.attended) {
    return (
      <li className="flex min-h-[88px] flex-col justify-between rounded-xl bg-pm-forest/10 p-3">
        <Check />
        <span className="font-label text-sm font-semibold">{date}</span>
      </li>
    );
  }
  const inner = (
    <>
      <span className="font-label text-xs font-semibold text-pm-forest">{recapUrl ? 'Recap' : 'Missed'}</span>
      <span className="font-label text-sm text-stone">{date}</span>
    </>
  );
  return (
    <li>
      {recapUrl ? (
        <a
          href={recapUrl}
          className="flex h-full min-h-[88px] flex-col justify-between rounded-xl border border-dashed border-pm-indigo/30 bg-white p-3 hover:border-pm-forest"
        >
          {inner}
        </a>
      ) : (
        <div className="flex h-full min-h-[88px] flex-col justify-between rounded-xl border border-dashed border-pm-indigo/30 bg-white p-3">
          {inner}
        </div>
      )}
    </li>
  );
}

function StatCard({
  title,
  value,
  of,
  split,
  note,
  action,
}: {
  title: string;
  value: number;
  of?: number;
  split?: { a: number; b: number };
  note: string;
  action: { label: string; href: string; primary?: boolean };
}) {
  return (
    <div className="flex flex-col rounded-xl border border-white/10 bg-white/5 p-4">
      <p className="font-label text-sm text-white/70">{title}</p>
      <p className="mt-1 font-display text-[40px] leading-none">
        {value}
        {of !== undefined && <span className="ml-1.5 font-sans text-base text-white/60">of {of}</span>}
      </p>
      {of !== undefined && <Bar value={value} max={of} className="mt-3" fill="bg-pm-coral" track="bg-white/15" />}
      {split && split.a + split.b > 0 && (
        <div className="mt-3 flex h-1.5 gap-0.5 overflow-hidden rounded-full">
          <div className="bg-pm-coral" style={{ flex: split.a }} />
          <div className="bg-white/60" style={{ flex: split.b }} />
        </div>
      )}
      <p className="mt-2 flex-1 font-sans text-xs text-white/60">{note}</p>
      <a
        href={action.href}
        className={`mt-4 rounded-lg px-3 py-2.5 text-center font-label text-sm font-semibold transition-colors ${action.primary ? 'bg-white text-pm-indigo hover:bg-white/90' : 'border border-white/25 text-white hover:bg-white/10'}`}
      >
        {action.label}
      </a>
    </div>
  );
}

function Bar({ value, max, className = '', fill, track }: { value: number; max: number; className?: string; fill: string; track: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className={`h-1.5 overflow-hidden rounded-full ${track} ${className}`} role="presentation">
      <div className={`h-full rounded-full ${fill}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-pm-indigo/10 bg-white p-5 md:p-6 ${className}`}>{children}</div>;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display text-[34px] leading-none uppercase md:text-[40px]">{children}</h2>;
}

function Label({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <p className={`font-label text-xs font-medium tracking-[0.12em] uppercase ${className}`}>{children}</p>;
}

function Badge({ children, tone }: { children: React.ReactNode; tone: 'forest' | 'coral' | 'indigo' }) {
  const tones = {
    forest: 'bg-pm-forest/10 text-pm-forest',
    coral: 'bg-pm-coral/30 text-pm-indigo',
    indigo: 'bg-pm-indigo/8 text-pm-indigo',
  };
  return <span className={`rounded-full px-2.5 py-1 font-label text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 font-sans text-sm text-stone">{children}</p>;
}

function Check() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="size-6 text-pm-indigo" aria-label="Attended">
      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
    </svg>
  );
}

const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
