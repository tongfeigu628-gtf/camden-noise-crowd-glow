import type { Place } from './camden-data';
import type { LatLng } from './nearby';

/** Areas offered as chips. Camden Town uses the live Camden places; the others are sample data. */
export type Area = { id: string; name: string; centre: LatLng; places: Place[] };
const p = (id: string, name: string, type: Place['type'], noise: number, crowds: number, lng: number, lat: number, profile: NonNullable<Place['profile']>): Place => ({ id, name, type, noise, crowds, coordinates: [lng, lat], profile });

export const CAMDEN_AREA_ID = 'camden';
export const areas: Area[] = [
  { id: CAMDEN_AREA_ID, name: 'Camden Town', centre: { latitude: 51.5390, longitude: -0.1426 }, places: [] },
  { id: 'kentish-town', name: 'Kentish Town', centre: { latitude: 51.5502, longitude: -0.1404 }, places: [
    p('kt-road', 'Kentish Town Road (north)', 'Street', 70.5, 60, -0.1408, 51.5505, 'traffic'),
    p('kt-forum', 'The Forum, Highgate Road', 'Shop / venue', 77, 70, -0.1428, 51.5523, 'nightlife'),
    p('kt-leighton', 'Leighton Road', 'Street', 58, 30, -0.1375, 51.5497, 'canal'),
    p('kt-fields', 'Kentish Town City Farm', 'Quiet spot', 50, 18, -0.1452, 51.5530, 'canal'),
  ] },
  { id: 'kings-cross', name: "King's Cross", centre: { latitude: 51.5310, longitude: -0.1240 }, places: [
    p('kx-euston-road', 'Euston Road at King\'s Cross', 'Street', 76, 88, -0.1235, 51.5300, 'traffic'),
    p('kx-coal-drops', 'Coal Drops Yard', 'Shop / venue', 71, 80, -0.1260, 51.5357, 'street'),
    p('kx-granary', 'Granary Square', 'Street', 66, 72, -0.1250, 51.5350, 'street'),
    p('kx-gardens', "Camley Street Natural Park", 'Quiet spot', 49, 15, -0.1275, 51.5365, 'canal'),
  ] },
  { id: 'bloomsbury', name: 'Bloomsbury', centre: { latitude: 51.5220, longitude: -0.1270 }, places: [
    p('bl-tottenham', 'Tottenham Court Road', 'Street', 74, 85, -0.1310, 51.5210, 'traffic'),
    p('bl-museum', 'Great Russell Street', 'Street', 66, 76, -0.1265, 51.5185, 'street'),
    p('bl-russell', 'Russell Square', 'Quiet spot', 55, 40, -0.1260, 51.5215, 'canal'),
    p('bl-gordon', 'Gordon Square', 'Quiet spot', 49, 20, -0.1300, 51.5245, 'canal'),
  ] },
  { id: 'holborn', name: 'Holborn', centre: { latitude: 51.5175, longitude: -0.1200 }, places: [
    p('hb-kingsway', 'Kingsway', 'Street', 75, 82, -0.1195, 51.5160, 'traffic'),
    p('hb-high-holborn', 'High Holborn', 'Street', 73, 80, -0.1185, 51.5175, 'traffic'),
    p('hb-drury', 'Drury Lane theatres', 'Shop / venue', 72, 70, -0.1220, 51.5140, 'nightlife'),
    p('hb-lincolns', "Lincoln's Inn Fields", 'Quiet spot', 52, 25, -0.1165, 51.5160, 'canal'),
  ] },
  { id: 'hampstead', name: 'Hampstead', centre: { latitude: 51.5560, longitude: -0.1780 }, places: [
    p('hs-high-street', 'Hampstead High Street', 'Street', 66, 60, -0.1770, 51.5560, 'street'),
    p('hs-heath-street', 'Heath Street', 'Street', 62, 45, -0.1785, 51.5575, 'traffic'),
    p('hs-flask', 'Flask Walk', 'Street', 56, 30, -0.1765, 51.5570, 'canal'),
    p('hs-heath', 'Hampstead Heath', 'Quiet spot', 45, 20, -0.1650, 51.5610, 'canal'),
  ] },
];
export const areaById = (id: string | undefined) => areas.find(a => a.id === id) ?? areas[0]!;
/** The place the Outlook (and a non-Camden Today) follows: the area's busiest street. */
export const mainPlace = (places: Place[]) => [...places].sort((a, b) => b.noise - a.noise).find(p => p.type === 'Street') ?? places[0]!;

/** Nearest area by straight-line distance to each centre; also reports how far the user is from Camden Town. */
export function nearestArea(from: LatLng): { area: Area; km: number; kmFromCamden: number; far: boolean } {
  const d = (a: LatLng) => { const R = 6371, r = Math.PI / 180; const dLat = (a.latitude - from.latitude) * r, dLng = (a.longitude - from.longitude) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(from.latitude * r) * Math.cos(a.latitude * r) * Math.sin(dLng / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const ranked = areas.map(area => ({ area, km: d(area.centre) })).sort((a, b) => a.km - b.km);
  const best = ranked[0]!;
  return { area: best.area, km: best.km, kmFromCamden: d(areas[0]!.centre), far: best.km > 2 };
}
