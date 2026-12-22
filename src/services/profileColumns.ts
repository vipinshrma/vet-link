/**
 * Columns of `profiles` the app may read. `email` is left out on purpose: the
 * database does not let signed-in users read other people's email addresses
 * (see scripts/db/hide-profile-emails.sql), and a select that names `email`
 * or uses `*` fails. Your own email comes from the auth session instead
 * (`supabase.auth.getUser()`).
 */
// One literal string (not joined with +) so supabase-js can type the result.
export const PROFILE_COLUMNS =
  'id, name, phone, user_type, created_at, updated_at, photo_url, notification_push_enabled, notification_email_enabled, notification_appointment_reminders, notification_marketing_emails, privacy_profile_visible, privacy_data_sharing, privacy_location_sharing, privacy_search_visible, security_2fa_enabled, security_biometric_enabled, account_deactivated, account_deactivated_at';
