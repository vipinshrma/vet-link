import { Ionicons } from '@expo/vector-icons';
import MapboxGL from '@rnmapbox/maps';
import Constants from 'expo-constants';
import * as Location from 'expo-location';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { locationService } from '../services/locationService';
import { VetPlace } from '../services/vetMapService';
import { clusterPlaces, PlaceCluster } from '../utils/clusterPlaces';

type MapRegion = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

interface VetMapViewProps {
  /** The map opens on the places near the user, or on all of them if none are near. */
  places: VetPlace[];
  selectedId?: string;
  onPlacePress: (place: VetPlace) => void;
  showUserLocation?: boolean;
  initialRegion?: MapRegion;
  style?: any;
}

const DEFAULT_REGION: MapRegion = {
  latitude: 27.7172, // Kathmandu
  longitude: 85.324,
  latitudeDelta: 0.0922,
  longitudeDelta: 0.0421,
};

const MAPBOX_ACCESS_TOKEN =
  Constants.expoConfig?.extra?.MAPBOX_ACCESS_TOKEN || process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN;

if (MAPBOX_ACCESS_TOKEN) {
  MapboxGL.setAccessToken(MAPBOX_ACCESS_TOKEN);
} else {
  console.warn('Mapbox access token is not configured. Maps may not render correctly.');
}

MapboxGL.setTelemetryEnabled(false);

// Same distance as emergency matching.
const NEARBY_KM = 15;
const MAX_ZOOM = 18;

// Regroup every half zoom step, not on every frame. Rounding down means pins
// are never closer on screen than the grouping assumed.
const toZoomStep = (zoom: number) => Math.floor(zoom * 2) / 2;

const getCoordinateTuple = (region: MapRegion): [number, number] => [region.longitude, region.latitude];

const calculateZoomFromDelta = (latitudeDelta?: number): number => {
  if (!latitudeDelta) return 12;
  const zoom = Math.log2(360 / latitudeDelta);
  return Math.max(3, Math.min(16, zoom));
};

const VetMapView: React.FC<VetMapViewProps> = ({
  places,
  selectedId,
  onPlacePress,
  showUserLocation = true,
  initialRegion = DEFAULT_REGION,
  style,
}) => {
  const [locationPermission, setLocationPermission] = useState<boolean>(false);
  const [initialCameraCenter, setInitialCameraCenter] = useState<[number, number] | null>(null);
  const [userCoordinate, setUserCoordinate] = useState<[number, number] | null>(null);
  const [initialZoomLevel, setInitialZoomLevel] = useState<number>(calculateZoomFromDelta(initialRegion.latitudeDelta));
  const [zoomStep, setZoomStep] = useState(toZoomStep(initialZoomLevel));
  const zoomRef = useRef(initialZoomLevel);
  const clusters = useMemo(() => clusterPlaces(places, zoomStep), [places, zoomStep]);
  const cameraRef = useRef<MapboxGL.Camera>(null);

  const fallbackToInitialRegion = () => {
    setInitialCameraCenter(getCoordinateTuple(initialRegion));
    setInitialZoomLevel(calculateZoomFromDelta(initialRegion.latitudeDelta));
  };

  const requestLocationPermission = async () => {
    try {
      if (Platform.OS === 'android') {
        await MapboxGL.requestAndroidLocationPermissions();
      }

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        setLocationPermission(true);
        await getCurrentLocation();
      } else {
        Alert.alert(
          'Location Permission',
          'Location permission is needed to show nearby veterinarians.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Settings', onPress: () => Location.requestForegroundPermissionsAsync() },
          ]
        );
        fallbackToInitialRegion();
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
      fallbackToInitialRegion();
    }
  };

  const getCurrentLocation = async () => {
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const coordinate: [number, number] = [location.coords.longitude, location.coords.latitude];
      setUserCoordinate(coordinate);
      setInitialCameraCenter(coordinate);
      setInitialZoomLevel(13);
    } catch (error) {
      console.error('Error getting current location:', error);
      Alert.alert('Location Error', 'Unable to get your current location.');
      fallbackToInitialRegion();
    }
  };

  const animateCameraTo = (coordinate: [number, number], zoomLevel = 13) => {
    cameraRef.current?.setCamera({
      centerCoordinate: coordinate,
      zoomLevel,
      animationDuration: 1000,
    });
  };

  const frame = (points: [number, number][]) => {
    const lngs = points.map((p) => p[0]);
    const lats = points.map((p) => p[1]);
    cameraRef.current?.fitBounds(
      [Math.max(...lngs), Math.max(...lats)],
      [Math.min(...lngs), Math.min(...lats)],
      [80, 60, 80, 60],
      1000
    );
  };

  useEffect(() => {
    requestLocationPermission();
  }, [showUserLocation]);

  // Frame the places once the camera exists.
  useEffect(() => {
    if (!initialCameraCenter || places.length === 0) return;
    const nearby = userCoordinate
      ? places.filter(
          (place) =>
            locationService.calculateDistance(
              { latitude: userCoordinate[1], longitude: userCoordinate[0] },
              { latitude: place.latitude, longitude: place.longitude }
            ) <= NEARBY_KM
        )
      : [];
    const framed = (nearby.length > 0 ? nearby : places).map((p): [number, number] => [p.longitude, p.latitude]);
    if (nearby.length > 0 && userCoordinate) framed.push(userCoordinate);

    const timer = setTimeout(() => {
      if (framed.length === 1) {
        animateCameraTo(framed[0], 13);
        return;
      }
      frame(framed);
    }, 300);
    return () => clearTimeout(timer);
  }, [places, initialCameraCenter, userCoordinate]);

  const handlePress = ({ places: grouped }: PlaceCluster) => {
    // Zoom in to split the group, unless its places are too close to ever split.
    if (grouped.length > 1 && clusterPlaces(grouped, MAX_ZOOM).length > 1) {
      frame(grouped.map((p): [number, number] => [p.longitude, p.latitude]));
      return;
    }
    const place = { ...grouped[0], vets: grouped.flatMap((p) => p.vets) };
    onPlacePress(place);
    animateCameraTo([place.longitude, place.latitude], Math.max(14, zoomRef.current));
  };

  if (!initialCameraCenter) {
    return (
      <View style={[styles.container, styles.loadingContainer, style]}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <MapboxGL.MapView
        styleURL={MapboxGL.StyleURL.Street}
        style={styles.map}
        logoEnabled={false}
        compassEnabled
        rotateEnabled
        pitchEnabled
        scaleBarEnabled={false}
        onCameraChanged={({ properties }) => {
          zoomRef.current = properties.zoom;
          setZoomStep(toZoomStep(properties.zoom));
        }}
      >
        <MapboxGL.Camera
          ref={cameraRef}
          defaultSettings={{
            centerCoordinate: initialCameraCenter,
            zoomLevel: initialZoomLevel,
          }}
          maxZoomLevel={MAX_ZOOM}
          minZoomLevel={3}
          animationMode="flyTo"
          animationDuration={1000}
        />

        {locationPermission && showUserLocation && (
          <MapboxGL.UserLocation visible showsUserHeadingIndicator renderMode={MapboxGL.UserLocationRenderMode.Native} />
        )}

        {clusters.map((cluster) => {
          const isGroup = cluster.places.length > 1;
          const vets = `${cluster.vetCount} ${cluster.vetCount === 1 ? 'vet' : 'vets'}`;
          return (
            // MarkerView renders live React views, so the icon font draws and
            // presses work (PointAnnotation snapshots to an image and drops icons).
            <MapboxGL.MarkerView
              key={cluster.id}
              id={cluster.id}
              coordinate={[cluster.longitude, cluster.latitude]}
              anchor={{ x: 0.5, y: 0.5 }}
              allowOverlap
              allowOverlapWithPuck
            >
              <Pressable
                onPress={() => handlePress(cluster)}
                hitSlop={6}
                style={[
                  styles.marker,
                  isGroup && styles.markerGroup,
                  cluster.places.some((p) => p.id === selectedId) && styles.markerSelected,
                ]}
                accessibilityRole="button"
                accessibilityLabel={
                  isGroup
                    ? `${vets} in ${cluster.places.length} places, tap to zoom in`
                    : `${cluster.places[0].name}, ${vets}`
                }
              >
                {cluster.vetCount > 1 ? (
                  <Text style={styles.markerCount}>{cluster.vetCount}</Text>
                ) : (
                  <Ionicons name="medkit" size={18} color="#ffffff" />
                )}
              </Pressable>
            </MapboxGL.MarkerView>
          );
        })}
      </MapboxGL.MapView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width: '100%',
    height: '100%',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Square pin: one place, with a medkit for one vet or how many vets are there.
  marker: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: '#047857',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
  // Round pin: several places that split apart when zoomed in.
  markerGroup: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  markerSelected: {
    backgroundColor: '#0284c7',
  },
  markerCount: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default VetMapView;
