-- Vets without a clinic, and columns a vet must not set on their own row.
-- Run after service-requests.sql and request-closeout.sql.

-- ---------------------------------------------------------------------------
-- 1. Base location: where a farm-visit vet works from when they have no clinic
-- ---------------------------------------------------------------------------
ALTER TABLE veterinarians ADD COLUMN IF NOT EXISTS base_latitude double precision;
ALTER TABLE veterinarians ADD COLUMN IF NOT EXISTS base_longitude double precision;
-- What the vet typed or what the phone reported, e.g. "Bharatpur, Chitwan"
ALTER TABLE veterinarians ADD COLUMN IF NOT EXISTS base_area text;

-- ---------------------------------------------------------------------------
-- 2. Guard: veterinarians_write_own lets a vet write any column of their row.
--    From the app they may not verify themselves or set their own rating, and
--    changing role or registration sends them back for verification.
--    Server functions (owner postgres) and staff in SQL are not limited.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_veterinarian_columns()
RETURNS trigger
LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.is_verified := false;
    NEW.rating := 0;
    NEW.review_count := 0;
    RETURN NEW;
  END IF;

  NEW.rating := OLD.rating;
  NEW.review_count := OLD.review_count;
  IF NEW.provider_role IS DISTINCT FROM OLD.provider_role
     OR NEW.registration_number IS DISTINCT FROM OLD.registration_number
     OR NEW.registration_council IS DISTINCT FROM OLD.registration_council THEN
    NEW.is_verified := false;
  ELSE
    NEW.is_verified := OLD.is_verified;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_veterinarian_columns ON veterinarians;
CREATE TRIGGER guard_veterinarian_columns
  BEFORE INSERT OR UPDATE ON veterinarians
  FOR EACH ROW EXECUTE FUNCTION guard_veterinarian_columns();

-- ---------------------------------------------------------------------------
-- 3. Matching: live phone location, then base location, then clinic
--    (same as the live version, which skips requests this technician backed out of)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.available_service_requests()
RETURNS TABLE (
  id uuid, service_code text, service_name text, urgency text, description text,
  photo_urls text[], address text, latitude double precision, longitude double precision,
  fee_npr integer, created_at timestamptz, distance_km double precision, animal_species text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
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

  -- Fall back to the base location, then the clinic, when the app has not sent one yet.
  SELECT COALESCE(v_tech.last_latitude, v_tech.base_latitude, c.latitude),
         COALESCE(v_tech.last_longitude, v_tech.base_longitude, c.longitude)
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
$$;
