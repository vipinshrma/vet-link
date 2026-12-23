-- Applied as migration "critical_privacy_fixes".
--
-- 1. Vet locations. Anyone holding the app's public key could read every
--    verified vet's live GPS position and exact base (possibly their home),
--    without signing in. The location columns can no longer be read from the
--    table. The app gets a rounded place for the map and the nearby list from
--    vet_places(), and a vet gets their own exact base from my_base_location().
--    Row security cannot hide columns, so this uses column grants. A select of
--    `*` on veterinarians now fails: list columns (src/services/vetColumns.ts).
-- 2. Photos. The delete rule let any signed-in user delete anyone's files.

REVOKE ALL ON TABLE public.veterinarians FROM anon;
REVOKE SELECT ON TABLE public.veterinarians FROM authenticated;
GRANT SELECT (id, specialties, experience, rating, review_count, created_at, updated_at, clinic_id,
              provider_role, registration_council, registration_number, is_verified, is_online, base_area)
  ON TABLE public.veterinarians TO authenticated;

-- Verified vets with the place to show for them: their clinic, or their base
-- rounded to about 1 km. Never the live position. Vets who turned off location
-- sharing are left out.
CREATE OR REPLACE FUNCTION public.vet_places()
RETURNS TABLE(vet_id uuid, vet_name text, provider_role text, rating numeric, review_count integer,
              clinic_id uuid, place_name text, latitude double precision, longitude double precision,
              is_approximate boolean)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT v.id, p.name, v.provider_role, v.rating::numeric, v.review_count,
         c.id, COALESCE(c.name, v.base_area),
         COALESCE(c.latitude, round(v.base_latitude::numeric, 2)::double precision),
         COALESCE(c.longitude, round(v.base_longitude::numeric, 2)::double precision),
         c.id IS NULL
  FROM veterinarians v
  JOIN profiles p ON p.id = v.id
  -- Clinics saved without a location are stored as 0,0.
  LEFT JOIN clinics c ON c.id = v.clinic_id AND c.latitude <> 0 AND c.longitude <> 0
  WHERE v.is_verified
    AND p.privacy_location_sharing IS DISTINCT FROM false
    AND (c.id IS NOT NULL OR (v.base_latitude IS NOT NULL AND v.base_longitude IS NOT NULL))
  ORDER BY v.rating DESC NULLS LAST;
$function$;

REVOKE ALL ON FUNCTION public.vet_places() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.vet_places() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.my_base_location()
RETURNS TABLE(latitude double precision, longitude double precision)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT base_latitude, base_longitude FROM veterinarians
  WHERE id = auth.uid() AND base_latitude IS NOT NULL AND base_longitude IS NOT NULL;
$function$;

REVOKE ALL ON FUNCTION public.my_base_location() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_base_location() TO authenticated, service_role;

-- Photos stay viewable by link (the bucket is public). Listing and deleting are
-- for the owner only.
DROP POLICY IF EXISTS "Allow delete of own files in vet-connect-media" ON storage.objects;
CREATE POLICY "Allow delete of own files in vet-connect-media" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'vet-connect-media' AND owner_id = (SELECT auth.uid())::text);

DROP POLICY IF EXISTS "Allow authenticated read from vet-connect-media" ON storage.objects;
CREATE POLICY "Allow authenticated read from vet-connect-media" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'vet-connect-media' AND owner_id = (SELECT auth.uid())::text);
