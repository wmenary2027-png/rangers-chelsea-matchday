CREATE TABLE public.device_sync (
  code_hash text PRIMARY KEY,
  settings jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.device_sync TO service_role;
ALTER TABLE public.device_sync ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.sync_attempts (
  caller text NOT NULL,
  window_start timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 1,
  PRIMARY KEY (caller, window_start)
);
CREATE INDEX sync_attempts_window_start_idx ON public.sync_attempts (window_start);
GRANT ALL ON public.sync_attempts TO service_role;
ALTER TABLE public.sync_attempts ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.count_sync_attempt(p_caller text)
RETURNS integer
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  w timestamptz := to_timestamp(floor(extract(epoch FROM now()) / 600) * 600);
  n integer;
BEGIN
  DELETE FROM public.sync_attempts WHERE window_start < now() - interval '1 day';
  INSERT INTO public.sync_attempts (caller, window_start) VALUES (p_caller, w)
  ON CONFLICT (caller, window_start) DO UPDATE SET attempts = public.sync_attempts.attempts + 1
  RETURNING attempts INTO n;
  RETURN n;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.count_sync_attempt(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.count_sync_attempt(text) TO service_role;