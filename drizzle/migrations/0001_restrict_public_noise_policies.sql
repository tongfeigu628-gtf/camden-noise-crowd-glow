ALTER POLICY "Submit anonymous readings" ON public.noise_reports
WITH CHECK (
  location IN ('venue','ballroom','lock','high-street','stables','buck','inverness','chalk','camden-road','kentish','mornington','parkway','canal')
  AND db >= 30 AND db <= 120
  AND source IN ('music','crowds','busking','traffic','construction','talking')
  AND created_at = now()
);
ALTER POLICY "Public reset signal" ON public.live_report_state
USING (id = 1);