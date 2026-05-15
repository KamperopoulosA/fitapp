import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.densitycoach.app',
  appName: 'Density Coach',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
