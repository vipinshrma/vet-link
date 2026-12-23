import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import { AppDispatch } from '../../store';
import { resendConfirmation } from '../../services/supabaseAuthService';
import { registerUser } from '../../store/slices/authSlice';
import { AuthStackParamList, RegisterForm } from '../../types';
import FormField from '../../components/forms/FormField';
import { NEPAL_PHONE_ERROR, NEPAL_PHONE_PLACEHOLDER, normalizeNepalPhone } from '../../utils/phone';

type RegisterNavigationProp = NativeStackNavigationProp<AuthStackParamList, 'Register'>;

const RegisterScreen: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigation = useNavigation<RegisterNavigationProp>();
  const [formData, setFormData] = useState<RegisterForm>({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    userType: 'pet-owner',
  });
  const [loading, setLoading] = useState(false);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const [resending, setResending] = useState(false);
  const emailRef = useRef<TextInput>(null);
  const phoneRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);
  const [errors, setErrors] = useState<Partial<RegisterForm & { confirmPassword: string }>>({});

  const validateForm = (): boolean => {
    const newErrors: Partial<RegisterForm & { confirmPassword: string }> = {};

    // Name validation
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    // Phone validation
    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else if (!normalizeNepalPhone(formData.phone)) {
      newErrors.phone = NEPAL_PHONE_ERROR;
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    // Confirm password validation
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async () => {
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const registerData = {
        name: formData.name,
        email: formData.email,
        phone: normalizeNepalPhone(formData.phone) ?? formData.phone.trim(),
        password: formData.password,
        userType: formData.userType,
      };
      const { needsEmailConfirmation } = await dispatch(registerUser(registerData)).unwrap();
      if (needsEmailConfirmation) setAwaitingConfirmation(true);
    } catch (error: any) {
      Alert.alert('Registration Failed', error || 'An error occurred during registration');
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    setResending(true);
    const { success, error } = await resendConfirmation(formData.email);
    setResending(false);
    if (success) Alert.alert('Email sent', `We sent a new link to ${formData.email.trim()}.`);
    else Alert.alert('Email not sent', error ?? 'Please try again in a minute.');
  };

  type FieldKey = 'name' | 'email' | 'phone' | 'password' | 'confirmPassword';

  const updateField = (field: FieldKey) => (text: string) => {
    setFormData(prev => ({ ...prev, [field]: text }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const UserTypeOption = ({ label, description, icon, selected, onSelect }: {
    label: string;
    description: string;
    icon: React.ComponentProps<typeof Ionicons>['name'];
    selected: boolean;
    onSelect: () => void;
  }) => (
    <TouchableOpacity
      className={`flex-row items-center rounded-xl p-4 ${
        selected ? 'bg-primary-50' : 'bg-white'
      }`}
      style={{ borderWidth: 1.5, borderColor: selected ? '#0ea5e9' : '#cbd5e1', minHeight: 72 }}
      onPress={onSelect}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${label}. ${description}`}
    >
      <View
        className={`h-10 w-10 rounded-full items-center justify-center mr-3 ${
          selected ? 'bg-primary-100' : 'bg-secondary-100'
        }`}
      >
        <Ionicons name={icon} size={20} color={selected ? '#0284c7' : '#64748b'} />
      </View>
      <View className="flex-1">
        <Text className={`text-base font-inter-semibold ${selected ? 'text-primary-800' : 'text-secondary-900'}`}>
          {label}
        </Text>
        <Text className="font-inter text-sm text-secondary-600 mt-0.5">{description}</Text>
      </View>
      <Ionicons
        name={selected ? 'radio-button-on' : 'radio-button-off'}
        size={22}
        color={selected ? '#0284c7' : '#94a3b8'}
      />
    </TouchableOpacity>
  );

  if (awaitingConfirmation) {
    return (
      <SafeAreaView className="flex-1 bg-white" edges={['bottom']}>
        <View className="flex-1 justify-center items-center px-6">
          <View className="h-20 w-20 rounded-full bg-primary-50 items-center justify-center mb-6">
            <Ionicons name="mail-unread-outline" size={36} color="#0284c7" />
          </View>
          <Text className="text-3xl font-inter-bold text-secondary-900 text-center" accessibilityRole="header">
            Check your email
          </Text>
          <Text className="font-inter text-base text-secondary-600 text-center mt-2 mb-8">
            We sent a link to {formData.email.trim()}. Open it on this phone to finish creating your account. Look in
            spam if you do not see it.
          </Text>
          <TouchableOpacity
            className="bg-primary-600 rounded-xl items-center justify-center self-stretch"
            onPress={() => navigation.navigate('Login')}
            accessibilityRole="button"
            style={{ height: 56 }}
          >
            <Text className="text-white font-inter-semibold text-base">Go to sign in</Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="items-center justify-center self-stretch mt-2"
            onPress={resend}
            disabled={resending}
            accessibilityRole="button"
            style={{ minHeight: 48 }}
          >
            <Text className="text-primary-700 font-inter-semibold text-base">
              {resending ? 'Sending…' : 'Send the email again'}
            </Text>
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
          accessibilityLabel="Registration screen"
        >
          {/* Header */}
          <View className="mb-8">
            <Text
              className="text-3xl font-inter-bold text-secondary-900"
              accessibilityRole="header"
            >
              Create account
            </Text>
            <Text className="font-inter text-base text-secondary-600 mt-2">
              {formData.userType === 'veterinarian'
                ? 'Get requests from farmers near you'
                : 'Get a vet or technician to your farm'}
            </Text>
          </View>

          {/* Account type */}
          <View className="mb-8" accessibilityRole="radiogroup" accessibilityLabel="Account type">
            <Text className="text-sm font-inter-medium text-secondary-700 mb-2">I am a</Text>
            <View className="gap-3">
              <UserTypeOption
                label="Farmer or animal owner"
                description="I need a vet or technician for my animals"
                icon="paw-outline"
                selected={formData.userType === 'pet-owner'}
                onSelect={() => setFormData(prev => ({ ...prev, userType: 'pet-owner' }))}
              />
              <UserTypeOption
                label="Vet or animal health technician"
                description="I visit farms and treat animals. You choose vet or technician in your profile."
                icon="medkit-outline"
                selected={formData.userType === 'veterinarian'}
                onSelect={() => setFormData(prev => ({ ...prev, userType: 'veterinarian' }))}
              />
            </View>
          </View>

          {/* Details */}
          <View className="gap-5">
            <FormField
              label="Full name"
              placeholder="Ram Bahadur Thapa"
              value={formData.name}
              onChangeText={updateField('name')}
              error={errors.name}
              autoCapitalize="words"
              autoCorrect={false}
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
              onSubmitEditing={() => emailRef.current?.focus()}
              submitBehavior="submit"
            />
            <FormField
              ref={emailRef}
              label="Email"
              placeholder="you@example.com"
              value={formData.email}
              onChangeText={updateField('email')}
              error={errors.email}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => phoneRef.current?.focus()}
              submitBehavior="submit"
            />
            <FormField
              ref={phoneRef}
              label="Phone number"
              placeholder={NEPAL_PHONE_PLACEHOLDER}
              value={formData.phone}
              onChangeText={updateField('phone')}
              error={errors.phone}
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              submitBehavior="submit"
            />
            <FormField
              ref={passwordRef}
              label="Password"
              placeholder="Create a password"
              value={formData.password}
              onChangeText={updateField('password')}
              error={errors.password}
              helperText="At least 6 characters"
              isPassword
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="next"
              onSubmitEditing={() => confirmRef.current?.focus()}
              submitBehavior="submit"
            />
            <FormField
              ref={confirmRef}
              label="Confirm password"
              placeholder="Re-enter your password"
              value={formData.confirmPassword}
              onChangeText={updateField('confirmPassword')}
              error={errors.confirmPassword}
              isPassword
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="go"
              onSubmitEditing={handleRegister}
            />
          </View>

          {/* Primary action */}
          <TouchableOpacity
            className={`bg-primary-600 rounded-xl items-center justify-center mt-8 ${
              loading ? 'opacity-60' : ''
            }`}
            onPress={handleRegister}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel="Create account"
            accessibilityState={{ disabled: loading, busy: loading }}
            style={{ height: 56 }}
          >
            {loading ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <Text className="text-white font-inter-semibold text-base">Create account</Text>
            )}
          </TouchableOpacity>

          {/* Secondary action */}
          <View className="flex-row justify-center items-center mt-6">
            <Text className="font-inter text-sm text-secondary-600">Already have an account?</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('Login')}
              accessibilityRole="button"
              accessibilityLabel="Sign in"
              accessibilityHint="Opens the login screen"
              className="justify-center px-2"
              style={{ minHeight: 44 }}
            >
              <Text className="text-sm font-inter-semibold text-primary-600">Sign in</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default RegisterScreen;