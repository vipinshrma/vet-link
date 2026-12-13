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

/** Example shown in phone fields. */
export const NEPAL_PHONE_PLACEHOLDER = '98XXXXXXXX';

/**
 * Turns a Nepal phone number into +977 form, or null when it is not a Nepal number.
 *
 * Mobile: 10 digits starting 96, 97 or 98, e.g. "9841234567", "+977 984-1234567".
 * Landline: area code plus local number, e.g. "01-4123456" (Kathmandu),
 * "056-523456" (Chitwan). Area codes are 1 to 3 digits after the trunk 0; local
 * numbers are 6 to 8 digits, giving 8 to 10 digits after +977 (never starting 9).
 */
export const normalizeNepalPhone = (input: string | null | undefined): string | null => {
  const raw = (input ?? '').trim();
  if (!raw || /[^\d\s\-().+]/.test(raw)) return null;
  let digits = raw.replace(/\D/g, '');
  const hadCountryCode = raw.startsWith('+') ? digits.startsWith('977') : digits.startsWith('977') && digits.length > 10;
  if (raw.startsWith('+') && !hadCountryCode) return null;
  if (hadCountryCode) digits = digits.slice(3);

  // Mobile
  if (/^9[678]\d{8}$/.test(digits)) return `+977${digits}`;

  // Landline: drop the trunk 0 if present
  const national = digits.startsWith('0') ? digits.slice(1) : hadCountryCode ? digits : null;
  if (national && /^[1-8]\d{7,9}$/.test(national)) return `+977${national}`;
  return null;
};

export const isValidNepalPhone = (input: string | null | undefined): boolean => normalizeNepalPhone(input) !== null;

export const NEPAL_PHONE_ERROR = 'Enter a Nepal number, e.g. 98XXXXXXXX or 01-4XXXXXX';
