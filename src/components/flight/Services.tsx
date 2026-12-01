import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, GraduationCap, MessagesSquare, PhoneCall } from 'lucide-react';
import { BOOKING_URL } from '@/data';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { useCourseLaunched } from '@/pmp/useCourseLaunched';

gsap.registerPlugin(ScrollTrigger);

/* The course's own published figures (src/pmp/AuthPage.tsx). */
const COURSE = [
  { v: 18, label: 'modules' },
  { v: 69, label: 'lessons' },
  { v: 511, label: 'practice questions' },
];
const HOURS = 32;

/** Pointer-tracked light on a neon card (CSS reads --mx / --my). */
function track(e: PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
  e.currentTarget.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
}

/**
 * Services — two neon cards in the reference's "Linear" style (dark glass, a coloured rim of light,
 * a glowing emblem), then a separate appointment card with a call emblem. The copy and Coming Soon
 * behaviour are those of the original homepage cards (components/Services.tsx on main).
 */
export function Services() {
  const motion = useMotionPreference();
  const launched = useCourseLaunched();
  const rootRef = useRef<HTMLElement>(null);
  const [hours, setHours] = useState(motion === 'reduced' ? HOURS : 0);
  const [counts, setCounts] = useState(() => COURSE.map((c) => (motion === 'reduced' ? c.v : 0)));

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ctx = gsap.context(() => {
      const counter = { h: 0, k: 0 };
      const run = () =>
        gsap.to(counter, {
          h: HOURS,
          k: 1,
          duration: motion === 'reduced' ? 0 : 2.2,
          ease: 'power3.out',
          onUpdate: () => {
            setHours(Math.round(counter.h));
            setCounts(COURSE.map((c) => Math.round(c.v * counter.k)));
          },
        });
      ScrollTrigger.create({ trigger: '[data-sv-learn]', start: 'top 80%', once: true, onEnter: run });
      if (motion === 'reduced') return;
      gsap.fromTo(
        '[data-sv-reveal]',
        { opacity: 0, y: 60, rotateX: 12 },
        { opacity: 1, y: 0, rotateX: 0, duration: 1.1, ease: 'power3.out', stagger: 0.14, scrollTrigger: { trigger: root, start: 'top 70%' } },
      );
      gsap.fromTo('[data-sv-call]', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '[data-sv-call]', start: 'top 88%' } });
    }, root);
    return () => ctx.revert();
  }, [motion]);

  const ring = 2 * Math.PI * 52;

  return (
    <section ref={rootRef} id="services" className="sv" aria-labelledby="services-title">
      <div className="sv-wrap">
        <header className="sv-head">
          <p className="v2-eyebrow">Services</p>
          <h2 id="services-title" className="sv-title">
            How I can help
          </h2>
        </header>

        <div className="sv-grid">
          {/* Card 1 — the PMP learning path, by its hours. */}
          <article className="neon neon-gold" data-sv-reveal data-sv-learn onPointerMove={track} aria-labelledby="sv-pmp">
            <span className="neon-rim" aria-hidden="true" />
            <span className="neon-grid" aria-hidden="true" />
            <div className="neon-top">
              <span className="neon-code">RM 01</span>
              <span className={launched ? 'neon-status is-live' : 'neon-status'}>{launched ? 'Boarding' : 'Coming soon'}</span>
            </div>
            <div className="neon-emblem sv-ring" aria-hidden="true">
              <svg viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="52" className="sv-ring-track" />
                <circle cx="60" cy="60" r="52" className="sv-ring-fill" style={{ strokeDasharray: ring, strokeDashoffset: ring * (1 - hours / HOURS) }} />
              </svg>
              <span className="sv-ring-num">
                {hours}
                <small>h</small>
              </span>
              <GraduationCap className="sv-ring-icon" size={18} />
            </div>
            <p className="neon-kicker">Learning hours</p>
            <h3 id="sv-pmp" className="neon-title">
              PMP® Learning Path
            </h3>
            <p className="neon-text">
              {launched
                ? 'A structured, module-by-module learning experience for professionals preparing for the Project Management Professional (PMP®) certification.'
                : 'A structured, comprehensive learning experience designed to help professionals prepare for the Project Management Professional (PMP®) certification.'}
            </p>
            <dl className="sv-stats">
              {COURSE.map((c, i) => (
                <div key={c.label}>
                  <dt>{c.label}</dt>
                  <dd>{counts[i]}</dd>
                </div>
              ))}
            </dl>
            {launched ? (
              <a className="neon-link" href="#pmp">
                View the learning path <ArrowRight size={16} aria-hidden="true" />
              </a>
            ) : (
              <p className="neon-note">We’re building something valuable. Our comprehensive PMP learning experience will be launching soon. Stay tuned!</p>
            )}
          </article>

          {/* Card 2 — coaching, coming soon: a radar sweeping for the next departure. */}
          <article className="neon neon-red" data-sv-reveal onPointerMove={track} aria-labelledby="sv-coach">
            <span className="neon-rim" aria-hidden="true" />
            <span className="neon-grid" aria-hidden="true" />
            <div className="neon-top">
              <span className="neon-code">RM 02</span>
              <span className="neon-status">Coming soon</span>
            </div>
            <div className="neon-emblem sv-radar" aria-hidden="true">
              <span className="sv-radar-sweep" />
              <span className="sv-radar-ring" />
              <span className="sv-radar-ring sv-radar-ring-2" />
              <span className="sv-radar-blip" />
              <MessagesSquare className="sv-radar-icon" size={26} />
            </div>
            <p className="neon-kicker">Personalised 1:1 Coaching</p>
            <h3 id="sv-coach" className="neon-title">
              Coming Soon
            </h3>
            <p className="neon-text">
              One-to-one sessions tailored to your goals — from strategy and consulting case interviews, career guidance and mock interviews to
              learning Claude, exploring AI tools and applying AI effectively in your professional work.
            </p>
            <p className="neon-note">
              We’re preparing personalised one-to-one sessions to help you with career growth, interview preparation, strategy and practical
              applications of Claude and AI tools. Stay tuned!
            </p>
            <div className="sv-board" aria-hidden="true">
              {'LAUNCHING SOON'.split('').map((ch, i) => (
                <span key={i} style={{ animationDelay: `${i * 0.07}s` }}>
                  {ch === ' ' ? ' ' : ch}
                </span>
              ))}
            </div>
          </article>
        </div>

        {/* The appointment service — its own, wider card. */}
        <a className="neon neon-blue sv-call" href={BOOKING_URL} data-sv-call onPointerMove={track}>
          <span className="neon-rim" aria-hidden="true" />
          <span className="neon-grid" aria-hidden="true" />
          <span className="sv-call-emblem" aria-hidden="true">
            <span className="sv-call-wave" />
            <span className="sv-call-wave sv-call-wave-2" />
            <PhoneCall size={30} />
          </span>
          <span className="sv-call-copy">
            <span className="neon-kicker">RM 03 · Appointment</span>
            <span className="sv-call-title">Book an appointment</span>
            <span className="neon-text">Want to talk it through? Arrange a conversation with Rahul through the booking page.</span>
          </span>
          <span className="sv-call-cta">
            Schedule Appointment <ArrowRight size={18} aria-hidden="true" />
          </span>
        </a>
      </div>
    </section>
  );
}
