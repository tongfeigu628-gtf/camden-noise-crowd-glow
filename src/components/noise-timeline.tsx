import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Radio } from 'lucide-react';
import { Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import type { Place } from '@/lib/camden-data';
import { MINUTE, minuteTimeline, sampleTimeline, type TimedReport } from '@/lib/noise-timeline';

const timeLabel = (time: number) => new Date(time).toLocaleTimeString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' });

export default function NoiseTimeline({ place, reports, fetchedAt }: { place: Place; reports: TimedReport[]; fetchedAt: number }) {
  const [now, setNow] = useState(fetchedAt);
  const [minutes, setMinutes] = useState(60);
  const [source, setSource] = useState<'auto' | 'live' | 'sample'>('auto');
  const [cursor, setCursor] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    setNow(fetchedAt);
    const started = Date.now();
    const timer = setInterval(() => setNow(fetchedAt + Date.now() - started), 1000);
    return () => clearInterval(timer);
  }, [fetchedAt]);
  const live = useMemo(() => minuteTimeline(reports, place.id, now, minutes), [reports, place.id, Math.floor(now / MINUTE), minutes]);
  const isSample = source === 'sample' || (source === 'auto' && !live.some(point => point.count > 0) && place.id !== 'venue');
  const points = useMemo(() => isSample ? sampleTimeline(place, now, minutes) : live, [isSample, place, Math.floor(now / MINUTE), minutes, live]);
  const first = points[0];
  const last = points[points.length - 1];
  const active = points.find(point => point.time === cursor) ?? last;
  useEffect(() => {
    if (!playing || !first || !last) return;
    const timer = setInterval(() => setCursor(current => {
      const next = (current ?? first.time) + MINUTE;
      if (next >= last.time) { setPlaying(false); return last.time; }
      return next;
    }), 450);
    return () => clearInterval(timer);
  }, [playing, first?.time, last?.time]);
  if (!first || !last || !active) return null;
  const index = Math.max(0, points.findIndex(point => point.time === active.time));
  function step(direction: number) { setPlaying(false); setCursor(points[Math.max(0, Math.min(points.length - 1, index + direction))]?.time ?? null); }
  return <section className="noise-timeline" aria-label="Minute-by-minute noise history">
    <div className="timeline-heading"><h2>Noise over time</h2><span>{isSample ? 'SAMPLE' : 'LIVE'} · 1 MIN</span></div>
    <div className="timeline-place">{place.name}</div>
    <div className="timeline-options">
      <div role="group" aria-label="History data"><Button size="sm" variant={!isSample ? 'default' : 'ghost'} aria-pressed={!isSample} onClick={() => { setSource('live'); setPlaying(false); }}>Live</Button><Button size="sm" variant={isSample ? 'default' : 'ghost'} aria-pressed={isSample} onClick={() => { setSource('sample'); setPlaying(false); }}>Sample</Button></div>
      <div role="group" aria-label="History duration">{[15, 60].map(value => <Button key={value} size="sm" variant={minutes === value ? 'secondary' : 'ghost'} aria-pressed={minutes === value} onClick={() => { setMinutes(value); setCursor(null); setPlaying(false); }}>{value}m</Button>)}</div>
    </div>
    <div className="timeline-reading" aria-live="polite"><strong>{active.db === null ? '—' : active.db.toFixed(1)}<small> dB</small></strong><span>{timeLabel(active.time)}<br />{isSample ? 'Simulated history' : active.count ? `${active.count} report${active.count === 1 ? '' : 's'} · minute average` : 'No reports this minute'}</span></div>
    <div className="timeline-chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 24, bottom: 0, left: -25 }}>
          <XAxis dataKey="time" type="number" domain={[first.time, last.time]} ticks={[first.time, first.time + Math.floor((minutes - 1) / 2) * MINUTE, last.time]} tickFormatter={timeLabel} stroke="var(--muted-foreground)" tickLine={false} axisLine={false} tick={{ fontSize: 9 }} />
          <YAxis domain={[30, 120]} ticks={[40, 70, 100]} stroke="var(--muted-foreground)" tickLine={false} axisLine={false} tick={{ fontSize: 9 }} />
          <ReferenceLine y={70} stroke="var(--border)" strokeDasharray="3 4" />
          <ReferenceLine x={active.time} stroke="var(--muted-foreground)" strokeDasharray="3 4" />
          <Tooltip content={({ active: visible, payload, label }) => visible && payload?.length ? <div className="timeline-tooltip">{timeLabel(Number(label))}<br /><strong>{Number(payload[0]?.value).toFixed(1)} dB</strong></div> : null} />
          <Line type="monotone" dataKey="db" stroke="var(--primary)" strokeWidth={2} connectNulls={false} dot={isSample ? false : { r: 3, fill: 'var(--primary)', strokeWidth: 0 }} activeDot={{ r: 4 }} animationDuration={350} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
      {!isSample && !live.some(point => point.count > 0) && <div className="timeline-empty">No live reports in this window</div>}
    </div>
    <input className="timeline-scrubber" type="range" min={0} max={minutes - 1} step={1} value={index} aria-label="Noise timeline minute" aria-valuetext={`${timeLabel(active.time)}, ${active.db === null ? 'no reports' : `${active.db.toFixed(1)} decibels`}`} onChange={event => { setPlaying(false); setCursor(points[Number(event.target.value)]?.time ?? null); }} />
    <div className="timeline-controls">
      <Button variant="ghost" size="icon" aria-label="Previous minute" title="Previous minute" disabled={index === 0} onClick={() => step(-1)}><ChevronLeft /></Button>
      <Button variant="ghost" size="icon" aria-label={playing ? 'Pause history' : 'Play history'} title={playing ? 'Pause history' : 'Play history'} onClick={() => { if (!playing && (cursor === null || index === minutes - 1)) setCursor(first.time); setPlaying(!playing); }}>{playing ? <Pause /> : <Play />}</Button>
      <Button variant="ghost" size="icon" aria-label="Next minute" title="Next minute" disabled={index === minutes - 1} onClick={() => step(1)}><ChevronRight /></Button>
      <Button variant="ghost" size="sm" className="timeline-now" aria-pressed={cursor === null} onClick={() => { setCursor(null); setPlaying(false); }}><Radio size={14} />Now</Button>
    </div>
  </section>;
}