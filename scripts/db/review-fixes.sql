-- Fixes from the code review of audit-fixes.sql.

-- A deactivated vet's name, phone and photo are hidden too, not only the vet row.
ALTER POLICY profiles_select_vets ON public.profiles
  USING (user_type = 'veterinarian' AND account_deactivated IS NOT TRUE);

-- "Not listed" says nothing about which animal it is, so a second unlisted
-- animal must not count as a duplicate.
DROP INDEX public.service_requests_one_open;
CREATE UNIQUE INDEX service_requests_one_open
  ON public.service_requests (farmer_id, service_code, animal_id)
  WHERE animal_id IS NOT NULL AND status IN ('matching', 'accepted', 'en_route', 'in_service');

-- Raises when the caller may not delete their account yet. The app asks before
-- it deletes any photo; delete_my_account asks again.
CREATE FUNCTION public.check_account_deletable()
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
  -- Only for 7 days: a vet who never confirms must not block deletion for good.
  IF EXISTS (
    SELECT 1 FROM service_requests
    WHERE auth.uid() IN (farmer_id, technician_id)
      AND status IN ('completed', 'disputed') AND technician_paid_at IS NULL
      AND completed_at > now() - interval '7 days'
  ) THEN
    RAISE EXCEPTION 'unpaid_visit';
  END IF;
END;
$function$;
REVOKE ALL ON FUNCTION public.check_account_deletable() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_account_deletable() TO authenticated;

-- Deletes the caller's account for good. Past visits belong to the other person
-- too (their earnings or their animal's history), so those rows stay, without
-- anything that says who the caller was. The app deletes the caller's photos first.
CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_me uuid := auth.uid();
  v_clinic uuid;
BEGIN
  PERFORM check_account_deletable();
  PERFORM deactivate_my_account();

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
