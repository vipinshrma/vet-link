-- Demo only: play the technician side of a TEST request until step 3 builds those screens.
-- Run PART 1, watch the app, then run PART 2. Each part is its own run in the Supabase SQL editor.
-- It acts on the newest request whose note starts with 'TEST:' and calls the same functions
-- the technician app will call, as a seeded technician (ids 7e700000-0000-4000-8000-...).

-- ============================== PART 1: accept ==============================
CREATE TEMP TABLE IF NOT EXISTS _demo (step text, request_id uuid, technician text, km numeric, status text);
TRUNCATE _demo;

DO $$
DECLARE
  req service_requests;
  t record;
  r service_requests;
BEGIN
  SELECT * INTO req FROM service_requests
  WHERE description LIKE 'TEST:%' AND status = 'matching'
  ORDER BY created_at DESC LIMIT 1;
  IF req.id IS NULL THEN
    RAISE EXCEPTION 'No TEST request is waiting for a technician. Send one from the app first.';
  END IF;

  -- Nearest seeded technician who can see this request
  FOR t IN
    SELECT v.id, p.name,
           round(distance_km(v.last_latitude, v.last_longitude, req.latitude, req.longitude)::numeric, 1) AS km
    FROM veterinarians v JOIN profiles p ON p.id = v.id
    WHERE v.id::text LIKE '7e700000-0000-4000-8000-%' AND v.last_latitude IS NOT NULL
    ORDER BY 3
  LOOP
    PERFORM set_config('request.jwt.claims', json_build_object('sub', t.id, 'role', 'authenticated')::text, true);
    IF EXISTS (SELECT 1 FROM available_service_requests() a WHERE a.id = req.id) THEN
      r := accept_service_request(req.id);
      INSERT INTO _demo VALUES ('accept', r.id, t.name, t.km, r.status);
      RETURN;
    END IF;
  END LOOP;
  RAISE EXCEPTION 'No seeded technician is in range of this request.';
END $$;

SELECT * FROM _demo;

-- ============================ PART 2: on the way ============================
-- CREATE TEMP TABLE IF NOT EXISTS _demo (step text, request_id uuid, technician text, km numeric, status text);
-- TRUNCATE _demo;
--
-- DO $$
-- DECLARE
--   req service_requests;
--   r service_requests;
-- BEGIN
--   SELECT * INTO req FROM service_requests
--   WHERE description LIKE 'TEST:%' AND status = 'accepted'
--   ORDER BY created_at DESC LIMIT 1;
--   IF req.id IS NULL THEN RAISE EXCEPTION 'No accepted TEST request. Run part 1 first.'; END IF;
--
--   PERFORM set_config('request.jwt.claims', json_build_object('sub', req.technician_id, 'role', 'authenticated')::text, true);
--   r := advance_service_request(req.id, 'en_route');
--   INSERT INTO _demo VALUES ('en_route', r.id, NULL, NULL, r.status);
-- END $$;
--
-- SELECT * FROM _demo;
