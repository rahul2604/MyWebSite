import type { Airport, Route } from '@/three/globe';

/*
 * Illustrative great-circle routes for the globe. They tell the "connecting India to the world"
 * story; they are not a published network or a list of routes Rahul has worked on.
 */
export const AIRPORTS: Airport[] = [
  { code: 'DEL', name: 'Delhi', lat: 28.56, lng: 77.1 },
  { code: 'BOM', name: 'Mumbai', lat: 19.09, lng: 72.87 },
  { code: 'LHR', name: 'London', lat: 51.47, lng: -0.45 },
  { code: 'JFK', name: 'New York', lat: 40.64, lng: -73.78 },
  { code: 'SFO', name: 'San Francisco', lat: 37.62, lng: -122.38 },
  { code: 'CDG', name: 'Paris', lat: 49.01, lng: 2.55 },
  { code: 'DXB', name: 'Dubai', lat: 25.25, lng: 55.36 },
  { code: 'ZRH', name: 'Zurich', lat: 47.46, lng: 8.55 },
  { code: 'HND', name: 'Tokyo', lat: 35.55, lng: 139.78 },
  { code: 'SIN', name: 'Singapore', lat: 1.36, lng: 103.99 },
  { code: 'MLE', name: 'Malé', lat: 4.19, lng: 73.53 },
  { code: 'SYD', name: 'Sydney', lat: -33.94, lng: 151.18 },
];

/* The first route is the one the camera dives onto at the end of the chapter. */
export const ROUTES: Route[] = [
  { from: 'DEL', to: 'LHR', chapter: 0 },
  { from: 'DEL', to: 'JFK', chapter: 0 },
  { from: 'BOM', to: 'SFO', chapter: 0 },
  { from: 'BOM', to: 'LHR', chapter: 0 },
  { from: 'DEL', to: 'DXB', chapter: 1 },
  { from: 'BOM', to: 'DXB', chapter: 1 },
  { from: 'DEL', to: 'CDG', chapter: 1 },
  { from: 'BOM', to: 'ZRH', chapter: 1 },
  { from: 'DEL', to: 'HND', chapter: 2 },
  { from: 'BOM', to: 'SIN', chapter: 2 },
  { from: 'BOM', to: 'MLE', chapter: 2 },
  { from: 'DEL', to: 'SYD', chapter: 2 },
];
