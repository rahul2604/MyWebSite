import { ArrowUpRight, BookOpen, Play } from 'lucide-react';
import { InstagramIcon, LinkedInIcon } from '@/components/Icons';
import { BOOK_POSTS, HASHTAG_URL, INSTAGRAM_REELS_URL, LINKEDIN_POSTS, READS_SEARCH_URL, REELS } from '@/data';

/** Chapter 5 — the original Blog section (LinkedIn posts, book picks, Instagram reels), as inflight reading. */
export function InflightReading() {
  return (
    <section id="blog" className="av-section av-reading" aria-labelledby="blog-title">
      <div className="av-container">
        <div className="av-section-head av-section-head-split">
          <div>
            <p className="av-eyebrow">
              <span>05</span> Blog · Inflight reading
            </p>
            <h2 id="blog-title" className="av-h2">
              Latest posts
            </h2>
            <p className="av-section-lede">Recent thoughts on aviation, revenue and data — from LinkedIn and Instagram.</p>
          </div>
          <a
            className="av-pill"
            href={HASHTAG_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Follow #rahulm2604 on LinkedIn (opens in a new tab)"
          >
            #rahulm2604 <span>Follow my posts</span> <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>

        <div className="av-row-head">
          <LinkedInIcon size={18} />
          <h3>On LinkedIn</h3>
        </div>
        <div className="av-rail" role="region" aria-label="LinkedIn post previews" tabIndex={0}>
          {LINKEDIN_POSTS.map((p, i) => (
            <a key={p.url} className="av-card" href={p.url} target="_blank" rel="noopener noreferrer">
              <span className="av-card-meta">
                <span>{p.tag}</span>
                <span>No. {String(LINKEDIN_POSTS.length - i).padStart(2, '0')}</span>
              </span>
              <span className="av-card-title">{p.title}</span>
              <span className="av-card-text">{p.excerpt}</span>
              <span className="av-card-cta">
                Open on LinkedIn <ArrowUpRight size={15} aria-hidden="true" />
              </span>
            </a>
          ))}
        </div>

        <div className="av-row-head">
          <BookOpen size={18} aria-hidden="true" />
          <h3>Book recommendations</h3>
          <a href={READS_SEARCH_URL} target="_blank" rel="noopener noreferrer" aria-label="Search #rahulreads on LinkedIn (opens in a new tab)">
            #rahulreads <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
        <div className="av-rail" role="region" aria-label="Book recommendation posts" tabIndex={0}>
          {BOOK_POSTS.map((b) => (
            <a key={b.url} className="av-card av-card-book" href={b.url} target="_blank" rel="noopener noreferrer">
              <span className="av-card-meta">
                <span>{b.tag}</span>
              </span>
              <span className="av-card-title av-serif">{b.title}</span>
              <span className="av-card-author">by {b.author}</span>
              <span className="av-card-text">{b.excerpt}</span>
              <span className="av-card-cta">
                Read on LinkedIn <ArrowUpRight size={15} aria-hidden="true" />
              </span>
            </a>
          ))}
        </div>

        <div className="av-row-head">
          <InstagramIcon size={18} />
          <h3>On Instagram</h3>
        </div>
        <div className="av-reels">
          {REELS.map((r, i) => (
            <a
              key={r.code}
              className="av-reel"
              href={`https://www.instagram.com/reel/${r.code}/`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Watch reel ${i + 1} on Instagram (opens in a new tab)`}
            >
              <img src={r.cover} alt={`Cover of Instagram reel ${i + 1} by @rm.music2604`} loading="lazy" decoding="async" />
              <span className="av-reel-play" aria-hidden="true">
                <Play size={20} fill="currentColor" />
              </span>
            </a>
          ))}
        </div>
        <a className="av-link" href={INSTAGRAM_REELS_URL} target="_blank" rel="noopener noreferrer">
          See all reels on Instagram <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
