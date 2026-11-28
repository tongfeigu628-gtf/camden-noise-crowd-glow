import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, LineChart } from 'lucide-react';
import type { Place } from '@/lib/camden-data';
import { CAMDEN_AREA_ID, mainPlace, type Area } from '@/lib/areas';
import { hourLabel } from '@/lib/place-history';
import { sevenDayOutlook, yearlyLevels } from '@/lib/noise-insights';
import { noiseTone } from '@/lib/noise-scale';
import { useReveal } from '@/hooks/use-reveal';

/** Weather-style 7-day noise outlook plus monthly levels. All sample data. */
export default function OutlookView({ area, camdenPlaces, threshold }: { area: Area; camdenPlaces: Place[]; threshold: number }) {
  const [now] = useState(() => new Date());
  const root = useRef<HTMLElement>(null); useReveal(root);
  const place = area.id === CAMDEN_AREA_ID ? (camdenPlaces.find(p => p.id === 'high-street') ?? mainPlace(camdenPlaces)) : mainPlace(area.places);
  const days = useMemo(() => sevenDayOutlook(place, now, area.id), [place, now, area.id]);
  const months = useMemo(() => yearlyLevels(place), [place]);
  const lo = Math.min(...days.map(d => d.low)) - 2; const hi = Math.max(...days.map(d => d.high)) + 2;
  const mLo = Math.min(...months.map(m => m.db)) - 3; const mHi = Math.max(...months.map(m => m.db)) + 1;
  const [ready, setReady] = useState(false); useEffect(() => setReady(true), []);
  return <section ref={root} className="outlook-view" aria-label={`Noise outlook for ${area.name}`}>
    <header className="outlook-head"><div className="forecast-eyebrow">Outlook · Sample data</div><h2>{area.name}</h2><p>Following {place.name}</p></header>
    <article className="reveal forecast-panel">
      <h3><CalendarDays size={13} />7-day noise forecast</h3>
      <ul className="outlook-days">{days.map(d => <li key={d.label}>
        <div className="od-day"><strong>{d.label}</strong><span>{d.mainSource}</span></div>
        <div className="od-avg" data-tone={noiseTone(d.average, threshold)}>{d.average}<small> dB avg</small></div>
        <div className="od-range"><span>{d.low}</span><div className="range-track"><i data-tone={noiseTone(d.high, threshold)} style={{ left: `${(d.low - lo) / (hi - lo) * 100}%`, right: `${100 - (d.high - lo) / (hi - lo) * 100}%` }} /></div><span>{d.high}</span></div>
        <div className="od-meta">Quietest {hourLabel(d.quietestHour)} · Loudest {hourLabel(d.loudestHour)} · {d.calmHours} calm {d.calmHours === 1 ? 'hour' : 'hours'}</div>
      </li>)}</ul>
    </article>
    <article className="reveal forecast-panel">
      <h3><LineChart size={13} />Through the year</h3>
      <div className="year-bars" role="img" aria-label={months.map(m => `${m.month} ${m.db} dB`).join(', ')}>
        {months.map((m, i) => <div key={m.month} className="year-bar"><span className="year-db">{m.db}</span><i data-tone={noiseTone(m.db, threshold)} style={{ height: ready ? `${Math.max(8, (m.db - mLo) / (mHi - mLo) * 100)}%` : '0%', transitionDelay: `${i * 40}ms` }} /><span>{m.month}</span></div>)}
      </div>
      <p className="privacy-note">Typical monthly average. Summer evenings and open windows make warmer months louder.</p>
    </article>
    <p className="privacy-note forecast-note">Sample data: simulated from typical patterns, not measurements.</p>
  </section>;
}
