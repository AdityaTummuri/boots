import type { CapacitorConfig } from '@capacitor/cli';

// appId and the icon name keep the app's first name: changing the id would make Android treat this as a
// different app, with none of the old one's data. See src/lib/brand.ts.
const config: CapacitorConfig = {
  appId: 'com.boots.app',
  appName: 'Leeway',
  webDir: 'out',
  android: { adjustMarginsForEdgeToEdge: 'auto' },
  plugins: { LocalNotifications: { smallIcon: 'ic_stat_boots', iconColor: '#F5C518' } },
};
export default config;
