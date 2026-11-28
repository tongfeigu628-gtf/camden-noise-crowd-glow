import type { Place } from './camden-data';
import { typicalNoiseByHour, type DayType } from './place-history';
import { isCalmForYou } from './comfort';

export type Loudness = 'calm' | 'moderate' | 'loud' | 'very-loud';
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function dayTypeFor(date: Date): DayType { const d = date.getDay(); return d === 0 || d === 6 ? 'weekend' : 'weekday'; }
export function loudness(db: number): Loudness { return db >= 80 ? 'very-loud' : db >= 70 ? 'loud' : db >= 60 ? 'moderate' : 'calm'; }
const round = (n: number) => Math.round(n * 10) / 10;

/** Typical level at a fractional time, interpolating between hourly profile points. */
export function typicalAt(place: Place, date: Date): number {
  const hours = typicalNoiseByHour(place, dayTypeFor(date));
  const h = date.getHours(); const f = date.getMinutes() / 60;
  const a = hours[h]?.db ?? place.noise; const b = hours[(h + 1) % 24]?.db ?? a;
  return a + (b - a) * f;
}

/** Simulated forecast anchored to the current reading, easing into the typical pattern. */
export function nextHour(place: Place, current: number, now: Date): { minute: number; db: number }[] {
  const offset = current - typicalAt(place, now);
  return Array.from({ length: 60 }, (_, minute) => {
    const t = new Date(now.getTime() + minute * 60_000);
    const fade = 1 - minute / 90;
    return { minute, db: round(typicalAt(place, t) + offset * fade) };
  });
}

export function nextHourSentence(points: { db: number }[], threshold: number): string {
  const first = points[0]?.db ?? 0; const last = points[points.length - 1]?.db ?? first;
  const diff = last - first;
  const calm = points.every(p => isCalmForYou(p.db, threshold));
  if (diff >= 3) return calm ? 'Getting louder over the next hour, but staying under your limit' : 'Getting louder over the next hour';
  if (diff <= -3) return 'Getting quieter over the next hour';
  return calm ? 'Staying calm for the next hour' : 'Staying loud for the next hour';
}

export function hourlyForecast(place: Place, now: Date, hours = 12) {
  return Array.from({ length: hours }, (_, i) => {
    const t = new Date(now.getTime() + i * 3_600_000); t.setMinutes(0, 0, 0);
    const db = round(typicalNoiseByHour(place, dayTypeFor(t))[t.getHours()]?.db ?? place.noise);
    return { hour: t.getHours(), isNow: i === 0, db, level: loudness(db) };
  });
}

export function dayRange(place: Place, date: Date) {
  const values = typicalNoiseByHour(place, dayTypeFor(date)).map(h => h.db);
  // Friday nights run a little louder than other weekdays.
  const lift = date.getDay() === 5 ? 3 : 0;
  return { low: round(Math.min(...values)), high: round(Math.max(...values) + lift) };
}

export function weekForecast(place: Place, now: Date) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now); d.setDate(now.getDate() + i);
    return { label: i === 0 ? 'Today' : WEEKDAYS[(d.getDay() + 6) % 7] as string, ...dayRange(place, d) };
  });
}

export function placeStatus(place: Place, current: number, now: Date, threshold: number): string {
  const soon = nextHour(place, current, now);
  const tonight = Math.max(...[21, 22, 23].map(h => typicalNoiseByHour(place, dayTypeFor(now))[h]?.db ?? 0));
  if ((soon[59]?.db ?? current) - current >= 3) return 'Getting louder';
  if (current >= 80) return 'Very loud now';
  if (now.getHours() < 21 && tonight >= 80) return 'Very loud tonight';
  if (isCalmForYou(current, threshold)) return 'Calm now';
  if ((soon[59]?.db ?? current) - current <= -3) return 'Quieter soon';
  return 'Steady';
}
