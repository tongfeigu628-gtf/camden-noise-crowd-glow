import { describe, expect, it } from 'vitest';
import { places } from '@/lib/camden-data';
import { hiddenNoisePlaces, isHiddenNoise, residentSummary, sampleFeedback } from '@/lib/resident-feedback';

const now = Date.parse('2026-11-28T14:00:00Z');
describe('Resident feedback', () => {
  it('hidden noise needs under 70 dB AND 3+ devices rating 8+', () => {
    expect(isHiddenNoise(69.9, 3)).toBe(true);
    expect(isHiddenNoise(70, 5)).toBe(false);
    expect(isHiddenNoise(60, 2)).toBe(false);
  });
  it('seeds at least two hidden-noise places incl. Arlington and Jamestown', () => {
    const hidden = hiddenNoisePlaces(places, { summary: [], venueExists: false }, now);
    expect(hidden.has('arlington')).toBe(true); expect(hidden.has('jamestown')).toBe(true);
    expect(hidden.has('ballroom')).toBe(false);
  });
  it('a loud live 28-day average removes hidden noise', () => {
    expect(hiddenNoisePlaces(places, { summary: [], venueExists: false, measured28: [{ location: 'arlington', average_db: 75 }] }, now).has('arlington')).toBe(false);
  });
  it('summarises annoyance separately from dB', () => {
    const s = residentSummary(sampleFeedback(now), 'arlington');
    expect(s).toEqual({ average: 8, people: 5, commonTag: 'Low hum / bass' });
  });
});
