-- Hide a request from technicians who backed out of it.
--
-- cancel_service_request records each back-out in service_request_declines.
-- available_service_requests skips requests the caller declined, and
-- accept_service_request goes through available_service_requests, so a
-- technician cannot re-accept a job they backed out of.
--
-- Safe to run more than once.

CREATE TABLE IF NOT EXISTS public.service_request_declines (
  request_id    uuid NOT NULL REFERENCES public.service_requests(id) ON DELETE CASCADE,
  technician_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason        text,
  declined_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (request_id, technician_id)
);

-- Only SECURITY DEFINER functions touch this table. RLS on with no policies
-- means app clients cannot read or write it directly.
ALTER TABLE public.service_request_declines ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.service_request_declines FROM anon, authenticated;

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
      matching_since = now(), updated_at = now()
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

CREATE OR REPLACE FUNCTION public.available_service_requests()
RETURNS TABLE(id uuid, service_code text, service_name text, urgency text, description text,
              photo_urls text[], address text, latitude double precision, longitude double precision,
              fee_npr integer, created_at timestamp with time zone, distance_km double precision,
              animal_species text)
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

  SELECT COALESCE(v_tech.last_latitude, c.latitude), COALESCE(v_tech.last_longitude, c.longitude)
  INTO v_lat, v_lng
  FROM (SELECT 1) one LEFT JOIN clinics c ON c.id = v_tech.clinic_id;
  IF v_lat IS NULL OR v_lng IS NULL THEN RETURN; END IF;

  RETURN QUERY
  SELECT r.id, r.service_code, s.name, r.urgency, r.description, r.photo_urls, r.address,
         r.latitude, r.longitude, r.fee_npr, r.created_at,
         distance_km(v_lat, v_lng, r.latitude, r.longitude) AS distance_km,
         p.species
  FROM service_requests r
  JOIN service_types s ON s.code = r.service_code
  LEFT JOIN pets p ON p.id = r.animal_id
  WHERE r.status = 'matching'
    AND r.farmer_id <> auth.uid()
    AND v_tech.provider_role = ANY (s.allowed_roles)
    AND distance_km(v_lat, v_lng, r.latitude, r.longitude) <= request_search_radius_km(r)
    AND NOT EXISTS (
      SELECT 1 FROM service_request_declines d
      WHERE d.request_id = r.id AND d.technician_id = auth.uid()
    )
  ORDER BY (r.urgency = 'emergency') DESC, distance_km(v_lat, v_lng, r.latitude, r.longitude);
END;
$function$;
