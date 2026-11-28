import { describe, expect, it } from 'vitest';
import { places } from '@/lib/camden-data';
import { noiseAtHour, timelapseHourAt, TIMELAPSE_MS } from '@/lib/day-timelapse';

const place = (id: string) => places.find(p => p.id === id)!;
describe('Play the day timelapse', () => {
  it('runs from 06:00 to 02:00 over 10 seconds', () => {
    expect(timelapseHourAt(0)).toBe(6); expect(timelapseHourAt(TIMELAPSE_MS)).toBe(2); expect(timelapseHourAt(TIMELAPSE_MS * 0.5)).toBe(16);
  });
  it('turns Camden Lock Market red (80+ dB) in the afternoon but not late at night', () => {
    expect(noiseAtHour(place('lock'), 14)).toBeGreaterThanOrEqual(80); expect(noiseAtHour(place('lock'), 1)).toBeLessThan(70);
  });
  it('makes venues and Inverness Street loudest late at night', () => {
    for (const id of ['ballroom', 'inverness']) { expect(noiseAtHour(place(id), 23)).toBeGreaterThanOrEqual(80); expect(noiseAtHour(place(id), 23)).toBeGreaterThan(noiseAtHour(place(id), 14)); }
  });
});
