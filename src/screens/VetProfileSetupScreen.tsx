import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { supabaseVetService } from '../services/supabaseVetService';
import {
  PracticeForm,
  PracticeSaveError,
  emptyPractice,
  loadPractice,
  practiceProblem,
  savePractice,
} from '../services/vetPracticeService';
import PracticeSection from '../components/vetProfile/PracticeSection';

type VetProfileSetupScreenProps = NativeStackScreenProps<RootStackParamList, 'VetProfileSetup'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const specialtyOptions = [
  'General Practice',
  'Surgery',
  'Internal Medicine',
  'Emergency Medicine',
  'Cardiology',
  'Dermatology',
  'Neurology',
  'Oncology',
  'Orthopedics',
  'Ophthalmology',
  'Dentistry',
  'Exotic Animals',
  'Large Animals',
  'Equine Medicine',
  'Wildlife Medicine',
];

const VetProfileSetupScreen: React.FC<VetProfileSetupScreenProps> = ({ route }) => {
  const { userId } = route.params;
  const navigation = useNavigation<NavigationProp>();
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);
  const [experience, setExperience] = useState('');
  const [practice, setPractice] = useState<PracticeForm>(emptyPractice);
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    loadExistingData();
  }, [userId]);

  const loadExistingData = async () => {
    try {
      setInitialLoading(true);
      const [existingVet, saved] = await Promise.all([
        supabaseVetService.getVeterinarianById(userId),
        loadPractice(userId),
      ]);
      if (existingVet) {
        setSelectedSpecialties(existingVet.specialties);
        setExperience(existingVet.experience ? existingVet.experience.toString() : '');
      }
      setPractice(saved.form);
      setVerified(saved.isVerified);
    } catch (error) {
      console.error('Error loading existing data:', error);
      // Don't show error alert - this is expected for new users
    } finally {
      setInitialLoading(false);
    }
  };

  const toggleSpecialty = (specialty: string) => {
    if (selectedSpecialties.includes(specialty)) {
      setSelectedSpecialties(selectedSpecialties.filter(s => s !== specialty));
    } else {
      setSelectedSpecialties([...selectedSpecialties, specialty]);
    }
  };

  const handleSave = async () => {
    if (selectedSpecialties.length === 0) {
      Alert.alert('Error', 'Please select at least one specialty');
      return;
    }

    if (!experience || parseInt(experience) < 0) {
      Alert.alert('Error', 'Please enter a valid years of experience');
      return;
    }

    const problem = practiceProblem(practice);
    if (problem) {
      Alert.alert('Almost done', problem);
      return;
    }

    try {
      setLoading(true);
      await savePractice(userId, practice, {
        specialties: selectedSpecialties,
        experience: parseInt(experience),
      });
      Alert.alert(
        'Profile saved',
        verified
          ? 'Your veterinarian profile is updated.'
          : 'Our team will check your registration. You can go online for farmer requests once you are verified.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      console.error('Error saving veterinarian profile:', error);
      Alert.alert(
        error instanceof PracticeSaveError ? 'Place not found' : 'Error',
        error instanceof Error ? error.message : 'Failed to save profile. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb', justifyContent: 'center', alignItems: 'center' }}>
        <View style={{ alignItems: 'center' }}>
          <View style={{ 
            width: 64, 
            height: 64, 
            backgroundColor: '#dbeafe', 
            borderRadius: 32, 
            alignItems: 'center', 
            justifyContent: 'center', 
            marginBottom: 16 
          }}>
            <Ionicons name="medical" size={28} color="#3b82f6" />
          </View>
          <Text style={{ fontSize: 20, fontWeight: '600', color: '#111827', marginBottom: 8 }}>
            Loading Profile
          </Text>
          <Text style={{ color: '#6b7280' }}>
            Please wait while we check your information...
          </Text>
          <ActivityIndicator size="large" color="#3b82f6" style={{ marginTop: 16 }} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
      {/* Modern Header */}
      <View style={{
        backgroundColor: '#ffffff',
        paddingHorizontal: 16,
        paddingVertical: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: '#f3f4f6',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 16
            }}
            accessibilityLabel="Go back"
            accessibilityRole="button"
          >
            <Ionicons name="arrow-back" size={20} color="#374151" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: '#111827'
            }}>
              Setup Your Profile
            </Text>
            <Text style={{
              fontSize: 14,
              color: '#6b7280',
              marginTop: 4
            }}>
              Complete your veterinarian information
            </Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView 
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
          keyboardShouldPersistTaps="handled"
        >
        {/* Welcome Card */}
        <View style={{
          backgroundColor: '#3b82f6',
          borderRadius: 12,
          padding: 24,
          marginTop: 24,
          marginBottom: 32,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 8
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <View style={{
              width: 48,
              height: 48,
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              borderRadius: 24,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 16
            }}>
              <Ionicons name="medical" size={24} color="#ffffff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{
                color: '#ffffff',
                fontWeight: 'bold',
                fontSize: 18
              }}>
                Welcome to VetLink
              </Text>
              <Text style={{
                color: '#dbeafe',
                fontSize: 14,
                marginTop: 4
              }}>
                Join our community of trusted veterinarians
              </Text>
            </View>
          </View>
          <Text style={{
            color: 'rgba(255, 255, 255, 0.9)',
            fontSize: 14,
            lineHeight: 20
          }}>
            Complete your profile to start connecting with pet owners, managing appointments, and growing your practice.
          </Text>
        </View>

        {/* Professional Specialties Section */}
        <View style={{
          backgroundColor: '#ffffff',
          borderRadius: 12,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 4,
          marginBottom: 24
        }}>
          <View style={{ padding: 24, paddingBottom: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <View style={{
                width: 48,
                height: 48,
                backgroundColor: '#dbeafe',
                borderRadius: 24,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 16
              }}>
                <Ionicons name="school" size={20} color="#3b82f6" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 20,
                  fontWeight: 'bold',
                  color: '#111827'
                }}>
                  Medical Specialties
                </Text>
                <Text style={{
                  color: '#2563eb',
                  fontSize: 14,
                  fontWeight: '600'
                }}>
                  Required • Select at least one
                </Text>
              </View>
            </View>
            <Text style={{
              color: '#6b7280',
              fontSize: 14,
              lineHeight: 20,
              marginBottom: 24
            }}>
              Choose all areas of veterinary medicine you specialize in. This helps pet owners find the right care for their pets.
            </Text>
            
            <View style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              marginHorizontal: -4
            }}>
              {specialtyOptions.map((specialty) => {
                const isSelected = selectedSpecialties.includes(specialty);
                return (
                  <TouchableOpacity
                    key={specialty}
                    onPress={() => toggleSpecialty(specialty)}
                    style={{
                      marginHorizontal: 4,
                      marginBottom: 12,
                      paddingHorizontal: 16,
                      paddingVertical: 12,
                      borderRadius: 8,
                      borderWidth: 2,
                      backgroundColor: isSelected ? '#3b82f6' : '#f9fafb',
                      borderColor: isSelected ? '#3b82f6' : '#e5e7eb'
                    }}
                    accessibilityLabel={`${isSelected ? 'Deselect' : 'Select'} ${specialty}`}
                    accessibilityRole="button"
                  >
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: isSelected ? '#ffffff' : '#374151'
                    }}>
                      {specialty}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        {/* Professional Experience Section */}
        <View style={{
          backgroundColor: '#ffffff',
          borderRadius: 12,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 4,
          padding: 24,
          marginBottom: 24
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <View style={{
              width: 48,
              height: 48,
              backgroundColor: 'rgba(16, 185, 129, 0.1)',
              borderRadius: 24,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 16
            }}>
              <Ionicons name="trophy" size={20} color="#10b981" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{
                fontSize: 20,
                fontWeight: 'bold',
                color: '#111827'
              }}>
                Professional Experience
              </Text>
              <Text style={{
                color: '#10b981',
                fontSize: 14,
                fontWeight: '600'
              }}>
                Required
              </Text>
            </View>
          </View>
          <Text style={{
            color: '#6b7280',
            fontSize: 14,
            lineHeight: 20,
            marginBottom: 24
          }}>
            How many years have you been practicing veterinary medicine?
          </Text>
          
          <View style={{ position: 'relative' }}>
            <TextInput
              value={experience}
              onChangeText={setExperience}
              placeholder="Enter years of experience (e.g., 5)"
              keyboardType="numeric"
              style={{
                height: 56,
                paddingHorizontal: 16,
                paddingRight: 48,
                backgroundColor: '#f9fafb',
                borderWidth: 2,
                borderColor: '#e5e7eb',
                borderRadius: 12,
                color: '#111827',
                fontSize: 16,
                fontWeight: '500'
              }}
              placeholderTextColor="#9ca3af"
              accessibilityLabel="Years of experience"
              accessibilityHint="Enter the number of years you've been practicing"
            />
            <View style={{
              position: 'absolute',
              right: 16,
              top: 0,
              height: 56,
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Text style={{ color: '#9ca3af', fontWeight: '500' }}>years</Text>
            </View>
          </View>
        </View>

        <PracticeSection value={practice} onChange={setPractice} verified={verified} />

        {/* Create Profile Button */}
        <TouchableOpacity
          onPress={handleSave}
          disabled={loading}
          style={{
            height: 56,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: loading ? '#9ca3af' : '#3b82f6',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.1,
            shadowRadius: 8,
            elevation: 8,
            marginBottom: 32
          }}
          accessibilityLabel={loading ? 'Creating profile' : 'Create profile'}
          accessibilityRole="button"
          accessibilityState={{ disabled: loading }}
        >
          {loading ? (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <ActivityIndicator size="small" color="#ffffff" />
              <Text style={{
                color: '#ffffff',
                fontWeight: 'bold',
                fontSize: 16,
                marginLeft: 12
              }}>
                Creating Profile...
              </Text>
            </View>
          ) : (
            <Text style={{
              color: '#ffffff',
              fontWeight: 'bold',
              fontSize: 16
            }}>
              Create My Veterinarian Profile
            </Text>
          )}
        </TouchableOpacity>

        {/* Bottom Spacing for Safe Area */}
        <View style={{ height: 16 }} />
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default VetProfileSetupScreen;