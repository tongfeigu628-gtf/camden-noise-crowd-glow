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
/** Resident signals per place id: Hidden noise flag and average annoyance (null = no feedback yet). */
export type ResidentSignals = Record<string, { hidden: boolean; annoyance: number | null }>;
export const ANNOYANCE_CALM_MAX = 6;
export const HIDDEN_NOISE_WARNING = "Quiet on the meter, but residents report a low hum or bass. Not recommended if you're sensitive to low-frequency noise.";
/** "Calm for you" needs a quiet meter AND no Hidden noise flag AND resident annoyance under 6/10 (or no feedback). */
export function isPlaceCalmForYou(place: Pick<Place, 'id' | 'noise'>, threshold: number, signals: ResidentSignals = {}): boolean {
  const s = signals[place.id];
  if (!isCalmForYou(place.noise, threshold)) return false;
  if (s?.hidden) return false;
  return s?.annoyance == null || s.annoyance < ANNOYANCE_CALM_MAX;
}
export function calmPlaceCount(places: Place[], threshold: number, signals: ResidentSignals = {}): number {
  return places.filter(place => isPlaceCalmForYou(place, threshold, signals)).length;
}