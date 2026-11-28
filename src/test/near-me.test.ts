import { describe, expect, it } from 'vitest';
import { nearestArea } from '@/lib/areas';

describe('Near me area pick', () => {
  it('picks the closest area centre', () => { expect(nearestArea({ latitude: 51.5312, longitude: -0.1238 }).area.id).toBe('kings-cross'); });
  it('flags users more than 2 km from every area', () => {
    const r = nearestArea({ latitude: 51.505, longitude: -0.09 });
    expect(r.far).toBe(true); expect(r.kmFromCamden).toBeGreaterThan(2);
  });
});
