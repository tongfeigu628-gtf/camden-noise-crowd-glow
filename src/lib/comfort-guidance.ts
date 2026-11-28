import { comfortValue } from './comfort';

export const comfortPresets = [
  { label: 'Very sensitive', db: 55 },
  { label: 'Somewhat sensitive', db: 65 },
  { label: 'Fine with a buzz', db: 75 },
] as const;

const comparisons = [
  { db: 40, label: 'Quiet library', icon: 'library' },
  { db: 50, label: 'Quiet office / light rain', icon: 'rain' },
  { db: 60, label: 'Normal conversation', icon: 'conversation' },
  { db: 70, label: 'Busy café or restaurant', icon: 'cafe' },
  { db: 75, label: 'Busy road', icon: 'road' },
  { db: 80, label: 'Camden Lock on a Saturday', icon: 'market' },
  { db: 85, label: 'Loud bar or club', icon: 'music' },
] as const;

export function noiseComparison(db: number) {
  // Nearest point on the scale (ties go to the louder one); 85+ is always a loud bar.
  let best: (typeof comparisons)[number] = comparisons[0];
  for (const item of comparisons) if (Math.abs(db - item.db) <= Math.abs(db - best.db)) best = item;
  return best;
}

export function measuredComfortLimit(db: number, comfortable: boolean) {
  return comfortValue(comfortable ? db : db - 5);
}