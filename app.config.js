// Dynamic Expo config to load environment variables for runtime usage
// Use .env with EXPO_PUBLIC_* vars or regular vars accessed via process.env here
import 'dotenv/config';
import { existsSync } from 'fs';
module.exports = ({ config }) => ({
  ...config,
  expo: {
    ...(config.expo || {}),
    name: 'VetLink',
    slug: 'VetLink',
    owner: 'vipansharma12',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/images/icon.png',
    scheme: 'vetlink',
    userInterfaceStyle: 'automatic',
    newArchEnabled: true,
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.vetlink.nepal',
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/images/adaptive-icon.png',
        backgroundColor: '#ffffff',
      },
      edgeToEdgeEnabled: true,
      usesCleartextTraffic: true,
      networkSecurityConfig: './network_security_config.xml',
      permissions: [
        'android.permission.ACCESS_COARSE_LOCATION',
        'android.permission.ACCESS_FINE_LOCATION',
      ],
      package: 'com.vetlink.nepal',
      // From the Firebase console. Android alerts need it; builds work without.
      ...(existsSync('./google-services.json') && { googleServicesFile: './google-services.json' }),
      kotlinVersion: "1.8.22",
    },
    web: {
      bundler: 'metro',
      output: 'static',
      favicon: './assets/images/favicon.png',
    },
    plugins: [
      [
        "@rnmapbox/maps",
        {
          "RNMapboxMapsVersion": "11.15.2",
        }
      ],
      'expo-router',
      [
        'expo-splash-screen',
        {
          image: './assets/images/splash-icon.png',
          imageWidth: 200,
          resizeMode: 'contain',
          backgroundColor: '#ffffff',
        },
      ],
      [
        'expo-location',
        {
          locationWhenInUsePermission:
            'VetLink uses your location to match farmers with nearby vets and technicians, and to find the farm.',
          locationAlwaysAndWhenInUsePermission:
            'VetLink uses your location to match farmers with nearby vets and technicians, and to find the farm.',
        },
      ],
      ['expo-notifications', { color: '#059669' }],
      './plugins/android-manifest.js',
      [
        'expo-image-picker',
        {
          photosPermission: 'VetLink uses your photos so you can add pictures of your animals.',
          cameraPermission: false,
          microphonePermission: false,
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
    },
    // Expose environment values to the app at runtime
    extra: {
      ...config.expo?.extra, // Preserve existing properties
      SUPABASE_URL: process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL,
      // Publishable key (sb_publishable_...). Legacy anon key names are still
      // read as a fallback until legacy keys are turned off in Supabase.
      SUPABASE_PUBLISHABLE_KEY:
        process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.SUPABASE_PUBLISHABLE_KEY ||
        process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
        process.env.SUPABASE_ANON_KEY,
      SUPABASE_STORAGE_BUCKET:
        process.env.SUPABASE_STORAGE_BUCKET || process.env.EXPO_PUBLIC_SUPABASE_STORAGE_BUCKET || 'vet-connect-media',
      MAPBOX_ACCESS_TOKEN:
        process.env.MAPBOX_ACCESS_TOKEN || process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN,
      eas: {
        projectId: '2ad44ad5-3aab-4a6e-97d0-17bb67a16222', // public, not a secret
      },
    },
  },
});
