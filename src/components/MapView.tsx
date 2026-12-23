import { Ionicons } from '@expo/vector-icons';
import MapboxGL from '@rnmapbox/maps';
import Constants from 'expo-constants';
import * as Location from 'expo-location';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { locationService } from '../services/locationService';
import { VetPlace } from '../services/vetMapService';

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
      const lngs = framed.map((p) => p[0]);
      const lats = framed.map((p) => p[1]);
      cameraRef.current?.fitBounds(
        [Math.max(...lngs), Math.max(...lats)],
        [Math.min(...lngs), Math.min(...lats)],
        [80, 60, 80, 60],
        1000
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [places, initialCameraCenter, userCoordinate]);

  const handlePlacePress = (place: VetPlace) => {
    onPlacePress(place);
    animateCameraTo([place.longitude, place.latitude], 14);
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
      >
        <MapboxGL.Camera
          ref={cameraRef}
          defaultSettings={{
            centerCoordinate: initialCameraCenter,
            zoomLevel: initialZoomLevel,
          }}
          maxZoomLevel={18}
          minZoomLevel={3}
          animationMode="flyTo"
          animationDuration={1000}
        />

        {locationPermission && showUserLocation && (
          <MapboxGL.UserLocation visible showsUserHeadingIndicator renderMode={MapboxGL.UserLocationRenderMode.Native} />
        )}

        {places.map((place) => (
          // MarkerView renders live React views, so the icon font draws and
          // presses work (PointAnnotation snapshots to an image and drops icons).
          <MapboxGL.MarkerView
            key={place.id}
            id={place.id}
            coordinate={[place.longitude, place.latitude]}
            anchor={{ x: 0.5, y: 0.5 }}
            allowOverlap
            allowOverlapWithPuck
          >
            <Pressable
              onPress={() => handlePlacePress(place)}
              hitSlop={6}
              style={[styles.marker, place.id === selectedId && styles.markerSelected]}
              accessibilityRole="button"
              accessibilityLabel={`${place.name}, ${place.vets.length} ${place.vets.length === 1 ? 'vet' : 'vets'}`}
            >
              {place.vets.length > 1 ? (
                <Text style={styles.markerCount}>{place.vets.length}</Text>
              ) : (
                <Ionicons name="medkit" size={18} color="#ffffff" />
              )}
            </Pressable>
          </MapboxGL.MarkerView>
        ))}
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
  // One pin per place: a medkit for one vet, or how many vets are there.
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
