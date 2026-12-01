import type { WindowItem } from '@/components/ui/airplane-window-gallery';

/*
 * Views for the cabin windows and the globe's illustrative routes. Photos are from Unsplash
 * (Unsplash License), hot-linked as Unsplash asks. Each ID was checked to load on 2026-12-01.
 * These are places, not a claim about where Rahul has flown or which routes he manages.
 * When Rahul shares his own travel photos, add them here first (src can be a local import).
 */

const unsplash = (id: string, w: number) => `https://images.unsplash.com/${id}?w=${w}&h=${Math.round(w * 1.02)}&fit=crop&q=75&auto=format`;

const view = (id: string, title: string, location: string, caption: string): WindowItem => ({
  src: unsplash(id, 700),
  srcSet: [700, 1400, 2000].map((w) => `${unsplash(id, w)} ${w}w`).join(', '),
  alt: `${title}, ${location}`,
  title,
  location,
  caption,
});

export const DESTINATIONS: WindowItem[] = [
  view('photo-1436491865332-7a61a109cc05', 'Above the clouds', 'Cruising altitude', 'A wing over a sea of cloud, the view every window seat waits for.'),
  view('photo-1524492412937-b28074a5d7da', 'Taj Mahal', 'Agra, India', 'White marble and long reflecting pools at first light.'),
  view('photo-1587474260584-136574528ed5', 'India Gate', 'New Delhi, India', 'The war memorial on Kartavya Path at dusk.'),
  view('photo-1570168007204-dfb528c6958f', 'Gateway of India', 'Mumbai, India', 'The basalt arch on the Mumbai waterfront.'),
  view('photo-1518684079-3c830dcef090', 'Dubai', 'United Arab Emirates', 'A sail-shaped tower rising from the Gulf coast.'),
  view('photo-1513635269975-59663e0ac1ad', 'London', 'United Kingdom', 'Tower Bridge and the bends of the Thames.'),
  view('photo-1523374228107-6e44bd2b524e', 'New York', 'United States', 'The city lights up after dark.'),
  view('photo-1636110330362-6f04cde3f1e4', 'Mount Fuji', 'Japan', 'The summit rises clean above the clouds.'),
  view('photo-1681407979901-566ba5099a0e', 'Swiss Alps', 'Switzerland', 'Snowy peaks seen from cruising altitude.'),
  view('photo-1523632117739-12cc7fa95ad0', 'South Malé Atoll', 'Maldives', 'A sandbar curls through turquoise shallows.'),
  view('photo-1477587458883-47145ed94245', 'Hawa Mahal', 'Jaipur, India', 'The Palace of Winds and its honeycomb windows.'),
];

/* Cinematic stills used around the site (hero window view, section backdrops). */
export const STILLS = {
  wingOverClouds: 'photo-1436491865332-7a61a109cc05',
  wingSunset: 'photo-1506012787146-f92b2d7d6d96',
  airlinerOnStand: 'photo-1569154941061-e231b4725ef1',
  airlinerTaxiDusk: 'photo-1542296332-2e4473faf563',
  airportDusk: 'photo-1464037866556-6812c9d1c72e',
} as const;

export const still = (id: string, w: number, h?: number) =>
  `https://images.unsplash.com/${id}?w=${w}${h ? `&h=${h}&fit=crop` : ''}&q=78&auto=format`;
