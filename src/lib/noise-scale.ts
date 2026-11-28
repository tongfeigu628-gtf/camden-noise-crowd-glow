import { isCalmForYou } from './comfort';

/** The one colour scale shared by every map marker, the legend and the Home tint. */
export type NoiseTone = 'calm' | 'amber' | 'orange' | 'red' | 'hidden';

export function noiseTone(db: number, comfortThreshold: number, hidden = false): NoiseTone {
  if (hidden) return 'hidden';
  if (isCalmForYou(db, comfortThreshold)) return 'calm';
  if (db >= 80) return 'red';
  if (db >= 70) return 'orange';
  return 'amber';
}

/** Centre dot diameter in px: 10 px at 45 dB or quieter, 12 px at 85 dB or louder. */
export function markerSize(db: number): number {
  const t = Math.min(1, Math.max(0, (db - 45) / 40));
  return Math.round(10 + t * 2);
}

/** Geographic halo radius in metres: 40 m at 55 dB or quieter, 120 m at 80 dB or louder. */
export function haloRadius(db: number): number {
  const t = Math.min(1, Math.max(0, (db - 55) / 25));
  return Math.round(40 + t * 80);
}

/** Pulse period in ms per tone: calm breathes slowly, loud pulses faster. */
export const haloPeriod: Record<NoiseTone, number> = { calm: 4000, amber: 3000, orange: 2200, red: 1500, hidden: 3400 };

export const toneVar: Record<NoiseTone, string> = {
  calm: '--scale-calm', amber: '--scale-amber', orange: '--scale-orange', red: '--scale-red', hidden: '--scale-hidden',
};

export const legendItems = (threshold: number): { tone: NoiseTone; label: string }[] => [
  { tone: 'calm', label: `Under ${threshold}` },
  { tone: 'amber', label: '60–70' },
  { tone: 'orange', label: '70–80' },
  { tone: 'red', label: '80+' },
  { tone: 'hidden', label: 'Hidden noise' },
];
