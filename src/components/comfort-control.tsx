import { BookOpen, CloudRain, Coffee, Leaf, MessageCircle, Music, Store, TrafficCone } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { COMFORT_MIN, COMFORT_MAX } from '@/lib/comfort';
import { Button } from '@/components/ui/button';
import CalmPlacesList from '@/components/calm-places-list';
import type { Place } from '@/lib/camden-data';
import type { ResidentSignals } from '@/lib/comfort';
import type { FeedbackItem } from '@/lib/resident-feedback';
import { comfortPresets, noiseComparison } from '@/lib/comfort-guidance';

const comparisonIcons = { library: BookOpen, rain: CloudRain, conversation: MessageCircle, cafe: Coffee, road: TrafficCone, market: Store, music: Music };

export default function ComfortControl({ threshold, count, onChange, onMeasure, places, signals, feedback }: { threshold: number; count: number; onChange: (value: number) => void; onMeasure: () => void; places?: Place[]; signals?: ResidentSignals; feedback?: FeedbackItem[] }) {
  const comparison = noiseComparison(threshold);
  const ComparisonIcon = comparisonIcons[comparison.icon];
  return <section className="comfort-section" aria-label="My comfort level">
    <h2><Leaf size={15} />My comfort level</h2>
    <div className="comfort-presets" role="group" aria-label="Sensitivity presets">{comfortPresets.map(preset => <Button key={preset.db} variant="outline" size="sm" aria-pressed={threshold === preset.db} onClick={() => onChange(preset.db)}>{preset.label}</Button>)}</div>
    <p className="comfort-label">Show me places under <strong>{threshold}</strong> dB</p>
    <p className="comfort-comparison" aria-live="polite"><ComparisonIcon size={16} /><span>Like {comparison.label}</span></p>
    <Slider className="comfort-slider" aria-label="My comfort level in decibels" min={COMFORT_MIN} max={COMFORT_MAX} step={1} value={[threshold]} onValueChange={values => { const value = values[0]; if (value !== undefined) onChange(value); }} />
    <div className="comfort-limits"><span>50 dB</span><span>85 dB</span></div>
    <p className="comfort-count" role="status">{count} {count === 1 ? 'place' : 'places'} calm for you right now</p>
    {places && signals && feedback && <CalmPlacesList places={places} threshold={threshold} signals={signals} feedback={feedback} />}
    <Button variant="link" className="comfort-measure-link" onClick={onMeasure}>Not sure? Measure where you are</Button>
  </section>;
}