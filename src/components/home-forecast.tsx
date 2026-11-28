import { useEffect, useMemo, useRef, useState } from 'react';
import LiveNumber from '@/components/live-number';
import { useReveal } from '@/hooks/use-reveal';
import { BedDouble, HeartPulse, Clock, Footprints, Ear, LocateFixed, Mic, Navigation, Scale, Sparkles, Timer, Leaf, Volume1, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from '@tanstack/react-router';
import type { Place } from '@/lib/camden-data';
import { isCalmForYou, type ResidentSignals } from '@/lib/comfort';
import { noiseComparison } from '@/lib/comfort-guidance';
import { noiseTone } from '@/lib/noise-scale';
import { dayRange, dayTypeFor, hourlyForecast, nextHour, nextHourSentence, type Loudness } from '@/lib/noise-forecast';
import { hourLabel, typicalNoiseByHour, visitingTimes } from '@/lib/place-history';
import { CAMDEN_TOWN, calmerNearby, nearestPlace, type LatLng } from '@/lib/nearby';
import { useLiveLocation } from '@/hooks/use-live-location';
import { useResolvedTheme } from '@/hooks/use-theme';
import NearbyNoiseMap from '@/components/nearby-noise-map';
import HowWeJudge from '@/components/how-we-judge';
import { CAMDEN_AREA_ID, mainPlace, type Area } from '@/lib/areas';
import { calmHours, CALM_HOUR_DB, practicalAdvice, sleepDisruption, sourceMix } from '@/lib/noise-insights';

const icons: Record<Loudness, typeof Leaf> = { calm: Leaf, moderate: Volume1, loud: Volume2, 'very-loud': VolumeX };
const levelName: Record<Loudness, string> = { calm: 'Calm', moderate: 'Moderate', loud: 'Loud', 'very-loud': 'Very loud' };

type Props = { area: Area; locations: Place[]; threshold: number; signals: ResidentSignals; onEvidence: (id: string) => void; onOpenPlace: (id: string) => void };
export default function HomeForecast({ area, locations: camdenPlaces, threshold, signals, onEvidence, onOpenPlace }: Props) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = window.setInterval(() => setNow(new Date()), 60_000); return () => window.clearInterval(id); }, []);
  const root = useRef<HTMLElement>(null); useReveal(root);
  const location = useLiveLocation();
  const theme = useResolvedTheme();
  const { start } = location;
  useEffect(() => { start(); }, [start]);
  const position: LatLng | null = location.position ? { latitude: location.position.latitude, longitude: location.position.longitude } : null;
  const inCamden = area.id === CAMDEN_AREA_ID;
  const locations = inCamden ? camdenPlaces : area.places;
  const near = nearestPlace(camdenPlaces, position);
  const place = inCamden ? near.place : mainPlace(area.places);
  const usingFallback = inCamden && near.usingFallback;
  const origin = !inCamden ? area.centre : usingFallback ? CAMDEN_TOWN : position!;
  const day = dayTypeFor(now);
  const sleep = sleepDisruption(place, day); const calmCount = calmHours(place, day);
  const mix = sourceMix(locations, area.id, day);
  const advice = practicalAdvice(area.name, place, now);
  const current = place.noise;
  const d = dayRange(place, now);
  const today = { high: Math.max(d.high, current), low: Math.min(d.low, current) };
  const minutes = useMemo(() => nextHour(place, current, now), [place, current, now]);
  const hours = useMemo(() => hourlyForecast(place, now), [place, now]);
  const calmer = calmerNearby(locations, origin, threshold, place.id, 3, inCamden ? signals : {});
  const visit = visitingTimes(typicalNoiseByHour(place, dayTypeFor(now)));
  const maxMin = Math.max(...minutes.map(m => m.db), threshold) + 2;
  const locationNote = location.tracking && !location.position ? 'Finding your location…' : usingFallback ? (position ? "You're outside Camden. Showing Camden Town." : location.message && location.message !== 'Finding your location…' ? `${location.message} Showing Camden Town.` : 'Showing Camden Town.') : 'Nearest place to you. Your location stays on this device.';
  return <section ref={root} className="home-forecast" data-tone={noiseTone(current, threshold)} aria-label="Noise near you">
    <div className="forecast-now">
      <div className="forecast-eyebrow"><Navigation size={11} />{!inCamden ? area.name : usingFallback ? 'Nearest place' : 'My location'}</div>
      <h2>{place.name}</h2>
      <em className="live-dot" aria-label="Live"><i />Live</em>
      <div className="forecast-big"><LiveNumber value={current} /><span>dB</span></div>
      <p>Feels like: {noiseComparison(current).label}</p>
      <p>Loudest {Math.round(today.high)} dB · Quietest {Math.round(today.low)} dB</p>
      {inCamden ? <p className="home-location-note">{locationNote}{!location.tracking && <> <button type="button" className="link-button" onClick={start}><LocateFixed size={12} />Use my location</button></>}</p> : <p className="home-location-note">Sample data for {area.name}.</p>}
    </div>
    <article className="reveal forecast-panel">
      <h3><Navigation size={13} />Noise map</h3>
      <NearbyNoiseMap key={`${theme}-${area.id}`} places={locations} center={origin} showUser={inCamden && !!position} user={position} threshold={threshold} hidden={inCamden ? Object.keys(signals).filter(id => signals[id]?.hidden) : []} />
      {inCamden && usingFallback && position && <p className="map-outside-note" role="status">You're outside Camden. Showing Camden Town.</p>}
      <p className="privacy-note">Teal: under your comfort level · amber 60–70 dB · orange 70–80 dB · red 80+ dB.</p>
    </article>
    <article className="reveal forecast-panel">
      <h3><Timer size={13} />Next hour</h3>
      <p className="forecast-sentence">{nextHourSentence(minutes, threshold)}</p>
      <div className="minute-bars" role="img" aria-label={`Forecast from ${minutes[0]?.db} to ${minutes[59]?.db} dB over 60 minutes`}>
        {minutes.map(m => <span key={m.minute} data-calm={isCalmForYou(m.db, threshold)} style={{ height: `${Math.max(6, ((m.db - 30) / (maxMin - 30)) * 100)}%` }} />)}
      </div>
      <div className="minute-axis">{['Now', '10m', '20m', '30m', '40m', '50m'].map(l => <span key={l}>{l}</span>)}</div>
    </article>
    <article className="reveal forecast-panel">
      <h3><Clock size={13} />Hourly noise forecast</h3>
      <div className="hour-strip">{hours.map((h, i) => { const Icon = icons[h.level]; const calm = isCalmForYou(h.db, threshold); return <div key={h.hour} className="hour-cell" style={{ ['--i' as string]: i }} data-tone={calm ? 'calm' : h.db >= 80 ? 'very-loud' : 'loud'}>
        <span>{h.isNow ? 'Now' : hourLabel(h.hour).slice(0, 2)}</span><Icon size={18} aria-label={levelName[h.level]} /><strong>{Math.round(h.db)}</strong>
      </div>; })}</div>
    </article>
    <div className="reveal index-row">
      <article className="forecast-panel index-card"><h3><BedDouble size={13} />Sleep disruption</h3><p className="index-value"><strong>{sleep.score}</strong>/10 <span>({sleep.nightDb} dB at night)</span></p><p className="privacy-note">Typical level outside from 23:00 to 07:00. Higher means more people are likely to find their sleep broken.</p></article>
      <article className="forecast-panel index-card"><h3><Leaf size={13} />Calm hours</h3><p className="index-value"><strong>{calmCount}</strong> of 24 <span>(hours below {CALM_HOUR_DB} dB)</span></p><p className="privacy-note">Hours in a typical day quiet enough to rest, read or talk easily outside.</p></article>
    </div>
    <article className="reveal forecast-panel">
      <h3><Ear size={13} />What you'll hear today</h3>
      <div className="source-bar" role="img" aria-label={mix.map(m => `${m.source} ${m.share}%`).join(', ')}>{mix.map((m, i) => <span key={m.source} data-i={i} style={{ flexGrow: m.share }} />)}</div>
      <ul className="source-legend">{mix.map((m, i) => <li key={m.source}><i data-i={i} />{m.source} <strong>{m.share}%</strong></li>)}</ul>
    </article>
    <article className="reveal forecast-panel what-you-can-do">
      <h3><Sparkles size={13} />What you can do</h3>
      <h4>Calmer than {threshold} dB nearby right now</h4>
      <p className="recommend-basis">Based on measurements and residents' experience.</p>
      {calmer.length ? <ul className="calmer-list">{calmer.map(c => <li key={c.place.id}><button type="button" onClick={() => onOpenPlace(c.place.id)}><span className="min-w-0 truncate">{c.place.name}</span><span className="font-mono">{Math.round(c.place.noise)} dB</span><span className="walk"><Footprints size={12} />{c.minutes} min walk</span></button></li>)}</ul> : <p className="privacy-note">No places are under your comfort level right now.</p>}
      <h4>Calmest time to visit here</h4>
      <p className="font-mono">{hourLabel(visit.quietStart)}–{hourLabel(visit.quietEnd)}</p>
      <div className="home-actions">
        <Link to="/measure" className="soft-link"><Mic size={15} />Measure &amp; report</Link>
        {inCamden && <Button variant="outline" onClick={() => onEvidence(place.id)}><Scale />Live nearby? See this street's evidence for the council</Button>}
      </div>
      <h4>Look after yourself in {area.name}</h4>
      <ul className="advice-list">{advice.map(a => <li key={a.id}>{a.id === 'gp' ? <HeartPulse size={14} /> : <Sparkles size={14} />}<div><strong>{a.title}</strong><p>{a.text}</p></div></li>)}</ul>
    </article>
    <HowWeJudge />
    <p className="privacy-note forecast-note">Sample data: forecasts, indices and source shares are simulated from typical patterns, starting from the current reading.</p>
  </section>;
}
