import MapboxGL from '@rnmapbox/maps';
import Constants from 'expo-constants';

/** Public Mapbox token (pk.…), used by the maps and by Mapbox's web services. */
export const MAPBOX_ACCESS_TOKEN: string | undefined =
  Constants.expoConfig?.extra?.MAPBOX_ACCESS_TOKEN || process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN;

if (MAPBOX_ACCESS_TOKEN) {
  MapboxGL.setAccessToken(MAPBOX_ACCESS_TOKEN);
} else {
  console.warn('Mapbox access token is not configured. Maps may not render correctly.');
}

MapboxGL.setTelemetryEnabled(false);
