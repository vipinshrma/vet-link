import Constants from 'expo-constants';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

const MAPBOX_TOKEN: string | undefined =
  Constants.expoConfig?.extra?.MAPBOX_ACCESS_TOKEN || process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN;

/**
 * Look up a typed address with Mapbox forward geocoding.
 * Returns null when the token is missing, the request fails, or nothing matches,
 * so callers can stop a save instead of storing a made-up location.
 */
export async function geocodeAddress(query: string, options?: { country?: string }): Promise<Coordinates | null> {
  const text = query.trim();
  if (!MAPBOX_TOKEN || !text) return null;

  const params = new URLSearchParams({
    access_token: MAPBOX_TOKEN,
    limit: '1',
    types: 'address,poi,neighborhood,locality,place,postcode',
  });
  if (options?.country) params.set('country', options.country);
  try {
    const res = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(text)}.json?${params}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    const center = data.features?.[0]?.center;
    if (!Array.isArray(center) || center.length < 2) return null;
    const [longitude, latitude] = center;
    return { latitude, longitude };
  } catch {
    return null;
  }
}

/**
 * The point to store for a clinic: the search result the vet picked if there is one,
 * otherwise the typed address looked up with Mapbox.
 */
export async function resolveClinicCoordinates(
  picked: Coordinates | null,
  address: { address: string; city: string; state: string }
): Promise<Coordinates | null> {
  if (picked) return picked;
  return geocodeAddress([address.address, address.city, address.state].filter(Boolean).join(', '), { country: 'np' });
}
