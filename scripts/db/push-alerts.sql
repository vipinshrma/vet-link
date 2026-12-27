-- Push alerts. The database decides who hears about a request and posts to the
-- Expo push service, which passes it on to Google (Android) and Apple (iPhone).
-- Alerts show on a locked phone, so they never contain names, phones or addresses.

CREATE EXTENSION IF NOT EXISTS pg_net;
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- One row per phone. It belongs to whoever signed in on that phone last.
CREATE TABLE public.push_tokens (
  token text PRIMARY KEY CHECK (token LIKE 'ExponentPushToken[%]' OR token LIKE 'ExpoPushToken[%]'),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN ('ios', 'android')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX push_tokens_user ON public.push_tokens (user_id);

-- Which vets were already told about which request, so nobody is told twice.
CREATE TABLE public.service_request_alerts (
  request_id uuid NOT NULL REFERENCES public.service_requests(id) ON DELETE CASCADE,
  technician_id uuid NOT NULL REFERENCES public.veterinarians(id) ON DELETE CASCADE,
  sent_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (request_id, technician_id)
);

-- No policies on purpose: only the functions below touch these tables.
ALTER TABLE public.push_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_request_alerts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_tokens, public.service_request_alerts FROM anon, authenticated;

CREATE FUNCTION public.save_push_token(p_token text, p_platform text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  INSERT INTO push_tokens (token, user_id, platform) VALUES (p_token, auth.uid(), p_platform)
  ON CONFLICT (token) DO UPDATE
    SET user_id = EXCLUDED.user_id, platform = EXCLUDED.platform, updated_at = now();
END;
$function$;

-- Called when signing out, so the next person on this phone gets nothing.
CREATE FUNCTION public.remove_push_token(p_token text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path TO 'public'
AS $function$
  DELETE FROM push_tokens WHERE token = p_token AND user_id = auth.uid();
$function$;

-- The matching rule, in one place: the vet's list and the alerts must agree.
CREATE FUNCTION public.vet_sees_request(p_vet uuid, r service_requests)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM veterinarians v
    JOIN service_types s ON s.code = r.service_code
    LEFT JOIN clinics c ON c.id = v.clinic_id
    WHERE v.id = p_vet AND v.is_verified AND v.is_online
      AND r.status = 'matching' AND r.farmer_id <> v.id
      AND v.provider_role = ANY (s.allowed_roles)
      AND CASE
        WHEN r.preferred_until > now() THEN r.preferred_technician_id = v.id
        ELSE distance_km(COALESCE(v.last_latitude, v.base_latitude, c.latitude),
                         COALESCE(v.last_longitude, v.base_longitude, c.longitude),
                         r.latitude, r.longitude) <= request_search_radius_km(r)
      END
      AND NOT EXISTS (
        SELECT 1 FROM service_request_declines d WHERE d.request_id = r.id AND d.technician_id = v.id
      )
  );
$function$;

CREATE OR REPLACE FUNCTION public.available_service_requests()
 RETURNS TABLE(id uuid, service_code text, service_name text, urgency text, description text, photo_urls text[], address text, latitude double precision, longitude double precision, fee_npr integer, created_at timestamp with time zone, distance_km double precision, animal_species text, asked_for_you boolean)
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
  WHERE r.status = 'matching' AND vet_sees_request(auth.uid(), r)
  ORDER BY (r.urgency = 'emergency') DESC, 14 DESC,
           distance_km(v_lat, v_lng, r.latitude, r.longitude);
END;
$function$;

-- Queues one alert for every phone of a user. Never fails the caller: a visit
-- must go on even when alerts are broken.
CREATE FUNCTION public.send_push(p_user uuid, p_title text, p_body text, p_type text, p_request uuid, p_urgent boolean DEFAULT false)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_messages jsonb;
BEGIN
  SELECT jsonb_agg(jsonb_build_object(
    'to', t.token, 'title', p_title, 'body', p_body, 'sound', 'default', 'priority', 'high',
    'channelId', CASE WHEN p_urgent THEN 'emergency' WHEN p_type = 'new_request' THEN 'requests' ELSE 'visits' END,
    -- A request is only open for a few minutes, so a late alert is useless.
    'ttl', CASE WHEN p_type = 'new_request' THEN 600 ELSE 3600 END,
    'data', jsonb_build_object('type', p_type, 'requestId', p_request)))
  INTO v_messages
  FROM push_tokens t
  JOIN profiles p ON p.id = t.user_id
  WHERE t.user_id = p_user AND p.account_deactivated IS NOT TRUE;

  IF v_messages IS NOT NULL THEN
    PERFORM net.http_post(url := 'https://exp.host/--/api/v2/push/send', body := v_messages);
  END IF;
EXCEPTION WHEN others THEN
  RAISE WARNING 'send_push failed: %', SQLERRM;
END;
$function$;

-- Tells every vet who can see an open request and has not been told yet.
CREATE FUNCTION public.alert_vets(r service_requests)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_vet uuid;
  v_service text;
  v_asked boolean := COALESCE(r.preferred_until > now(), false);
BEGIN
  SELECT name INTO v_service FROM service_types WHERE code = r.service_code;
  FOR v_vet IN
    INSERT INTO service_request_alerts (request_id, technician_id)
    SELECT r.id, v.id FROM veterinarians v
    WHERE v.is_online AND v.is_verified AND vet_sees_request(v.id, r)
    ON CONFLICT DO NOTHING
    RETURNING technician_id
  LOOP
    PERFORM send_push(
      v_vet,
      CASE WHEN r.urgency = 'emergency' THEN 'Urgent request near you'
           WHEN v_asked THEN 'A farmer asked for you'
           ELSE 'New request near you' END,
      v_service || ' · Rs ' || r.fee_npr || CASE WHEN v_asked THEN '. Answer within 5 minutes.' ELSE '' END,
      'new_request', r.id, r.urgency = 'emergency');
  END LOOP;
EXCEPTION WHEN others THEN
  RAISE WARNING 'alert_vets failed: %', SQLERRM;
END;
$function$;

CREATE FUNCTION public.service_request_push()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_vet text;
BEGIN
  IF NEW.status = 'matching' THEN
    IF TG_OP = 'UPDATE' AND OLD.status IN ('accepted', 'en_route') THEN
      PERFORM send_push(NEW.farmer_id, 'Your vet cannot come', 'We are asking other vets nearby.', 'visit', NEW.id);
    END IF;
    PERFORM alert_vets(NEW);
    RETURN NULL;
  END IF;
  IF TG_OP = 'INSERT' OR NEW.status = OLD.status THEN RETURN NULL; END IF;

  SELECT CASE WHEN provider_role = 'technician' THEN 'The technician' ELSE 'The vet' END
  INTO v_vet FROM veterinarians WHERE id = NEW.technician_id;

  CASE NEW.status
    WHEN 'accepted' THEN
      PERFORM send_push(NEW.farmer_id, 'Request accepted', v_vet || ' will come to your farm. Open VetLink to call them.', 'visit', NEW.id);
    WHEN 'en_route' THEN
      PERFORM send_push(NEW.farmer_id, 'On the way', v_vet || ' is on the way to your farm.', 'visit', NEW.id);
    WHEN 'in_service' THEN
      PERFORM send_push(NEW.farmer_id, 'Arrived', v_vet || ' has arrived.', 'visit', NEW.id);
    WHEN 'unmatched' THEN
      PERFORM send_push(NEW.farmer_id, 'No vet is free right now', 'Open VetLink to send the request again or call a vet.', 'visit', NEW.id);
    WHEN 'cancelled' THEN
      IF NEW.technician_id IS NOT NULL THEN
        PERFORM send_push(NEW.technician_id, 'Visit cancelled', 'The farmer cancelled. You do not need to go.', 'visit', NEW.id);
      END IF;
    ELSE NULL;
  END CASE;
  RETURN NULL;
EXCEPTION WHEN others THEN
  RAISE WARNING 'service_request_push failed: %', SQLERRM;
  RETURN NULL;
END;
$function$;

CREATE TRIGGER service_request_push
  AFTER INSERT OR UPDATE ON public.service_requests
  FOR EACH ROW EXECUTE FUNCTION public.service_request_push();

-- Time also opens requests: a chosen vet did not answer, the search area grew,
-- or a vet came online. And farmers must hear when nobody accepted in time.
CREATE FUNCTION public.run_request_alerts()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  r service_requests;
BEGIN
  PERFORM sweep_unmatched_requests();
  FOR r IN SELECT * FROM service_requests WHERE status = 'matching' LOOP
    PERFORM alert_vets(r);
  END LOOP;
END;
$function$;

REVOKE ALL ON FUNCTION public.save_push_token(text, text), public.remove_push_token(text),
  public.vet_sees_request(uuid, service_requests), public.alert_vets(service_requests),
  public.send_push(uuid, text, text, text, uuid, boolean), public.service_request_push(),
  public.run_request_alerts() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_push_token(text, text), public.remove_push_token(text) TO authenticated;

SELECT cron.schedule('request-alerts', '* * * * *', 'SELECT public.run_request_alerts()');
-- The app saves its token on every start, so an old one is a removed app.
SELECT cron.schedule('old-push-tokens', '0 20 * * *', $$DELETE FROM public.push_tokens WHERE updated_at < now() - interval '60 days'$$);
-- cron keeps a log row per run; a week is enough.
SELECT cron.schedule('old-cron-log', '30 20 * * *', $$DELETE FROM cron.job_run_details WHERE end_time < now() - interval '7 days'$$);
