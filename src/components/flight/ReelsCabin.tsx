import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Play, X } from 'lucide-react';
import { InstagramIcon } from '@/components/Icons';
import { INSTAGRAM_REELS_URL, REELS } from '@/data';
import { useMotionPreference } from '@/hooks/useMotionPreference';

const FIRST_ROW = 11;

/**
 * "On Instagram" — Rahul's reels, each behind its own cabin window (seats 11A, 12A, 13A…).
 * A swipeable row: touch-scroll with snap on phones, drag or arrows on desktop, keyboard arrows on
 * the row. The window nearest the centre lifts its shade. Choosing a window opens the reel in a
 * player on the page (Instagram's embed), with a link out to Instagram.
 */
export function ReelsCabin() {
  const motion = useMotionPreference();
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  // Which window is nearest the middle of the row.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const mid = track.getBoundingClientRect().left + track.clientWidth / 2;
      let best = 0;
      let dist = Infinity;
      track.querySelectorAll<HTMLElement>('[data-reel-seat]').forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const d = Math.abs(r.left + r.width / 2 - mid);
        if (d < dist) {
          dist = d;
          best = i;
        }
      });
      setActive(best);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    track.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      track.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const goTo = useCallback(
    (i: number) => {
      const track = trackRef.current;
      const el = track?.querySelectorAll<HTMLElement>('[data-reel-seat]')[i];
      if (!track || !el) return;
      const left = el.offsetLeft - (track.clientWidth - el.clientWidth) / 2;
      track.scrollTo({ left, behavior: motion === 'reduced' ? 'auto' : 'smooth' });
    },
    [motion],
  );

  // Mouse drag (touch uses native scrolling).
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !trackRef.current) return;
    drag.current = { x: e.clientX, left: trackRef.current.scrollLeft, moved: false };
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || !trackRef.current) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 4) {
      d.moved = true;
      trackRef.current.classList.add('is-dragging');
    }
    if (d.moved) trackRef.current.scrollLeft = d.left - dx;
  };
  const onUp = () => {
    const d = drag.current;
    trackRef.current?.classList.remove('is-dragging');
    if (d?.moved) {
      goTo(active);
      // Swallow the click that ends a drag.
      window.setTimeout(() => (drag.current = null), 0);
    } else drag.current = null;
  };

  const openReel = (i: number, el: HTMLElement) => {
    if (drag.current?.moved) return;
    lastFocus.current = el;
    setOpen(i);
  };

  useEffect(() => {
    if (open === null) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
    };
    document.addEventListener('keydown', onKey);
    document.documentElement.classList.add('rm-modal-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('rm-modal-open');
      lastFocus.current?.focus({ preventScroll: true });
    };
  }, [open]);

  const reel = open === null ? null : REELS[open];

  return (
    <section id="reels" className="rc" aria-labelledby="reels-title">
      <div className="rc-head">
        <div>
          <p className="v2-eyebrow">
            <InstagramIcon size={14} /> Instagram · @rm.music2604
          </p>
          <h2 id="reels-title" className="rc-title">
            On Instagram
          </h2>
        </div>
        <div className="rc-nav">
          <button type="button" className="rc-arrow" onClick={() => goTo(Math.max(0, active - 1))} disabled={active === 0} aria-label="Previous window">
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            className="rc-arrow"
            onClick={() => goTo(Math.min(REELS.length - 1, active + 1))}
            disabled={active === REELS.length - 1}
            aria-label="Next window"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <div className="rc-cabin">
        <span className="rc-bin" aria-hidden="true" />
        <div
          ref={trackRef}
          className="rc-track"
          role="region"
          aria-label="Reels, one per cabin window. Swipe or use the arrow keys."
          tabIndex={0}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerLeave={onUp}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              goTo(Math.min(REELS.length - 1, active + 1));
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              goTo(Math.max(0, active - 1));
            }
          }}
        >
          {REELS.map((r, i) => (
            <div key={r.code} className={i === active ? 'rc-seat is-active' : 'rc-seat'} data-reel-seat>
              <span className="rc-seat-no">{FIRST_ROW + i}A</span>
              <button
                type="button"
                className="rc-window"
                onClick={(e) => openReel(i, e.currentTarget)}
                aria-label={`Seat ${FIRST_ROW + i}A: play Instagram reel ${i + 1}`}
              >
                <span className="rc-bezel">
                  <span className="rc-glass">
                    <img src={r.cover} alt="" loading="lazy" decoding="async" draggable={false} />
                    <span className="rc-reflect" />
                    <span className="rc-shade">
                      <span />
                    </span>
                    <span className="rc-play">
                      <Play size={18} fill="currentColor" />
                    </span>
                  </span>
                </span>
              </button>
              <span className="rc-label">Reel {String(i + 1).padStart(2, '0')}</span>
            </div>
          ))}
        </div>
        <span className="rc-floor" aria-hidden="true" />
      </div>

      <div className="rc-foot">
        <div className="rc-dots" aria-hidden="true">
          {REELS.map((r, i) => (
            <button key={r.code} type="button" tabIndex={-1} className={i === active ? 'is-active' : ''} onClick={() => goTo(i)} />
          ))}
        </div>
        <a className="v2-link" href={INSTAGRAM_REELS_URL} target="_blank" rel="noopener noreferrer">
          See all reels on Instagram <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </div>

      {reel && open !== null && (
        <div className="rc-modal" role="dialog" aria-modal="true" aria-label={`Seat ${FIRST_ROW + open}A · Instagram reel ${open + 1}`} onClick={() => setOpen(null)}>
          <div className="rc-modal-inner" onClick={(e) => e.stopPropagation()}>
            <div className="rc-modal-bar">
              <span>
                Seat {FIRST_ROW + open}A · Reel {String(open + 1).padStart(2, '0')}
              </span>
              <button ref={closeRef} type="button" className="rc-close" onClick={() => setOpen(null)} aria-label="Close the reel">
                <X size={18} />
              </button>
            </div>
            <div className="rc-frame">
              <iframe
                title={`Instagram reel ${open + 1} by @rm.music2604`}
                src={`https://www.instagram.com/reel/${reel.code}/embed`}
                loading="lazy"
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
            <a className="v2-link rc-out" href={`https://www.instagram.com/reel/${reel.code}/`} target="_blank" rel="noopener noreferrer">
              Open on Instagram <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
