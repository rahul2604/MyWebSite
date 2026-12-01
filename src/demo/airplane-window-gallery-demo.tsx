import * as React from 'react';
import { AirplaneWindowGallery } from '@/components/ui/airplane-window-gallery';
import { DESTINATIONS } from '@/content/destinations';

/**
 * Development demo (dev/demo.html) of the window gallery with the supplied guided tour:
 * a shade changes, then window 1 opens and returns by itself. Credit: component by CCgather.
 */
export default function AirplaneWindowGalleryDemo() {
  const [activeWindow, setActiveWindow] = React.useState<number | null>(null);
  const [tourStopped, setTourStopped] = React.useState(false);

  React.useEffect(() => {
    if (tourStopped || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const look = window.setTimeout(() => setActiveWindow(0), 3200);
    const back = window.setTimeout(() => setActiveWindow(null), 3200 + 650 + 2400);
    return () => {
      window.clearTimeout(look);
      window.clearTimeout(back);
    };
  }, [tourStopped]);

  return (
    <main
      onPointerDownCapture={() => setTourStopped(true)}
      onKeyDownCapture={() => setTourStopped(true)}
      className="av-cabin flex w-full flex-col items-center gap-4 px-5 py-10"
    >
      <AirplaneWindowGallery
        items={DESTINATIONS}
        windows={2}
        autoplay
        interval={2100}
        shadeDuration={400}
        activeWindow={activeWindow}
        onActiveWindowChange={setActiveWindow}
        className="max-w-[640px]"
      />
      <a className="text-xs underline" href="https://ccgather.com/?utm_source=21st&utm_medium=component&utm_campaign=airplane_window_gallery" target="_blank" rel="noreferrer">
        By CCgather
      </a>
    </main>
  );
}
