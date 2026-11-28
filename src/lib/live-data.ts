import { places, type Place, type ViewMode } from './camden-data';
import type { TimedReport } from './noise-timeline';
export const sources = ['music', 'crowds', 'busking', 'traffic', 'construction', 'talking'] as const;
export type NoiseSource = typeof sources[number];
export const venue: Place = { id: 'venue', name: 'Hackathon venue (this room)', type: 'Shop / venue', noise: 70, crowds: 0, coordinates: [-0.1440, 51.5395] };
export const reportLocations = [venue, ...places];
export type LiveSummary = { location: string; report_count: number; average_db: number };
export type LiveFeedback = { id: string; location: string; annoyance: number; tag: string; comment: string | null; created_at: string };
export type LiveData = { summary: LiveSummary[]; venueExists: boolean; reports?: TimedReport[]; fetchedAt?: number; feedback?: LiveFeedback[]; measured28?: { location: string; average_db: number }[]; highRaters?: { location: string; devices: number }[]; echoes?: { key: string; people: number }[] };
export function livePlaces(data: LiveData, mode: ViewMode): Place[] {
 const locations = data.venueExists ? reportLocations : places;
 return locations.map(place => {
  const report = data.summary.find(row => row.location === place.id);
  return report ? { ...place, noise: Number(report.average_db) } : place;
 }).sort((a,b) => mode === 'noise' ? b.noise-a.noise : b.crowds-a.crowds);
}
export function approximateDb(samples: Float32Array, previous: number | null): number {
 let sum = 0;
 for (const value of samples) sum += value * value;
 const rms = Math.sqrt(sum / Math.max(samples.length, 1));
 // Device-dependent offset: approximate ambient level, not calibrated SPL.
 const db = Math.max(30, Math.min(120, 100 + 20 * Math.log10(Math.max(rms, 0.00001))));
 return previous === null ? db : previous * 0.85 + db * 0.15;
}
export const actions: Record<NoiseSource, string> = {
 music: 'Review opening hours and licence conditions', busking: 'Set busking pitch hours and amplifier rules', crowds: 'Stagger closing times', traffic: 'Raise with TfL', construction: 'Review permitted construction hours', talking: 'Agree quiet hours and resident signage',
};
export type HistoryReading = { place: string; night: number; hour: number; db: number; source: NoiseSource };
const councilProfiles: Record<string, { loudNights: number; source: NoiseSource; peakHour: number }> = {
 ballroom: { loudNights: 26, source: 'music', peakHour: 1 },
 inverness: { loudNights: 23, source: 'music', peakHour: 0 },
 lock: { loudNights: 19, source: 'crowds', peakHour: 23 },
 chalk: { loudNights: 17, source: 'music', peakHour: 0 },
 'high-street': { loudNights: 14, source: 'busking', peakHour: 23 },
 stables: { loudNights: 12, source: 'crowds', peakHour: 23 },
 buck: { loudNights: 6, source: 'crowds', peakHour: 23 },
 'camden-road': { loudNights: 9, source: 'traffic', peakHour: 23 },
 kentish: { loudNights: 8, source: 'traffic', peakHour: 23 },
 parkway: { loudNights: 5, source: 'music', peakHour: 0 },
 mornington: { loudNights: 4, source: 'traffic', peakHour: 23 },
 jamestown: { loudNights: 3, source: 'music', peakHour: 0 },
 arlington: { loudNights: 2, source: 'music', peakHour: 1 },
 canal: { loudNights: 0, source: 'talking', peakHour: 0 },
};
export function simulatedHistory(): HistoryReading[] {
 return places.flatMap((place, index) => {
  const profile = councilProfiles[place.id] ?? { loudNights: 0, source: 'talking' as const, peakHour: 23 };
  // Spread events through four weeks, favouring Friday/Saturday nightlife.
  const nights = Array.from({ length: 28 }, (_, night) => ({ night, score: ([4,5].includes(night % 7) ? 30 : 0) + (night * 11 + index * 7) % 29 })).sort((a,b) => b.score - a.score);
  const loud = new Set(nights.slice(0, profile.loudNights).map(row => row.night));
  return Array.from({ length: 28 }, (_, night) => [23,0,1].map(hour => {
   const variation = (night * 7 + index * 3) % 9;
   const distance = Math.abs((hour === 23 ? -1 : hour) - (profile.peakHour === 23 ? -1 : profile.peakHour));
   const peak = loud.has(night) ? 73 + variation + (profile.source === 'music' ? 5 : 0) : 57 + variation - (place.id === 'canal' ? 7 : 0);
   return { place: place.id, night, hour, db: peak - distance * (4 + night % 3), source: night % 7 === 2 ? 'talking' as const : profile.source };
  })).flat();
 });
}
export function councilAction(loudNights: number, source: NoiseSource): string {
 return loudNights >= 10 ? actions[source] : loudNights >= 5 ? 'Keep monitoring' : 'No action needed';
}
export function councilSummary(history: HistoryReading[]) {
 return places.map(place => {
  const readings = history.filter(row => row.place === place.id);
  const loud = readings.filter(row => (row.hour >= 23 || row.hour < 7) && row.db > 70);
  const loudNights = new Set(loud.map(row => row.night)).size;
  const hours = [23,0,1].map(hour => ({ hour, average: readings.filter(row => row.hour === hour).reduce((sum,row) => sum + row.db,0) / 28 })).sort((a,b) => b.average - a.average);
  const source = [...sources].sort((a,b) => readings.filter(row => row.source === b).length - readings.filter(row => row.source === a).length)[0] ?? 'talking';
  return { place, loudNights, peakHour: hours[0]?.hour ?? 23, source, action: councilAction(loudNights, source) };
 }).sort((a,b) => b.loudNights - a.loudNights);
}

/** Fixed recording length for one measurement. */
export const MEASURE_MS = 3000;
/** Energy (power) average of dB samples: dB → power, mean, back to dB. Not a plain mean of dB values. */
export function energyAverageDb(samples: number[]): number {
 if (!samples.length) return 0;
 const power = samples.reduce((sum, db) => sum + 10 ** (db / 10), 0) / samples.length;
 return Math.round(10 * Math.log10(power) * 10) / 10;
}
export function peakDb(samples: number[]): number { return samples.length ? Math.round(Math.max(...samples) * 10) / 10 : 0; }
/** Instantaneous (unsmoothed) dB for one analyser frame. */
export function frameDb(samples: Float32Array): number { return approximateDb(samples, null); }
export const listeningOptions = ['Outside on the street', 'Indoors, window open', 'Indoors, window closed'] as const;
export type ListeningFrom = typeof listeningOptions[number];
