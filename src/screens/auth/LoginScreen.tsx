import React, { useRef, useState } from 'react';
import { 
  View, 
  Text, 
  TextInput,
  TouchableOpacity, 
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppDispatch } from '../../store';
import { loginUser } from '../../store/slices/authSlice';
import { LoginForm, AuthStackParamList } from '../../types';
import FormField from '../../components/forms/FormField';

type LoginNavigationProp = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

const LoginScreen: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigation = useNavigation<LoginNavigationProp>();
  const [formData, setFormData] = useState<LoginForm>({
    email: 'john@example.com',
    password: 'password123',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Partial<LoginForm>>({});
  const passwordRef = useRef<TextInput>(null);

  const validateForm = (): boolean => {
    const newErrors: Partial<LoginForm> = {};

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (!validateForm()) {
      return;
    }
    setLoading(true);
    try {
      await dispatch(loginUser(formData)).unwrap();
    } catch (error: any) {
      console.log("error",error)
      Alert.alert('Login Failed', error || 'An error occurred during login');
    } finally {
      setLoading(false);
    }
  };

  const updateField = (field: keyof LoginForm) => (text: string) => {
    setFormData(prev => ({ ...prev, [field]: text }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingVertical: 32 }}
          keyboardShouldPersistTaps="handled"
          accessibilityLabel="Login screen"
        >
          <View className="flex-1 justify-center">
            {/* Header */}
            <View className="mb-8 items-center">
              <Text
                className="text-3xl font-inter-bold text-secondary-900 text-center"
                accessibilityRole="header"
              >
                Welcome back
              </Text>
              <Text className="font-inter text-base text-secondary-600 text-center mt-2">
                Sign in to your VetLink account
              </Text>
            </View>

            {/* Test credentials (development only) */}
            {__DEV__ && (
              <View className="bg-primary-50 border border-primary-100 p-4 rounded-xl mb-8">
                <Text className="text-sm font-inter-semibold text-primary-800 mb-3">
                  Test credentials
                </Text>
                <View className="flex-row mb-2">
                  <Text className="text-sm font-inter-medium text-primary-800 w-24">Pet owner</Text>
                  <Text className="font-inter text-sm text-primary-700 flex-1">hemantshrma801@gmail.com</Text>
                </View>
                <View className="flex-row mb-2">
                  <Text className="text-sm font-inter-medium text-primary-800 w-24">Vet</Text>
                  <Text className="font-inter text-sm text-primary-700 flex-1">pakiko9332@fermiro.com</Text>
                </View>
                <View className="flex-row">
                  <Text className="text-sm font-inter-medium text-primary-800 w-24">Password</Text>
                  <Text className="font-inter text-sm text-primary-700 flex-1">Test@1234</Text>
                </View>
              </View>
            )}

            {/* Form */}
            <View className="gap-5">
              <FormField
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
                onSubmitEditing={() => passwordRef.current?.focus()}
                submitBehavior="submit"
              />

              <View>
                <FormField
                  ref={passwordRef}
                  label="Password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChangeText={updateField('password')}
                  error={errors.password}
                  isPassword
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="password"
                  textContentType="password"
                  returnKeyType="go"
                  onSubmitEditing={handleLogin}
                />
                <TouchableOpacity
                  className="self-end justify-center mt-1"
                  onPress={() => navigation.navigate('ForgotPassword')}
                  accessibilityRole="button"
                  accessibilityLabel="Forgot password"
                  accessibilityHint="Opens the password reset screen"
                  style={{ minHeight: 44 }}
                >
                  <Text className="text-sm font-inter-semibold text-primary-600">Forgot password?</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Primary action */}
            <TouchableOpacity
              className={`bg-primary-600 rounded-xl items-center justify-center mt-6 ${
                loading ? 'opacity-60' : ''
              }`}
              onPress={handleLogin}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel="Sign in"
              accessibilityState={{ disabled: loading, busy: loading }}
              style={{ height: 56 }}
            >
              {loading ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text className="text-white font-inter-semibold text-base">Sign in</Text>
              )}
            </TouchableOpacity>

            {/* Secondary action */}
            <View className="flex-row justify-center items-center mt-6">
              <Text className="font-inter text-sm text-secondary-600">Don't have an account?</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Register')}
                accessibilityRole="button"
                accessibilityLabel="Sign up"
                accessibilityHint="Opens the registration screen"
                className="justify-center px-2"
                style={{ minHeight: 44 }}
              >
                <Text className="text-sm font-inter-semibold text-primary-600">Sign up</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default LoginScreen;