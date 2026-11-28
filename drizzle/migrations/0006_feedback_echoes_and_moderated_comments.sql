CREATE TABLE public.feedback_echoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feedback_key text NOT NULL CHECK (feedback_key ~ '^(sample-[a-z-]+-[0-9]{1,3}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$'),
  device_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (feedback_key, device_id)
);
GRANT INSERT (feedback_key, device_id) ON public.feedback_echoes TO anon, authenticated;
GRANT ALL ON public.feedback_echoes TO service_role;
ALTER TABLE public.feedback_echoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can add one echo per device" ON public.feedback_echoes FOR INSERT TO anon, authenticated WITH CHECK (true AND char_length(feedback_key) <= 60);

CREATE OR REPLACE FUNCTION public.feedback_echo_counts()
RETURNS TABLE(feedback_key text, people bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT e.feedback_key, count(DISTINCT e.device_id)
  FROM public.feedback_echoes e
  WHERE e.created_at > COALESCE((SELECT reset_at FROM public.live_report_state WHERE id = 1), '-infinity'::timestamptz)
  GROUP BY e.feedback_key
$$;
REVOKE ALL ON FUNCTION public.feedback_echo_counts() FROM public;
GRANT EXECUTE ON FUNCTION public.feedback_echo_counts() TO anon, authenticated, service_role;

DROP POLICY "Add feedback for a recent matching report" ON public.resident_feedback;
CREATE POLICY "Add feedback for a recent matching report" ON public.resident_feedback
FOR INSERT TO anon, authenticated
WITH CHECK (
  annoyance BETWEEN 1 AND 10
  AND tag = ANY (ARRAY['Low hum / bass','Music','Voices / crowds','Traffic','Busking','Construction'])
  AND comment IS NULL
  AND report_id IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.noise_reports r
    WHERE r.id = resident_feedback.report_id
      AND r.location = resident_feedback.location
      AND r.created_at > now() - interval '1 hour'
  )
);