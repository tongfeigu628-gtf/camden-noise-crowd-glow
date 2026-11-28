import { Leaf } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { COMFORT_MIN, COMFORT_MAX } from '@/lib/comfort';

export default function ComfortControl({ threshold, count, onChange }: { threshold: number; count: number; onChange: (value: number) => void }) {
  return <section className="comfort-section" aria-label="My comfort level">
    <h2><Leaf size={15} />My comfort level</h2>
    <p className="comfort-label">Show me places under <strong>{threshold}</strong> dB</p>
    <Slider className="comfort-slider" aria-label="My comfort level in decibels" min={COMFORT_MIN} max={COMFORT_MAX} step={1} value={[threshold]} onValueChange={values => { const value = values[0]; if (value !== undefined) onChange(value); }} />
    <div className="comfort-limits"><span>50 dB</span><span>85 dB</span></div>
    <p className="comfort-count" role="status">{count} {count === 1 ? 'place' : 'places'} calm for you right now</p>
  </section>;
}