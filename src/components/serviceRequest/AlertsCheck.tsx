import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { enablePush, PushState } from '../../services/pushService';

const BATTERY_TIP_KEY = '@vetlink/battery-tip-done';

/**
 * For a vet who is online: makes sure requests reach a locked phone. Asks for
 * permission once, says so when alerts are blocked, and on Android explains the
 * battery setting that many phones use to stop alerts.
 */
const AlertsCheck: React.FC = () => {
  const [state, setState] = useState<PushState | null>(null);
  const [tipDone, setTipDone] = useState(true);

  const check = useCallback((ask: boolean) => enablePush(ask).then(setState), []);

  useEffect(() => {
    check(true);
    AsyncStorage.getItem(BATTERY_TIP_KEY).then((done) => setTipDone(!!done));
    // They may come back from Settings with alerts switched on.
    const subscription = AppState.addEventListener('change', (next) => next === 'active' && check(false));
    return () => subscription.remove();
  }, [check]);

  if (state === 'blocked' || state === 'not_asked') {
    return (
      <Card
        icon="notifications-off"
        title="Alerts are off"
        text="You will not hear about new requests when your phone is locked."
        button={state === 'blocked' ? 'Open settings' : 'Turn on alerts'}
        onPress={() => (state === 'blocked' ? Linking.openSettings() : check(true))}
      />
    );
  }

  if (Platform.OS === 'android' && state === 'on' && !tipDone) {
    return (
      <Card
        icon="battery-half"
        title="Get alerts on time"
        text={
          'Some phones stop alerts to save battery. In settings, open Battery and choose "Unrestricted" or "No restrictions". On Xiaomi, Oppo, Vivo and Realme, also turn on "Autostart".'
        }
        button="Open settings"
        onPress={() => Linking.openSettings()}
        onDone={() => {
          setTipDone(true);
          AsyncStorage.setItem(BATTERY_TIP_KEY, 'yes');
        }}
      />
    );
  }
  return null;
};

const Card: React.FC<{
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  text: string;
  button: string;
  onPress: () => void;
  onDone?: () => void;
}> = ({ icon, title, text, button, onPress, onDone }) => (
  <View className="bg-amber-50 rounded-xl p-4 mb-4">
    <View className="flex-row items-start">
      <Ionicons name={icon} size={22} color="#b45309" />
      <View className="flex-1 ml-3">
        <Text className="text-base font-inter-semibold text-amber-900">{title}</Text>
        <Text className="text-sm font-inter text-amber-800 mt-1">{text}</Text>
      </View>
    </View>
    <View className="flex-row mt-3" style={{ gap: 12 }}>
      <TouchableOpacity
        onPress={onPress}
        className="flex-1 bg-amber-700 rounded-xl items-center justify-center"
        style={{ minHeight: 48 }}
        accessibilityRole="button"
      >
        <Text className="text-base font-inter-semibold text-white">{button}</Text>
      </TouchableOpacity>
      {onDone && (
        <TouchableOpacity
          onPress={onDone}
          className="px-6 rounded-xl items-center justify-center"
          style={{ minHeight: 48 }}
          accessibilityRole="button"
        >
          <Text className="text-base font-inter-semibold text-amber-900">Done</Text>
        </TouchableOpacity>
      )}
    </View>
  </View>
);

export default AlertsCheck;
