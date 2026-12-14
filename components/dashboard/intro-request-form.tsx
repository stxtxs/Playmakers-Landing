'use client';

import { useState } from 'react';
import type { DirectoryEntry, IntroRequest } from '@/lib/member-dashboard/types';

export type SendIntroRequest = (request: IntroRequest) => Promise<void>;

/** How many matching members to suggest at once. */
const MAX_SUGGESTIONS = 6;

const matches = (directory: DirectoryEntry[], query: string): DirectoryEntry[] => {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return directory.filter((m) => m.name.toLowerCase().includes(q) || m.company.toLowerCase().includes(q)).slice(0, MAX_SUGGESTIONS);
};

const KINDS: Array<[IntroRequest['kind'], string]> = [
  ['member', 'A fellow member'],
  ['external', 'Someone outside Playmakers'],
];

/**
 * "Request an introduction": saved to Notion Intro Requests for the team to
 * review. For a fellow member, typing suggests matching members from
 * `directory`; picking one links them in Notion. Without `onSend` (admin and
 * coach previews) the form is shown but cannot be sent.
 */
export function IntroRequestForm({ onSend, directory }: { onSend?: SendIntroRequest; directory: DirectoryEntry[] }) {
  const [who, setWho] = useState('');
  const [picked, setPicked] = useState<DirectoryEntry | null>(null);
  const [kind, setKind] = useState<IntroRequest['kind']>('member');
  const [why, setWhy] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);
  const readOnly = !onSend;
  const canSend = !readOnly && status !== 'sending' && who.trim().length >= 2;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSend || !canSend) return;
    setStatus('sending');
    setError(null);
    try {
      await onSend({ who: who.trim(), kind, why: why.trim(), ...(picked && kind === 'member' ? { memberId: picked.id } : {}) });
      setStatus('sent');
    } catch (err) {
      setStatus('idle');
      setError(err instanceof Error ? err.message : 'We could not send your request. Please try again.');
    }
  };

  const reset = () => {
    setWho('');
    setPicked(null);
    setWhy('');
    setKind('member');
    setStatus('idle');
  };

  const suggestions = kind === 'member' && !picked ? matches(directory, who) : [];
  const typeWho = (value: string) => {
    setWho(value);
    setPicked(null);
  };
  const pick = (m: DirectoryEntry) => {
    setPicked(m);
    setWho(m.name);
  };
  const chooseKind = (k: IntroRequest['kind']) => {
    setKind(k);
    if (k === 'external') setPicked(null);
  };

  return (
    <div id="request" className="scroll-mt-32 rounded-2xl border-2 border-dashed border-pm-indigo/25 bg-white/50 p-6">
      <h3 className="font-label text-lg font-semibold">Request an introduction</h3>
      {status === 'sent' ? (
        <div role="status" className="mt-3">
          <p className="font-sans text-sm font-semibold text-pm-forest">Request sent. We&apos;ll be in touch.</p>
          <button type="button" onClick={reset} className="mt-3 font-label text-sm font-semibold text-pm-indigo underline underline-offset-4">
            Request another
          </button>
        </div>
      ) : (
        <form onSubmit={(e) => void submit(e)} className="mt-3 space-y-3">
          <p className="font-sans text-sm text-stone">Inside or outside Playmakers: members, investors, sports organisations, partners.</p>
          <div role="radiogroup" aria-label="Inside or outside Playmakers" className="flex flex-wrap gap-2">
            {KINDS.map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={kind === k}
                disabled={readOnly}
                onClick={() => chooseKind(k)}
                className={`rounded-full border px-3 py-1 font-label text-xs font-semibold transition-colors ${
                  kind === k ? 'border-pm-forest bg-pm-forest text-white' : 'border-pm-indigo/20 hover:border-pm-forest'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="block">
            <span className="font-label text-xs font-semibold">Who would you like to meet?</span>
            <input
              value={who}
              onChange={(e) => typeWho(e.target.value)}
              aria-autocomplete="list"
              aria-controls="request-suggestions"
              maxLength={200}
              required
              disabled={readOnly}
              placeholder={kind === 'member' ? 'Start typing a member or company' : 'A person, company or type of contact'}
              className="mt-1 w-full rounded-lg border border-pm-indigo/20 bg-white px-3 py-2 font-sans text-sm outline-none focus:border-pm-forest"
            />
          </label>
          {suggestions.length > 0 && (
            <ul id="request-suggestions" aria-label="Matching members" className="-mt-1 divide-y divide-pm-indigo/10 rounded-lg border border-pm-indigo/15 bg-white">
              {suggestions.map((m) => (
                <li key={m.id}>
                  <button type="button" onClick={() => pick(m)} className="flex w-full items-baseline justify-between gap-3 px-3 py-2 text-left hover:bg-pm-forest/5">
                    <span className="font-sans text-sm font-semibold">{m.name}</span>
                    <span className="truncate font-sans text-xs text-stone">{m.company}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {picked && kind === 'member' && (
            <p className="-mt-1 font-sans text-xs text-pm-forest">
              Fellow member · {picked.company}
            </p>
          )}
          <label className="block">
            <span className="font-label text-xs font-semibold">What would make this introduction useful? (optional)</span>
            <textarea
              value={why}
              onChange={(e) => setWhy(e.target.value)}
              maxLength={1000}
              rows={3}
              disabled={readOnly}
              className="mt-1 w-full resize-y rounded-lg border border-pm-indigo/20 bg-white px-3 py-2 font-sans text-sm outline-none focus:border-pm-forest"
            />
          </label>
          {error && (
            <p role="alert" className="font-sans text-xs text-pm-coral">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={!canSend}
            className="rounded-lg bg-pm-forest px-5 py-2.5 font-label text-sm font-semibold text-white transition-opacity hover:bg-pm-forest/90 disabled:opacity-50"
          >
            {status === 'sending' ? 'Sending…' : 'Send request'}
          </button>
          {readOnly && <p className="font-sans text-xs text-stone">Preview: only the member can send requests.</p>}
        </form>
      )}
    </div>
  );
}
