-- Step 3: names and phone numbers for the two people on a service request.
-- Run once in the Supabase SQL editor after service-requests.sql. Safe to re-run.
--
-- Pet owner profiles are private (rls-and-signup.sql), so a technician cannot read
-- the farmer's name or phone directly. This function returns them only to the
-- farmer and the technician on that request, and only once a technician is assigned.

CREATE OR REPLACE FUNCTION public.service_request_contacts(p_request_id uuid)
RETURNS TABLE (
  farmer_name text,
  farmer_phone text,
  technician_name text,
  technician_phone text,
  technician_photo_url text,
  technician_role text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT f.name,
         CASE WHEN r.technician_id IS NOT NULL THEN f.phone END,
         t.name, t.phone, t.photo_url, v.provider_role
  FROM service_requests r
  JOIN profiles f ON f.id = r.farmer_id
  LEFT JOIN profiles t ON t.id = r.technician_id
  LEFT JOIN veterinarians v ON v.id = r.technician_id
  WHERE r.id = p_request_id
    AND (r.farmer_id = auth.uid() OR r.technician_id = auth.uid());
$$;

REVOKE ALL ON FUNCTION public.service_request_contacts(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.service_request_contacts(uuid) TO authenticated;

-- Check: the function exists and anon cannot call it
SELECT has_function_privilege('authenticated', 'public.service_request_contacts(uuid)', 'execute') AS signed_in_can_call,
       has_function_privilege('anon', 'public.service_request_contacts(uuid)', 'execute') AS anon_can_call;
