import React, { useEffect } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import { initializeAuth, checkOnboardingStatus } from '../store/slices/authSlice';
import { RootStackParamList } from '../types';

import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';
import OnboardingScreen from '../screens/OnboardingScreen';
import VetDetailsScreen from '../screens/VetDetailsScreen';
import VetProfileScreen from '../screens/VetProfileScreen';
import VetProfileSetupScreen from '../screens/VetProfileSetupScreen';
import VetProfileEditScreen from '../screens/VetProfileEditScreen';
import VetListScreen from '../screens/VetListScreen';
import MapScreen from '../screens/MapScreen';
import AdvancedSearchScreen from '../screens/AdvancedSearchScreen';
import MyClinicProfileScreen from '../screens/MyClinicProfileScreen';
import ScheduleManagementScreen from '../screens/ScheduleManagementScreen';
import ClinicDetailsScreen from '../screens/ClinicDetailsScreen';
import BookAppointmentScreen from '../screens/BookAppointmentScreen';
import RescheduleAppointmentScreen from '../screens/RescheduleAppointmentScreen';
import EmergencyCareScreen from '../screens/EmergencyCareScreen';
import PetProfileScreen from '../screens/PetProfileScreen';
import AppointmentDetailsScreen from '../screens/AppointmentDetailsScreen';
import PetHealthScreen from '../screens/PetHealthScreen';
import EditUserProfileScreen from '../screens/EditUserProfileScreen';
import ServicesPricingScreen from '../screens/ServicesPricingScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import PrivacyScreen from '../screens/PrivacyScreen';
import ChangePasswordScreen from '../screens/ChangePasswordScreen';
import DeleteAccountScreen from '../screens/DeleteAccountScreen';
import HelpCenterScreen from '../screens/HelpCenterScreen';
import ContactSupportScreen from '../screens/ContactSupportScreen';
import RequestServiceScreen from '../screens/request/RequestServiceScreen';
import RequestDetailsScreen from '../screens/request/RequestDetailsScreen';
import RequestStatusScreen from '../screens/request/RequestStatusScreen';
import MyRequestsScreen from '../screens/request/MyRequestsScreen';
import TechnicianJobScreen from '../screens/technician/TechnicianJobScreen';
import TechnicianEarningsScreen from '../screens/technician/TechnicianEarningsScreen';
import LoadingScreen from '../components/LoadingScreen';
import ResetPasswordScreen from '../screens/auth/ResetPasswordScreen';
import { useAuthLinks } from '../hooks/useAuthLinks';
import PushAlerts from '../components/serviceRequest/PushAlerts';
import { PushData } from '../services/pushService';
import { VetRequestsProvider } from '../components/serviceRequest/VetRequests';

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { user, isAuthenticated, isLoading, hasSeenOnboarding, isResettingPassword } = useSelector((state: RootState) => state.auth);

  useAuthLinks();

  useEffect(() => {
    dispatch(initializeAuth());
    dispatch(checkOnboardingStatus());
  }, [dispatch]);

  if (isResettingPassword) {
    return <ResetPasswordScreen />;
  }

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
      // Around every screen, so a vet hears about new requests wherever they are.
      layout={({ children, navigation }) => {
        if (!isAuthenticated || !user) return <>{children}</>;
        const isVet = user.userType === 'veterinarian';
        const openJobs = () => navigation.navigate('Main', { screen: 'Jobs' }, { pop: true });
        const openAlert = ({ type, requestId }: PushData) => {
          if (type === 'new_request') openJobs();
          else navigation.navigate(isVet ? 'TechnicianJob' : 'RequestStatus', { requestId });
        };
        return (
          <>
            {isVet ? (
              <VetRequestsProvider key={user.id} onView={openJobs}>
                {children}
              </VetRequestsProvider>
            ) : (
              children
            )}
            <PushAlerts key={`push-${user.id}`} onOpen={openAlert} />
          </>
        );
      }}
    >
      {!isAuthenticated ? (
        <>
          {!hasSeenOnboarding && (
            <Stack.Screen name="Onboarding" component={OnboardingScreen} />
          )}
          <Stack.Screen name="Auth" component={AuthNavigator} />
        </>
      ) : (
        <>
          <Stack.Screen name="Main" component={MainNavigator} />
          <Stack.Screen 
            name="VetDetails" 
            component={VetDetailsScreen}
            options={{ headerShown: true, title: 'Veterinarian Details' }}
          />
          <Stack.Screen 
            name="VetProfile" 
            component={VetProfileScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="VetProfileSetup" 
            component={VetProfileSetupScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="VetProfileEdit" 
            component={VetProfileEditScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="VetList" 
            component={VetListScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="VetMap" 
            component={MapScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="AdvancedSearch" 
            component={AdvancedSearchScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="MyClinicProfile" 
            component={MyClinicProfileScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="ScheduleManagement" 
            component={ScheduleManagementScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="ClinicDetails" 
            component={ClinicDetailsScreen}
            options={{ headerShown: true, title: 'Clinic Details' }}
          />
          <Stack.Screen 
            name="BookAppointment" 
            component={BookAppointmentScreen}
            options={{ headerShown: true, title: 'Book Appointment' }}
          />
          <Stack.Screen 
            name="RescheduleAppointment" 
            component={RescheduleAppointmentScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="EmergencyCare" 
            component={EmergencyCareScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="PetProfile" 
            component={PetProfileScreen}
            options={{ headerShown: true, title: 'Animal' }}
          />
          <Stack.Screen 
            name="AppointmentDetails" 
            component={AppointmentDetailsScreen}
            options={{ headerShown: true, title: 'Appointment Details' }}
          />
          <Stack.Screen
            name="PetHealth"
            component={PetHealthScreen}
            options={{ headerShown: true, title: 'Pet Health' }}
          />
          <Stack.Screen
            name="EditUserProfile"
            component={EditUserProfileScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="ServicesPricing"
            component={ServicesPricingScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Notifications"
            component={NotificationsScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Privacy"
            component={PrivacyScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="ChangePassword"
            component={ChangePasswordScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="DeleteAccount"
            component={DeleteAccountScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="HelpCenter"
            component={HelpCenterScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="ContactSupport"
            component={ContactSupportScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen name="RequestService" component={RequestServiceScreen} />
          <Stack.Screen name="RequestDetails" component={RequestDetailsScreen} />
          <Stack.Screen name="RequestStatus" component={RequestStatusScreen} />
          <Stack.Screen name="MyRequests" component={MyRequestsScreen} />
          <Stack.Screen name="TechnicianJob" component={TechnicianJobScreen} />
          <Stack.Screen name="TechnicianEarnings" component={TechnicianEarningsScreen} />
        </>
      )}
    </Stack.Navigator>
  );
};

export default AppNavigator;
