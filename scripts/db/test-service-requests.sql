-- VetLink step 1 check: runs the matching loop as different users and
-- reports each result. It deletes the test requests at the end, so the
-- database is left as it was. Run the WHOLE file in the Supabase SQL editor.
--
-- Users:
--   farmer  18082062-...  (your account)            in Hauz Khas, Delhi
--   tech 01 7e700000-...01, tech 02 ...02            at the Hauz Khas clinic (about 0.4 km)
--   tech 03 7e700000-...03                           at Lajpat Nagar (about 5.4 km)

CREATE TEMP TABLE IF NOT EXISTS _results (n serial, check_name text, expected text, actual text);
TRUNCATE _results;

DO $$
DECLARE
  farmer constant text := '18082062-cf6b-4fd8-b71c-a30192c1b85e';
  t1 constant text := '7e700000-0000-4000-8000-000000000001';
  t2 constant text := '7e700000-0000-4000-8000-000000000002';
  t3 constant text := '7e700000-0000-4000-8000-000000000003';
  r_sched service_requests;
  r_emerg service_requests;
  r service_requests;
  n int;
  msg text;

  -- act as a user (what the app's login token does)
BEGIN
  -- Farmer creates a scheduled vaccination request
  PERFORM set_config('request.jwt.claims', json_build_object('sub', farmer, 'role', 'authenticated')::text, true);
  r_sched := create_service_request('A2', 'scheduled', 28.5535, 77.1900, NULL, 'TEST: cow vaccination');
  INSERT INTO _results (check_name, expected, actual)
  VALUES ('Scheduled request created', 'matching, fee 250', r_sched.status || ', fee ' || r_sched.fee_npr);

  -- Farmer creates an emergency request
  r_emerg := create_service_request('EMERGENCY', 'scheduled', 28.5535, 77.1900, NULL, 'TEST: difficult delivery');
  INSERT INTO _results (check_name, expected, actual)
  VALUES ('Emergency forces urgency', 'emergency', r_emerg.urgency);

  -- Tech 01 (0.4 km) sees both
  PERFORM set_config('request.jwt.claims', json_build_object('sub', t1, 'role', 'authenticated')::text, true);
  SELECT count(*) INTO n FROM available_service_requests() a WHERE a.id IN (r_sched.id, r_emerg.id);
  INSERT INTO _results (check_name, expected, actual) VALUES ('Tech 01 at 0.4 km sees', '2', n::text);

  -- Tech 03 (about 5.4 km) sees only the emergency one (15 km radius, scheduled is 5 km)
  PERFORM set_config('request.jwt.claims', json_build_object('sub', t3, 'role', 'authenticated')::text, true);
  SELECT count(*) INTO n FROM available_service_requests() a WHERE a.id = r_sched.id;
  INSERT INTO _results (check_name, expected, actual) VALUES ('Tech 03 at 5.4 km sees scheduled', '0', n::text);
  SELECT count(*) INTO n FROM available_service_requests() a WHERE a.id = r_emerg.id;
  INSERT INTO _results (check_name, expected, actual) VALUES ('Tech 03 at 5.4 km sees emergency', '1', n::text);

  -- Tech 01 accepts the scheduled request
  PERFORM set_config('request.jwt.claims', json_build_object('sub', t1, 'role', 'authenticated')::text, true);
  r := accept_service_request(r_sched.id);
  INSERT INTO _results (check_name, expected, actual) VALUES ('Tech 01 accepts', 'accepted', r.status);

  -- Tech 02 tries to accept the same request
  PERFORM set_config('request.jwt.claims', json_build_object('sub', t2, 'role', 'authenticated')::text, true);
  BEGIN
    PERFORM accept_service_request(r_sched.id);
    msg := 'accepted (WRONG)';
  EXCEPTION WHEN others THEN msg := SQLERRM;
  END;
  INSERT INTO _results (check_name, expected, actual) VALUES ('Tech 02 second accept', 'already_taken', msg);

  -- Tech 02 tries to move tech 01's job
  BEGIN
    PERFORM advance_service_request(r_sched.id, 'en_route');
    msg := 'moved (WRONG)';
  EXCEPTION WHEN others THEN msg := SQLERRM;
  END;
  INSERT INTO _results (check_name, expected, actual) VALUES ('Tech 02 moves job of tech 01', 'wrong_state', msg);

  -- Tech 01 cannot skip a step
  PERFORM set_config('request.jwt.claims', json_build_object('sub', t1, 'role', 'authenticated')::text, true);
  BEGIN
    PERFORM advance_service_request(r_sched.id, 'completed');
    msg := 'completed (WRONG)';
  EXCEPTION WHEN others THEN msg := SQLERRM;
  END;
  INSERT INTO _results (check_name, expected, actual) VALUES ('Skip from accepted to completed', 'wrong_state', msg);

  -- Tech 01 runs the visit
  r := advance_service_request(r_sched.id, 'en_route');
  r := advance_service_request(r_sched.id, 'in_service');
  r := advance_service_request(r_sched.id, 'completed', 'TEST: FMD vaccine given', 150);
  INSERT INTO _results (check_name, expected, actual)
  VALUES ('Visit completed', 'completed, medicine 150', r.status || ', medicine ' || r.medicine_cost_npr);

  -- Farmer sees the finished job
  PERFORM set_config('request.jwt.claims', json_build_object('sub', farmer, 'role', 'authenticated')::text, true);
  SELECT count(*) INTO n FROM my_service_requests() m WHERE m.id IN (r_sched.id, r_emerg.id);
  INSERT INTO _results (check_name, expected, actual) VALUES ('Farmer lists own requests', '2', n::text);

  -- Farmer cancels the emergency request
  r := cancel_service_request(r_emerg.id, 'TEST: animal recovered');
  INSERT INTO _results (check_name, expected, actual) VALUES ('Farmer cancels', 'cancelled', r.status);

  -- Clean up
  DELETE FROM service_requests WHERE id IN (r_sched.id, r_emerg.id);
END $$;

SELECT n, check_name, expected, actual,
       CASE WHEN actual LIKE '%' || expected || '%' THEN 'PASS' ELSE 'FAIL' END AS result
FROM _results ORDER BY n;
