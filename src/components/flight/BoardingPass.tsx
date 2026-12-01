import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FACTS, NAME } from '@/content/profile';
import { useMotionPreference } from '@/hooks/useMotionPreference';

gsap.registerPlugin(ScrollTrigger);

/**
 * Chapter 2 — the boarding pass, straight after the airliner has climbed out of the sky.
 * The screen is already night (the hero's last frame); the pass is issued from a glowing slot,
 * tips up flat, the stub tears along the perforation and is stamped. Facts are the original
 * About facts (content/profile.ts), word for word.
 */
export function BoardingPass() {
  const motion = useMotionPreference();
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ctx = gsap.context(() => {
      if (motion === 'reduced') return;
      const mobile = window.matchMedia('(max-width: 767px)').matches;
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: root,
          start: 'top top',
          end: () => `+=${window.innerHeight * (mobile ? 1.6 : 2)}`,
          scrub: 0.8,
          pin: '[data-bp-stage]',
          invalidateOnRefresh: true,
        },
      });
      tl.fromTo('[data-bp-intro]', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }, 0)
        .fromTo('[data-bp-slot]', { scaleX: 0, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.4, ease: 'power2.out' }, 0.1)
        .fromTo(
          '[data-bp-card]',
          { yPercent: 70, rotateX: 62, clipPath: 'inset(0% 0% 100% 0%)', opacity: 0.4 },
          { yPercent: 0, rotateX: 0, clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, duration: 1.4, ease: 'power2.out' },
          0.35,
        )
        .to('[data-bp-slot]', { opacity: 0, duration: 0.4 }, 1.4)
        .fromTo('[data-bp-row]', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: 'power2.out' }, 1.2)
        // Tear the stub along the perforation, then stamp it.
        .to('[data-bp-stub]', { x: mobile ? 0 : 26, y: mobile ? 22 : 0, rotate: mobile ? 1.5 : 3, duration: 0.7, ease: 'power2.inOut' }, 2.2)
        .fromTo('[data-bp-stamp]', { scale: 1.8, opacity: 0, rotate: -24 }, { scale: 1, opacity: 1, rotate: -12, duration: 0.35, ease: 'back.out(2)' }, 2.75)
        .to({}, { duration: 0.6 });
    }, root);
    return () => ctx.revert();
  }, [motion]);

  return (
    <section ref={rootRef} id="boarding" className="bp" aria-labelledby="bp-title" data-dark-scene="theme">
      <div className="bp-stage" data-bp-stage>
        <div className="bp-intro" data-bp-intro>
          <p className="v2-eyebrow">Now boarding</p>
          <h2 id="bp-title" className="bp-title">Welcome aboard</h2>
        </div>
        <div className="bp-scene">
          <span className="bp-slot" data-bp-slot aria-hidden="true" />
          <article className="av-pass bp-card" data-bp-card aria-label="Profile summary">
            <div className="av-pass-main">
              <header className="av-pass-head" data-bp-row>
                <span className="av-pass-brand">
                  <span className="av-pass-mark" aria-hidden="true" />
                  Boarding pass
                </span>
                <span className="av-pass-flight">RM 2604 · Seat 12A</span>
              </header>
              <p className="av-pass-name" data-bp-row>
                <span>Passenger</span>
                {NAME.toUpperCase()}
              </p>
              <dl className="av-pass-facts">
                {FACTS.map((f) => (
                  <div key={f.label} data-bp-row>
                    <dt>{f.label}</dt>
                    {f.values.map((v) => (
                      <dd key={v}>{v}</dd>
                    ))}
                  </div>
                ))}
              </dl>
            </div>
            <div className="av-pass-stub bp-stub" data-bp-stub aria-hidden="true">
              <span className="av-pass-stub-label">Gate</span>
              <span className="av-pass-stub-value">#about</span>
              <span className="av-barcode" />
              <span className="bp-stamp" data-bp-stamp>
                Boarded
              </span>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
