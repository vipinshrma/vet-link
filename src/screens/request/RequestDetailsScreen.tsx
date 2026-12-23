import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import { Pet, RootStackParamList } from '../../types';
import { serviceRequestService, ServiceRequestError, ServiceType, Urgency } from '../../services/serviceRequestService';
import { supabasePetService } from '../../services/supabasePetService';
import { locationService } from '../../services/locationService';
import { uploadPhoto } from '../../services/photoUpload';
import ScreenHeader from '../../components/serviceRequest/ScreenHeader';
import { formatNpr, serviceIcon } from '../../components/serviceRequest/requestUi';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'RequestDetails'>;

const MAX_PHOTOS = 3;

interface Spot {
  latitude: number;
  longitude: number;
  address?: string;
}

/** Step 2 of a request: which animal, how urgent, photos, where. The fee is shown before sending. */
const RequestDetailsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { serviceCode, vet } = useRoute<Route>().params;
  const userId = useSelector((state: RootState) => state.auth.user?.id);

  const [service, setService] = useState<ServiceType | null>(null);
  const [pets, setPets] = useState<Pet[]>([]);
  const [animalId, setAnimalId] = useState<string | null>(null);
  const [urgency, setUrgency] = useState<Urgency>(serviceCode === 'EMERGENCY' ? 'emergency' : 'scheduled');
  const [description, setDescription] = useState('');
  const [photoUris, setPhotoUris] = useState<string[]>([]);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isEmergency = serviceCode === 'EMERGENCY';
  // Urgent requests go to everyone at once, so they never wait for one vet.
  const askedVet = urgency === 'emergency' ? undefined : vet;

  // The form shrinks when the keyboard opens, which can hide the problem box.
  // Scroll it back into view once the keyboard is up.
  const scrollRef = useRef<ScrollView>(null);
  const descriptionY = useRef(0);
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () =>
      scrollRef.current?.scrollTo({ y: Math.max(descriptionY.current - 12, 0), animated: true })
    );
    return () => sub.remove();
  }, []);

  const locate = useCallback(async () => {
    setLocating(true);
    setLocationError(null);
    try {
      const here = await locationService.refreshLocation();
      setSpot({
        latitude: here.coordinates.latitude,
        longitude: here.coordinates.longitude,
        address: here.address,
      });
    } catch (e: any) {
      setLocationError(e?.message ?? 'Could not get your location');
    } finally {
      setLocating(false);
    }
  }, []);

  useEffect(() => {
    serviceRequestService
      .listServiceTypes()
      .then((all) => setService(all.find((s) => s.code === serviceCode) ?? null))
      .catch(() => setService(null));
    if (userId) {
      supabasePetService
        .getUserPets(userId)
        .then(setPets)
        .catch(() => setPets([]));
    }
    locate();
  }, [serviceCode, userId, locate]);

  const addPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Photos blocked', 'Allow photo access in Settings to add pictures.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      selectionLimit: MAX_PHOTOS - photoUris.length,
      quality: 0.8,
    });
    if (!result.canceled) {
      setPhotoUris((prev) => [...prev, ...result.assets.map((a) => a.uri)].slice(0, MAX_PHOTOS));
    }
  };

  const submit = async (askVet = true) => {
    if (!spot || !userId || submitting) return;
    setSubmitting(true);
    try {
      const photoUrls: string[] = [];
      for (const uri of photoUris) {
        const { publicUrl } = await uploadPhoto(`request-${userId}`, uri);
        photoUrls.push(publicUrl);
      }
      const request = await serviceRequestService.create({
        serviceCode,
        urgency,
        latitude: spot.latitude,
        longitude: spot.longitude,
        address: spot.address,
        animalId: animalId ? Number(animalId) : undefined,
        description: description.trim() || undefined,
        photoUrls,
        technicianId: askVet ? askedVet?.id : undefined,
      });
      navigation.replace('RequestStatus', { requestId: request.id });
    } catch (e: any) {
      if (e instanceof ServiceRequestError && e.code.startsWith('vet_')) {
        Alert.alert('Request not sent', `${e.message} Ask all vets nearby instead?`, [
          { text: 'Not now', style: 'cancel' },
          { text: 'Ask all nearby', onPress: () => submit(false) },
        ]);
        return;
      }
      Alert.alert('Request not sent', e?.message ?? 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const canSubmit = !!spot && !!service && !submitting;

  return (
    <SafeAreaView className="flex-1 bg-secondary-50" edges={['top']}>
      <ScreenHeader
        title={service?.name ?? 'Request details'}
        subtitle="Tell the technician what's wrong"
        onBack={navigation.goBack}
      />

      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Service and fee */}
          {/* Rendered before the service loads so the form below does not jump. */}
          <View
            className="bg-white rounded-xl border border-secondary-100 p-4 flex-row items-center mb-6"
            style={{ minHeight: 78 }}
          >
            <View
              className={`${isEmergency ? 'bg-red-50' : 'bg-primary-50'} rounded-lg items-center justify-center mr-3`}
              style={{ width: 44, height: 44 }}
            >
              <Ionicons name={serviceIcon(serviceCode)} size={24} color={isEmergency ? '#dc2626' : '#0369a1'} />
            </View>
            <View className="flex-1">
              <Text className="text-base font-inter-semibold text-secondary-800">{service?.name ?? 'Loading service…'}</Text>
              <Text className="text-sm font-inter text-secondary-500">Visit fee, medicine extra</Text>
            </View>
            <Text className="text-lg font-inter-bold text-secondary-800">{service ? formatNpr(service.base_fee_npr) : ''}</Text>
          </View>

          {/* Who gets the request */}
          {vet && (
            <View
              className={`${askedVet ? 'bg-primary-50' : 'bg-red-50'} rounded-xl p-4 flex-row items-start mb-6`}
              accessibilityLiveRegion="polite"
            >
              <Ionicons name={askedVet ? 'person-circle' : 'people-circle'} size={24} color={askedVet ? '#0369a1' : '#dc2626'} />
              <View className="flex-1 ml-3">
                <Text className="text-base font-inter-semibold text-secondary-800">
                  {askedVet ? `${vet.name} is asked first` : 'All vets nearby are asked'}
                </Text>
                <Text className="text-sm font-inter text-secondary-600 mt-0.5">
                  {askedVet
                    ? 'If they do not accept within 5 minutes, we ask all vets nearby.'
                    : `Urgent requests do not wait for ${vet.name}, so help comes faster.`}
                </Text>
              </View>
            </View>
          )}

          {/* Animal */}
          <Text className="text-base font-inter-semibold text-secondary-700 mb-2">Which animal?</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-6 -mx-1"
            contentContainerStyle={{ paddingHorizontal: 4 }}
          >
            {[
              { id: null as string | null, name: 'Not listed' },
              ...pets.map((p) => ({
                id: String(p.id),
                name: p.name,
                photo: p.photoURL,
                species: p.species,
              })),
            ].map((item: any) => {
              const selected = animalId === item.id;
              return (
                <TouchableOpacity
                  key={item.id ?? 'none'}
                  onPress={() => setAnimalId(item.id)}
                  className={`mr-2 px-4 rounded-full flex-row items-center border ${
                    selected ? 'bg-primary-600 border-primary-600' : 'bg-white border-secondary-200'
                  }`}
                  style={{ minHeight: 44 }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={item.species ? `${item.name}, ${item.species}` : item.name}
                >
                  {item.photo ? (
                    <Image
                      source={{ uri: item.photo }}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 13,
                        marginRight: 8,
                      }}
                    />
                  ) : null}
                  <Text className={`font-inter-medium ${selected ? 'text-white' : 'text-secondary-700'}`}>{item.name}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Urgency */}
          {!isEmergency && (
            <>
              <Text className="text-base font-inter-semibold text-secondary-700 mb-2">How urgent?</Text>
              <View className="flex-row mb-6">
                {(
                  [
                    {
                      value: 'scheduled',
                      label: 'Can wait',
                      hint: vet ? `${vet.name} first` : 'Nearby technicians',
                    },
                    {
                      value: 'emergency',
                      label: 'Urgent',
                      hint: 'Wider search, first',
                    },
                  ] as const
                ).map((option, index) => {
                  const selected = urgency === option.value;
                  return (
                    <TouchableOpacity
                      key={option.value}
                      onPress={() => setUrgency(option.value)}
                      className={`flex-1 rounded-xl border p-3 ${index === 0 ? 'mr-2' : ''} ${
                        selected
                          ? option.value === 'emergency'
                            ? 'bg-red-50 border-red-500'
                            : 'bg-primary-50 border-primary-600'
                          : 'bg-white border-secondary-200'
                      }`}
                      style={{ minHeight: 64 }}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                    >
                      <Text className="text-base font-inter-semibold text-secondary-800">{option.label}</Text>
                      <Text className="text-sm font-inter text-secondary-500">{option.hint}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          {/* Description */}
          <Text
            className="text-base font-inter-semibold text-secondary-700 mb-2"
            onLayout={(e) => {
              descriptionY.current = e.nativeEvent.layout.y;
            }}
          >
            What's happening? (optional)
          </Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="E.g. cow not eating since yesterday, swollen udder"
            placeholderTextColor="#94a3b8"
            multiline
            maxLength={500}
            className="bg-white rounded-xl border border-secondary-200 p-3 text-base font-inter text-secondary-800 mb-6"
            style={{ minHeight: 96, textAlignVertical: 'top' }}
            accessibilityLabel="Describe the problem"
          />

          {/* Photos */}
          <Text className="text-base font-inter-semibold text-secondary-700 mb-2">Photos (optional)</Text>
          <View className="flex-row mb-6">
            {photoUris.map((uri) => (
              <View key={uri} className="mr-2">
                <Image source={{ uri }} style={{ width: 80, height: 80, borderRadius: 12 }} contentFit="cover" />
                <TouchableOpacity
                  onPress={() => setPhotoUris((prev) => prev.filter((u) => u !== uri))}
                  className="absolute -top-2 -right-2 bg-secondary-800 rounded-full items-center justify-center"
                  style={{ width: 28, height: 28 }}
                  accessibilityRole="button"
                  accessibilityLabel="Remove photo"
                  hitSlop={8}
                >
                  <Ionicons name="close" size={16} color="#ffffff" />
                </TouchableOpacity>
              </View>
            ))}
            {photoUris.length < MAX_PHOTOS && (
              <TouchableOpacity
                onPress={addPhoto}
                className="rounded-xl border-2 border-dashed border-secondary-300 items-center justify-center"
                style={{ width: 80, height: 80 }}
                accessibilityRole="button"
                accessibilityLabel="Add photo"
              >
                <Ionicons name="camera-outline" size={26} color="#64748b" />
              </TouchableOpacity>
            )}
          </View>

          {/* Location */}
          <Text className="text-base font-inter-semibold text-secondary-700 mb-2">Where is the animal?</Text>
          <View className="bg-white rounded-xl border border-secondary-200 p-3 flex-row items-center">
            <Ionicons name="location" size={22} color={spot ? '#0369a1' : '#94a3b8'} />
            <View className="flex-1 ml-2">
              {locating ? (
                <Text className="text-base font-inter text-secondary-500">Finding your location…</Text>
              ) : spot ? (
                <>
                  <Text className="text-base font-inter text-secondary-800" numberOfLines={2}>
                    {spot.address ?? 'Your current location'}
                  </Text>
                  <Text className="text-xs font-inter text-secondary-400">
                    {spot.latitude.toFixed(4)}, {spot.longitude.toFixed(4)}
                  </Text>
                </>
              ) : (
                <Text className="text-base font-inter text-red-600">{locationError ?? 'Location needed'}</Text>
              )}
            </View>
            <TouchableOpacity
              onPress={locate}
              disabled={locating}
              className="ml-2 px-3 justify-center"
              style={{ minHeight: 44 }}
              accessibilityRole="button"
              accessibilityLabel="Update my location"
            >
              {locating ? (
                <ActivityIndicator color="#0369a1" />
              ) : (
                <Text className="font-inter-semibold text-primary-700">Update</Text>
              )}
            </TouchableOpacity>
          </View>
          <Text className="text-sm font-inter text-secondary-500 mt-2">Stand near the animal so the technician finds you.</Text>
        </ScrollView>

        {/* Send */}
        <View className="bg-white border-t border-secondary-100 px-4 pt-3 pb-6">
          <TouchableOpacity
            onPress={() => submit()}
            disabled={!canSubmit}
            className={`rounded-xl items-center justify-center flex-row ${
              canSubmit ? (urgency === 'emergency' ? 'bg-red-600' : 'bg-primary-600') : 'bg-secondary-300'
            }`}
            style={{ minHeight: 52 }}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSubmit, busy: submitting }}
          >
            {submitting ? (
              <>
                <ActivityIndicator color="#ffffff" />
                <Text className="text-white text-base font-inter-semibold ml-2">Sending…</Text>
              </>
            ) : (
              <Text className="text-white text-base font-inter-semibold">
                {service ? `Send request · ${formatNpr(service.base_fee_npr)}` : 'Send request'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default RequestDetailsScreen;
