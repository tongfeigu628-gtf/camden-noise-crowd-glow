import type { Place } from './camden-data';
import { isCalmForYou, isPlaceCalmForYou, type ResidentSignals } from './comfort';
import { dayTypeFor } from './noise-forecast';
import { distanceMetres, placePoint, walkingMinutes, type LatLng } from './nearby';
import { hourLabel, typicalNoiseByHour } from './place-history';

export type CalmPlace = { place: Place; metres: number; minutes: number };

/** Places calm for you (never Hidden noise), nearest first by straight-line walking estimate. */
export function calmPlacesNear(places: Place[], threshold: number, signals: ResidentSignals, from: LatLng): CalmPlace[] {
  return places.filter(p => isPlaceCalmForYou(p, threshold, signals))
    .map(place => { const metres = Math.round(distanceMetres(from, placePoint(place))); return { place, metres, minutes: walkingMinutes(metres) }; })
    .sort((a, b) => a.metres - b.metres);
}

export function distanceLabel(metres: number): string {
  return metres < 1000 ? `${Math.round(metres / 10) * 10} m` : `${(metres / 1000).toFixed(1)} km`;
}

/** From the typical hourly profile: the first later hour today that is no longer under your comfort level. */
export function calmUntil(place: Place, now: Date, threshold: number): string {
  const nowHour = now.getHours();
  const next = typicalNoiseByHour(place, dayTypeFor(now)).find(h => h.hour > nowHour && !isCalmForYou(h.db, threshold));
  return next ? `Calm until ${hourLabel(next.hour)}` : 'Calm for the rest of today';
}

export const walkingDirectionsUrl = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`;
export const appleMapsUrl = (lat: number, lng: number) => `https://maps.apple.com/?daddr=${lat},${lng}&dirflg=w`;
