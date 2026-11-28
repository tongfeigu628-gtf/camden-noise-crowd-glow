import { HIDDEN_NOISE_WARNING } from '@/lib/comfort';
import { useState } from 'react';
import { Clock3, Leaf, Volume2 } from 'lucide-react';
import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import type { Place } from '@/lib/camden-data';
import { residentSummary, type FeedbackItem } from '@/lib/resident-feedback';
import { FeedbackList } from '@/components/resident-feedback';
import { hourLabel, hourlyComfortTone, typicalNoiseByHour, visitingTimes, type DayType } from '@/lib/place-history';

const colors = { calm: 'var(--calm)', loud: 'var(--heat-orange)', 'very-loud': 'var(--heat-red)' };

export default function PlaceDetails({ place, threshold, onClose, measured, feedback, hidden, now }: { place: Place; threshold: number; onClose: () => void; measured: number; feedback: FeedbackItem[]; hidden: boolean; now: number }) {
  const [day, setDay] = useState<DayType>('weekday');
  const readings = typicalNoiseByHour(place, day);
  const times = visitingTimes(readings);
  const residents = residentSummary(feedback, place.id);
  return <Sheet open onOpenChange={open => { if (!open) onClose(); }}>
    <SheetContent className="place-details" side="right">
      <SheetHeader>
        <div className="eyebrow">SIMULATED · TYPICAL DAY</div>
        <SheetTitle className="place-details-title">{place.name}</SheetTitle>
        <SheetDescription>{place.type} · London local time</SheetDescription>
      </SheetHeader>
      <div className="place-figures">
        <div><span>📟 Measured</span><strong>{Math.round(measured)} dB</strong><small className="privacy-note">Phone readings, approximate</small></div>
        <div><span>👥 Residents</span><strong>{residents ? `${residents.average.toFixed(1)}/10` : '—'}</strong><small className="privacy-note">{residents ? `annoyance · ${residents.people} ${residents.people === 1 ? 'person' : 'people'} · most common: ${residents.commonTag}` : 'No feedback yet'}</small></div>
      </div>
      {hidden && <p className="hidden-warning"><strong>Hidden noise</strong> {HIDDEN_NOISE_WARNING}</p>}
      <p className="privacy-note">Phone readings are approximate and miss most low-frequency sound.</p>
      <FeedbackList items={feedback} location={place.id} now={now} />
      <div className="place-day-selector" role="group" aria-label="Type of day">{(['weekday','weekend'] as const).map(value => <Button key={value} variant={day === value ? 'default' : 'ghost'} aria-pressed={day === value} onClick={() => setDay(value)}>{value === 'weekday' ? 'Weekday' : 'Weekend'}</Button>)}</div>
      <div className="visit-times" aria-live="polite">
        <div className="quietest-time"><Leaf size={19} /><div><span>Quietest time to visit:</span><strong>{hourLabel(times.quietStart)}–{hourLabel(times.quietEnd)}</strong></div></div>
        <div className="loudest-time"><Volume2 size={18} /><div><span>Loudest:</span><strong>{hourLabel(times.loudestHour)}</strong></div></div>
      </div>
      <div className="hourly-chart-heading"><h3><Clock3 size={15} />Typical noise by hour</h3><span>dB</span></div>
      <div className="hourly-noise-chart" role="img" aria-label={`24-hour ${day} typical noise chart for ${place.name}; quietest ${hourLabel(times.quietStart)} to ${hourLabel(times.quietEnd)}, loudest ${hourLabel(times.loudestHour)}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={readings} margin={{ top: 15, right: 8, bottom: 8, left: -24 }} accessibilityLayer>
            <XAxis dataKey="hour" ticks={[0,4,8,12,16,20,23]} tickFormatter={hour => String(hour).padStart(2,'0')} stroke="var(--muted-foreground)" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
            <YAxis domain={[30,110]} ticks={[40,60,80,100]} stroke="var(--muted-foreground)" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: 'var(--selection)' }} content={({ active, payload, label }) => active && payload?.length ? <div className="timeline-tooltip"><strong>{hourLabel(Number(label))} · {Number(payload[0]?.value).toFixed(1)} dB</strong><br />{Number(payload[0]?.value) < threshold ? 'Calm for you' : 'Above your comfort level'}</div> : null} />
            <ReferenceLine y={threshold} stroke="var(--calm)" strokeDasharray="4 4" />
            <Bar dataKey="db" radius={[2,2,0,0]} isAnimationActive={false}>{readings.map(row => <Cell key={row.hour} fill={colors[hourlyComfortTone(row.db,threshold)]} />)}</Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="hourly-chart-legend"><span><i className="calm-swatch" />Under {threshold} dB</span><span><i className="loud-swatch" />Above comfort level</span></div>
      <p className="privacy-note">Simulated sample data, not live readings or calibrated measurements.</p>
      <div className="sr-only"><table><caption>{day} hourly sample readings</caption><thead><tr><th>Hour</th><th>Typical dB</th></tr></thead><tbody>{readings.map(row => <tr key={row.hour}><th>{hourLabel(row.hour)}</th><td>{row.db}</td></tr>)}</tbody></table></div>
    </SheetContent>
  </Sheet>;
}