import { describe, expect, it } from 'vitest';
import { comfortPresets, measuredComfortLimit, noiseComparison } from '@/lib/comfort-guidance';

describe('Comfort guidance rules', () => {
  it('uses the requested preset values', () => { expect(comfortPresets.map(item => item.db)).toEqual([55,65,75]); });
  it.each([40,50,60,70,75,80,85])('uses the comparison anchored at %i dB', db => { expect(noiseComparison(db).db).toBe(db); });
  it('uses the nearest comparison between anchors and caps the top comparison', () => {
    expect(noiseComparison(69).db).toBe(70);
    expect(noiseComparison(63).db).toBe(60);
    expect(noiseComparison(30).db).toBe(40);
    expect(noiseComparison(90).db).toBe(85);
  });
  it('sets a comfortable reading as the limit', () => { expect(measuredComfortLimit(70,true)).toBe(70); });
  it('lowers an uncomfortable reading by five decibels', () => { expect(measuredComfortLimit(70,false)).toBe(65); });
  it('keeps measured limits in the supported range', () => {
    expect(measuredComfortLimit(50,false)).toBe(50);
    expect(measuredComfortLimit(100,true)).toBe(85);
  });
});