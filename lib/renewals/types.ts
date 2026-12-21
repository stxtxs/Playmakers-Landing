/** Shapes returned by GET /api/admin/playmakers/renewals (server: modules/admin/playmakers). */

export type RenewalHealth = 'green' | 'yellow' | 'red' | 'onboarding' | 'unscored';

export interface RenewalPoints {
  core: number | null;
  masterclass: number | null;
  inPerson: number | null;
  intro: number | null;
  feature: number | null;
}

export interface PlaymakersMember {
  /** Tagged "Founding Member" in Circle. Absent from older API responses. */
  founding?: boolean;
  id: string;
  notionUrl: string | null;
  startup: string;
  founder: string | null;
  region: string | null;
  website: string | null;
  /** Login email from Notion, lowercased (admin-only feed). Opens the member's dashboard. */
  email: string | null;
  coreGroupIds: string[];
  memberSince: string | null;
  yearStart: string | null;
  renewalDate: string | null;
  dataAsOf: string | null;
  autoRenewal: boolean | null;
  health: RenewalHealth;
  assessedHealth: RenewalHealth;
  overridden: boolean;
  assessment: string | null;
  assessmentBasis: string | null;
  score: number | null;
  points: RenewalPoints;
  coreHeld: number | null;
  coreAttended: number | null;
  coreAttendancePct: number | null;
  consecutiveCoreMisses: number | null;
  recentCore: Array<{ session: string; attended: boolean }>;
  masterclassesHeld: number | null;
  masterclassesAttended: number | null;
  inPersonAttended: number | null;
  inPersonSummary: string | null;
  introsThisYear: number | null;
  introTarget: number | null;
  completedIntros: number | null;
  openIntros: number | null;
  currentYearFeature: string | null;
  memberFeature: string | null;
  renewalNotes: string | null;
  notes: string | null;
}

/** A Core Group a coach facilitates. */
export interface CoachGroup {
  id: string;
  name: string;
}

/** The coach a coach view belongs to. */
export interface CoachSummary {
  name: string;
  coreGroups: CoachGroup[];
}

/** Admin feed only: a coach an admin can view as. */
export interface CoachLink {
  name: string;
  email: string;
  coreGroups: string[];
}

export interface PlaymakersRenewalsResponse {
  status: 'ok' | 'not_configured' | 'no_access' | 'error';
  message: string | null;
  notionUrl: string;
  fetchedAt: string | null;
  dataAsOf: string | null;
  members: PlaymakersMember[];
  coreGroups: Array<{ id: string; name: string }>;
  /** Admin feed only: coaches to view as. */
  coaches?: CoachLink[];
  /** Coach feed only: whose groups these are. */
  coach?: CoachSummary;
}
