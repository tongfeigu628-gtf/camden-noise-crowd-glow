import { describe, expect, it } from 'vitest';
import { heardTags, heardSentence, snapToPlace, defaultListening } from '@/lib/auto-report';
import { places } from '@/lib/camden-data';

describe('auto report', () => {
  it('shows two sounds only when both are over 25%', () => {
    expect(heardTags([[{ name: 'Speech', score: 0.5 }, { name: 'Car', score: 0.3 }]], false).tags).toEqual(['Voices / crowds', 'Traffic']);
    expect(heardTags([[{ name: 'Speech', score: 0.5 }, { name: 'Car', score: 0.2 }]], false).tags).toEqual(['Voices / crowds']);
    expect(heardSentence(['Voices / crowds', 'Traffic'])).toBe('mostly voices, some traffic');
  });
  it('snaps only within 150 m', () => {
    const p = places[0]!; const at = { latitude: p.coordinates[1], longitude: p.coordinates[0] };
    expect(snapToPlace(places, at)?.id).toBe(p.id);
    expect(snapToPlace(places, { latitude: 51.6, longitude: -0.3 })).toBeNull();
  });
  it('defaults to outdoors only with good GPS while moving', () => {
    expect(defaultListening(10, 1.2)).toBe('Outside on the street');
    expect(defaultListening(10, 0)).toBeNull();
    expect(defaultListening(80, 1.2)).toBeNull();
  });
});
