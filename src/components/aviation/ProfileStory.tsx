import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import portraitCutout from '@/assets/portrait-light.webp';
import { InstagramIcon, LinkedInIcon } from '@/components/Icons';
import { ABOUT_HEADLINE, ABOUT_PARAGRAPHS, FACTS, NAME } from '@/content/profile';
import { STILLS, still } from '@/content/destinations';
import { INSTAGRAM_URL, LINKEDIN_URL } from '@/data';
import { useMotionPreference } from '@/hooks/useMotionPreference';

gsap.registerPlugin(ScrollTrigger);

/**
 * Chapter 1 — Profile. The original About content, word for word, with the portrait framed in a
 * cabin-window arch over a dusk apron, and the facts presented as a boarding pass.
 */
export function ProfileStory({ withPass = true }: { withPass?: boolean } = {}) {
  const motion = useMotionPreference();
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || motion === 'reduced') return;
    const ctx = gsap.context(() => {
      // Parallax: the backdrop drifts slower than the portrait.
      gsap.fromTo('[data-profile-bg]', { yPercent: -8, scale: 1.12 }, {
        yPercent: 8,
        scale: 1.02,
        ease: 'none',
        scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom top', scrub: true },
      });
      gsap.fromTo('[data-profile-portrait]', { yPercent: 6 }, {
        yPercent: -4,
        ease: 'none',
        scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom top', scrub: true },
      });
      // Reveal copy and the boarding pass as they arrive.
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 36,
          duration: 1,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
        });
      });
      if (withPass) gsap.from('[data-pass]', {
        opacity: 0,
        y: 60,
        rotate: -1.5,
        duration: 1.2,
        ease: 'power3.out',
        scrollTrigger: { trigger: '[data-pass]', start: 'top 85%', once: true },
      });
    }, root);
    return () => ctx.revert();
  }, [motion, withPass]);

  return (
    <section ref={rootRef} id="about" className="av-section av-profile" aria-labelledby="about-title">
      <div className="av-container av-profile-grid">
        <div className="av-profile-visual">
          <div className="av-arch">
            <img
              className="av-arch-bg"
              data-profile-bg
              src={still(STILLS.airportDusk, 1200, 1500)}
              alt=""
              loading="lazy"
              decoding="async"
            />
            <span className="av-arch-glow" aria-hidden="true" />
            <img
              className="av-arch-portrait"
              data-profile-portrait
              src={portraitCutout}
              alt="Portrait of Rahul Mehra in a navy blazer and white shirt"
              width={880}
              height={893}
              loading="lazy"
              decoding="async"
            />
          </div>
          <p className="av-arch-caption" aria-hidden="true">
            <span>RM2604</span> · {NAME}
          </p>
        </div>

        <div className="av-profile-copy">
          <p className="av-eyebrow" data-reveal>
            <span>01</span> About me
          </p>
          <h2 id="about-title" className="av-h2" data-reveal>
            {ABOUT_HEADLINE.split('. ').map((part, i, all) => (
              <span key={part} className={i === 1 ? 'av-h2-em' : undefined}>
                {part}
                {i < all.length - 1 ? '. ' : ''}
              </span>
            ))}
          </h2>
          {ABOUT_PARAGRAPHS.map((p, i) => (
            <p key={i} className={i === 0 ? 'av-lede' : 'av-body'} data-reveal>
              {p}
            </p>
          ))}
          <div className="av-actions" data-reveal>
            <a className="av-btn av-btn-ghost" href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
              <LinkedInIcon size={18} />
              Connect on LinkedIn
            </a>
            <a className="av-btn av-btn-ghost" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
              <InstagramIcon size={19} />
              Follow on Instagram
            </a>
          </div>
        </div>
      </div>

      {/* Facts as a boarding pass (the v2 home page shows it as its own chapter, flight/BoardingPass). */}
      {withPass && <div className="av-container">
        <article className="av-pass" data-pass aria-label="Profile summary">
          <div className="av-pass-main">
            <header className="av-pass-head">
              <span className="av-pass-brand">
                <span className="av-pass-mark" aria-hidden="true" />
                Boarding pass
              </span>
              <span className="av-pass-flight">RM 2604 · Seat 12A</span>
            </header>
            <p className="av-pass-name">
              <span>Passenger</span>
              {NAME.toUpperCase()}
            </p>
            <dl className="av-pass-facts">
              {FACTS.map((f) => (
                <div key={f.label}>
                  <dt>{f.label}</dt>
                  {f.values.map((v) => (
                    <dd key={v}>{v}</dd>
                  ))}
                </div>
              ))}
            </dl>
          </div>
          <div className="av-pass-stub" aria-hidden="true">
            <span className="av-pass-stub-label">Gate</span>
            <span className="av-pass-stub-value">#about</span>
            <span className="av-barcode" />
          </div>
        </article>
      </div>}
    </section>
  );
}
