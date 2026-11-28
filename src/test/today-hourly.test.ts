import { describe, expect, it } from 'vitest';
import { barPercent, hourStats, todaySentence } from '@/lib/today-hourly';

const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, db: hour < 10 ? 50 : hour === 23 ? 85 : 70 }));
describe('Today, hour by hour', () => {
  it('scales bars from 40 to 90 dB', () => { expect(barPercent(40)).toBe(0); expect(barPercent(65)).toBe(50); expect(barPercent(95)).toBe(100); });
  it('summarises calm-until, loudest hour and best visit', () => {
    expect(todaySentence(hours, 65, 6)).toBe('Calm until 10:00, loudest at 23:00. Best time to visit: 00:00–02:00.');
  });
  it('finds peak and quietest hours', () => { const s = hourStats(hours); expect(s.peak.hour).toBe(23); expect(s.quiet.db).toBe(50); });
});
