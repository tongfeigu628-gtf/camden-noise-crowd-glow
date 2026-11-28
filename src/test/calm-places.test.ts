import { describe, expect, it } from 'vitest';
import { places } from '@/lib/camden-data';
import { calmPlacesNear, distanceLabel, walkingDirectionsUrl, appleMapsUrl } from '@/lib/calm-places';
import { CAMDEN_TOWN } from '@/lib/nearby';

describe('calm places list', () => {
  it('excludes Hidden noise and sorts by distance', () => {
    const quiet = places.filter(p => p.noise < 60);
    const hiddenId = quiet[0]!.id;
    const list = calmPlacesNear(places, 60, { [hiddenId]: { hidden: true, annoyance: 9 } }, CAMDEN_TOWN);
    expect(list.some(c => c.place.id === hiddenId)).toBe(false);
    expect(list.map(c => c.metres)).toEqual([...list.map(c => c.metres)].sort((a, b) => a - b));
    expect(list.every(c => c.place.noise < 60)).toBe(true);
  });
  it('formats distance and map links', () => {
    expect(distanceLabel(447)).toBe('450 m'); expect(distanceLabel(1530)).toBe('1.5 km');
    expect(walkingDirectionsUrl(51.5, -0.14)).toBe('https://www.google.com/maps/dir/?api=1&destination=51.5,-0.14&travelmode=walking');
    expect(appleMapsUrl(51.5, -0.14)).toBe('https://maps.apple.com/?daddr=51.5,-0.14&dirflg=w');
  });
});
