import type { Place } from './camden-data';
import type { LiveData } from './live-data';

export const feedbackTags = ['Low hum / bass', 'Music', 'Voices / crowds', 'Traffic', 'Busking', 'Construction'] as const;
export type FeedbackTag = typeof feedbackTags[number];
export type FeedbackItem = { id: string; location: string; annoyance: number; tag: string; comment: string | null; createdAt: number; sample: boolean; device?: string; echoes: number };
export const ECHO_STORAGE_KEY = 'camden-noise-echoed';
export const HIDDEN_NOISE_ACTION = 'Arrange a site visit to check for low-frequency noise';
export const DEVICE_KEY = 'camden-noise-device-id';

type Seed = [annoyance: number, tag: FeedbackTag, hoursAgo: number, comment: string | null];
const H = 3_600_000;
// Sample feedback; Arlington and Jamestown model low-frequency bass from nearby venues.
const seeds: Record<string, Seed[]> = {
  arlington: [[9,'Low hum / bass',5,'Bass through the walls until 3am, even with windows shut'],[8,'Low hum / bass',28,'Constant thumping, can feel it in the bed'],[9,'Low hum / bass',52,null],[8,'Low hum / bass',76,'Not loud outside, but the hum never stops'],[6,'Voices / crowds',100,'People leaving the clubs']],
  jamestown: [[8,'Low hum / bass',3,'Deep bass from the venue round the corner'],[9,'Low hum / bass',27,'Kids can’t sleep with the low hum'],[8,'Low hum / bass',49,null],[7,'Music',73,'Music spills out on weekends']],
  ballroom: [[7,'Music',4,'Queue noise and music at closing'],[8,'Voices / crowds',30,null],[6,'Music',54,'Loud but expected for a venue']],
  inverness: [[8,'Music',6,'Bars play music onto the street'],[7,'Voices / crowds',31,null]],
  lock: [[5,'Voices / crowds',2,'Busy but daytime only'],[4,'Busking',26,null]],
  'high-street': [[6,'Busking',3,'Same amplified busker every afternoon'],[5,'Traffic',29,null]],
  canal: [[2,'Voices / crowds',8,'Peaceful most of the day']],
  'camden-road': [[6,'Traffic',5,'Lorries early morning']],
};
/** Labelled sample support counts; louder complaints attract more "I hear this too" taps. */
export function sampleEchoBase(annoyance: number, index: number) { return Math.max(0, annoyance * 2 - 4 - index); }
export function sampleFeedback(now: number): FeedbackItem[] {
  return Object.entries(seeds).flatMap(([location, rows]) => rows.map(([annoyance, tag, hours, comment], i) => ({ id: `sample-${location}-${i}`, location, annoyance, tag, comment, createdAt: now - hours * H, sample: true, device: `sample-${location}-${i}`, echoes: sampleEchoBase(annoyance, i) })));
}
export function allFeedback(data: LiveData, now: number): FeedbackItem[] {
  const echoes = new Map((data.echoes ?? []).map(e => [e.key, e.people]));
  const live = (data.feedback ?? []).map(f => ({ id: f.id, location: f.location, annoyance: f.annoyance, tag: f.tag, comment: f.comment, createdAt: Date.parse(f.created_at), sample: false, echoes: echoes.get(f.id) ?? 0 }));
  const samples = sampleFeedback(now).map(s => ({ ...s, echoes: s.echoes + (echoes.get(s.id) ?? 0) }));
  return [...live, ...samples].sort((a, b) => b.createdAt - a.createdAt);
}
/** Extra support for a place: total "I hear this too" taps on its feedback (sample items included and labelled elsewhere). */
export function placeSupport(items: FeedbackItem[], location: string) {
  const rows = items.filter(i => i.location === location);
  return { people: rows.reduce((s, r) => s + r.echoes, 0), sample: rows.filter(r => r.sample).reduce((s, r) => s + r.echoes, 0) };
}
export function echoLabel(count: number) { return count === 1 ? '1 person hears this too' : `${count} people hear this too`; }
export function residentSummary(items: FeedbackItem[], location: string) {
  const rows = items.filter(i => i.location === location);
  if (!rows.length) return null;
  const counts = new Map<string, number>();
  rows.forEach(r => counts.set(r.tag, (counts.get(r.tag) ?? 0) + 1));
  const commonTag = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
  return { average: Math.round(rows.reduce((s, r) => s + r.annoyance, 0) / rows.length * 10) / 10, people: rows.length, commonTag };
}
export function residentSignals(places: Place[], items: FeedbackItem[], hidden: Set<string>) {
  return Object.fromEntries(places.map(p => [p.id, { hidden: hidden.has(p.id), annoyance: residentSummary(items, p.id)?.average ?? null }]));
}
/** Hidden noise: measured 28-day average under 70 dB AND at least 3 different devices rating 8+. */
export function isHiddenNoise(measuredDb: number, highRatingDevices: number) { return measuredDb < 70 && highRatingDevices >= 3; }
export function hiddenNoisePlaces(places: Place[], data: LiveData, now: number): Set<string> {
  const samples = sampleFeedback(now);
  return new Set(places.filter(place => {
    const measured = data.measured28?.find(r => r.location === place.id)?.average_db ?? place.noise;
    const sampleDevices = new Set(samples.filter(s => s.location === place.id && s.annoyance >= 8).map(s => s.device)).size;
    const liveDevices = data.highRaters?.find(r => r.location === place.id)?.devices ?? 0;
    return isHiddenNoise(measured, sampleDevices + liveDevices);
  }).map(p => p.id));
}
export function timeAgo(then: number, now: number) {
  const m = Math.max(0, Math.round((now - then) / 60_000));
  if (m < 1) return 'just now'; if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24); return `${d} day${d === 1 ? '' : 's'} ago`;
}
export function deviceId(): string {
  try { let id = localStorage.getItem(DEVICE_KEY); if (!id) { id = crypto.randomUUID(); localStorage.setItem(DEVICE_KEY, id); } return id; }
  catch { return crypto.randomUUID(); }
}
