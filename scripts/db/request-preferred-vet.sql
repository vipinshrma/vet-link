-- Applied as migration "request_preferred_vet".
--
-- A farmer can ask for one vet by name. That vet alone sees the request for
-- 5 minutes. If they decline or the time runs out, it opens to every vet nearby
-- and the usual matching starts: matching_since is set to the moment it opens,
-- so the radius and the 10 minute limit count from there.
-- Urgent requests never wait for one vet.

ALTER TABLE service_requests
  ADD COLUMN IF NOT EXISTS preferred_technician_id uuid REFERENCES veterinarians(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS preferred_until timestamptz;

CREATE INDEX IF NOT EXISTS service_requests_preferred_technician_idx
  ON service_requests (preferred_technician_id) WHERE preferred_technician_id IS NOT NULL;

-- Online, and the app was open recently. There are no push notifications, so a
-- vet who left the switch on but closed the app would not see the request.
CREATE OR REPLACE FUNCTION public.is_vet_reachable(p_technician_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM veterinarians
    WHERE id = p_technician_id AND is_verified AND is_online
      AND last_seen_at > now() - interval '15 minutes'
  );
$function$;

REVOKE ALL ON FUNCTION public.is_vet_reachable(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_vet_reachable(uuid) TO authenticated, service_role;

-- New parameter p_technician_id. Dropped first: a second version with an extra
-- default would make calls without it ambiguous.
DROP FUNCTION IF EXISTS public.create_service_request(text, text, double precision, double precision, bigint, text, text[], text, timestamptz);

CREATE FUNCTION public.create_service_request(
  p_service_code text, p_urgency text, p_latitude double precision, p_longitude double precision,
  p_animal_id bigint DEFAULT NULL, p_description text DEFAULT NULL, p_photo_urls text[] DEFAULT '{}',
  p_address text DEFAULT NULL, p_scheduled_for timestamptz DEFAULT NULL, p_technician_id uuid DEFAULT NULL)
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

  INSERT INTO service_requests (farmer_id, animal_id, service_code, urgency, scheduled_for,
                                description, photo_urls, latitude, longitude, address, fee_npr,
                                matching_since, preferred_technician_id, preferred_until)
  VALUES (auth.uid(), p_animal_id, p_service_code, v_urgency,
          p_scheduled_for, p_description, COALESCE(p_photo_urls, '{}'),
          p_latitude, p_longitude, p_address, v_service.base_fee_npr,
          v_opens_at, v_tech.id, CASE WHEN v_tech.id IS NOT NULL THEN v_opens_at END)
  RETURNING * INTO v_row;
  RETURN v_row;
END;
$function$;

REVOKE ALL ON FUNCTION public.create_service_request(text, text, double precision, double precision, bigint, text, text[], text, timestamptz, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_service_request(text, text, double precision, double precision, bigint, text, text[], text, timestamptz, uuid) TO authenticated, service_role;

-- New column asked_for_you: true while the request waits for the caller alone.
DROP FUNCTION IF EXISTS public.available_service_requests();

CREATE FUNCTION public.available_service_requests()
RETURNS TABLE(id uuid, service_code text, service_name text, urgency text, description text,
              photo_urls text[], address text, latitude double precision, longitude double precision,
              fee_npr integer, created_at timestamptz, distance_km double precision,
              animal_species text, asked_for_you boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
#variable_conflict use_column
DECLARE
  v_tech veterinarians;
  v_lat double precision;
  v_lng double precision;
BEGIN
  PERFORM sweep_unmatched_requests();

  SELECT * INTO v_tech FROM veterinarians WHERE veterinarians.id = auth.uid();
  IF v_tech.id IS NULL OR NOT v_tech.is_verified OR NOT v_tech.is_online THEN
    RETURN;
  END IF;

  -- Reading this list shows the vet is there, even when their phone has no GPS fix.
  UPDATE veterinarians SET last_seen_at = now()
  WHERE veterinarians.id = auth.uid()
    AND (last_seen_at IS NULL OR last_seen_at < now() - interval '1 minute');

  SELECT COALESCE(v_tech.last_latitude, v_tech.base_latitude, c.latitude),
         COALESCE(v_tech.last_longitude, v_tech.base_longitude, c.longitude)
  INTO v_lat, v_lng
  FROM (SELECT 1) one LEFT JOIN clinics c ON c.id = v_tech.clinic_id;
  IF v_lat IS NULL OR v_lng IS NULL THEN RETURN; END IF;

  RETURN QUERY
  SELECT r.id, r.service_code, s.name, r.urgency, r.description, r.photo_urls, r.address,
         r.latitude, r.longitude, r.fee_npr, r.created_at,
         distance_km(v_lat, v_lng, r.latitude, r.longitude) AS distance_km,
         p.species,
         COALESCE(r.preferred_until > now(), false) AS asked_for_you
  FROM service_requests r
  JOIN service_types s ON s.code = r.service_code
  LEFT JOIN pets p ON p.id = r.animal_id
  WHERE r.status = 'matching'
    AND r.farmer_id <> auth.uid()
    AND v_tech.provider_role = ANY (s.allowed_roles)
    AND CASE
      WHEN r.preferred_until > now() THEN r.preferred_technician_id = auth.uid()
      ELSE distance_km(v_lat, v_lng, r.latitude, r.longitude) <= request_search_radius_km(r)
    END
    AND NOT EXISTS (
      SELECT 1 FROM service_request_declines d
      WHERE d.request_id = r.id AND d.technician_id = auth.uid()
    )
  ORDER BY (r.urgency = 'emergency') DESC, 14 DESC,
           distance_km(v_lat, v_lng, r.latitude, r.longitude);
END;
$function$;

REVOKE ALL ON FUNCTION public.available_service_requests() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.available_service_requests() TO authenticated, service_role;

-- The chosen vet says no: open the request to everyone nearby right away.
CREATE OR REPLACE FUNCTION public.decline_service_request(p_request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE service_requests
  SET preferred_until = now(), matching_since = now(), updated_at = now()
  WHERE id = p_request_id AND status = 'matching'
    AND preferred_technician_id = auth.uid() AND preferred_until > now();
  IF NOT FOUND THEN RAISE EXCEPTION 'wrong_state'; END IF;

  INSERT INTO service_request_declines (request_id, technician_id, reason)
  VALUES (p_request_id, auth.uid(), 'Declined')
  ON CONFLICT (request_id, technician_id)
  DO UPDATE SET reason = EXCLUDED.reason, declined_at = now();
END;
$function$;

REVOKE ALL ON FUNCTION public.decline_service_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.decline_service_request(uuid) TO authenticated, service_role;

-- Same as before, plus preferred_until: a chosen vet who accepts and then drops
-- out within the 5 minutes must not leave the request reserved for them.
CREATE OR REPLACE FUNCTION public.cancel_service_request(p_request_id uuid, p_reason text)
RETURNS service_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_row service_requests;
BEGIN
  IF coalesce(trim(p_reason), '') = '' THEN RAISE EXCEPTION 'reason_required'; END IF;

  UPDATE service_requests
  SET status = 'cancelled', cancel_reason = p_reason, cancelled_by = auth.uid(),
      closed_at = now(), updated_at = now()
  WHERE id = p_request_id AND farmer_id = auth.uid()
    AND status IN ('matching', 'accepted', 'en_route', 'unmatched')
  RETURNING * INTO v_row;
  IF v_row.id IS NOT NULL THEN RETURN v_row; END IF;

  UPDATE service_requests
  SET status = 'matching', technician_id = NULL, accepted_at = NULL, en_route_at = NULL,
      cancel_reason = p_reason, cancelled_by = auth.uid(),
      matching_since = now(), preferred_until = LEAST(preferred_until, now()), updated_at = now()
  WHERE id = p_request_id AND technician_id = auth.uid()
    AND status IN ('accepted', 'en_route')
  RETURNING * INTO v_row;
  IF v_row.id IS NULL THEN RAISE EXCEPTION 'wrong_state'; END IF;

  INSERT INTO service_request_declines (request_id, technician_id, reason)
  VALUES (p_request_id, auth.uid(), p_reason)
  ON CONFLICT (request_id, technician_id)
  DO UPDATE SET reason = EXCLUDED.reason, declined_at = now();

  RETURN v_row;
END;
$function$;
