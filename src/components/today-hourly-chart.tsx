import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import type { Place } from '@/lib/camden-data';
import { noiseComparison } from '@/lib/comfort-guidance';
import { noiseTone } from '@/lib/noise-scale';
import { hourLabel } from '@/lib/place-history';
import { barPercent, hourStats, todayHours, todaySentence } from '@/lib/today-hourly';

/** 24 bars for today (40–90 dB scale), coloured by the shared map scale. Sample profile, live current hour. */
export default function TodayHourlyChart({ place, current, threshold, now }: { place: Place; current: number; threshold: number; now: Date }) {
  const hours = useMemo(() => todayHours(place, now, current), [place, now, current]);
  const nowHour = now.getHours();
  const stats = hourStats(hours);
  const [active, setActive] = useState<number | null>(null);
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (!('IntersectionObserver' in window)) { setVisible(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setVisible(true); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(el); return () => io.disconnect();
  }, []);
  const shown = active ?? nowHour;
  const shownDb = hours.find(h => h.hour === shown)?.db ?? current;
  return <article ref={ref} className="forecast-panel today-hourly" data-visible={visible}>
    <h3><Clock size={13} />Today, hour by hour</h3>
    <p className="forecast-sentence">{todaySentence(hours, threshold, nowHour)}</p>
    <p className="today-tip" aria-live="polite">{hourLabel(shown)} · {Math.round(shownDb)} dB · {noiseComparison(shownDb).label}</p>
    <div className="today-chart" role="group" aria-label="Typical noise for each hour today, 40 to 90 dB" onMouseLeave={() => setActive(null)}>
      {hours.map((h, i) => {
        const tag = h.hour === stats.peak.hour ? 'Loudest' : h.hour === stats.quiet.hour ? 'Calmest' : null;
        return <button key={h.hour} type="button" className="today-bar" style={{ ['--i' as string]: i }}
          data-tone={noiseTone(h.db, threshold)} data-now={h.hour === nowHour} data-past={h.hour < nowHour} aria-pressed={active === h.hour}
          aria-label={`${hourLabel(h.hour)} · ${Math.round(h.db)} dB · ${noiseComparison(h.db).label}`}
          onMouseEnter={() => setActive(h.hour)} onFocus={() => setActive(h.hour)} onClick={() => setActive(h.hour)}>
          <span className="today-fill" style={{ height: `${Math.max(3, barPercent(h.db))}%` }}>
            {(tag || h.hour === nowHour) && <em>{h.hour === nowHour ? 'Now' : tag}</em>}
          </span>
        </button>;
      })}
    </div>
    <div className="today-axis" aria-hidden="true">{['00', '06', '12', '18', '23'].map(l => <span key={l}>{l}</span>)}</div>
    <dl className="today-figures">
      <div><dt>Day average</dt><dd>{stats.average} dB</dd></div>
      <div><dt>Peak</dt><dd>{hourLabel(stats.peak.hour)} · {Math.round(stats.peak.db)} dB</dd></div>
      <div><dt>Quietest</dt><dd>{hourLabel(stats.quiet.hour)} · {Math.round(stats.quiet.db)} dB</dd></div>
    </dl>
    <p className="privacy-note">Typical day from sample data; the current hour uses the latest reading.</p>
  </article>;
}
