import type { NoiseProfile, Place } from './camden-data';
import { typicalNoiseByHour, hourLabel, type DayType } from './place-history';
import { dayTypeFor, WEEKDAYS } from './noise-forecast';

/** Sample-data insights for Today and Outlook. Nothing here is measured. */
export const SOURCES = ['Nightlife & music', 'Road traffic', 'Neighbours & street', 'Rail & Tube', 'Construction'] as const;
export type Source = (typeof SOURCES)[number];
const profileMix: Record<NoiseProfile, number[]> = {
  nightlife: [55, 20, 15, 6, 4], market: [25, 20, 45, 5, 5], street: [20, 30, 35, 8, 7], traffic: [8, 60, 12, 12, 8], canal: [10, 25, 45, 15, 5],
};
const areaExtra: Record<string, number[]> = { 'kings-cross': [0, 0, 0, 20, 8], holborn: [0, 0, 0, 5, 12], camden: [5, 0, 0, 5, 0] };
const KIND_BY_ID: Record<string, NoiseProfile> = { lock: 'market', stables: 'market', buck: 'market', ballroom: 'nightlife', inverness: 'nightlife', chalk: 'nightlife', parkway: 'nightlife', venue: 'nightlife', 'high-street': 'street' };
const QUIET = new Set(['canal', 'quiet-towpath', 'primrose', 'st-martins', 'gloucester-gate', 'library']);
export const profileOf = (p: Place): NoiseProfile => p.profile ?? KIND_BY_ID[p.id] ?? (QUIET.has(p.id) ? 'canal' : 'traffic');

/** Share of noise by source (percent, sums to 100) across an area's places, louder places weigh more. */
export function sourceMix(places: Place[], areaId: string, day: DayType = 'weekday'): { source: Source; share: number }[] {
  const totals = [0, 0, 0, 0, 0];
  for (const p of places) {
    const w = Math.max(1, p.noise - 40);
    profileMix[profileOf(p)].forEach((v, i) => { totals[i]! += v * w * (i === 0 && day === 'weekend' ? 1.3 : 1); });
  }
  const extra = areaExtra[areaId] ?? [0, 0, 0, 0, 0];
  const sum0 = totals.reduce((a, b) => a + b, 0) || 1;
  const pct = totals.map((t, i) => t / sum0 * 100 + (extra[i] ?? 0));
  const sum = pct.reduce((a, b) => a + b, 0);
  const rounded = pct.map(v => Math.round(v / sum * 100));
  const diff = 100 - rounded.reduce((a, b) => a + b, 0);
  const top = rounded.indexOf(Math.max(...rounded)); rounded[top]! += diff;
  return SOURCES.map((source, i) => ({ source, share: rounded[i]! }));
}

const NIGHT_HOURS = [23, 0, 1, 2, 3, 4, 5, 6];
/** Sleep disruption 0–10 from the typical 23:00–07:00 level: 35 dB → 0, every 3.5 dB louder adds a point. */
export function sleepDisruption(place: Place, day: DayType) {
  const hours = typicalNoiseByHour(place, day);
  const night = Math.round(NIGHT_HOURS.reduce((s, h) => s + (hours[h]?.db ?? 0), 0) / NIGHT_HOURS.length);
  return { score: Math.max(0, Math.min(10, Math.round((night - 35) / 3.5))), nightDb: night };
}
export const CALM_HOUR_DB = 55;
export function calmHours(place: Place, day: DayType): number {
  return typicalNoiseByHour(place, day).filter(h => h.db < CALM_HOUR_DB).length;
}

export function dayOutlook(place: Place, date: Date, areaId: string) {
  const day = dayTypeFor(date); const hours = typicalNoiseByHour(place, day);
  const sorted = [...hours].sort((a, b) => a.db - b.db);
  const main = [...sourceMix([place], areaId, day)].sort((a, b) => b.share - a.share)[0]!.source;
  return {
    average: Math.round(hours.reduce((s, h) => s + h.db, 0) / 24), quietestHour: sorted[0]!.hour, loudestHour: sorted[23]!.hour,
    low: Math.round(sorted[0]!.db), high: Math.round(sorted[23]!.db), mainSource: main, calmHours: calmHours(place, day),
  };
}
export function sevenDayOutlook(place: Place, now: Date, areaId: string) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now); d.setDate(now.getDate() + i);
    return { label: i === 0 ? 'Today' : WEEKDAYS[(d.getDay() + 6) % 7]!, ...dayOutlook(place, d, areaId) };
  });
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
/** Summer evenings, festivals and open windows lift levels; January is quietest. */
const MONTH_OFFSET = [-2.5, -2, -1, 0, 1, 2, 3, 2.5, 1, 0, 0.5, 1.5];
export function yearlyLevels(place: Place) {
  const base = (typicalNoiseByHour(place, 'weekday').reduce((s, h) => s + h.db, 0) * 5 + typicalNoiseByHour(place, 'weekend').reduce((s, h) => s + h.db, 0) * 2) / (24 * 7);
  return MONTHS.map((month, i) => ({ month, db: Math.round(base + MONTH_OFFSET[i]!) }));
}

/** Loudest hour from 17:00 to 02:00, the evening peak used in window advice. */
export function eveningPeak(place: Place, day: DayType): number {
  const hours = typicalNoiseByHour(place, day);
  return [17, 18, 19, 20, 21, 22, 23, 0, 1, 2].reduce((best, h) => (hours[h]?.db ?? 0) > (hours[best]?.db ?? 0) ? h : best, 17);
}
export function practicalAdvice(areaName: string, place: Place, now: Date) {
  const day = dayTypeFor(now); const peak = eveningPeak(place, day);
  const start = (peak + 23) % 24; const end = (peak + 2) % 24; const hour = now.getHours();
  const beforePeak = ((peak - hour + 24) % 24) <= 3;
  return [
    { id: 'windows', title: beforePeak ? `Shut windows before ${hourLabel(start)} tonight` : `Keep windows shut ${hourLabel(start)}–${hourLabel(end)}`, text: `That's the usual evening peak around ${place.name}. Closed double glazing cuts outdoor noise a lot, so close it when you need quiet and air the room earlier.` },
    { id: 'quiet-side', title: 'Use the quieter side of your home', text: `In ${areaName}, rooms facing a back garden or courtyard are usually much calmer than those facing the street. Sleep or work there if you can.` },
    { id: 'breaks', title: 'Take 10-minute quiet breaks', text: 'A short walk in a park, square or library gives your ears and mind a rest from constant noise.' },
    { id: 'report', title: 'Report persistent noise to Camden Council', text: 'If noise keeps happening, note dates, times and how it affects you, then report it on the Camden Council website (camden.gov.uk). A diary helps officers act.' },
    { id: 'gp', title: 'Look after your health', text: 'If noise regularly affects your sleep, mood or concentration, speak to your GP.' },
  ];
}
