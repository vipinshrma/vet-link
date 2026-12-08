-- VetLink step 1: service catalog, service requests and live matching.
-- Run the WHOLE file in the Supabase SQL editor (one transaction). Safe to run
-- more than once. Needs scripts/db/rls-and-signup.sql to have run first.
--
-- How a request moves:
--   matching -> accepted -> en_route -> in_service -> completed
--   side exits: unmatched (nobody accepted in time), cancelled
--   (paid, rated and disputed come with payments in step 4)
--
-- The app never writes service_requests directly. Every change goes through
-- one of the functions below, so the fee, the status order and the
-- "first accept wins" lock live in one place.
--
-- In this demo the existing account types stand in for the new ones:
-- a 'pet-owner' profile is the farmer, a veterinarians row is the technician.

-- ---------------------------------------------------------------------------
-- 1. Technician fields on veterinarians
-- ---------------------------------------------------------------------------
ALTER TABLE veterinarians ADD COLUMN IF NOT EXISTS provider_role text NOT NULL DEFAULT 'vet';
ALTER TABLE veterinarians DROP CONSTRAINT IF EXISTS veterinarians_provider_role_check;
ALTER TABLE veterinarians ADD CONSTRAINT veterinarians_provider_role_check
  CHECK (provider_role IN ('vet', 'technician'));
ALTER TABLE veterinarians ADD COLUMN IF NOT EXISTS registration_council text;
ALTER TABLE veterinarians ADD COLUMN IF NOT EXISTS registration_number text;
ALTER TABLE veterinarians ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false;
ALTER TABLE veterinarians ADD COLUMN IF NOT EXISTS is_online boolean NOT NULL DEFAULT false;
ALTER TABLE veterinarians ADD COLUMN IF NOT EXISTS last_latitude double precision;
ALTER TABLE veterinarians ADD COLUMN IF NOT EXISTS last_longitude double precision;
ALTER TABLE veterinarians ADD COLUMN IF NOT EXISTS last_seen_at timestamptz;

-- Pets become "animals": allow livestock species too.
DO $$
DECLARE c record;
BEGIN
  FOR c IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.pets'::regclass AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%species%'
  LOOP
    EXECUTE format('ALTER TABLE public.pets DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- 2. Service catalog (v1 subset from the MVP doc). Fees are placeholders in NPR.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS service_types (
  code          text PRIMARY KEY,
  name          text NOT NULL,
  name_ne       text,
  category      text NOT NULL CHECK (category IN ('livestock', 'pet', 'emergency')),
  base_fee_npr  integer NOT NULL CHECK (base_fee_npr >= 0),
  allowed_roles text[] NOT NULL DEFAULT ARRAY['vet', 'technician'],
  sort_order    integer NOT NULL DEFAULT 0,
  is_active     boolean NOT NULL DEFAULT true
);

INSERT INTO service_types (code, name, category, base_fee_npr, allowed_roles, sort_order) VALUES
  ('A1',  'General health check-up',                     'livestock', 300, ARRAY['vet','technician'], 1),
  ('A2',  'Vaccination',                                 'livestock', 250, ARRAY['vet','technician'], 2),
  ('A3',  'Deworming',                                   'livestock', 200, ARRAY['vet','technician'], 3),
  ('A4',  'Treatment of sick animal',                    'livestock', 400, ARRAY['vet','technician'], 4),
  ('A5',  'Mastitis diagnosis and treatment',            'livestock', 400, ARRAY['vet','technician'], 5),
  ('A6',  'Wound dressing / first aid',                  'livestock', 300, ARRAY['vet','technician'], 6),
  ('A7',  'Fever, bloat, diarrhea or breathing problem', 'livestock', 400, ARRAY['vet','technician'], 7),
  ('A8',  'Artificial insemination (AI)',                'livestock', 500, ARRAY['vet','technician'], 8),
  ('A9',  'Pregnancy diagnosis (PD)',                    'livestock', 300, ARRAY['vet','technician'], 9),
  ('A10', 'Birthing help',                               'livestock', 600, ARRAY['vet','technician'], 10),
  ('B1',  'General pet check-up',                        'pet',       400, ARRAY['vet'],              11),
  ('B2',  'Pet vaccination',                             'pet',       500, ARRAY['vet','technician'], 12),
  ('B3',  'Pet deworming',                               'pet',       300, ARRAY['vet','technician'], 13),
  ('B4',  'Skin, mange, tick and flea treatment',        'pet',       500, ARRAY['vet'],              14),
  ('B5',  'Pet emergency care / injury',                 'pet',       800, ARRAY['vet'],              15),
  ('EMERGENCY', 'Emergency visit',                       'emergency', 800, ARRAY['vet','technician'], 0)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name, category = EXCLUDED.category,
  allowed_roles = EXCLUDED.allowed_roles, sort_order = EXCLUDED.sort_order;
-- (base_fee_npr is not overwritten on re-run, so fees edited later are kept)

ALTER TABLE service_types ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS service_types_select_all ON service_types;
CREATE POLICY service_types_select_all ON service_types
  FOR SELECT TO anon, authenticated USING (true);

-- ---------------------------------------------------------------------------
-- 3. Service requests
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS service_requests (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id        uuid NOT NULL REFERENCES profiles(id),
  animal_id        bigint,
  service_code     text NOT NULL REFERENCES service_types(code),
  urgency          text NOT NULL CHECK (urgency IN ('emergency', 'scheduled')),
  scheduled_for    timestamptz,
  description      text,
  photo_urls       text[] NOT NULL DEFAULT '{}',
  latitude         double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude        double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  address          text,
  status           text NOT NULL DEFAULT 'matching' CHECK (status IN
                     ('matching','accepted','en_route','in_service','completed',
                      'paid','rated','unmatched','cancelled','disputed')),
  technician_id    uuid REFERENCES veterinarians(id),
  fee_npr          integer NOT NULL,
  medicine_cost_npr integer,
  visit_notes      text,
  visit_photo_urls text[] NOT NULL DEFAULT '{}',
  cancel_reason    text,
  cancelled_by     uuid,
  created_at       timestamptz NOT NULL DEFAULT now(),
  matching_since   timestamptz NOT NULL DEFAULT now(),
  accepted_at      timestamptz,
  en_route_at      timestamptz,
  started_at       timestamptz,
  completed_at     timestamptz,
  closed_at        timestamptz,
  updated_at       timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS matching_since timestamptz NOT NULL DEFAULT now();
CREATE INDEX IF NOT EXISTS service_requests_status_idx ON service_requests (status, matching_since);
CREATE INDEX IF NOT EXISTS service_requests_farmer_idx ON service_requests (farmer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS service_requests_tech_idx   ON service_requests (technician_id, created_at DESC);

ALTER TABLE service_requests ENABLE ROW LEVEL SECURITY;
-- Read only: the farmer who asked and the technician who accepted.
-- Open requests reach technicians through available_service_requests().
-- No insert/update policies: writes go through the functions below.
DROP POLICY IF EXISTS service_requests_select_party ON service_requests;
CREATE POLICY service_requests_select_party ON service_requests
  FOR SELECT TO authenticated
  USING (farmer_id = (SELECT auth.uid()) OR technician_id = (SELECT auth.uid()));

-- Live status for both apps
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'service_requests'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.service_requests;
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 4. Matching rules
--    Search radius: emergency 15 km, scheduled 5 km; doubles after 5 minutes.
--    After 10 minutes with no accept, the request is unmatched (admin calls).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.distance_km(lat1 double precision, lng1 double precision,
                                              lat2 double precision, lng2 double precision)
RETURNS double precision
LANGUAGE sql IMMUTABLE
AS $$
  SELECT 6371 * 2 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ));
$$;

CREATE OR REPLACE FUNCTION public.request_search_radius_km(r service_requests)
RETURNS double precision
LANGUAGE sql STABLE
AS $$
  SELECT (CASE WHEN r.urgency = 'emergency' THEN 15 ELSE 5 END)
       * (CASE WHEN now() - r.matching_since >= interval '5 minutes' THEN 2 ELSE 1 END);
$$;

-- Mark requests nobody took as unmatched. Called by the functions below, so no
-- scheduler is needed for the demo.
CREATE OR REPLACE FUNCTION public.sweep_unmatched_requests()
RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public
AS $$
  UPDATE service_requests
  SET status = 'unmatched', updated_at = now()
  WHERE status = 'matching' AND matching_since < now() - interval '10 minutes';
$$;

-- ---------------------------------------------------------------------------
-- 5. Farmer: create a request. The fee comes from service_types, not the app.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_service_request(
  p_service_code text,
  p_urgency      text,
  p_latitude     double precision,
  p_longitude    double precision,
  p_animal_id    bigint DEFAULT NULL,
  p_description  text DEFAULT NULL,
  p_photo_urls   text[] DEFAULT '{}',
  p_address      text DEFAULT NULL,
  p_scheduled_for timestamptz DEFAULT NULL
)
RETURNS service_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_fee integer;
  v_row service_requests;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;

  SELECT base_fee_npr INTO v_fee FROM service_types
  WHERE code = p_service_code AND is_active;
  IF v_fee IS NULL THEN RAISE EXCEPTION 'unknown_service'; END IF;

  IF p_animal_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM pets WHERE id = p_animal_id AND owner_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'not_your_animal';
  END IF;

  INSERT INTO service_requests (farmer_id, animal_id, service_code, urgency, scheduled_for,
                                description, photo_urls, latitude, longitude, address, fee_npr)
  VALUES (auth.uid(), p_animal_id, p_service_code,
          CASE WHEN p_service_code = 'EMERGENCY' THEN 'emergency' ELSE p_urgency END,
          p_scheduled_for, p_description, COALESCE(p_photo_urls, '{}'),
          p_latitude, p_longitude, p_address, v_fee)
  RETURNING * INTO v_row;
  RETURN v_row;
END;
$$;

-- ---------------------------------------------------------------------------
-- 6. Technician: go online/offline and report position
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_technician_status(
  p_online    boolean,
  p_latitude  double precision DEFAULT NULL,
  p_longitude double precision DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE veterinarians
  SET is_online = p_online,
      last_latitude  = COALESCE(p_latitude, last_latitude),
      last_longitude = COALESCE(p_longitude, last_longitude),
      last_seen_at = now()
  WHERE id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'not_a_technician'; END IF;
END;
$$;

-- ---------------------------------------------------------------------------
-- 7. Technician: open requests they may take, nearest first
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

  -- Fall back to the clinic location when the app has not sent one yet.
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
  ORDER BY (r.urgency = 'emergency') DESC, distance_km(v_lat, v_lng, r.latitude, r.longitude);
END;
$$;

-- ---------------------------------------------------------------------------
-- 8. Technician: accept. The first accept wins; later ones get 'already_taken'.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.accept_service_request(p_request_id uuid)
RETURNS service_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_row service_requests;
BEGIN
  PERFORM sweep_unmatched_requests();

  IF NOT EXISTS (
    SELECT 1 FROM available_service_requests() a WHERE a.id = p_request_id
  ) THEN
    IF EXISTS (SELECT 1 FROM service_requests WHERE id = p_request_id AND status <> 'matching') THEN
      RAISE EXCEPTION 'already_taken';
    END IF;
    RAISE EXCEPTION 'not_available';
  END IF;

  UPDATE service_requests
  SET status = 'accepted', technician_id = auth.uid(), accepted_at = now(), updated_at = now()
  WHERE id = p_request_id AND status = 'matching'
  RETURNING * INTO v_row;

  IF v_row.id IS NULL THEN RAISE EXCEPTION 'already_taken'; END IF;
  RETURN v_row;
END;
$$;

-- ---------------------------------------------------------------------------
-- 9. Technician: move an accepted job forward
--    accepted -> en_route -> in_service -> completed (with notes and medicine)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.advance_service_request(
  p_request_id uuid,
  p_status     text,
  p_visit_notes text DEFAULT NULL,
  p_medicine_cost_npr integer DEFAULT NULL,
  p_visit_photo_urls text[] DEFAULT NULL
)
RETURNS service_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_row service_requests;
  v_from text;
BEGIN
  v_from := CASE p_status
    WHEN 'en_route'   THEN 'accepted'
    WHEN 'in_service' THEN 'en_route'
    WHEN 'completed'  THEN 'in_service'
  END;
  IF v_from IS NULL THEN RAISE EXCEPTION 'bad_status'; END IF;

  UPDATE service_requests
  SET status = p_status,
      en_route_at  = CASE WHEN p_status = 'en_route'   THEN now() ELSE en_route_at END,
      started_at   = CASE WHEN p_status = 'in_service' THEN now() ELSE started_at END,
      completed_at = CASE WHEN p_status = 'completed'  THEN now() ELSE completed_at END,
      visit_notes       = COALESCE(p_visit_notes, visit_notes),
      medicine_cost_npr = COALESCE(p_medicine_cost_npr, medicine_cost_npr),
      visit_photo_urls  = COALESCE(p_visit_photo_urls, visit_photo_urls),
      updated_at = now()
  WHERE id = p_request_id AND technician_id = auth.uid() AND status = v_from
  RETURNING * INTO v_row;

  IF v_row.id IS NULL THEN RAISE EXCEPTION 'wrong_state'; END IF;
  RETURN v_row;
END;
$$;

-- ---------------------------------------------------------------------------
-- 10. Either side: cancel before the visit starts, with a reason
--     Farmer: while matching, accepted or en_route. Technician: accepted or en_route.
--     A technician cancel sends the request back to matching for others.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cancel_service_request(p_request_id uuid, p_reason text)
RETURNS service_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_row service_requests;
BEGIN
  IF coalesce(trim(p_reason), '') = '' THEN RAISE EXCEPTION 'reason_required'; END IF;

  -- Farmer cancels: the request ends.
  UPDATE service_requests
  SET status = 'cancelled', cancel_reason = p_reason, cancelled_by = auth.uid(),
      closed_at = now(), updated_at = now()
  WHERE id = p_request_id AND farmer_id = auth.uid()
    AND status IN ('matching', 'accepted', 'en_route', 'unmatched')
  RETURNING * INTO v_row;
  IF v_row.id IS NOT NULL THEN RETURN v_row; END IF;

  -- Technician backs out: the request goes back to matching with a fresh clock.
  UPDATE service_requests
  SET status = 'matching', technician_id = NULL, accepted_at = NULL, en_route_at = NULL,
      cancel_reason = p_reason, cancelled_by = auth.uid(),
      matching_since = now(), updated_at = now()
  WHERE id = p_request_id AND technician_id = auth.uid()
    AND status IN ('accepted', 'en_route')
  RETURNING * INTO v_row;
  IF v_row.id IS NULL THEN RAISE EXCEPTION 'wrong_state'; END IF;
  RETURN v_row;
END;
$$;

-- ---------------------------------------------------------------------------
-- 11. Farmer: my requests (also sweeps, so a stale request shows as unmatched)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.my_service_requests()
RETURNS SETOF service_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  PERFORM sweep_unmatched_requests();
  RETURN QUERY
  SELECT * FROM service_requests
  WHERE farmer_id = auth.uid() OR technician_id = auth.uid()
  ORDER BY created_at DESC;
END;
$$;

-- Only signed-in users may call these
REVOKE ALL ON FUNCTION public.create_service_request(text, text, double precision, double precision, bigint, text, text[], text, timestamptz) FROM anon, public;
REVOKE ALL ON FUNCTION public.set_technician_status(boolean, double precision, double precision) FROM anon, public;
REVOKE ALL ON FUNCTION public.available_service_requests() FROM anon, public;
REVOKE ALL ON FUNCTION public.accept_service_request(uuid) FROM anon, public;
REVOKE ALL ON FUNCTION public.advance_service_request(uuid, text, text, integer, text[]) FROM anon, public;
REVOKE ALL ON FUNCTION public.cancel_service_request(uuid, text) FROM anon, public;
REVOKE ALL ON FUNCTION public.my_service_requests() FROM anon, public;
REVOKE ALL ON FUNCTION public.sweep_unmatched_requests() FROM anon, public;
GRANT EXECUTE ON FUNCTION public.create_service_request(text, text, double precision, double precision, bigint, text, text[], text, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_technician_status(boolean, double precision, double precision) TO authenticated;
GRANT EXECUTE ON FUNCTION public.available_service_requests() TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_service_request(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.advance_service_request(uuid, text, text, integer, text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_service_request(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.my_service_requests() TO authenticated;

-- ---------------------------------------------------------------------------
-- 12. Demo data: the seeded India vets become verified technicians, online,
--     standing at their clinic. (Seed IDs only; real vets stay unverified.)
-- ---------------------------------------------------------------------------
UPDATE veterinarians v
SET is_verified = true, is_online = true, provider_role = 'technician',
    registration_council = 'Demo', registration_number = 'DEMO-' || right(v.id::text, 4),
    last_latitude = c.latitude, last_longitude = c.longitude, last_seen_at = now()
FROM clinics c
WHERE c.id = v.clinic_id AND v.id::text LIKE '7e700000-0000-4000-8000-%';

-- Check: 16 services, and how many demo technicians are ready
SELECT
  (SELECT count(*) FROM service_types) AS services,
  (SELECT count(*) FROM veterinarians WHERE is_verified AND is_online) AS online_technicians;
