-- VetLink: every vet-role profile gets a veterinarians row.
-- Safe to run more than once. Inserts only; never updates or deletes.
--
-- Why rows were missing: the three real vets signed up in Aug 2025, when the
-- app created profile and vet rows from the client; the vet insert failed and
-- nothing retried it. handle_new_user (rls-and-signup.sql) covers signups made
-- since, but only when the auth metadata says userType = 'veterinarian', and
-- not for profiles inserted or switched to a vet some other way.
--
-- 1. Trigger on profiles: on insert, or when user_type changes to
--    'veterinarian', add the vet row with safe defaults. SECURITY DEFINER, so
--    guard_veterinarian_columns lets it through and RLS does not block it.
--    profiles has no technician marker, so provider_role is always 'vet' here;
--    the vet picks technician later in the practice screen.

CREATE OR REPLACE FUNCTION public.ensure_veterinarian_row()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.user_type = 'veterinarian'
     AND (TG_OP = 'INSERT' OR OLD.user_type IS DISTINCT FROM NEW.user_type) THEN
    INSERT INTO public.veterinarians
      (id, specialties, experience, rating, review_count, is_verified, provider_role, created_at, updated_at)
    VALUES
      (NEW.id, '{}', 0, 0, 0, false, 'vet', now(), now())
    ON CONFLICT (id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS ensure_veterinarian_row ON public.profiles;
CREATE TRIGGER ensure_veterinarian_row
  AFTER INSERT OR UPDATE OF user_type ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.ensure_veterinarian_row();

-- 2. Backfill vet profiles that have no vet row.
--    Only profiles that still have an auth user: the leftover profiles of the
--    wiped India seed vets (7e700000-...) have none, cannot sign in, and are
--    left alone on purpose.
INSERT INTO public.veterinarians
  (id, specialties, experience, rating, review_count, is_verified, provider_role, created_at, updated_at)
SELECT p.id, '{}', 0, 0, 0, false, 'vet', now(), now()
FROM public.profiles p
JOIN auth.users u ON u.id = p.id
WHERE p.user_type = 'veterinarian'
  AND NOT EXISTS (SELECT 1 FROM public.veterinarians v WHERE v.id = p.id)
ON CONFLICT (id) DO NOTHING;
