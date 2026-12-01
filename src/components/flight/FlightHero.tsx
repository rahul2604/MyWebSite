import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChevronDown } from 'lucide-react';
import peaks from '@/assets/v2/window-peaks.webp';
import sky from '@/assets/v2/sky-cirrus.webp';
import skySmall from '@/assets/v2/sky-cirrus-sm.webp';
import { ABOUT_PARAGRAPHS, FOCUS_AREAS } from '@/content/profile';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { INTRO_DONE_EVENT, isIntroDone, preloadImage, trackReady } from '@/lib/readiness';
import type { JetScene } from '@/three/jetScene';

gsap.registerPlugin(ScrollTrigger);

/* Everything below is from the original site (src/content/profile.ts, Version A). */
const STATEMENT = ['At Air India I work on', 'revenue strategy, pricing', 'and commercial products', 'that help airlines grow'];
const FEATURES = [
  ...FOCUS_AREAS.map((f) => ({ title: f.title, body: f.body })),
  { title: 'Beyond work', body: 'Helping professionals prepare for strategy interviews and the PMP® certification. And music, on guitar and piano.' },
];
const SPECS = [
  { k: 'Experience', v: '7+ years' },
  { k: 'Post-MBA', v: '4+ years' },
  { k: 'MBA', v: 'MDI × ESCP' },
  { k: 'B.Tech', v: 'NIT Surat' },
  { k: 'Certified', v: 'PMP®' },
];

/**
 * Chapter 1. One pinned scene, one scrubbed GSAP timeline (the Privjet principle):
 * cabin window → fly through the glass into open sky → the statement → the midnight airliner climbs
 * through the frame with Rahul's "spec sheet" → it leaves the top of the screen and the sky turns to night.
 */
export function FlightHero() {
  const motion = useMotionPreference();
  const rootRef = useRef<HTMLElement>(null);
  const jetCanvas = useRef<HTMLCanvasElement>(null);
  const jetRef = useRef<JetScene | null>(null);
  const flight = useRef({ p: 0 });
  const [glFailed, setGlFailed] = useState(false);

  // 3D jet in its own lazy chunk; the runway loader waits for it (and for the window photo).
  useEffect(() => {
    const canvas = jetCanvas.current;
    if (!canvas) return;
    trackReady(preloadImage(peaks));
    let disposed = false;
    let raf = 0;
    let visible = true;
    const work = import('@/three/jetScene')
      .then(({ createJetScene }) => {
        if (disposed) return;
        const mobile = window.matchMedia('(max-width: 767px)').matches;
        const jet = createJetScene(canvas, { dpr: mobile ? 1.5 : 2 });
        jetRef.current = jet;
        const size = () => jet.resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
        size();
        window.addEventListener('resize', size);
        jet.setFlight(motion === 'reduced' ? 0.5 : flight.current.p);
        const loop = (t: number) => {
          raf = requestAnimationFrame(loop);
          if (!visible) return;
          // Only draw while the jet is (or is about to be) on screen.
          const p = motion === 'reduced' ? 0.5 : flight.current.p;
          if (p <= 0.001 || p >= 0.999) return;
          jet.setFlight(p);
          jet.render(t);
        };
        raf = requestAnimationFrame(loop);
        if (motion === 'reduced') jet.render(0);
        return () => window.removeEventListener('resize', size);
      })
      .catch(() => setGlFailed(true));
    trackReady(work);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: '200px' });
    if (rootRef.current) io.observe(rootRef.current);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      work.then((off) => typeof off === 'function' && off());
      jetRef.current?.dispose();
      jetRef.current = null;
    };
  }, [motion]);

  // Opening move after the runway intro: the window shade lifts, the titles rise.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ctx = gsap.context(() => {}, root);
    const play = () =>
      ctx.add(() => {
        if (motion === 'reduced') {
          gsap.set('[data-fh-shade]', { yPercent: -100 });
          return;
        }
        gsap
          .timeline({ defaults: { ease: 'power3.out' } })
          .fromTo('[data-fh-window]', { scale: 0.92, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.6, ease: 'power2.out' }, 0)
          .fromTo('[data-fh-shade]', { yPercent: 0 }, { yPercent: -100, duration: 1.6, ease: 'power2.inOut' }, 0.3)
          .fromTo('[data-fh-line]', { yPercent: 105 }, { yPercent: 0, duration: 1.2, stagger: 0.08 }, 0.45)
          .fromTo('[data-fh-fade]', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1, stagger: 0.08 }, 1.0);
      });
    if (isIntroDone()) play();
    else window.addEventListener(INTRO_DONE_EVENT, play, { once: true });
    return () => {
      window.removeEventListener(INTRO_DONE_EVENT, play);
      ctx.revert();
    };
  }, [motion]);

  // The scroll story.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || motion === 'reduced') return;
    const mm = gsap.matchMedia();
    mm.add({ mobile: '(max-width: 767px)', desktop: '(min-width: 768px)' }, (c) => {
      const mobile = Boolean(c.conditions?.mobile);
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: root,
          start: 'top top',
          end: () => `+=${window.innerHeight * (mobile ? 6 : 7)}`,
          scrub: 0.9,
          pin: '[data-fh-stage]',
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
      // 0–2: through the window.
      tl.to('[data-fh-cabin]', { scale: mobile ? 9 : 7.5, ease: 'power2.in', duration: 2 }, 0)
        .to('[data-fh-glassimg]', { scale: 1.35, ease: 'power1.in', duration: 2 }, 0)
        .to('[data-fh-left]', { xPercent: -70, opacity: 0, ease: 'power2.in', duration: 1.3 }, 0)
        .to('[data-fh-right]', { xPercent: 70, opacity: 0, ease: 'power2.in', duration: 1.3 }, 0)
        .to('[data-fh-hint]', { opacity: 0, duration: 0.4 }, 0)
        .fromTo('[data-fh-sky]', { opacity: 0, scale: 1.25 }, { opacity: 1, scale: 1, ease: 'power2.out', duration: 1.1 }, 1.1)
        .to('[data-fh-cabin]', { opacity: 0, duration: 0.5 }, 1.6)
        // 2–5.6: the statement and the four areas.
        .fromTo(
          '[data-fh-st]',
          { opacity: 0, yPercent: 60, letterSpacing: mobile ? '0.3em' : '0.5em' },
          { opacity: 1, yPercent: 0, letterSpacing: mobile ? '0.12em' : '0.2em', ease: 'power3.out', duration: 1.2, stagger: 0.18 },
          2,
        )
        .fromTo('[data-fh-feat]', { opacity: 0, y: 40 }, { opacity: 1, y: 0, ease: 'power3.out', duration: 0.9, stagger: 0.14 }, 3.3)
        .to('[data-fh-statement]', { yPercent: -18, opacity: 0, ease: 'power2.in', duration: 0.8 }, 5.2)
        // 6–10: the airliner climbs through with the profile sheet.
        .to(flight.current, { p: 0.4, ease: 'power1.out', duration: 1.4 }, 5.8)
        .fromTo('[data-fh-spec-l] [data-fh-sl]', { opacity: 0, x: -40 }, { opacity: 1, x: 0, ease: 'power3.out', duration: 0.8, stagger: 0.08 }, 6.5)
        .fromTo('[data-fh-spec-r] [data-fh-sl]', { opacity: 0, x: 40 }, { opacity: 1, x: 0, ease: 'power3.out', duration: 0.8, stagger: 0.08 }, 6.6)
        .to(flight.current, { p: 0.7, duration: 2 }, 7.2)
        .to('[data-fh-spec-l], [data-fh-spec-r]', { opacity: 0, y: -30, ease: 'power2.in', duration: 0.7 }, 9)
        .to(flight.current, { p: 1, ease: 'power2.in', duration: 1.4 }, 9.2)
        // The sky turns to night, handing over to the black chapters below.
        .to('[data-fh-night]', { opacity: 1, duration: 1 }, 9.8);
      return () => {
        flight.current.p = 0;
      };
    });
    return () => mm.revert();
  }, [motion]);

  const reduced = motion === 'reduced';

  return (
    <section ref={rootRef} id="journey" className={reduced ? 'fh is-static' : 'fh'} aria-label="Rahul Mehra — introduction" data-dark-scene="theme">
      <div className="fh-stage" data-fh-stage style={reduced ? { backgroundImage: `url(${sky})` } : undefined}>
        <div className="fh-sky" data-fh-sky aria-hidden="true">
          <img src={sky} srcSet={`${skySmall} 1000w, ${sky} 2200w`} sizes="100vw" alt="" decoding="async" />
        </div>

        <div className="fh-scene fh-scene-cabin">
        <div className="fh-cabin" data-fh-cabin aria-hidden="true">
          <div className="fh-window" data-fh-window>
            <div className="fh-bezel">
              <div className="fh-recess">
                <div className="fh-glass">
                  <img data-fh-glassimg src={peaks} alt="" decoding="async" />
                  <span className="fh-reflect" />
                  <span className="fh-shade" data-fh-shade>
                    <span className="fh-shade-grip" />
                  </span>
                </div>
              </div>
            </div>
            <span className="fh-sill" />
          </div>
        </div>

        <div className="fh-copy fh-left" data-fh-left>
          <h1 className="fh-title">
            <span className="fh-mask">
              <span data-fh-line>Rahul</span>
            </span>
            <span className="fh-mask">
              <span data-fh-line>Mehra</span>
            </span>
          </h1>
          <p className="fh-sub" data-fh-fade>
            Revenue strategy · Aviation · Project management
          </p>
          <p className="fh-lede" data-fh-fade>
            Product Owner at Air India, focusing on revenue strategy, pricing and commercial products that help airlines grow revenue.
          </p>
        </div>

        <div className="fh-copy fh-right" data-fh-right>
          <p className="fh-title fh-title-r" aria-hidden="true">
            <span className="fh-mask">
              <span data-fh-line>Strategy in</span>
            </span>
            <span className="fh-mask">
              <span data-fh-line>motion</span>
            </span>
          </p>
          <p className="fh-hint" data-fh-fade data-fh-hint>
            Scroll down to start the journey
            <ChevronDown size={30} strokeWidth={1} aria-hidden="true" />
          </p>
        </div>

        </div>

        <div className="fh-scene fh-scene-statement">
        <div className="fh-statement" data-fh-statement>
          <h2 className="fh-st-text">
            {STATEMENT.map((l) => (
              <span key={l} data-fh-st>
                {l}
              </span>
            ))}
          </h2>
          <div className="fh-features">
            {FEATURES.map((f) => (
              <div key={f.title} className="fh-feat" data-fh-feat>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </div>
            ))}
          </div>
        </div>

        </div>

        <div className="fh-scene fh-scene-jet">
        <canvas ref={jetCanvas} className={glFailed ? 'fh-jet is-hidden' : 'fh-jet'} aria-hidden="true" />
        <div className="fh-spec fh-spec-l" data-fh-spec-l>
          <p className="fh-spec-title" data-fh-sl>
            Revenue
          </p>
          <p className="fh-spec-sub" data-fh-sl>
            Management
          </p>
          <span className="fh-rule" data-fh-sl />
          <dl className="fh-specs">
            {SPECS.map((s) => (
              <div key={s.k} data-fh-sl>
                <dt>{s.k}</dt>
                <dd>{s.v}</dd>
              </div>
            ))}
            <div data-fh-sl className="fh-specs-note">
              <dt>Profile</dt>
            </div>
          </dl>
        </div>
        <div className="fh-spec fh-spec-r" data-fh-spec-r>
          <p className="fh-spec-head" data-fh-sl>
            Optimising
            <br />
            revenue
          </p>
          <p className="fh-spec-kicker" data-fh-sl>
            Air India · Product Owner
          </p>
          <p className="fh-spec-body" data-fh-sl>
            {ABOUT_PARAGRAPHS[1]}
          </p>
        </div>

        </div>

        <div className="fh-night" data-fh-night aria-hidden="true" />
      </div>
    </section>
  );
}
