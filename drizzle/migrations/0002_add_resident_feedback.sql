ALTER TABLE public.noise_reports DROP CONSTRAINT noise_reports_location_check;
ALTER TABLE public.noise_reports ADD CONSTRAINT noise_reports_location_check CHECK (location = ANY (ARRAY['venue','ballroom','lock','high-street','stables','buck','inverness','chalk','camden-road','kentish','mornington','parkway','canal','arlington','jamestown']));

CREATE TABLE public.resident_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid REFERENCES public.noise_reports(id),
  location text NOT NULL CHECK (location = ANY (ARRAY['venue','ballroom','lock','high-street','stables','buck','inverness','chalk','camden-road','kentish','mornington','parkway','canal','arlington','jamestown'])),
  annoyance smallint NOT NULL CHECK (annoyance BETWEEN 1 AND 10),
  tag text NOT NULL CHECK (tag = ANY (ARRAY['Low hum / bass','Music','Voices / crowds','Traffic','Busking','Construction'])),
  comment text CHECK (comment IS NULL OR char_length(comment) <= 200),
  device_id uuid NOT NULL,
  night_key date NOT NULL DEFAULT ((now() AT TIME ZONE 'Europe/London') - interval '7 hours')::date,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE OR REPLACE FUNCTION public.resident_feedback_set_night() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.created_at := now();
  NEW.night_key := ((now() AT TIME ZONE 'Europe/London') - interval '7 hours')::date;
  RETURN NEW;
END $$;
CREATE TRIGGER resident_feedback_night BEFORE INSERT ON public.resident_feedback FOR EACH ROW EXECUTE FUNCTION public.resident_feedback_set_night();
CREATE UNIQUE INDEX resident_feedback_once_per_night ON public.resident_feedback (device_id, location, night_key);

GRANT INSERT (report_id, location, annoyance, tag, comment, device_id) ON public.resident_feedback TO anon, authenticated;
GRANT SELECT (id, location, annoyance, tag, comment, created_at) ON public.resident_feedback TO anon, authenticated;
GRANT ALL ON public.resident_feedback TO service_role;
ALTER TABLE public.resident_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read feedback since the last reset" ON public.resident_feedback FOR SELECT TO anon, authenticated
  USING (created_at > COALESCE((SELECT reset_at FROM public.live_report_state WHERE id = 1), '-infinity'::timestamptz));
CREATE POLICY "Anyone can add feedback" ON public.resident_feedback FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.noise_measured_28d() RETURNS TABLE(location text, average_db numeric, report_count bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT location, round(avg(db), 1), count(*) FROM public.noise_reports WHERE created_at > now() - interval '28 days' GROUP BY location
$$;
GRANT EXECUTE ON FUNCTION public.noise_measured_28d() TO anon, authenticated;