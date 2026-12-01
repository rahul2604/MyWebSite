import { useEffect, useState } from 'react';
import { BOOKING_URL } from '@/data';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { setMotionChoice } from '@/lib/motion';
import { INTRO_DONE_EVENT, isIntroDone } from '@/lib/readiness';

/**
 * The glass "Book a schedule" pill. It belongs to the opening scene only: it appears after the runway
 * intro and fades away as soon as the visitor scrolls into the journey (the Services appointment card,
 * the contact chapter and the footer carry the call to action from there on).
 */
export function ScheduleDock() {
  const [introDone, setIntroDone] = useState(isIntroDone);
  const [atTop, setAtTop] = useState(true);

  useEffect(() => {
    if (introDone) return;
    // The intro may already have finished (or been skipped) before this effect ran.
    if (isIntroDone()) {
      setIntroDone(true);
      return;
    }
    const on = () => setIntroDone(true);
    window.addEventListener(INTRO_DONE_EVENT, on, { once: true });
    return () => window.removeEventListener(INTRO_DONE_EVENT, on);
  }, [introDone]);

  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      setAtTop(window.scrollY < window.innerHeight * 0.28);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const shown = introDone && atTop;
  return (
    <a className={shown ? 'v2-dock is-shown' : 'v2-dock'} href={BOOKING_URL} tabIndex={shown ? 0 : -1} aria-hidden={!shown}>
      <span className="v2-dock-shine" aria-hidden="true" />
      Book a schedule
    </a>
  );
}

/** A live India Standard Time clock for the footer strip (the site's WhatsApp contact is an Indian number). */
export function LocalClock() {
  const fmt = () =>
    new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date());
  const [time, setTime] = useState(fmt);
  const motion = useMotionPreference();
  useEffect(() => {
    const t = window.setInterval(() => setTime(fmt()), 1000);
    return () => window.clearInterval(t);
  }, []);
  return (
    <div className="v2-clock" aria-label="India Standard Time">
      <span>
        <small>Rahul Mehra</small>Revenue strategy
      </span>
      <span>
        <small>Time zone</small>India
      </span>
      <span className="v2-clock-time">
        <small>IST</small>
        <time>{time}</time>
      </span>
      <button
        type="button"
        className="v2-motion"
        aria-pressed={motion === 'full'}
        onClick={() => {
          setMotionChoice(motion === 'full' ? 'reduced' : 'full');
          window.location.reload();
        }}
      >
        <small>Animations</small>
        {motion === 'full' ? 'On' : 'Off'}
      </button>
    </div>
  );
}
