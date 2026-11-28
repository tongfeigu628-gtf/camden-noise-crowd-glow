import { describe, expect, it } from 'vitest';
import { MINUTE, minuteTimeline, sampleTimeline } from '@/lib/noise-timeline';
import { venue } from '@/lib/live-data';

const now = Date.parse('2026-11-28T13:48:30Z');
describe('Minute-by-minute noise timeline', () => {
  it('uses one-minute steps rather than hourly steps', () => {
    const points = minuteTimeline([], 'venue', now, 60);
    expect(points).toHaveLength(60);
    expect((points[1]?.time ?? 0) - (points[0]?.time ?? 0)).toBe(60_000);
    expect(points[59]?.time).toBe(Date.parse('2026-11-28T13:48:00Z'));
  });
  it('averages only readings in the same minute and location', () => {
    const points = minuteTimeline([
      { location: 'venue', db: 60, created_at: '2026-11-28T13:48:01Z' },
      { location: 'venue', db: 80, created_at: '2026-11-28T13:48:20Z' },
      { location: 'venue', db: 90, created_at: '2026-11-28T13:47:59Z' },
      { location: 'canal', db: 120, created_at: '2026-11-28T13:48:20Z' },
      { location: 'venue', db: 120, created_at: '2026-11-28T13:49:00Z' },
    ], 'venue', now, 3);
    expect(points.map(point => point.db)).toEqual([null, 90, 70]);
    expect(points[2]?.count).toBe(2);
  });
  it('keeps unreported minutes missing instead of inventing readings', () => {
    expect(minuteTimeline([], 'venue', now, 15).every(point => point.db === null && point.count === 0)).toBe(true);
  });
  it('sample history changes smoothly minute to minute without hourly jumps', () => {
    const points = sampleTimeline(venue, now, 60);
    expect(new Set(points.map(point => point.db)).size).toBeGreaterThan(20);
    points.slice(1).forEach((point, index) => expect(Math.abs((point.db ?? 0) - (points[index]?.db ?? 0))).toBeLessThan(1));
    expect(sampleTimeline(venue, now + MINUTE, 60)[0]).toEqual(points[1]);
  });
});