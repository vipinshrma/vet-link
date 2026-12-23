import { supabase } from '../config/supabase';

export interface MapVet {
  id: string;
  name: string;
  role: 'vet' | 'technician';
  rating: number;
  reviewCount: number;
}

/** One pin: a clinic, or the rough area of vets who only do farm visits. */
export interface VetPlace {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  isApproximate: boolean;
  vets: MapVet[];
}

interface VetMapRow {
  id: string;
  provider_role: string | null;
  rating: number | null;
  review_count: number | null;
  base_area: string | null;
  base_latitude: number | null;
  base_longitude: number | null;
  profiles: { name: string | null; privacy_location_sharing: boolean | null };
  clinics: { id: string; name: string; latitude: number | null; longitude: number | null } | null;
}

// A farm-visit vet's base can be their home, so only show it to about 1 km.
const roughly = (degrees: number) => Math.round(degrees * 100) / 100;

const placeOf = (row: VetMapRow): Omit<VetPlace, 'vets'> | null => {
  const clinic = row.clinics;
  // Clinics saved without a location are stored as 0,0.
  if (clinic?.latitude && clinic.longitude) {
    return {
      id: clinic.id,
      name: clinic.name,
      latitude: clinic.latitude,
      longitude: clinic.longitude,
      isApproximate: false,
    };
  }
  if (row.base_latitude != null && row.base_longitude != null) {
    const latitude = roughly(row.base_latitude);
    const longitude = roughly(row.base_longitude);
    return {
      id: `area-${latitude}-${longitude}`,
      name: row.base_area || 'Farm visits',
      latitude,
      longitude,
      isApproximate: true,
    };
  }
  return null;
};

/**
 * Verified vets grouped by place, for the map. Uses the clinic or the base area
 * the vet entered, never the live position used for matching. Vets who turned
 * off location sharing are left out.
 */
export const getVetPlaces = async (): Promise<VetPlace[]> => {
  const { data, error } = await supabase
    .from('veterinarians')
    .select(
      'id, provider_role, rating, review_count, base_area, base_latitude, base_longitude, profiles!inner(name, privacy_location_sharing), clinics(id, name, latitude, longitude)'
    )
    .eq('is_verified', true)
    .order('rating', { ascending: false });

  if (error) throw new Error(`Failed to load vets for the map: ${error.message}`);

  const places = new Map<string, VetPlace>();
  for (const row of (data ?? []) as unknown as VetMapRow[]) {
    if (row.profiles.privacy_location_sharing === false) continue;
    const place = placeOf(row);
    if (!place) continue;
    const entry = places.get(place.id) ?? { ...place, vets: [] };
    entry.vets.push({
      id: row.id,
      name: row.profiles.name || 'Vet',
      role: row.provider_role === 'technician' ? 'technician' : 'vet',
      rating: row.rating ?? 0,
      reviewCount: row.review_count ?? 0,
    });
    places.set(place.id, entry);
  }
  return [...places.values()];
};
