/**
 * Runway loader — an airliner taxis along a runway-shaped progress bar, rotates and takes off.
 *
 * Adapted from the supplied `runway-loader.tsx`:
 * - Runs ONCE by default and calls `onComplete` after the takeoff (the original restarted forever).
 * - Progress waits for `ready` (real loading work) instead of being purely cosmetic, with `maxWait` as a cap.
 * - The generic SVG plane is replaced by a render of the site's 3D airliner (red / white / gold livery).
 * - framer-motion is no longer needed: the two small effects it drove are CSS / transitions now.
 * - Honours prefers-reduced-motion, exposes a real progressbar to assistive tech, and cleans up timers.
 */
import { isReducedMotion } from '@/lib/motion';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import planeTop from '@/assets/aircraft/top-right.webp';
import { cn } from '@/lib/utils';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

type Phase = 'taxiing' | 'takeoff' | 'airborne';

export interface RunwayLoaderProps {
  /** When false, the aircraft holds short of rotation speed (about 86%) until loading finishes. Default true. */
  ready?: boolean;
  /** Called once, after the aircraft has left the runway. */
  onComplete?: () => void;
  /** Minimum taxi time in ms, so the sequence never looks rushed. */
  minDuration?: number;
  /** Take off after this many ms even if `ready` never turns true. */
  maxWait?: number;
  /** Restart after each takeoff (demo only). */
  loop?: boolean;
  /** 'auto' follows the page theme (`dark` / `rm-dark` on <html> or a [data-card-theme] wrapper). */
  theme?: 'dark' | 'light' | 'auto';
  /** Small caption above the runway, e.g. a name. */
  title?: string;
  className?: string;
}

/* Where the aircraft leaves the bar (percentage of the runway). */
const ROTATE_AT = 91;
const HOLD_AT = 86;
const TAKEOFF_MS = 1000;

function readDark(el: Element | null) {
  const card = el?.closest('[data-card-theme]');
  const root = card ?? document.documentElement;
  return root.classList.contains('dark') || root.classList.contains('rm-dark');
}

export default function RunwayLoader({
  ready = true,
  onComplete,
  minDuration = 2600,
  maxWait = 6500,
  loop = false,
  theme = 'auto',
  title,
  className,
}: RunwayLoaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoDark, setAutoDark] = useState(true);
  const isDark = theme === 'auto' ? autoDark : theme === 'dark';

  useIsomorphicLayoutEffect(() => {
    if (theme !== 'auto') return;
    const el = containerRef.current;
    const check = () => setAutoDark(readDark(el));
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    const card = el?.closest('[data-card-theme]');
    if (card) observer.observe(card, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [theme]);

  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<Phase>('taxiing');
  const [cycle, setCycle] = useState(0);
  const [reduced] = useState(() => typeof window !== 'undefined' && isReducedMotion());

  // Keep the latest values readable from the animation loop without restarting it.
  const readyRef = useRef(ready);
  readyRef.current = ready;
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;

  useEffect(() => {
    let raf = 0;
    let alive = true;
    const timers: number[] = [];
    const startedAt = performance.now();
    let shown = 0;
    let rotated = false;

    const finish = () => {
      if (!alive) return;
      setPhase('airborne');
      if (loop) {
        timers.push(
          window.setTimeout(() => {
            if (!alive) return;
            setProgress(0);
            setPhase('taxiing');
            setCycle((c) => c + 1);
          }, 500),
        );
      } else {
        completeRef.current?.();
      }
    };

    if (reduced) {
      // No taxi animation: fill the bar once loading is done, then hand over.
      const wait = () => {
        if (!alive) return;
        if (readyRef.current || performance.now() - startedAt > maxWait) {
          setProgress(100);
          timers.push(window.setTimeout(finish, 250));
        } else timers.push(window.setTimeout(wait, 100));
      };
      wait();
      return () => {
        alive = false;
        timers.forEach(clearTimeout);
      };
    }

    const tick = (now: number) => {
      if (!alive) return;
      const elapsed = now - startedAt;
      const t = Math.min(elapsed / minDuration, 1);
      // Accelerate down the runway: slow roll, then a quicker run to rotation speed.
      let target = t < 0.75 ? (t / 0.75) * 82 : 82 + (1 - Math.pow(1 - (t - 0.75) / 0.25, 2)) * 18;
      const clear = readyRef.current || elapsed > maxWait;
      if (!clear) target = Math.min(target, HOLD_AT);
      // Ease towards the target so a late `ready` resumes smoothly instead of jumping.
      shown += (target - shown) * (clear && target >= HOLD_AT ? 0.16 : 0.22);
      if (target - shown < 0.05) shown = target;
      setProgress(shown);

      if (!rotated && shown >= ROTATE_AT) {
        rotated = true;
        setPhase('takeoff');
        timers.push(window.setTimeout(finish, TAKEOFF_MS));
      }
      if (shown < 100) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    };
  }, [cycle, loop, maxWait, minDuration, reduced]);

  const planePct = Math.min(progress, ROTATE_AT);
  const pct = Math.round(progress);
  const status = phase === 'taxiing' ? (progress < 60 ? 'Preparing for takeoff' : 'Cleared for takeoff') : phase === 'takeoff' ? 'Rotate' : 'Airborne';

  return (
    <div
      ref={containerRef}
      data-slot="runway-loader"
      className={cn('relative flex h-full w-full items-center justify-center overflow-hidden', className)}
      style={{
        background: isDark
          ? 'radial-gradient(120% 80% at 50% 110%, #1b0c10 0%, #0a0b0e 55%, #060709 100%)'
          : 'radial-gradient(120% 80% at 50% 110%, #efe4dc 0%, #f6f2ea 60%)',
        color: isDark ? '#f7f3ec' : '#1c1916',
      }}
    >
      <div className="flex w-full max-w-[560px] flex-col items-center gap-7 px-6 sm:gap-9">
        {title && (
          <p className="m-0 text-center font-display text-[11px] font-medium uppercase tracking-[0.5em] opacity-70 sm:text-xs">
            {title}
          </p>
        )}

        {/* Runway */}
        <div
          role="progressbar"
          aria-label="Loading the website"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          className="relative h-14 w-full rounded-[14px] sm:h-[72px]"
          style={{
            background: isDark ? 'linear-gradient(to bottom, #2a2b2f, #17181b)' : 'linear-gradient(to bottom, #bdb8b1, #a5a09a)',
            boxShadow: isDark
              ? 'inset 0 4px 14px rgba(0,0,0,0.85), inset 0 -1px 2px rgba(255,255,255,0.05), 0 18px 40px rgba(0,0,0,0.55)'
              : 'inset 0 3px 8px rgba(0,0,0,0.22), inset 0 -1px 3px rgba(255,255,255,0.3), 0 10px 26px rgba(0,0,0,0.12)',
          }}
        >
          {/* Threshold markings at each end */}
          {[0, 1].map((end) => (
            <div
              key={end}
              aria-hidden
              className="absolute inset-y-[18%] flex w-[5%] flex-col justify-between"
              style={{ [end ? 'right' : 'left']: '2.2%' }}
            >
              {Array.from({ length: 4 }, (_, i) => (
                <span key={i} className="h-[2px] w-full rounded-full" style={{ background: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.6)' }} />
              ))}
            </div>
          ))}
          {/* Centre line */}
          <div
            aria-hidden
            className="pointer-events-none absolute top-1/2 h-[2px] -translate-y-1/2"
            style={{
              left: '9%',
              right: '9%',
              backgroundImage: `repeating-linear-gradient(to right, ${isDark ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.5)'} 0 14px, transparent 14px 30px)`,
            }}
          />
          {/* Edge lights: a chase sequence along both sides */}
          {['top-[5px]', 'bottom-[5px]'].map((pos) => (
            <div key={pos} aria-hidden className={cn('absolute inset-x-[3%] flex justify-between', pos)}>
              {Array.from({ length: 16 }, (_, i) => (
                <span
                  key={i}
                  className={cn('h-[3px] w-[3px] rounded-full', !reduced && 'animate-runway-chase')}
                  style={{
                    background: i > 13 ? '#ff4d5e' : '#f2cf7f',
                    boxShadow: `0 0 6px ${i > 13 ? 'rgba(255,77,94,0.9)' : 'rgba(242,207,127,0.9)'}`,
                    animationDelay: `${(i / 16) * 1.4}s`,
                  }}
                />
              ))}
            </div>
          ))}

          {/* Travelled distance */}
          <div
            aria-hidden
            className="absolute inset-y-[22%] left-[1.5%] rounded-full"
            style={{
              width: `${Math.max(0, progress - 1.5) * 0.97}%`,
              background: 'linear-gradient(to right, rgba(125,12,31,0), #8f0d24 35%, #c8102e 80%, #e8cf94)',
              opacity: 0.55,
              boxShadow: '0 0 18px rgba(200,16,46,0.35)',
            }}
          />

          {/* Engine glow behind the aircraft while rolling */}
          {phase === 'taxiing' && progress > 25 && (
            <div
              aria-hidden
              className={cn('pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-full', !reduced && 'animate-runway-flicker')}
              style={{
                right: `calc(${100 - planePct}% + 22px)`,
                width: Math.min(((progress - 25) / 66) * 70, 70),
                height: 26,
                background: 'radial-gradient(ellipse at right, rgba(255,150,40,0.45), transparent 70%)',
                filter: 'blur(6px)',
              }}
            />
          )}

          {/* Aircraft and its shadow. On rotation the aircraft climbs towards the viewer while the shadow stays on the tarmac. */}
          {phase !== 'airborne' && (
            <div
              key={`plane-${cycle}`}
              aria-hidden
              className="pointer-events-none absolute top-1/2 z-20"
              style={{ left: `${planePct}%`, transform: 'translate(-50%, -50%)' }}
            >
              <img
                src={planeTop}
                alt=""
                draggable={false}
                className="absolute left-1/2 top-1/2 h-auto w-[68px] max-w-none sm:w-[92px]"
                style={{
                  filter: 'brightness(0) blur(3px)',
                  opacity: phase === 'takeoff' ? 0 : 0.45,
                  transform:
                    phase === 'takeoff' ? 'translate(-30%, -20%) scale(0.9)' : 'translate(-50%, -46%) scale(0.96)',
                  transition: `transform ${TAKEOFF_MS}ms cubic-bezier(.5,0,.75,0), opacity ${TAKEOFF_MS * 0.7}ms ease-in`,
                }}
              />
              <img
                src={planeTop}
                alt=""
                draggable={false}
                className="relative block h-auto w-[68px] max-w-none sm:w-[92px]"
                style={{
                  transform: phase === 'takeoff' ? 'translate(150px, -40px) scale(2.3) rotate(-6deg)' : 'none',
                  opacity: phase === 'takeoff' ? 0 : 1,
                  filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.5))',
                  transition: `transform ${TAKEOFF_MS}ms cubic-bezier(.55,0,.8,.3), opacity ${TAKEOFF_MS * 0.6}ms ease-in ${TAKEOFF_MS * 0.4}ms`,
                }}
              />
            </div>
          )}
        </div>

        {/* Read-out */}
        <div className="flex w-full items-end justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.22em] sm:text-[11px]">
          <span className="opacity-60">RWY 26 · RM2604</span>
          <span className="flex items-baseline gap-1 font-display text-[28px] font-light tracking-normal tabular-nums sm:text-[34px]">
            {pct}
            <span className="text-sm opacity-60">%</span>
          </span>
          <span aria-live="polite" className="min-w-[9em] text-right" style={{ color: isDark ? '#e8cf94' : '#9e1027' }}>
            {status}
          </span>
        </div>
      </div>
    </div>
  );
}

export { RunwayLoader };
