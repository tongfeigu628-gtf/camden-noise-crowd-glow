import type { FeedbackTag } from './resident-feedback';

export type SoundGuess = { name: string; score: number };
export type SoundSuggestion = { tag: FeedbackTag | null; confidence: number; top: SoundGuess[] };
export const MIN_CONFIDENCE = 0.4;

/** Order matters: hum/rumble is checked before music so "Bass" alone means music, "Rumble" means hum. */
const rules: [FeedbackTag, RegExp][] = [
  ['Low hum / bass', /\b(hum|mains hum|rumble|throbbing)\b/i],
  ['Construction', /\b(drill|hammer|jackhammer|power tool|sawing|saw)\b/i],
  ['Traffic', /\b(vehicle|car|bus|traffic|motorcycle|siren|engine|truck)\b/i],
  ['Voices / crowds', /\b(speech|conversation|crowd|chatter|shout|laughter|yell|babble)\b/i],
  ['Music', /\b(music|musical instrument|bass|drum|guitar|singing)\b/i],
];

export function tagForCategory(name: string): FeedbackTag | null {
  for (const [tag, re] of rules) if (re.test(name)) return tag;
  return null;
}

/** Average each YAMNet category over all ~1 s windows, then pick the best-scoring category that maps to a tag. */
export function suggestTag(windows: SoundGuess[][], outdoors: boolean): SoundSuggestion {
  const sums = new Map<string, number>();
  for (const w of windows) for (const c of w) sums.set(c.name, (sums.get(c.name) ?? 0) + c.score);
  const n = Math.max(1, windows.length);
  const ranked = [...sums].map(([name, s]) => ({ name, score: s / n })).sort((a, b) => b.score - a.score);
  const top = ranked.slice(0, 3);
  const best = ranked.find(c => tagForCategory(c.name));
  if (!best || best.score < MIN_CONFIDENCE) return { tag: null, confidence: best?.score ?? 0, top };
  let tag = tagForCategory(best.name);
  if (tag === 'Music' && outdoors) tag = 'Busking';
  return { tag, confidence: best.score, top };
}

/** Linear resample of mono PCM to 16 kHz, YAMNet's input rate. */
export function resampleTo16k(input: Float32Array, fromRate: number): Float32Array {
  if (fromRate === 16000) return input;
  const ratio = fromRate / 16000; const out = new Float32Array(Math.floor(input.length / ratio));
  for (let i = 0; i < out.length; i++) { const x = i * ratio; const j = Math.floor(x); const f = x - j; out[i] = (input[j] ?? 0) * (1 - f) + (input[j + 1] ?? input[j] ?? 0) * f; }
  return out;
}
