/*
 * A tiny registry of first-paint loading work (fonts, the hero's 3D chunk, key images).
 * The runway loader holds short of takeoff until everything registered here has settled.
 */
const pending = new Set<Promise<unknown>>();
const listeners = new Set<() => void>();

export function trackReady<T>(work: Promise<T>): Promise<T> {
  pending.add(work);
  const done = () => {
    pending.delete(work);
    if (pending.size === 0) listeners.forEach((fn) => fn());
  };
  work.then(done, done);
  return work;
}

/** Resolves once all tracked work has settled (immediately if nothing is pending). */
export function whenReady(): Promise<void> {
  if (pending.size === 0) return Promise.resolve();
  return new Promise((resolve) => {
    const fn = () => {
      listeners.delete(fn);
      resolve();
    };
    listeners.add(fn);
  });
}

/** Resolves when an image has loaded or failed (never rejects). */
export function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = img.onerror = () => resolve();
    img.src = src;
  });
}

/* The intro (runway loader) announces its end so the hero can play its opening move. */
export const INTRO_DONE_EVENT = 'rm:intro-done';
let introDone = false;
export const isIntroDone = () => introDone;
export function markIntroDone() {
  if (introDone) return;
  introDone = true;
  window.dispatchEvent(new Event(INTRO_DONE_EVENT));
}
