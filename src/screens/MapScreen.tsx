import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import VetMapView from '../components/MapView';
import { supabase } from '../config/supabase';
import { supabaseClinicService } from '../services/supabaseClinicService';
import { supabaseVetService } from '../services/supabaseVetService';
import { Clinic } from '../types';
import { openDirections, openLocationInMaps } from '../utils/mapsUtils';

type RootStackParamList = {
  ClinicDetails: { clinicId: string };
  VetDetails: { veterinarianId: string };
  Auth: undefined;
};

type MapScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

const isEmergencyClinic = (clinic: Clinic) =>
  clinic.services?.some((service) => {
    const s = service.toLowerCase();
    return s.includes('emergency') || s.includes('urgent');
  }) ?? false;

const isSpecialtyClinic = (clinic: Clinic) =>
  clinic.services?.some((service) => {
    const s = service.toLowerCase();
    return ['specialty', 'surgery', 'cardiology', 'oncology'].some((k) => s.includes(k));
  }) ?? false;

// Clinics without a real location (missing, or stored as 0,0) can't be placed on the map.
const hasLocation = (clinic: Clinic) => {
  const lat = clinic.coordinates?.latitude ?? clinic.latitude;
  const lng = clinic.coordinates?.longitude ?? clinic.longitude;
  return typeof lat === 'number' && typeof lng === 'number' && !(lat === 0 && lng === 0);
};

const MapScreen: React.FC = () => {
  const navigation = useNavigation<MapScreenNavigationProp>();
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [selectedClinic, setSelectedClinic] = useState<Clinic | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'emergency' | 'specialty'>('all');
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [clinicsLoading, setClinicsLoading] = useState(true);
  const [clinicsError, setClinicsError] = useState<string | null>(null);
  const [selectedVetCount, setSelectedVetCount] = useState<number | null>(null);

  const loadClinics = async () => {
    setClinicsLoading(true);
    setClinicsError(null);
    try {
      const all = await supabaseClinicService.getAllClinics();      setClinics(all.filter(hasLocation));
    } catch (error) {
      console.error('Error loading clinics:', error);
      setClinicsError('Could not load clinics. Check your connection and try again.');
    } finally {
      setClinicsLoading(false);
    }
  };

  useEffect(() => {
    loadClinics();
  }, []);

  // Vet count for the selected clinic's card
  useEffect(() => {
    if (!selectedClinic) return;
    let cancelled = false;
    setSelectedVetCount(null);
    supabaseVetService
      .getVeterinariansByClinic(selectedClinic.id)
      .then((vets) => !cancelled && setSelectedVetCount(vets.length))
      .catch(() => !cancelled && setSelectedVetCount(null));
    return () => {
      cancelled = true;
    };
  }, [selectedClinic]);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Auth' }],
        });
        return;
      }
      setUser(user);
    } catch (error) {
      console.error('Auth check failed:', error);
      navigation.reset({
        index: 0,
        routes: [{ name: 'Auth' }],
      });
    } finally {
      setIsAuthLoading(false);
    }
  };

  const emergencyClinicCount = useMemo(() => clinics.filter(isEmergencyClinic).length, [clinics]);
  const specialtyClinicCount = useMemo(() => clinics.filter(isSpecialtyClinic).length, [clinics]);

  const filteredClinics = useMemo(() => {
    switch (filterType) {
      case 'emergency':
        return clinics.filter(isEmergencyClinic);
      case 'specialty':
        return clinics.filter(isSpecialtyClinic);
      default:
        return clinics;
    }
  }, [filterType, clinics]);

  // Reset selected clinic when filter changes
  useEffect(() => {
    console.log('Filter changed, resetting selected clinic');
    setSelectedClinic(null);
  }, [filterType]);

  const handleMarkerPress = (clinic: Clinic) => {
    console.log('Marker pressed for clinic:', clinic.name);
    setSelectedClinic(clinic);
  };

  const handleClinicPress = (clinic: Clinic) => {
    console.log('Navigating to clinic details:', clinic.id);
    navigation.navigate('ClinicDetails', { clinicId: clinic.id });
  };

  const handleFilterPress = (newFilterType: 'all' | 'emergency' | 'specialty') => {
    console.log('Filter button pressed:', newFilterType);
    try {
      console.log('Clearing selected clinic...');
      setSelectedClinic(null);
      console.log('Setting filter type to:', newFilterType);
      setFilterType(newFilterType);
      console.log('Filter change completed successfully');
    } catch (error) {
      console.error('Error changing filter:', error);
    }
  };

  const renderFilterButtons = () => (
    <View style={styles.filterContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            filterType === 'all' && styles.filterButtonActive,
          ]}
          onPress={() => handleFilterPress('all')}
        >
          <Text
            style={[
              styles.filterButtonText,
              filterType === 'all' && styles.filterButtonTextActive,
            ]}
          >
            All Clinics ({clinics.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            filterType === 'emergency' && styles.filterButtonActive,
          ]}
          onPress={() => handleFilterPress('emergency')}
        >
          <Text
            style={[
              styles.filterButtonText,
              filterType === 'emergency' && styles.filterButtonTextActive,
            ]}
          >
            Emergency ({emergencyClinicCount})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            filterType === 'specialty' && styles.filterButtonActive,
          ]}
          onPress={() => handleFilterPress('specialty')}
        >
          <Text
            style={[
              styles.filterButtonText,
              filterType === 'specialty' && styles.filterButtonTextActive,
            ]}
          >
            Specialty ({specialtyClinicCount})
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );

  const renderClinicCard = () => {
    if (!selectedClinic) {
      console.log('No clinic selected');
      return null;
    }

    try {
      console.log('Rendering clinic card for:', selectedClinic.name);
      const isEmergency = isEmergencyClinic(selectedClinic);

      return (
        <View style={styles.clinicCard}>
          <TouchableOpacity
            style={styles.clinicCardContent}
            onPress={() => handleClinicPress(selectedClinic)}
          >
            <View style={styles.clinicHeader}>
              <Text style={styles.clinicName}>{selectedClinic.name}</Text>
              {isEmergency && (
                <View style={styles.emergencyBadge}>
                  <Text style={styles.emergencyText}>24/7</Text>
                </View>
              )}
            </View>

            <Text style={styles.clinicAddress}>
              {selectedClinic.address}, {selectedClinic.city}
            </Text>

            <View style={styles.clinicInfo}>
              <Text style={styles.clinicPhone}>{selectedClinic.phone}</Text>
              <View style={styles.ratingContainer}>
                <Text style={styles.rating}>⭐ {selectedClinic.rating}</Text>
                <Text style={styles.reviewCount}>
                  ({selectedClinic.reviewCount} reviews)
                </Text>
              </View>
            </View>

            <Text style={styles.vetCount}>
              {selectedVetCount === null
                ? 'Loading veterinarians…'
                : `${selectedVetCount} veterinarian${selectedVetCount !== 1 ? 's' : ''}`}
            </Text>

            {/* Map Actions */}
            <View style={styles.clinicMapActions}>
              <TouchableOpacity
                style={[styles.mapActionButton, styles.locationButton]}
                onPress={() => {
                  if (selectedClinic && selectedClinic.coordinates) {
                    openLocationInMaps(
                      selectedClinic.coordinates.latitude,
                      selectedClinic.coordinates.longitude,
                      selectedClinic.name,
                      selectedClinic.address
                    );
                  }
                }}
              >
                <Ionicons name="location" size={16} color="#10b981" />
                <Text style={styles.locationButtonText}>View Map</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.mapActionButton, styles.directionsButton]}
                onPress={() => {
                  if (selectedClinic && selectedClinic.coordinates) {
                    openDirections(
                      selectedClinic.coordinates.latitude,
                      selectedClinic.coordinates.longitude,
                      selectedClinic.name
                    );
                  }
                }}
              >
                <Ionicons name="navigate" size={16} color="#3b82f6" />
                <Text style={styles.directionsButtonText}>Directions</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.tapHint}>Tap for details</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => {
              console.log('Closing clinic card');
              setSelectedClinic(null);
            }}
          >
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>
      );
    } catch (error) {
      console.error('Error rendering clinic card:', error);
      return (
        <View style={styles.clinicCard}>
          <Text style={styles.errorText}>Error loading clinic details</Text>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setSelectedClinic(null)}
          >
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>
      );
    }
  };

  if (isAuthLoading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={{ color: '#6b7280', marginTop: 8 }}>Loading...</Text>
      </SafeAreaView>
    );
  }


  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={[styles.header, { flexDirection: 'row', alignItems: 'center' }]}>
        {navigation.canGoBack() && (
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={{ width: 44, height: 44, marginLeft: -10, marginRight: 2, alignItems: 'center', justifyContent: 'center' }}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="chevron-back" size={26} color="#0284c7" />
          </TouchableOpacity>
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Clinics map</Text>
          <Text style={styles.subtitle}>
            {clinicsLoading
              ? 'Loading clinics…'
              : `${filteredClinics.length} clinic${filteredClinics.length !== 1 ? 's' : ''}`}
          </Text>
        </View>
      </View>

      {renderFilterButtons()}

      <View style={styles.mapContainer}>
        {filteredClinics.length > 0 ? (
          <>
            <VetMapView
              clinics={filteredClinics}
              onMarkerPress={handleMarkerPress}
              showUserLocation={true}
              fitToClinics
              style={styles.map}
            />
          </>
        ) : (
          <View style={styles.noResults}>
            {clinicsLoading ? (
              <ActivityIndicator size="large" color="#0284c7" />
            ) : clinicsError ? (
              <>
                <Text style={styles.noResultsText}>{clinicsError}</Text>
                <TouchableOpacity
                  onPress={loadClinics}
                  style={{ marginTop: 12, minHeight: 44, paddingHorizontal: 20, borderRadius: 10, backgroundColor: '#0284c7', justifyContent: 'center' }}
                  accessibilityRole="button"
                >
                  <Text style={{ color: '#ffffff', fontWeight: '600' }}>Try again</Text>
                </TouchableOpacity>
              </>
            ) : (
              <Text style={styles.noResultsText}>
                {clinics.length === 0 ? 'No clinics with a location yet' : 'No clinics found for this filter'}
              </Text>
            )}
          </View>
        )}

        {renderClinicCard()}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  filterContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 12,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  filterButtonActive: {
    backgroundColor: '#3b82f6',
    borderColor: '#3b82f6',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  filterButtonTextActive: {
    color: '#ffffff',
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  noResults: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  noResultsText: {
    fontSize: 16,
    color: '#6b7280',
  },
  clinicCard: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  clinicCardContent: {
    padding: 16,
  },
  clinicHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingRight: 40, // room for the absolute close button
  },
  clinicName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    flex: 1,
  },
  emergencyBadge: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  emergencyText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  clinicAddress: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  clinicInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  clinicPhone: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '500',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rating: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1f2937',
    marginRight: 4,
  },
  reviewCount: {
    fontSize: 12,
    color: '#6b7280',
  },
  clinicMapActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    marginBottom: 8,
  },
  mapActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  locationButton: {
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#10b981',
  },
  locationButtonText: {
    marginLeft: 4,
    fontSize: 12,
    fontWeight: '600',
    color: '#10b981',
  },
  directionsButton: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#3b82f6',
  },
  directionsButtonText: {
    marginLeft: 4,
    fontSize: 12,
    fontWeight: '600',
    color: '#3b82f6',
  },
  vetCount: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  tapHint: {
    fontSize: 12,
    color: '#3b82f6',
    fontWeight: '500',
    textAlign: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    color: '#6b7280',
    fontWeight: 'bold',
  },
  errorText: {
    fontSize: 14,
    color: '#ef4444',
    textAlign: 'center',
    padding: 16,
  },
});

export default MapScreen;