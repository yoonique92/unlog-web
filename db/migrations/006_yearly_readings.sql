BEGIN;
CREATE TABLE public.yearly_readings (
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  year integer NOT NULL CHECK (year BETWEEN 1000 AND 9999),
  love text NOT NULL,
  career text NOT NULL,
  profile_key text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('preview','paid')),
  result jsonb CHECK (jsonb_typeof(result) = 'object'),
  basis jsonb CHECK (jsonb_typeof(basis) = 'array'),
  lease_id uuid,
  lease_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(user_id, year, love, career, profile_key, kind),
  CHECK ((result IS NULL) = (basis IS NULL))
);
ALTER TABLE public.yearly_readings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.yearly_readings FROM PUBLIC;
COMMIT;
