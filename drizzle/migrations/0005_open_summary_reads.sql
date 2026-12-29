DROP POLICY "Anyone can read written summaries" ON public.match_summaries;
CREATE POLICY "Anyone can read match summaries" ON public.match_summaries FOR SELECT TO anon, authenticated USING (true);
GRANT SELECT ON public.summary_job TO anon, authenticated;
CREATE POLICY "Anyone can read the summary job state" ON public.summary_job FOR SELECT TO anon, authenticated USING (true);