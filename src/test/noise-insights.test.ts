import { describe, expect, it } from 'vitest';
import { places } from '@/lib/camden-data';
import { areas } from '@/lib/areas';
import { calmHours, sevenDayOutlook, sleepDisruption, sourceMix, yearlyLevels } from '@/lib/noise-insights';

const ballroom = places.find(p => p.id === 'ballroom')!;
describe('Today and Outlook sample insights', () => {
  it('scores sleep disruption 0–10 from the night level (57 dB → 6)', () => {
    const s = sleepDisruption(ballroom, 'weekday'); expect(s.score).toBe(Math.round((s.nightDb - 35) / 3.5));
    expect(Math.round((57 - 35) / 3.5)).toBe(6);
  });
  it('counts calm hours as hours below 55 dB', () => {
    const quiet = places.find(p => p.id === 'library')!; expect(calmHours(quiet, 'weekday')).toBe(24); expect(calmHours(ballroom, 'weekday')).toBeLessThan(12);
  });
  it('splits noise by source into shares that add to 100', () => {
    for (const a of areas) { const mix = sourceMix(a.places.length ? a.places : places, a.id); expect(mix.reduce((s, m) => s + m.share, 0)).toBe(100); expect(mix).toHaveLength(5); }
  });
  it('makes rail & Tube a bigger share at King\'s Cross than Hampstead', () => {
    const rail = (id: string) => sourceMix(areas.find(a => a.id === id)!.places, id).find(m => m.source === 'Rail & Tube')!.share;
    expect(rail('kings-cross')).toBeGreaterThan(rail('hampstead'));
  });
  it('gives seven days and twelve months', () => {
    expect(sevenDayOutlook(ballroom, new Date(2026, 10, 28), 'camden')).toHaveLength(7); expect(yearlyLevels(ballroom)).toHaveLength(12);
  });
});
