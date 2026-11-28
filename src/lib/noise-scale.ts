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

/** Marker diameter in px: 14 px at 45 dB or quieter, 22 px at 85 dB or louder. */
export function markerSize(db: number): number {
  const t = Math.min(1, Math.max(0, (db - 45) / 40));
  return Math.round(14 + t * 8);
}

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
