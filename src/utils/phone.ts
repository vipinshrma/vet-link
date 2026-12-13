import { Alert, Linking } from 'react-native';

/**
 * Opens the phone dialer with this number. Keeps a leading + so country codes
 * such as +977 survive. Devices without calling (iPad, simulator) get a message
 * with the number instead of a silent failure.
 */
export const callPhone = async (phone: string | null | undefined): Promise<void> => {
  const number = (phone ?? '').trim().replace(/(?!^\+)[^\d]/g, '');
  if (!number.replace('+', '')) {
    Alert.alert('No phone number', 'There is no phone number to call.');
    return;
  }
  try {
    await Linking.openURL(`tel:${number}`);
  } catch {
    Alert.alert('Cannot call from this device', `Please call ${phone} from a phone.`);
  }
};
