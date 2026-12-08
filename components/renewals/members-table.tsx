'use client';

/**
 * The risk-sorted member table. Same columns and sorting as the admin panel,
 * plus the member's email. Click the name to open that member's own dashboard
 * in a new tab; click anywhere else on the row for the renewal detail panel.
 */
import { useMemo, useState } from 'react';
import { HEALTH_META, daysUntil, fmtDate, healthRule, riskSort } from '@/lib/renewals/model';
import type { PlaymakersMember } from '@/lib/renewals/types';
import { ScoreBar, SessionDots } from './charts';

const PAGE_SIZE = 25;

const SORTERS: Record<string, (a: PlaymakersMember, b: PlaymakersMember) => number> = {
  risk: riskSort,
  startup: (a, b) => a.startup.localeCompare(b.startup),
  score: (a, b) => (a.score ?? -1) - (b.score ?? -1),
  core: (a, b) => (a.coreAttendancePct ?? -1) - (b.coreAttendancePct ?? -1),
  intros: (a, b) => (a.introsThisYear ?? -1) - (b.introsThisYear ?? -1),
  renewal: (a, b) => (a.renewalDate ?? '9999').localeCompare(b.renewalDate ?? '9999'),
};

export function HealthTag({ member }: { member: PlaymakersMember }) {
  const meta = HEALTH_META[member.health];
  const rule = healthRule(member);
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span className="rounded-full px-2.5 py-1 font-label text-xs font-semibold" style={{ background: `color-mix(in oklab, ${meta.color} 18%, transparent)`, color: meta.color }}>
        {meta.label}
      </span>
      {rule && (
        <span title={rule} className="font-label text-[10px] tracking-wider text-pm-indigo/50">
          RULE
        </span>
      )}
      {member.overridden && (
        <span title={`Manual override · assessment says ${HEALTH_META[member.assessedHealth].label}`} className="font-label text-[10px] tracking-wider text-pm-indigo/50">
          OVERRIDE
        </span>
      )}
    </span>
  );
}

export function RenewalWhen({ iso }: { iso: string | null }) {
  const d = daysUntil(iso);
  if (d === null) return <span className="text-pm-indigo/50">No date</span>;
  const soon = d >= 0 && d <= 30;
  const tone = d < 0 ? 'font-semibold text-[#d2584f]' : soon ? 'font-semibold text-pm-forest' : 'text-pm-indigo/55';
  return (
    <div>
      <div className="whitespace-nowrap">{fmtDate(iso)}</div>
      <div className={`text-xs ${tone}`}>{d < 0 ? `${-d} days overdue` : d === 0 ? 'today' : `in ${d} days`}</div>
    </div>
  );
}

function SortTh({ label, field, sort, onSort }: { label: string; field: string; sort: string; onSort: (s: string) => void }) {
  const on = sort.replace(/^-/, '') === field;
  return (
    <th scope="col" className="px-4 py-3 text-left">
      <button type="button" onClick={() => onSort(on && !sort.startsWith('-') ? `-${field}` : field)} className="inline-flex items-center gap-1 hover:text-pm-indigo">
        {label}
        {on && <span className="text-[10px]">{sort.startsWith('-') ? '▼' : '▲'}</span>}
      </button>
    </th>
  );
}

export function MembersTable({
  members,
  groupName,
  onOpen,
  memberHref,
  resetKey,
}: {
  members: PlaymakersMember[];
  groupName: (m: PlaymakersMember) => string | null;
  onOpen: (m: PlaymakersMember) => void;
  /** Where a member's own dashboard opens (a new tab). */
  memberHref: (email: string) => string;
  resetKey: string;
}) {
  const [sort, setSort] = useState('risk');
  // The page resets to the first whenever the filters or the sort change.
  const pageKey = `${resetKey}|${sort}`;
  const [paging, setPaging] = useState({ key: pageKey, page: 0 });
  const page = paging.key === pageKey ? paging.page : 0;
  const setPage = (next: number) => setPaging({ key: pageKey, page: next });

  const sorted = useMemo(() => {
    const out = [...members].sort(SORTERS[sort.replace(/^-/, '')] ?? riskSort);
    return sort.startsWith('-') ? out.reverse() : out;
  }, [members, sort]);
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const rows = sorted.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const th = (label: string, field: string) => <SortTh label={label} field={field} sort={sort} onSort={setSort} />;
  const plain = (label: string) => (
    <th scope="col" className="px-4 py-3 text-left">
      {label}
    </th>
  );

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1080px] font-sans text-sm">
          <thead className="border-b border-pm-indigo/10 font-label text-xs tracking-[0.08em] text-pm-indigo/55 uppercase">
            <tr>
              {th('Member', 'startup')}
              {plain('Email')}
              <th scope="col" className="px-4 py-3 text-left">
                <button type="button" onClick={() => setSort('risk')} className="inline-flex items-center gap-1 hover:text-pm-indigo">
                  Health {sort === 'risk' && <span className="text-[10px]">▲</span>}
                </button>
              </th>
              {th('Score', 'score')}
              {th('Core attendance', 'core')}
              {th('Intros', 'intros')}
              {plain('Feature')}
              {th('Renewal', 'renewal')}
              {plain('Auto-renew')}
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => {
              const misses = m.consecutiveCoreMisses ?? 0;
              const introsShort = m.introTarget !== null && (m.introsThisYear ?? 0) < m.introTarget;
              return (
                <tr
                  key={m.id}
                  onClick={() => onOpen(m)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.target === e.currentTarget) onOpen(m);
                  }}
                  tabIndex={0}
                  className="cursor-pointer border-b border-pm-indigo/5 align-top transition-colors hover:bg-band"
                >
                  <td className="px-4 py-3">
                    {m.email ? (
                      <a
                        href={memberHref(m.email)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        title="Open this member's dashboard in a new tab"
                        className="font-semibold text-pm-indigo underline decoration-pm-coral decoration-2 underline-offset-4 hover:text-pm-forest"
                      >
                        {m.startup} ↗
                      </a>
                    ) : (
                      <span className="font-semibold">{m.startup}</span>
                    )}
                    <div className="mt-0.5 text-xs text-pm-indigo/55">{[m.founder, m.region, groupName(m)].filter(Boolean).join(' · ')}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {m.email ? <span className="break-all">{m.email}</span> : <span className="text-[#d2584f]">No email in Notion</span>}
                  </td>
                  <td className="px-4 py-3">
                    <HealthTag member={m} />
                  </td>
                  <td className="px-4 py-3">
                    <ScoreBar member={m} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="min-w-9">{m.coreAttendancePct === null ? '—' : `${m.coreAttendancePct}%`}</span>
                      <SessionDots sessions={m.recentCore} />
                    </div>
                    {misses >= 2 && <div className="text-xs font-semibold text-[#d2584f]">{misses} missed in a row</div>}
                  </td>
                  <td className={`px-4 py-3 ${introsShort ? '' : 'text-pm-forest'}`}>
                    {m.introsThisYear ?? 0}
                    {m.introTarget !== null && <span className="text-pm-indigo/50"> / {m.introTarget}</span>}
                    {(m.openIntros ?? 0) > 0 && <div className="text-xs text-pm-indigo/55">{m.openIntros} open</div>}
                  </td>
                  <td className="px-4 py-3 text-xs">{m.currentYearFeature ?? '—'}</td>
                  <td className="px-4 py-3">
                    <RenewalWhen iso={m.renewalDate} />
                  </td>
                  <td className={`px-4 py-3 text-xs ${m.autoRenewal ? 'text-pm-forest' : 'text-pm-indigo/55'}`}>
                    {m.autoRenewal === null ? '—' : m.autoRenewal ? 'Yes' : 'No'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 font-label text-sm text-pm-indigo/70">
          <span>
            Page {page + 1} of {pages}
          </span>
          <div className="flex gap-2">
            <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} className="rounded-full border border-pm-indigo/20 px-4 py-1.5 disabled:opacity-40">
              Previous
            </button>
            <button type="button" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} className="rounded-full border border-pm-indigo/20 px-4 py-1.5 disabled:opacity-40">
              Next
            </button>
          </div>
        </div>
      )}
    </>
  );
}
