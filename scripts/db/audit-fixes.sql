-- Fixes from the full audit: bad data the database accepted, animals under one
-- year, and deactivating or deleting an account for real.

-- 1. Animals under one year: age is in years, so a 3 month old calf is 0.25.
ALTER TABLE public.pets ALTER COLUMN age TYPE numeric(5,2);
ALTER TABLE public.pets ADD CONSTRAINT pets_age_range CHECK (age >= 0 AND age <= 100);

DROP FUNCTION public.service_request_animal(uuid);
CREATE FUNCTION public.service_request_animal(p_request_id uuid)
RETURNS TABLE(name text, species text, breed text, age numeric, gender text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT p.name, p.species, p.breed, p.age, p.gender
  FROM service_requests r
  JOIN pets p ON p.id = r.animal_id
  WHERE r.id = p_request_id
    AND (r.farmer_id = auth.uid() OR r.technician_id = auth.uid());
$function$;
REVOKE ALL ON FUNCTION public.service_request_animal(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.service_request_animal(uuid) TO authenticated;

-- 2. Bad request data.
ALTER TABLE public.service_requests
  ADD CONSTRAINT service_requests_medicine_cost_check CHECK (medicine_cost_npr >= 0),
  -- 0,0 is what a missing GPS fix looks like, not a farm.
  ADD CONSTRAINT service_requests_real_location CHECK (NOT (latitude = 0 AND longitude = 0));

-- One open request per farmer, service and animal.
CREATE UNIQUE INDEX service_requests_one_open
  ON public.service_requests (farmer_id, service_code, COALESCE(animal_id, 0))
  WHERE status IN ('matching', 'accepted', 'en_route', 'in_service');

CREATE OR REPLACE FUNCTION public.create_service_request(p_service_code text, p_urgency text, p_latitude double precision, p_longitude double precision, p_animal_id bigint DEFAULT NULL::bigint, p_description text DEFAULT NULL::text, p_photo_urls text[] DEFAULT '{}'::text[], p_address text DEFAULT NULL::text, p_scheduled_for timestamp with time zone DEFAULT NULL::timestamp with time zone, p_technician_id uuid DEFAULT NULL::uuid)
 RETURNS service_requests
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_service service_types;
  v_urgency text := CASE WHEN p_service_code = 'EMERGENCY' THEN 'emergency' ELSE p_urgency END;
  v_tech veterinarians;
  v_km double precision;
  v_opens_at timestamptz := now();
  v_row service_requests;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;

  SELECT * INTO v_service FROM service_types WHERE code = p_service_code AND is_active;
  IF v_service.code IS NULL THEN RAISE EXCEPTION 'unknown_service'; END IF;

  IF p_latitude IS NULL OR p_longitude IS NULL OR (p_latitude = 0 AND p_longitude = 0) THEN
    RAISE EXCEPTION 'bad_location';
  END IF;

  IF p_animal_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM pets WHERE id = p_animal_id AND owner_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'not_your_animal';
  END IF;

  IF p_technician_id IS NOT NULL AND v_urgency IS DISTINCT FROM 'emergency' THEN
    IF p_technician_id = auth.uid() OR NOT is_vet_reachable(p_technician_id) THEN
      RAISE EXCEPTION 'vet_unavailable';
    END IF;
    SELECT * INTO v_tech FROM veterinarians WHERE id = p_technician_id;
    IF NOT (v_tech.provider_role = ANY (v_service.allowed_roles)) THEN
      RAISE EXCEPTION 'vet_wrong_service';
    END IF;
    SELECT distance_km(COALESCE(v_tech.last_latitude, v_tech.base_latitude, c.latitude),
                       COALESCE(v_tech.last_longitude, v_tech.base_longitude, c.longitude),
                       p_latitude, p_longitude)
    INTO v_km
    FROM (SELECT 1) one LEFT JOIN clinics c ON c.id = v_tech.clinic_id;
    IF v_km IS NULL OR v_km > 15 THEN RAISE EXCEPTION 'vet_too_far'; END IF;
    v_opens_at := now() + interval '5 minutes';
  END IF;

  -- An expired request must not count as open below.
  PERFORM sweep_unmatched_requests();

  BEGIN
    INSERT INTO service_requests (farmer_id, animal_id, service_code, urgency, scheduled_for,
                                  description, photo_urls, latitude, longitude, address, fee_npr,
                                  matching_since, preferred_technician_id, preferred_until)
    VALUES (auth.uid(), p_animal_id, p_service_code, v_urgency,
            p_scheduled_for, p_description, COALESCE(p_photo_urls, '{}'),
            p_latitude, p_longitude, p_address, v_service.base_fee_npr,
            v_opens_at, v_tech.id, CASE WHEN v_tech.id IS NOT NULL THEN v_opens_at END)
    RETURNING * INTO v_row;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'duplicate_request';
  END;
  RETURN v_row;
END;
$function$;

-- 3. Deactivated accounts disappear for other people.
DROP POLICY veterinarians_select_verified ON public.veterinarians;
CREATE POLICY veterinarians_select_verified ON public.veterinarians
  FOR SELECT TO anon, authenticated
  USING (is_verified AND EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = veterinarians.id AND p.account_deactivated IS NOT TRUE
  ));

CREATE OR REPLACE FUNCTION public.vet_places()
 RETURNS TABLE(vet_id uuid, vet_name text, provider_role text, rating numeric, review_count integer, clinic_id uuid, place_name text, latitude double precision, longitude double precision, is_approximate boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT v.id, p.name, v.provider_role, v.rating::numeric, v.review_count,
         c.id, COALESCE(c.name, v.base_area),
         COALESCE(c.latitude, round(v.base_latitude::numeric, 2)::double precision),
         COALESCE(c.longitude, round(v.base_longitude::numeric, 2)::double precision),
         c.id IS NULL
  FROM veterinarians v
  JOIN profiles p ON p.id = v.id
  -- Clinics saved without a location are stored as 0,0.
  LEFT JOIN clinics c ON c.id = v.clinic_id AND c.latitude <> 0 AND c.longitude <> 0
  WHERE v.is_verified
    AND p.account_deactivated IS NOT TRUE
    AND p.privacy_location_sharing IS DISTINCT FROM false
    AND (c.id IS NOT NULL OR (v.base_latitude IS NOT NULL AND v.base_longitude IS NOT NULL))
  ORDER BY v.rating DESC NULLS LAST;
$function$;

-- A second phone that is still signed in must not put a deactivated vet back online.
CREATE OR REPLACE FUNCTION public.set_technician_status(p_online boolean, p_latitude double precision DEFAULT NULL::double precision, p_longitude double precision DEFAULT NULL::double precision)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE veterinarians
  SET is_online = p_online AND NOT EXISTS (
        SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.account_deactivated
      ),
      last_latitude  = COALESCE(p_latitude, last_latitude),
      last_longitude = COALESCE(p_longitude, last_longitude),
      last_seen_at = now()
  WHERE id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'not_a_technician'; END IF;
END;
$function$;

-- Hides the account and takes a vet offline. Signing in again undoes it (the app
-- clears account_deactivated). Refused during a visit, so nobody is left waiting.
CREATE FUNCTION public.deactivate_my_account()
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  PERFORM sweep_unmatched_requests();
  IF EXISTS (
    SELECT 1 FROM service_requests
    WHERE auth.uid() IN (farmer_id, technician_id)
      AND status IN ('matching', 'accepted', 'en_route', 'in_service')
  ) THEN
    RAISE EXCEPTION 'open_visit';
  END IF;

  UPDATE veterinarians SET is_online = false WHERE id = auth.uid();
  UPDATE profiles
  SET account_deactivated = true, account_deactivated_at = now(), updated_at = now()
  WHERE id = auth.uid();
END;
$function$;

-- Deletes the caller's account for good. Past visits belong to the other person
-- too (their earnings or their animal's history), so those rows stay, without
-- anything that says who the caller was. The app deletes the caller's photos first.
CREATE FUNCTION public.delete_my_account()
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_me uuid := auth.uid();
  v_clinic uuid;
BEGIN
  PERFORM deactivate_my_account(); -- also checks the sign-in and open visits

  SELECT clinic_id INTO v_clinic FROM veterinarians WHERE id = v_me;

  DELETE FROM appointments WHERE owner_id = v_me;
  DELETE FROM pets WHERE owner_id = v_me;
  DELETE FROM security_activity_log WHERE user_id = v_me;
  DELETE FROM service_request_declines WHERE technician_id = v_me;

  UPDATE service_requests
  SET description = NULL, photo_urls = '{}', address = NULL, animal_id = NULL,
      rating_comment = NULL,
      latitude = round(latitude::numeric, 1), longitude = round(longitude::numeric, 1)
  WHERE farmer_id = v_me;
  UPDATE service_requests SET visit_photo_urls = '{}' WHERE technician_id = v_me;

  IF EXISTS (SELECT 1 FROM service_requests WHERE technician_id = v_me) THEN
    DELETE FROM veterinarian_schedules WHERE veterinarian_id = v_me;
    DELETE FROM schedule_exceptions WHERE veterinarian_id = v_me;
    DELETE FROM time_slots WHERE veterinarian_id = v_me;
    UPDATE veterinarians
    SET specialties = '{}', experience = 0, clinic_id = NULL, is_verified = false, is_online = false,
        registration_council = NULL, registration_number = NULL, last_seen_at = NULL,
        last_latitude = NULL, last_longitude = NULL,
        base_latitude = NULL, base_longitude = NULL, base_area = NULL
    WHERE id = v_me;
  ELSE
    DELETE FROM veterinarians WHERE id = v_me;
  END IF;

  -- A clinic nobody else works at holds only this vet's address and phone.
  DELETE FROM clinics c
  WHERE c.id = v_clinic
    AND NOT EXISTS (SELECT 1 FROM veterinarians v WHERE v.clinic_id = c.id);

  IF EXISTS (SELECT 1 FROM service_requests WHERE v_me IN (farmer_id, technician_id)) THEN
    UPDATE profiles
    SET name = 'Deleted user', email = 'deleted-' || v_me || '@deleted.invalid',
        phone = NULL, photo_url = NULL
    WHERE id = v_me;
  ELSE
    DELETE FROM profiles WHERE id = v_me;
  END IF;

  DELETE FROM auth.users WHERE id = v_me;
END;
$function$;

REVOKE ALL ON FUNCTION public.deactivate_my_account() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.deactivate_my_account() TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;
