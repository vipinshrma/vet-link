-- Only verified vets and technicians are listed to other users.
--
-- veterinarians_select_all used `true`, so search, vet lists and vet profiles
-- showed unverified sign-ups to farmers. A vet still reads their own row
-- through veterinarians_write_own (FOR ALL, id = auth.uid()). Request matching
-- and contact details run in SECURITY DEFINER functions and are unaffected.
-- Safe to run more than once.

DROP POLICY IF EXISTS veterinarians_select_all ON public.veterinarians;
DROP POLICY IF EXISTS veterinarians_select_verified ON public.veterinarians;
CREATE POLICY veterinarians_select_verified ON public.veterinarians
  FOR SELECT TO anon, authenticated
  USING (is_verified);
