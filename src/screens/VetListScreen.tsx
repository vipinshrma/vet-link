import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import VetCard from '../components/VetCard';
import { SPECIALTIES } from '../constants/specialties';
import { locationService } from '../services/locationService';
import { supabaseClinicService } from '../services/supabaseClinicService';
import { supabaseVetService } from '../services/supabaseVetService';
import { getVetLocations } from '../services/vetMapService';
import { Clinic, LocationCoordinates, SearchFilters, UserLocation, Veterinarian } from '../types';

interface VetListScreenProps {
  navigation: any;
}

const VetListScreen: React.FC<VetListScreenProps> = ({ navigation }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [locationPermissionGranted, setLocationPermissionGranted] = useState(false);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [veterinarians, setVeterinarians] = useState<Veterinarian[]>([]);
  const [filteredVets, setFilteredVets] = useState<Veterinarian[]>([]);
  const [showingOutsideRadius, setShowingOutsideRadius] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  // By vet id: their clinic, or a rough area for vets who only visit farms.
  const [vetLocations, setVetLocations] = useState<Record<string, LocationCoordinates>>({});

  const [filters, setFilters] = useState<SearchFilters>({
    radius: 25,
    specialties: [],
    services: [],
    rating: 0,
    availableToday: false,
    openNow: false,
  });

  const services = [
    'Vaccinations',
    'Dental Care',
    'Preventive Care',
    'Wellness Programs',
    'Emergency Care',
    'Surgery',
    'Diagnostics',
    'Grooming',
  ];

  useEffect(() => {
    const initializeScreen = async () => {
      try {
        await loadVeterinarians();
        await Promise.all([loadClinics(), loadVetLocations()]);
        // Don't block screen loading on location permission
        requestLocationPermission().catch(err => {
        });
      } catch (error) {
        console.error('Error initializing VetListScreen:', error);
      }
    };
    
    initializeScreen();
  }, []);

  useEffect(() => {
    if(!userLocation?.address) return;
    if (searchQuery.trim()) {
      handleSearch(searchQuery);
    } else {
      applyFilters();
    }
  }, [searchQuery, filters, veterinarians, userLocation, vetLocations]);

  // Separate effect for when userLocation changes - only re-sort if filters are active
  useEffect(() => {
    if(!userLocation?.address) return;
    if (userLocation && (filters.radius < 25 || getActiveFilterCount() > 0)) {
      // Only re-apply filters if user has active location-based filters
      applyFilters();
    }
  }, [userLocation]);

  const loadVeterinarians = async () => {
    if (loading) return;
    
    setLoading(true);
    try {
      // Get current location coordinates if available
      const locationParams = userLocation?.latitude && userLocation?.longitude
        ? { latitude: userLocation.latitude, longitude: userLocation.longitude }
        : undefined;

      const allVets = await supabaseVetService.getAllVeterinarians(locationParams);
      
      setVeterinarians(allVets);
      // Filtering waits for a location; without one, show the plain list.
      if (!userLocation?.address) setFilteredVets(allVets);
      setLoadFailed(false);
    } catch (error) {
      console.error('Error loading veterinarians from Supabase:', error);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const [refreshingLocation, setRefreshingLocation] = useState(false);

  // "Located" button: fetch a new GPS position so distances follow the user.
  const refreshUserLocation = async () => {
    if (refreshingLocation) return;
    setRefreshingLocation(true);
    try {
      setUserLocation(await locationService.refreshLocation());
    } catch (error: any) {
      Alert.alert('Location Error', error.message || 'Unable to update your location. Please try again.');
    } finally {
      setRefreshingLocation(false);
    }
  };

  const requestLocationPermission = async () => {
    try {
      // console.log('🗺️ Starting location permission request...');
      setLoading(true);
      
      // Check if permission already granted
      const hasPermission = await locationService.hasLocationPermission();
      // console.log('📍 Has location permission:', hasPermission);
      
      if (hasPermission) {
        // Permission is already granted, so a failure here is a bad fix (the
        // simulator drops its location provider, for example) — not a permission
        // problem. Degrade quietly: list still works, distances stay hidden.
        try {
          const location = await locationService.getCurrentLocation();
          setUserLocation(location);
          setLocationPermissionGranted(true);
        } catch (locationError) {
          console.log('Location fix failed with permission granted; distances hidden');
          setLocationPermissionGranted(false);
        }
        return;
      }

      // Request permission
      const result = await locationService.requestLocationPermission();
      if (result.granted) {
        const location = await locationService.getCurrentLocation();
        setUserLocation(location);
        setLocationPermissionGranted(true);
        // console.log('Location permission granted and location obtained:', location);
      } else {
        setLocationPermissionGranted(false);
        Alert.alert(
          'Location Permission Required', 
          result.error?.message || 'Location access is needed to find nearby veterinarians. You can still search without location-based results.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Settings', onPress: () => {
              // In a real app, you might want to open device settings
              console.log('Open device settings for location permission');
            }}
          ]
        );
      }
    } catch (error: any) {
      console.error('Error requesting location permission:', error);
      setLocationPermissionGranted(false);
      
      // Provide user-friendly error message
      const errorMessage = error.message || 'Unable to access location. Please try again or continue without location-based results.';
      Alert.alert('Location Error', errorMessage, [
        { text: 'Continue Without Location', style: 'cancel' },
        { text: 'Try Again', onPress: requestLocationPermission }
      ]);
    } finally {
      setLoading(false);
    }
  };

  /** Kilometres to the vet, or undefined when either place is unknown. */
  const distanceTo = (vet: Veterinarian): number | undefined => {
    const place = vetLocations[vet.id];
    if (!userLocation || !place) return undefined;
    return locationService.calculateDistance(userLocation.coordinates, place);
  };

  const applyFilters = async () => {
    let filtered = veterinarians;

    // If we have specialty filters, use Supabase service for better performance
    if (filters.specialties.length > 0) {
      try {
        setSearchLoading(true);
        const specialtyResults = await Promise.all(
          filters.specialties.map(specialty => 
            supabaseVetService.getVeterinariansBySpecialty(specialty)
          )
        );
        
        // Combine results and remove duplicates
        const combinedResults = specialtyResults.flat();
        const uniqueResults = combinedResults.filter((vet, index, self) => 
          self.findIndex(v => v.id === vet.id) === index
        );
        
        filtered = uniqueResults;
      } catch (error) {
        console.error('Error filtering by specialty:', error);
        // Fallback to local filtering
        filtered = filtered.filter(vet =>
          vet.specialties.some(specialty =>
            filters.specialties.includes(specialty)
          )
        );
      } finally {
        setSearchLoading(false);
      }
    }

    // Rating filter
    if (filters.rating > 0) {
      filtered = filtered.filter(vet => vet.rating >= filters.rating);
    }

    // Available today filter
    if (filters.availableToday) {
      filtered = filtered.filter(vet =>
        vet.availableSlots.some(slot => slot.isAvailable)
      );
    }

    // Apply proximity filtering if location is available and radius filter is set
    if (userLocation && filters.radius > 0) {
      const nearbyVets = filtered.filter(vet => (distanceTo(vet) ?? Infinity) <= filters.radius);

      // Nothing within the radius: keep every match (sorted nearest-first below)
      // and tell the user, instead of showing an empty list.
      if (nearbyVets.length > 0) {
        filtered = nearbyVets;
        setShowingOutsideRadius(false);
      } else {
        setShowingOutsideRadius(filtered.length > 0);
      }
    } else {
      setShowingOutsideRadius(false);
    }

    // Sort by distance if location available, otherwise by rating
    filtered = [...filtered].sort((a, b) => {
      // Primary sort by distance, when the difference is significant. Vets without
      // a known place come last.
      const distanceA = distanceTo(a) ?? Number.MAX_VALUE;
      const distanceB = distanceTo(b) ?? Number.MAX_VALUE;
      if (Math.abs(distanceA - distanceB) > 0.1) return distanceA - distanceB;
      
      // Secondary sort by rating
      return b.rating - a.rating;
    });

    setFilteredVets(filtered);
  };

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadVeterinarians();
    setRefreshing(false);
  }, []);

  const handleSearch = async (query: string) => {
    if (!query.trim()) {
      setFilteredVets(veterinarians);
      return;
    }

    setSearchLoading(true);
    try {
      const searchResults = await supabaseVetService.searchVeterinarians(query);
      setFilteredVets(searchResults);
    } catch (error) {
      console.error('Error searching veterinarians:', error);
      // Fallback to local filtering
      const filtered = veterinarians.filter(vet =>
        vet.name.toLowerCase().includes(query.toLowerCase()) ||
        vet.specialties.some(specialty =>
          specialty.toLowerCase().includes(query.toLowerCase())
        )
      );
      setFilteredVets(filtered);
    } finally {
      setSearchLoading(false);
    }
  };

  const resetFilters = () => {
    setFilters({
      radius: 25,
      specialties: [],
      services: [],
      rating: 0,
      availableToday: false,
      openNow: false,
    });
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (filters.specialties.length > 0) count++;
    if (filters.rating > 0) count++;
    if (filters.availableToday) count++;
    if (filters.openNow) count++;
    if (userLocation && filters.radius < 25) count++; // Count radius as active filter if changed from default
    return count;
  };

  const toggleSpecialty = (specialty: string) => {
    setFilters(prev => ({
      ...prev,
      specialties: prev.specialties.includes(specialty)
        ? prev.specialties.filter(s => s !== specialty)
        : [...prev.specialties, specialty]
    }));
  };

  const [clinics, setClinics] = useState<{[id: string]: Clinic}>({});

  const loadVetLocations = async () => {
    try {
      setVetLocations(await getVetLocations());
    } catch (error) {
      console.error('Error loading where vets are:', error);
    }
  };

  // Load clinics data
  const loadClinics = async () => {
    try {
      const allClinics = await supabaseClinicService.getAllClinics();
      const clinicsMap = allClinics.reduce((acc, clinic) => {
        acc[clinic.id] = clinic;
        return acc;
      }, {} as {[id: string]: Clinic});
      setClinics(clinicsMap);
    } catch (error) {
      console.error('Error loading clinics:', error);
    }
  };

  const renderVetCard = ({ item }: { item: Veterinarian }) => {
    const clinic = clinics[item.clinic_id];
    const distance = distanceTo(item);

    return (
      <VetCard
        veterinarian={item}
        clinic={clinic}
        distance={distance}
        distanceUnit="km"
        onPress={() => navigation.navigate('VetProfile', { veterinarianId: item.id })}
        onBookAppointment={() => navigation.navigate('BookAppointment', {
          veterinarianId: item.id,
          clinicId: item.clinic_id
        })}
      />
    );
  };

  const renderLoadError = () => (
    <View className="flex-1 justify-center items-center py-20">
      <Ionicons name="cloud-offline-outline" size={64} color="#94a3b8" />
      <Text className="text-xl font-semibold text-gray-900 mt-4">Could not load vets</Text>
      <Text className="text-gray-600 mt-2 text-center px-8">Check your internet connection and try again.</Text>
      <TouchableOpacity
        onPress={handleRefresh}
        className="bg-blue-600 px-6 rounded-lg mt-4 items-center justify-center"
        style={{ minHeight: 48 }}
        accessibilityRole="button"
      >
        <Text className="text-white font-medium">Try again</Text>
      </TouchableOpacity>
    </View>
  );

  const renderEmptyState = () => (
    <View className="flex-1 justify-center items-center py-20">
      <Ionicons name="search" size={64} color="#d1d5db" />
      <Text className="text-xl font-semibold text-gray-900 mt-4">
        No veterinarians found
      </Text>
      <Text className="text-gray-600 mt-2 text-center px-8">
        Try adjusting your search criteria or filters to find more results.
      </Text>
      <TouchableOpacity
        onPress={resetFilters}
        className="bg-blue-600 px-6 py-3 rounded-lg mt-4"
      >
        <Text className="text-white font-medium">Clear Filters</Text>
      </TouchableOpacity>
    </View>
  );

  const renderLoadingFooter = () => {
    if (!loading && !searchLoading) return null;
    
    return (
      <View className="py-4">
        <ActivityIndicator size="small" color="#3b82f6" />
        <Text className="text-center text-gray-600 mt-2">
          {searchLoading ? 'Searching...' : 'Loading...'}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      {/* Header */}
      <View className="bg-white px-4 py-3 border-b border-gray-100">
        <View className="flex-row items-center justify-between mb-3">
          {navigation.canGoBack() && (
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className="-ml-2 mr-1 items-center justify-center"
              style={{ width: 44, height: 44 }}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="chevron-back" size={26} color="#0284c7" />
            </TouchableOpacity>
          )}
          <View className="flex-1">
            <Text className="text-2xl font-bold text-gray-900">Find Veterinarians</Text>
            {locationPermissionGranted && userLocation && (
              <Text className="text-sm text-green-600 mt-1">
                📍 {userLocation.city ? `${userLocation.city}, ${userLocation.state}` : 'Location enabled'}
              </Text>
            )}
          </View>
          
          {!locationPermissionGranted ? (
            <TouchableOpacity
              onPress={requestLocationPermission}
              className="bg-blue-50 px-3 py-2 rounded-lg flex-row items-center"
            >
              <Ionicons name="location" size={16} color="#3b82f6" />
              <Text className="text-blue-600 ml-1 text-sm font-medium">Enable</Text>
            </TouchableOpacity>
          ) : userLocation && (
            <TouchableOpacity
              onPress={refreshUserLocation}
              disabled={refreshingLocation}
              className="bg-green-50 px-3 py-2 rounded-lg flex-row items-center"
              style={{ minHeight: 44 }}
              accessibilityRole="button"
              accessibilityLabel="Update my location"
              accessibilityState={{ busy: refreshingLocation }}
            >
              {refreshingLocation ? (
                <ActivityIndicator size="small" color="#10b981" />
              ) : (
                <Ionicons name="refresh" size={16} color="#10b981" />
              )}
              <Text className="text-green-600 ml-1 text-sm font-medium">
                {refreshingLocation ? 'Updating' : 'Located'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Search Bar */}
        <View className="flex-row items-center">
          <View className="flex-1 bg-gray-100 rounded-lg px-4 py-3 flex-row items-center">
            <Ionicons name="search" size={20} color="#6b7280" />
            <TextInput
              placeholder="Search by name or specialty..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              className="flex-1 ml-3 text-gray-900"
              accessibilityLabel="Search veterinarians"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color="#6b7280" />
              </TouchableOpacity>
            )}
          </View>

          {/* Filter Button */}
          <TouchableOpacity
            onPress={() => setShowFilters(true)}
            className="bg-blue-600 p-3 rounded-lg relative ml-3"
          >
            <Ionicons name="filter" size={20} color="white" />
            {getActiveFilterCount() > 0 && (
              <View className="absolute -top-1 -right-1 bg-red-500 w-5 h-5 rounded-full flex items-center justify-center">
                <Text className="text-white text-xs font-bold">
                  {getActiveFilterCount()}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Active Filters */}
        {(filters.specialties.length > 0 || filters.rating > 0 || filters.availableToday || (userLocation && filters.radius < 25)) && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-3">
            <View className="flex-row">
              {userLocation && filters.radius < 25 && (
                <View className="bg-purple-100 px-3 py-1 rounded-full mr-2">
                  <Text className="text-purple-800 text-sm">Within {filters.radius} km</Text>
                </View>
              )}
              {filters.specialties.map(specialty => (
                <View key={specialty} className="bg-blue-100 px-3 py-1 rounded-full mr-2">
                  <Text className="text-blue-800 text-sm">{specialty}</Text>
                </View>
              ))}
              {filters.rating > 0 && (
                <View className="bg-yellow-100 px-3 py-1 rounded-full mr-2">
                  <Text className="text-yellow-800 text-sm">{filters.rating}+ stars</Text>
                </View>
              )}
              {filters.availableToday && (
                <View className="bg-green-100 px-3 py-1 rounded-full mr-2">
                  <Text className="text-green-800 text-sm">Available Today</Text>
                </View>
              )}
            </View>
          </ScrollView>
        )}
      </View>

      {/* Vet List */}
      <FlatList
        data={filteredVets}
        renderItem={renderVetCard}
        keyExtractor={(item) => item.id}
        style={{ flex: 1, backgroundColor: '#f9fafb' }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#3b82f6']}
          />
        }
        onEndReached={undefined}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={loading ? null : loadFailed ? renderLoadError : renderEmptyState}
        ListHeaderComponent={
          showingOutsideRadius && filteredVets.length > 0 ? (
            <View className="mx-4 mt-2 mb-1 flex-row items-start rounded-xl bg-primary-50 px-4 py-3">
              <Ionicons name="information-circle-outline" size={18} color="#0369a1" style={{ marginTop: 1 }} />
              <Text className="ml-2 flex-1 text-sm font-inter text-primary-700">
                No vets within {filters.radius} km. Showing the nearest ones instead.
              </Text>
            </View>
          ) : null
        }
        ListFooterComponent={renderLoadingFooter}
        contentContainerStyle={filteredVets.length === 0 ? { flex: 1 } : { paddingVertical: 8 }}
      />

      {/* Filter Modal */}
      <Modal
        visible={showFilters}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView className="flex-1 bg-white">
          <View className="flex-row items-center justify-between p-4 border-b border-gray-100">
            <TouchableOpacity onPress={() => setShowFilters(false)}>
              <Ionicons name="close" size={24} color="#374151" />
            </TouchableOpacity>
            <Text className="text-lg font-semibold text-gray-900">Filters</Text>
            <TouchableOpacity onPress={resetFilters}>
              <Text className="text-blue-600 font-medium">Reset</Text>
            </TouchableOpacity>
          </View>

          <ScrollView className="flex-1 p-4">
            {/* Specialties */}
            <View className="mb-6">
              <Text className="text-lg font-semibold text-gray-900 mb-3">Specialties</Text>
              <View className="flex-row flex-wrap">
                {SPECIALTIES.map(specialty => (
                  <TouchableOpacity
                    key={specialty}
                    onPress={() => toggleSpecialty(specialty)}
                    className={`mr-2 mb-2 px-4 py-2 rounded-full border ${
                      filters.specialties.includes(specialty)
                        ? 'bg-blue-600 border-blue-600'
                        : 'bg-white border-gray-300'
                    }`}
                  >
                    <Text className={`${
                      filters.specialties.includes(specialty)
                        ? 'text-white'
                        : 'text-gray-700'
                    }`}>
                      {specialty}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Rating */}
            <View className="mb-6">
              <Text className="text-lg font-semibold text-gray-900 mb-3">Minimum Rating</Text>
              <View className="flex-row">
                {[4.0, 4.5, 4.8].map(rating => (
                  <TouchableOpacity
                    key={rating}
                    onPress={() => setFilters(prev => ({ 
                      ...prev, 
                      rating: prev.rating === rating ? 0 : rating 
                    }))}
                    className={`px-4 py-2 rounded-lg border flex-row items-center mr-3 ${
                      filters.rating === rating
                        ? 'bg-yellow-50 border-yellow-300'
                        : 'bg-white border-gray-300'
                    }`}
                  >
                    <Ionicons name="star" size={16} color="#fbbf24" />
                    <Text className="ml-1 text-gray-700">{rating}+</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Distance/Radius Filter */}
            {userLocation && locationPermissionGranted && (
              <View className="mb-6">
                <Text className="text-lg font-semibold text-gray-900 mb-3">
                  Distance Range
                </Text>
                <Text className="text-sm text-gray-600 mb-3">
                  Show vets within {filters.radius} km
                </Text>
                <View className="flex-row flex-wrap">
                  {[5, 10, 15, 25, 50].map(radius => (
                    <TouchableOpacity
                      key={radius}
                      onPress={() => setFilters(prev => ({ 
                        ...prev, 
                        radius 
                      }))}
                      className={`mr-3 mb-3 px-4 py-2 rounded-lg border flex-row items-center ${
                        filters.radius === radius
                          ? 'bg-blue-600 border-blue-600'
                          : 'bg-white border-gray-300'
                      }`}
                    >
                      <Ionicons 
                        name="location" 
                        size={16} 
                        color={filters.radius === radius ? 'white' : '#6b7280'} 
                      />
                      <Text className={`ml-2 ${
                        filters.radius === radius
                          ? 'text-white'
                          : 'text-gray-700'
                      }`}>
                        {radius} km
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* Availability */}
            <View className="mb-6">
              <Text className="text-lg font-semibold text-gray-900 mb-3">Availability</Text>
              <TouchableOpacity
                onPress={() => setFilters(prev => ({ 
                  ...prev, 
                  availableToday: !prev.availableToday 
                }))}
                className={`p-4 rounded-lg border flex-row items-center justify-between ${
                  filters.availableToday
                    ? 'bg-green-50 border-green-300'
                    : 'bg-white border-gray-300'
                }`}
              >
                <Text className="text-gray-700">Available Today</Text>
                <View className={`w-6 h-6 rounded-full border-2 ${
                  filters.availableToday
                    ? 'bg-green-600 border-green-600'
                    : 'border-gray-300'
                }`}>
                  {filters.availableToday && (
                    <Ionicons name="checkmark" size={14} color="white" />
                  )}
                </View>
              </TouchableOpacity>
            </View>
          </ScrollView>

          {/* Apply Button */}
          <View className="p-4 border-t border-gray-100">
            <TouchableOpacity
              onPress={() => setShowFilters(false)}
              className="bg-blue-600 py-4 rounded-lg"
            >
              <Text className="text-white text-center font-semibold text-lg">
                Apply Filters ({filteredVets.length} results)
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

export default VetListScreen;