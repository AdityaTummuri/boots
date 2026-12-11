import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Sidebar, MobileTopBar } from '@/components/layout/Sidebar';
import { BottomNav } from '@/components/layout/BottomNav';
import { StudentDataProvider } from '@/lib/storage/data-store';
import { QuickCaptureModal } from '@/components/ideas/QuickCaptureModal';

export const metadata: Metadata = {
  title: 'Boots — Academic & Idea OS',
  description:
    'Instant idea capture, deterministic attendance engine, timetable intelligence & Android widgets',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f6f3' },
    { media: '(prefers-color-scheme: dark)', color: '#0b0c0e' },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen antialiased flex flex-col md:flex-row bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
        <StudentDataProvider>
          <Sidebar />
          <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-8">
            <MobileTopBar />
            <main className="flex-1 px-4 py-5 md:px-8 md:py-7 max-w-6xl mx-auto w-full">
              {children}
            </main>
          </div>
          <BottomNav />
          <QuickCaptureModal />
        </StudentDataProvider>
      </body>
    </html>
  );
}
