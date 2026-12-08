'use client';

/**
 * Renewals charts, hand-built in HTML/CSS like the admin panel's, in the
 * Playmakers palette. Same behaviour: click a health segment to filter,
 * hover a month for its breakdown.
 */
import { useState } from 'react';
import {
  GREEN_MIN,
  HEALTH_META,
  HEALTH_ORDER,
  POINT_META,
  SCORE_MAX,
  YELLOW_MIN,
  type MonthBucket,
  type PointKey,
  type ScoreBucket,
} from '@/lib/renewals/model';
import type { PlaymakersMember, RenewalHealth } from '@/lib/renewals/types';

const tick = 'font-label text-[11px] text-pm-indigo/55';

export function Legend({ items }: { items: Array<{ label: string; color: string; value?: React.ReactNode }> }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 font-label text-xs text-pm-indigo/75">
      {items.map((it) => (
        <span key={it.label} className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-sm" style={{ background: it.color }} />
          {it.label}
          {it.value !== undefined && <strong className="text-pm-indigo">{it.value}</strong>}
        </span>
      ))}
    </div>
  );
}

/** One bar for the whole membership, split by health; click a segment to filter. */
export function HealthStrip({
  counts,
  total,
  active,
  onPick,
}: {
  counts: Record<RenewalHealth, number>;
  total: number;
  active: RenewalHealth | null;
  onPick: (h: RenewalHealth | null) => void;
}) {
  const present = HEALTH_ORDER.filter((h) => counts[h] > 0);
  const pct = (n: number) => Math.round((n / Math.max(total, 1)) * 100);
  return (
    <div className="grid gap-3">
      <div className="flex h-4 overflow-hidden rounded-full bg-pm-indigo/10" role="group" aria-label="Members by renewal health">
        {present.map((h) => (
          <button
            key={h}
            type="button"
            title={`${HEALTH_META[h].label}: ${counts[h]}`}
            aria-pressed={active === h}
            onClick={() => onPick(active === h ? null : h)}
            className="cursor-pointer transition-opacity"
            style={{ width: `${(counts[h] / Math.max(total, 1)) * 100}%`, background: HEALTH_META[h].color, opacity: active && active !== h ? 0.3 : 1 }}
          />
        ))}
      </div>
      <Legend items={present.map((h) => ({ label: HEALTH_META[h].label, color: HEALTH_META[h].color, value: `${counts[h]} · ${pct(counts[h])}%` }))} />
    </div>
  );
}

const STACK: RenewalHealth[] = ['green', 'onboarding', 'unscored', 'yellow', 'red'];

/** Renewals per month, stacked by health, with a hover readout. */
export function RunwayChart({ buckets, height = 180 }: { buckets: MonthBucket[]; height?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...buckets.map((b) => b.total));
  const shown = hover !== null ? buckets[hover] : null;
  const cols = { gridTemplateColumns: `repeat(${buckets.length}, minmax(0, 1fr))` };
  return (
    <div>
      <p className={`${tick} mb-2 min-h-4`}>
        {shown ? (
          <>
            {shown.label}: <strong className="text-pm-indigo">{shown.total}</strong> renewal{shown.total === 1 ? '' : 's'}
            {HEALTH_ORDER.filter((h) => shown.counts[h] > 0)
              .map((h) => ` · ${shown.counts[h]} ${HEALTH_META[h].label.toLowerCase()}`)
              .join('')}
          </>
        ) : (
          'Hover a month for the breakdown'
        )}
      </p>
      <div className="grid items-end gap-1.5" style={{ ...cols, height }}>
        {buckets.map((b, i) => (
          <div key={b.key} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} className="flex h-full flex-col justify-end">
            {b.total > 0 && <div className="mb-1 text-center font-label text-[11px] font-bold text-pm-indigo">{b.total}</div>}
            <div
              className="flex flex-col-reverse overflow-hidden rounded transition-opacity"
              style={{ height: `${(b.total / max) * 82}%`, minHeight: b.total ? 4 : 0, opacity: hover === null || hover === i ? 1 : 0.4 }}
            >
              {STACK.map((h) => (b.counts[h] > 0 ? <div key={h} style={{ flex: b.counts[h], background: HEALTH_META[h].color }} /> : null))}
            </div>
            <div className="h-px bg-pm-indigo/15" />
          </div>
        ))}
      </div>
      <div className="mt-1.5 grid gap-1.5" style={cols}>
        {buckets.map((b) => (
          <div key={b.key} className={`${tick} overflow-hidden text-center whitespace-nowrap`}>
            {b.label}
          </div>
        ))}
      </div>
    </div>
  );
}

const bandColor = (from: number): string =>
  from >= GREEN_MIN ? HEALTH_META.green.color : from >= YELLOW_MIN ? HEALTH_META.yellow.color : HEALTH_META.red.color;

/** Members per 10-point score band, coloured by the 50 / 70 assessment bands. */
export function ScoreHistogram({ buckets, height = 160 }: { buckets: ScoreBucket[]; height?: number }) {
  const max = Math.max(1, ...buckets.map((b) => b.count));
  return (
    <div>
      <div className="grid grid-cols-10 items-end gap-1" style={{ height }}>
        {buckets.map((b) => (
          <div key={b.from} title={`${b.from}–${b.to}: ${b.count} member${b.count === 1 ? '' : 's'}`} className="flex h-full flex-col justify-end">
            {b.count > 0 && <div className="mb-1 text-center font-label text-[11px] font-bold text-pm-indigo">{b.count}</div>}
            <div className="rounded-t" style={{ height: `${(b.count / max) * 82}%`, minHeight: b.count ? 4 : 0, background: bandColor(b.from) }} />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-10 gap-1 border-t border-pm-indigo/15 pt-1.5">
        {buckets.map((b) => (
          <div key={b.from} className={`${tick} text-center`}>
            {b.from}
          </div>
        ))}
      </div>
      <div className="mt-2 grid gap-1" style={{ gridTemplateColumns: '5fr 2fr 3fr' }}>
        {[
          { l: `Red · under ${YELLOW_MIN}`, c: HEALTH_META.red.color },
          { l: `Yellow · ${YELLOW_MIN}–${GREEN_MIN - 1}`, c: HEALTH_META.yellow.color },
          { l: `Green · ${GREEN_MIN}+`, c: HEALTH_META.green.color },
        ].map((z) => (
          <div key={z.l} className={`${tick} border-t-2 pt-1 text-center`} style={{ borderColor: z.c }}>
            {z.l}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Average points per component by health group: what green members do that red ones don't. */
export function PointsMix({ rows }: { rows: Array<{ health: RenewalHealth; n: number; avg: Record<PointKey, number>; total: number }> }) {
  const max = Math.max(SCORE_MAX * 0.5, ...rows.map((r) => r.total));
  return (
    <div className="grid gap-4">
      {rows.map((r) => (
        <div key={r.health} className="grid items-center gap-2.5" style={{ gridTemplateColumns: '112px minmax(0, 1fr) 40px' }}>
          <div className="font-label text-sm">
            <span aria-hidden className="mr-1.5 inline-block size-2 rounded-full" style={{ background: HEALTH_META[r.health].color }} />
            {HEALTH_META[r.health].label} <span className="text-pm-indigo/50">({r.n})</span>
          </div>
          <div className="flex h-4 overflow-hidden rounded bg-pm-indigo/10">
            {POINT_META.map(
              (p) =>
                r.avg[p.key] > 0 && (
                  <div key={p.key} title={`${p.label}: ${r.avg[p.key].toFixed(1)} pts on average`} style={{ width: `${(r.avg[p.key] / max) * 100}%`, background: p.color }} />
                ),
            )}
          </div>
          <div className="text-right font-label text-sm font-bold">{r.total.toFixed(0)}</div>
        </div>
      ))}
      <Legend items={POINT_META.map((p) => ({ label: p.label, color: p.color }))} />
    </div>
  );
}

/** A member's score as stacked component points on a 0–100 track, with the 50 / 70 marks. */
export function ScoreBar({ member, width = 150 }: { member: PlaymakersMember; width?: number }) {
  const { points, score } = member;
  if (score === null) return <span className="font-sans text-xs text-pm-indigo/50">Not scored</span>;
  const tip = POINT_META.map((p) => `${p.label} ${points[p.key] ?? 0}`).join(' · ');
  return (
    <div className="flex items-center gap-2" title={tip}>
      <div className="relative h-2.5 overflow-hidden rounded-full bg-pm-indigo/10" style={{ width }}>
        <div className="flex h-full">
          {POINT_META.map(
            (p) => (points[p.key] ?? 0) > 0 && <div key={p.key} style={{ width: `${((points[p.key] ?? 0) / SCORE_MAX) * 100}%`, background: p.color }} />,
          )}
        </div>
        {[YELLOW_MIN, GREEN_MIN].map((t) => (
          <div key={t} aria-hidden className="absolute inset-y-0 w-px bg-pm-indigo/40" style={{ left: `${t}%` }} />
        ))}
      </div>
      <span className="min-w-6 font-label text-sm font-bold">{Math.round(score)}</span>
    </div>
  );
}

/** Last core sessions as dots (filled = attended), newest last. */
export function SessionDots({ sessions }: { sessions: PlaymakersMember['recentCore'] }) {
  if (sessions.length === 0) return <span className="text-pm-indigo/40">—</span>;
  const g = HEALTH_META.green.color;
  const r = HEALTH_META.red.color;
  return (
    <span className="inline-flex gap-1" title={sessions.map((s) => `${s.session} ${s.attended ? 'attended' : 'missed'}`).join(' · ')}>
      {sessions.map((s) => (
        <span
          key={s.session}
          aria-label={`${s.session} ${s.attended ? 'attended' : 'missed'}`}
          className="size-2.5 rounded-full border-[1.5px]"
          style={{ background: s.attended ? g : 'transparent', borderColor: s.attended ? g : r }}
        />
      ))}
    </span>
  );
}
