import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ahmedhegazy.clinicbooking',
  appName: 'احجز دكتورك',
  webDir: 'dist',
  // Local development talks to the API over plain http. Production should use https only.
  android: { allowMixedContent: true },
  server: { androidScheme: 'http', cleartext: true },
  plugins: {
    LocalNotifications: { iconColor: '#0f766e' },
  },
};

export default config;
