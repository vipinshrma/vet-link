-- Demo only: turn a test account into a verified technician standing in Bharatpur,
-- so the technician screens can be tried in the app.
-- 1. Use a Veterinarian account (sign up as one in the app, or the test vet on the sign-in screen).
-- 2. Put its email below and run this in the Supabase SQL editor.
-- Real providers are verified by an admin (step 6), never by this script.

DO $$
DECLARE
  v_email text := 'PUT-TEST-EMAIL-HERE';
  v_id uuid;
BEGIN
  SELECT id INTO v_id FROM profiles WHERE email = v_email AND user_type = 'veterinarian';
  IF v_id IS NULL THEN
    RAISE EXCEPTION 'No veterinarian account with email %. Sign up in the app as a Veterinarian first.', v_email;
  END IF;

  -- Sign-up creates the veterinarians row, but scripts/seed/nepal-reset.sql wipes
  -- them, so create it when it is missing.
  INSERT INTO veterinarians (id, specialties, experience, rating, review_count,
                             provider_role, is_verified, is_online,
                             registration_council, registration_number,
                             last_latitude, last_longitude, last_seen_at)
  VALUES (v_id, '{}', 0, 0, 0,
          'technician', true, false,
          'Demo', 'DEMO-TEST',
          27.6833, 84.4333, now())
  ON CONFLICT (id) DO UPDATE
  SET provider_role = 'technician', is_verified = true, is_online = false,
      registration_council = 'Demo', registration_number = 'DEMO-TEST',
      last_latitude = 27.6833, last_longitude = 84.4333, last_seen_at = now();

  -- Test accounts often never open the confirmation email.
  UPDATE auth.users SET email_confirmed_at = COALESCE(email_confirmed_at, now()) WHERE id = v_id;
END $$;

SELECT p.email, p.name, v.provider_role, v.is_verified, v.is_online, v.last_latitude, v.last_longitude
FROM veterinarians v JOIN profiles p ON p.id = v.id
WHERE p.email = 'PUT-TEST-EMAIL-HERE';
