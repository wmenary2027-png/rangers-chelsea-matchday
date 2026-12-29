CREATE TABLE public.match_watch (
  club text PRIMARY KEY CHECK (club IN ('rangers', 'chelsea')),
  match_id text,
  league text,
  kick_off timestamptz,
  state text NOT NULL DEFAULT 'none',
  home_name text NOT NULL DEFAULT '',
  away_name text NOT NULL DEFAULT '',
  at_home boolean NOT NULL DEFAULT true,
  competition text NOT NULL DEFAULT '',
  home_score integer NOT NULL DEFAULT 0,
  away_score integer NOT NULL DEFAULT 0,
  looked_up_at timestamptz NOT NULL DEFAULT 'epoch',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.match_watch TO service_role;
ALTER TABLE public.match_watch ENABLE ROW LEVEL SECURITY;
INSERT INTO public.match_watch (club) VALUES ('rangers'), ('chelsea');