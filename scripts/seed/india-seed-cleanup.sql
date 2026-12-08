-- Removes the sample India data added by scripts/seed/india-seed-1-clinics.sql and india-seed-2-vets.sql.
-- Deleting the auth users cascades to profiles -> veterinarians -> schedules.
-- Appointments that point at seed vets or clinics are removed first.
BEGIN;
DELETE FROM appointments
WHERE veterinarian_id::text LIKE '7e700000-0000-4000-8000-%'
   OR clinic_id::text LIKE 'c1a1c000-0000-4000-8000-%';
DELETE FROM auth.users WHERE id::text LIKE '7e700000-0000-4000-8000-%';
DELETE FROM clinics WHERE id::text LIKE 'c1a1c000-0000-4000-8000-%';
COMMIT;
