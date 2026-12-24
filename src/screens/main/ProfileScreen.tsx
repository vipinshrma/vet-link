import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useDispatch } from 'react-redux';
import { supabase } from '../../config/supabase';
import { loadPractice } from '../../services/vetPracticeService';
import { supabaseVetService } from '../../services/supabaseVetService';
import { supabaseScheduleService } from '../../services/supabaseScheduleService';
import { AppDispatch } from '../../store';
import { logoutUser } from '../../store/slices/authSlice';
import { FEATURES } from '../../config/features';
import { RootStackParamList } from '../../types';
import { PROFILE_COLUMNS } from '../../services/profileColumns';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const ProfileScreen: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigation = useNavigation<NavigationProp>();
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [hasVetProfile, setHasVetProfile] = useState(false);
  const [hasClinicProfile, setHasClinicProfile] = useState(false);
  const [farmVisitsOnly, setFarmVisitsOnly] = useState(false);
  const [hasSchedule, setHasSchedule] = useState(false);
  const [providerRole, setProviderRole] = useState<'vet' | 'technician'>('vet');
  
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) {
        handleLogout();
        return;
      }
      setUser(user);

      // Check user profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select(PROFILE_COLUMNS)
        .eq('id', user.id)
        .single();

      if (!profileError && profile) {
        setUserProfile(profile);

        // Check if user is a veterinarian and has a vet profile
        if (profile.user_type === 'veterinarian') {
          try {
            const vetProfile = await supabaseVetService.getVeterinarianById(user.id);
            setHasVetProfile(!!vetProfile);
            
            // Done once the vet has a clinic, or a base area if they only visit farms
            const { form: practice } = await loadPractice(user.id);
            setFarmVisitsOnly(practice.workType === 'farm_visits');
            setProviderRole(practice.role);
            setHasClinicProfile(
              practice.workType === 'clinic' ? !!practice.clinicName : !!practice.pickedCoordinates
            );

            // Check if veterinarian has schedule setup
            if (vetProfile) {
              try {
                // Every day comes back, so "set up" means at least one working day.
                const schedule = await supabaseScheduleService.getVeterinarianSchedule(user.id);
                setHasSchedule(Object.values(schedule).some((day) => day.isWorking));
              } catch (scheduleError) {
                setHasSchedule(false);
              }
            }
          } catch (vetError) {
            setHasVetProfile(false);
            setHasClinicProfile(false);
            setHasSchedule(false);
          }
        }
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      handleLogout();
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await dispatch(logoutUser()).unwrap();
    } catch (error: any) {
      console.error('Logout error:', error);
      Alert.alert('Logout Failed', error.message || 'An error occurred during logout');
    }
  };

  const confirmLogout = () =>
    Alert.alert(
      'Log out?',
      isVeterinarian ? 'You go offline, and farmers cannot reach you until you sign in again.' : 'You can sign in again any time.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log out', style: 'destructive', onPress: handleLogout },
      ]
    );

  const handleVetProfileSetup = () => {
    if (user?.id) {
      navigation.navigate('VetProfileSetup', { userId: user.id });
    }
  };

  const handleVetProfileEdit = () => {
    if (user?.id) {
      navigation.navigate('VetProfileEdit', { veterinarianId: user.id });
    }
  };

  if (isLoading) {
    return (
      <View className="flex-1 justify-center items-center bg-white">
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text className="text-gray-600 mt-2">Loading...</Text>
      </View>
    );
  }

  const isVeterinarian = userProfile?.user_type === 'veterinarian';
  
  // Calculate completion percentage for veterinarians
  // A schedule only matters for clinic booking; farm visits are on demand.
  const steps = FEATURES.clinicBooking
    ? [hasVetProfile, hasClinicProfile, hasSchedule]
    : [hasVetProfile, hasClinicProfile];
  const completionPercentage = isVeterinarian
    ? Math.round((steps.filter(Boolean).length / steps.length) * 100)
    : 100;
  const roleLabel = !isVeterinarian
    ? 'Farmer'
    : providerRole === 'technician'
      ? 'Animal health technician'
      : 'Veterinarian';
  // Brand colour: emerald for vets and technicians, sky for farmers (matches the tab bar).
  const accent = isVeterinarian ? '#059669' : '#0284c7';

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
    <ScrollView className="flex-1 bg-gray-50" contentContainerStyle={{ paddingBottom: 24 }}>
      {/* Header */}
      <View className="bg-white px-6 pt-4 pb-6 border-b border-gray-100">
        <View className="items-center">
          <View className={`w-20 h-20 rounded-full items-center justify-center mb-4 overflow-hidden ${isVeterinarian ? 'bg-emerald-100' : 'bg-primary-100'}`}>
            {/* Initials stay underneath so a slow or broken photo never leaves an empty circle */}
            <Text className={`text-2xl font-inter-semibold ${isVeterinarian ? 'text-emerald-700' : 'text-primary-700'}`}>
              {(userProfile?.name || user?.email || 'U')
                .split(/\s+/)
                .map((part: string) => part[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </Text>
            {userProfile?.photo_url ? (
              <Image
                source={{ uri: userProfile.photo_url }}
                className="w-20 h-20 rounded-full absolute"
                accessibilityLabel="User profile photo"
              />
            ) : null}
          </View>
          <Text className="text-xl font-bold text-gray-900 mb-1">
            {userProfile?.name || 'User'}
          </Text>
          <Text className="text-gray-600 mb-2">{user?.email}</Text>
          <View className={`px-3 py-1 rounded-full ${
            isVeterinarian ? 'bg-green-100' : 'bg-blue-100'
          }`}>
            <Text className={`text-sm font-medium ${
              isVeterinarian ? 'text-green-800' : 'text-blue-800'
            }`}>
              {roleLabel}
            </Text>
          </View>
        </View>
      </View>

      {/* Profile Completion Status - Only for veterinarians */}
      {isVeterinarian && completionPercentage < 100 && (
        <View className="bg-white mx-4 mt-4 rounded-xl p-4 border border-gray-100">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-lg font-semibold text-gray-900">Profile Completion</Text>
            <Text className="text-sm font-medium text-gray-600">{completionPercentage}%</Text>
          </View>
          <View className="mb-3">
            <View className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <View 
                className="h-full bg-emerald-500 rounded-full"
                style={{ width: `${completionPercentage}%` }}
              />
            </View>
          </View>
          <View className="gap-2">
            <TouchableOpacity
              onPress={hasVetProfile ? handleVetProfileEdit : handleVetProfileSetup}
              className="flex-row items-center justify-between p-3 bg-gray-50 rounded-lg"
            >
              <View className="flex-row items-center flex-1">
                <Ionicons
                  name={hasVetProfile ? 'checkmark-circle' : 'ellipse-outline'}
                  size={20}
                  color={hasVetProfile ? '#10b981' : '#9ca3af'}
                />
                <Text className={`ml-3 font-medium ${hasVetProfile ? 'text-gray-900' : 'text-gray-600'}`}>
                  Professional Profile
                </Text>
              </View>
              {!hasVetProfile && (
                <Text className="text-xs text-emerald-600 font-medium">Setup</Text>
              )}
            </TouchableOpacity>
            
            <TouchableOpacity
              onPress={() =>
                farmVisitsOnly && user?.id
                  ? navigation.navigate('VetProfileEdit', { veterinarianId: user.id })
                  : navigation.navigate('MyClinicProfile')
              }
              className="flex-row items-center justify-between p-3 bg-gray-50 rounded-lg"
            >
              <View className="flex-row items-center flex-1">
                <Ionicons
                  name={hasClinicProfile ? 'checkmark-circle' : 'ellipse-outline'}
                  size={20}
                  color={hasClinicProfile ? '#10b981' : '#9ca3af'}
                />
                <Text className={`ml-3 font-medium ${hasClinicProfile ? 'text-gray-900' : 'text-gray-600'}`}>
                  {farmVisitsOnly ? 'Base area' : 'Clinic Profile'}
                </Text>
              </View>
              {!hasClinicProfile && (
                <Text className="text-xs text-emerald-600 font-medium">Setup</Text>
              )}
            </TouchableOpacity>
            
            {FEATURES.clinicBooking && (
            <TouchableOpacity
              onPress={() => navigation.navigate('ScheduleManagement')}
              className="flex-row items-center justify-between p-3 bg-gray-50 rounded-lg"
            >
              <View className="flex-row items-center flex-1">
                <Ionicons
                  name={hasSchedule ? 'checkmark-circle' : 'ellipse-outline'}
                  size={20}
                  color={hasSchedule ? '#10b981' : '#9ca3af'}
                />
                <Text className={`ml-3 font-medium ${hasSchedule ? 'text-gray-900' : 'text-gray-600'}`}>
                  Schedule Setup
                </Text>
              </View>
              {!hasSchedule && (
                <Text className="text-xs text-emerald-600 font-medium">Setup</Text>
              )}
            </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* My Practice Section - Only for veterinarians. Farm-visit vets edit their
          base area in Edit Professional Profile, so without booking rows the
          section would only repeat that link. */}
      {isVeterinarian && (FEATURES.clinicBooking || !farmVisitsOnly) && (
        <View className="bg-white mx-4 mt-4 rounded-xl p-4 border border-gray-100">
          <View className="flex-row items-center mb-4">
            <Ionicons name="business" size={20} color="#10b981" />
            <Text className="text-lg font-semibold text-gray-900 ml-2">My Practice</Text>
          </View>

          <View className="gap-3">
            <TouchableOpacity
              onPress={() =>
                farmVisitsOnly && user?.id
                  ? navigation.navigate('VetProfileEdit', { veterinarianId: user.id })
                  : navigation.navigate('MyClinicProfile')
              }
              className="flex-row items-center justify-between p-4 bg-gray-50 rounded-lg"
            >
              <View className="flex-row items-center">
                <Ionicons name={farmVisitsOnly ? 'location' : 'storefront'} size={18} color="#6b7280" />
                <Text className="text-gray-800 ml-3 font-medium">
                  {farmVisitsOnly ? 'Base area' : 'Clinic Profile'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#6b7280" />
            </TouchableOpacity>

            {FEATURES.clinicBooking && (
            <>
            <TouchableOpacity
              onPress={() => navigation.navigate('ServicesPricing')}
              className="flex-row items-center justify-between p-4 bg-gray-50 rounded-lg"
            >
              <View className="flex-row items-center">
                <Ionicons name="list" size={18} color="#6b7280" />
                <Text className="text-gray-800 ml-3 font-medium">Services & Pricing</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#6b7280" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate('ScheduleManagement')}
              className="flex-row items-center justify-between p-4 bg-gray-50 rounded-lg"
            >
              <View className="flex-row items-center">
                <Ionicons name="calendar" size={18} color="#6b7280" />
                <Text className="text-gray-800 ml-3 font-medium">Schedule & Availability</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#6b7280" />
            </TouchableOpacity>
            </>
            )}
          </View>
        </View>
      )}

      {/* Professional Profile Section - Only for veterinarians */}
      {isVeterinarian && (
        <View className="bg-white mx-4 mt-4 rounded-xl p-4 border border-gray-100">
          <View className="flex-row items-center mb-4">
            <Ionicons name="medical" size={20} color="#059669" />
            <Text className="text-lg font-semibold text-gray-900 ml-2">Professional Profile</Text>
          </View>

          {hasVetProfile ? (
            <TouchableOpacity
              onPress={handleVetProfileEdit}
              className="flex-row items-center justify-between p-4 bg-gray-50 rounded-lg"
            >
              <View className="flex-row items-center">
                <Ionicons name="create" size={18} color="#6b7280" />
                <Text className="text-gray-800 ml-3 font-medium">Edit Professional Profile</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#6b7280" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={handleVetProfileSetup}
              className="flex-row items-center justify-between p-4 bg-emerald-50 rounded-lg border border-emerald-200"
            >
              <View className="flex-row items-center">
                <Ionicons name="add-circle" size={18} color="#059669" />
                <Text className="text-emerald-800 ml-3 font-medium">Setup Professional Profile</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#059669" />
            </TouchableOpacity>
          )}

          {!hasVetProfile && (
            <View className="mt-3 p-3 bg-orange-50 rounded-lg border border-orange-200">
              <Text className="text-orange-700 text-sm">
                Complete your professional profile to start receiving appointment requests from pet owners.
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Account Settings */}
      <View className="bg-white mx-4 mt-4 rounded-xl p-4 border border-gray-100">
        <View className="flex-row items-center mb-4">
          <Ionicons name="settings" size={20} color={accent} />
          <Text className="text-lg font-semibold text-gray-900 ml-2">Account Settings</Text>
        </View>

        <View className="gap-2">
          {!isVeterinarian && (
            <TouchableOpacity
              onPress={() => navigation.navigate('EditUserProfile')}
              className="flex-row items-center justify-between p-4 bg-gray-50 rounded-lg"
            >
              <View className="flex-row items-center">
                <Ionicons name="person-circle" size={18} color="#6b7280" />
                <Text className="text-gray-800 ml-3 font-medium">Edit Profile</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#6b7280" />
            </TouchableOpacity>
          )}

          {FEATURES.notificationSettings && (
            <TouchableOpacity
              onPress={() => navigation.navigate('Notifications')}
              className="flex-row items-center justify-between p-4 bg-gray-50 rounded-lg"
            >
              <View className="flex-row items-center">
                <Ionicons name="notifications" size={18} color="#6b7280" />
                <Text className="text-gray-800 ml-3 font-medium">Notifications</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#6b7280" />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={() => navigation.navigate('Privacy')}
            className="flex-row items-center justify-between p-4 bg-gray-50 rounded-lg"
          >
            <View className="flex-row items-center">
              <Ionicons name="shield-checkmark" size={18} color="#6b7280" />
              <Text className="text-gray-800 ml-3 font-medium">Privacy & Security</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#6b7280" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Support */}
      <View className="bg-white mx-4 mt-4 rounded-xl p-4 border border-gray-100">
        <View className="flex-row items-center mb-4">
          <Ionicons name="help-circle" size={20} color={accent} />
          <Text className="text-lg font-semibold text-gray-900 ml-2">Support</Text>
        </View>

        <View className="gap-2">
          <TouchableOpacity
            onPress={() => navigation.navigate('HelpCenter')}
            className="flex-row items-center justify-between p-4 bg-gray-50 rounded-lg"
          >
            <View className="flex-row items-center">
              <Ionicons name="chatbubble" size={18} color="#6b7280" />
              <Text className="text-gray-800 ml-3 font-medium">Help Center</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#6b7280" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('ContactSupport')}
            className="flex-row items-center justify-between p-4 bg-gray-50 rounded-lg"
          >
            <View className="flex-row items-center">
              <Ionicons name="mail" size={18} color="#6b7280" />
              <Text className="text-gray-800 ml-3 font-medium">Contact Support</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#6b7280" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Logout */}
      <View className="mx-4 mt-6 mb-8">
        <TouchableOpacity
          className="bg-red-500 py-4 rounded-lg flex-row items-center justify-center"
          onPress={confirmLogout}
        >
          <Ionicons name="log-out" size={20} color="white" />
          <Text className="text-white font-semibold ml-2">Logout</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
    </SafeAreaView>
  );
};

export default ProfileScreen;