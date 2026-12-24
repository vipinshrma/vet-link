import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';
import { supabase } from '../config/supabase';
import { removeAllMyPhotos } from '../services/photoUpload';
import { forgetSession } from '../services/supabaseAuthService';
import { AppDispatch } from '../store';
import { clearUser, logoutUser } from '../store/slices/authSlice';
import { clearAuthData } from '../utils/authStorage';
import { RootStackParamList } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const DeleteAccountScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const dispatch = useDispatch<AppDispatch>();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState<'confirm' | 'password'>('confirm');

  /** Runs one account action after checking the password, then signs out. */
  const closeAccount = async (action: () => Promise<void>, title: string, message: string) => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.email) throw new Error('Please sign in again.');

      const { error: passwordError } = await supabase.auth.signInWithPassword({ email: user.email, password });
      if (passwordError) throw new Error('Password is incorrect.');

      await action();
      // The account is closed from here on, so a failed sign-out must not look like a failed deletion.
      try {
        await dispatch(logoutUser()).unwrap();
      } catch {
        await forgetSession();
        await clearAuthData();
        dispatch(clearUser());
      }
      Alert.alert(title, message);
    } catch (error: any) {
      const text = typeof error === 'string' ? error : error?.message ?? '';
      Alert.alert(
        'Not finished',
        text.includes('open_visit')
          ? 'You have an open request or visit. Finish or cancel it first.'
          : text.includes('unpaid_visit')
          ? 'A recent visit still needs its cash confirmed by the vet or technician. Try again after that, or 7 days after the visit.'
          : text || 'Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const run = async (name: 'deactivate_my_account' | 'check_account_deletable' | 'delete_my_account') => {
    const { error } = await (supabase.rpc as any)(name);
    if (error) throw error;
  };

  const handleDeactivateAccount = () =>
    closeAccount(
      () => run('deactivate_my_account'),
      'Account deactivated',
      'Other people can no longer see you. Sign in again any time to come back.'
    );

  const handleHardDelete = () =>
    Alert.alert(
      'Delete for good?',
      'Your account, animals and photos will be deleted. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete for good',
          style: 'destructive',
          onPress: () =>
            closeAccount(
              async () => {
                // Refuses while a visit is open or unpaid, before any photo goes.
                await run('check_account_deletable');
                await removeAllMyPhotos();
                await run('delete_my_account');
              },
              'Account deleted',
              'Your account has been deleted.'
            ),
        },
      ]
    );

  if (step === 'confirm') {
    return (
      <SafeAreaView className="flex-1 bg-gray-50">
        <View className="bg-white px-4 py-3 border-b border-gray-200 flex-row items-center">
          <TouchableOpacity onPress={() => navigation.goBack()} className="mr-4">
            <Ionicons name="arrow-back" size={24} color="#374151" />
          </TouchableOpacity>
          <Text className="text-lg font-semibold text-gray-900">Delete Account</Text>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          <ScrollView 
            className="flex-1"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 20 }}
          >
            <View className="bg-white mx-4 mt-4 rounded-xl p-6 border border-red-200">
            <View className="items-center mb-6">
              <View className="w-16 h-16 bg-red-100 rounded-full items-center justify-center mb-4">
                <Ionicons name="warning" size={32} color="#ef4444" />
              </View>
              <Text className="text-xl font-bold text-gray-900 text-center mb-2">
                Delete Your Account?
              </Text>
              <Text className="text-sm text-gray-600 text-center">
                You can also hide your account and come back later
              </Text>
            </View>

            <View className="bg-red-50 rounded-lg p-4 mb-6">
              <Text className="text-sm font-medium text-red-900 mb-2">What happens when you delete:</Text>
              <View className="gap-2">
                <View className="flex-row items-start">
                  <Ionicons name="close-circle" size={16} color="#ef4444" className="mt-1" />
                  <Text className="text-sm text-red-800 ml-2 flex-1">
                    Your name, phone, photos and sign-in are deleted
                  </Text>
                </View>
                <View className="flex-row items-start">
                  <Ionicons name="close-circle" size={16} color="#ef4444" className="mt-1" />
                  <Text className="text-sm text-red-800 ml-2 flex-1">
                    Your animals are deleted
                  </Text>
                </View>
                <View className="flex-row items-start">
                  <Ionicons name="close-circle" size={16} color="#ef4444" className="mt-1" />
                  <Text className="text-sm text-red-800 ml-2 flex-1">
                    Past visits stay for the other person, without your name
                  </Text>
                </View>
                <View className="flex-row items-start">
                  <Ionicons name="close-circle" size={16} color="#ef4444" className="mt-1" />
                  <Text className="text-sm text-red-800 ml-2 flex-1">
                    This action cannot be undone
                  </Text>
                </View>
              </View>
            </View>

            <View className="gap-3">
              <TouchableOpacity
                onPress={() => setStep('password')}
                disabled={loading}
                className="bg-red-500 py-4 rounded-lg flex-row items-center justify-center"
              >
                {loading ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <>
                    <Ionicons name="pause-circle" size={20} color="white" />
                    <Text className="text-white font-semibold ml-2">Deactivate Account (Recommended)</Text>
                  </>
                )}
              </TouchableOpacity>

              <Text className="text-xs text-gray-500 text-center">
                Deactivating hides you. Sign in again any time to come back.
              </Text>

              <TouchableOpacity
                onPress={() => setStep('password')}
                disabled={loading}
                className="bg-red-600 py-4 rounded-lg flex-row items-center justify-center border-2 border-red-700"
              >
                <Ionicons name="trash" size={20} color="white" />
                <Text className="text-white font-semibold ml-2">Permanently Delete Account</Text>
              </TouchableOpacity>
            </View>
          </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="bg-white px-4 py-3 border-b border-gray-200 flex-row items-center">
        <TouchableOpacity onPress={() => setStep('confirm')} className="mr-4">
          <Ionicons name="arrow-back" size={24} color="#374151" />
        </TouchableOpacity>
        <Text className="text-lg font-semibold text-gray-900">Confirm it is you</Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView 
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 20 }}
        >
          <View className="bg-white mx-4 mt-4 rounded-xl p-4 border border-gray-100">
          <Text className="text-sm text-gray-600 mb-4">
            For security, please enter your password, then choose.
          </Text>

          {/* Password */}
          <View className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">Password</Text>
            <View className="relative">
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                secureTextEntry={!showPassword}
                className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-gray-900 pr-12"
                placeholderTextColor="#9ca3af"
                autoCapitalize="none"
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3"
              >
                <Ionicons
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color="#6b7280"
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View className="mx-4 mt-6 mb-8 gap-3">
          <TouchableOpacity
            onPress={handleDeactivateAccount}
            disabled={loading || !password.trim()}
            className={`bg-red-500 py-4 rounded-lg flex-row items-center justify-center ${
              loading || !password.trim() ? 'opacity-50' : ''
            }`}
          >
            {loading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <>
                <Ionicons name="pause-circle" size={20} color="white" />
                <Text className="text-white font-semibold ml-2">Deactivate Account</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleHardDelete}
            disabled={loading || !password.trim()}
            className={`bg-red-600 py-4 rounded-lg flex-row items-center justify-center border-2 border-red-700 ${
              loading || !password.trim() ? 'opacity-50' : ''
            }`}
          >
            <Ionicons name="trash" size={20} color="white" />
            <Text className="text-white font-semibold ml-2">Permanently Delete</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default DeleteAccountScreen;

