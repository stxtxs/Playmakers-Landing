/**
 * Shapes returned by GET /api/playmakers/me on the STX backend
 * (sportstechx-services: src/modules/playmakers/member). Keep in step with
 * playmakers-member.parse.ts there.
 */

export type InvolvementState = 'getting_started' | 'involved' | 'fully_involved';
export type EventKind = 'core_group' | 'masterclass' | 'in_person' | 'other';

export interface SessionItem {
  id: string;
  title: string;
  date: string | null;
  attended: boolean;
}

export interface InPersonItem {
  id: string;
  title: string;
  date: string | null;
  membersMet: number;
}

export interface UpcomingItem {
  id: string;
  title: string;
  kind: EventKind;
  date: string | null;
  /** The event page in Circle, where the member RSVPs. Null when not known. */
  url: string | null;
}

export interface ConnectionItem {
  id: string;
  name: string;
  detail: string | null;
  type: 'member' | 'external';
  status: 'completed' | 'in_progress';
  date: string | null;
  dateIsEstimate: boolean;
}

export interface MemberDashboard {
  member: {
    firstName: string | null;
    founder: string | null;
    startup: string;
    /** The member's Core Group, with its coach (Notion "Facilitator") when set. */
    coreGroup: { id: string; name: string; coach: string | null } | null;
    season: {
      number: number;
      start: string | null;
      end: string | null;
      month: number | null;
      months: number;
    };
  };
  involvement: { state: InvolvementState };
  coreGroup: { attended: number; held: number; sessions: SessionItem[] };
  masterclasses: { attended: number; held: number; items: SessionItem[] };
  inPerson: { attended: number; membersMet: number; items: InPersonItem[] };
  upcoming: UpcomingItem[];
  connections: {
    total: number;
    members: number;
    external: number;
    inProgress: number;
    items: ConnectionItem[];
  };
}

export interface MemberDashboardPayload {
  status: 'ok' | 'not_member' | 'unavailable';
  message: string | null;
  fetchedAt: string | null;
  dashboard: MemberDashboard | null;
}
