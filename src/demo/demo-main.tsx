/* Development-only entry for dev/demo.html: the supplied component demos, styled with the site tokens. */
import { createRoot } from 'react-dom/client';
import '@/styles/tailwind.css';
import '@/styles.css';
import '@/styles/aviation.css';
import AirplaneWindowGalleryDemo from './airplane-window-gallery-demo';
import RunwayLoaderDemo from './runway-loader-demo';

document.documentElement.className = 'rm-dark';
createRoot(document.getElementById('root')!).render(
  <div className="rm-root">
    <RunwayLoaderDemo />
    <AirplaneWindowGalleryDemo />
  </div>,
);
