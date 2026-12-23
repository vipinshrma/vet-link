-- Applied 2026-12-23 (migration drop_duplicate_pets_policies).
-- These three older policies repeat what pets_owner_all already allows
-- (owner_id = auth.uid() for every command), so Postgres checked the same rule
-- twice per row. Access does not change: owners keep full access through
-- pets_owner_all, and vets keep read access through pets_select_vet.
drop policy if exists "Users can view their own pets" on public.pets;
drop policy if exists "Users can insert their own pets" on public.pets;
drop policy if exists "Users can update their own pets" on public.pets;
