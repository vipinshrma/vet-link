import { VetPlace } from '../services/vetMapService';

export interface PlaceCluster {
  id: string;
  latitude: number;
  longitude: number;
  vetCount: number;
  places: VetPlace[];
}

// Pins are 36-44 points wide, so centres closer than this would touch.
const MIN_GAP = 52;

/** Mapbox screen position (Web Mercator, 512-point tiles) at a zoom level. */
const toScreen = (latitude: number, longitude: number, zoom: number) => {
  const size = 512 * 2 ** zoom;
  const sin = Math.sin((latitude * Math.PI) / 180);
  return {
    x: ((longitude + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
};

const merge = (a: PlaceCluster, b: PlaceCluster): PlaceCluster => {
  const places = [...a.places, ...b.places];
  const total = places.length;
  return {
    id: `${a.id}+${b.id}`,
    latitude: (a.latitude * a.places.length + b.latitude * b.places.length) / total,
    longitude: (a.longitude * a.places.length + b.longitude * b.places.length) / total,
    vetCount: a.vetCount + b.vetCount,
    places,
  };
};

/** Joins places whose pins would overlap at this zoom, until none do. */
export const clusterPlaces = (places: VetPlace[], zoom: number): PlaceCluster[] => {
  let pending = places.map(
    (place): PlaceCluster => ({
      id: place.id,
      latitude: place.latitude,
      longitude: place.longitude,
      vetCount: place.vets.length,
      places: [place],
    })
  );

  // Joining moves a pin to the middle, where it can touch another one, so repeat.
  for (;;) {
    const joined: PlaceCluster[] = [];
    for (const item of pending) {
      const a = toScreen(item.latitude, item.longitude, zoom);
      const near = joined.findIndex((other) => {
        const b = toScreen(other.latitude, other.longitude, zoom);
        return Math.hypot(a.x - b.x, a.y - b.y) < MIN_GAP;
      });
      if (near === -1) joined.push(item);
      else joined[near] = merge(joined[near], item);
    }
    if (joined.length === pending.length) return joined;
    pending = joined;
  }
};
