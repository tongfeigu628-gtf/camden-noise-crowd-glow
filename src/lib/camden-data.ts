export type ViewMode = "noise" | "crowds";
export type NoiseProfile = "market" | "nightlife" | "street" | "traffic" | "canal";
export type Place = { id: string; name: string; type: "Shop / venue" | "Street" | "Quiet spot"; noise: number; crowds: number; coordinates: [number, number]; profile?: NoiseProfile };
export const places: Place[] = [
  { id: "ballroom", name: "Electric Ballroom", type: "Shop / venue", noise: 82, crowds: 86, coordinates: [-0.1430, 51.5395] },
  { id: "lock", name: "Camden Lock Market", type: "Shop / venue", noise: 80, crowds: 96, coordinates: [-0.1460, 51.5414] },
  { id: "high-street", name: "Camden High Street", type: "Street", noise: 76.9, crowds: 94, coordinates: [-0.1420, 51.5385] },
  { id: "stables", name: "Stables Market", type: "Shop / venue", noise: 74.8, crowds: 91, coordinates: [-0.1475, 51.5420] },
  { id: "buck", name: "Buck Street Market", type: "Shop / venue", noise: 74.5, crowds: 89, coordinates: [-0.1420, 51.5400] },
  { id: "inverness", name: "Inverness Street", type: "Street", noise: 73.8, crowds: 79, coordinates: [-0.1445, 51.5400] },
  { id: "chalk", name: "Chalk Farm Road", type: "Street", noise: 73.3, crowds: 73, coordinates: [-0.1500, 51.5430] },
  { id: "camden-road", name: "Camden Road", type: "Street", noise: 72.6, crowds: 68, coordinates: [-0.1385, 51.5410] },
  { id: "kentish", name: "Kentish Town Road", type: "Street", noise: 69.8, crowds: 62, coordinates: [-0.1410, 51.5430] },
  { id: "mornington", name: "Mornington Crescent", type: "Street", noise: 68.9, crowds: 54, coordinates: [-0.1387, 51.5343] },
  { id: "parkway", name: "Parkway", type: "Street", noise: 66.9, crowds: 47, coordinates: [-0.1460, 51.5378] },
  { id: "jamestown", name: "Jamestown Road", type: "Street", noise: 61.4, crowds: 34, coordinates: [-0.1468, 51.5398] },
  { id: "arlington", name: "Arlington Road", type: "Street", noise: 58.2, crowds: 30, coordinates: [-0.1450, 51.5372] },
  { id: "canal", name: "Regent's Canal towpath", type: "Street", noise: 61.7, crowds: 28, coordinates: [-0.1495, 51.5403] },
  { id: "quiet-towpath", name: "Canal towpath (St Pancras Way stretch)", type: "Quiet spot", noise: 55, crowds: 14, coordinates: [-0.1340, 51.5405] },
  { id: "primrose", name: "Primrose Hill", type: "Quiet spot", noise: 52, crowds: 22, coordinates: [-0.1605, 51.5395] },
  { id: "st-martins", name: "St Martin's Gardens", type: "Quiet spot", noise: 50, crowds: 10, coordinates: [-0.1395, 51.5370] },
  { id: "gloucester-gate", name: "Regent's Park (Gloucester Gate)", type: "Quiet spot", noise: 48, crowds: 12, coordinates: [-0.1468, 51.5365] },
  { id: "library", name: "Camden Town Library", type: "Quiet spot", noise: 42, crowds: 8, coordinates: [-0.1355, 51.5355] },
];
export function noiseLabel(value: number) { return value >= 80 ? "Very loud" : value >= 70 ? "Loud" : value >= 60 ? "Moderate" : "Quiet"; }
export function crowdLabel(value: number) { return value >= 85 ? "Very busy" : value >= 65 ? "Busy" : value >= 40 ? "Moderate" : "Quiet"; }
export function rankedPlaces(mode: ViewMode) { return [...places].sort((a, b) => mode === "noise" ? b.noise - a.noise : b.crowds - a.crowds); }
export function intensity(place: Place, mode: ViewMode) { const value = mode === "noise" ? place.noise : place.crowds; return value >= (mode === "noise" ? 80 : 90) ? "highest" : value >= (mode === "noise" ? 73 : 75) ? "high" : value >= (mode === "noise" ? 68 : 50) ? "medium" : "low"; }