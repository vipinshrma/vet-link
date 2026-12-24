import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import { TabParamList, UserType } from '../types';
import { FEATURES } from '../config/features';
import { MyRequestsTab } from '../screens/request/MyRequestsScreen';
import { supabase } from '../config/supabase';

import HomeScreen from '../screens/main/HomeScreen';
import SearchScreen from '../screens/main/SearchScreen';
import AppointmentsScreen from '../screens/main/AppointmentsScreen';
import PetsScreen from '../screens/main/PetsScreen';
import ProfileScreen from '../screens/main/ProfileScreen';
import TechnicianJobsScreen from '../screens/technician/TechnicianJobsScreen';
import LoadingScreen from '../components/LoadingScreen';
import { useOpenRequestCount } from '../components/serviceRequest/VetRequests';

const Tab = createBottomTabNavigator<TabParamList>();

const MainNavigator: React.FC = () => {
  const [userType, setUserType] = useState<UserType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const openRequests = useOpenRequestCount();
  // Guessing the role on failure would show a vet the farmer tabs (or the
  // reverse), so a failed lookup shows a retry screen instead.
  const [loadFailed, setLoadFailed] = useState(false);
  
  // Get user from Redux
  const reduxUser = useSelector((state: RootState) => state.auth.user);

  useEffect(() => {
    getUserType();
  }, [reduxUser]);

  const getUserType = async () => {
    setIsLoading(true);
    setLoadFailed(false);
    try {
      // First try Redux user
      if (reduxUser) {
        setUserType(reduxUser.userType);
        setIsLoading(false);
        return;
      }

      // Fallback to fetching from Supabase
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) {
        setLoadFailed(true);
        return;
      }

      // Fetch user profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('user_type')
        .eq('id', user.id)
        .single();

      if (profileError || !profileData?.user_type) {
        console.warn('Could not fetch user type:', profileError?.message);
        setLoadFailed(true);
      } else {
        setUserType(profileData.user_type as UserType);
      }
    } catch (error) {
      console.error('Error getting user type:', error);
      setLoadFailed(true);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (loadFailed || !userType) {
    return (
      <View className="flex-1 items-center justify-center bg-secondary-50 px-8">
        <Text className="text-lg font-inter-semibold text-secondary-800 text-center">
          Could not load your account
        </Text>
        <Text className="text-sm font-inter text-secondary-600 text-center mt-2">
          Check your internet connection and try again.
        </Text>
        <TouchableOpacity
          onPress={getUserType}
          className="bg-primary-600 rounded-xl px-6 mt-5 items-center justify-center"
          style={{ minHeight: 48 }}
          accessibilityRole="button"
        >
          <Text className="text-white font-inter-semibold">Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          switch (route.name) {
            case 'Home':
              iconName = focused ? 'home' : 'home-outline';
              break;
            case 'Search':
              if (userType === 'veterinarian') {
                iconName = focused ? 'people' : 'people-outline'; // Patients for vets
              } else {
                iconName = focused ? 'search' : 'search-outline'; // Find vets for pet owners
              }
              break;
            case 'Jobs':
              iconName = focused ? 'briefcase' : 'briefcase-outline';
              break;
            case 'Appointments':
              iconName = focused ? 'calendar' : 'calendar-outline';
              break;
            case 'Requests':
              iconName = focused ? 'list' : 'list-outline';
              break;
            case 'Pets':
              iconName = focused ? 'paw' : 'paw-outline';
              break;
            case 'Profile':
              if (userType === 'veterinarian') {
                iconName = focused ? 'medical' : 'medical-outline'; // Practice for vets
              } else {
                iconName = focused ? 'person' : 'person-outline'; // Profile for pet owners
              }
              break;
            default:
              iconName = 'help-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        // Brand colours: sky (primary-600) for pet owners, emerald for vets.
        tabBarActiveTintColor: userType === 'veterinarian' ? '#059669' : '#0284c7',
        tabBarInactiveTintColor: '#64748b', // secondary-500
        // Icon + label: icon-only tabs are hard to discover.
        tabBarShowLabel: true,
        tabBarLabelStyle: { fontFamily: 'Inter-Medium', fontSize: 11 },
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopWidth: 1,
          borderTopColor: '#e2e8f0', // secondary-200
        },
        // Every tab screen renders its own large title and handles the top
        // safe area, so the native header would duplicate the title and
        // double the status-bar inset.
        headerShown: false,
      })}
    >
      {/* Common tabs for all users */}
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'VetLink', tabBarLabel: 'Home' }}
      />
      
      {/* Veterinarian-specific tabs */}
      {userType === 'veterinarian' ? (
        <>
          <Tab.Screen
            name="Jobs"
            component={TechnicianJobsScreen}
            options={{
              title: 'Jobs',
              tabBarLabel: 'Jobs',
              tabBarBadge: openRequests,
              tabBarAccessibilityLabel: openRequests ? `Jobs. Open requests near you: ${openRequests}` : 'Jobs',
            }}
          />
          {/* Clinic appointments only exist with booking on. Farm visits live in Jobs.
              The Patients tab was a "coming soon" page, so it is not shown. */}
          {FEATURES.clinicBooking && (
            <Tab.Screen
              name="Appointments"
              component={AppointmentsScreen}
              options={{ title: 'My Schedule', tabBarLabel: 'Schedule' }}
            />
          )}
          <Tab.Screen
            name="Profile"
            component={ProfileScreen}
            options={{ title: 'My Practice', tabBarLabel: 'Practice' }}
          />
        </>
      ) : (
        // Pet owner-specific tabs
        <>
          <Tab.Screen
            name="Search"
            component={SearchScreen}
            options={{ title: 'Find Vets', tabBarLabel: 'Search' }}
          />
          <Tab.Screen
            name="Pets"
            component={PetsScreen}
            options={{ title: 'My Animals', tabBarLabel: 'Animals' }}
          />
          {FEATURES.clinicBooking ? (
            <Tab.Screen
              name="Appointments"
              component={AppointmentsScreen}
              options={{ title: 'My Appointments', tabBarLabel: 'Bookings' }}
            />
          ) : (
            <Tab.Screen
              name="Requests"
              component={MyRequestsTab}
              options={{ title: 'My requests', tabBarLabel: 'Requests' }}
            />
          )}
          <Tab.Screen
            name="Profile"
            component={ProfileScreen}
            options={{ title: 'Profile', tabBarLabel: 'Profile' }}
          />
        </>
      )}
    </Tab.Navigator>
  );
};

export default MainNavigator;