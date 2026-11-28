import { describe, expect, it } from 'vitest';
import { places } from '@/lib/camden-data';
import { calmPlaceCount } from '@/lib/comfort';
import { CAMDEN_TOWN, calmerNearby, nearestPlace, walkingMinutes } from '@/lib/nearby';

describe('Home: nearest place and calmer alternatives', () => {
  it('picks the nearest place to the visitor', () => {
    expect(nearestPlace(places, { latitude: 51.5395, longitude: -0.1605 }).place.id).toBe('primrose');
  });
  it('falls back to Camden Town without location or when far away', () => {
    expect(nearestPlace(places, null)).toMatchObject({ usingFallback: true, place: { id: 'high-street' } });
    expect(nearestPlace(places, { latitude: 48.85, longitude: 2.35 }).usingFallback).toBe(true);
  });
  it('treats more than 500 m from the nearest place as outside Camden', () => {
    // ~1 km north of Kentish Town Road, well clear of every sample place.
    expect(nearestPlace(places, { latitude: 51.5600, longitude: -0.1400 }).usingFallback).toBe(true);
  });
  it('lists at most 3 places strictly under the comfort level, closest first', () => {
    const list = calmerNearby(places, CAMDEN_TOWN, 55, 'high-street');
    expect(list).toHaveLength(3);
    expect(list.every(c => c.place.noise < 55)).toBe(true);
    expect(list.map(c => c.minutes)).toEqual([...list.map(c => c.minutes)].sort((a, b) => a - b));
  });
  it('shows at least 3 calm places for "Very sensitive" (55 dB)', () => { expect(calmPlaceCount(places, 55)).toBeGreaterThanOrEqual(3); });
  it('estimates walking minutes at 80 m/min with 30% route detour', () => { expect(walkingMinutes(800)).toBe(13); expect(walkingMinutes(10)).toBe(1); });
});
