import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { listeningOptions, reportLocations, sources } from './live-data';
import { feedbackTags } from './resident-feedback';

const input = z.object({
  location: z.enum(reportLocations.map(p => p.id) as [string, ...string[]]),
  db: z.number().min(30).max(120),
  source: z.enum(sources),
  annoyance: z.number().int().min(1).max(10),
  tag: z.enum(feedbackTags),
  comment: z.string().trim().min(1).max(200),
  deviceId: z.string().uuid(),
  listeningFrom: z.enum(listeningOptions).nullable().optional(),
  aiTag: z.enum(feedbackTags).nullable().optional(),
  aiConfidence: z.number().min(0).max(1).nullable().optional(),
  streetName: z.string().trim().max(80).nullable().optional(),
});

export type ReportWithCommentResult =
  | { ok: true; report: { id: string; created_at: string }; feedback: 'saved' | 'duplicate' | 'failed' }
  | { ok: false; reason: 'moderation' | 'error'; message: string };

/** Comments are published only after the AI check; nothing is saved when a comment is blocked. */
export const submitReportWithComment = createServerFn({ method: 'POST' })
  .inputValidator((d: unknown) => input.parse(d))
  .handler(async ({ data }): Promise<ReportWithCommentResult> => {
    const { moderateComment } = await import('./moderation.server');
    const check = await moderateComment(data.comment);
    if (!check.publishable) return { ok: false, reason: 'moderation', message: check.message };
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: report, error } = await supabaseAdmin.from('noise_reports').insert({ location: data.location, db: data.db, source: data.source, street_name: data.streetName ?? null }).select('id,created_at').single();
    if (error || !report) { console.error('Report insert failed', error); return { ok: false, reason: 'error', message: 'Report not saved. Please try again.' }; }
    const fb = await supabaseAdmin.from('resident_feedback').insert({ report_id: report.id, location: data.location, annoyance: data.annoyance, tag: data.tag, comment: data.comment, device_id: data.deviceId, listening_from: data.listeningFrom ?? null, ai_tag: data.aiTag ?? null, ai_confidence: data.aiConfidence ?? null });
    return { ok: true, report, feedback: fb.error?.code === '23505' ? 'duplicate' : fb.error ? 'failed' : 'saved' };
  });
