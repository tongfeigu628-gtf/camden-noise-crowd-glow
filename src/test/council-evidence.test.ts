import { describe, expect, it } from 'vitest';
import { evidenceSummary } from '@/lib/council-evidence';
import { councilSummary, simulatedHistory } from '@/lib/live-data';

describe('Council evidence summaries', () => {
  const rows = councilSummary(simulatedHistory());
  it('retains the selected street council figures and its report count', () => {
    const row = rows.find(item => item.place.id === 'inverness');
    if (!row) throw new Error('Missing Inverness Street');
    expect(evidenceSummary(row, [{ location: 'inverness', report_count: 7, average_db: 80 }, { location: 'ballroom', report_count: 12, average_db: 90 }])).toEqual({
      support: 0, sampleSupport: 0, street: 'Inverness Street', loudNights: 23, peakHour: '00:00', source: 'music', residentReports: 7, action: 'Review opening hours and licence conditions',
    });
  });
  it('does not invent resident reports when a street has no live submissions', () => {
    const row = rows.find(item => item.place.id === 'canal');
    if (!row) throw new Error('Missing canal');
    const summary = evidenceSummary(row, []);
    expect(summary.residentReports).toBe(0);
    expect(summary.loudNights).toBe(0);
    expect(summary.action).toBe('No action needed');
  });
});