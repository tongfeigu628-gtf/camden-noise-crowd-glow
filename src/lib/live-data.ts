import { places, type Place, type ViewMode } from './camden-data';
import type { TimedReport } from './noise-timeline';
export const sources = ['music', 'crowds', 'busking', 'traffic', 'construction', 'talking'] as const;
export type NoiseSource = typeof sources[number];
export const venue: Place = { id: 'venue', name: 'Hackathon venue (this room)', type: 'Shop / venue', noise: 70, crowds: 0, coordinates: [-0.1440, 51.5395] };
export const reportLocations = [venue, ...places];
export type LiveSummary = { location: string; report_count: number; average_db: number };
export type LiveData = { summary: LiveSummary[]; venueExists: boolean; reports?: TimedReport[]; fetchedAt?: number };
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
export function simulatedHistory(): HistoryReading[] {
 return places.flatMap((place, index) => Array.from({ length: 28 }, (_,night) => [23,0,1].map((hour, h) => ({ place: place.id, night, hour, db: Math.round(place.noise - 6 + ((night * 7 + index * 3 + h * 5) % 15) - (h === 2 ? 4 : 0)), source: sources[(index + (night % 5 === 0 ? 1 : 0)) % sources.length] ?? 'talking' })) ).flat());
}
export function councilSummary(history: HistoryReading[]) {
 return places.map(place => {
  const readings = history.filter(row => row.place === place.id);
  const loud = readings.filter(row => (row.hour >= 23 || row.hour < 7) && row.db > 70);
  const loudNights = new Set(loud.map(row => row.night)).size;
  const hours = [23,0,1].map(hour => ({ hour, average: readings.filter(row => row.hour === hour).reduce((sum,row) => sum + row.db,0) / 28 })).sort((a,b) => b.average - a.average);
  const source = [...sources].sort((a,b) => readings.filter(row => row.source === b).length - readings.filter(row => row.source === a).length)[0] ?? 'talking';
  return { place, loudNights, peakHour: hours[0]?.hour ?? 23, source, action: actions[source] };
 }).sort((a,b) => b.loudNights - a.loudNights);
}
