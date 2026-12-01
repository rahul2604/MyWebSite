import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FOCUS_AREAS } from '@/content/profile';
import { AIRPORTS, ROUTES } from '@/content/routes';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import type { GlobeScene } from '@/three/globe';

gsap.registerPlugin(ScrollTrigger);

/**
 * Chapter 2 — "The network". A real-time 3D Earth (lazy-loaded when the visitor gets close).
 * Scroll turns it through three chapters, each drawing its routes, then the camera dives onto an
 * aircraft just out of Delhi and the scene fades into the cabin of the next chapter.
 */
export function GlobeRoutes() {
  const motion = useMotionPreference();
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRefs = useRef(new Map<string, HTMLElement>());
  const sceneRef = useRef<GlobeScene | null>(null);
  const progressRef = useRef(motion === 'reduced' ? 0.62 : 0);

  // Create the 3D scene once the section is within ~1.5 screens.
  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    let disposed = false;
    let created = false;
    const create = () => {
      if (created) return;
      created = true;
      import('@/three/globe')
        .then(({ createGlobe }) => {
          if (disposed) return;
          try {
            sceneRef.current = createGlobe(canvas, {
              mobile: window.matchMedia('(max-width: 767px)').matches,
              airports: AIRPORTS,
              routes: ROUTES,
              labels: labelRefs.current,
              textureBase: '/textures',
            });
            sceneRef.current.setProgress(progressRef.current);
            const r = root.getBoundingClientRect();
            if (motion !== 'reduced' && r.top < window.innerHeight && r.bottom > 0) sceneRef.current.start();
          } catch {
            root.classList.add('is-no-webgl');
          }
        })
        .catch(() => root.classList.add('is-no-webgl'));
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) create();
      },
      { rootMargin: '150% 0px' },
    );
    io.observe(root);
    // Run the render loop only while the section is on screen.
    const vis = new IntersectionObserver(([entry]) => {
      if (motion === 'reduced') return;
      if (entry.isIntersecting && !document.hidden) sceneRef.current?.start();
      else sceneRef.current?.stop();
    });
    vis.observe(root);
    const onResize = () => sceneRef.current?.resize();
    const onVisibility = () => {
      if (document.hidden) sceneRef.current?.stop();
    };
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      disposed = true;
      io.disconnect();
      vis.disconnect();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [motion]);

  // Scroll story.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || motion === 'reduced') return;
    const chapters = Array.from(root.querySelectorAll<HTMLElement>('[data-chapter]'));
    const setActive = (i: number) => chapters.forEach((el, k) => el.toggleAttribute('data-active', k === i));
    setActive(0);
    const mm = gsap.matchMedia();
    mm.add({ mobile: '(max-width: 767px)', desktop: '(min-width: 768px)' }, (ctx) => {
      const mobile = Boolean(ctx.conditions?.mobile);
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: root,
          start: 'top top',
          end: mobile ? '+=300%' : '+=360%',
          scrub: 1,
          pin: '[data-globe-pin]',
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            progressRef.current = self.progress;
            sceneRef.current?.setProgress(self.progress);
            setActive(self.progress < 0.27 ? 0 : self.progress < 0.54 ? 1 : 2);
          },
        },
      });
      tl.to('[data-globe-copy]', { opacity: 0, y: -30, duration: 0.08 }, 0.78)
        .fromTo('[data-globe-fade]', { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.9)
        .set({}, {}, 1);
    });
    return () => mm.revert();
  }, [motion]);

  return (
    <section ref={rootRef} id="journey" className={motion === 'reduced' ? 'av-globe is-static' : 'av-globe'} aria-labelledby="globe-title" data-dark-scene>
      <div className="av-globe-pin" data-globe-pin>
        <canvas ref={canvasRef} className="av-globe-gl" aria-hidden="true" />
        <div className="av-globe-labels" aria-hidden="true">
          {AIRPORTS.map((a) => (
            <span
              key={a.code}
              ref={(el) => {
                if (el) labelRefs.current.set(a.code, el);
                else labelRefs.current.delete(a.code);
              }}
              className={a.code === 'DEL' || a.code === 'BOM' ? 'av-globe-label is-hub' : 'av-globe-label'}
            >
              <b>{a.code}</b> {a.name}
            </span>
          ))}
        </div>

        <div className="av-globe-copy" data-globe-copy>
          <div data-globe-intro>
            <p className="av-eyebrow">
              <span>02</span> The network
            </p>
            <h2 id="globe-title" className="av-h2">
              From India, <em>to the world.</em>
            </h2>
          </div>
          <ol className="av-globe-chapters">
            {FOCUS_AREAS.map((f, i) => (
              <li key={f.title} data-chapter>
                <span className="av-globe-chapter-num">0{i + 1}</span>
                <div>
                  <h3>{f.title}</h3>
                  <p>{f.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="av-globe-note">Routes are illustrative, drawn for the story rather than taken from a timetable.</p>
        </div>
        <div className="av-globe-fade" data-globe-fade aria-hidden="true" />
      </div>
    </section>
  );
}
