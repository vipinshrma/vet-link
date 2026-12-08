-- ===========================================================================
-- VetLink: wipe development data, keep real accounts
-- ===========================================================================
-- Run in the Supabase SQL editor of the project the app uses
-- (check the project ref in the dashboard URL matches SUPABASE_URL in .env).
-- Run the WHOLE file (no text selected).
--
-- This file does not assume every table exists. If a table was never created
-- on this project (for example `reviews`), it is skipped with a notice instead
-- of failing the run.
--
-- What this does:
--   1. Snapshots every table it can find into schema `seed_backup`.
--   2. Deletes all service requests, appointments and reviews.
--   3. Deletes every seeded provider (@vetlink-seed.test auth users), which
--      cascades to their profiles, veterinarian rows and schedules.
--   4. Deletes all clinics.
--
-- What this keeps, on purpose:
--   * Real auth users and their profiles (you can still sign in).
--   * Their pets. Delete those separately if you want a bare demo account.
--
-- Storage files are NOT touched: photos under request-<userid>/ and
-- pet-<petid>/ stay in the bucket. Empty the bucket in the dashboard if the
-- old demo photos bother you.
-- ===========================================================================

BEGIN;

CREATE SCHEMA IF NOT EXISTS seed_backup;

-- 1. Backup every table that exists -----------------------------------------
DO $$
DECLARE
  t text;
  tbls text[] := ARRAY['service_requests','appointments','reviews',
                       'veterinarian_schedules','veterinarians','clinics',
                       'pets','profiles','service_types'];
BEGIN
  FOREACH t IN ARRAY tbls LOOP
    IF to_regclass('public.' || t) IS NULL THEN
      RAISE NOTICE 'skip backup, table missing: %', t;
    ELSE
      IF to_regclass('seed_backup.' || t) IS NOT NULL THEN
        EXECUTE format('DROP TABLE seed_backup.%I', t);
      END IF;
      EXECUTE format('CREATE TABLE seed_backup.%I AS SELECT * FROM public.%I', t, t);
    END IF;
  END LOOP;
END $$;

DO $$ BEGIN
  IF to_regclass('seed_backup.seed_users') IS NOT NULL THEN
    DROP TABLE seed_backup.seed_users;
  END IF;
END $$;
CREATE TABLE seed_backup.seed_users AS
  SELECT id, email, created_at FROM auth.users WHERE email LIKE '%@vetlink-seed.test';
-- 2. History rows first (they reference vets and clinics) --------------------
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['service_requests','appointments','reviews'] LOOP
    IF to_regclass('public.' || t) IS NULL THEN
      RAISE NOTICE 'skip delete, table missing: %', t;
    ELSE
      EXECUTE format('DELETE FROM public.%I', t);
    END IF;
  END LOOP;
END $$;

-- 3. Providers: auth.users cascades to profiles -> veterinarians -> schedules
DELETE FROM auth.users WHERE email LIKE '%@vetlink-seed.test';

-- 4. Anything left without an auth user -------------------------------------
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['veterinarians','veterinarian_schedules','clinics'] LOOP
    IF to_regclass('public.' || t) IS NOT NULL THEN
      EXECUTE format('DELETE FROM public.%I', t);
    END IF;
  END LOOP;
END $$;

COMMIT;

-- 5. Report: counts per table, plus how many real accounts survived ---------
DO $$
DECLARE
  t text;
  n bigint;
BEGIN
  FOREACH t IN ARRAY ARRAY['service_requests','appointments','reviews',
                           'veterinarians','clinics','veterinarian_schedules',
                           'profiles','pets'] LOOP
    IF to_regclass('public.' || t) IS NULL THEN
      RAISE NOTICE '% %', rpad(t, 24), 'missing (not on this project)';
    ELSE
      EXECUTE format('SELECT count(*) FROM public.%I', t) INTO n;
      RAISE NOTICE '% %', rpad(t, 24), n;
    END IF;
  END LOOP;

  SELECT count(*) INTO n FROM auth.users WHERE email LIKE '%@vetlink-seed.test';
  RAISE NOTICE '% %', rpad('seed_users_left', 24), n;
END $$;

-- ---------------------------------------------------------------------------
-- To undo the wipe, restore the child tables first. Only restore a table if
-- its backup exists (check: SELECT tablename FROM pg_tables WHERE schemaname='seed_backup';)
--
--   INSERT INTO service_requests       SELECT * FROM seed_backup.service_requests;
--   INSERT INTO appointments           SELECT * FROM seed_backup.appointments;
--   INSERT INTO reviews                SELECT * FROM seed_backup.reviews;
--   INSERT INTO veterinarian_schedules SELECT * FROM seed_backup.veterinarian_schedules;
--   INSERT INTO veterinarians          SELECT * FROM seed_backup.veterinarians;
--   INSERT INTO clinics                SELECT * FROM seed_backup.clinics;
--   INSERT INTO pets                   SELECT * FROM seed_backup.pets;
--
-- Auth users cannot be restored by INSERT (passwords and identities live in
-- other auth tables). If you need a seeded provider back, re-run the seed
-- file instead. Drop the schema when you are happy:
--
--   DROP SCHEMA seed_backup CASCADE;
-- ---------------------------------------------------------------------------
