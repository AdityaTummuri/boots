import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.boots.app',
  appName: 'Boots',
  webDir: 'out',
  android: { adjustMarginsForEdgeToEdge: 'auto' },
  plugins: { LocalNotifications: { smallIcon: 'ic_stat_boots', iconColor: '#F5C518' } },
};
export default config;
