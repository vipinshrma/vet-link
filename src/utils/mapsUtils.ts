import { Alert, Linking, Platform } from 'react-native';

/**
 * Opens the first link a maps app accepts. Tries each one instead of asking
 * `Linking.canOpenURL` first: iOS rejects that question for apps not declared in
 * Info.plist, and Android 11+ answers no for apps not declared in the manifest.
 */
const openFirst = async (urls: string[]): Promise<void> => {
  for (const url of urls) {
    try {
      await Linking.openURL(url);
      return;
    } catch {
      // That app is not installed; try the next one.
    }
  }
  Alert.alert('Could not open maps', 'Install Google Maps, or copy the location shown on the screen.');
};

/** Shows a place in Google Maps, or in Apple Maps when it is not installed. */
export const openLocationInMaps = (latitude: number, longitude: number, label?: string): Promise<void> => {
  const at = `${latitude},${longitude}`;
  const name = encodeURIComponent(label ?? at);
  const web = `https://www.google.com/maps/search/?api=1&query=${at}`;
  return openFirst(
    Platform.OS === 'ios'
      ? [`comgooglemaps://?q=${at}`, `maps://?q=${name}&ll=${at}`, web]
      : [`geo:0,0?q=${at}(${name})`, web]
  );
};

/**
 * Starts driving directions. Always goes to the exact position, never to a name:
 * searching for a clinic or village by name can lead to another town.
 * `from` is for Google Maps in the browser, which otherwise guesses the start from
 * the internet connection. The apps use the phone's own position.
 * Apple Maps comes last: in Nepal it answers "Directions Not Available".
 */
export const openDirections = (
  latitude: number,
  longitude: number,
  from?: { latitude: number; longitude: number } | null
): Promise<void> => {
  const to = `${latitude},${longitude}`;
  const origin = from ? `&origin=${from.latitude},${from.longitude}` : '';
  const web = `https://www.google.com/maps/dir/?api=1${origin}&destination=${to}&travelmode=driving`;
  return openFirst(
    Platform.OS === 'ios'
      ? [`comgooglemaps://?daddr=${to}&directionsmode=driving`, web, `maps://?daddr=${to}&dirflg=d`]
      : [`google.navigation:q=${to}`, web]
  );
};
