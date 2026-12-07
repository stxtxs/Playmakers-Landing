/**
 * Where things live in the Playmakers Circle community (joinplaymakers.co).
 * Spaces are per Core Group; Core 4 has no spaces yet, so it falls back to the
 * shared Events space.
 */
export const CIRCLE = 'https://www.joinplaymakers.co';

const BY_GROUP: Record<string, { sessions: string; recordings: string }> = {
  'Core 1': { sessions: `${CIRCLE}/c/sessions-569ff0`, recordings: `${CIRCLE}/c/recordings` },
  'Core 2': { sessions: `${CIRCLE}/c/sessions-8c0fb6`, recordings: `${CIRCLE}/c/recordings-fb61eb` },
  'Core 3': { sessions: `${CIRCLE}/c/sessions`, recordings: `${CIRCLE}/c/recordings-8d97a3` },
};

export const EVENTS_URL = `${CIRCLE}/c/events`;

export const coreGroupLinks = (groupName: string | null | undefined) =>
  (groupName && BY_GROUP[groupName]) || { sessions: EVENTS_URL, recordings: null as string | null };

/** Intro requests go to the team by email until the in-dashboard form ships. */
export const INTRO_REQUEST_URL =
  'mailto:playmakers@sportstechx.com?subject=Introduction%20request&body=Who%20would%20you%20like%20to%20meet%2C%20and%20why%3F';
