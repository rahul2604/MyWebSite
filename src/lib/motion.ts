/*
 * Motion preference for the cinematic chapters.
 * Default: follow the operating system (prefers-reduced-motion). Visitors can override it with the
 * footer's "Motion" switch (saved in localStorage as rm-motion), or by opening the site with
 * ?motion=full / ?motion=reduced (handy for previews on machines with animations turned off).
 */
export type MotionChoice = 'full' | 'reduced';
const KEY = 'rm-motion';
export const MOTION_EVENT = 'rm:motion-change';
const QUERY = '(prefers-reduced-motion: reduce)';

function readOverride(): MotionChoice | null {
  if (typeof window === 'undefined') return null;
  try {
    const param = new URLSearchParams(window.location.search).get('motion');
    if (param === 'full' || param === 'reduced') {
      window.localStorage.setItem(KEY, param);
      return param;
    }
    const saved = window.localStorage.getItem(KEY);
    if (saved === 'full' || saved === 'reduced') return saved;
  } catch {
    /* storage blocked */
  }
  return null;
}

export function osPrefersReduced(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(QUERY).matches;
}

/** The effective choice right now. */
export function motionChoice(): MotionChoice {
  return readOverride() ?? (osPrefersReduced() ? 'reduced' : 'full');
}

export function isReducedMotion(): boolean {
  return motionChoice() === 'reduced';
}

export function setMotionChoice(choice: MotionChoice) {
  try {
    window.localStorage.setItem(KEY, choice);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(MOTION_EVENT));
}
