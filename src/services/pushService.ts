import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { supabase } from '../config/supabase';

/**
 * Alerts for a locked phone. The database decides who gets which alert
 * (scripts/db/push-alerts.sql); this file only gives it the phone's address.
 */
export type PushData = { type: 'new_request' | 'visit'; requestId: string };

const TOKEN_KEY = '@vetlink/push-token';

Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    // While the app is open, vets already get a banner for new requests (VetRequests.tsx).
    const show = (notification.request.content.data as Partial<PushData>)?.type !== 'new_request';
    return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false };
  },
});

// Android lets people silence each channel on its own. The ids are used by send_push in the database.
const createChannels = async () => {
  if (Platform.OS !== 'android') return;
  await Promise.all([
    Notifications.setNotificationChannelAsync('emergency', {
      name: 'Urgent requests',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 800, 300, 800, 300, 800],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    }),
    Notifications.setNotificationChannelAsync('requests', {
      name: 'New requests',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 400, 200, 400],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    }),
    Notifications.setNotificationChannelAsync('visits', {
      name: 'Visit updates',
      importance: Notifications.AndroidImportance.HIGH,
    }),
  ]);
};

export type PushState = 'on' | 'blocked' | 'not_asked' | 'unavailable';

/**
 * Saves this phone for alerts. With `ask`, shows the system question when it was
 * never answered; call it at a moment where the reason is clear.
 */
export async function enablePush(ask: boolean): Promise<PushState> {
  try {
    await createChannels(); // Android only shows the question once a channel exists
    let permission = await Notifications.getPermissionsAsync();
    if (!permission.granted && permission.canAskAgain && ask) permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) return permission.canAskAgain ? 'not_asked' : 'blocked';

    const projectId = (Constants.expoConfig?.extra as any)?.eas?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    const { error } = await (supabase.rpc as any)('save_push_token', { p_token: token, p_platform: Platform.OS });
    if (error) throw error;
    await AsyncStorage.setItem(TOKEN_KEY, token);
    return 'on';
  } catch (e: any) {
    // No internet, or a build without push set up. The next start tries again.
    console.warn('Push alerts are not available:', e?.message);
    return 'unavailable';
  }
}

/** Before signing out: the next person on this phone must not get these alerts. */
export async function disablePush(): Promise<void> {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  if (!token) return;
  await (supabase.rpc as any)('remove_push_token', { p_token: token });
  await AsyncStorage.removeItem(TOKEN_KEY);
}
