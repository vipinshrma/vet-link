/**
 * Columns of `veterinarians` the app may read. The live position and the exact
 * base (possibly the vet's home) are left out on purpose: the database does not
 * let anyone read them (see scripts/db/critical-privacy-fixes.sql), and a select
 * that names them or uses `*` fails. For places on a map or distances use
 * vetMapService, which gets a rounded location.
 */
// One literal string (not joined with +) so supabase-js can type the result.
export const VET_COLUMNS =
  'id, specialties, experience, rating, review_count, created_at, updated_at, clinic_id, provider_role, registration_council, registration_number, is_verified, is_online, base_area';
