import type { Place } from './camden-data';
import { isCalmForYou } from './comfort';
import { dayTypeFor } from './noise-forecast';
import { hourLabel, typicalNoiseByHour, visitingTimes, type HourlyNoise } from './place-history';

export const CHART_MIN_DB = 40;
export const CHART_MAX_DB = 90;

/** Today's 24 typical hourly levels, with the current hour anchored to the live reading. */
export function todayHours(place: Place, now: Date, current: number): HourlyNoise[] {
  const nowHour = now.getHours();
  return typicalNoiseByHour(place, dayTypeFor(now)).map(h => (h.hour === nowHour ? { hour: h.hour, db: Math.round(current) } : h));
}

/** Bar height as a 0–100 share of the 40–90 dB scale. */
export function barPercent(db: number): number {
  return Math.max(0, Math.min(100, ((db - CHART_MIN_DB) / (CHART_MAX_DB - CHART_MIN_DB)) * 100));
}

export function hourStats(hours: HourlyNoise[]) {
  const peak = hours.reduce((a, b) => (b.db > a.db ? b : a));
  const quiet = hours.reduce((a, b) => (b.db < a.db ? b : a));
  const power = hours.reduce((s, h) => s + 10 ** (h.db / 10), 0) / hours.length;
  return { average: Math.round(10 * Math.log10(power)), peak, quiet };
}

/** Weather-style summary: how long the current state lasts, loudest hour, best time to visit. */
export function todaySentence(hours: HourlyNoise[], threshold: number, nowHour: number): string {
  const nowDb = hours.find(h => h.hour === nowHour)?.db ?? 0;
  const calmNow = isCalmForYou(nowDb, threshold);
  const later = hours.filter(h => h.hour > nowHour);
  const change = later.find(h => isCalmForYou(h.db, threshold) !== calmNow);
  const first = change ? `${calmNow ? 'Calm' : 'Loud'} until ${hourLabel(change.hour)}` : `${calmNow ? 'Calm' : 'Loud'} for the rest of the day`;
  const { peak } = hourStats(hours);
  const visit = visitingTimes(hours);
  return `${first}, loudest at ${hourLabel(peak.hour)}. Best time to visit: ${hourLabel(visit.quietStart)}–${hourLabel(visit.quietEnd)}.`;
}
