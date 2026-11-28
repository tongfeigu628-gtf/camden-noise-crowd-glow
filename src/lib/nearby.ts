import type { Place } from './camden-data';
import { isPlaceCalmForYou, type ResidentSignals } from './comfort';

export type LatLng = { latitude: number; longitude: number };
/** Used when location is unavailable or the visitor is outside Camden. */
export const CAMDEN_TOWN: LatLng = { latitude: 51.5390, longitude: -0.1426 };
export const FALLBACK_PLACE_ID = 'high-street';
export const MAX_NEARBY_METRES = 500;
const WALK_METRES_PER_MINUTE = 80;

export function distanceMetres(a: LatLng, b: LatLng): number {
  const r = 6371000; const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad; const dLng = (b.longitude - a.longitude) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(h));
}
export const placePoint = (p: Place): LatLng => ({ latitude: p.coordinates[1], longitude: p.coordinates[0] });
/** Streets are not straight lines: add 30% to the direct distance. */
export function walkingMinutes(metres: number): number { return Math.max(1, Math.round(metres * 1.3 / WALK_METRES_PER_MINUTE)); }

export function nearestPlace(places: Place[], position: LatLng | null): { place: Place; usingFallback: boolean } {
  const fallback = places.find(p => p.id === FALLBACK_PLACE_ID) ?? places[0]!;
  if (!position) return { place: fallback, usingFallback: true };
  let best = fallback; let bestD = Infinity;
  for (const p of places) { const d = distanceMetres(position, placePoint(p)); if (d < bestD) { bestD = d; best = p; } }
  return bestD > MAX_NEARBY_METRES ? { place: fallback, usingFallback: true } : { place: best, usingFallback: false };
}

export function calmerNearby(places: Place[], from: LatLng, threshold: number, excludeId: string, count = 3, signals: ResidentSignals = {}) {
  return places.filter(p => p.id !== excludeId && isPlaceCalmForYou(p, threshold, signals))
    .map(p => ({ place: p, minutes: walkingMinutes(distanceMetres(from, placePoint(p))) }))
    .sort((a, b) => a.minutes - b.minutes).slice(0, count);
}
