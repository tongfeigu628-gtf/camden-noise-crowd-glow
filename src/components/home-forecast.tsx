import { useEffect, useMemo, useState } from 'react';
import { Clock, Footprints, LocateFixed, Mic, Navigation, Scale, Sparkles, Timer, Leaf, Volume1, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from '@tanstack/react-router';
import type { Place } from '@/lib/camden-data';
import { isCalmForYou } from '@/lib/comfort';
import { noiseComparison } from '@/lib/comfort-guidance';
import { dayRange, dayTypeFor, hourlyForecast, loudness, nextHour, nextHourSentence, type Loudness } from '@/lib/noise-forecast';
import { hourLabel, typicalNoiseByHour, visitingTimes } from '@/lib/place-history';
import { CAMDEN_TOWN, calmerNearby, nearestPlace, type LatLng } from '@/lib/nearby';
import { useLiveLocation } from '@/hooks/use-live-location';
import { useResolvedTheme } from '@/hooks/use-theme';
import NearbyNoiseMap from '@/components/nearby-noise-map';
import HowWeJudge from '@/components/how-we-judge';

const icons: Record<Loudness, typeof Leaf> = { calm: Leaf, moderate: Volume1, loud: Volume2, 'very-loud': VolumeX };
const levelName: Record<Loudness, string> = { calm: 'Calm', moderate: 'Moderate', loud: 'Loud', 'very-loud': 'Very loud' };
const card = (db: number) => loudness(db) === 'calm' ? 'calm' : loudness(db) === 'moderate' ? 'moderate' : 'loud';

type Props = { locations: Place[]; threshold: number; onEvidence: (id: string) => void; onOpenPlace: (id: string) => void };
export default function HomeForecast({ locations, threshold, onEvidence, onOpenPlace }: Props) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = window.setInterval(() => setNow(new Date()), 60_000); return () => window.clearInterval(id); }, []);
  const location = useLiveLocation();
  const theme = useResolvedTheme();
  const { start } = location;
  useEffect(() => { start(); }, [start]);
  const position: LatLng | null = location.position ? { latitude: location.position.latitude, longitude: location.position.longitude } : null;
  const { place, usingFallback } = nearestPlace(locations, position);
  const origin = usingFallback ? CAMDEN_TOWN : position!;
  const current = place.noise;
  const d = dayRange(place, now);
  const today = { high: Math.max(d.high, current), low: Math.min(d.low, current) };
  const minutes = useMemo(() => nextHour(place, current, now), [place, current, now]);
  const hours = useMemo(() => hourlyForecast(place, now), [place, now]);
  const calmer = calmerNearby(locations, origin, threshold, place.id);
  const visit = visitingTimes(typicalNoiseByHour(place, dayTypeFor(now)));
  const maxMin = Math.max(...minutes.map(m => m.db), threshold) + 2;
  const locationNote = location.tracking && !location.position ? 'Finding your location…' : usingFallback ? (position ? 'You seem to be outside Camden, so we are showing Camden Town.' : location.message && location.message !== 'Finding your location…' ? `${location.message} Showing Camden Town.` : 'Showing Camden Town.') : 'Nearest place to you. Your location stays on this device.';
  return <section className="home-forecast" data-tone={card(current)} aria-label="Noise near you">
    <div className="forecast-waves" aria-hidden="true"><span /><span /><span /></div>
    <div className="forecast-now">
      <div className="forecast-eyebrow"><Navigation size={11} />My location</div>
      <h2>{place.name}</h2>
      <div className="forecast-big">{Math.round(current)}<span>dB</span></div>
      <p>Feels like: {noiseComparison(current).label}</p>
      <p>Loudest {Math.round(today.high)} dB · Quietest {Math.round(today.low)} dB</p>
      <p className="home-location-note">{locationNote}{!location.tracking && <> <button type="button" className="link-button" onClick={start}><LocateFixed size={12} />Use my location</button></>}</p>
    </div>
    <article className="forecast-panel">
      <h3><Navigation size={13} />Noise map</h3>
      <NearbyNoiseMap key={theme} places={locations} center={origin} showUser={!usingFallback} />
      <p className="privacy-note">Glows show approximate loudness: teal calm, amber moderate, orange and red loud.</p>
    </article>
    <article className="forecast-panel">
      <h3><Timer size={13} />Next hour</h3>
      <p className="forecast-sentence">{nextHourSentence(minutes, threshold)}</p>
      <div className="minute-bars" role="img" aria-label={`Forecast from ${minutes[0]?.db} to ${minutes[59]?.db} dB over 60 minutes`}>
        {minutes.map(m => <span key={m.minute} data-calm={isCalmForYou(m.db, threshold)} style={{ height: `${Math.max(6, ((m.db - 30) / (maxMin - 30)) * 100)}%` }} />)}
      </div>
      <div className="minute-axis">{['Now', '10m', '20m', '30m', '40m', '50m'].map(l => <span key={l}>{l}</span>)}</div>
    </article>
    <article className="forecast-panel">
      <h3><Clock size={13} />Hourly noise forecast</h3>
      <div className="hour-strip">{hours.map(h => { const Icon = icons[h.level]; const calm = isCalmForYou(h.db, threshold); return <div key={h.hour} className="hour-cell" data-tone={calm ? 'calm' : h.db >= 80 ? 'very-loud' : 'loud'}>
        <span>{h.isNow ? 'Now' : hourLabel(h.hour).slice(0, 2)}</span><Icon size={18} aria-label={levelName[h.level]} /><strong>{Math.round(h.db)}</strong>
      </div>; })}</div>
    </article>
    <article className="forecast-panel what-you-can-do">
      <h3><Sparkles size={13} />What you can do</h3>
      <h4>Calmer than {threshold} dB nearby right now</h4>
      {calmer.length ? <ul className="calmer-list">{calmer.map(c => <li key={c.place.id}><button type="button" onClick={() => onOpenPlace(c.place.id)}><span className="min-w-0 truncate">{c.place.name}</span><span className="font-mono">{Math.round(c.place.noise)} dB</span><span className="walk"><Footprints size={12} />{c.minutes} min walk</span></button></li>)}</ul> : <p className="privacy-note">No places are under your comfort level right now.</p>}
      <h4>Calmest time to visit here</h4>
      <p className="font-mono">{hourLabel(visit.quietStart)}–{hourLabel(visit.quietEnd)}</p>
      <div className="home-actions">
        <Link to="/measure" className="soft-link"><Mic size={15} />Measure &amp; report</Link>
        <Button variant="outline" onClick={() => onEvidence(place.id)}><Scale />Live nearby? See this street's evidence for the council</Button>
      </div>
    </article>
    <HowWeJudge />
    <p className="privacy-note forecast-note">Forecasts are simulated from typical patterns, starting from the current reading.</p>
  </section>;
}
