CREATE TABLE public.match_summaries (
  match_id text PRIMARY KEY,
  club text NOT NULL CHECK (club IN ('rangers', 'chelsea')),
  league text NOT NULL,
  kick_off timestamptz NOT NULL,
  summary text,
  failed_reason text,
  queued_at timestamptz NOT NULL DEFAULT now(),
  written_at timestamptz
);
CREATE INDEX match_summaries_waiting_idx ON public.match_summaries (kick_off DESC) WHERE summary IS NULL AND failed_reason IS NULL;
GRANT SELECT ON public.match_summaries TO anon, authenticated;
GRANT ALL ON public.match_summaries TO service_role;
ALTER TABLE public.match_summaries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read written summaries" ON public.match_summaries FOR SELECT TO anon, authenticated USING (summary IS NOT NULL);

CREATE TABLE public.summary_job (
  id text PRIMARY KEY CHECK (id = 'summaries'),
  lease_until timestamptz,
  listed_at timestamptz,
  paused_reason text,
  resume_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.summary_job TO service_role;
ALTER TABLE public.summary_job ENABLE ROW LEVEL SECURITY;
INSERT INTO public.summary_job (id) VALUES ('summaries');