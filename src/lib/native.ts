'use client';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Data, live } from './model';
import { addDays, fmtPct, fmtTime, marksByDate, overall, sessionsOn, toDate, ymd } from './schedule';

export const isApp = () => Capacitor.isNativePlatform();

interface WidgetPlugin { update(o: { json: string }): Promise<void>; setDark(o: { dark: boolean }): Promise<void>; open(o: { url: string }): Promise<void> }
const Widgets = registerPlugin<WidgetPlugin>('BootsWidgets');

/** Gives the home-screen widgets two weeks of classes, so they stay right while the app is closed. */
export async function updateWidgets(data: Data) {
  if (!isApp()) return;
  const today = ymd(new Date()), classes = [], marks = marksByDate(data);
  for (let i = 0; i < 14; i++)
    for (const s of sessionsOn(data, addDays(today, i), marks))
      if (s.status !== 'cancelled')
        classes.push({
          name: s.subject.name, room: s.room, time: `${fmtTime(s.start)} – ${fmtTime(s.end)}`,
          start: toDate(s.date, s.start).getTime(), end: toDate(s.date, s.end).getTime(),
        });
  const o = overall(data);
  const note = o.state === 'none' ? 'No classes marked yet'
    : o.state === 'low' ? (o.mustAttend === Infinity ? `Below ${o.min}%` : `Attend next ${o.mustAttend}`)
    : o.canMiss ? `Can miss ${o.canMiss}` : 'Can’t miss any';
  await Widgets.update({ json: JSON.stringify({ classes, pct: fmtPct(o.pct), note, low: o.state === 'low' }) });
}

/** One reminder per day with unmarked classes, for the next two weeks. */
export async function scheduleReminders(data: Data) {
  if (!isApp()) return;
  const { LocalNotifications: N } = await import('@capacitor/local-notifications');
  const ids = Array.from({ length: 14 }, (_, i) => ({ id: i + 1 }));
  await N.cancel({ notifications: ids });
  if (!data.settings.reminder || (await N.checkPermissions()).display !== 'granted') return;
  const today = ymd(new Date()), marks = marksByDate(data);
  const notifications = ids.flatMap(({ id }) => {
    const date = addDays(today, id - 1), at = toDate(date, data.settings.reminderTime);
    const n = sessionsOn(data, date, marks).filter((s) => !s.status).length;
    return n && at.getTime() > Date.now()
      ? [{ id, title: 'Mark today’s attendance', body: `${n} ${n === 1 ? 'class' : 'classes'} to mark`, schedule: { at, allowWhileIdle: true } }] : [];
  });
  if (notifications.length) await N.schedule({ notifications });
}

export async function askNotifications(): Promise<boolean> {
  if (!isApp()) return false;
  const { LocalNotifications: N } = await import('@capacitor/local-notifications');
  return (await N.requestPermissions()).display === 'granted';
}

export async function saveFile(name: string, text: string) {
  if (isApp()) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
    const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: name, files: [uri] }).catch(() => {}); // closing the share sheet isn't an error
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Back button, and links from widgets and the Android share menu (boots://idea?text=…, the scheme from the app's first name). */
export async function connectApp(on: { open: (path: string, text: string) => void; back: () => boolean }) {
  if (!isApp()) return;
  const { App } = await import('@capacitor/app');
  let last = '';
  const handle = (url?: string) => {
    if (!url?.startsWith('boots://') || url === last) return;
    last = url;
    setTimeout(() => { last = ''; }, 1500); // a cold start can report the same link twice
    const u = new URL(url.replace('boots://', 'https://boots/'));
    on.open(u.pathname.slice(1), u.searchParams.get('text') ?? '');
  };
  await App.addListener('appUrlOpen', (e) => handle(e.url));
  await App.addListener('backButton', () => { if (!on.back()) void App.minimizeApp(); });
  handle((await App.getLaunchUrl())?.url);
}

export async function setStatusBar(dark: boolean) {
  if (!isApp()) return;
  await Widgets.setDark({ dark }).catch(() => {});
}

export const hasClasses = (d: Data) => live(d.slots).some((s) => !s.until);

// ---------- updates ----------
export interface Update { current: string; latest: string; apk: string }
// The repository kept its name when the app was renamed, so installed copies still find their updates.
const RELEASES = 'https://api.github.com/repos/AdityaTummuri/boots/releases/latest';
const UPDATE_KEY = 'boots.update';

/** 1.10.0 is newer than 1.9.2. */
export function newer(a: string, b: string) {
  const x = a.replace(/^v/, '').split('.').map(Number), y = b.replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}

let pending: Promise<Update | null> | null = null;

/** Asks GitHub for the latest release, at most twice a day unless `force`. Null when up to date. */
export function checkUpdate(force = false): Promise<Update | null> {
  if (!isApp()) return Promise.resolve(null);
  if (pending && !force) return pending;
  return (pending = (async () => {
    const { App } = await import('@capacitor/app');
    const current = (await App.getInfo()).version;
    let saved: { at: number; latest: string; apk: string } | null = null;
    try { saved = JSON.parse(localStorage.getItem(UPDATE_KEY) ?? 'null'); } catch { /* check again */ }
    if (force || !saved || Date.now() - saved.at > 12 * 3600_000) {
      const res = await fetch(RELEASES, { headers: { accept: 'application/vnd.github+json' } });
      if (!res.ok) throw new Error('Couldn’t reach GitHub.');
      const r = await res.json();
      const apk = (r.assets ?? []).find((a: { name: string }) => a.name.endsWith('.apk'))?.browser_download_url;
      if (!apk) return null;
      saved = { at: Date.now(), latest: String(r.tag_name).replace(/^v/, ''), apk };
      localStorage.setItem(UPDATE_KEY, JSON.stringify(saved));
    }
    return newer(saved.latest, current) ? { current, latest: saved.latest, apk: saved.apk } : null;
  })().catch((e) => { pending = null; throw e; }));
}

export async function appVersion() {
  if (!isApp()) return null;
  const { App } = await import('@capacitor/app');
  return (await App.getInfo()).version;
}

/** Downloads the new APK in the phone's browser; tapping the download installs it. */
export const openUpdate = (u: Update) => Widgets.open({ url: u.apk });
