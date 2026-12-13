import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import { Database } from '../services/supabaseTypes';

const extra: Record<string, unknown> = Constants.expoConfig?.extra || Constants.manifest2?.extra || {};
const supabaseUrl = extra.SUPABASE_URL as string;
// Publishable key (sb_publishable_...); never put the secret key in the app.
const supabaseKey = (extra.SUPABASE_PUBLISHABLE_KEY ?? extra.SUPABASE_ANON_KEY) as string;

if (!supabaseUrl || !supabaseKey) {
  // eslint-disable-next-line no-console
  console.warn('[Supabase] Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY in app config.');
}

export const supabase = createClient<Database>(supabaseUrl, supabaseKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});