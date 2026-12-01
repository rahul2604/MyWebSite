import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight } from 'lucide-react';
import planeTopUp from '@/assets/aircraft/top-up.webp';
import { HERO_INTRO, NAME, ROLES, STATS } from '@/content/profile';
import { STILLS, still } from '@/content/destinations';
import { BOOKING_URL } from '@/data';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { INTRO_DONE_EVENT, isIntroDone, preloadImage, trackReady } from '@/lib/readiness';
import type { HeroScene } from '@/three/heroScene';

gsap.registerPlugin(ScrollTrigger);

const WINDOW_VIEW = still(STILLS.wingOverClouds, 1600);
const WINDOW_VIEW_SET = [900, 1600, 2400].map((w) => `${still(STILLS.wingOverClouds, w)} ${w}w`).join(', ');

/**
 * Chapter 1 — "Boarding". A cabin wall with one window; scrolling flies the camera through the
 * window into open sky, where the airliner rises into frame and then climbs away into dusk.
 * The section is pinned while a single scrubbed GSAP timeline plays (the same idea as the reference:
 * one long timeline mapped to scroll, every layer keyed on it).
 */
export function CinematicHero() {
  const motion = useMotionPreference();
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<HeroScene | null>(null);
  const [glFailed, setGlFailed] = useState(false);

  // Load the 3D scene (its own chunk). The runway loader waits for this.
  useEffect(() => {
    if (motion === 'reduced') return;
    let disposed = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    trackReady(preloadImage(WINDOW_VIEW));
    const work = import('@/three/heroScene').then(({ createHeroScene }) => {
      if (disposed) return;
      try {
        sceneRef.current = createHeroScene(canvas, { mobile: window.matchMedia('(max-width: 767px)').matches });
        sceneRef.current.setProgress(0);
      } catch {
        setGlFailed(true);
      }
    });
    trackReady(work.catch(() => setGlFailed(true)));
    const onResize = () => sceneRef.current?.resize();
    window.addEventListener('resize', onResize);
    return () => {
      disposed = true;
      window.removeEventListener('resize', onResize);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [motion]);

  // Opening move after the runway intro: the shade lifts and the title settles.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ctx = gsap.context(() => {});
    const play = () =>
      ctx.add(() => {
        if (motion === 'reduced') {
          gsap.set('[data-hero-shade]', { yPercent: -92 });
          return;
        }
        gsap
          .timeline({ defaults: { ease: 'power3.out' } })
          .fromTo('[data-hero-wall]', { scale: 1.08 }, { scale: 1, duration: 1.8, ease: 'power2.out' }, 0)
          .fromTo('[data-hero-shade]', { yPercent: 0 }, { yPercent: -92, duration: 1.5, ease: 'power2.inOut' }, 0.25)
          .fromTo('[data-hero-line]', { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, stagger: 0.09 }, 0.35)
          .fromTo('[data-hero-fade]', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.08 }, 0.9);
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
    mm.add({ mobile: '(max-width: 767px)', desktop: '(min-width: 768px)' }, (context) => {
      const mobile = Boolean(context.conditions?.mobile);
      const state = { p: 0 };
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: root,
          start: 'top top',
          end: mobile ? '+=320%' : '+=440%',
          scrub: 1.1,
          pin: '[data-hero-pin]',
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onToggle: (self) => (self.isActive ? sceneRef.current?.start() : sceneRef.current?.stop()),
          onEnter: () => sceneRef.current?.start(),
        },
      });
      // A shared 0–10 clock: positions below are in "story seconds".
      tl.to(state, { p: 1, duration: 10, onUpdate: () => sceneRef.current?.setProgress(state.p) }, 0)
        // Through the window.
        .to('[data-hero-wall]', { scale: mobile ? 7 : 9, duration: 3.6, ease: 'power2.in' }, 0)
        .to('[data-hero-view]', { scale: 1, duration: 3.6, ease: 'power1.in' }, 0)
        .to('[data-hero-wall]', { opacity: 0, duration: 0.6 }, 3.1)
        .to('[data-hero-left]', { xPercent: -60, opacity: 0, duration: 2.2, ease: 'power2.in' }, 0)
        .to('[data-hero-right]', { xPercent: 60, opacity: 0, duration: 2.2, ease: 'power2.in' }, 0)
        .to('[data-hero-scrollcue]', { opacity: 0, duration: 0.6 }, 0)
        .to('[data-hero-view]', { opacity: 0, duration: 1.2 }, 3.3)
        // The manifesto (the original hero introduction).
        .fromTo('[data-hero-manifesto]', { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power2.out' }, 3.5)
        .to('[data-hero-manifesto]', { opacity: 0, y: -90, duration: 0.9, ease: 'power2.in' }, 5.1)
        // The aircraft rises into frame (WebGL, driven by state.p) with the credentials around it.
        .fromTo('[data-hero-plane-img]', { yPercent: 140, rotate: -8 }, { yPercent: 0, rotate: 0, duration: 2.6, ease: 'power2.out' }, 5.0)
        .fromTo('[data-hero-spec]', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.25, ease: 'power2.out' }, 6.3)
        .fromTo('[data-hero-roles]', { opacity: 0, letterSpacing: '0.6em' }, { opacity: 1, letterSpacing: '0.32em', duration: 1.4, ease: 'power2.out' }, 6.6)
        .to('[data-hero-spec], [data-hero-roles]', { opacity: 0, y: -30, duration: 0.9, ease: 'power2.in' }, 8.6)
        .to('[data-hero-plane-img]', { yPercent: -260, scale: 0.7, duration: 1.4, ease: 'power2.in' }, 8.6)
        .fromTo('[data-hero-dusk]', { opacity: 0 }, { opacity: 1, duration: 1.2 }, 8.8);
      return () => {
        sceneRef.current?.stop();
      };
    });
    return () => mm.revert();
  }, [motion]);

  // Pause the 3D scene when the tab is hidden.
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) sceneRef.current?.stop();
      else if (rootRef.current && rootRef.current.getBoundingClientRect().bottom > 0) sceneRef.current?.start();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const reduced = motion === 'reduced';
  const useImagePlane = reduced || glFailed;

  return (
    <section ref={rootRef} id="boarding" className={reduced ? "av-hero is-static" : "av-hero"} aria-label="Introduction" data-dark-scene>
      <div className="av-hero-pin" data-hero-pin>
        {/* Outside: 3D sky and aircraft (or a still fallback). */}
        <div className="av-hero-sky" aria-hidden="true">
          {!reduced && <canvas ref={canvasRef} className={glFailed ? 'av-hero-gl is-hidden' : 'av-hero-gl'} />}
          {useImagePlane && !reduced && (
            <img className="av-hero-plane-img" data-hero-plane-img src={planeTopUp} alt="" width={966} height={1017} />
          )}
        </div>

        {/* The view through the window. */}
        <div className="av-hero-view" data-hero-view aria-hidden="true">
          <img src={WINDOW_VIEW} srcSet={WINDOW_VIEW_SET} sizes="100vw" alt="" {...{ fetchpriority: "high" }} />
        </div>

        {/* Cabin wall with the window cut out. */}
        <div className="av-hero-wall" data-hero-wall aria-hidden="true">
          <CabinWall />
        </div>

        <div className="av-hero-dusk" data-hero-dusk aria-hidden="true" />

        {/* Opening titles */}
        <div className="av-hero-titles">
          <div className="av-hero-left" data-hero-left>
            <p className="av-kicker" data-hero-fade>
              Now boarding · Seat 12A
            </p>
            <h1 className="av-hero-name">
              {NAME.split(' ').map((word) => (
                <span key={word} className="av-mask">
                  <span data-hero-line>{word}</span>
                </span>
              ))}
            </h1>
            <p className="av-hero-sub" data-hero-fade>
              Product Owner, Revenue Management
              <br />
              at Air India
            </p>
          </div>
          <div className="av-hero-right" data-hero-right>
            <p className="av-hero-tagline">
              {ROLES.map((r, i) => (
                <span key={r} className="av-mask">
                  <span data-hero-line>
                    {i === 1 ? <em>{r}</em> : r}
                  </span>
                </span>
              ))}
            </p>
            <a className="av-btn av-btn-light" href={BOOKING_URL} data-hero-fade>
              Schedule Appointment <ArrowRight size={18} aria-hidden="true" />
            </a>
          </div>
          <a className="av-hero-scrollcue" href="#about" data-hero-scrollcue data-hero-fade>
            <span>Scroll to take off</span>
            <ArrowDown size={16} aria-hidden="true" />
          </a>
        </div>

        {/* Manifesto: the original hero introduction, unchanged. */}
        <div className="av-hero-manifesto" data-hero-manifesto>
          <p>{HERO_INTRO}</p>
        </div>

        {/* Credentials around the aircraft */}
        <div className="av-hero-specs">
          {STATS.map((s, i) => (
            <div key={s.title} className={`av-spec av-spec-${i + 1}`} data-hero-spec>
              <span className="av-spec-rule" aria-hidden="true" />
              <span className="av-spec-title">{s.title}</span>
              <span className="av-spec-sub">{s.sub}</span>
            </div>
          ))}
          <p className="av-hero-roles" data-hero-roles>
            {ROLES.join(' · ')}
          </p>
        </div>
      </div>

      {reduced && <StaticFlight />}
    </section>
  );
}

/** Reduced-motion version of the story: the same content, laid out without scroll animation. */
function StaticFlight() {
  return (
    <div className="av-hero-static">
      <img className="av-hero-static-plane" src={planeTopUp} alt="" width={966} height={1017} />
      <p className="av-hero-static-intro">{HERO_INTRO}</p>
      <ul className="av-hero-static-stats">
        {STATS.map((s) => (
          <li key={s.title}>
            <span className="av-spec-title">{s.title}</span>
            <span className="av-spec-sub">{s.sub}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The cabin side wall in SVG: a moulded panel with one window, bezel and a pull-down shade. */
function CabinWall() {
  // viewBox 1600×1000, window centred at (800, 470).
  const win = { x: 655, y: 268, w: 290, h: 404, rx: 128, ry: 140 };
  const roundedRect = (x: number, y: number, w: number, h: number, rx: number, ry: number) =>
    `M${x + rx},${y} H${x + w - rx} A${rx},${ry} 0 0 1 ${x + w},${y + ry} V${y + h - ry} A${rx},${ry} 0 0 1 ${x + w - rx},${y + h} H${x + rx} A${rx},${ry} 0 0 1 ${x},${y + h - ry} V${y + ry} A${rx},${ry} 0 0 1 ${x + rx},${y} Z`;
  const outer = roundedRect(win.x - 46, win.y - 50, win.w + 92, win.h + 100, win.rx + 40, win.ry + 44);
  const reveal = roundedRect(win.x - 16, win.y - 18, win.w + 32, win.h + 36, win.rx + 14, win.ry + 16);
  const hole = roundedRect(win.x, win.y, win.w, win.h, win.rx, win.ry);
  return (
    <svg className="av-wall-svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" role="presentation">
      <defs>
        <radialGradient id="wallLight" cx="50%" cy="38%" r="75%">
          <stop offset="0%" stopColor="var(--wall-hi)" />
          <stop offset="55%" stopColor="var(--wall-mid)" />
          <stop offset="100%" stopColor="var(--wall-lo)" />
        </radialGradient>
        <linearGradient id="bezel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--bezel-hi)" />
          <stop offset="100%" stopColor="var(--bezel-lo)" />
        </linearGradient>
        <linearGradient id="revealGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0d0e11" />
          <stop offset="100%" stopColor="#2b2d33" />
        </linearGradient>
        <linearGradient id="shadeGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--shade-hi)" />
          <stop offset="100%" stopColor="var(--shade-lo)" />
        </linearGradient>
        <clipPath id="holeClip">
          <path d={hole} />
        </clipPath>
      </defs>
      {/* Wall with the window opening (even-odd fill leaves the hole transparent). */}
      <path fillRule="evenodd" fill="url(#wallLight)" d={`M-400,-400 H2000 V1400 H-400 Z ${hole}`} />
      {/* Panel seams and a gold trim line, as in a premium cabin */}
      <path d="M0,890 H1600" stroke="var(--wall-seam)" strokeWidth="2" />
      <path d="M0,902 H1600" stroke="var(--gold)" strokeOpacity="0.45" strokeWidth="1.2" />
      <path d="M0,96 C500,70 1100,70 1600,96" stroke="var(--wall-seam)" strokeWidth="2" fill="none" />
      {/* Bezel and reveal */}
      <path fillRule="evenodd" fill="url(#bezel)" d={`${outer} ${reveal}`} />
      <path fillRule="evenodd" fill="url(#revealGrad)" d={`${reveal} ${hole}`} />
      <path d={outer} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="2" />
      {/* Shade (animated up by the intro) */}
      <g clipPath="url(#holeClip)">
        <g data-hero-shade className="av-wall-shade">
          <rect x={win.x} y={win.y} width={win.w} height={win.h} fill="url(#shadeGrad)" />
          <rect x={win.x} y={win.y + win.h - 26} width={win.w} height={26} fill="var(--shade-lo)" />
          <rect x={800 - 34} y={win.y + win.h - 16} width={68} height={7} rx={3.5} fill="rgba(0,0,0,0.25)" />
        </g>
      </g>
      {/* Glass glare */}
      <path d={hole} fill="url(#glare)" opacity="0.5" />
      <defs>
        <linearGradient id="glare" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="rgba(255,255,255,0.18)" />
          <stop offset="40%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
      </defs>
    </svg>
  );
}
