/**
 * Shapes returned by GET /api/playmakers/me on the STX backend
 * (sportstechx-services: src/modules/playmakers/member). Keep in step with
 * playmakers-member.parse.ts there.
 */

export type InvolvementState = 'getting_started' | 'ready_for_more' | 'involved' | 'fully_involved';
export type EventKind = 'core_group' | 'masterclass' | 'in_person' | 'other';
export type IntroFeedback = 'valuable' | 'not_a_match';

/** What a member sends from "Request an introduction". */
export interface IntroRequest {
  who: string;
  kind: 'member' | 'external';
  why: string;
  /** The fellow member picked from the list, if they picked one. */
  memberId?: string;
}

/** Another active member, for picking in "Request an introduction". */
export interface DirectoryEntry {
  id: string;
  name: string;
  company: string;
}

export interface SessionItem {
  id: string;
  title: string;
  date: string | null;
  attended: boolean;
  /** The event page in Circle (masterclasses: where the recording is). Null when not known. */
  url: string | null;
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
  /** True when the member can RSVP from the dashboard (Circle events with RSVPs open). */
  canRsvp: boolean;
  /** The member's RSVP, in Circle or (when `via` is calendar) on their Google Calendar invite. */
  rsvp: Rsvp;
  /** Set when the session comes from the Playmakers Google Calendar: members confirm in their own calendar. */
  via?: 'calendar';
  /** When the event was published, for its NEW label. Absent from older payloads. */
  createdAt?: string | null;
}

/** Going, invited (still to confirm in Circle), or not RSVP'd. */
/** Going; invited (still to confirm, in Circle or in their calendar); declined (said no to a calendar invite). */
export type Rsvp = 'going' | 'invited' | 'declined' | null;

export interface ConnectionItem {
  id: string;
  name: string;
  detail: string | null;
  type: 'member' | 'external';
  status: 'completed' | 'in_progress';
  date: string | null;
  dateIsEstimate: boolean;
  /** The member's own answer on this intro (Notion Intro Feedback), if any. */
  feedback: IntroFeedback | null;
}

export interface MemberDashboard {
  member: {
    firstName: string | null;
    founder: string | null;
    startup: string;
    /** The member's Core Group, with its coach (Notion "Facilitator") when set. */
    coreGroup: { id: string; name: string; coach: string | null } | null;
    /** When they first joined Playmakers (ISO date). */
    memberSince: string | null;
    /** Tagged "Founding Member" in Circle. Absent from older payloads. */
    founding?: boolean;
    season: {
      number: number;
      start: string | null;
      end: string | null;
      month: number | null;
      months: number;
      /** Paid for the next season (Notion "Renewed for next season"). */
      renewed?: boolean;
      /** On Stripe auto-renewal: never shown a Renew button. */
      autoRenew?: boolean;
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
  /** Other active members (name and company only), sorted by name. */
  directory: DirectoryEntry[];
}

export interface MemberDashboardPayload {
  /** `season_ended`: not renewed and past the 4-week grace period. */
  status: 'ok' | 'not_member' | 'unavailable' | 'season_ended';
  message: string | null;
  /** With `season_ended`: the season's last day (YYYY-MM-DD). */
  seasonEndedOn?: string;
  fetchedAt: string | null;
  dashboard: MemberDashboard | null;
}
