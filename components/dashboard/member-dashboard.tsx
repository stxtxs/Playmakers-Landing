'use client';

import { useState, type ReactNode } from 'react';
import type { MemberDashboard as Data, SessionItem, UpcomingItem } from '@/lib/member-dashboard/types';
import { STATE_COPY, STATE_STEPS, dayMonth, fullDate, monthYear, sessionWhen, timeOfDay } from '@/lib/member-dashboard/format';
import { EVENTS_URL, coreGroupLinks } from '@/lib/member-dashboard/circle';
import { isNewSince, useLastSeen } from '@/lib/member-dashboard/last-seen';
import { renewHref, seasonBadge } from '@/lib/member-dashboard/renewal';
import type { SendIntroRequest } from './intro-request-form';
import { Connections, type SaveFeedback } from './connections';
import { RsvpAction, useRsvps, type Rsvps, type SendRsvp } from './rsvp';
import { Card, CardTitle, Check, Empty, Label, NEW_TAB, NewTag, SectionTitle, plural, scrollToSection } from './ui';

/**
 * The Playmakers member dashboard, laid out as Thomas's screens (Dec 2026):
 * one dark panel with the member's season at a glance, then their programme
 * and their connections. Playmakers palette (Coral, Indigo, Forest) and type
 * (Teko display, Space Grotesk labels, Inter body).
 *
 * Members RSVP to Circle events from here; recordings link out to Circle.
 * Intro feedback and intro requests are saved to Notion through the backend.
 *
 * NEW labels follow Thomas's briefing: Core Group sessions and the member's
 * own past activity never get one.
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
  const [requestOpen, setRequestOpen] = useState(false);
  const { member, coreGroup, masterclasses, inPerson, upcoming, connections } = data;
  const since = useLastSeen(visitKey);
  const isNew = (date: string | null | undefined) => isNewSince(since, date ?? null);
  const links = coreGroupLinks(member.coreGroup?.name);
  const inSeason = (u: UpcomingItem) => !member.season.end || !u.date || u.date.slice(0, 10) <= member.season.end;
  const nextCore = upcoming.filter((u) => u.kind === 'core_group' && inSeason(u));
  const [nextMasterclass = null, ...laterMasterclasses] = upcoming.filter((u) => u.kind === 'masterclass');
  const [nextInPerson = null, ...laterInPerson] = upcoming.filter((u) => u.kind === 'in_person');
  const toCatchUp = masterclasses.items.filter((m) => !m.attended);

  const newMasterclasses = toCatchUp.filter((m) => isNew(m.date)).length + (nextMasterclass && isNew(nextMasterclass.createdAt) ? 1 : 0);
  const newInPerson = nextInPerson && isNew(nextInPerson.createdAt) ? 1 : 0;
  const newConnections = connections.items.filter((c) => c.status === 'completed' && isNew(c.date)).length;

  const openRequest = () => {
    setRequestOpen(true);
    requestAnimationFrame(() => scrollToSection('request'));
  };

  return (
    <main className="bg-band pb-14 text-pm-indigo">
      {/* Navy strip behind the site nav, whose links are white. */}
      <div aria-hidden className="h-[max(112px,calc(165*var(--k)))] bg-pm-indigo" />
      <div className="container-page space-y-14 pt-10">
        <section aria-label="Your season so far" className="rounded-3xl bg-pm-indigo p-6 text-white md:p-8">
          <Overview data={data} preview={preview} onSignOut={onSignOut} email={visitKey} />

          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Tile
              title="Core Groups"
              value={coreGroup.attended}
              of={coreGroup.held}
              note={nextCore[0] ? `Next · ${sessionWhen(nextCore[0].date)}` : 'Your next session will appear here'}
              action={<RsvpAction item={nextCore[0] ?? null} rsvps={rsvps} label="Confirm participation" href={links.sessions} tone="light" className="mt-4 w-full" />}
            />
            <Tile
              title="Masterclasses"
              value={masterclasses.attended}
              of={masterclasses.held}
              fresh={newMasterclasses}
              note={toCatchUp.length ? `${toCatchUp.length} ${plural(toCatchUp.length, 'recording')} to catch up on` : 'All caught up'}
              action={<TileButton onClick={() => scrollToSection('masterclasses')}>Watch recordings</TileButton>}
            />
            <Tile
              title="In-person events"
              value={inPerson.attended}
              fresh={newInPerson}
              note={inPerson.attended ? `${inPerson.membersMet} ${plural(inPerson.membersMet, 'member')} met in person` : 'Meet members at the next one'}
              action={
                <TileButton onClick={() => scrollToSection('in-person')}>
                  {nextInPerson ? `RSVP · ${dayMonth(nextInPerson.date)}` : 'See past events'}
                </TileButton>
              }
            />
            <Tile
              title="Connections"
              value={connections.total}
              split={{ a: connections.members, b: connections.external }}
              fresh={newConnections}
              note={`${connections.members} ${plural(connections.members, 'member')} · ${connections.external} external`}
              action={<TileButton onClick={openRequest}>Request an introduction</TileButton>}
            />
          </div>
        </section>

        <section id="programme" className="scroll-mt-32 space-y-5">
          <SectionTitle>Your programme</SectionTitle>

          <Card>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <CardTitle>Core Group season</CardTitle>
              <span className="font-sans text-sm text-stone">Your personal board of advisors</span>
            </div>
            {coreGroup.sessions.length || nextCore.length ? (
              <ol className="mt-5 flex gap-2 overflow-x-auto pb-1">
                {coreGroup.sessions.map((s) => (
                  <PastSession key={s.id} session={s} />
                ))}
                {nextCore.map((u, i) => (
                  <NextSession key={u.id} item={u} first={i === 0} fallback={links.sessions} rsvps={rsvps} />
                ))}
              </ol>
            ) : (
              <Empty>Your Core Group sessions will appear here.</Empty>
            )}
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card id="masterclasses" className="scroll-mt-32">
              <CardTitle>Masterclasses</CardTitle>
              {nextMasterclass && <NextBanner label={`Next masterclass · ${monthYear(nextMasterclass.date)}`} item={nextMasterclass} fresh={isNew(nextMasterclass.createdAt)} rsvps={rsvps} />}
              <ComingUp items={laterMasterclasses} sub={(u) => monthYear(u.date)} rsvps={rsvps} />
              {toCatchUp.length > 0 && (
                <List title="Catch up">
                  {[...toCatchUp].reverse().map((m) => (
                    <Row key={m.id} title={m.title} sub={monthYear(m.date)} fresh={isNew(m.date)}>
                      <a href={m.url ?? EVENTS_URL} {...NEW_TAB} className="font-label text-sm font-semibold text-pm-forest underline underline-offset-4 hover:text-pm-forest/80">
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
                      <Row key={m.id} title={m.title} sub={monthYear(m.date)} light>
                        <Attended />
                      </Row>
                    ))}
                </List>
              )}
              {!masterclasses.items.length && !nextMasterclass && <Empty>No Masterclasses yet this season.</Empty>}
            </Card>

            <Card id="in-person" className="scroll-mt-32">
              <CardTitle>In-person events</CardTitle>
              {nextInPerson && <NextBanner label={`Next event · ${dayMonth(nextInPerson.date)}`} item={nextInPerson} fresh={isNew(nextInPerson.createdAt)} rsvps={rsvps} />}
              <ComingUp items={laterInPerson} sub={(u) => fullDate(u.date)} rsvps={rsvps} />
              {inPerson.items.length > 0 ? (
                <ul className="mt-3 divide-y divide-pm-indigo/10 border-b border-pm-indigo/10">
                  {[...inPerson.items].reverse().map((e) => (
                    <Row key={e.id} title={e.title} sub={fullDate(e.date)}>
                      <span className="font-label text-sm font-semibold text-pm-forest">
                        {e.membersMet} {plural(e.membersMet, 'member')} met
                      </span>
                    </Row>
                  ))}
                </ul>
              ) : (
                <Empty>You haven&apos;t joined an in-person event yet this season.</Empty>
              )}
            </Card>
          </div>
        </section>

        <Connections
          items={connections.items}
          directory={data.directory}
          firstName={member.firstName}
          isNew={isNew}
          onFeedback={onFeedback}
          onRequestIntro={onRequestIntro}
          requestOpen={requestOpen}
          onRequestOpenChange={setRequestOpen}
        />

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

function Overview({ data, preview, onSignOut, email }: { data: Data; preview: boolean; onSignOut?: () => void; email: string | null }) {
  const { member, involvement } = data;
  const state = STATE_COPY[involvement.state];
  const season = seasonBadge(member.season);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          {preview && (
            <p className="mb-4 inline-block rounded-full border border-pm-coral/50 px-3 py-1 font-label text-xs tracking-[0.08em] text-pm-coral uppercase">
              Design preview · sample data
            </p>
          )}
          <h1 className="font-display text-[44px] leading-none uppercase md:text-[60px]">Welcome back{member.firstName ? `, ${member.firstName}` : ''}</h1>
          {onSignOut && (
            <button type="button" onClick={onSignOut} className="mt-2 font-label text-sm text-white/60 underline underline-offset-4 hover:text-white">
              Sign out
            </button>
          )}
        </div>
        <div className="grid w-full gap-2.5 sm:grid-cols-3 lg:w-auto">
          <Badge icon={<StarIcon />} title={member.founding ? 'Founding member' : 'Playmakers member'} sub={member.memberSince ? `Since ${monthYear(member.memberSince)}` : 'Welcome'} />
          <Badge
            icon={season.icon === 'check' ? <CheckCircleIcon /> : <CalendarIcon />}
            title={season.title}
            sub={season.sub}
            hover={season.hover}
            renewHref={season.open ? renewHref(email) : null}
          />
          <Badge
            icon={<PeopleIcon />}
            title={member.coreGroup?.name.replace('Core', 'Core Group') ?? 'Core Group'}
            sub={member.coreGroup ? (member.coreGroup.coach ? `With ${member.coreGroup.coach}` : 'Coach to be confirmed') : 'Being assigned'}
          />
        </div>
      </div>

      <div className="mt-7 grid gap-6 border-t border-white/15 pt-7 lg:grid-cols-[1.3fr_1fr] lg:items-center">
        <div>
          <Label className="text-white/60">Your involvement</Label>
          <h2 className="mt-2 font-display text-[40px] leading-none uppercase md:text-[48px]">{state.label}</h2>
          <p className="mt-2 max-w-[620px] font-sans text-base leading-relaxed text-white/80">{state.sentence}</p>
        </div>
        {state.step !== null ? (
          <Scale step={state.step} />
        ) : (
          <p className="rounded-xl border border-dashed border-white/25 p-4 font-sans text-sm text-white/70">
            Your involvement level appears after three Core Group sessions.
          </p>
        )}
      </div>
    </>
  );
}

/**
 * One badge in the top panel. With `renewHref` (renewal open) it gets the
 * accent outline, an accent countdown and a Renew button top right.
 */
function Badge({ icon, title, sub, hover = null, renewHref = null }: { icon: ReactNode; title: string; sub: string; hover?: string | null; renewHref?: string | null }) {
  return (
    <div title={hover ?? undefined} className={`rounded-xl border bg-white/5 px-4 py-3 lg:min-w-[170px] ${renewHref ? 'border-pm-coral' : 'border-white/10'}`}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-pm-coral">{icon}</span>
        {renewHref && (
          <a href={renewHref} {...NEW_TAB} className="rounded-full bg-pm-coral px-3 py-0.5 font-label text-xs font-semibold text-pm-indigo hover:bg-pm-coral/90">
            Renew
          </a>
        )}
      </div>
      <p className="mt-2 font-label text-sm font-semibold">{title}</p>
      <p className={`font-sans text-xs ${renewHref ? 'text-pm-coral' : 'text-white/60'}`}>{sub}</p>
    </div>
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
    <div className="flex flex-col rounded-2xl border border-white/10 bg-white/5 p-5">
      <p className="flex items-center justify-between gap-2 font-label text-sm text-white/80">
        {title}
        {fresh > 0 && (
          <span className="flex items-center gap-1.5 font-label text-xs text-pm-coral">
            <span aria-hidden className="size-1.5 rounded-full bg-pm-coral" />
            {fresh > 9 ? '9+' : fresh} new
          </span>
        )}
      </p>
      <p className="mt-2 font-display text-[44px] leading-none">
        {value}
        {of !== undefined && <span className="ml-1.5 font-sans text-base text-white/60">of {of}</span>}
      </p>
      {of !== undefined && <Bar value={value} max={of} />}
      {split && split.a + split.b > 0 && (
        <div className="mt-3 flex h-1.5 gap-0.5 overflow-hidden rounded-full">
          <div className="bg-pm-coral" style={{ flex: split.a }} />
          <div className="bg-white/50" style={{ flex: split.b }} />
        </div>
      )}
      <p className="mt-2 flex-1 font-sans text-xs text-white/60">{note}</p>
      {action}
    </div>
  );
}

function TileButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-4 rounded-lg border border-white/25 px-3 py-2.5 text-center font-label text-sm font-semibold transition-colors hover:bg-white/10"
    >
      {children}
    </button>
  );
}

function Bar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15" role="presentation">
      <div className="h-full rounded-full bg-pm-coral" style={{ width: `${pct}%` }} />
    </div>
  );
}

const SESSION = 'flex min-h-[104px] min-w-[86px] flex-1 flex-col justify-between rounded-xl p-3';

/**
 * A held Core Group session. Its recording in Circle (matched by the backend
 * to this group's Recordings space and the session date) opens from the card:
 * "Watch recording" on a missed session, the whole card on an attended one.
 */
function PastSession({ session: s }: { session: SessionItem }) {
  const look = s.attended ? 'border border-pm-forest/15 bg-pm-forest/10' : 'border border-dashed border-pm-indigo/30';
  const body = s.attended ? (
    <>
      <span className="flex items-center gap-1 font-label text-xs font-semibold text-pm-forest">
        <Check className="size-3.5" /> Attended
      </span>
      <span className="font-label text-base font-semibold">{dayMonth(s.date)}</span>
    </>
  ) : (
    <>
      <span className="font-label text-xs font-semibold text-pm-forest">{s.url ? 'Watch recording →' : 'Missed'}</span>
      <span className="font-label text-base text-stone">{dayMonth(s.date)}</span>
    </>
  );
  return (
    <li className="flex min-w-[86px] flex-1">
      {s.url ? (
        <a href={s.url} {...NEW_TAB} title={`Recording of the ${dayMonth(s.date)} session`} className={`${SESSION} ${look} hover:border-pm-forest`}>
          {body}
        </a>
      ) : (
        <div className={`${SESSION} ${look}`}>{body}</div>
      )}
    </li>
  );
}

function NextSession({ item, first, fallback, rsvps }: { item: UpcomingItem; first: boolean; fallback: string; rsvps: Rsvps }) {
  if (!first) {
    return (
      <li className={`${SESSION} border border-pm-indigo/10 bg-pm-indigo/[0.03]`}>
        <span className="font-label text-xs text-stone">Upcoming</span>
        <span>
          <span className="block font-label text-base text-stone">{dayMonth(item.date)}</span>
          <RsvpAction item={item} rsvps={rsvps} label="Confirm" href={fallback} tone="link" className="mt-1" />
        </span>
      </li>
    );
  }
  return (
    <li className={`${SESSION} min-w-[112px] bg-pm-forest text-white`}>
      <span className="font-label text-xs font-semibold text-white/80">Next session</span>
      <span>
        <span className="block font-label text-base font-semibold">{dayMonth(item.date)}</span>
        {timeOfDay(item.date) && <span className="block font-sans text-xs text-white/80">{timeOfDay(item.date)}</span>}
        <RsvpAction item={item} rsvps={rsvps} label="Confirm" href={fallback} tone="inline" className="mt-1" />
      </span>
    </li>
  );
}

/** The green "Next masterclass" / "Next event" banner at the top of a card. */
function NextBanner({ label, item, fresh, rsvps }: { label: string; item: UpcomingItem; fresh: boolean; rsvps: Rsvps }) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-pm-forest px-4 py-3.5 text-white">
      <div className="min-w-0">
        <p className="font-label text-xs font-semibold text-white/80">
          {label}
          {fresh && <NewTag onDark />}
        </p>
        <p className="mt-0.5 font-label text-base font-semibold">{item.title}</p>
      </div>
      <RsvpAction item={item} rsvps={rsvps} label="RSVP" href={EVENTS_URL} tone="light" className="!px-5 !py-2" />
    </div>
  );
}

function List({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-5">
      <Label className="text-stone">{title}</Label>
      <ul className="mt-1 divide-y divide-pm-indigo/10 border-b border-pm-indigo/10">{children}</ul>
    </div>
  );
}

/** Later masterclasses or events after the "Next" banner, each with its own RSVP. */
function ComingUp({ items, sub, rsvps }: { items: UpcomingItem[]; sub: (u: UpcomingItem) => string; rsvps: Rsvps }) {
  if (!items.length) return null;
  return (
    <List title="Coming up">
      {items.map((u) => (
        <Row key={u.id} title={u.title} sub={sub(u)}>
          <RsvpAction item={u} rsvps={rsvps} label="RSVP" href={u.url ?? EVENTS_URL} tone="outline" className="!px-4 !py-1.5" />
        </Row>
      ))}
    </List>
  );
}

function Row({ title, sub, fresh = false, light = false, children }: { title: string; sub: string; fresh?: boolean; light?: boolean; children: ReactNode }) {
  return (
    <li className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p className={`font-label text-base ${light ? '' : 'font-semibold'}`}>
          {title}
          {fresh && <NewTag />}
        </p>
        <p className="font-sans text-xs text-stone">{sub}</p>
      </div>
      <span className="shrink-0">{children}</span>
    </li>
  );
}

function Attended() {
  return (
    <span className="flex items-center gap-1.5 font-label text-sm font-semibold text-pm-forest">
      <Check /> Attended
    </span>
  );
}

function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="size-5" aria-hidden>
      <path
        strokeLinejoin="round"
        d="M11.48 3.5a.56.56 0 0 1 1.04 0l2.13 5.11 5.52.44c.5.04.7.66.32.99l-4.2 3.6 1.28 5.38a.56.56 0 0 1-.84.61L12 16.73l-4.73 2.9a.56.56 0 0 1-.84-.61l1.28-5.38-4.2-3.6a.56.56 0 0 1 .32-.99l5.52-.44 2.13-5.11Z"
      />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="size-5" aria-hidden>
      <rect x="3.75" y="5.25" width="16.5" height="15" rx="2" />
      <path strokeLinecap="round" d="M3.75 9.75h16.5M8 3v4M16 3v4" />
    </svg>
  );
}

function CheckCircleIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="size-5" aria-hidden>
      <circle cx="12" cy="12" r="8.25" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m8.5 12.25 2.25 2.25 4.75-5" />
    </svg>
  );
}

function PeopleIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="size-5" aria-hidden>
      <circle cx="9" cy="8" r="3.25" />
      <circle cx="17" cy="9" r="2.5" />
      <path strokeLinecap="round" d="M3 19.5c.6-3.2 3-5 6-5s5.4 1.8 6 5M15.5 14.6c2.6-.3 4.8 1.2 5.5 4.4" />
    </svg>
  );
}
