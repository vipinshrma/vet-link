-- VetLink: row level security and the signup trigger.
-- Run the WHOLE file in the Supabase SQL editor. The editor runs it as one
-- transaction, so any error rolls everything back. Safe to run more than once.
--
-- Before this file, the publishable key in the app could read every row of
-- profiles, pets, appointments and the other tables without signing in.
-- After it:
--   * clinics, veterinarians, schedules and time slots are readable by anyone
--     (the vet directory and the map need that before sign-in);
--   * vet profiles are readable by anyone; pet owner profiles only by
--     themselves and by vets they have an appointment with;
--   * pets and appointments are visible to their owner and to the vet on
--     the appointment;
--   * each user writes only their own rows.
-- Storage policies are not changed; uploads already work.

-- ---------------------------------------------------------------------------
-- 1. Signup trigger: create the profile (and the vet row) for every new user.
--    The app no longer inserts these itself; with email confirmation it has no
--    session at that point, and RLS would reject the insert.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  meta jsonb := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  kind text := COALESCE(meta->>'userType', 'pet-owner');
BEGIN
  BEGIN
    INSERT INTO public.profiles (id, email, name, phone, user_type, created_at, updated_at)
    VALUES (NEW.id, NEW.email, COALESCE(meta->>'name', ''), meta->>'phone', kind, now(), now())
    ON CONFLICT (id) DO NOTHING;

    IF kind = 'veterinarian' THEN
      INSERT INTO public.veterinarians (id, specialties, experience, rating, review_count)
      VALUES (NEW.id, '{}', 0, 0, 0)
      ON CONFLICT (id) DO NOTHING;
    END IF;
  EXCEPTION WHEN others THEN
    -- Never block the signup itself; the vet setup screen can still fill the rows.
    RAISE WARNING 'handle_new_user failed for %: %', NEW.id, SQLERRM;
  END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Helper for policies: is the signed-in user a vet?
CREATE OR REPLACE FUNCTION public.is_veterinarian()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND user_type = 'veterinarian'
  );
$$;

-- ---------------------------------------------------------------------------
-- 2. Turn on RLS
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinics                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.veterinarians          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.veterinarian_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_exceptions    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_slots             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_activity_log  ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- 3. profiles
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()));

DROP POLICY IF EXISTS profiles_select_vets ON public.profiles;
CREATE POLICY profiles_select_vets ON public.profiles
  FOR SELECT TO anon, authenticated
  USING (user_type = 'veterinarian');

DROP POLICY IF EXISTS profiles_select_my_clients ON public.profiles;
CREATE POLICY profiles_select_my_clients ON public.profiles
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM appointments a
    WHERE a.owner_id = profiles.id AND a.veterinarian_id = (SELECT auth.uid())
  ));

DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = (SELECT auth.uid()));

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

-- ---------------------------------------------------------------------------
-- 4. pets
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS pets_owner_all ON public.pets;
CREATE POLICY pets_owner_all ON public.pets
  FOR ALL TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS pets_select_vet ON public.pets;
CREATE POLICY pets_select_vet ON public.pets
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM appointments a
    WHERE a.pet_id = pets.id AND a.veterinarian_id = (SELECT auth.uid())
  ));

-- ---------------------------------------------------------------------------
-- 5. appointments
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS appointments_select_party ON public.appointments;
CREATE POLICY appointments_select_party ON public.appointments
  FOR SELECT TO authenticated
  USING (owner_id = (SELECT auth.uid()) OR veterinarian_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS appointments_insert_owner ON public.appointments;
CREATE POLICY appointments_insert_owner ON public.appointments
  FOR INSERT TO authenticated
  WITH CHECK (owner_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS appointments_update_party ON public.appointments;
CREATE POLICY appointments_update_party ON public.appointments
  FOR UPDATE TO authenticated
  USING (owner_id = (SELECT auth.uid()) OR veterinarian_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()) OR veterinarian_id = (SELECT auth.uid()));

-- ---------------------------------------------------------------------------
-- 6. clinics: anyone reads; vets add clinics and edit the one they work at
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS clinics_select_all ON public.clinics;
CREATE POLICY clinics_select_all ON public.clinics
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS clinics_insert_vet ON public.clinics;
CREATE POLICY clinics_insert_vet ON public.clinics
  FOR INSERT TO authenticated
  WITH CHECK (public.is_veterinarian());

DROP POLICY IF EXISTS clinics_update_own_vet ON public.clinics;
CREATE POLICY clinics_update_own_vet ON public.clinics
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM veterinarians v
    WHERE v.id = (SELECT auth.uid()) AND v.clinic_id = clinics.id
  ));

-- ---------------------------------------------------------------------------
-- 7. veterinarians, schedules, exceptions: anyone reads; the vet edits their own
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS veterinarians_select_all ON public.veterinarians;
CREATE POLICY veterinarians_select_all ON public.veterinarians
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS veterinarians_write_own ON public.veterinarians;
CREATE POLICY veterinarians_write_own ON public.veterinarians
  FOR ALL TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

DROP POLICY IF EXISTS schedules_select_all ON public.veterinarian_schedules;
CREATE POLICY schedules_select_all ON public.veterinarian_schedules
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS schedules_write_own ON public.veterinarian_schedules;
CREATE POLICY schedules_write_own ON public.veterinarian_schedules
  FOR ALL TO authenticated
  USING (veterinarian_id = (SELECT auth.uid()))
  WITH CHECK (veterinarian_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS exceptions_select_all ON public.schedule_exceptions;
CREATE POLICY exceptions_select_all ON public.schedule_exceptions
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS exceptions_write_own ON public.schedule_exceptions;
CREATE POLICY exceptions_write_own ON public.schedule_exceptions
  FOR ALL TO authenticated
  USING (veterinarian_id = (SELECT auth.uid()))
  WITH CHECK (veterinarian_id = (SELECT auth.uid()));

-- ---------------------------------------------------------------------------
-- 8. time_slots
--    The vet manages their own slots. A pet owner may mark a free slot booked,
--    and may free a slot that matches one of their own appointments (cancel).
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS slots_select_all ON public.time_slots;
CREATE POLICY slots_select_all ON public.time_slots
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS slots_write_own_vet ON public.time_slots;
CREATE POLICY slots_write_own_vet ON public.time_slots
  FOR ALL TO authenticated
  USING (veterinarian_id = (SELECT auth.uid()))
  WITH CHECK (veterinarian_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS slots_book_free ON public.time_slots;
CREATE POLICY slots_book_free ON public.time_slots
  FOR UPDATE TO authenticated
  USING (is_booked = false);

DROP POLICY IF EXISTS slots_release_own_booking ON public.time_slots;
CREATE POLICY slots_release_own_booking ON public.time_slots
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM appointments a
    WHERE a.owner_id = (SELECT auth.uid())
      AND a.veterinarian_id = time_slots.veterinarian_id
      AND a.appointment_date = time_slots.slot_date
      AND a.start_time = time_slots.start_time
  ));

-- ---------------------------------------------------------------------------
-- 9. security_activity_log: each user sees and adds only their own rows
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS activity_select_own ON public.security_activity_log;
CREATE POLICY activity_select_own ON public.security_activity_log
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS activity_insert_own ON public.security_activity_log;
CREATE POLICY activity_insert_own ON public.security_activity_log
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

-- ---------------------------------------------------------------------------
-- Check: every row should say rls_enabled = true
-- ---------------------------------------------------------------------------
SELECT relname AS table_name, relrowsecurity AS rls_enabled
FROM pg_class
WHERE relnamespace = 'public'::regnamespace
  AND relname IN ('profiles','pets','appointments','clinics','veterinarians',
                  'veterinarian_schedules','schedule_exceptions','time_slots',
                  'security_activity_log')
ORDER BY relname;
