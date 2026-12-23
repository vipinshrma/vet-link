import { useEffect } from 'react';
import { Alert, Linking } from 'react-native';
import { useDispatch } from 'react-redux';
import { supabase } from '../config/supabase';
import { AUTH_LINK } from '../services/supabaseAuthService';
import { AppDispatch } from '../store';
import { initializeAuth, startPasswordReset } from '../store/slices/authSlice';

/**
 * Handles the links in our emails (reset password, confirm email). Supabase
 * opens the app with the result after the #, e.g. type=recovery&access_token=…
 * Never log these links: the tokens sign the person in.
 */
export const useAuthLinks = () => {
  const dispatch = useDispatch<AppDispatch>();

  useEffect(() => {
    const handle = async (url: string | null) => {
      if (!url?.startsWith(AUTH_LINK)) return;
      const params = new URLSearchParams(url.split('#')[1] ?? '');

      if (params.get('error')) {
        Alert.alert('This link no longer works', 'It was already used or is too old. Please ask for a new one.');
        return;
      }

      const access_token = params.get('access_token');
      const refresh_token = params.get('refresh_token');
      if (!access_token || !refresh_token) return;

      const { error } = await supabase.auth.setSession({ access_token, refresh_token });
      if (error) {
        Alert.alert('Could not open the link', 'Please ask for a new one.');
        return;
      }
      if (params.get('type') === 'recovery') dispatch(startPasswordReset());
      else dispatch(initializeAuth());
    };

    Linking.getInitialURL().then(handle);
    const subscription = Linking.addEventListener('url', ({ url }) => handle(url));
    return () => subscription.remove();
  }, [dispatch]);
};
