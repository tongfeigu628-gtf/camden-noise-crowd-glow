import { describe, expect, it } from 'vitest';
import { allFeedback, echoLabel, placeSupport } from '@/lib/resident-feedback';
import { councilSummary, simulatedHistory } from '@/lib/live-data';
import { evidenceSummary, evidenceText } from '@/lib/council-evidence';

const now = Date.parse('2026-11-28T15:00:00Z');
describe('"I hear this too" support', () => {
  it('adds live taps to a feedback item', () => {
    const items = allFeedback({ summary: [], venueExists: false, echoes: [{ key: 'sample-arlington-0', people: 3 }] }, now);
    const base = allFeedback({ summary: [], venueExists: false }, now).find(i => i.id === 'sample-arlington-0')!.echoes;
    expect(items.find(i => i.id === 'sample-arlington-0')!.echoes).toBe(base + 3);
  });
  it('labels counts in plain words', () => { expect(echoLabel(14)).toBe('14 people hear this too'); expect(echoLabel(1)).toBe('1 person hears this too'); });
  it('sums support per place and is cited in the council evidence text', () => {
    const items = allFeedback({ summary: [], venueExists: false }, now);
    const support = placeSupport(items, 'arlington');
    expect(support.people).toBeGreaterThan(0);
    const row = councilSummary(simulatedHistory()).find(r => r.place.id === 'arlington')!;
    expect(evidenceText(evidenceSummary(row, [], items))).toContain(`Extra support: ${support.people} "I hear this too" taps`);
  });
});
