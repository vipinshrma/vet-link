/**
 * Feature switches for features whose backend tables are not live yet.
 * Flip a value to `true` once the matching Supabase tables/RPCs exist.
 *
 * - petHealthRecords: needs `vaccinations`, `prescriptions`, `owner_notes`
 *   and the `get_pet_health_overview` / `get_pet_health_timeline` RPCs.
 * - clinicManagers: needs the `clinic_managers` table.
 */
export const FEATURES: { readonly petHealthRecords: boolean; readonly clinicManagers: boolean } = {
  petHealthRecords: false,
  clinicManagers: false,
};
