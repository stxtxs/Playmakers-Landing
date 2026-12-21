import type { MemberDashboard } from './types';

/**
 * Made-up member for the design preview. This repository is public: never put
 * a real member's name, company or activity here.
 */
export const sampleDashboard: MemberDashboard = {
  member: {
    firstName: 'Alex',
    founder: 'Alex Morgan',
    startup: 'Example Sports Ltd',
    coreGroup: { id: 'core-1', name: 'Core 1', coach: 'Alex Morgan' },
    memberSince: '2025-02-01',
    season: { number: 1, start: '2026-02-01', end: '2027-02-01', month: 11, months: 12 },
  },
  involvement: { state: 'involved' },
  coreGroup: {
    attended: 6,
    held: 8,
    sessions: [
      { id: 's1', title: 'C1-01', date: '2026-02-16T16:30:00.000Z', attended: true, url: null },
      { id: 's2', title: 'C1-02', date: '2026-03-17T13:30:00.000Z', attended: true, url: null },
      { id: 's3', title: 'C1-03', date: '2026-04-30T15:30:00.000Z', attended: false, url: null },
      { id: 's4', title: 'C1-04', date: '2026-06-01T19:00:00.000Z', attended: true, url: null },
      { id: 's5', title: 'C1-05', date: '2026-07-14T15:00:00.000Z', attended: true, url: null },
      { id: 's6', title: 'C1-06', date: '2026-08-25T15:00:00.000Z', attended: true, url: null },
      { id: 's7', title: 'C1-07', date: '2026-10-02T15:00:00.000Z', attended: false, url: null },
      { id: 's8', title: 'C1-08', date: '2026-11-12T16:00:00.000Z', attended: true, url: null },
    ],
  },
  masterclasses: {
    attended: 1,
    held: 2,
    items: [
      { id: 'm1', title: 'Buy, Build, Exit: M&A strategies in sports tech', date: '2026-07-30T15:30:00.000Z', attended: true, url: null },
      { id: 'm2', title: 'Master Your Primary Narrative', date: '2026-11-10T16:30:00.000Z', attended: false, url: null },
    ],
  },
  inPerson: {
    attended: 2,
    membersMet: 6,
    items: [
      { id: 'p1', title: 'Example Founders Dinner', date: '2026-04-21T16:30:00.000Z', membersMet: 4 },
      { id: 'p2', title: 'Example Roundtable', date: '2026-10-15T16:00:00.000Z', membersMet: 3 },
    ],
  },
  upcoming: [
    { id: 'u0', title: 'C1-09', kind: 'core_group', date: '2027-01-14T16:00:00.000Z', url: null, canRsvp: false, rsvp: null },
    { id: 'u2', title: 'C1-10', kind: 'core_group', date: '2027-01-28T16:00:00.000Z', url: null, canRsvp: false, rsvp: null },
    { id: 'u3', title: 'Example Masterclass on Fundraising', kind: 'masterclass', date: '2027-01-20T16:00:00.000Z', url: null, canRsvp: false, rsvp: null },
    { id: 'u1', title: 'Example Innovation Exchange', kind: 'in_person', date: '2027-01-11T21:30:00.000Z', url: null, canRsvp: false, rsvp: null },
    { id: 'u4', title: 'Example Masterclass on Pricing', kind: 'masterclass', date: '2027-02-17T16:00:00.000Z', url: null, canRsvp: false, rsvp: null },
    { id: 'u5', title: 'Example Summer Meetup', kind: 'in_person', date: '2027-03-04T17:00:00.000Z', url: null, canRsvp: false, rsvp: null },
  ],
  connections: {
    total: 4,
    members: 3,
    external: 1,
    inProgress: 1,
    items: [
      { id: 'c1', name: 'Sam Rivera', detail: 'Example Analytics', type: 'member', status: 'in_progress', date: '2026-11-20', dateIsEstimate: true, feedback: null },
      { id: 'c2', name: 'Jordan Lee', detail: 'Example Ventures', type: 'external', status: 'completed', date: '2026-10-18', dateIsEstimate: false, feedback: null },
      { id: 'c3', name: 'Priya Nair', detail: 'Example Health', type: 'member', status: 'completed', date: '2026-09-02', dateIsEstimate: false, feedback: null },
      { id: 'c4', name: 'Tom Becker', detail: 'Example Venues', type: 'member', status: 'completed', date: '2026-06-11', dateIsEstimate: true, feedback: 'valuable' },
    ],
  },
  directory: [
    { id: 'd1', name: 'Jordan Example', company: 'Example Sports' },
    { id: 'd2', name: 'Riley Sample', company: 'Sample Analytics' },
  ],
};
