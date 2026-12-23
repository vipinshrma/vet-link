import { MAPBOX_ACCESS_TOKEN } from '../config/mapbox';
import { LocationCoordinates } from '../types';

export interface Route {
  distanceKm: number;
  minutes: number;
  /** Points along the road, as [longitude, latitude]. */
  path: [number, number][];
}

/** Driving route from Mapbox, or null when it knows no road between the two places. */
export const getDrivingRoute = async (from: LocationCoordinates, to: LocationCoordinates): Promise<Route | null> => {
  const places = `${from.longitude},${from.latitude};${to.longitude},${to.latitude}`;
  const response = await fetch(
    `https://api.mapbox.com/directions/v5/mapbox/driving/${places}?geometries=geojson&overview=full&access_token=${MAPBOX_ACCESS_TOKEN}`
  );
  const body = await response.json();
  if (body.code === 'NoRoute' || body.code === 'NoSegment') return null;
  const best = body.routes?.[0];
  if (!response.ok || !best) throw new Error(body.message ?? 'Could not load the route');
  return {
    distanceKm: best.distance / 1000,
    minutes: Math.max(1, Math.round(best.duration / 60)),
    path: best.geometry.coordinates,
  };
};
