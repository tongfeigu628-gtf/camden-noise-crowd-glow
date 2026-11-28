import { describe, expect, it } from 'vitest';
import { places } from '@/lib/camden-data';
import { hourlyForecast, loudness, nextHour, nextHourSentence, weekForecast } from '@/lib/noise-forecast';

const lock = places.find(p => p.id === 'lock')!;
const now = new Date(2026, 10, 28, 14, 20);
describe('Noise forecast', () => {
  it('starts the next hour at the current reading and has 60 minutes', () => {
    const pts = nextHour(lock, 68, now);
    expect(pts).toHaveLength(60); expect(pts[0]?.db).toBe(68);
  });
  it('forecasts 12 hours starting now', () => {
    const h = hourlyForecast(lock, now); expect(h).toHaveLength(12); expect(h[0]?.hour).toBe(14); expect(h[11]?.hour).toBe(1);
  });
  it('gives seven days with quietest below loudest', () => {
    const w = weekForecast(lock, now); expect(w).toHaveLength(7); expect(w[0]?.label).toBe('Today'); expect(w[1]?.label).toBe('Sun');
    w.forEach(d => expect(d.low).toBeLessThan(d.high));
  });
  it('uses rain-style sentences', () => {
    expect(nextHourSentence([{ db: 55 }, { db: 60 }], 65)).toMatch(/Getting louder/);
    expect(nextHourSentence([{ db: 55 }, { db: 56 }], 65)).toBe('Staying calm for the next hour');
  });
  it('maps loudness bands', () => { expect([55, 65, 75, 85].map(loudness)).toEqual(['calm', 'moderate', 'loud', 'very-loud']); });
});
