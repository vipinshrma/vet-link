import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../types';
import { resetPassword } from '../../services/supabaseAuthService';
import FormField from '../../components/forms/FormField';

type ForgotPasswordNavigationProp = NativeStackNavigationProp<AuthStackParamList, 'ForgotPassword'>;

const ForgotPasswordScreen: React.FC = () => {
  const navigation = useNavigation<ForgotPasswordNavigationProp>();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const validateEmail = (email: string): boolean => {
    return /\S+@\S+\.\S+/.test(email);
  };

  const handleResetPassword = async () => {
    if (!email.trim()) {
      setError('Email is required');
      return;
    }

    if (!validateEmail(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await resetPassword(email);
      
      if (response.success) {
        setSent(true);
        Alert.alert(
          'Reset Link Sent',
          'We\'ve sent a password reset link to your email address. Please check your inbox and follow the instructions to reset your password.',
          [
            {
              text: 'OK',
              onPress: () => navigation.navigate('Login'),
            },
          ]
        );
      } else {
        setError(response.error || 'Failed to send reset email');
      }
    } catch (error: any) {
      setError(error.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <SafeAreaView className="flex-1 bg-white" edges={['bottom']}>
        <View className="flex-1 justify-center items-center px-6">
          <View className="h-20 w-20 rounded-full bg-primary-50 items-center justify-center mb-6">
            <Ionicons name="mail-open-outline" size={36} color="#0284c7" />
          </View>
          <Text
            className="text-3xl font-inter-bold text-secondary-900 text-center"
            accessibilityRole="header"
          >
            Check your email
          </Text>
          <Text className="font-inter text-base text-secondary-600 text-center mt-2 mb-8">
            We've sent password reset instructions to {email}
          </Text>
          <TouchableOpacity
            className="bg-primary-600 rounded-xl items-center justify-center self-stretch"
            onPress={() => navigation.navigate('Login')}
            accessibilityRole="button"
            accessibilityLabel="Back to sign in"
            style={{ height: 56 }}
          >
            <Text className="text-white font-inter-semibold text-base">Back to sign in</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['bottom']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 16, paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
          accessibilityLabel="Forgot password screen"
        >
          {/* Header */}
          <View className="mb-8">
            <Text
              className="text-3xl font-inter-bold text-secondary-900"
              accessibilityRole="header"
            >
              Reset password
            </Text>
            <Text className="font-inter text-base text-secondary-600 mt-2">
              Enter the email you signed up with and we'll send you a link to reset your password.
            </Text>
          </View>

          <FormField
            label="Email"
            placeholder="you@example.com"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (error) {
                setError('');
              }
            }}
            error={error || undefined}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={handleResetPassword}
          />

          {/* Primary action */}
          <TouchableOpacity
            className={`bg-primary-600 rounded-xl items-center justify-center mt-8 ${
              loading ? 'opacity-60' : ''
            }`}
            onPress={handleResetPassword}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel="Send reset link"
            accessibilityState={{ disabled: loading, busy: loading }}
            style={{ height: 56 }}
          >
            {loading ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <Text className="text-white font-inter-semibold text-base">Send reset link</Text>
            )}
          </TouchableOpacity>

          {/* Secondary action */}
          <TouchableOpacity
            onPress={() => navigation.navigate('Login')}
            accessibilityRole="button"
            accessibilityLabel="Back to sign in"
            className="items-center justify-center mt-4"
            style={{ minHeight: 44 }}
          >
            <Text className="text-sm font-inter-semibold text-primary-600">Back to sign in</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default ForgotPasswordScreen;