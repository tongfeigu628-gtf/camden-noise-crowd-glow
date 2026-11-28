CREATE TABLE public.live_report_state (id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1), reset_at timestamptz NOT NULL DEFAULT '1970-01-01');
GRANT SELECT ON public.live_report_state TO anon, authenticated;
GRANT ALL ON public.live_report_state TO service_role;
ALTER TABLE public.live_report_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reset signal" ON public.live_report_state FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.live_report_state (id) VALUES (1);
CREATE TABLE public.noise_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 location text NOT NULL DEFAULT 'venue' CHECK (location IN ('venue','ballroom','lock','high-street','stables','buck','inverness','chalk','camden-road','kentish','mornington','parkway','canal')),
 db numeric NOT NULL DEFAULT 70 CHECK (db >= 30 AND db <= 120),
 source text NOT NULL DEFAULT 'talking' CHECK (source IN ('music','crowds','busking','traffic','construction','talking')),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.noise_reports TO anon, authenticated;
GRANT ALL ON public.noise_reports TO service_role;
ALTER TABLE public.noise_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public active readings" ON public.noise_reports FOR SELECT TO anon, authenticated USING (created_at > (SELECT reset_at FROM public.live_report_state WHERE id = 1));
CREATE POLICY "Submit anonymous readings" ON public.noise_reports FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE INDEX noise_reports_recent_idx ON public.noise_reports (created_at DESC);
CREATE FUNCTION public.stamp_noise_report() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$ BEGIN NEW.created_at := now(); RETURN NEW; END $$;
CREATE TRIGGER stamp_noise_report BEFORE INSERT ON public.noise_reports FOR EACH ROW EXECUTE FUNCTION public.stamp_noise_report();
ALTER PUBLICATION supabase_realtime ADD TABLE public.noise_reports;
ALTER PUBLICATION supabase_realtime ADD TABLE public.live_report_state;
CREATE FUNCTION public.noise_live_summary() RETURNS TABLE(location text, report_count bigint, average_db numeric) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$ SELECT r.location, count(*), round(avg(r.db),1) FROM public.noise_reports r WHERE r.created_at > now() - interval '10 minutes' GROUP BY r.location $$;
REVOKE ALL ON FUNCTION public.noise_live_summary() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.noise_live_summary() TO anon, authenticated, service_role;