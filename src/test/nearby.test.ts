import { describe, expect, it } from 'vitest';
import { places } from '@/lib/camden-data';
import { calmPlaceCount, isPlaceCalmForYou } from '@/lib/comfort';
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

describe('Calm recommendations respect residents', () => {
  const quiet = places.filter(p => p.noise < 55);
  const target = quiet[0]!;
  it('never counts a Hidden noise place as calm', () => {
    expect(isPlaceCalmForYou(target, 85, { [target.id]: { hidden: true, annoyance: 2 } })).toBe(false);
  });
  it('needs resident annoyance under 6/10, or no feedback', () => {
    expect(isPlaceCalmForYou(target, 85, { [target.id]: { hidden: false, annoyance: 6 } })).toBe(false);
    expect(isPlaceCalmForYou(target, 85, { [target.id]: { hidden: false, annoyance: 5.9 } })).toBe(true);
    expect(isPlaceCalmForYou(target, 85, {})).toBe(true);
  });
  it('drops Hidden noise places from nearby recommendations and the calm count', () => {
    const signals = { [target.id]: { hidden: true, annoyance: 8 } };
    expect(calmerNearby(places, CAMDEN_TOWN, 85, 'none', 50, signals).some(c => c.place.id === target.id)).toBe(false);
    expect(calmPlaceCount(places, 85, signals)).toBe(calmPlaceCount(places, 85) - 1);
  });
});
