DROP POLICY IF EXISTS "Anyone can read match summaries" ON public.match_summaries;
DROP POLICY IF EXISTS "Anyone can read the summary job state" ON public.summary_job;
REVOKE SELECT ON public.match_summaries FROM anon, authenticated;
REVOKE SELECT ON public.summary_job FROM anon, authenticated;