-- Applied 2026-12-22 (migration hide_profile_emails_and_tidy_phones).
--
-- 1. Nobody reads anyone's email from `profiles` through the API. Row-level
--    security cannot hide a single column, so this uses column privileges:
--    SELECT is granted on every column except `email`. Your own email comes
--    from the auth session. INSERT and UPDATE are unchanged; security-definer
--    functions (handle_new_user, service_request_contacts) are unaffected.
--    The app's column list lives in src/services/profileColumns.ts; keep the
--    two in step when adding a column.
revoke select on public.profiles from anon, authenticated;
grant select (
  id, name, phone, user_type, created_at, updated_at, photo_url,
  notification_push_enabled, notification_email_enabled,
  notification_appointment_reminders, notification_marketing_emails,
  privacy_profile_visible, privacy_data_sharing, privacy_location_sharing,
  privacy_search_visible, security_2fa_enabled, security_biometric_enabled,
  account_deactivated, account_deactivated_at
) on public.profiles to anon, authenticated;

-- 2. Same Nepal numbers, standard +977XXXXXXXXXX form (seeded with a space).
update public.profiles
set phone = regexp_replace(phone, '[^0-9+]', '', 'g')
where phone ~ '^\+977[ -]'
  and regexp_replace(phone, '[^0-9+]', '', 'g') ~ '^\+977(9[678][0-9]{8}|[1-8][0-9]{7,9})$';
