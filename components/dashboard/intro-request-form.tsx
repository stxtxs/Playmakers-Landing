'use client';

import { useState } from 'react';
import type { DirectoryEntry, IntroRequest } from '@/lib/member-dashboard/types';
import { Check } from './ui';

export type SendIntroRequest = (request: IntroRequest) => Promise<void>;

/** How many matching members to suggest at once. */
const MAX_SUGGESTIONS = 6;

/** The Notion row's "who" for a request outside Playmakers; the member's own words go in "why". */
const OUTSIDE = 'Outside Playmakers';

const matches = (directory: DirectoryEntry[], query: string): DirectoryEntry[] => {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return directory.filter((m) => m.name.toLowerCase().includes(q) || m.company.toLowerCase().includes(q)).slice(0, MAX_SUGGESTIONS);
};

const field = 'w-full rounded-lg border border-pm-indigo/20 bg-white px-3 py-2.5 font-sans text-sm outline-none focus:border-pm-forest';

/**
 * "Request an introduction" (Thomas's flow): a dashed tile at the end of the
 * connections list that opens the form in place. Inside Playmakers, the member
 * picks a fellow member and says why; outside, they describe who they'd like
 * to meet. Saved to Notion Intro Requests for the team. Without `onSend`
 * (admin and coach previews) the form opens but cannot be sent.
 */
export function IntroRequestForm({
  onSend,
  directory,
  firstName,
  open,
  onOpenChange,
}: {
  onSend?: SendIntroRequest;
  directory: DirectoryEntry[];
  firstName: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [kind, setKind] = useState<IntroRequest['kind']>('member');
  const [who, setWho] = useState('');
  const [picked, setPicked] = useState<DirectoryEntry | null>(null);
  const [why, setWhy] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);
  const readOnly = !onSend;
  const ready = kind === 'member' ? who.trim().length >= 2 : why.trim().length >= 2;
  const canSend = !readOnly && status !== 'sending' && ready;

  const reset = () => {
    setKind('member');
    setWho('');
    setPicked(null);
    setWhy('');
    setError(null);
    setStatus('idle');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSend || !canSend) return;
    setStatus('sending');
    setError(null);
    try {
      await onSend(
        kind === 'member'
          ? { kind, who: who.trim(), why: why.trim(), ...(picked ? { memberId: picked.id } : {}) }
          : { kind, who: OUTSIDE, why: why.trim() },
      );
      setStatus('sent');
    } catch (err) {
      setStatus('idle');
      setError(err instanceof Error ? err.message : 'We could not send your request. Please try again.');
    }
  };

  if (status === 'sent') {
    return (
      <div id="request" role="status" className="mt-4 flex scroll-mt-32 flex-wrap items-center justify-between gap-3 rounded-xl bg-pm-forest/10 px-5 py-4">
        <div className="flex items-start gap-3">
          <Check className="mt-0.5 size-5 text-pm-forest" />
          <div>
            <p className="font-label text-base font-semibold text-pm-forest">Thank you{firstName ? `, ${firstName}` : ''}</p>
            <p className="font-sans text-sm">We&apos;re arranging your introduction and will be in touch within a few days.</p>
          </div>
        </div>
        <button type="button" onClick={reset} className="font-label text-sm font-semibold text-pm-forest underline underline-offset-4">
          Request another introduction
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        id="request"
        type="button"
        onClick={() => onOpenChange(true)}
        className="mt-4 flex w-full scroll-mt-32 items-center justify-center gap-3 rounded-xl border-2 border-dashed border-pm-indigo/25 px-5 py-4 transition-colors hover:border-pm-forest hover:bg-pm-forest/5"
      >
        <span aria-hidden className="font-label text-2xl leading-none text-pm-forest">
          +
        </span>
        <span className="text-left">
          <span className="block font-label text-base font-semibold text-pm-forest">Request an introduction</span>
          <span className="block font-sans text-xs text-stone">Inside or outside Playmakers</span>
        </span>
      </button>
    );
  }

  const suggestions = kind === 'member' && !picked ? matches(directory, who) : [];

  return (
    <form id="request" onSubmit={(e) => void submit(e)} className="mt-4 scroll-mt-32 space-y-4 rounded-xl bg-band p-5">
      <div>
        <p className="font-label text-base font-semibold">Who would you like to meet next?</p>
        <p className="font-sans text-sm text-stone">We&apos;ll come back to you within a few days.</p>
      </div>

      <div role="radiogroup" aria-label="Inside or outside Playmakers" className="grid gap-3 sm:grid-cols-2">
        <KindOption selected={kind === 'member'} onSelect={() => setKind('member')} title="Inside Playmakers" sub="A fellow member" />
        <KindOption
          selected={kind === 'external'}
          onSelect={() => {
            setKind('external');
            setPicked(null);
          }}
          title="Outside Playmakers"
          sub="Investors, sports organisations, partners"
        />
      </div>

      {kind === 'member' ? (
        <div className="grid gap-3 md:grid-cols-[1fr_1.6fr]">
          <label className="relative block">
            <span className="font-label text-xs font-semibold">Member</span>
            <input
              value={who}
              onChange={(e) => {
                setWho(e.target.value);
                setPicked(null);
              }}
              aria-autocomplete="list"
              aria-controls="request-suggestions"
              maxLength={200}
              placeholder="Start typing a name or company"
              className={`mt-1 ${field}`}
            />
            {picked && <span className="mt-1 block font-sans text-xs text-pm-forest">Fellow member · {picked.company}</span>}
            {suggestions.length > 0 && (
              <ul
                id="request-suggestions"
                aria-label="Matching members"
                className="absolute inset-x-0 top-full z-10 mt-1 divide-y divide-pm-indigo/10 rounded-lg border border-pm-indigo/15 bg-white shadow-lg"
              >
                {suggestions.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setPicked(m);
                        setWho(m.name);
                      }}
                      className="flex w-full items-baseline justify-between gap-3 px-3 py-2 text-left hover:bg-pm-forest/5"
                    >
                      <span className="font-sans text-sm font-semibold">{m.name}</span>
                      <span className="truncate font-sans text-xs text-stone">{m.company}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </label>
          <label className="block">
            <span className="font-label text-xs font-semibold">Why would you like to speak with them?</span>
            <input value={why} onChange={(e) => setWhy(e.target.value)} maxLength={1000} className={`mt-1 ${field}`} />
          </label>
        </div>
      ) : (
        <label className="block">
          <span className="font-label text-xs font-semibold">Who would you like to meet, and why?</span>
          <textarea
            value={why}
            onChange={(e) => setWhy(e.target.value)}
            maxLength={1000}
            rows={3}
            placeholder="A specific person in the ecosystem, or the kind of introduction that would help most"
            className={`mt-1 resize-y ${field}`}
          />
        </label>
      )}

      {error && (
        <p role="alert" className="font-sans text-xs text-pm-coral">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={!canSend}
          className="rounded-lg bg-pm-forest px-5 py-2.5 font-label text-sm font-semibold text-white transition-opacity hover:bg-pm-forest/90 disabled:opacity-50"
        >
          {status === 'sending' ? 'Sending…' : 'Request an introduction'}
        </button>
        <button
          type="button"
          onClick={() => {
            reset();
            onOpenChange(false);
          }}
          className="font-sans text-sm text-stone underline underline-offset-4"
        >
          Cancel
        </button>
        {readOnly && <span className="font-sans text-xs text-stone">Preview: only the member can send requests.</span>}
      </div>
    </form>
  );
}

function KindOption({ selected, onSelect, title, sub }: { selected: boolean; onSelect: () => void; title: string; sub: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`rounded-xl border-2 px-4 py-3 text-left transition-colors ${
        selected ? 'border-pm-forest bg-pm-forest/10' : 'border-pm-indigo/10 bg-white hover:border-pm-indigo/30'
      }`}
    >
      <span className="block font-label text-sm font-semibold">{title}</span>
      <span className="block font-sans text-xs text-stone">{sub}</span>
    </button>
  );
}
