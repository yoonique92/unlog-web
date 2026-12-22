BEGIN;
ALTER TABLE public.yearly_readings DROP CONSTRAINT yearly_readings_kind_check;
ALTER TABLE public.yearly_readings ADD CONSTRAINT yearly_readings_kind_check
  CHECK (kind IN ('preview','paid') OR (kind='plan' AND love='' AND career=''));
COMMIT;
