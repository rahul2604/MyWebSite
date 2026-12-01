import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import portrait from '@/assets/portrait-dark.webp';
import { LinkedInIcon } from '@/components/Icons';
import { BOOK_POSTS, HASHTAG_URL, LINKEDIN_POSTS, LINKEDIN_URL, READS_SEARCH_URL } from '@/data';
import { useMotionPreference } from '@/hooks/useMotionPreference';

gsap.registerPlugin(ScrollTrigger);

function track(e: PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
  e.currentTarget.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
}

/* Cover tones for the book tiles (typographic covers, not the publishers' artwork). */
const TONES = ['tone-a', 'tone-b', 'tone-c', 'tone-d'];

/**
 * The original Blog section — LinkedIn posts and #rahulreads book picks, same content and links —
 * redesigned: LinkedIn as neon cards beside a "connect" card; books as an arc focus carousel.
 */
export function Reading() {
  const motion = useMotionPreference();
  const rootRef = useRef<HTMLElement>(null);
  const [book, setBook] = useState(0);
  const swipe = useRef<number | null>(null);
  const n = BOOK_POSTS.length;

  useEffect(() => {
    const root = rootRef.current;
    if (!root || motion === 'reduced') return;
    const ctx = gsap.context(() => {
      gsap.fromTo('[data-rd-card]', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1, scrollTrigger: { trigger: '[data-rd-li]', start: 'top 80%' } });
      gsap.fromTo('[data-rd-arc]', { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '[data-rd-arc]', start: 'top 85%' } });
    }, root);
    return () => ctx.revert();
  }, [motion]);

  const go = (d: number) => setBook((b) => (b + d + n) % n);
  const current = BOOK_POSTS[book];

  return (
    <section ref={rootRef} id="blog" className="rd" aria-labelledby="blog-title">
      <div className="rd-wrap">
        <header className="rd-head">
          <div>
            <p className="v2-eyebrow">Blog · Inflight reading</p>
            <h2 id="blog-title" className="rd-title">
              Latest posts
            </h2>
            <p className="rd-lede">Recent thoughts on aviation, revenue and data — from LinkedIn and Instagram.</p>
          </div>
          <a className="v2-link" href={HASHTAG_URL} target="_blank" rel="noopener noreferrer" aria-label="Follow #rahulm2604 on LinkedIn (opens in a new tab)">
            #rahulm2604 · Follow my posts <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </header>

        <div className="rd-sub">
          <LinkedInIcon size={18} />
          <h3>On LinkedIn</h3>
        </div>
        <div className="rd-li" data-rd-li>
          <a className="neon neon-li rd-connect" href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" onPointerMove={track} data-rd-card>
            <span className="neon-rim" aria-hidden="true" />
            <span className="neon-grid" aria-hidden="true" />
            <span className="rd-avatar">
              <img src={portrait} alt="" loading="lazy" decoding="async" />
              <span className="rd-avatar-badge">
                <LinkedInIcon size={14} />
              </span>
            </span>
            <span className="neon-kicker">Connect</span>
            <span className="neon-title">Rahul Mehra</span>
            <span className="neon-text">Revenue Strategy · Aviation · Project Management</span>
            <span className="rd-connect-cta">
              Connect on LinkedIn <ArrowUpRight size={16} aria-hidden="true" />
            </span>
          </a>
          <div className="rd-posts" role="list">
            {LINKEDIN_POSTS.map((p, i) => (
              <a
                key={p.url}
                role="listitem"
                className="neon neon-li-soft rd-post"
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                onPointerMove={track}
                data-rd-card
              >
                <span className="neon-rim" aria-hidden="true" />
                <span className="rd-post-meta">
                  <span>{p.tag}</span>
                  <span>No. {String(LINKEDIN_POSTS.length - i).padStart(2, '0')}</span>
                </span>
                <span className="rd-post-title">{p.title}</span>
                <span className="rd-post-text">{p.excerpt}</span>
                <span className="rd-post-cta">
                  Open on LinkedIn <ArrowUpRight size={15} aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>
        </div>

        <div className="rd-sub">
          <BookOpen size={18} aria-hidden="true" />
          <h3>Book recommendations</h3>
          <a href={READS_SEARCH_URL} target="_blank" rel="noopener noreferrer" aria-label="Search #rahulreads on LinkedIn (opens in a new tab)">
            #rahulreads <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>

        <div className="rd-arc" data-rd-arc>
          <div
            className="rd-arc-stage"
            role="group"
            aria-roledescription="carousel"
            aria-label="Book recommendations"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') go(1);
              if (e.key === 'ArrowLeft') go(-1);
            }}
            onPointerDown={(e) => (swipe.current = e.clientX)}
            onPointerUp={(e) => {
              if (swipe.current === null) return;
              const dx = e.clientX - swipe.current;
              swipe.current = null;
              if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
            }}
          >
            {BOOK_POSTS.map((b, i) => {
              // Offset from the focused book, wrapped to -n/2..n/2.
              let off = i - book;
              if (off > n / 2) off -= n;
              if (off < -n / 2) off += n;
              return (
                <button
                  key={b.url}
                  type="button"
                  className={`rd-book ${TONES[i % TONES.length]} ${off === 0 ? 'is-focus' : ''}`}
                  style={{ '--off': off, '--abs': Math.abs(off) } as CSSProperties}
                  onClick={() => setBook(i)}
                  tabIndex={off === 0 ? -1 : 0}
                  aria-label={off === 0 ? `${b.title}, shown` : `Show ${b.title}`}
                >
                  <span className="rd-book-no">{b.tag.split(' ')[0]}</span>
                  <span className="rd-book-title">{b.title}</span>
                  <span className="rd-book-author">{b.author}</span>
                </button>
              );
            })}
          </div>
          <div className="rd-arc-info" aria-live="polite">
            <button type="button" className="rc-arrow" onClick={() => go(-1)} aria-label="Previous book">
              <ChevronLeft size={18} />
            </button>
            <div className="rd-arc-copy" key={current.url}>
              <p className="rd-arc-title">{current.title}</p>
              <p className="rd-arc-author">by {current.author}</p>
              <p className="rd-arc-text">{current.excerpt}</p>
              <a className="rd-arc-cta" href={current.url} target="_blank" rel="noopener noreferrer">
                Read on LinkedIn <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </div>
            <button type="button" className="rc-arrow" onClick={() => go(1)} aria-label="Next book">
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="rc-dots rd-dots" aria-hidden="true">
            {BOOK_POSTS.map((b, i) => (
              <button key={b.url} type="button" tabIndex={-1} className={i === book ? 'is-active' : ''} onClick={() => setBook(i)} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
