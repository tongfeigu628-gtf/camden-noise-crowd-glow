import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

// London-area bounds keep this public lookup bounded to the app's purpose.
const point = z.object({ lat: z.number().min(51.2).max(51.8), lng: z.number().min(-0.6).max(0.4) });

/** Street name for a reading away from known places. Coordinates are rounded and never stored. */
export const reverseGeocodeStreet = createServerFn({ method: 'POST' })
  .inputValidator((d: unknown) => point.parse(d))
  .handler(async ({ data }): Promise<{ street: string | null }> => {
    const { lookupStreet } = await import('./report-assist.server');
    return { street: await lookupStreet(Math.round(data.lat * 1e4) / 1e4, Math.round(data.lng * 1e4) / 1e4) };
  });

const summaryInput = z.object({
  place: z.string().min(1).max(80), db: z.number().min(20).max(130), peak: z.number().min(20).max(140),
  feelsLike: z.string().max(60), heard: z.string().max(80), when: z.string().max(60), typical: z.number().min(20).max(130).nullable(),
});
export const summarizeReading = createServerFn({ method: 'POST' })
  .inputValidator((d: unknown) => summaryInput.parse(d))
  .handler(async ({ data }): Promise<{ sentence: string | null }> => {
    const { writeSummary } = await import('./report-assist.server');
    return { sentence: await writeSummary(data) };
  });
