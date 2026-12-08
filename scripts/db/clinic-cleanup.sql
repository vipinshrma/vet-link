-- VetLink: clean up bad clinic rows.
-- Run the WHOLE file in the Supabase SQL editor (one transaction).
--
-- These three clinics were saved by the old vet setup screen, which stored a
-- hard-coded point (40.7128, 74.006: a spot in Kyrgyzstan) instead of the
-- clinic's address:
--   1c5f1974-5bdd-4e8f-b6ba-6ba25d06cbdd  "Test"         city "Test"
--   7a043d9f-574f-4e85-b72c-4ff012cf9a1b  "Test Clinic"  city "Bharatpur"
--   d7ca7141-3a39-4e22-a80f-dc6d5a3516c4  "ClinicTest"   city "Dsfsfdfd"
-- One vet (f9624d5a-...) works at "Test", and three cancelled appointments
-- point at it. Those rows are kept; only their clinic link is cleared.
--
-- THE DELETE BELOW CANNOT BE UNDONE.

-- 1. Unlink rows that point at the junk clinics
UPDATE veterinarians SET clinic_id = NULL
WHERE clinic_id IN ('1c5f1974-5bdd-4e8f-b6ba-6ba25d06cbdd',
                    '7a043d9f-574f-4e85-b72c-4ff012cf9a1b',
                    'd7ca7141-3a39-4e22-a80f-dc6d5a3516c4');

UPDATE appointments SET clinic_id = NULL
WHERE clinic_id IN ('1c5f1974-5bdd-4e8f-b6ba-6ba25d06cbdd',
                    '7a043d9f-574f-4e85-b72c-4ff012cf9a1b',
                    'd7ca7141-3a39-4e22-a80f-dc6d5a3516c4');

-- 2. Delete the junk clinics
DELETE FROM clinics
WHERE id IN ('1c5f1974-5bdd-4e8f-b6ba-6ba25d06cbdd',
             '7a043d9f-574f-4e85-b72c-4ff012cf9a1b',
             'd7ca7141-3a39-4e22-a80f-dc6d5a3516c4');

-- 3. "Pet And Paw" is in Sector 71, SAS Nagar (Mohali) but was stored in Delhi.
--    Point from Mapbox geocoding of its saved address.
UPDATE clinics SET latitude = 30.703705, longitude = 76.70939, updated_at = now()
WHERE id = '326505be-0762-4b0c-8799-e38744eaf57b';

-- 4. Reject impossible coordinates from now on
ALTER TABLE clinics DROP CONSTRAINT IF EXISTS clinics_latitude_range;
ALTER TABLE clinics ADD CONSTRAINT clinics_latitude_range
  CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90);
ALTER TABLE clinics DROP CONSTRAINT IF EXISTS clinics_longitude_range;
ALTER TABLE clinics ADD CONSTRAINT clinics_longitude_range
  CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180);

-- Check: should return 0 junk clinics and the fixed Pet And Paw point
SELECT
  (SELECT count(*) FROM clinics WHERE latitude = 40.7128 AND longitude = 74.006) AS junk_left,
  (SELECT latitude || ', ' || longitude FROM clinics
   WHERE id = '326505be-0762-4b0c-8799-e38744eaf57b') AS pet_and_paw;
