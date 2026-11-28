import type { Place } from './camden-data';

export const COMFORT_MIN = 50;
export const COMFORT_MAX = 85;
export const COMFORT_DEFAULT = 65;
export const COMFORT_STORAGE_KEY = 'camden-noise-comfort-db';

export function comfortValue(value: unknown): number {
  if (value === null || value === undefined || value === '') return COMFORT_DEFAULT;
  const number = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(number) ? Math.max(COMFORT_MIN, Math.min(COMFORT_MAX, Math.round(number))) : COMFORT_DEFAULT;
}
export function isCalmForYou(noise: number, threshold: number): boolean { return noise < threshold; }
export function calmPlaceCount(places: Place[], threshold: number): number {
  return places.filter(place => isCalmForYou(place.noise, threshold)).length;
}