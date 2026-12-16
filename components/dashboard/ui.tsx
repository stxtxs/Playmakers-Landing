import type { ReactNode } from 'react';

/** Small building blocks shared by the member dashboard's sections. */

export function Card({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <div id={id} className={`rounded-2xl border border-pm-indigo/10 bg-white p-5 md:p-6 ${className}`}>
      {children}
    </div>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="font-display text-[34px] leading-none uppercase md:text-[40px]">{children}</h2>;
}

export function CardTitle({ children }: { children: ReactNode }) {
  return <h3 className="font-label text-lg font-semibold">{children}</h3>;
}

export function Label({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`font-label text-xs font-medium tracking-[0.12em] uppercase ${className}`}>{children}</p>;
}

/**
 * Marks what arrived since the member's last visit: filled on white, outlined
 * on the green "Next" banners. Screen readers hear "New".
 */
export function NewTag({ onDark = false }: { onDark?: boolean }) {
  return (
    <span
      className={`ml-1.5 inline-block rounded-full px-2 py-0.5 align-middle font-label text-[10px] font-semibold tracking-[0.06em] uppercase ${
        onDark ? 'border border-white/70 text-white' : 'bg-pm-forest text-white'
      }`}
    >
      New
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="mt-3 font-sans text-sm text-stone">{children}</p>;
}

export function Check({ className = 'size-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className={className} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
    </svg>
  );
}

/** Scrolls smoothly to a section of the dashboard. */
export function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** Spread on every external link so it opens in a new browser tab. */
export const NEW_TAB = { target: '_blank', rel: 'noopener noreferrer' } as const;

export const plural = (n: number, word: string): string => (n === 1 ? word : `${word}s`);

export const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
