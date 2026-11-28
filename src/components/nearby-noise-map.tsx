import { useEffect, useRef, useState } from 'react';
import type { Place } from '@/lib/camden-data';
import { loadGoogleMaps, googleTokenColor } from '@/lib/google-map-loader';
import { haloRadius, markerSize, noiseTone, toneVar } from '@/lib/noise-scale';
import type { LatLng } from '@/lib/nearby';

/** Precipitation-map style card: nearby places shown as clean markers coloured by the shared scale. */
export default function NearbyNoiseMap({ places, center, showUser, user, threshold, hidden = [] }: { places: Place[]; center: LatLng; showUser: boolean; user?: LatLng | null; threshold: number; hidden?: string[] }) {
  const hiddenKey = hidden.join(',');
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
    class Dot extends google.maps.OverlayView {
      p: Place; el: HTMLDivElement;
      constructor(p: Place, el: HTMLDivElement) { super(); this.p = p; this.el = el; }
      override onAdd() { this.getPanes()?.overlayLayer.append(this.el); }
      override draw() { const pt = this.getProjection()?.fromLatLngToDivPixel(new google.maps.LatLng(this.p.coordinates[1], this.p.coordinates[0])); if (!pt) return; this.el.style.left = `${pt.x}px`; this.el.style.top = `${pt.y}px`; }
      override onRemove() { this.el.remove(); }
    }
    for (const p of places) {
      const el = document.createElement('div'); el.className = 'noise-marker google-glow'; el.title = `${p.name} · ${Math.round(p.noise)} dB`;
      el.dataset['tone'] = noiseTone(p.noise, threshold, hiddenKey.split(',').includes(p.id)); el.dataset['place'] = p.id;
      el.style.setProperty('--size', `${markerSize(p.noise)}px`);
      const o = new Dot(p, el); o.setMap(m); shapes.push(o);
      shapes.push(new google.maps.Circle({ map: m, center: { lat: p.coordinates[1], lng: p.coordinates[0] }, radius: haloRadius(p.noise), fillColor: googleTokenColor(toneVar[el.dataset['tone'] as keyof typeof toneVar]), fillOpacity: 0.22, strokeOpacity: 0, strokeWeight: 0, clickable: false }));
    }
    const me = user ?? center;
    return () => shapes.forEach(s => s.setMap(null));
  }, [ready, places, center.latitude, center.longitude, showUser, user?.latitude, user?.longitude, threshold, hiddenKey]);
  return <div className="nearby-map-wrap">
    <div ref={el} className="nearby-map" aria-label="Noise map around you" role="region" />
    {failed && <p className="nearby-map-failed">Map unavailable right now.</p>}
  </div>;
}
