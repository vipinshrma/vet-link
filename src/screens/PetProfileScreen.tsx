import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import LoadingScreen from '../components/LoadingScreen';
import { petService } from '../services/petService';
import { AppDispatch, RootState } from '../store';
import { addPet, deletePet, fetchUserPets, updatePet } from '../store/slices/petSlice';
import { ANIMAL_SPECIES, PetForm, RootStackParamList } from '../types';

type PetProfileScreenRouteProp = RouteProp<RootStackParamList, 'PetProfile'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface Props {
  route: PetProfileScreenRouteProp;
}

const PetProfileScreen: React.FC<Props> = ({ route }) => {
  const navigation = useNavigation<NavigationProp>();
  const dispatch = useDispatch<AppDispatch>();
  const { user } = useSelector((state: RootState) => state.auth);
  const { pets } = useSelector((state: RootState) => state.pets);
  const { petId } = route.params || {};
  
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [petImageError, setPetImageError] = useState(false);
  
  // Get pet from Redux store if editing
  const pet = petId ? pets.find(p => p.id === petId) || null : null;
  
  // Debug current pet state
  console.log('🔧 [DEBUG] Current pet state:', {
    petId,
    hasPet: !!pet,
    photoURL: pet?.photoURL,
    petName: pet?.name
  });
  
  // Form state
  const [formData, setFormData] = useState<PetForm>({
    name: '',
    species: 'cow',
    breed: '',
    age: 0,
    weight: undefined,
    gender: 'male',
    medicalHistory: '',
  });

  // Typed as text so "1.5" and an empty box work; turned into years on save.
  const [ageText, setAgeText] = useState('');
  const [ageUnit, setAgeUnit] = useState<'years' | 'months'>('years');

  const isEditing = Boolean(petId);

  const loadPetData = async () => {
    if (!petId || !pet) return;
    
    const young = pet.age < 1;
    setAgeUnit(young ? 'months' : 'years');
    setAgeText(String(young ? Math.round(pet.age * 12) : pet.age));

    // Use pet data from Redux store
    setFormData({
      name: pet.name,
      species: pet.species,
      breed: pet.breed || '',
      age: pet.age,
      weight: pet.weight,
      gender: pet.gender,
      medicalHistory: pet.medicalHistory?.join(', ') || '',
    });
  };

  const handleSave = async () => {
    if (!user) return;
    
    // Validation
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Please enter a name for your animal.');
      return;
    }
    
    const typedAge = Number(ageText.trim().replace(',', '.'));
    const age = Math.round((ageUnit === 'months' ? typedAge / 12 : typedAge) * 100) / 100;
    if (!ageText.trim() || !Number.isFinite(age) || age < 0 || age > 100) {
      Alert.alert('Check the age', 'Enter the age as a number, in years or months.');
      return;
    }
    const animal = { ...formData, age };

    try {
      setIsSaving(true);
      
      if (isEditing && petId) {
        await dispatch(updatePet({ petId, updates: animal })).unwrap();
        Alert.alert('Success', 'Pet profile updated successfully!');
      } else {
        await dispatch(addPet({ ...animal, ownerId: user.id })).unwrap();
        Alert.alert('Success', 'Pet added successfully!');
      }
      
      navigation.goBack();
    } catch (error) {
      console.error('Error saving pet:', error);
      Alert.alert('Error', 'Failed to save pet. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Pet',
      `Are you sure you want to delete ${pet?.name}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (!petId) return;
            try {
              await dispatch(deletePet(petId)).unwrap();
              Alert.alert('Success', 'Pet deleted successfully.');
              navigation.goBack();
            } catch (error) {
              console.error('Error deleting pet:', error);
              Alert.alert('Error', 'Failed to delete pet.');
            }
          },
        },
      ]
    );
  };

  const handlePhotoUpload = async () => {
    if (!isEditing || !petId) {
      Alert.alert('Save Pet First', 'Please save the animal first, then add a photo.');
      return;
    }

    try {
      console.log('🔧 [DEBUG] Opening photo picker for pet:', petId);
      
      // Call the service method which will handle selection and upload
      // The loading state will be managed by a custom version
      const photoUrl = await petService.selectAndUploadPhotoWithCallback(petId, {
        onImageSelected: () => {
          console.log('🔧 [DEBUG] Image selected, starting upload...');
          setIsUploadingPhoto(true);
        }
      });
      
      console.log('🔧 [DEBUG] Photo upload result:', photoUrl);
      
      if (photoUrl) {
        // Refresh pet data from Redux store to get updated photo URL
        if (user?.id) {
          console.log('🔧 [DEBUG] Refreshing user pets');
          await dispatch(fetchUserPets(user.id)).unwrap();
        }
        
        console.log('🔧 [DEBUG] Photo upload completed successfully');
        Alert.alert('Success', 'Photo updated successfully!');
      } else {
        console.log('🔧 [DEBUG] No photo selected or upload cancelled');
      }
    } catch (error) {
      console.error('Error uploading photo:', error);
      Alert.alert('Error', 'Failed to upload photo. Please try again.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  useEffect(() => {
    if (petId && pet) {
      loadPetData();
    }
  }, [petId, pet]);

  useEffect(() => {
    navigation.setOptions({
      title: isEditing ? 'Edit Animal' : 'Add Animal',
      headerRight: () => (
        <TouchableOpacity
          onPress={handleSave}
          disabled={isSaving}
          className="mr-4"
        >
          <Text className={`font-semibold ${isSaving ? 'text-gray-400' : 'text-blue-600'}`}>
            {isSaving ? 'Saving...' : 'Save'}
          </Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, isEditing, isSaving, handleSave]);

  if (!pet && isEditing) {
    return <LoadingScreen />;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-gray-50"
    >
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Pet Photo Section */}
        <View className="bg-white px-6 py-8 items-center border-b border-gray-100">
          <View className="w-32 h-32 rounded-full bg-blue-50 items-center justify-center mb-6 relative overflow-hidden">
            {isUploadingPhoto ? (
              // Upload loading state
              <View className="w-32 h-32 rounded-full bg-blue-100 items-center justify-center">
                <View className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent" />
              </View>
            ) : pet?.photoURL && !petImageError ? (
              <Image
                source={{ uri: pet.photoURL }}
                className="w-32 h-32 rounded-full"
                resizeMode="cover"
                onError={() => setPetImageError(true)}
              />
            ) : (
              <Ionicons name="paw" size={48} color="#3B82F6" />
            )}
            
            {/* Upload overlay when uploading */}
            {isUploadingPhoto && pet?.photoURL && (
              <View className="absolute inset-0 w-32 h-32 rounded-full bg-black/50 items-center justify-center">
                <View className="w-8 h-8 rounded-full border-2 border-white border-t-transparent" />
              </View>
            )}
          </View>
          
          <TouchableOpacity 
            onPress={handlePhotoUpload}
            className={`px-6 py-3 rounded-lg flex-row items-center justify-center ${
              isUploadingPhoto 
                ? 'bg-gray-400' 
                : 'bg-blue-600'
            }`}
            disabled={isSaving || isUploadingPhoto}
            style={{ minWidth: 140 }}
          >
            {isUploadingPhoto ? (
              <View className="flex-row items-center">
                <ActivityIndicator size="small" color="white" style={{ marginRight: 8 }} />
                <Text className="text-white font-medium">Uploading...</Text>
              </View>
            ) : (
              <Text className="text-white font-medium">
                {pet?.photoURL ? 'Change Photo' : 'Add Photo'}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Form */}
        <View className="px-6 py-6">
          {/* Name */}
          <View className="mb-6">
            <Text className="text-gray-700 font-semibold mb-3 text-base">Name or tag *</Text>
            <TextInput
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
              placeholder="e.g. Gauri, or ear tag 104"
              placeholderTextColor="#9CA3AF"
              className="bg-white px-4 py-3 rounded-xl border border-gray-200 text-[16px]"
            />
          </View>

          {/* Species */}
          <View className="mb-6">
            <Text className="text-gray-700 font-semibold mb-3 text-base">Species *</Text>
            <View className="flex-row flex-wrap" style={{ marginHorizontal: -4 }}>
              {ANIMAL_SPECIES.map((species) => (
                <TouchableOpacity
                  key={species}
                  onPress={() => setFormData({ ...formData, species })}
                  className={`px-4 py-2.5 rounded-lg border ${
                    formData.species === species
                      ? 'bg-blue-600 border-blue-600'
                      : 'bg-white border-gray-200'
                  }`}
                  style={{ marginHorizontal: 4, marginVertical: 4 }}
                >
                  <Text
                    className={`font-medium text-sm ${
                      formData.species === species ? 'text-white' : 'text-gray-700'
                    }`}
                  >
                    {species.charAt(0).toUpperCase() + species.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Breed */}
          <View className="mb-6">
            <Text className="text-gray-700 font-semibold mb-3 text-base">Breed</Text>
            <TextInput
              value={formData.breed}
              onChangeText={(text) => setFormData({ ...formData, breed: text })}
              placeholder="Enter breed (optional)"
              placeholderTextColor="#9CA3AF"
              className="bg-white px-4 py-3 rounded-xl border border-gray-200 text-[16px]"
            />
          </View>

          {/* Age and Weight Row */}
          <View className="flex-row mb-6" style={{ gap: 12 }}>
            <View className="flex-1">
              <Text className="text-gray-700 font-semibold mb-3 text-base">Age *</Text>
              <TextInput
                value={ageText}
                onChangeText={setAgeText}
                accessibilityLabel={`Age in ${ageUnit}`}
                placeholder={ageUnit === 'months' ? 'e.g. 6' : 'e.g. 3'}
                placeholderTextColor="#9CA3AF"
                keyboardType="numeric"
                className="bg-white px-4 py-3 rounded-xl border border-gray-200 text-[16px]"
              />
              <View className="flex-row mt-2" style={{ gap: 8 }}>
                {(['years', 'months'] as const).map((unit) => (
                  <TouchableOpacity
                    key={unit}
                    onPress={() => setAgeUnit(unit)}
                    className={`flex-1 rounded-xl border items-center justify-center ${
                      ageUnit === unit ? 'bg-blue-600 border-blue-600' : 'bg-white border-gray-200'
                    }`}
                    style={{ minHeight: 44 }}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: ageUnit === unit }}
                  >
                    <Text className={ageUnit === unit ? 'text-white font-semibold' : 'text-gray-700'}>
                      {unit === 'years' ? 'Years' : 'Months'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <View className="flex-1">
              <Text className="text-gray-700 font-semibold mb-3 text-base">Weight (kg)</Text>
              <TextInput
                value={formData.weight?.toString() || ''}
                onChangeText={(text) => setFormData({ ...formData, weight: parseFloat(text) || undefined })}
                placeholder="Optional"
                placeholderTextColor="#9CA3AF"
                keyboardType="numeric"
                className="bg-white px-4 py-3 rounded-xl border border-gray-200 text-[16px]"
              />
            </View>
          </View>

          {/* Gender */}
          <View className="mb-6">
            <Text className="text-gray-700 font-semibold mb-3 text-base">Gender *</Text>
            <View className="flex-row" style={{ gap: 12 }}>
              {['male', 'female'].map((gender) => (
                <TouchableOpacity
                  key={gender}
                  onPress={() => setFormData({ ...formData, gender: gender as any })}
                  className={`flex-1 py-3 rounded-xl border ${
                    formData.gender === gender
                      ? 'bg-blue-600 border-blue-600'
                      : 'bg-white border-gray-200'
                  }`}
                >
                  <Text
                    className={`text-center font-semibold text-base ${
                      formData.gender === gender ? 'text-white' : 'text-gray-700'
                    }`}
                  >
                    {gender.charAt(0).toUpperCase() + gender.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Medical History */}
          <View className="mb-6">
            <Text className="text-gray-700 font-semibold mb-3 text-base">Medical History</Text>
            <TextInput
              value={formData.medicalHistory}
              onChangeText={(text) => setFormData({ ...formData, medicalHistory: text })}
              placeholder="Enter any relevant medical history, allergies, or conditions"
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              className="bg-white px-4 py-3 rounded-xl border border-gray-200 text-[16px]"
              style={{ minHeight: 100 }}
            />
          </View>

          {/* Vaccination Section */}
          {isEditing && pet?.vaccinations && pet.vaccinations.length > 0 && (
            <View className="mb-6">
              <Text className="text-gray-700 font-semibold mb-3 text-base">Vaccinations</Text>
              <View className="bg-white rounded-xl border border-gray-200 p-4">
                {pet.vaccinations.map((vaccination, index) => (
                  <View 
                    key={vaccination.id} 
                    className="flex-row justify-between items-start py-3"
                    style={{ borderBottomWidth: index < (pet.vaccinations?.length || 0) - 1 ? 1 : 0, borderBottomColor: '#E5E7EB' }}
                  >
                    <View className="flex-1 mr-3">
                      <Text className="font-semibold text-gray-900 text-base mb-1">{vaccination.name}</Text>
                      <Text className="text-gray-600 text-sm mb-1">
                        Given: {new Date(vaccination.date).toLocaleDateString()}
                      </Text>
                      {vaccination.nextDue && (
                        <Text className="text-blue-600 text-sm font-medium">
                          Next due: {new Date(vaccination.nextDue).toLocaleDateString()}
                        </Text>
                      )}
                    </View>
                    <Ionicons name="shield-checkmark" size={24} color="#10B981" />
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* Delete Button (for editing) */}
        {isEditing && (
          <View className="px-6 pb-8 pt-4">
            <TouchableOpacity
              onPress={handleDelete}
              className="bg-red-50 py-4 rounded-xl border border-red-200"
            >
              <View className="flex-row items-center justify-center">
                <Ionicons name="trash-outline" size={20} color="#DC2626" />
                <Text className="text-red-600 font-semibold text-center ml-2 text-base">Delete Animal</Text>
              </View>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default PetProfileScreen;