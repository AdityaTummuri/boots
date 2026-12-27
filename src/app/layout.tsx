import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Shell } from '@/components/shell';
import { APP, TAGLINE } from '@/lib/brand';
import './globals.css';

export const metadata: Metadata = {
  title: APP,
  description: TAGLINE,
  manifest: '/manifest.json',
  icons: { icon: '/icon.svg', apple: '/icon-192.png' },
};
export const viewport: Viewport = {
  width: 'device-width', initialScale: 1, viewportFit: 'cover',
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#f1f2f0' }, { media: '(prefers-color-scheme: dark)', color: '#121311' }],
};

// Sets the theme before the first paint, so dark mode never flashes white. (The storage key predates the rename.)
const theme = `try{var t=(JSON.parse(localStorage.getItem('boots.prefs'))||{}).theme}catch(e){}document.documentElement.dataset.theme=t==='dark'||t!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'`;

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: theme }} /></head>
      <body><Shell>{children}</Shell></body>
    </html>
  );
}
