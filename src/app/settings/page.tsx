'use client';
import { useEffect, useRef, useState } from 'react';
import { TermEnd } from '@/components/term-end';
import { Field, Seg } from '@/components/ui';
import { UpdateSettings } from '@/components/update';
import { APP } from '@/lib/brand';
import { merge, parseData } from '@/lib/model';
import { askNotifications, isApp, saveFile } from '@/lib/native';
import { ymd } from '@/lib/schedule';
import { commit, eraseAll, getState, legacyBackup, setPrefs, setSettings, toast, useData, useStore } from '@/lib/store';
import { account, cloud, syncNow } from '@/lib/sync';

export default function SettingsPage() {
  const { settings } = useData(), prefs = useStore((s) => s.prefs);
  const [min, setMin] = useState(String(settings.min));
  const [app, setApp] = useState(false), [legacy, setLegacy] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { setApp(isApp()); setLegacy(legacyBackup()); }, []);
  const minOk = Number(min) > 0 && Number(min) <= 100;

  async function restore(f?: File) {
    if (!f) return;
    let d = null;
    try { d = parseData(JSON.parse(await f.text())); } catch { /* not JSON */ }
    if (!d) return toast(`That isn’t a ${APP} backup.`);
    commit(merge(getState().data, d));
    toast('Backup restored');
  }

  return (
    <main className="narrow">
      <header className="head"><h1>Settings</h1></header>
      <div className="stack">
        <Field label="Your name"><input className="in" value={settings.name} onChange={(e) => setSettings({ name: e.target.value })} /></Field>
        <Field label="Minimum attendance (%)" hint={!minOk && <span className="bad">Enter a number from 1 to 100.</span>}>
          <input className="in" inputMode="decimal" value={min} onChange={(e) => { setMin(e.target.value); const n = Number(e.target.value); if (n > 0 && n <= 100) setSettings({ min: n }); }} />
        </Field>
        <TermEnd hint="Optional. Your timetable stops after it, and Attendance shows how many classes you can miss before then." />
        <div className="field"><span>Appearance</span><Seg label="Appearance" value={prefs.theme} onChange={(theme) => setPrefs({ theme })} options={[['system', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']]} /></div>
      </div>

      <section>
        <h2>Evening reminder</h2>
        {app ? (
          <div className="stack">
            <label className="row"><input className="check" type="checkbox" checked={settings.reminder} onChange={async (e) => {
              const on = e.target.checked;
              if (on && !(await askNotifications())) return toast(`Allow notifications for ${APP} in your phone’s settings.`);
              setSettings({ reminder: on });
            }} /><span>Remind me if classes are unmarked</span></label>
            {settings.reminder && <Field label="Time"><input className="in" type="time" value={settings.reminderTime} onChange={(e) => e.target.value && setSettings({ reminderTime: e.target.value })} /></Field>}
          </div>
        ) : <p className="soft">Reminders work in the Android app.</p>}
      </section>

      <Sync />

      <section>
        <h2>Photo reading</h2>
        <Field label="Gemini key" hint={<>Used to read timetable photos. <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Get a free key</a></>}>
          <input className="in" type="password" autoComplete="off" value={prefs.geminiKey} onChange={(e) => setPrefs({ geminiKey: e.target.value.trim() })} />
        </Field>
      </section>

      <UpdateSettings />

      <section>
        <h2>Your data</h2>
        <div className="row wrap">
          <button className="btn" onClick={() => void saveFile(`${APP.toLowerCase()}-${ymd(new Date())}.json`, JSON.stringify(getState().data)).catch(() => toast('Couldn’t save the backup.'))}>Save a backup</button>
          <button className="btn" onClick={() => file.current?.click()}>Restore a backup</button>
          {legacy && <button className="btn" onClick={() => void saveFile(`${APP.toLowerCase()}-old-version.json`, legacy).catch(() => toast('Couldn’t save the file.'))}>Save data from the old version</button>}
          <button className="btn danger" onClick={async () => {
            if (!confirm(`Erase everything in ${APP} on this device? This can’t be undone.`)) return;
            await cloud().then((c) => c?.auth.signOut({ scope: 'local' })).catch(() => {});
            eraseAll();
          }}>Erase everything</button>
        </div>
        <input ref={file} type="file" hidden accept="application/json,.json" onChange={(e) => { void restore(e.target.files?.[0]); e.target.value = ''; }} />
      </section>
    </main>
  );
}

function Sync() {
  const prefs = useStore((s) => s.prefs);
  const [user, setUser] = useState<string | null>(null);
  const [f, set] = useState({ url: prefs.sbUrl, key: prefs.sbKey, email: '', password: '' });
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  useEffect(() => { void account().then(setUser).catch(() => {}); }, []);

  const attempt = async (fn: () => Promise<string>) => {
    setBusy(true); setMsg('');
    try { setMsg(await fn()); } catch (e) { setMsg(e instanceof Error && e.message !== 'Failed to fetch' ? e.message : 'Couldn’t connect. Check the project URL and your internet.'); }
    setBusy(false);
  };
  const sign = (create: boolean) => attempt(async () => {
    setPrefs({ sbUrl: f.url.trim().replace(/\/+$/, ''), sbKey: f.key.trim() });
    const c = (await cloud())!, creds = { email: f.email.trim(), password: f.password };
    const { data, error } = create ? await c.auth.signUp(creds) : await c.auth.signInWithPassword(creds);
    if (error) throw error;
    if (!data.session) return 'Check your email to confirm the account, then sign in.';
    setUser(data.session.user.email ?? 'your account');
    await syncNow();
    return 'Everything is synced.';
  });
  const ok = f.url.trim().startsWith('https://') && f.key.trim() && f.email.includes('@') && f.password.length >= 6;

  return (
    <section>
      <h2>Phone and laptop sync</h2>
      {user ? (
        <div className="stack">
          <p>Signed in as {user}. Changes sync automatically.</p>
          <div className="row"><button className="btn" disabled={busy} onClick={() => attempt(async () => { await syncNow(); return 'Everything is synced.'; })}>{busy ? 'Syncing' : 'Sync now'}</button>
            <button className="btn" onClick={() => attempt(async () => { await (await cloud())?.auth.signOut({ scope: 'local' }); setUser(null); return 'Signed out. Your data is still on this device.'; })}>Sign out</button></div>
        </div>
      ) : (
        <details>
          <summary className="link" style={{ cursor: 'pointer', listStyle: 'none' }}>Set up sync</summary>
          <form className="stack" style={{ marginTop: 12 }} onSubmit={(e) => { e.preventDefault(); if (ok) void sign(false); }}>
            <p className="soft">Sync uses your own free Supabase project. The README has the steps.</p>
            <Field label="Project URL"><input className="in" type="url" placeholder="https://yourproject.supabase.co" value={f.url} onChange={(e) => set({ ...f, url: e.target.value })} /></Field>
            <Field label="Publishable (anon) key"><input className="in" autoComplete="off" value={f.key} onChange={(e) => set({ ...f, key: e.target.value })} /></Field>
            <Field label="Email"><input className="in" type="email" autoComplete="email" value={f.email} onChange={(e) => set({ ...f, email: e.target.value })} /></Field>
            <Field label="Password" hint="At least 6 characters."><input className="in" type="password" autoComplete="current-password" value={f.password} onChange={(e) => set({ ...f, password: e.target.value })} /></Field>
            <div className="row"><button type="button" className="btn" disabled={!ok || busy} onClick={() => void sign(true)}>Create account</button><button className="btn main grow" disabled={!ok || busy}>Sign in</button></div>
          </form>
        </details>
      )}
      {msg && <p className="note" role="status" style={{ marginTop: 12 }}>{msg}</p>}
    </section>
  );
}
