-- Fixes from the Supabase security and performance advisors (2026-12-13).
-- Safe to run more than once.

-- 1. Signed-out visitors could read every vet's profile row, including email,
--    phone and account settings, because profiles_select_vets allowed anon.
--    The app reads profiles only after sign-in, so limit it to signed-in users.
ALTER POLICY profiles_select_vets ON public.profiles TO authenticated;

-- 2. Trigger functions were callable over /rest/v1/rpc. They only run as
--    triggers, so nobody needs EXECUTE on them.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.ensure_veterinarian_row() FROM PUBLIC, anon, authenticated;

-- 3. Pin search_path on helper functions so a caller cannot shadow the
--    tables and functions they use.
ALTER FUNCTION public.distance_km(double precision, double precision, double precision, double precision)
  SET search_path = public;
ALTER FUNCTION public.request_search_radius_km(public.service_requests)
  SET search_path = public;
ALTER FUNCTION public.generate_time_slots(uuid, date, date)
  SET search_path = public;

-- 4. Index foreign keys used in joins and RLS checks.
CREATE INDEX IF NOT EXISTS appointments_owner_id_idx ON public.appointments (owner_id);
CREATE INDEX IF NOT EXISTS appointments_pet_id_idx ON public.appointments (pet_id);
CREATE INDEX IF NOT EXISTS appointments_veterinarian_id_idx ON public.appointments (veterinarian_id);
CREATE INDEX IF NOT EXISTS pets_owner_id_idx ON public.pets (owner_id);
CREATE INDEX IF NOT EXISTS security_activity_log_user_id_idx ON public.security_activity_log (user_id);
CREATE INDEX IF NOT EXISTS service_request_declines_technician_id_idx ON public.service_request_declines (technician_id);
CREATE INDEX IF NOT EXISTS service_requests_service_code_idx ON public.service_requests (service_code);
CREATE INDEX IF NOT EXISTS time_slots_appointment_id_idx ON public.time_slots (appointment_id);
CREATE INDEX IF NOT EXISTS veterinarians_clinic_id_idx ON public.veterinarians (clinic_id);
