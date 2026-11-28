import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Footprints, Navigation } from 'lucide-react';
import type { Place } from '@/lib/camden-data';
import type { ResidentSignals } from '@/lib/comfort';
import { noiseComparison } from '@/lib/comfort-guidance';
import { noiseTone } from '@/lib/noise-scale';
import { dayTypeFor } from '@/lib/noise-forecast';
import { hourLabel, typicalNoiseByHour } from '@/lib/place-history';
import { CAMDEN_TOWN, placePoint, type LatLng } from '@/lib/nearby';
import { appleMapsUrl, calmPlacesNear, calmUntil, distanceLabel, walkingDirectionsUrl } from '@/lib/calm-places';
import { useLiveLocation } from '@/hooks/use-live-location';
import type { FeedbackItem } from '@/lib/resident-feedback';
import { DualFigures } from '@/components/resident-feedback';
import NearbyNoiseMap from '@/components/nearby-noise-map';

const FIRST = 5;

/** Places calm for you, shown directly under the count; client-only values (clock, location) load after mount. */
export default function CalmPlacesList({ places, threshold, signals, feedback }: { places: Place[]; threshold: number; signals: ResidentSignals; feedback: FeedbackItem[] }) {
  const [now, setNow] = useState<Date | null>(null);
  const [ios, setIos] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const location = useLiveLocation();
  const { start } = location;
  useEffect(() => { setNow(new Date()); setIos(/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)); start(); const id = window.setInterval(() => setNow(new Date()), 60_000); return () => window.clearInterval(id); }, [start]);
  const user: LatLng | null = location.position ? { latitude: location.position.latitude, longitude: location.position.longitude } : null;
  const from = user ?? CAMDEN_TOWN;
  const list = useMemo(() => calmPlacesNear(places, threshold, signals, from), [places, threshold, signals, from.latitude, from.longitude]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!now || !list.length) return null;
  const shown = all ? list : list.slice(0, FIRST);
  return <div className="calm-list">
    <p className="calm-list-from">{user ? 'Distances from you' : 'Distances from Camden Town'} · straight-line walking estimate</p>
    <ul>{shown.map(({ place, metres, minutes }) => {
      const tone = noiseTone(place.noise, threshold);
      const expanded = open === place.id;
      const [lng, lat] = place.coordinates;
      return <li key={place.id} className="calm-card" data-open={expanded}>
        <button type="button" className="calm-card-head" aria-expanded={expanded} aria-controls={`calm-${place.id}`} onClick={() => setOpen(expanded ? null : place.id)}>
          <span className="calm-card-name">{place.name}</span>
          <span className="calm-card-db"><i data-tone={tone} />{Math.round(place.noise)} dB</span>
          <span className="calm-card-feels">Feels like {noiseComparison(place.noise).label}</span>
          <span className="calm-card-walk"><Footprints size={12} />{distanceLabel(metres)} · {minutes} min walk</span>
          <span className="calm-card-until">{calmUntil(place, now, threshold)}</span>
          <ChevronDown className="calm-card-chevron" size={16} aria-hidden="true" />
        </button>
        {expanded && <div id={`calm-${place.id}`} className="calm-card-body">
          <NearbyNoiseMap places={[place]} center={placePoint(place)} showUser={!!user} user={user} threshold={threshold} />
          <div className="calm-strip" role="img" aria-label={`Typical noise by hour at ${place.name}`}>
            {typicalNoiseByHour(place, dayTypeFor(now)).map(h => <span key={h.hour} data-tone={noiseTone(h.db, threshold)} data-now={h.hour === now.getHours()} title={`${hourLabel(h.hour)} · ${Math.round(h.db)} dB`} />)}
          </div>
          <div className="calm-strip-axis" aria-hidden="true"><span>00</span><span>12</span><span>23</span></div>
          <DualFigures measured={place.noise} items={feedback} location={place.id} />
          <a className="walk-button" href={walkingDirectionsUrl(lat, lng)} target="_blank" rel="noopener noreferrer"><Navigation size={18} />Walk there</a>
          {ios && <a className="apple-maps-link" href={appleMapsUrl(lat, lng)} target="_blank" rel="noopener noreferrer">Open in Apple Maps</a>}
        </div>}
      </li>;
    })}</ul>
    {list.length > FIRST && <button type="button" className="calm-show-all" onClick={() => setAll(v => !v)}>{all ? 'Show fewer' : `Show all ${list.length}`}</button>}
  </div>;
}
