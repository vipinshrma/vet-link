import { supabase } from '../config/supabase';
import { Coordinates, geocodeAddress } from '../utils/geocoding';
import { isValidNepalPhone, NEPAL_PHONE_ERROR, normalizeNepalPhone } from '../utils/phone';

// How a vet works and where requests are matched from. Mirrors scripts/db/vet-practice.sql:
// a clinic vet is matched from the clinic, a farm-visit vet from base_latitude/longitude,
// and both from their live phone location while online.

export type ProviderRole = 'vet' | 'technician';
export type WorkType = 'clinic' | 'farm_visits';

export interface PracticeForm {
  role: ProviderRole;
  registrationNumber: string;
  workType: WorkType;
  clinicName: string;
  /** Tole or street; clinics only. */
  street: string;
  municipality: string;
  district: string;
  clinicPhone: string;
  /** Set by "Use my current location"; otherwise the typed place is looked up on the map. */
  pickedCoordinates: Coordinates | null;
}

export const emptyPractice: PracticeForm = {
  role: 'vet',
  registrationNumber: '',
  workType: 'clinic',
  clinicName: '',
  street: '',
  municipality: '',
  district: '',
  clinicPhone: '',
  pickedCoordinates: null,
};

export interface LoadedPractice {
  form: PracticeForm;
  isVerified: boolean;
}

/** The vet's saved practice, or the empty form for a vet who has not set it up. */
export async function loadPractice(userId: string): Promise<LoadedPractice> {
  const { data: vet } = await (supabase.from('veterinarians') as any)
    .select('provider_role, registration_number, is_verified, clinic_id, base_area')
    .eq('id', userId)
    .maybeSingle();
  if (!vet) return { form: emptyPractice, isVerified: false };

  const common = {
    ...emptyPractice,
    role: (vet.provider_role as ProviderRole) ?? 'vet',
    registrationNumber: vet.registration_number ?? '',
  };

  if (vet.clinic_id) {
    const { data: clinic } = await (supabase.from('clinics') as any)
      .select('name, address, city, state, phone, latitude, longitude')
      .eq('id', vet.clinic_id)
      .maybeSingle();
    if (clinic) {
      return {
        isVerified: vet.is_verified,
        form: {
          ...common,
          workType: 'clinic',
          clinicName: clinic.name ?? '',
          street: clinic.address ?? '',
          municipality: clinic.city ?? '',
          district: clinic.state ?? '',
          clinicPhone: clinic.phone ?? '',
          pickedCoordinates:
            clinic.latitude != null && clinic.longitude != null
              ? { latitude: clinic.latitude, longitude: clinic.longitude }
              : null,
        },
      };
    }
  }

  // The exact base is private, so the database only gives it to the vet it belongs to.
  const { data: baseRows } = await (supabase.rpc as any)('my_base_location');
  const base = (baseRows as { latitude: number; longitude: number }[] | null)?.[0] ?? null;
  const [municipality = '', district = ''] = (vet.base_area ?? '').split(',').map((s: string) => s.trim());
  return {
    isVerified: vet.is_verified,
    form: {
      ...common,
      // A vet who saved neither a clinic nor a base has not chosen yet; start on the clinic form.
      workType: base ? 'farm_visits' : 'clinic',
      municipality,
      district,
      pickedCoordinates: base,
    },
  };
}

/** The first problem with the form, worded for the vet, or null when it can be saved. */
export function practiceProblem(form: PracticeForm): string | null {
  if (form.workType === 'clinic' && !form.clinicName.trim()) return 'Please enter your clinic name.';
  if (form.workType === 'clinic' && form.clinicPhone.trim() && !isValidNepalPhone(form.clinicPhone)) {
    return `Clinic phone: ${NEPAL_PHONE_ERROR}.`;
  }
  if (!form.pickedCoordinates && (!form.municipality.trim() || !form.district.trim())) {
    return form.workType === 'clinic'
      ? 'Please enter the municipality and district of your clinic, or use your current location.'
      : 'Please enter the municipality and district you work from, or use your current location.';
  }
  return null;
}

export class PracticeSaveError extends Error {}

/**
 * Saves the practice with the vet's specialties and experience.
 * Throws PracticeSaveError with a message for the vet when the place cannot be found.
 */
export async function savePractice(
  userId: string,
  form: PracticeForm,
  profile: { specialties: string[]; experience: number }
): Promise<void> {
  const place = [form.workType === 'clinic' ? form.street : '', form.municipality, form.district]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(', ');
  const coordinates = form.pickedCoordinates ?? (await geocodeAddress(`${place}, Nepal`, { country: 'np' }));
  if (!coordinates) {
    throw new PracticeSaveError(
      'We could not find this place on the map. Check the municipality and district, or tap Use my current location.'
    );
  }

  const { data: current } = await (supabase.from('veterinarians') as any)
    .select('clinic_id, registration_number, registration_council')
    .eq('id', userId)
    .maybeSingle();

  let clinicId: string | null = null;
  if (form.workType === 'clinic') {
    const clinic = {
      name: form.clinicName.trim(),
      address: form.street.trim() || null,
      city: form.municipality.trim() || null,
      state: form.district.trim() || null,
      phone: normalizeNepalPhone(form.clinicPhone) ?? (form.clinicPhone.trim() || null),
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      services: profile.specialties,
      updated_at: new Date().toISOString(),
    };
    if (current?.clinic_id) {
      const { error } = await (supabase.from('clinics') as any).update(clinic).eq('id', current.clinic_id);
      if (error) throw new Error(`Could not save your clinic: ${error.message}`);
      clinicId = current.clinic_id;
    } else {
      const { data, error } = await (supabase.from('clinics') as any)
        .insert({ ...clinic, rating: 0, review_count: 0 })
        .select('id')
        .single();
      if (error) throw new Error(`Could not save your clinic: ${error.message}`);
      clinicId = data.id;
    }
  }
  // A vet who switches to farm visits keeps the clinic row; it is only unlinked.

  const registration = form.registrationNumber.trim();
  // Keep the stored council unless the number changed. Any change to the council
  // makes the database trigger remove the vet's verification.
  const council = !registration
    ? null
    : registration === current?.registration_number
      ? current.registration_council ?? null
      : 'NVC';
  const farm = form.workType === 'farm_visits';
  const practice = {
    specialties: profile.specialties,
    experience: profile.experience,
    provider_role: form.role,
    registration_council: council,
    registration_number: registration || null,
    clinic_id: clinicId,
    base_latitude: farm ? coordinates.latitude : null,
    base_longitude: farm ? coordinates.longitude : null,
    base_area: farm ? [form.municipality.trim(), form.district.trim()].filter(Boolean).join(', ') || null : null,
    updated_at: new Date().toISOString(),
  };
  // Not an upsert: that needs to read the base columns, which nobody may.
  const { error } = current
    ? await (supabase.from('veterinarians') as any).update(practice).eq('id', userId)
    : await (supabase.from('veterinarians') as any).insert({ id: userId, ...practice });
  if (error) throw new Error(`Could not save your profile: ${error.message}`);
}
