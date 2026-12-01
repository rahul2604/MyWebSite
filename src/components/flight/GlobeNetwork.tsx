import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import planeTop from '@/assets/aircraft/top-up.webp';
import { AIRPORTS } from '@/content/routes';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import type { DotGlobe, GlobePlace } from '@/three/dotGlobe';

gsap.registerPlugin(ScrollTrigger);

const ap = (code: string) => {
  const a = AIRPORTS.find((x) => x.code === code)!;
  return { lat: a.lat, lng: a.lng };
};

/* Destinations the camera visits, in order. Illustrative: places, not a published network. */
const STOPS = [
  { name: 'India', city: 'New Delhi', code: 'DEL', ...ap('DEL') },
  { name: 'United Kingdom', city: 'London', code: 'LHR', ...ap('LHR') },
  { name: 'Switzerland', city: 'Zurich', code: 'ZRH', ...ap('ZRH') },
  { name: 'USA', city: 'New York', code: 'JFK', ...ap('JFK') },
  { name: 'UAE', city: 'Dubai', code: 'DXB', ...ap('DXB') },
  { name: 'Japan', city: 'Tokyo', code: 'HND', ...ap('HND') },
];

const PAIRS: [string, string][] = [
  ['DEL', 'LHR'], ['DEL', 'JFK'], ['BOM', 'LHR'], ['BOM', 'SFO'], ['DEL', 'DXB'], ['BOM', 'DXB'],
  ['DEL', 'CDG'], ['BOM', 'ZRH'], ['DEL', 'HND'], ['BOM', 'SIN'], ['BOM', 'MLE'], ['DEL', 'SYD'],
  ['LHR', 'JFK'], ['DXB', 'LHR'], ['SIN', 'SYD'], ['CDG', 'JFK'], ['HND', 'SFO'], ['DXB', 'SIN'],
];
const TRAILS: [GlobePlace, GlobePlace][] = PAIRS.map(([a, b]) => [ap(a), ap(b)]);

/* Shortest-way interpolation between longitudes. */
function lerpLng(a: number, b: number, t: number) {
  let d = b - a;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return a + d * t;
}

/**
 * Chapter 3 — the world, seen from cruise. A pinned scene: the globe turns to each destination as the
 * visitor scrolls, the name rises above it, and white trails sweep along great circles.
 */
export function GlobeNetwork() {
  const motion = useMotionPreference();
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const globeRef = useRef<DotGlobe | null>(null);
  const state = useRef({ p: 0, zoom: 0 });
  const [stop, setStop] = useState(0);
  const [failed, setFailed] = useState(false);

  // Create the globe lazily, when the chapter comes near.
  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    let raf = 0;
    let visible = false;
    let disposed = false;
    let offResize = () => {};
    const start = () => {
      import('@/three/dotGlobe')
        .then(({ createDotGlobe }) => {
          if (disposed) return;
          const mobile = window.matchMedia('(max-width: 767px)').matches;
          const globe = createDotGlobe(canvas, {
            dots: mobile ? 26000 : 52000,
            dpr: mobile ? 1.5 : 2,
            waterMaskUrl: '/textures/earth-water.webp',
            nightUrl: '/textures/earth-night.webp',
            planeUrl: planeTop,
            trails: TRAILS,
          });
          globeRef.current = globe;
          const size = () => globe.resize(canvas.clientWidth, canvas.clientHeight);
          size();
          window.addEventListener('resize', size);
          offResize = () => window.removeEventListener('resize', size);
          const loop = (t: number) => {
            raf = requestAnimationFrame(loop);
            if (!visible) return;
            const n = STOPS.length - 1;
            const f = Math.min(n, Math.max(0, state.current.p * n));
            const i = Math.min(n - 1, Math.floor(f));
            // Ease between stops so the globe settles on each destination.
            const local = f - i;
            const e = local < 0.5 ? 4 * local ** 3 : 1 - (-2 * local + 2) ** 3 / 2;
            const a = STOPS[i];
            const b = STOPS[i + 1];
            // A slow drift so the globe is never frozen, even when the visitor stops scrolling.
            const drift = motion === 'reduced' ? 0 : Math.sin(t * 0.00015) * 4;
            globe.setFocus(a.lat + (b.lat - a.lat) * e, lerpLng(a.lng, b.lng, e) + drift);
            globe.setZoom(state.current.zoom);
            globe.render(motion === 'reduced' ? 0 : t);
          };
          raf = requestAnimationFrame(loop);
        })
        .catch(() => setFailed(true));
    };
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible && !globeRef.current && !disposed) start();
      },
      { rootMargin: '600px 0px' },
    );
    io.observe(root);
    return () => {
      disposed = true;
      io.disconnect();
      cancelAnimationFrame(raf);
      offResize();
      globeRef.current?.dispose();
      globeRef.current = null;
    };
  }, [motion]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ctx = gsap.context(() => {
      if (motion === 'reduced') return;
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: root,
          start: 'top top',
          end: () => `+=${window.innerHeight * 3.6}`,
          scrub: 0.8,
          pin: '[data-gn-stage]',
          invalidateOnRefresh: true,
          onUpdate: (st) => {
            const n = STOPS.length - 1;
            const p = Math.min(1, st.progress / 0.86);
            state.current.p = p;
            setStop(Math.min(n, Math.round(p * n)));
          },
        },
      });
      tl.fromTo('[data-gn-canvas]', { scale: 0.7, opacity: 0, yPercent: 12 }, { scale: 1, opacity: 1, yPercent: 0, duration: 1, ease: 'power2.out' }, 0)
        .fromTo('[data-gn-side]', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.1 }, 0.4)
        .to({}, { duration: 6 })
        // Close in on the last stop, as if descending towards the window seat.
        .to(state.current, { zoom: 1, duration: 1.2, ease: 'power2.in' }, 6.2)
        .to('[data-gn-side], [data-gn-name]', { opacity: 0, duration: 0.6 }, 6.4)
        .to('[data-gn-fade]', { opacity: 1, duration: 0.8 }, 6.8);
    }, root);
    return () => ctx.revert();
  }, [motion]);

  const s = STOPS[stop];

  return (
    <section ref={rootRef} id="network" className="gn" aria-labelledby="gn-title" data-dark-scene>
      <div className="gn-stage" data-gn-stage>
        <h2 id="gn-title" className="sr-only">
          Connecting India with the world
        </h2>
        <div className="gn-name" data-gn-name aria-live="polite">
          {STOPS.map((x, i) => (
            <span key={x.code} className={i === stop ? 'is-active' : i < stop ? 'is-past' : ''} aria-hidden={i !== stop}>
              {x.name}
            </span>
          ))}
        </div>
        <canvas ref={canvasRef} className={failed ? 'gn-canvas is-hidden' : 'gn-canvas'} data-gn-canvas aria-hidden="true" />

        <div className="gn-side gn-side-l" data-gn-side>
          <p className="gn-small">Connecting India</p>
          <p className="gn-small">with the world</p>
          <span className="gn-rule" />
          <p className="gn-body">
            Aviation revenue strategy, pricing and new route launches: work that connects cities and the people who fly between them.
          </p>
        </div>
        <div className="gn-side gn-side-r" data-gn-side>
          <p className="gn-small">Now over</p>
          <p className="gn-city">{s.city}</p>
          <p className="gn-code">
            {s.code} · {Math.abs(s.lat).toFixed(2)}°{s.lat >= 0 ? 'N' : 'S'} {Math.abs(s.lng).toFixed(2)}°{s.lng >= 0 ? 'E' : 'W'}
          </p>
        </div>
        <div className="gn-foot" data-gn-side>
          <span>
            {String(stop + 1).padStart(2, '0')} / {String(STOPS.length).padStart(2, '0')}
          </span>
          <span className="gn-foot-note">Illustrative routes, not a published network</span>
        </div>
        <div className="gn-fade" data-gn-fade aria-hidden="true" />
      </div>
    </section>
  );
}
