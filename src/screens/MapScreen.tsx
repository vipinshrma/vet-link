import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import VetMapView from '../components/MapView';
import { getVetPlaces, MapVet, VetPlace } from '../services/vetMapService';
import { RootStackParamList } from '../types';

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

const describeVet = (vet: MapVet) => {
  const role = vet.role === 'technician' ? 'Technician' : 'Vet';
  return vet.reviewCount > 0
    ? `${role} · ${vet.rating.toFixed(1)} ★ (${vet.reviewCount})`
    : `${role} · No reviews yet`;
};

const MapScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [places, setPlaces] = useState<VetPlace[]>([]);
  const [selected, setSelected] = useState<VetPlace | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setPlaces(await getVetPlaces());
    } catch (error) {
      console.error('Error loading the vet map:', error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const vetCount = places.reduce((total, place) => total + place.vets.length, 0);
  const subtitle = loading
    ? 'Loading vets…'
    : failed
      ? 'Vets not loaded'
      : `${count(vetCount, 'vet')} in ${count(places.length, 'place')}`;

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      <View className="flex-row items-center border-b border-gray-200 px-4 py-3">
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          className="-ml-2 mr-1 items-center justify-center"
          style={{ width: 44, height: 44 }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={26} color="#0284c7" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-2xl font-bold text-gray-900">Vets on the map</Text>
          <Text className="text-sm text-gray-600">{subtitle}</Text>
        </View>
      </View>

      {places.length === 0 ? (
        <View className="flex-1 items-center justify-center bg-gray-50 px-8">
          {loading ? (
            <ActivityIndicator size="large" color="#0284c7" />
          ) : failed ? (
            <>
              <Text className="text-center text-base text-gray-600">
                Could not load vets. Check your connection and try again.
              </Text>
              <TouchableOpacity
                onPress={load}
                className="mt-3 justify-center rounded-xl px-5"
                style={{ minHeight: 44, backgroundColor: '#0284c7' }}
                accessibilityRole="button"
              >
                <Text className="font-semibold text-white">Try again</Text>
              </TouchableOpacity>
            </>
          ) : (
            <Text className="text-center text-base text-gray-600">No vets on the map yet</Text>
          )}
        </View>
      ) : (
        <View className="flex-1">
          <VetMapView places={places} selectedId={selected?.id} onPlacePress={setSelected} />

          {selected && (
            <View
              className="absolute bottom-6 left-4 right-4 rounded-2xl border border-gray-200 bg-white p-4"
              style={{ maxHeight: 320 }}
            >
              <View className="flex-row items-start">
                <View className="flex-1">
                  <Text className="text-lg font-bold text-gray-900">{selected.name}</Text>
                  <Text className="text-sm text-gray-600">
                    {selected.isApproximate ? 'Visits farms. Area is approximate.' : count(selected.vets.length, 'vet')}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setSelected(null)}
                  className="-mr-2 -mt-2 items-center justify-center"
                  style={{ width: 44, height: 44 }}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                >
                  <Ionicons name="close" size={22} color="#6b7280" />
                </TouchableOpacity>
              </View>
              <ScrollView style={{ flexGrow: 0 }}>
                {selected.vets.map((vet) => (
                  <TouchableOpacity
                    key={vet.id}
                    onPress={() => navigation.navigate('VetProfile', { veterinarianId: vet.id })}
                    className="flex-row items-center border-t border-gray-100 py-2"
                    style={{ minHeight: 56 }}
                    accessibilityRole="button"
                    accessibilityLabel={`${vet.name}, ${describeVet(vet)}`}
                  >
                    <View className="flex-1">
                      <Text className="text-base font-semibold text-gray-900">{vet.name}</Text>
                      <Text className="text-sm text-gray-600">{describeVet(vet)}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      )}
    </SafeAreaView>
  );
};

export default MapScreen;
