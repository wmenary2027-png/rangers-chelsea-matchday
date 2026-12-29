ALTER TABLE public.alert_phones ADD COLUMN kinds text[];
ALTER TABLE public.match_watch
  ADD COLUMN red_home integer NOT NULL DEFAULT 0,
  ADD COLUMN red_away integer NOT NULL DEFAULT 0,
  ADD COLUMN half_time boolean NOT NULL DEFAULT false,
  ADD COLUMN line_ups boolean NOT NULL DEFAULT false;