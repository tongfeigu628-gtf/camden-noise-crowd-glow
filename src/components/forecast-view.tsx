import TodayHourlyChart from '@/components/today-hourly-chart';
import { useEffect, useMemo, useState } from 'react';
import { Leaf, Volume1, Volume2, VolumeX, CalendarDays, Clock, Timer } from 'lucide-react';
import type { Place } from '@/lib/camden-data';
import { isCalmForYou } from '@/lib/comfort';
import { noiseComparison } from '@/lib/comfort-guidance';
import { dayRange, hourlyForecast, loudness, nextHour, nextHourSentence, placeStatus, weekForecast, type Loudness } from '@/lib/noise-forecast';
import { hourLabel } from '@/lib/place-history';
import type { FeedbackItem } from '@/lib/resident-feedback';
import { DualFigures } from '@/components/resident-feedback';

const icons: Record<Loudness, typeof Leaf> = { calm: Leaf, moderate: Volume1, loud: Volume2, 'very-loud': VolumeX };
const levelName: Record<Loudness, string> = { calm: 'Calm', moderate: 'Moderate', loud: 'Loud', 'very-loud': 'Very loud' };
const card = (db: number) => loudness(db) === 'calm' ? 'calm' : loudness(db) === 'moderate' ? 'moderate' : 'loud';

export default function ForecastView({ locations, threshold, selected, onSelect, feedback }: { locations: Place[]; threshold: number; selected: string; onSelect: (id: string) => void; feedback: FeedbackItem[] }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = window.setInterval(() => setNow(new Date()), 60_000); return () => window.clearInterval(id); }, []);
  const place = locations.find(p => p.id === selected) ?? locations[0];
  if (!place) return null;
  return <section className="forecast-view" aria-label="Noise forecast">
    <div className="forecast-list" aria-label="Places">
      {locations.map(p => { const d = dayRange(p, now); const r = { high: Math.max(d.high, p.noise), low: Math.min(d.low, p.noise) }; return <button key={p.id} type="button" className="forecast-card" data-tone={card(p.noise)} aria-pressed={p.id === place.id} onClick={() => onSelect(p.id)}>
        <span className="min-w-0"><span className="forecast-card-name">{p.name}</span><span className="forecast-card-status">{placeStatus(p, p.noise, now, threshold)}</span></span>
        <span className="forecast-card-db">{Math.round(p.noise)}<small>dB</small></span>
        <span className="forecast-card-range">Loudest {Math.round(r.high)} dB · Quietest {Math.round(r.low)} dB</span>
        <span className="forecast-card-figures"><DualFigures compact measured={p.noise} items={feedback} location={p.id} /></span>
      </button>; })}
    </div>
    <Detail key={place.id} place={place} threshold={threshold} now={now} />
  </section>;
}

function Detail({ place, threshold, now }: { place: Place; threshold: number; now: Date }) {
  const current = place.noise;
  const minutes = useMemo(() => nextHour(place, current, now), [place, current, now]);
  const hours = useMemo(() => hourlyForecast(place, now), [place, now]);
  const week = useMemo(() => weekForecast(place, now), [place, now]);
  const today = { high: Math.max(week[0]!.high, current), low: Math.min(week[0]!.low, current) };
  const lo = Math.min(...week.map(d => d.low)); const hi = Math.max(...week.map(d => d.high));
  const maxMin = Math.max(...minutes.map(m => m.db), threshold) + 2;
  return <div className="forecast-main" data-tone={card(current)}>
    <div className="forecast-waves" aria-hidden="true"><span /><span /><span /></div>
    <div className="forecast-now">
      <div className="forecast-eyebrow">Now</div>
      <h2>{place.name}</h2>
      <div className="forecast-big">{Math.round(current)}<span>dB</span></div>
      <p>Loudest {Math.round(today.high)} dB · Quietest {Math.round(today.low)} dB</p>
      <p>Feels like: {noiseComparison(current).label}</p>
    </div>
    <TodayHourlyChart place={place} current={current} threshold={threshold} now={now} />
    <article className="forecast-panel">
      <h3><CalendarDays size={13} />This week</h3>
      <ul className="week-rows">{week.map(d => <li key={d.label}>
        <span>{d.label}</span><span className="font-mono week-low">{Math.round(d.low)}</span>
        <span className="range-track"><span className="range-fill" style={{ left: `${(d.low - lo) / (hi - lo) * 100}%`, right: `${(hi - d.high) / (hi - lo) * 100}%` }} /></span>
        <span className="font-mono">{Math.round(d.high)}</span>
      </li>)}</ul>
    </article>
    <p className="privacy-note forecast-note">Forecasts are simulated from typical patterns, starting from the current reading.</p>
  </div>;
}
