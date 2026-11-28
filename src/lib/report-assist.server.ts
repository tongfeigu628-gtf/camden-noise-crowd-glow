import { generateResponse, GatewayError } from '@lovable.dev/ai-gateway';
const GATEWAY_URL = 'https://connector-gateway.lovable.dev/google_maps';

export async function lookupStreet(lat: number, lng: number): Promise<string | null> {
  const lovable = process.env['LOVABLE_API_KEY']; const maps = process.env['GOOGLE_MAPS_API_KEY'];
  if (!lovable || !maps) { console.error('Missing Google Maps connector credentials'); return null; }
  try {
    const res = await fetch(`${GATEWAY_URL}/maps/api/geocode/json?latlng=${lat},${lng}&result_type=route`, { headers: { Authorization: `Bearer ${lovable}`, 'X-Connection-Api-Key': maps } });
    if (!res.ok) { console.error(`Geocode failed [${res.status}]: ${await res.text()}`); return null; }
    const body = await res.json() as { results?: { address_components?: { long_name: string; types: string[] }[] }[] };
    const route = body.results?.[0]?.address_components?.find(c => c.types.includes('route'))?.long_name;
    return route ? route.slice(0, 80) : null;
  } catch (e) { console.error('Geocode error', e); return null; }
}

export async function writeSummary(d: { place: string; db: number; peak: number; feelsLike: string; heard: string; when: string; typical: number | null }): Promise<string | null> {
  try {
    const response = await generateResponse({
      model: 'openai/gpt-6.1-sol',
      instructions: 'Write ONE short plain-English sentence (max 20 words) summarising a phone noise reading for local residents. Mention how busy/loud it sounds and, if a typical level is given, whether it is louder or quieter than usual for this time. No numbers, no legal claims, no emojis.',
      input: [{ role: 'user', content: JSON.stringify(d) }],
    });
    const text = response.output.flatMap(i => i.type === 'message' ? i.content : []).map(p => p.type === 'output_text' ? p.text : '').join('').trim();
    return text ? text.slice(0, 200) : null;
  } catch (error) {
    console.error('Summary failed', error instanceof GatewayError ? { code: error.code, status: error.httpStatus } : error);
    return null;
  }
}
