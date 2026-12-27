'use client';
import { CalendarDays, Lightbulb, Percent, Plus, Settings, Sun } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ReactNode, useEffect } from 'react';
import { APP } from '@/lib/brand';
import { connectApp, scheduleReminders, setStatusBar, updateWidgets } from '@/lib/native';
import { getState, hideToast, load, openCapture, useNow, useStore } from '@/lib/store';
import { syncNow } from '@/lib/sync';
import { Capture } from './capture';
import { Setup } from './setup';
import { closeTopSheet } from './ui';

const TABS = [['/', 'Today', Sun], ['/attendance', 'Attendance', Percent], ['/plan', 'Plan', CalendarDays], ['/ideas', 'Ideas', Lightbulb]] as const;
const quiet = () => {}; // background sync and widgets retry on the next change

export function Shell({ children }: { children: ReactNode }) {
  const loaded = useStore((s) => s.loaded), ready = useStore((s) => s.data.settings.ready);
  const data = useStore((s) => s.data), theme = useStore((s) => s.prefs.theme);
  const toast = useStore((s) => s.toast), capture = useStore((s) => s.capture);
  const path = usePathname().replace(/\/$/, '') || '/', router = useRouter(), { today } = useNow();

  useEffect(() => {
    load();
    const q = new URLSearchParams(location.search);
    const shared = [q.get('title'), q.get('text'), q.get('url')].filter(Boolean).join('\n');
    if (q.get('capture') || shared) { openCapture(shared); history.replaceState(null, '', location.pathname); }
    void connectApp({
      open: (page, text) => { if (page === 'idea') openCapture(text); else if (page === 'attendance') router.push('/attendance'); else router.push('/'); },
      back: () => {
        if (closeTopSheet()) return true;
        if (location.pathname.replace(/\/$/, '') !== '') { router.push('/'); return true; }
        return false;
      },
    });
    const key = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCapture(); } };
    const sync = () => { if (document.visibilityState === 'visible') void syncNow().catch(quiet); };
    sync();
    addEventListener('keydown', key); addEventListener('online', sync); document.addEventListener('visibilitychange', sync);
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production' && location.hostname !== 'localhost') void navigator.serviceWorker.register('/sw.js').catch(quiet);
    return () => { removeEventListener('keydown', key); removeEventListener('online', sync); document.removeEventListener('visibilitychange', sync); };
  }, [router]);

  useEffect(() => {
    const m = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      if (!getState().loaded) return;
      const dark = theme === 'dark' || (theme === 'system' && m.matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      void setStatusBar(dark);
    };
    apply();
    m.addEventListener('change', apply);
    return () => m.removeEventListener('change', apply);
  }, [theme, loaded]);

  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => {
      void updateWidgets(data).catch(quiet);
      void scheduleReminders(data).catch(quiet);
      void syncNow().catch(quiet);
    }, 1200);
    return () => clearTimeout(t);
  }, [data, loaded, today]);

  return (
    <>
      {!loaded ? null : !ready ? <Setup /> : (
        <div className="app">
          <nav className="nav" aria-label="Main">
            <span className="brand logo">{APP}</span>
            {TABS.map(([href, text, Icon]) => <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}><Icon size={22} aria-hidden />{text}</Link>)}
            <Link className="set" href="/settings" aria-current={path === '/settings' ? 'page' : undefined}><Settings size={22} aria-hidden />Settings</Link>
          </nav>
          {children}
          {path !== '/settings' && <button className="fab" onClick={() => openCapture()} aria-label="New idea"><Plus size={28} /></button>}
        </div>
      )}
      {loaded && ready && capture !== null && <Capture key={capture} prefill={capture} />}
      <div className="toast-wrap" role="status">
        {toast && <div className="toast" key={toast.id}><span>{toast.text}</span>{toast.undo && <button onClick={() => { toast.undo!(); hideToast(); }}>Undo</button>}</div>}
      </div>
    </>
  );
}
