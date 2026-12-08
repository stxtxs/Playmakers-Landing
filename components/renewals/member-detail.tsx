'use client';

/** One member's renewal picture in a dialog. Read-only, like the admin panel's. */
import { useEffect } from 'react';
import { POINT_META, fmtDate } from '@/lib/renewals/model';
import type { PlaymakersMember } from '@/lib/renewals/types';
import { ScoreBar, SessionDots } from './charts';
import { HealthTag, RenewalWhen } from './members-table';

const ratio = (a: number | null, b: number | null): string => (a === null && b === null ? '—' : `${a ?? 0} / ${b ?? 0}`);

function Label({ children }: { children: React.ReactNode }) {
  return <p className="font-label text-[11px] font-medium tracking-[0.1em] text-pm-indigo/55 uppercase">{children}</p>;
}

function Fact({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div>
      <Label>{k}</Label>
      <div className="mt-1 font-semibold">{v}</div>
    </div>
  );
}

export function MemberDetail({
  member: m,
  groupName,
  memberHref,
  onClose,
}: {
  member: PlaymakersMember;
  groupName: string | null;
  memberHref: (email: string) => string;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-pm-indigo/60 p-4 md:p-10" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={m.startup}
        className="w-full max-w-[760px] rounded-2xl bg-white font-sans text-sm text-pm-indigo shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 rounded-t-2xl bg-pm-indigo px-6 py-5 text-white">
          <div>
            <h2 className="font-display text-[34px] leading-none uppercase">{m.startup}</h2>
            <p className="mt-1.5 text-white/70">{[m.founder, m.region, groupName].filter(Boolean).join(' · ')}</p>
            {m.email && <p className="mt-0.5 text-white/70">{m.email}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-2xl leading-none text-white/70 hover:text-white">
            ×
          </button>
        </div>

        <div className="grid gap-6 p-6">
          <div className="flex flex-wrap gap-2">
            {m.email && (
              <a href={memberHref(m.email)} target="_blank" rel="noopener noreferrer" className="rounded-full bg-pm-coral px-4 py-2 font-label text-sm font-semibold text-pm-indigo hover:opacity-90">
                Open member dashboard ↗
              </a>
            )}
            {m.notionUrl && (
              <a href={m.notionUrl} target="_blank" rel="noopener noreferrer" className="rounded-full border border-pm-indigo/20 px-4 py-2 font-label text-sm font-semibold hover:bg-band">
                Open in Notion ↗
              </a>
            )}
          </div>

          <div className="grid gap-3 rounded-xl border border-pm-indigo/10 bg-band p-4">
            <div className="flex flex-wrap items-center gap-3.5">
              <HealthTag member={m} />
              <ScoreBar member={m} width={260} />
            </div>
            {m.assessment && <p>{m.assessment}</p>}
            {m.assessmentBasis && <p className="text-xs leading-relaxed text-pm-indigo/70">{m.assessmentBasis}</p>}
            <div className="grid grid-cols-5 gap-2">
              {POINT_META.map((p) => (
                <div key={p.key} className="border-t-2 pt-1.5" style={{ borderColor: p.color }}>
                  <Label>{p.label}</Label>
                  <div className="font-display text-[26px] leading-none">{m.points[p.key] ?? 0}</div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <Label>Engagement this membership year</Label>
            <div className="mt-2 grid grid-cols-2 gap-4 md:grid-cols-4">
              <Fact
                k="Core sessions"
                v={
                  <>
                    {ratio(m.coreAttended, m.coreHeld)} {m.coreAttendancePct !== null && <span className="font-normal text-pm-indigo/55">({m.coreAttendancePct}%)</span>}
                  </>
                }
              />
              <Fact k="Masterclasses" v={ratio(m.masterclassesAttended, m.masterclassesHeld)} />
              <Fact k="In-person" v={m.inPersonSummary ?? m.inPersonAttended ?? '—'} />
              <Fact k="Missed in a row" v={m.consecutiveCoreMisses ?? '—'} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-pm-indigo/55">
              Recent core sessions <SessionDots sessions={m.recentCore} />
              <span>{m.recentCore.map((s) => s.session).join(' · ')}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Fact
              k="Intros this year"
              v={
                <>
                  {m.introsThisYear ?? 0}
                  {m.introTarget !== null && <span className="font-normal text-pm-indigo/55"> / {m.introTarget} target</span>}
                </>
              }
            />
            <Fact k="Open intros" v={m.openIntros ?? 0} />
            <Fact k="Feature this year" v={m.currentYearFeature ?? '—'} />
            <Fact k="Member feature" v={m.memberFeature ?? 'Not verified'} />
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Fact k="Renewal" v={<RenewalWhen iso={m.renewalDate} />} />
            <Fact k="Auto-renewal" v={m.autoRenewal === null ? '—' : m.autoRenewal ? 'Yes' : 'No'} />
            <Fact k="Member since" v={fmtDate(m.memberSince)} />
            <Fact k="Data as of" v={fmtDate(m.dataAsOf)} />
          </div>

          {(m.renewalNotes || m.notes) && (
            <div className="grid gap-3">
              {m.renewalNotes && (
                <div>
                  <Label>Renewal data notes</Label>
                  <p className="mt-1 text-xs leading-relaxed text-pm-indigo/75">{m.renewalNotes}</p>
                </div>
              )}
              {m.notes && (
                <div>
                  <Label>Notes</Label>
                  <p className="mt-1 text-xs leading-relaxed text-pm-indigo/75">{m.notes}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
