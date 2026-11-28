import { describe, expect, it } from 'vitest';
import { glowPixels, haloRadius, markerSize, noiseTone } from '@/lib/noise-scale';

describe('shared noise colour scale', () => {
  it('uses calm teal under the comfort level', () => { expect(noiseTone(62, 65)).toBe('calm'); });
  it('uses amber from 60 to 70 dB when above comfort', () => { expect(noiseTone(66, 55)).toBe('amber'); });
  it('uses orange from 70 to 80 dB', () => { expect(noiseTone(74, 65)).toBe('orange'); });
  it('uses red at 80 dB and above', () => { expect(noiseTone(80, 65)).toBe('red'); });
  it('uses purple for hidden noise whatever the level', () => { expect(noiseTone(58, 65, true)).toBe('hidden'); });
  it('sizes dots 10–12 px and halos 40–120 m, bigger when louder', () => {
    expect(markerSize(40)).toBe(10); expect(markerSize(90)).toBe(12); expect(haloRadius(45)).toBe(50); expect(haloRadius(85)).toBe(140); expect(glowPixels(100, 0, 0).size).toBe(0); expect(glowPixels(140, 51.54, 16).size).toBeGreaterThan(glowPixels(140, 51.54, 15).size * 1.9); expect(glowPixels(100, 51.54, 12).opacity).toBeLessThan(1); expect(glowPixels(100, 51.54, 15).opacity).toBe(1); expect(haloRadius(70)).toBeGreaterThan(haloRadius(55));
  });
});
