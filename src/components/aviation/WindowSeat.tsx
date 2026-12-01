import { AirplaneWindowGallery } from '@/components/ui/airplane-window-gallery';
import { DESTINATIONS } from '@/content/destinations';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useMotionPreference } from '@/hooks/useMotionPreference';

/**
 * Chapter 3 — "The window seat". The supplied airplane window gallery, themed as this site's cabin.
 * It follows straight on from the globe's dive onto the aircraft: same cabin colour, now inside.
 */
export function WindowSeat() {
  const wide = useMediaQuery('(min-width: 1024px)');
  const tablet = useMediaQuery('(min-width: 640px)');
  const motion = useMotionPreference();
  const windows = wide ? 3 : 2;
  return (
    <section id="window-seat" className="av-section av-cabin av-windowseat" aria-labelledby="window-title">
      <div className="av-container">
        <div className="av-section-head">
          <p className="av-eyebrow">
            <span>03</span> The window seat
          </p>
          <h2 id="window-title" className="av-h2">
            Look outside. <em>Every view is a destination.</em>
          </h2>
          <p className="av-section-lede">
            Choose a window to fly out into the view; press Escape, Sit back or tap anywhere to return to your seat.
          </p>
        </div>
        <AirplaneWindowGallery
          items={DESTINATIONS}
          windows={windows}
          autoplay={motion === 'full'}
          interval={4200}
          drift={22}
          shadeDuration={620}
          firstRow={12}
          className="av-gallery"
          style={{ aspectRatio: wide ? '21 / 9' : tablet ? '16 / 10' : '4 / 5' }}
          aria-label="Cabin windows. Choose one to look out."
        />
        <p className="av-credit">Photography from Unsplash. Places shown for inspiration.</p>
      </div>
    </section>
  );
}
