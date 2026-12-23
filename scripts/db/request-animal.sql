-- Applied as migration "service_request_animal".
--
-- The animal on a request, for the farmer and the assigned technician only.
-- Row security on pets lets a vet read an animal only through an appointment,
-- so a technician on a farm visit could not see which animal to treat.
-- Medical history and photos stay private to the owner.

CREATE OR REPLACE FUNCTION public.service_request_animal(p_request_id uuid)
RETURNS TABLE(name text, species text, breed text, age integer, gender text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT p.name, p.species, p.breed, p.age, p.gender
  FROM service_requests r
  JOIN pets p ON p.id = r.animal_id
  WHERE r.id = p_request_id
    AND (r.farmer_id = auth.uid() OR r.technician_id = auth.uid());
$function$;

REVOKE ALL ON FUNCTION public.service_request_animal(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.service_request_animal(uuid) TO authenticated;
