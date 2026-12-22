import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp, useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../../store';
import { logoutUser } from '../../store/slices/authSlice';
import { supabase } from '../../config/supabase';
import { RootStackParamList, TabParamList, User, UserType } from '../../types';
import { FEATURES } from '../../config/features';
import { Ionicons } from '@expo/vector-icons';
import { isValidNepalPhone } from '../../utils/phone';
import { PROFILE_COLUMNS } from '../../services/profileColumns';

// Home is a tab inside the root stack, so it can navigate to both tab and stack routes.
type NavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;

interface HomeScreenProps {
  navigation?: any;
}

const HomeScreen: React.FC<HomeScreenProps> = () => {
  const navigation = useNavigation<NavigationProp>();
  const dispatch = useDispatch<AppDispatch>();
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  
  // Get user from Redux if available
  const reduxUser = useSelector((state: RootState) => state.auth.user);

  useEffect(() => {
    checkAuth();
  }, [reduxUser]);

  const checkAuth = async () => {
    try {
      // First try to use Redux user if available
      if (reduxUser) {
        setUser(reduxUser);
        setIsLoading(false);
        return;
      }

      const { data: { user: authUser }, error } = await supabase.auth.getUser();
      if (error || !authUser) {
        handleLogout();
        return;
      }

      // Fetch user profile to get userType and other details
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select(PROFILE_COLUMNS)
        .eq('id', authUser.id)
        .single();

      if (profileError) {
        console.error('Profile fetch failed:', profileError);
        // Use basic auth user info as fallback
        setUser({
          id: authUser.id,
          email: authUser.email || '',
          name: authUser.user_metadata?.name || '',
          phone: authUser.user_metadata?.phone || '',
          userType: (authUser.user_metadata?.userType as UserType) || 'pet-owner',
          createdAt: authUser.created_at,
          updatedAt: authUser.updated_at || authUser.created_at,
        });
      } else {
        // Use profile data
        setUser({
          id: profileData.id,
          email: authUser.email || '',
          name: profileData.name,
          phone: profileData.phone ?? undefined,
          userType: profileData.user_type as UserType,
          createdAt: profileData.created_at ?? '',
          updatedAt: profileData.updated_at ?? '',
        });
        setUserProfile(profileData);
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

  // Get quick actions based on user type
  const getQuickActionsForUserType = (userType: UserType) => {
    if (userType === 'veterinarian') {
      return [
        {
          title: "Jobs near you",
          description: "Go online, accept farm visits and see your current jobs",
          iconName: "briefcase-outline",
          onPress: () => navigation?.navigate('Jobs'),
          isComingSoon: false
        },
        {
          title: "Earnings",
          description: "Cash collected today, this week and this month",
          iconName: "wallet-outline",
          onPress: () => navigation?.navigate('TechnicianEarnings'),
          isComingSoon: false
        },
        {
          title: "My practice",
          description: "Your role, registration number, clinic or base area",
          iconName: "person-outline",
          onPress: () => navigation?.navigate('Profile'),
          isComingSoon: false
        },
        ...(FEATURES.clinicBooking
          ? [{
              title: "My Appointments",
              description: "View and manage your upcoming appointments",
              iconName: "calendar-outline",
              onPress: () => navigation?.navigate('Appointments'),
              isComingSoon: false
            }]
          : []),
      ];
    } else {
      // Pet owner actions
      return [
        {
          title: "Find Nearby Vets",
          description: "Discover veterinarians in your area",
          iconName: "navigate-outline",
          onPress: () => navigation?.navigate('VetList'),
          isComingSoon: false
        },
        {
          title: "My Animals",
          description: "Add your cows, buffaloes, goats and other animals",
          iconName: "paw-outline",
          onPress: () => navigation?.navigate('Pets'),
          isComingSoon: false
        },
        // Emergencies use the red Emergency button above, which sends a real
        // request. The old EmergencyCare screen had a placeholder US hotline.
        ...(FEATURES.clinicBooking
          ? [{
              title: "Book Appointment",
              description: "Schedule your animal's next visit",
              iconName: "calendar-outline",
              onPress: () => navigation?.navigate('VetList', { bookingMode: true }),
              isComingSoon: false
            }]
          : []),
      ];
    }
  };

  const isVet = user?.userType === 'veterinarian';

  // Farmers and vets call each other, so a missing or made-up number breaks the
  // visit. Re-checked on every visit to Home so the card goes away once fixed.
  const [phoneNeedsFix, setPhoneNeedsFix] = useState(false);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const { data: { user: authUser } } = await supabase.auth.getUser();
        if (!authUser) return;
        const { data } = await supabase.from('profiles').select('phone').eq('id', authUser.id).single();
        if (active && data) setPhoneNeedsFix(!isValidNepalPhone(data.phone));
      })();
      return () => {
        active = false;
      };
    }, [])
  );

  const QuickActionCard = ({ 
    title, 
    description, 
    iconName,
    onPress,
    isComingSoon = true 
  }: { 
    title: string; 
    description: string; 
    iconName: string;
    onPress?: () => void;
    isComingSoon?: boolean;
  }) => (
    <TouchableOpacity
      className={`bg-white p-6 rounded-xl border border-secondary-100 mb-4 ${
        isComingSoon ? 'opacity-60' : ''
      }`}
      onPress={onPress}
      disabled={isComingSoon}
      accessibilityRole="button"
      accessibilityLabel={`${title} ${isComingSoon ? 'coming soon' : ''}`}
      accessibilityHint={isComingSoon ? 'This feature is not yet available' : description}
      style={{ minHeight: 44 }}
    >
      <View className="flex-row items-center">
        <View className={`${isVet ? 'bg-emerald-50' : 'bg-primary-50'} p-3 rounded-lg mr-4`}>
          <Ionicons
            size={24}
            color={isVet ? '#059669' : '#0369a1'}
            name={iconName as React.ComponentProps<typeof Ionicons>["name"]}
          />
        </View>
        <View className="flex-1">
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-inter-semibold text-secondary-700">
              {title}
            </Text>
            {isComingSoon && (
              <View className="bg-warning px-2 py-1 rounded-full">
                <Text className="text-xs font-inter-medium text-white">Soon</Text>
              </View>
            )}
          </View>
          <Text className="text-sm font-inter text-secondary-600 mt-1 leading-5">
            {description}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-secondary-50 justify-center items-center">
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text className="text-gray-600 mt-2">Loading...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-secondary-50" edges={['top']}>
      <ScrollView 
        className="flex-1" 
        contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 32 }}
        accessibilityLabel="VetLink home screen"
      >
        {/* Welcome Section */}
        <View className="mb-8">
          <Text 
            className={`text-2xl font-inter-bold mb-3 ${isVet ? 'text-emerald-700' : 'text-primary-700'}`}
            accessibilityRole="header"
          >
            Welcome to VetLink
          </Text>
          
          {user && (
            <View className="mb-4">
              <Text className="text-lg font-inter-semibold text-secondary-700 mb-1">
                Hello, {user.name || user.email}! 👋
              </Text>
              <Text className="text-sm font-inter text-secondary-600">
                {user.email} • {user.userType === 'veterinarian' ? 'Vet or technician' : 'Farmer'}
              </Text>
            </View>
          )}
          
          <Text 
            className="text-base font-inter text-secondary-600 leading-6"
            accessibilityRole="text"
          >
            {user?.userType === 'veterinarian' 
              ? 'Accept farm visits near you and keep track of your earnings.'
              : 'Get a verified vet or technician to your farm when an animal needs help.'
            }
          </Text>
        </View>

        {phoneNeedsFix && (
          <TouchableOpacity
            onPress={() => navigation.navigate('EditUserProfile')}
            className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 flex-row items-center"
            accessibilityRole="button"
            accessibilityLabel="Add a valid Nepal phone number"
          >
            <Ionicons name="call" size={22} color="#b45309" />
            <View className="flex-1 ml-3">
              <Text className="text-base font-inter-semibold text-amber-900">Add a valid phone number</Text>
              <Text className="text-sm font-inter text-amber-800 mt-0.5">
                {isVet ? 'Farmers' : 'Vets and technicians'} need it to call you about a visit. Use a Nepal number like 98XXXXXXXX.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#b45309" />
          </TouchableOpacity>
        )}

        {/* Request a technician (farmers and pet owners) */}
        {user && user.userType !== 'veterinarian' && (
          <View className="bg-primary-700 rounded-2xl p-5 mb-8">
            <Text className="text-xl font-inter-bold text-white" accessibilityRole="header">
              Animal needs help?
            </Text>
            <Text className="text-sm font-inter text-primary-100 mt-1 mb-4">
              A verified technician near you comes to your farm. Fee shown before you send.
            </Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('RequestService')}
              className="bg-white rounded-xl flex-row items-center justify-center mb-3"
              style={{ minHeight: 52 }}
              accessibilityRole="button"
              accessibilityLabel="Request a technician"
            >
              <Ionicons name="medkit" size={20} color="#0369a1" />
              <Text className="text-base font-inter-semibold text-primary-700 ml-2">Request a technician</Text>
            </TouchableOpacity>
            <View className="flex-row">
              <TouchableOpacity
                onPress={() => navigation.navigate('RequestDetails', { serviceCode: 'EMERGENCY' })}
                className="flex-1 bg-red-600 rounded-xl flex-row items-center justify-center mr-2"
                style={{ minHeight: 48 }}
                accessibilityRole="button"
                accessibilityLabel="Emergency request"
              >
                <Ionicons name="warning" size={18} color="#ffffff" />
                <Text className="text-base font-inter-semibold text-white ml-2">Emergency</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => navigation.navigate('MyRequests')}
                className="flex-1 bg-primary-600 rounded-xl flex-row items-center justify-center"
                style={{ minHeight: 48 }}
                accessibilityRole="button"
                accessibilityLabel="My requests"
              >
                <Ionicons name="list" size={18} color="#ffffff" />
                <Text className="text-base font-inter-semibold text-white ml-2">My requests</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Quick Actions */}
        <View className="mb-8">
          <Text 
            className="text-lg font-inter-semibold text-secondary-700 mb-4"
            accessibilityRole="header"
          >
            {user?.userType === 'veterinarian' ? 'Your work' : 'Quick Actions'}
          </Text>
          
          {user && getQuickActionsForUserType(user.userType).map((action, index) => (
            <QuickActionCard
              key={index}
              title={action.title}
              description={action.description}
              iconName={action.iconName}
              onPress={action.onPress}
              isComingSoon={action.isComingSoon}
            />
          ))}
        </View>

        {/* Development Status (dev builds only) */}
        {__DEV__ && (
        <View 
          className="bg-green-50 p-6 rounded-xl mb-6"
          accessible={true}
          accessibilityLabel="Development status"
        >
          <Text 
            className="text-lg font-inter-semibold text-green-700 mb-3"
            accessibilityRole="header"
          >
            {user?.userType === 'veterinarian' ? 'Vet / technician view (dev build)' : 'Farmer view (dev build)'}
          </Text>
          <Text 
            className="text-sm font-inter text-green-600 leading-6"
          >
            {user?.userType === 'veterinarian' 
              ? 'Go online in Jobs to receive farm visit requests near you.'
              : 'Tap Request a technician to send a test request.'
            }
          </Text>
        </View>
        )}

        {/* Debug & Logout Buttons */}
        <View className="gap-3">
          {__DEV__ && (
          <TouchableOpacity
            className="bg-secondary-100 rounded-xl py-3 px-6 items-center"
            onPress={() => Alert.alert('Debug', 'Debug info coming soon')}
            accessibilityRole="button"
            accessibilityLabel="Debug storage info"
            style={{ minHeight: 48 }}
          >
            <Text className="text-secondary-700 font-inter-medium">Debug Storage Info</Text>
          </TouchableOpacity>
          )}

          {/* Logout lives in the Profile / Practice tab. */}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default HomeScreen;