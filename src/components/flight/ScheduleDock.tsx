import { useEffect, useState } from 'react';
import { BOOKING_URL } from '@/data';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { setMotionChoice } from '@/lib/motion';
import { INTRO_DONE_EVENT, isIntroDone } from '@/lib/readiness';

/**
 * The pill that stays at the bottom centre of the home page through every chapter (as in the
 * reference). It opens the site's own booking page. It steps aside over the contact chapter,
 * which has its own call to action.
 */
export function ScheduleDock() {
  const [shown, setShown] = useState(isIntroDone);
  const [atContact, setAtContact] = useState(false);

  useEffect(() => {
    if (shown) return;
    // The intro may already have finished (or been skipped) before this effect ran.
    if (isIntroDone()) {
      setShown(true);
      return;
    }
    const on = () => setShown(true);
    window.addEventListener(INTRO_DONE_EVENT, on, { once: true });
    return () => window.removeEventListener(INTRO_DONE_EVENT, on);
  }, [shown]);

  useEffect(() => {
    const el = document.getElementById('contact');
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setAtContact(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <a className={shown && !atContact ? 'v2-dock is-shown' : 'v2-dock'} href={BOOKING_URL} tabIndex={shown && !atContact ? 0 : -1}>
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
