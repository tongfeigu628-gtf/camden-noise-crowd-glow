import { useEffect, useRef, useState } from 'react';
import type { Place } from '@/lib/camden-data';
import { loadGoogleMaps, googleTokenColor } from '@/lib/google-map-loader';
import { loudness } from '@/lib/noise-forecast';
import type { LatLng } from '@/lib/nearby';

const tone = (db: number) => ({ calm: '--calm', moderate: '--amber', loud: '--primary', 'very-loud': '--loud' })[loudness(db)];

/** Precipitation-map style card: nearby places glow by loudness around the user's dot. */
export default function NearbyNoiseMap({ places, center, showUser }: { places: Place[]; center: LatLng; showUser: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const [ready, setReady] = useState(false); const [failed, setFailed] = useState(false);
  useEffect(() => { let off = false; void loadGoogleMaps().then(maps => { if (off || !el.current) return;
    map.current = new maps.Map(el.current, { center: { lat: center.latitude, lng: center.longitude }, zoom: 15, renderingType: maps.RenderingType.RASTER, colorScheme: maps.ColorScheme.LIGHT, mapTypeId: maps.MapTypeId.ROADMAP, disableDefaultUI: true, clickableIcons: false, gestureHandling: 'cooperative', styles: [
      { elementType: 'geometry', stylers: [{ color: googleTokenColor('--map-surface') }] },
      { elementType: 'labels.text.fill', stylers: [{ color: googleTokenColor('--muted-foreground') }] },
      { elementType: 'labels.text.stroke', stylers: [{ color: googleTokenColor('--map-surface') }] },
      { featureType: 'road', elementType: 'geometry', stylers: [{ color: googleTokenColor('--map-road') }] },
      { featureType: 'water', elementType: 'geometry', stylers: [{ color: googleTokenColor('--map-water') }] },
      { featureType: 'poi', stylers: [{ visibility: 'off' }] },
    ] }); setReady(true);
  }).catch(() => { if (!off) setFailed(true); }); return () => { off = true; map.current = null; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { map.current?.panTo({ lat: center.latitude, lng: center.longitude }); }, [center.latitude, center.longitude]);
  useEffect(() => {
    const m = map.current; if (!ready || !m) return;
    const shapes: { setMap: (m: null) => void }[] = [];
    for (const p of places) {
      const color = googleTokenColor(tone(p.noise)); const center = { lat: p.coordinates[1], lng: p.coordinates[0] };
      const base = 25 + Math.max(0, p.noise - 40) * 2;
      // Two soft rings approximate a glow on the raster map.
      shapes.push(new google.maps.Circle({ map: m, center, radius: base * 1.6, fillColor: color, fillOpacity: 0.12, strokeOpacity: 0, clickable: false }));
      shapes.push(new google.maps.Circle({ map: m, center, radius: base, fillColor: color, fillOpacity: 0.3, strokeOpacity: 0, clickable: false }));
    }
    if (showUser) shapes.push(new google.maps.Marker({ map: m, position: { lat: center.latitude, lng: center.longitude }, title: 'You are here', zIndex: 1000, icon: { path: google.maps.SymbolPath.CIRCLE, scale: 7, fillColor: googleTokenColor('--location'), fillOpacity: 1, strokeColor: '#ffffff', strokeWeight: 3 } }));
    return () => shapes.forEach(s => s.setMap(null));
  }, [ready, places, center.latitude, center.longitude, showUser]);
  return <div className="nearby-map-wrap">
    <div ref={el} className="nearby-map" aria-label="Noise map around you" role="region" />
    {failed && <p className="nearby-map-failed">Map unavailable right now.</p>}
  </div>;
}
