import type { Place } from './camden-data';
import { typicalNoiseByHour, type DayType } from './place-history';

/** "Play the day" runs 06:00 → 02:00 (21 hourly frames) over 10 seconds. */
export const TIMELAPSE_HOURS = [6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,0,1,2] as const;
export const TIMELAPSE_MS = 10_000;

export function timelapseHourAt(elapsedMs: number): number {
  const i = Math.min(TIMELAPSE_HOURS.length - 1, Math.floor((elapsedMs / TIMELAPSE_MS) * TIMELAPSE_HOURS.length));
  return TIMELAPSE_HOURS[Math.max(0, i)]!;
}

export function noiseAtHour(place: Place, hour: number, day: DayType = 'weekend'): number {
  return typicalNoiseByHour(place, day)[hour]?.db ?? place.noise;
}

export const clockLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`;
