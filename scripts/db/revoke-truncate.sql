-- App roles keep only SELECT/INSERT/UPDATE/DELETE, which RLS controls.
--
-- Supabase's default grants gave anon and authenticated TRUNCATE, TRIGGER and
-- REFERENCES on every public table. RLS does not apply to TRUNCATE, so anyone
-- with the public anon key could empty a whole table. The app never uses any
-- of the three. Default privileges are changed too, so new tables made by the
-- postgres role do not get them back.
-- Safe to run more than once.

REVOKE TRUNCATE, TRIGGER, REFERENCES ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE TRUNCATE, TRIGGER, REFERENCES ON TABLES FROM anon, authenticated;
