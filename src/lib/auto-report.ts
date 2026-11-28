import type { Place } from './camden-data';
import { distanceMetres, placePoint, type LatLng } from './nearby';
import type { FeedbackTag } from './resident-feedback';
import type { SoundGuess } from './sound-tags';
import { tagForCategory, MIN_CONFIDENCE } from './sound-tags';
import type { ListeningFrom, NoiseSource } from './live-data';

export const SNAP_METRES = 150;
export const SECOND_SOUND_MIN = 0.25;

/** Known place within 150 m, otherwise null (caller reverse-geocodes). */
export function snapToPlace(places: Place[], at: LatLng): Place | null {
  let best: Place | null = null; let bestD = Infinity;
  for (const p of places) { const d = distanceMetres(at, placePoint(p)); if (d < bestD) { bestD = d; best = p; } }
  return bestD <= SNAP_METRES ? best : null;
}

/** Nearest known place at any distance, used to file a reverse-geocoded reading. */
export function nearestAny(places: Place[], at: LatLng): Place {
  return places.reduce((a, b) => distanceMetres(at, placePoint(b)) < distanceMetres(at, placePoint(a)) ? b : a);
}

/** Per-tag scores: each tag takes its strongest mapped category, averaged over windows. */
export function tagScores(windows: SoundGuess[][]): { tag: FeedbackTag; score: number }[] {
  const sums = new Map<string, number>();
  for (const w of windows) for (const c of w) sums.set(c.name, (sums.get(c.name) ?? 0) + c.score);
  const n = Math.max(1, windows.length); const best = new Map<FeedbackTag, number>();
  for (const [name, s] of sums) { const t = tagForCategory(name); if (t) best.set(t, Math.max(best.get(t) ?? 0, s / n)); }
  return [...best].map(([tag, score]) => ({ tag, score })).sort((a, b) => b.score - a.score);
}

/** Primary tag, plus a second one when both sounds are over 25%. */
export function heardTags(windows: SoundGuess[][], outdoors: boolean): { tags: FeedbackTag[]; confidence: number } {
  const s = tagScores(windows); const first = s[0];
  if (!first || first.score < MIN_CONFIDENCE) return { tags: [], confidence: first?.score ?? 0 };
  const swap = (t: FeedbackTag): FeedbackTag => t === 'Music' && outdoors ? 'Busking' : t;
  const tags = [swap(first.tag)];
  const second = s[1];
  if (second && first.score > SECOND_SOUND_MIN && second.score > SECOND_SOUND_MIN) tags.push(swap(second.tag));
  return { tags, confidence: first.score };
}

const short: Record<FeedbackTag, string> = { 'Low hum / bass': 'Low hum', 'Music': 'Music', 'Voices / crowds': 'Voices', 'Traffic': 'Traffic', 'Busking': 'Busking', 'Construction': 'Construction' };
const lower: Record<FeedbackTag, string> = { 'Low hum / bass': 'a low hum', 'Music': 'music', 'Voices / crowds': 'voices', 'Traffic': 'traffic', 'Busking': 'busking', 'Construction': 'construction' };
export const tagsLabel = (tags: FeedbackTag[]) => tags.map(t => short[t]).join(' + ');
export function heardSentence(tags: FeedbackTag[]): string {
  if (!tags[0]) return '';
  return tags[1] ? `mostly ${lower[tags[0]]}, some ${lower[tags[1]]}` : `mostly ${lower[tags[0]]}`;
}

const sourceMap: Record<FeedbackTag, NoiseSource> = { 'Low hum / bass': 'music', 'Music': 'music', 'Voices / crowds': 'crowds', 'Traffic': 'traffic', 'Busking': 'busking', 'Construction': 'construction' };
export const sourceForTag = (tag: FeedbackTag | undefined): NoiseSource => tag ? sourceMap[tag] : 'talking';

/** Outdoors only when GPS is precise (≤ 25 m) and the phone is moving; otherwise ask. */
export function defaultListening(accuracy: number | null, speed: number | null): ListeningFrom | null {
  return accuracy !== null && accuracy <= 25 && speed !== null && speed > 0.5 ? 'Outside on the street' : null;
}

/** 1 = calm teal, 10 = red. */
export function annoyanceColor(n: number): string {
  const hue = 175 - (Math.min(10, Math.max(1, n)) - 1) * (175 - 15) / 9;
  return `oklch(0.68 0.15 ${Math.round(hue)})`;
}
