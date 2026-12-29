CREATE TABLE public.alert_phones (
  token text PRIMARY KEY,
  platform text NOT NULL CHECK (platform IN ('android', 'ios')),
  rangers boolean NOT NULL DEFAULT false,
  chelsea boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX alert_phones_rangers_idx ON public.alert_phones (token) WHERE rangers;
CREATE INDEX alert_phones_chelsea_idx ON public.alert_phones (token) WHERE chelsea;
GRANT ALL ON public.alert_phones TO service_role;
ALTER TABLE public.alert_phones ENABLE ROW LEVEL SECURITY;