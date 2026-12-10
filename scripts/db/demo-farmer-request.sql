-- Demo only: send a TEST emergency request in Bharatpur as a farmer account,
-- for trying the technician screens while the app is signed in as a technician.
-- Put the farmer account's email below. It calls the same function the farmer app uses.

DO $$
DECLARE
  v_email text := 'PUT-FARMER-EMAIL-HERE';
  v_id uuid;
BEGIN
  SELECT id INTO v_id FROM profiles WHERE email = v_email;
  IF v_id IS NULL THEN RAISE EXCEPTION 'No account with email %', v_email; END IF;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_id, 'role', 'authenticated')::text, true);
  PERFORM create_service_request(
    'EMERGENCY', 'emergency', 27.6790, 84.4350, NULL,
    'TEST: cow not eating since morning, please ignore', '{}', 'Near Bharatpur bus park', NULL
  );
END $$;

SELECT id, service_code, status, fee_npr, description, created_at
FROM service_requests
WHERE description LIKE 'TEST:%'
ORDER BY created_at DESC
LIMIT 1;
