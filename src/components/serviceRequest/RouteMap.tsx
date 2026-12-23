import { Ionicons } from '@expo/vector-icons';
import MapboxGL from '@rnmapbox/maps';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import '../../config/mapbox';
import { locationService } from '../../services/locationService';
import { getDrivingRoute, Route } from '../../services/routeService';
import { LocationCoordinates } from '../../types';
import { openDirections } from '../../utils/mapsUtils';

// While driving, look at the position this often, and only ask Mapbox for a new
// route after moving this far.
const REFRESH_MS = 60_000;
const REROUTE_KM = 0.1;

interface Props {
  /** The farm. */
  latitude: number;
  longitude: number;
  /** The vet is on the way, so the route follows them. */
  travelling: boolean;
}

type State = 'loading' | 'ready' | 'no-position' | 'no-route' | 'failed';

/** Map on the vet's job: where the farm is, where the vet is, and the road between. */
const RouteMap: React.FC<Props> = ({ latitude, longitude, travelling }) => {
  const [here, setHere] = useState<LocationCoordinates | null>(null);
  const [route, setRoute] = useState<Route | null>(null);
  const [state, setState] = useState<State>('loading');
  const [expanded, setExpanded] = useState(false);
  // Read here: SafeAreaView gets no insets inside a Modal, which hid the close button under the clock.
  const insets = useSafeAreaInsets();
  const routedFrom = useRef<LocationCoordinates | null>(null);

  const load = useCallback(async () => {
    const farm = { latitude, longitude };
    let position: LocationCoordinates;
    try {
      position = await locationService.quickCoordinates();
    } catch {
      // Keep showing the last known route; without one, say what is missing.
      if (!routedFrom.current) setState('no-position');
      return;
    }
    setHere(position);

    if (routedFrom.current && locationService.calculateDistance(routedFrom.current, position) < REROUTE_KM) return;
    try {
      const next = await getDrivingRoute(position, farm);
      routedFrom.current = position;
      setRoute(next);
      setState(next ? 'ready' : 'no-route');
    } catch {
      if (!routedFrom.current) setState('failed');
    }
  }, [latitude, longitude]);

  useEffect(() => {
    load();
    if (!travelling) return;
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load, travelling]);

  const retry = () => {
    setState('loading');
    load();
  };

  const straightKm = here ? locationService.calculateDistance(here, { latitude, longitude }) : null;
  const summary = {
    loading: 'Finding the route…',
    ready: route ? `${route.distanceKm.toFixed(1)} km · about ${route.minutes} min by car` : '',
    'no-route': `No road found on the map. About ${straightKm?.toFixed(1)} km in a straight line.`,
    'no-position': 'Allow location to see the route from where you are.',
    failed: 'Could not load the route. Check your connection.',
  }[state];

  const points: [number, number][] = [
    [longitude, latitude],
    ...(here ? [[here.longitude, here.latitude] as [number, number]] : []),
    ...(route?.path ?? []),
  ];
  const lngs = points.map((p) => p[0]);
  const lats = points.map((p) => p[1]);

  const renderMap = (interactive: boolean) => (
    <MapboxGL.MapView
      style={{ flex: 1 }}
      styleURL={MapboxGL.StyleURL.Street}
      logoEnabled={false}
      scaleBarEnabled={false}
      compassEnabled={interactive}
      scrollEnabled={interactive}
      zoomEnabled={interactive}
      rotateEnabled={interactive}
      pitchEnabled={false}
    >
      {points.length > 1 ? (
        <MapboxGL.Camera
          bounds={{
            ne: [Math.max(...lngs), Math.max(...lats)],
            sw: [Math.min(...lngs), Math.min(...lats)],
          }}
          padding={{ paddingTop: 48, paddingBottom: 36, paddingLeft: 36, paddingRight: 36 }}
          maxZoomLevel={17}
          animationDuration={0}
        />
      ) : (
        <MapboxGL.Camera centerCoordinate={[longitude, latitude]} zoomLevel={14} animationDuration={0} />
      )}

      {route && (
        <MapboxGL.ShapeSource
          id="route"
          shape={{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: route.path } }}
        >
          <MapboxGL.LineLayer
            id="route-line"
            style={{ lineColor: '#0284c7', lineWidth: 5, lineCap: 'round', lineJoin: 'round' }}
          />
        </MapboxGL.ShapeSource>
      )}

      {here && (
        <MapboxGL.MarkerView coordinate={[here.longitude, here.latitude]} allowOverlap>
          <View
            style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 3, borderColor: '#ffffff', backgroundColor: '#0284c7' }}
            accessibilityLabel="You are here"
          />
        </MapboxGL.MarkerView>
      )}
      <MapboxGL.MarkerView coordinate={[longitude, latitude]} anchor={{ x: 0.5, y: 0.5 }} allowOverlap>
        <View
          className="items-center justify-center"
          style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: '#ffffff', backgroundColor: '#047857' }}
          accessibilityLabel="The farm"
        >
          <Ionicons name="home" size={18} color="#ffffff" />
        </View>
      </MapboxGL.MarkerView>
    </MapboxGL.MapView>
  );

  return (
    <>
      <View className="rounded-xl overflow-hidden mt-3" style={{ height: 200 }}>
        {renderMap(false)}
        {/* On top of the map, so a drag scrolls the page and a tap opens the big map. */}
        <Pressable
          onPress={() => setExpanded(true)}
          className="absolute inset-0"
          accessibilityRole="button"
          accessibilityLabel={`Map to the farm. ${summary}`}
          accessibilityHint="Opens a bigger map"
        >
          <View className="absolute top-2 right-2 bg-white rounded-lg items-center justify-center" style={{ width: 32, height: 32 }}>
            <Ionicons name="expand" size={18} color="#334155" />
          </View>
        </Pressable>
      </View>

      <View className="flex-row items-center mt-2" accessibilityLiveRegion="polite">
        <Text className={`flex-1 text-base text-secondary-800 ${state === 'ready' ? 'font-inter-semibold' : 'font-inter'}`}>
          {summary}
        </Text>
        {(state === 'no-position' || state === 'failed') && (
          <TouchableOpacity onPress={retry} className="px-2 justify-center" style={{ minHeight: 44 }} accessibilityRole="button">
            <Text className="text-base font-inter-semibold text-emerald-700">Try again</Text>
          </TouchableOpacity>
        )}
      </View>

      <TouchableOpacity
        onPress={() => openDirections(latitude, longitude, here)}
        className="flex-row items-center justify-center rounded-xl border border-emerald-600 mt-3"
        style={{ minHeight: 44 }}
        accessibilityRole="button"
        accessibilityHint="Opens Google Maps"
      >
        <Ionicons name="navigate-outline" size={18} color="#059669" />
        <Text className="text-base font-inter-semibold text-emerald-700 ml-2">Start navigation</Text>
      </TouchableOpacity>

      <Modal visible={expanded} animationType="slide" onRequestClose={() => setExpanded(false)}>
        <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
          <View className="flex-row items-center px-4 py-2 border-b border-secondary-100">
            <Text className="flex-1 text-base font-inter-semibold text-secondary-800">{summary}</Text>
            <TouchableOpacity
              onPress={() => setExpanded(false)}
              className="items-center justify-center"
              style={{ width: 44, height: 44 }}
              accessibilityRole="button"
              accessibilityLabel="Close map"
            >
              <Ionicons name="close" size={26} color="#334155" />
            </TouchableOpacity>
          </View>
          {renderMap(true)}
        </View>
      </Modal>
    </>
  );
};

export default RouteMap;
