import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import planeRight from '@/assets/aircraft/top-right.webp';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useMotionPreference } from '@/hooks/useMotionPreference';

gsap.registerPlugin(ScrollTrigger);

/*
 * Waypoints are grouped from the original About text (content/profile.ts). They are legs of a
 * profile, not a dated timeline: the only order the site states is that Vedanta Resources and
 * Max Life Insurance came before Air India.
 */
const WAYPOINTS = [
  { code: 'EDU', leg: 'Education', title: 'NIT Surat · MDI Gurgaon × ESCP Europe', body: 'B.Tech in Mechanical Engineering; MBA in International Business.' },
  { code: 'EXP', leg: 'Before Air India', title: 'Vedanta Resources · Max Life Insurance', body: '7+ years of total work experience, including 4+ years post-MBA.' },
  { code: 'NOW', leg: 'Cruising altitude', title: 'Air India · Revenue Management', body: 'Product Owner: revenue strategy, pricing, inventory optimisation and commercial performance.' },
  { code: 'RTE', leg: 'New routes', title: 'Programme management', body: 'New route launches, coordinating cross-functional teams to drive execution.' },
  { code: 'PMP', leg: 'Certified · Off duty', title: 'PMP® · Guitar & piano', body: 'Project Management Professional (PMP®) certification. Outside work, music.' },
];
const STOPS = [0.06, 0.28, 0.5, 0.72, 0.94];

const PATH_H = 'M 20 300 C 180 300 200 120 340 130 S 520 380 640 330 S 820 90 940 140 S 1120 320 1180 260';
const PATH_V = 'M 30 10 C 30 120 80 140 70 230 S 20 370 40 480 S 85 620 60 720 S 25 880 50 990';

/**
 * Chapter — "Flight plan". A pinned route map: as the visitor scrolls, the airliner flies the dashed
 * route and each waypoint lights up as it is passed. On phones the route runs down the screen.
 */
export function FlightPlan() {
  const motion = useMotionPreference();
  const vertical = useMediaQuery('(max-width: 767px)');
  const rootRef = useRef<HTMLElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const progRef = useRef<SVGPathElement>(null);
  const planeRef = useRef<HTMLImageElement>(null);
  const [points, setPoints] = useState<{ x: number; y: number }[]>([]);
  const [reached, setReached] = useState(motion === 'reduced' ? WAYPOINTS.length : 0);
  const view = vertical ? { w: 100, h: 1000 } : { w: 1200, h: 440 };
  // On phones the route's SVG only spans the left 26% of the map (see .fp.is-vertical .fp-svg).
  const sx = vertical ? 0.26 : 1;

  // Waypoint positions along the route (as % of the map box).
  useEffect(() => {
    const path = pathRef.current;
    if (!path) return;
    const len = path.getTotalLength();
    setPoints(STOPS.map((t) => {
      const p = path.getPointAtLength(len * t);
      return { x: (p.x / view.w) * 100 * sx, y: (p.y / view.h) * 100 };
    }));
  }, [vertical, view.w, view.h, sx]);

  useEffect(() => {
    const root = rootRef.current;
    const path = pathRef.current;
    const prog = progRef.current;
    const plane = planeRef.current;
    if (!root || !path || !prog || !plane) return;
    const len = path.getTotalLength();
    prog.style.strokeDasharray = `${len}`;
    const place = (t: number) => {
      const at = Math.max(0.001, Math.min(0.999, t));
      const p = path.getPointAtLength(len * at);
      const q = path.getPointAtLength(len * Math.min(1, at + 0.004));
      const map = plane.parentElement ?? root;
      const angle = (Math.atan2(((q.y - p.y) / view.h) * map.clientHeight, ((q.x - p.x) / view.w) * map.clientWidth * sx) * 180) / Math.PI;
      plane.style.left = `${(p.x / view.w) * 100 * sx}%`;
      plane.style.top = `${(p.y / view.h) * 100}%`;
      plane.style.transform = `translate(-50%, -50%) rotate(${angle}deg)`;
      prog.style.strokeDashoffset = `${len * (1 - at)}`;
      setReached(STOPS.filter((s) => at >= s - 0.02).length);
    };
    if (motion === 'reduced') {
      place(1);
      return;
    }
    place(0);
    const st = ScrollTrigger.create({
      trigger: root,
      start: vertical ? 'top 60%' : 'top top',
      end: () => (vertical ? 'bottom 70%' : `+=${window.innerHeight * 2.2}`),
      pin: vertical ? false : '[data-fp-stage]',
      scrub: 0.6,
      invalidateOnRefresh: true,
      onUpdate: (s) => place(s.progress),
    });
    return () => st.kill();
  }, [motion, vertical, view.w, view.h, sx]);

  return (
    <section ref={rootRef} id="flight-plan" className={vertical ? 'fp is-vertical' : 'fp'} aria-labelledby="fp-title">
      <div className="fp-stage" data-fp-stage>
        <header className="fp-head">
          <p className="v2-eyebrow">Flight plan</p>
          <h2 id="fp-title" className="fp-title">
            The route so far
          </h2>
          <p className="fp-lede">Five waypoints from Rahul’s profile. Scroll to fly the route.</p>
        </header>
        <div className="fp-map">
          <svg className="fp-svg" viewBox={`0 0 ${view.w} ${view.h}`} preserveAspectRatio="none" aria-hidden="true">
            <path ref={pathRef} d={vertical ? PATH_V : PATH_H} className="fp-route" vectorEffect="non-scaling-stroke" />
            <path ref={progRef} d={vertical ? PATH_V : PATH_H} className="fp-route-done" vectorEffect="non-scaling-stroke" />
          </svg>
          <img ref={planeRef} className="fp-plane" src={planeRight} alt="" aria-hidden="true" />
          <ol className="fp-points">
            {WAYPOINTS.map((w, i) => (
              <li
                key={w.code}
                className={`fp-point ${i < reached ? 'is-reached' : ''} ${i % 2 ? 'is-below' : 'is-above'}`}
                style={points[i] ? { left: `${points[i].x}%`, top: `${points[i].y}%` } : undefined}
              >
                <span className="fp-dot" aria-hidden="true" />
                <div className="fp-card">
                  <span className="fp-code">
                    {w.code} <em>{w.leg}</em>
                  </span>
                  <h3>{w.title}</h3>
                  <p>{w.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
