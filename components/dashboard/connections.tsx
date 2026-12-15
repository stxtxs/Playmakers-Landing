'use client';

import { useState } from 'react';
import type { ConnectionItem, DirectoryEntry, IntroFeedback } from '@/lib/member-dashboard/types';
import { monthYear } from '@/lib/member-dashboard/format';
import { IntroRequestForm, type SendIntroRequest } from './intro-request-form';
import { Card, CardTitle, Check, Label, NewTag, SectionTitle, initials } from './ui';

/** Saves the member's answer on a completed intro, with an optional reason for "Not a match". */
export type SaveFeedback = (introId: string, value: IntroFeedback, reason?: string) => Promise<void>;

/** An answer given during this visit; `justNow` shows the thank-you line. */
type Answer = { value: IntroFeedback; justNow: boolean };

/**
 * "Your connections" (Thomas's layout): one list, grouped into intros still
 * being arranged, intros waiting for the member's feedback, and feedback
 * already shared, then the "Request an introduction" tile. Answering moves a
 * row from "Waiting" to "Shared" straight away. Read-only without
 * `onFeedback` (admin and coach previews).
 */
export function Connections({
  items,
  directory,
  firstName,
  isNew,
  onFeedback,
  onRequestIntro,
  requestOpen,
  onRequestOpenChange,
}: {
  items: ConnectionItem[];
  directory: DirectoryEntry[];
  firstName: string | null;
  isNew: (date: string | null) => boolean;
  onFeedback?: SaveFeedback;
  onRequestIntro?: SendIntroRequest;
  requestOpen: boolean;
  onRequestOpenChange: (open: boolean) => void;
}) {
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const answerOf = (c: ConnectionItem): Answer | null => answers[c.id] ?? (c.feedback ? { value: c.feedback, justNow: false } : null);

  const arranging = items.filter((c) => c.status === 'in_progress');
  const waiting = items.filter((c) => c.status === 'completed' && !answerOf(c));
  const shared = items.filter((c) => c.status === 'completed' && answerOf(c));

  const save = async (c: ConnectionItem, value: IntroFeedback, reason?: string) => {
    if (!onFeedback) return;
    await onFeedback(c.id, value, reason);
    setAnswers((a) => ({ ...a, [c.id]: { value, justNow: true } }));
  };

  return (
    <section id="connections" className="scroll-mt-32 space-y-5">
      <SectionTitle>Your connections</SectionTitle>
      <Card>
        <CardTitle>People you&apos;ve connected with this season</CardTitle>

        {items.length === 0 && (
          <div className="mt-4 rounded-xl bg-band p-5">
            <p className="font-label text-base font-semibold">Your first connections are on their way</p>
            <p className="mt-1 font-sans text-sm text-stone">
              We&apos;re already looking at who in the network could be most useful to you. Tell us who you&apos;d most like to meet, and
              we&apos;ll take it from there.
            </p>
          </div>
        )}

        {waiting.length > 0 && (
          <Group title="Waiting for your feedback">
            {waiting.map((c) => (
              <Person key={c.id} item={c} fresh={isNew(c.date)}>
                {(close) => <FeedbackButtons item={c} onSave={onFeedback ? (v, r) => save(c, v, r) : undefined} onExpand={close} />}
              </Person>
            ))}
          </Group>
        )}

        {arranging.length > 0 && (
          <Group title="Being arranged">
            {arranging.map((c) => (
              <Person key={c.id} item={c} fresh={false}>
                {() => <span className="font-sans text-sm text-stone">Introduction on its way</span>}
              </Person>
            ))}
          </Group>
        )}

        {shared.length > 0 && (
          <Group title="Feedback shared">
            {shared.map((c) => (
              <Person key={c.id} item={c} fresh={isNew(c.date)}>
                {() => <Shared answer={answerOf(c)!} />}
              </Person>
            ))}
          </Group>
        )}

        <IntroRequestForm onSend={onRequestIntro} directory={directory} firstName={firstName} open={requestOpen} onOpenChange={onRequestOpenChange} />
      </Card>
    </section>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <Label className="text-stone">{title}</Label>
      <ul className="mt-1 divide-y divide-pm-indigo/10 border-b border-pm-indigo/10">{children}</ul>
    </div>
  );
}

/**
 * One connection row. `children` renders the right-hand side; it gets a
 * callback for content that needs the full width below the row (the
 * "Not a match" follow-up).
 */
function Person({
  item: c,
  fresh,
  children,
}: {
  item: ConnectionItem;
  fresh: boolean;
  children: (expand: (below: React.ReactNode) => void) => React.ReactNode;
}) {
  const [below, setBelow] = useState<React.ReactNode>(null);
  const isMember = c.type === 'member';
  const when = c.date ? monthYear(c.date) : null;

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <span
          aria-hidden
          className={`grid size-11 shrink-0 place-items-center rounded-full font-label text-sm font-semibold ${
            isMember ? 'bg-pm-forest/10 text-pm-forest' : 'bg-pm-coral/30 text-pm-indigo'
          }`}
        >
          {initials(c.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-label text-base font-semibold">
            {c.name}
            {fresh && <NewTag />}
          </p>
          <p className="truncate font-sans text-sm text-stone">
            <span className={`font-semibold ${isMember ? 'text-pm-forest' : 'text-pm-indigo'}`}>{isMember ? 'Member' : 'External'}</span>
            {[c.detail, when].filter(Boolean).map((part) => ` · ${part}`)}
          </p>
        </div>
        {!below && <div className="ml-auto">{children(setBelow)}</div>}
      </div>
      {below}
    </li>
  );
}

function FeedbackButtons({
  item,
  onSave,
  onExpand,
}: {
  item: ConnectionItem;
  onSave?: (value: IntroFeedback, reason?: string) => Promise<void>;
  onExpand: (below: React.ReactNode) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!onSave) return <span className="font-sans text-sm text-stone">No feedback yet</span>;

  const valuable = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await onSave('valuable');
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-end gap-2" role="group" aria-label={`Was the introduction to ${item.name} useful?`}>
      {failed && <span className="font-sans text-xs text-pm-coral">Not saved. Please try again.</span>}
      <button type="button" disabled={busy} onClick={() => void valuable()} className={OPTION}>
        Valuable
      </button>
      <button type="button" disabled={busy} onClick={() => onExpand(<NotAMatch name={item.name} onSave={onSave} />)} className={OPTION}>
        Not a match
      </button>
    </div>
  );
}

const OPTION =
  'rounded-lg border border-pm-indigo/15 bg-white px-3.5 py-2 font-label text-sm font-semibold transition-colors hover:border-pm-indigo/40 disabled:opacity-60';

/** Step 2 of "Not a match": one optional line. "Skip" records it without a reason. */
function NotAMatch({ name, onSave }: { name: string; onSave: (value: IntroFeedback, reason?: string) => Promise<void> }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const send = async (withReason: boolean) => {
    setBusy(true);
    setFailed(false);
    try {
      await onSave('not_a_match', withReason && reason.trim() ? reason.trim() : undefined);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void send(true);
      }}
      className="mt-4 rounded-xl bg-band p-4"
    >
      <label className="block">
        <span className="font-label text-sm font-semibold">What would have made this connection more valuable?</span>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            aria-label={`Why the introduction to ${name} was not a match`}
            className="min-w-[220px] flex-1 rounded-lg border border-pm-indigo/20 bg-white px-3 py-2.5 font-sans text-sm outline-none focus:border-pm-forest"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-pm-indigo px-5 py-2.5 font-label text-sm font-semibold text-white hover:bg-pm-indigo/90 disabled:opacity-60"
          >
            {busy ? 'Sending…' : 'Send feedback'}
          </button>
          <button type="button" disabled={busy} onClick={() => void send(false)} className="font-sans text-sm text-stone underline underline-offset-4">
            Skip
          </button>
        </div>
      </label>
      {failed && <p className="mt-2 font-sans text-xs text-pm-coral">Not saved. Please try again.</p>}
    </form>
  );
}

function Shared({ answer }: { answer: Answer }) {
  if (answer.value === 'valuable') {
    return (
      <span className="flex items-center gap-1.5 font-label text-sm font-semibold text-pm-forest">
        <Check /> Marked valuable
      </span>
    );
  }
  return <span className="font-sans text-sm text-stone">{answer.justNow ? "Thanks, we'll use this for future intros" : 'Not a match'}</span>;
}
