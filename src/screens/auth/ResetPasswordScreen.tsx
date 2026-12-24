import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';
import FormField from '../../components/forms/FormField';
import { supabase } from '../../config/supabase';
import { AppDispatch } from '../../store';
import { reactivateAccount } from '../../services/supabaseAuthService';
import { finishPasswordReset, initializeAuth, logoutUser } from '../../store/slices/authSlice';

const MIN_LENGTH = 8;

/** Opened from the link in the "reset password" email. */
const ResetPasswordScreen: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [saving, setSaving] = useState(false);
  const confirmRef = useRef<TextInput>(null);

  // Shown so the person can see whose password they are changing.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? ''));
  }, []);

  const save = async () => {
    const next: typeof errors = {};
    if (password.length < MIN_LENGTH) next.password = `Use at least ${MIN_LENGTH} characters`;
    if (confirm !== password) next.confirm = 'Passwords do not match';
    setErrors(next);
    if (next.password || next.confirm) return;

    setSaving(true);
    const { data, error } = await supabase.auth.updateUser({ password });
    // This link is a sign-in too, so it also brings a deactivated account back.
    const reactivated = !error && (await reactivateAccount(data.user.id));
    setSaving(false);
    if (error) {
      Alert.alert('Password not changed', error.message);
      return;
    }
    if (!reactivated) {
      await cancel();
      Alert.alert('Password changed', 'Please sign in with your new password.');
      return;
    }
    await dispatch(initializeAuth());
    dispatch(finishPasswordReset());
    Alert.alert('Password changed', 'You are signed in.');
  };

  // The link signed them in, so leaving without a new password signs them out again.
  const cancel = async () => {
    await dispatch(logoutUser());
    dispatch(finishPasswordReset());
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 32, paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
        >
          <Text className="text-3xl font-inter-bold text-secondary-900" accessibilityRole="header">
            New password
          </Text>
          <Text className="font-inter text-base text-secondary-600 mt-2 mb-8">
            {email ? `Choose a new password for ${email}.` : 'Choose a new password.'}
          </Text>

          <FormField
            label="New password"
            isPassword
            value={password}
            onChangeText={setPassword}
            error={errors.password}
            helperText={`At least ${MIN_LENGTH} characters`}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="next"
            onSubmitEditing={() => confirmRef.current?.focus()}
            containerClassName="mb-5"
          />
          <FormField
            ref={confirmRef}
            label="Repeat new password"
            isPassword
            value={confirm}
            onChangeText={setConfirm}
            error={errors.confirm}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            onSubmitEditing={save}
            containerClassName="mb-8"
          />

          <TouchableOpacity
            onPress={save}
            disabled={saving}
            className={`bg-primary-600 rounded-xl items-center justify-center ${saving ? 'opacity-60' : ''}`}
            style={{ height: 56 }}
            accessibilityRole="button"
            accessibilityState={{ disabled: saving, busy: saving }}
          >
            {saving ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text className="text-white font-inter-semibold text-base">Save password</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={cancel}
            disabled={saving}
            className="items-center justify-center mt-2"
            style={{ minHeight: 48 }}
            accessibilityRole="button"
          >
            <Text className="text-primary-700 font-inter-semibold text-base">Cancel</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default ResetPasswordScreen;
