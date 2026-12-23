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

interface VetPlaceRow {
  vet_id: string;
  vet_name: string | null;
  provider_role: string | null;
  rating: number | null;
  review_count: number | null;
  clinic_id: string | null;
  place_name: string | null;
  latitude: number;
  longitude: number;
  is_approximate: boolean;
}

/**
 * Verified vets grouped by place. The database gives a clinic, or a farm-visit
 * vet's base rounded to about 1 km, and leaves out vets who turned off location
 * sharing (scripts/db/critical-privacy-fixes.sql).
 */
export const getVetPlaces = async (): Promise<VetPlace[]> => {
  const { data, error } = await (supabase.rpc as any)('vet_places');
  if (error) throw new Error(`Failed to load where vets are: ${error.message}`);

  const places = new Map<string, VetPlace>();
  for (const row of (data ?? []) as VetPlaceRow[]) {
    const id = row.clinic_id ?? `area-${row.latitude}-${row.longitude}`;
    const place = places.get(id) ?? {
      id,
      name: row.place_name || 'Farm visits',
      latitude: row.latitude,
      longitude: row.longitude,
      isApproximate: row.is_approximate,
      vets: [],
    };
    place.vets.push({
      id: row.vet_id,
      name: row.vet_name || 'Vet',
      role: row.provider_role === 'technician' ? 'technician' : 'vet',
      rating: Number(row.rating ?? 0),
      reviewCount: row.review_count ?? 0,
    });
    places.set(id, place);
  }
  return [...places.values()];
};

/** Where each vet is, by vet id, for distances in lists. */
export const getVetLocations = async (): Promise<Record<string, { latitude: number; longitude: number }>> => {
  const locations: Record<string, { latitude: number; longitude: number }> = {};
  for (const { latitude, longitude, vets } of await getVetPlaces()) {
    for (const vet of vets) locations[vet.id] = { latitude, longitude };
  }
  return locations;
};
