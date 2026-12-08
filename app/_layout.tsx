import 'react-native-get-random-values';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { StatusBar } from 'expo-status-bar';
import { Provider } from 'react-redux';
import { NavigationContainer } from '@react-navigation/native';
import 'react-native-reanimated';
import '../global.css';

import { store } from '../src/store';
import AppNavigator from '../src/navigation/AppNavigator';

export default function RootLayout() {
  // Family names match tailwind.config.js fontFamily (font-inter, font-inter-medium, ...).
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    Inter: Inter_400Regular,
    'Inter-Medium': Inter_500Medium,
    'Inter-SemiBold': Inter_600SemiBold,
    'Inter-Bold': Inter_700Bold,
  });

  if (!loaded) {
    // Async font loading only occurs in development.
    return null;
  }

  return (
    <Provider store={store}>
      {/* <NavigationContainer> */}
        <AppNavigator />
      {/* </NavigationContainer> */}
      <StatusBar style="auto" />
    </Provider>
  );
}
