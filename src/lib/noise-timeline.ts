import type { Place } from './camden-data';

export const MINUTE = 60_000;
export type TimedReport = { location: string; db: number; created_at: string };
export type NoiseMinute = { time: number; db: number | null; count: number };

export function minuteTimeline(reports: TimedReport[], location: string, now: number, minutes: number): NoiseMinute[] {
  const end = Math.floor(now / MINUTE) * MINUTE;
  const buckets = new Map<number, { sum: number; count: number }>();
  for (const report of reports) {
    const timestamp = Date.parse(report.created_at);
    if (report.location !== location || !Number.isFinite(timestamp) || timestamp > now) continue;
    const time = Math.floor(timestamp / MINUTE) * MINUTE;
    const bucket = buckets.get(time) ?? { sum: 0, count: 0 };
    buckets.set(time, { sum: bucket.sum + report.db, count: bucket.count + 1 });
  }
  return Array.from({ length: minutes }, (_, index) => {
    const time = end - (minutes - 1 - index) * MINUTE;
    const bucket = buckets.get(time);
    return { time, db: bucket ? Math.round(bucket.sum / bucket.count * 10) / 10 : null, count: bucket?.count ?? 0 };
  });
}

// Deterministic continuous minute variation; never mixed with measured reports.
export function sampleTimeline(place: Place, now: number, minutes: number): NoiseMinute[] {
  const phase = place.id.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0) / 10;
  return minuteTimeline([], place.id, now, minutes).map(point => {
    const minute = point.time / MINUTE;
    const db = place.noise + 4 * Math.sin(minute / 12 + phase) + 2 * Math.sin(minute / 5 + phase);
    return { ...point, db: Math.round(db * 10) / 10 };
  });
}