'use client';

import { useState, type ReactNode } from 'react';
import type { ConnectionItem, DirectoryEntry, IntroFeedback, MemberDashboard as Data, SessionItem, UpcomingItem } from '@/lib/member-dashboard/types';
import { STATE_COPY, STATE_STEPS, dayMonth, fullDate, monthYear, monthsToGo, sessionWhen } from '@/lib/member-dashboard/format';
import { EVENTS_URL, coreGroupLinks } from '@/lib/member-dashboard/circle';
import { IntroRequestForm, type SendIntroRequest } from './intro-request-form';
import { isNewSince, useLastSeen } from '@/lib/member-dashboard/last-seen';
import { RsvpAction, useRsvps, type Rsvps, type SendRsvp } from './rsvp';

/**
 * The Playmakers member dashboard (Thomas's wireframe, Dec 2026): one
 * member's own season. Built on the Playmakers palette (Coral, Indigo,
 * Forest) and type (Teko display, Space Grotesk labels, Inter body).
 *
 * Members RSVP to Circle events from here; recordings link out to Circle.
 * Intro feedback and intro requests are saved to Notion through the backend.
 *
 * `visitKey` is the signed-in member's own email: it marks what is NEW since
 * their last visit. `onFeedback` saves their answer on a completed intro;
 * `onRequestIntro` sends an introduction request; `onRsvp` RSVPs to an event.
 * Leave them out for admin and coach previews, which are read-only.
 */
export function MemberDashboard({
  data,
  preview = false,
  onSignOut,
  visitKey = null,
  onFeedback,
  onRequestIntro,
  onRsvp,
}: {
  data: Data;
  preview?: boolean;
  onSignOut?: () => void;
  visitKey?: string | null;
  onFeedback?: SaveFeedback;
  onRequestIntro?: SendIntroRequest;
  onRsvp?: SendRsvp;
}) {
  const rsvps = useRsvps(onRsvp);
  const { member, coreGroup, masterclasses, inPerson, upcoming, connections } = data;
  const since = useLastSeen(visitKey);
  const isNew = (date: string | null) => isNewSince(since, date);
  const count = (dates: Array<string | null>) => dates.filter(isNew).length;
  const links = coreGroupLinks(member.coreGroup?.name);
  const inSeason = (u: UpcomingItem) => !member.season.end || !u.date || u.date.slice(0, 10) <= member.season.end;
  const nextCore = upcoming.filter((u) => u.kind === 'core_group' && inSeason(u));
  const nextMasterclass = upcoming.find((u) => u.kind === 'masterclass') ?? null;
  const nextInPerson = upcoming.find((u) => u.kind === 'in_person') ?? null;
  const toCatchUp = masterclasses.items.filter((m) => !m.attended);

  return (
    <main className="bg-band text-pm-indigo">
      <Overview data={data} preview={preview} onSignOut={onSignOut} />

      <div className="container-page space-y-14 py-10 md:py-14">
        <section aria-label="Your season so far" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Tile
            title="Core Groups"
            value={coreGroup.attended}
            of={coreGroup.held}
            fresh={count(coreGroup.sessions.map((x) => x.date))}
            note={nextCore[0] ? `Next: ${sessionWhen(nextCore[0].date)}` : 'Your next session will appear here'}
            action={<RsvpAction item={nextCore[0] ?? null} rsvps={rsvps} label="Confirm participation" href={links.sessions} tone="primary" className="mt-4 w-full" />}
          />
          <Tile
            title="Masterclasses"
            value={masterclasses.attended}
            of={masterclasses.held}
            fresh={count(masterclasses.items.map((x) => x.date))}
            note={toCatchUp.length ? `${toCatchUp.length} ${toCatchUp.length === 1 ? 'recording' : 'recordings'} to catch up on` : 'All caught up'}
            action={<TileLink href="#masterclasses">Watch recordings</TileLink>}
          />
          <Tile
            title="In-person events"
            value={inPerson.attended}
            fresh={count(inPerson.items.map((x) => x.date))}
            note={inPerson.attended ? `${inPerson.membersMet} ${plural(inPerson.membersMet, 'member')} met in person` : 'Meet members at the next one'}
            action={
              <RsvpAction
                item={nextInPerson}
                rsvps={rsvps}
                label={nextInPerson ? `RSVP · ${dayMonth(nextInPerson.date)}` : 'See upcoming events'}
                href={EVENTS_URL}
                tone="outline"
                className="mt-4 w-full"
              />
            }
          />
          <Tile
            title="Connections"
            value={connections.total}
            split={{ a: connections.members, b: connections.external }}
            fresh={count(connections.items.map((x) => x.date))}
            note={`${connections.members} ${plural(connections.members, 'member')} · ${connections.external} external`}
            action={<TileLink href="#request">Request an introduction</TileLink>}
          />
        </section>

        <section id="programme" className="scroll-mt-32 space-y-5">
          <SectionTitle>Your programme</SectionTitle>

          <Card>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-label text-lg font-semibold">Core Group season{member.coreGroup ? ` · ${member.coreGroup.name}` : ''}</h3>
              <span className="font-sans text-sm text-stone">Your personal board of advisors</span>
            </div>
            <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
              {coreGroup.sessions.map((s) => (
                <PastSession key={s.id} session={s} recapUrl={links.recordings} fresh={isNew(s.date)} />
              ))}
              {nextCore.map((u, i) => (
                <NextSession key={u.id} item={u} first={i === 0} fallback={links.sessions} rsvps={rsvps} />
              ))}
            </ul>
            {!coreGroup.sessions.length && !nextCore.length && <Empty>Your Core Group sessions will appear here.</Empty>}
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card id="masterclasses" className="scroll-mt-32">
              <h3 className="font-label text-lg font-semibold">Masterclasses</h3>
              {nextMasterclass && <Upcoming label="Next Masterclass" item={nextMasterclass} rsvps={rsvps} />}
              {toCatchUp.length > 0 && (
                <List title="Catch up">
                  {[...toCatchUp].reverse().map((m) => (
                    <Row key={m.id} title={m.title} sub={monthYear(m.date)} fresh={isNew(m.date)}>
                      <a href={m.url ?? EVENTS_URL} className="font-label text-xs font-semibold text-pm-forest hover:underline">
                        Watch recording →
                      </a>
                    </Row>
                  ))}
                </List>
              )}
              {masterclasses.attended > 0 && (
                <List title="Attended">
                  {masterclasses.items
                    .filter((m) => m.attended)
                    .reverse()
                    .map((m) => (
                      <Row key={m.id} title={m.title} sub={monthYear(m.date)} fresh={isNew(m.date)}>
                        <Check />
                      </Row>
                    ))}
                </List>
              )}
              {!masterclasses.items.length && !nextMasterclass && <Empty>No Masterclasses yet this season.</Empty>}
            </Card>

            <Card>
              <h3 className="font-label text-lg font-semibold">In-person events</h3>
              {nextInPerson && <Upcoming label="Coming up" item={nextInPerson} rsvps={rsvps} />}
              {inPerson.items.length ? (
                <List title="This season">
                  {[...inPerson.items].reverse().map((e) => (
                    <Row key={e.id} title={e.title} sub={fullDate(e.date)} fresh={isNew(e.date)}>
                      <span className="font-label text-xs font-semibold text-pm-forest">
                        {e.membersMet} {plural(e.membersMet, 'member')} met
                      </span>
                    </Row>
                  ))}
                </List>
              ) : (
                <Empty>You haven&apos;t joined an in-person event yet this season.</Empty>
              )}
            </Card>
          </div>
        </section>

        <Connections items={connections.items} isNew={isNew} onFeedback={onFeedback} onRequestIntro={onRequestIntro} directory={data.directory} />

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

function Overview({ data, preview, onSignOut }: { data: Data; preview: boolean; onSignOut?: () => void }) {
  const { member, involvement } = data;
  const state = STATE_COPY[involvement.state];
  const toGo = monthsToGo(member.season.end);

  return (
    <header className="bg-pm-indigo pt-[max(120px,calc(190*var(--k)))] pb-10 text-white md:pb-14">
      <div className="container-page">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            {preview && (
              <p className="mb-4 inline-block rounded-full border border-pm-coral/50 px-3 py-1 font-label text-xs tracking-[0.08em] text-pm-coral uppercase">
                Design preview · sample data
              </p>
            )}
            <h1 className="font-display text-[44px] leading-none uppercase md:text-[64px]">
              Welcome back{member.firstName ? `, ${member.firstName}` : ''}
            </h1>
          </div>
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="rounded-full border border-white/25 px-5 py-2.5 font-label text-sm font-semibold text-white hover:bg-white/10"
            >
              Sign out
            </button>
          )}
        </div>

        <div className="mt-8 grid gap-3 md:grid-cols-3">
          <Info label="Member since" value={member.memberSince ? monthYear(member.memberSince) : '–'} />
          <Info label={`Membership season ${member.season.number}`} value={toGo ?? (member.season.end ? `Ends ${fullDate(member.season.end)}` : '–')} />
          <Info
            label={member.coreGroup?.name ?? 'Core Group'}
            value={member.coreGroup ? (member.coreGroup.coach ? `With coach ${member.coreGroup.coach}` : 'Coach to be confirmed') : 'Being assigned'}
          />
        </div>

        <div className="mt-8 grid gap-8 border-t border-white/15 pt-8 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <Label className="text-white/60">Your involvement</Label>
            <h2 className="mt-2 font-display text-[40px] leading-none uppercase md:text-[52px]">{state.label}</h2>
            <p className="mt-3 max-w-[600px] font-sans text-base leading-relaxed text-white/80">{state.sentence}</p>
          </div>
          {state.step !== null && <Scale step={state.step} />}
        </div>
      </div>
    </header>
  );
}

function Scale({ step }: { step: number }) {
  return (
    <div>
      <div className="grid grid-cols-3 gap-1.5">
        {STATE_STEPS.map((s, i) => (
          <div key={s} className={`h-2 rounded-full ${i === step ? 'bg-pm-coral' : i < step ? 'bg-pm-coral/40' : 'bg-white/15'}`} />
        ))}
      </div>
      <div className="mt-2 grid grid-cols-3 font-label text-xs text-white/60">
        {STATE_STEPS.map((s, i) => (
          <span key={s} className={`${i === 1 ? 'text-center' : i === 2 ? 'text-right' : ''} ${i === step ? 'font-semibold text-white' : ''}`}>
            {s}
          </span>
        ))}
      </div>
      <p className="mt-3 font-sans text-xs text-white/50">Compared with all Playmakers members this membership season.</p>
    </div>
  );
}

function Connections({
  items,
  isNew,
  onFeedback,
  onRequestIntro,
  directory,
}: {
  items: ConnectionItem[];
  directory: DirectoryEntry[];
  isNew: (date: string | null) => boolean;
  onFeedback?: SaveFeedback;
  onRequestIntro?: SendIntroRequest;
}) {
  return (
    <section id="connections" className="scroll-mt-32 space-y-5">
      <SectionTitle>Your connections</SectionTitle>
      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          {items.length ? (
            <>
              <h3 className="font-label text-lg font-semibold">People you&apos;ve connected with this season</h3>
              <ul className="mt-3 divide-y divide-pm-indigo/10">
                {items.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                    <span
                      aria-hidden
                      className={`grid size-10 shrink-0 place-items-center rounded-full font-label text-sm font-semibold ${c.type === 'member' ? 'bg-pm-forest/10 text-pm-forest' : 'bg-pm-coral/25 text-pm-indigo'}`}
                    >
                      {initials(c.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-sans text-sm font-semibold">{c.name}</p>
                      <p className="truncate font-sans text-xs text-stone">
                        {[c.detail, c.date && (c.dateIsEstimate ? `added ${monthYear(c.date)}` : monthYear(c.date))].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {isNew(c.date) && <NewTag />}
                      {c.status === 'in_progress' && <Badge tone="coral">In progress</Badge>}
                      <Badge tone={c.type === 'member' ? 'forest' : 'indigo'}>{c.type === 'member' ? 'Member' : 'External'}</Badge>
                    </div>
                    {c.status === 'completed' && <Feedback item={c} onSave={onFeedback} />}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <h3 className="font-label text-lg font-semibold">Your first connections are on their way</h3>
              <p className="mt-2 max-w-[520px] font-sans text-sm text-stone">
                We&apos;re already looking at who in the network could be most useful to you. Tell us who you&apos;d most like to meet, and
                we&apos;ll take it from there.
              </p>
            </>
          )}
        </Card>
        <IntroRequestForm onSend={onRequestIntro} directory={directory} />
      </div>
    </section>
  );
}

type SaveFeedback = (introId: string, value: IntroFeedback) => Promise<void>;

const FEEDBACK_OPTIONS: Array<[IntroFeedback, string]> = [
  ['valuable', 'Valuable'],
  ['not_a_match', 'Not a match'],
];

/**
 * "Was this introduction useful?" on a completed connection. Shows the choice
 * at once and rolls back if saving fails. Read-only when `onSave` is absent
 * (admin and coach previews).
 */
function Feedback({ item, onSave }: { item: ConnectionItem; onSave?: SaveFeedback }) {
  const [value, setValue] = useState<IntroFeedback | null>(item.feedback);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!onSave) {
    const label = FEEDBACK_OPTIONS.find(([v]) => v === value)?.[1];
    return label ? <p className="w-full pl-14 font-sans text-xs text-stone">Their feedback: {label}</p> : null;
  }

  const choose = async (next: IntroFeedback) => {
    if (busy || next === value) return;
    const previous = value;
    setValue(next);
    setBusy(true);
    setFailed(false);
    try {
      await onSave(item.id, next);
    } catch {
      setValue(previous);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div role="group" aria-label={`Was the introduction to ${item.name} useful?`} className="flex w-full flex-wrap items-center gap-2 pl-14">
      <span className="font-sans text-xs text-stone">{value ? 'Your feedback:' : 'How was this introduction?'}</span>
      {FEEDBACK_OPTIONS.map(([v, label]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          disabled={busy}
          onClick={() => void choose(v)}
          className={`rounded-full border px-3 py-1 font-label text-xs font-semibold transition-colors disabled:opacity-60 ${
            value === v ? 'border-pm-forest bg-pm-forest text-white' : 'border-pm-indigo/20 text-pm-indigo hover:border-pm-forest'
          }`}
        >
          {label}
        </button>
      ))}
      {failed && <span className="font-sans text-xs text-pm-coral">Not saved. Please try again.</span>}
    </div>
  );
}

function PastSession({ session: s, recapUrl, fresh }: { session: SessionItem; recapUrl: string | null; fresh: boolean }) {
  if (s.attended) {
    return (
      <li className="flex min-h-[92px] flex-col justify-between rounded-xl bg-pm-forest/10 p-3">
        <span className="flex items-center justify-between font-label text-xs font-semibold text-pm-forest">
          Attended <Check />
        </span>
        <span className="flex items-center justify-between font-label text-sm font-semibold">
          {dayMonth(s.date)} {fresh && <NewTag />}
        </span>
      </li>
    );
  }
  const body = (
    <>
      <span className="font-label text-xs font-semibold text-pm-forest">{recapUrl ? 'Read recap →' : 'Missed'}</span>
      <span className="flex items-center justify-between font-label text-sm text-stone">
        {dayMonth(s.date)} {fresh && <NewTag />}
      </span>
    </>
  );
  const cls = 'flex h-full min-h-[92px] flex-col justify-between rounded-xl border border-dashed border-pm-indigo/30 bg-white p-3';
  return (
    <li>
      {recapUrl ? (
        <a href={recapUrl} className={`${cls} hover:border-pm-forest`}>
          {body}
        </a>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </li>
  );
}

function NextSession({ item, first, fallback, rsvps }: { item: UpcomingItem; first: boolean; fallback: string; rsvps: Rsvps }) {
  if (!first) {
    return (
      <li className="flex min-h-[92px] flex-col justify-between rounded-xl bg-pm-indigo/5 p-3">
        <span className="font-label text-xs text-stone">Upcoming</span>
        <span className="font-label text-sm text-stone">{dayMonth(item.date)}</span>
      </li>
    );
  }
  return (
    <li className="sm:col-span-2">
      <div className="flex h-full min-h-[92px] flex-col justify-between gap-2 rounded-xl bg-pm-forest p-3 text-white">
        <span className="font-label text-xs font-semibold text-white/80">Next session</span>
        <span className="font-label text-sm font-semibold">{sessionWhen(item.date)}</span>
        <RsvpAction item={item} rsvps={rsvps} label="Confirm participation" href={fallback} tone="light" className="!py-1.5" />
      </div>
    </li>
  );
}

function Upcoming({ label, item, rsvps }: { label: string; item: UpcomingItem; rsvps: Rsvps }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-pm-coral bg-pm-coral/10 p-4">
      <div>
        <p className="font-label text-xs font-semibold text-pm-forest">
          {label} · {dayMonth(item.date)}
        </p>
        <p className="mt-1 font-sans text-sm font-semibold">{item.title}</p>
      </div>
      <RsvpAction item={item} rsvps={rsvps} label="RSVP" href={EVENTS_URL} tone="primary" className="!px-4 !py-2" />
    </div>
  );
}

function TileLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="mt-4 rounded-lg border border-pm-indigo/20 px-3 py-2.5 text-center font-label text-sm font-semibold transition-colors hover:bg-pm-indigo/5">
      {children}
    </a>
  );
}

function Tile({
  title,
  value,
  of,
  split,
  fresh = 0,
  note,
  action,
}: {
  title: string;
  value: number;
  of?: number;
  split?: { a: number; b: number };
  fresh?: number;
  note: string;
  action: ReactNode;
}) {
  return (
    <div className="flex flex-col rounded-2xl border border-pm-indigo/10 bg-white p-5">
      <p className="flex items-center justify-between font-label text-sm text-stone">
        {title}
        {fresh > 0 && <NewTag>{fresh} new</NewTag>}
      </p>
      <p className="mt-1 font-display text-[44px] leading-none">
        {value}
        {of !== undefined && <span className="ml-1.5 font-sans text-base text-stone">of {of}</span>}
      </p>
      {of !== undefined && <Bar value={value} max={of} />}
      {split && split.a + split.b > 0 && (
        <div className="mt-3 flex h-1.5 gap-0.5 overflow-hidden rounded-full">
          <div className="bg-pm-forest" style={{ flex: split.a }} />
          <div className="bg-pm-coral" style={{ flex: split.b }} />
        </div>
      )}
      <p className="mt-2 flex-1 font-sans text-xs text-stone">{note}</p>
      {action}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
      <p className="font-label text-xs text-white/60">{label}</p>
      <p className="mt-1 font-label text-base font-semibold">{value}</p>
    </div>
  );
}

function List({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      <Label className="text-stone">{title}</Label>
      <ul className="mt-1 divide-y divide-pm-indigo/10">{children}</ul>
    </div>
  );
}

function Row({ title, sub, fresh, children }: { title: string; sub: string; fresh: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="font-sans text-sm font-semibold">
          {title} {fresh && <NewTag />}
        </p>
        <p className="font-sans text-xs text-stone">{sub}</p>
      </div>
      <span className="shrink-0">{children}</span>
    </li>
  );
}

function Bar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-pm-indigo/10" role="presentation">
      <div className="h-full rounded-full bg-pm-forest" style={{ width: `${pct}%` }} />
    </div>
  );
}

function Card({ children, className = '', id }: { children: React.ReactNode; className?: string; id?: string }) {
  return (
    <div id={id} className={`rounded-2xl border border-pm-indigo/10 bg-white p-5 md:p-6 ${className}`}>
      {children}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display text-[34px] leading-none uppercase md:text-[40px]">{children}</h2>;
}

function Label({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <p className={`font-label text-xs font-medium tracking-[0.12em] uppercase ${className}`}>{children}</p>;
}

function Badge({ children, tone }: { children: React.ReactNode; tone: 'forest' | 'coral' | 'indigo' }) {
  const tones = { forest: 'bg-pm-forest/10 text-pm-forest', coral: 'bg-pm-coral/30 text-pm-indigo', indigo: 'bg-pm-indigo/8 text-pm-indigo' };
  return <span className={`rounded-full px-2.5 py-1 font-label text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

/** Marks what arrived since the member's last visit. */
function NewTag({ children = 'New' }: { children?: React.ReactNode }) {
  return (
    <span className="ml-1 inline-block rounded-full bg-pm-coral px-2 py-0.5 align-middle font-label text-[11px] font-semibold tracking-[0.04em] text-pm-indigo uppercase">
      {children}
    </span>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 font-sans text-sm text-stone">{children}</p>;
}

function Check() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="size-5 text-pm-forest" aria-label="Attended">
      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
    </svg>
  );
}

const plural = (n: number, word: string): string => (n === 1 ? word : `${word}s`);

const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
