-- Applied 2026-12-16 (migration remove_demo_vets_and_password_column).
-- Removes the 20 seeded demo vet profiles (ids 7e700000-..., no auth login,
-- nothing linked) and the unused, always-empty profiles.password column.
-- Auth passwords live in auth.users; profiles must never store one.
delete from public.profiles p
where p.id::text like '7e700000-%'
  and not exists (select 1 from auth.users u where u.id = p.id);
alter table public.profiles drop column password;
