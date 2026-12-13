-- Clinic guard: stop vets from setting their clinic's rating or review count.
--
-- The clinics_update_own_vet policy lets a vet update the clinic they work at,
-- and clinics_insert_vet lets any vet add one. Without this trigger the app user
-- could write any rating or review_count. Same pattern as
-- guard_veterinarian_columns in vet-practice.sql: calls from app users
-- (authenticated / anon) cannot change these columns; SECURITY DEFINER
-- functions and the service role are not affected.
-- Safe to run more than once.

CREATE OR REPLACE FUNCTION public.guard_clinic_columns()
RETURNS trigger
LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.rating := 0;
    NEW.review_count := 0;
    RETURN NEW;
  END IF;

  NEW.rating := OLD.rating;
  NEW.review_count := OLD.review_count;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_clinic_columns ON clinics;
CREATE TRIGGER guard_clinic_columns
  BEFORE INSERT OR UPDATE ON clinics
  FOR EACH ROW EXECUTE FUNCTION guard_clinic_columns();
