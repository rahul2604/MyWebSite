import { useEffect, useState } from 'react';
import RunwayLoader from '@/components/ui/runway-loader';
import { isReducedMotion } from '@/lib/motion';
import { markIntroDone, trackReady, whenReady } from '@/lib/readiness';

const SEEN_KEY = 'rm-runway-seen';

/**
 * Decides once, at first render, whether this visit opens with the runway takeoff:
 * - only when the visitor lands on the home page (deep links to #pmp, #coaching… skip it),
 * - only once per browser tab session (a refresh or coming back from another view doesn't replay it),
 * - never with prefers-reduced-motion.
 */
function shouldPlay(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash;
  const onHome = !/^#(pmp|coaching|admin|support)/.test(hash);
  if (!onHome || /^\/admin\/?$/.test(window.location.pathname)) return false;
  if (isReducedMotion()) return false;
  try {
    if (window.sessionStorage.getItem(SEEN_KEY)) return false;
  } catch {
    /* storage blocked: play it */
  }
  return true;
}

export function SiteIntro() {
  const [active, setActive] = useState(shouldPlay);
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!active) {
      markIntroDone();
      return;
    }
    const root = document.documentElement;
    root.classList.add('rm-intro-lock');
    if (document.fonts?.ready) trackReady(document.fonts.ready);
    let alive = true;
    // Give the hero a moment to register its own work before waiting on it.
    const t = window.setTimeout(() => whenReady().then(() => alive && setReady(true)), 50);
    return () => {
      alive = false;
      window.clearTimeout(t);
      root.classList.remove('rm-intro-lock');
    };
  }, [active]);

  if (!active) return null;

  const finish = () => {
    if (leaving) return;
    try {
      window.sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      /* ignore */
    }
    setLeaving(true);
    document.documentElement.classList.remove('rm-intro-lock');
    markIntroDone();
    window.setTimeout(() => setActive(false), 700);
  };

  return (
    <div className={leaving ? 'av-intro is-leaving' : 'av-intro'}>
      <RunwayLoader ready={ready} onComplete={finish} theme="dark" title="Rahul Mehra" />
      <button type="button" className="av-intro-skip" onClick={finish}>
        Skip intro
      </button>
    </div>
  );
}
