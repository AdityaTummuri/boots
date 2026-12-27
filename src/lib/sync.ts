'use client';
import type { SupabaseClient } from '@supabase/supabase-js';
import { APP } from './brand';
import { merge, parseData } from './model';
import { commit, getState } from './store';

let client: SupabaseClient | null = null, made = '';

export async function cloud(): Promise<SupabaseClient | null> {
  const { sbUrl, sbKey } = getState().prefs;
  if (!sbUrl || !sbKey) return null;
  if (!client || made !== sbUrl + sbKey) {
    const { createClient } = await import('@supabase/supabase-js');
    client = createClient(sbUrl, sbKey, { auth: { detectSessionInUrl: false } });
    made = sbUrl + sbKey;
  }
  return client;
}

export async function account(): Promise<string | null> {
  const c = await cloud();
  return c ? (await c.auth.getSession()).data.session?.user.email ?? null : null;
}

let running: Promise<void> | null = null, again = false;

/** Pulls the cloud copy, merges it with this device, and pushes the result. */
export function syncNow(): Promise<void> {
  if (running) { again = true; return running; }
  running = run().finally(() => { running = null; if (again) { again = false; void syncNow().catch(() => {}); } });
  return running;
}

async function run() {
  const c = await cloud();
  if (!c) return;
  const user = (await c.auth.getSession()).data.session?.user;
  if (!user) return;
  const { data: row, error } = await c.from('boots_data').select('data').eq('user_id', user.id).maybeSingle();
  if (error) throw new Error(error.message);
  const remote = row ? parseData(row.data) : null;
  if (row && !remote) throw new Error(`The cloud copy isn’t readable by this version of ${APP}.`);
  if (remote) {
    const merged = merge(getState().data, remote);
    if (!same(merged, getState().data)) commit(merged);
  }
  const local = getState().data;
  if (!remote || !same(local, remote)) {
    const { error: e } = await c.from('boots_data').upsert({ user_id: user.id, data: local, updated_at: new Date().toISOString() });
    if (e) throw new Error(e.message);
  }
}

/** Key order differs after a round trip through Postgres, so compare sorted. */
function same(a: unknown, b: unknown) { return stable(a) === stable(b); }
function stable(v: unknown): string {
  return JSON.stringify(v, (_, x) => x && typeof x === 'object' && !Array.isArray(x)
    ? Object.fromEntries(Object.entries(x).sort(([p], [q]) => (p < q ? -1 : 1))) : x);
}
