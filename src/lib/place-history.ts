import type { Place } from './camden-data';
import { isCalmForYou } from './comfort';

export type DayType = 'weekday' | 'weekend';
export type HourlyNoise = { hour: number; db: number };
const market = [45,43,42,41,41,43,47,51,55,60,66,74,77,79,80,79,78,75,67,60,55,51,48,46];
const nightlife = [86,84,81,70,58,48,44,44,46,48,50,53,55,56,58,60,63,67,70,75,80,83,88,90];
const canal = [42,40,39,39,36,37,40,43,46,49,51,53,54,55,54,53,52,50,47,45,44,43,42,41];
const traffic = [56,52,49,47,46,48,57,67,72,68,66,67,68,69,68,69,73,75,72,67,63,60,58,57];
const street = [52,50,48,46,45,47,51,55,59,64,68,72,75,77,79,80,79,77,75,72,69,65,60,55];
const markets = new Set(['lock','stables','buck']);
const quietPlaces = new Set(['quiet-towpath','primrose','st-martins','gloucester-gate','library']);
const nightPlaces = new Set(['ballroom','inverness','chalk','parkway','venue']);

export function typicalNoiseByHour(place: Place, day: DayType): HourlyNoise[] {
  const kind = place.profile ?? (place.id === 'canal' || quietPlaces.has(place.id) ? 'canal' : markets.has(place.id) ? 'market' : nightPlaces.has(place.id) ? 'nightlife' : place.id === 'high-street' ? 'street' : 'traffic');
  const base = kind === 'canal' ? canal : kind === 'market' ? market : kind === 'nightlife' ? nightlife : kind === 'street' ? street : traffic;
  const offset = quietPlaces.has(place.id) ? place.noise - 53 : kind === 'canal' ? (place.profile ? place.noise - 55 : 0) : kind === 'market' ? place.noise - 80 : kind === 'nightlife' ? place.noise - 82 : kind === 'street' ? place.noise - 76.9 : place.noise - 72.6;
  return base.map((db, hour) => {
    const night = hour >= 22 || hour <= 2;
    const busyDay = hour >= 11 && hour <= 18;
    let weekend = 0;
    if (day === 'weekend') {
      if (kind === 'nightlife') weekend = night ? 5 : hour >= 18 ? 3 : 1;
      else if (kind === 'market') weekend = busyDay ? 4 : hour >= 9 && hour <= 20 ? 2 : 0;
      else if (kind === 'canal') weekend = busyDay ? 2 : 0;
      else if (kind === 'traffic') weekend = (hour >= 7 && hour <= 9) || (hour >= 16 && hour <= 18) ? -6 : -2;
      else weekend = hour >= 11 && hour <= 21 ? 4 : 1;
    }
    return { hour, db: Math.round(Math.max(30, Math.min(110, db + offset + weekend)) * 10) / 10 };
  });
}

export function visitingTimes(readings: HourlyNoise[]) {
  let quietStart = 0;
  let quietAverage = Infinity;
  let loudestHour = 0;
  let peak = -Infinity;
  for (const row of readings) {
    if (row.db > peak) { peak = row.db; loudestHour = row.hour; }
    const next = readings.find(point => point.hour === (row.hour + 1) % 24);
    if (!next) continue;
    const average = (row.db + next.db) / 2;
    if (average < quietAverage) { quietAverage = average; quietStart = row.hour; }
  }
  return { quietStart, quietEnd: (quietStart + 2) % 24, loudestHour };
}
export function hourLabel(hour: number): string { return `${String(hour).padStart(2,'0')}:00`; }
export function hourlyComfortTone(db: number, threshold: number): 'calm' | 'loud' | 'very-loud' {
  return isCalmForYou(db, threshold) ? 'calm' : db >= 80 ? 'very-loud' : 'loud';
}