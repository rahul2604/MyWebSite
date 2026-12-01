import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';
import portrait from '@/assets/portrait-light.webp';
import study from '@/assets/v2/pmp-study.webp';
import { BOOKING_URL } from '@/data';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { useCourseLaunched } from '@/pmp/useCourseLaunched';

gsap.registerPlugin(ScrollTrigger);

/**
 * Chapter 2 — the two things Rahul offers, on black (the reference's "a better way to fly" beat).
 * The copy and the Coming Soon behaviour are exactly those of the original homepage cards
 * (components/Services.tsx on main): coaching is coming soon; the PMP card links to the course only
 * once the server reports PMP_COURSE_LAUNCHED.
 */
export function Offerings() {
  const motion = useMotionPreference();
  const launched = useCourseLaunched();
  const rootRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  const items = [
    {
      code: 'RM 01',
      kicker: 'PMP® Learning Path',
      status: launched ? 'Boarding' : 'Coming soon',
      body: launched
        ? 'A structured, module-by-module learning experience for professionals preparing for the Project Management Professional (PMP®) certification.'
        : 'A structured, comprehensive learning experience designed to help professionals prepare for the Project Management Professional (PMP®) certification.',
      note: launched ? null : 'We’re building something valuable. Our comprehensive PMP learning experience will be launching soon. Stay tuned!',
      link: launched ? { href: '#pmp', label: 'View the learning path' } : null,
      img: study,
      alt: 'Hands writing study notes at a desk',
    },
    {
      code: 'RM 02',
      kicker: 'Personalised 1:1 Coaching',
      status: 'Coming soon',
      body: 'One-to-one sessions tailored to your goals — from strategy and consulting case interviews, career guidance and mock interviews to learning Claude, exploring AI tools and applying AI effectively in your professional work.',
      note: 'We’re preparing personalised one-to-one sessions to help you with career growth, interview preparation, strategy and practical applications of Claude and AI tools. Stay tuned!',
      link: null,
      img: portrait,
      alt: 'Portrait of Rahul Mehra in a navy blazer and white shirt',
    },
  ];

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-of-line]',
        { yPercent: 105 },
        { yPercent: 0, ease: 'power3.out', duration: motion === 'reduced' ? 0 : 1.1, stagger: 0.08, scrollTrigger: { trigger: root, start: 'top 70%' } },
      );
      if (motion === 'reduced') return;
      const mm = gsap.matchMedia();
      mm.add('(min-width: 900px)', () => {
        ScrollTrigger.create({
          trigger: root,
          start: 'top top',
          end: () => `+=${window.innerHeight * 1.6}`,
          pin: '[data-of-stage]',
          onUpdate: (st) => setActive(st.progress < 0.5 ? 0 : 1),
        });
      });
    }, root);
    return () => ctx.revert();
  }, [motion]);

  return (
    <section ref={rootRef} id="services" className="of" aria-labelledby="of-title" data-dark-scene>
      <div className="of-stage" data-of-stage>
        <div className="of-copy">
          <p className="v2-eyebrow">Services</p>
          <h2 id="of-title" className="of-title">
            <span className="fh-mask">
              <span data-of-line>Two ways</span>
            </span>
            <span className="fh-mask">
              <span data-of-line>to fly</span>
            </span>
            <span className="fh-mask">
              <span data-of-line>further</span>
            </span>
          </h2>
          <ul className="of-list">
            {items.map((it, i) => (
              <li key={it.code} className={i === active ? 'of-item is-active' : 'of-item'}>
                <button type="button" className="of-item-head" aria-expanded={i === active} onClick={() => setActive(i)} onMouseEnter={() => setActive(i)}>
                  <span className="of-code">{it.code}</span>
                  <span className="of-name">{it.kicker}</span>
                  <span className={it.status === 'Boarding' ? 'of-status is-live' : 'of-status'}>{it.status}</span>
                </button>
                <div className="of-item-body">
                  <div>
                    <p>{it.body}</p>
                    {it.note && <p className="of-note">{it.note}</p>}
                    {it.link && (
                      <a className="v2-link" href={it.link.href}>
                        {it.link.label} <ArrowRight size={16} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <a className="v2-link of-cta" href={BOOKING_URL}>
            Book a schedule <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
        <div className="of-media" aria-hidden="true">
          {items.map((it, i) => (
            <figure key={it.code} className={`of-frame of-frame-${i} ${i === active ? 'is-active' : ''}`}>
              <img src={it.img} alt="" loading="lazy" decoding="async" />
            </figure>
          ))}
          <span className="of-media-label">
            {items[active].code} · {items[active].kicker}
          </span>
        </div>
      </div>
    </section>
  );
}
