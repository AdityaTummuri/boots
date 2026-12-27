'use client';
import { useEffect, useState } from 'react';
import { APP } from '@/lib/brand';
import { appVersion, checkUpdate, openUpdate, Update } from '@/lib/native';
import { toast } from '@/lib/store';

const start = (u: Update) => {
  void openUpdate(u).catch(() => toast('Couldn’t open the download.'));
  toast('Open the download when it finishes, then tap Update.');
};

/** A note on Today when a newer version is out. */
export function UpdateBanner() {
  const [u, setU] = useState<Update | null>(null);
  useEffect(() => { void checkUpdate().then(setU).catch(() => {}); }, []);
  if (!u) return null;
  return (
    <button className="item note" style={{ marginBottom: 16 }} onClick={() => start(u)}>
      <span className="grow">{APP} <b>{u.latest}</b> is available</span><span className="link">Update</span>
    </button>
  );
}

/** Version and update check in Settings. */
export function UpdateSettings() {
  const [version, setVersion] = useState<string | null>(null);
  const [u, setU] = useState<Update | null>(null);
  const [state, setState] = useState<'idle' | 'checking' | 'latest' | 'failed'>('idle');
  useEffect(() => {
    void appVersion().then(setVersion);
    void checkUpdate().then(setU).catch(() => {});
  }, []);
  if (!version) return null;
  return (
    <section>
      <h2>Updates</h2>
      <p>You have {APP} {version}.{u && <> Version <b>{u.latest}</b> is available.</>}</p>
      <div className="row wrap" style={{ marginTop: 12 }}>
        {u ? <button className="btn main" onClick={() => start(u)}>Update to {u.latest}</button> : (
          <button className="btn" disabled={state === 'checking'} onClick={async () => {
            setState('checking');
            try { const r = await checkUpdate(true); setU(r); setState(r ? 'idle' : 'latest'); } catch { setState('failed'); }
          }}>{state === 'checking' ? 'Checking' : 'Check for updates'}</button>
        )}
        {state === 'latest' && <span className="soft">You have the latest version.</span>}
        {state === 'failed' && <span className="bad">Couldn’t check. Are you online?</span>}
      </div>
    </section>
  );
}
