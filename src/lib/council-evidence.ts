import { councilSummary, type LiveSummary } from './live-data';
import { placeSupport, type FeedbackItem } from './resident-feedback';

export type CouncilRow = ReturnType<typeof councilSummary>[number];

export function evidenceSummary(row: CouncilRow, live: LiveSummary[], feedback: FeedbackItem[] = []) {
  const support = placeSupport(feedback, row.place.id);
  return {
    support: support.people,
    sampleSupport: support.sample,
    street: row.place.name,
    loudNights: row.loudNights,
    peakHour: `${String(row.peakHour).padStart(2, '0')}:00`,
    source: row.source,
    residentReports: Number(live.find(item => item.location === row.place.id)?.report_count ?? 0),
    action: row.action,
  };
}

export function evidenceText(summary: ReturnType<typeof evidenceSummary>) {
  return [
    `Camden Noise Map — ${summary.street}`,
    `Street / place: ${summary.street}`,
    `Loud nights: ${summary.loudNights} out of 28 (over our 70 dB reference line after 11pm; simulated four-week history).`,
    `Peak hour: ${summary.peakHour} (London local time; simulated).`,
    `Main source: ${summary.source} (simulated).`,
    `Resident reports: ${summary.residentReports} anonymous submissions in the last 10 minutes; not a count of unique residents.`,
    `Extra support: ${summary.support} "I hear this too" taps on residents' feedback for this place${summary.sampleSupport ? ` (${summary.sampleSupport} from sample feedback)` : ''}; one per device per item, anonymous.`,
    `Suggested action: ${summary.action}.`,
    'The historical figures are illustrative sample data, not measured evidence. Live submissions are approximate, uncalibrated readings; residency is not verified.',
  ].join('\n');
}