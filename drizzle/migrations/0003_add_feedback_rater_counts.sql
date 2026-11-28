CREATE OR REPLACE FUNCTION public.feedback_high_raters() RETURNS TABLE(location text, devices bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT location, count(DISTINCT device_id) FROM public.resident_feedback
  WHERE annoyance >= 8 AND created_at > now() - interval '28 days'
    AND created_at > COALESCE((SELECT reset_at FROM public.live_report_state WHERE id = 1), '-infinity'::timestamptz)
  GROUP BY location
$$;
REVOKE ALL ON FUNCTION public.feedback_high_raters() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.feedback_high_raters() TO anon, authenticated;