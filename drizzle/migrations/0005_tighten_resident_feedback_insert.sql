DROP POLICY "Anyone can add feedback" ON public.resident_feedback;
CREATE POLICY "Add feedback for a recent matching report" ON public.resident_feedback
FOR INSERT TO anon, authenticated
WITH CHECK (
  annoyance BETWEEN 1 AND 10
  AND tag = ANY (ARRAY['Low hum / bass','Music','Voices / crowds','Traffic','Busking','Construction'])
  AND (comment IS NULL OR char_length(comment) <= 200)
  AND report_id IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.noise_reports r
    WHERE r.id = resident_feedback.report_id
      AND r.location = resident_feedback.location
      AND r.created_at > now() - interval '1 hour'
  )
);