-- Step 4: close out a visit. Cash payment confirmed by both sides, a rating,
-- and a way for the farmer to report a problem.
--
-- Status after 'completed':
--   completed -> paid   when the farmer AND the technician have both
--                       confirmed the cash changed hands
--   paid      -> rated  once the farmer has also rated the visit
--   completed / paid / rated -> disputed  when the farmer reports a problem
--                       (within 7 days of the visit)
--
-- The farmer can rate before the technician confirms payment; the status then
-- moves straight to 'rated' when the second confirmation arrives.
--
-- Safe to run more than once.

ALTER TABLE public.service_requests
  ADD COLUMN IF NOT EXISTS farmer_paid_at     timestamptz,
  ADD COLUMN IF NOT EXISTS technician_paid_at timestamptz,
  ADD COLUMN IF NOT EXISTS rating             smallint,
  ADD COLUMN IF NOT EXISTS rating_comment     text,
  ADD COLUMN IF NOT EXISTS rated_at           timestamptz,
  ADD COLUMN IF NOT EXISTS dispute_reason     text,
  ADD COLUMN IF NOT EXISTS disputed_at        timestamptz;

DO $$ BEGIN
  ALTER TABLE public.service_requests
    ADD CONSTRAINT service_requests_rating_range CHECK (rating IS NULL OR rating BETWEEN 1 AND 5);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Works out the status after a payment confirmation or a rating.
-- Leaves any status outside the close-out flow (for example 'disputed') alone.
CREATE OR REPLACE FUNCTION public.settle_service_request(p_request_id uuid)
RETURNS service_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_row service_requests;
BEGIN
  UPDATE service_requests
  SET status = CASE
        WHEN farmer_paid_at IS NULL OR technician_paid_at IS NULL THEN 'completed'
        WHEN rating IS NULL THEN 'paid'
        ELSE 'rated'
      END,
      closed_at = CASE
        WHEN farmer_paid_at IS NOT NULL AND technician_paid_at IS NOT NULL
          THEN COALESCE(closed_at, now())
        ELSE closed_at
      END,
      updated_at = now()
  WHERE id = p_request_id AND status IN ('completed', 'paid', 'rated')
  RETURNING * INTO v_row;

  IF v_row.id IS NULL THEN
    SELECT * INTO v_row FROM service_requests WHERE id = p_request_id;
  END IF;
  RETURN v_row;
END;
$function$;

REVOKE ALL ON FUNCTION public.settle_service_request(uuid) FROM anon, authenticated, public;

-- The farmer says "I paid", or the technician says "Cash received".
-- Allowed on a disputed visit too, so the record of who paid stays complete.
CREATE OR REPLACE FUNCTION public.confirm_cash_payment(p_request_id uuid)
RETURNS service_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_row service_requests;
BEGIN
  SELECT * INTO v_row FROM service_requests WHERE id = p_request_id FOR UPDATE;
  IF v_row.id IS NULL OR auth.uid() NOT IN (v_row.farmer_id, v_row.technician_id) THEN
    RAISE EXCEPTION 'not_found';
  END IF;
  IF v_row.status NOT IN ('completed', 'paid', 'rated', 'disputed') THEN
    RAISE EXCEPTION 'wrong_state';
  END IF;

  IF auth.uid() = v_row.farmer_id THEN
    UPDATE service_requests SET farmer_paid_at = COALESCE(farmer_paid_at, now()), updated_at = now()
    WHERE id = p_request_id;
  ELSE
    UPDATE service_requests SET technician_paid_at = COALESCE(technician_paid_at, now()), updated_at = now()
    WHERE id = p_request_id;
  END IF;

  RETURN settle_service_request(p_request_id);
END;
$function$;

-- The farmer rates the visit once. Updates the provider's average rating.
CREATE OR REPLACE FUNCTION public.rate_service_request(p_request_id uuid, p_rating integer, p_comment text DEFAULT NULL)
RETURNS service_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_row service_requests;
BEGIN
  IF p_rating IS NULL OR p_rating NOT BETWEEN 1 AND 5 THEN RAISE EXCEPTION 'bad_rating'; END IF;

  UPDATE service_requests
  SET rating = p_rating,
      rating_comment = NULLIF(trim(p_comment), ''),
      rated_at = now(),
      updated_at = now()
  WHERE id = p_request_id AND farmer_id = auth.uid()
    AND status IN ('completed', 'paid') AND rating IS NULL
  RETURNING * INTO v_row;
  IF v_row.id IS NULL THEN RAISE EXCEPTION 'wrong_state'; END IF;

  UPDATE veterinarians
  SET rating = round(((COALESCE(rating, 0) * COALESCE(review_count, 0)) + p_rating)
                     / (COALESCE(review_count, 0) + 1)::numeric, 2),
      review_count = COALESCE(review_count, 0) + 1
  WHERE id = v_row.technician_id;

  RETURN settle_service_request(p_request_id);
END;
$function$;

-- The farmer reports a problem with a finished visit, up to 7 days after it.
CREATE OR REPLACE FUNCTION public.report_service_problem(p_request_id uuid, p_reason text)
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
  SET status = 'disputed', dispute_reason = trim(p_reason), disputed_at = now(), updated_at = now()
  WHERE id = p_request_id AND farmer_id = auth.uid()
    AND status IN ('completed', 'paid', 'rated')
    AND completed_at > now() - interval '7 days'
  RETURNING * INTO v_row;
  IF v_row.id IS NULL THEN RAISE EXCEPTION 'wrong_state'; END IF;
  RETURN v_row;
END;
$function$;

REVOKE ALL ON FUNCTION public.confirm_cash_payment(uuid) FROM anon, public;
REVOKE ALL ON FUNCTION public.rate_service_request(uuid, integer, text) FROM anon, public;
REVOKE ALL ON FUNCTION public.report_service_problem(uuid, text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.confirm_cash_payment(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rate_service_request(uuid, integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.report_service_problem(uuid, text) TO authenticated;
