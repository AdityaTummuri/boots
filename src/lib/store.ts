'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Collection, Data, emptyData, Idea, live, merge, newId, parseData, Rec, Settings, Status, Task } from './model';
import { addDays, hm, Session, ymd } from './schedule';

// Storage keys keep the app's first name, so a renamed app still finds its data. See brand.ts.
const KEY = 'boots.v3', PREFS = 'boots.prefs', LEGACY = 'boots.legacy';

/** Kept on this device only: never synced, never put in a backup. */
export interface Prefs { theme: 'light' | 'dark' | 'system'; geminiKey: string; sbUrl: string; sbKey: string }
const defaultPrefs: Prefs = {
  theme: 'system', geminiKey: '',
  sbUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '', sbKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
};

interface Toast { id: number; text: string; undo?: () => void }
interface State { loaded: boolean; data: Data; prefs: Prefs; toast: Toast | null; capture: string | null }

const initial: State = { loaded: false, data: emptyData(), prefs: defaultPrefs, toast: null, capture: null };
let state = initial;
const subs = new Set<() => void>();
const set = (patch: Partial<State>) => { state = { ...state, ...patch }; subs.forEach((f) => f()); };
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

export function useStore<T>(pick: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => pick(state), () => pick(initial));
}
export const useData = () => useStore((s) => s.data);
export const getState = () => state;

/** The current time, refreshed every 20 seconds and when the app is reopened. */
export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const t = setInterval(tick, 20_000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick); };
  }, []);
  return { now, today: ymd(now), time: hm(now) };
}

// ---------- loading and saving ----------
function read<T>(key: string): T | null {
  try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : null; } catch { return null; }
}

export function load() {
  if (state.loaded) return;
  let data = parseData(read(KEY));
  const prefs = { ...defaultPrefs, ...(read<Partial<Prefs>>(PREFS) ?? {}) };
  if (!data) {
    // Never overwrite data we couldn't understand.
    const raw = localStorage.getItem(KEY);
    if (raw) localStorage.setItem(`${KEY}.unreadable`, raw);
    data = fromOldVersion(prefs);
  }
  set({ loaded: true, data, prefs });
  addEventListener('storage', (e) => {
    if (e.key !== KEY || !e.newValue) return;
    const other = parseData(read(KEY));
    if (other) set({ data: merge(state.data, other) });
  });
}

export function commit(data: Data) {
  set({ data });
  try { localStorage.setItem(KEY, JSON.stringify(data)); }
  catch { toast('Couldn’t save. This device is out of storage.'); }
}

/** The old app shipped sample attendance and mixed up class IDs, so only ideas and tasks carry over. */
function fromOldVersion(prefs: Prefs): Data {
  const data = emptyData(), P = 'companion_data_v1_', old: Record<string, unknown> = {};
  for (const k of ['profile', 'subjects', 'tt_version', 'tt_entries', 'occurrences', 'tasks', 'ideas', 'audit_logs']) {
    const v = read<unknown>(P + k);
    if (v) old[k] = v;
  }
  const key = read<{ provider?: string; apiKey?: string }>('boots_byok_config');
  if (key?.provider === 'GEMINI' && key.apiKey) prefs.geminiKey = key.apiKey;
  if (!Object.keys(old).length) return data;
  try {
    localStorage.setItem(LEGACY, JSON.stringify(old));
    const mine = /^(idea|tsk)-\d{13}/; // ids the app made, as opposed to its samples
    for (const i of (old.ideas ?? []) as { id: string; title?: string; content: string; is_pinned: boolean; is_archived: boolean; created_at: string }[])
      if (mine.test(i.id) && !i.is_archived)
        data.ideas[i.id] = { id: i.id, at: 1, text: [i.title, i.content].filter(Boolean).join('\n'), pinned: !!i.is_pinned, created: Date.parse(i.created_at) || Date.now() };
    for (const t of (old.tasks ?? []) as { id: string; title: string; due_at?: string; status: string; created_at: string }[])
      if (mine.test(t.id))
        data.tasks[t.id] = { id: t.id, at: 1, title: t.title, due: t.due_at ? ymd(new Date(t.due_at)) : null, subjectId: null, done: t.status === 'COMPLETED', created: Date.parse(t.created_at) || Date.now() };
  } catch { /* the raw copy in LEGACY is still there */ }
  return data;
}

export const legacyBackup = () => { try { return localStorage.getItem(LEGACY); } catch { return null; } };

// ---------- edits ----------
const stamp = (prev?: Rec) => Math.max(Date.now(), (prev?.at ?? 0) + 1);

export function put<C extends Collection>(c: C, rec: Omit<Data[C][string], 'at'>) {
  const col = state.data[c] as Record<string, Rec>;
  commit({ ...state.data, [c]: { ...col, [rec.id]: { ...rec, gone: false, at: stamp(col[rec.id]) } } });
}

export function remove(c: Collection, id: string) {
  const rec = (state.data[c] as Record<string, Rec>)[id];
  if (rec) commit({ ...state.data, [c]: { ...state.data[c], [id]: { ...rec, gone: true, at: stamp(rec) } } });
}

export const setSettings = (p: Partial<Settings>) =>
  commit({ ...state.data, settings: { ...state.data.settings, ...p, at: Math.max(Date.now(), state.data.settings.at + 1) } });

export function setPrefs(p: Partial<Prefs>) {
  const prefs = { ...state.prefs, ...p };
  set({ prefs });
  try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch { /* prefs are optional */ }
}

export function markMany(sessions: Session[], status: Status | null) {
  const marks = { ...state.data.marks };
  for (const s of sessions) {
    const prev = marks[s.id], at = stamp(prev);
    marks[s.id] = {
      id: s.id, at, subjectId: s.subjectId, date: s.date, start: s.start, end: s.end, room: s.room,
      units: s.units, extra: s.extra, status, log: [...(prev?.log ?? []), { at, status }].slice(-20),
    };
  }
  commit({ ...state.data, marks });
}
export const mark = (s: Session, status: Status | null) => markMany([s], status);

export function addExtra(x: { subjectId: string; date: string; start: string; end: string; room: string }) {
  put('marks', { id: `${x.date}|x${newId()}`, ...x, units: 1, status: null, extra: true, log: [] });
}

export const addIdea = (text: string) => put('ideas', { id: newId(), text: text.trim(), pinned: false, created: Date.now() } as Idea);
export const addTask = (t: Pick<Task, 'title' | 'due' | 'subjectId'>) => put('tasks', { id: newId(), ...t, done: false, created: Date.now() } as Task);

export function removeSubject(id: string) {
  const d = state.data, slots = { ...d.slots };
  for (const s of live(slots)) if (s.subjectId === id) slots[s.id] = { ...s, at: stamp(s), gone: true };
  commit({ ...d, slots, subjects: { ...d.subjects, [id]: { ...d.subjects[id], at: stamp(d.subjects[id]), gone: true } } });
}

/** The longest break that can be added at once. */
export const MAX_DAYS_OFF = 120;

/** Marks every day from `from` to `to` as a day off, in one save. Returns the undo, which puts each day back as it was. */
export function addDaysOff(from: string, to: string, name: string): () => void {
  const before = state.data.holidays, holidays = { ...before }, dates: string[] = [];
  for (let d = from; d <= to && dates.length < MAX_DAYS_OFF; d = addDays(d, 1)) {
    holidays[d] = { id: d, at: stamp(before[d]), ...(name.trim() ? { name: name.trim() } : {}) };
    dates.push(d);
  }
  commit({ ...state.data, holidays });
  return () => {
    const now = { ...state.data.holidays };
    for (const d of dates) now[d] = before[d] && !before[d].gone ? { ...before[d], at: stamp(now[d]) } : { ...now[d], at: stamp(now[d]), gone: true };
    commit({ ...state.data, holidays: now });
  };
}

export function removeDaysOff(dates: string[]) {
  const holidays = { ...state.data.holidays };
  for (const d of dates) if (holidays[d]) holidays[d] = { ...holidays[d], at: stamp(holidays[d]), gone: true };
  commit({ ...state.data, holidays });
}

export function eraseAll() {
  try { [KEY, LEGACY, `${KEY}.unreadable`].forEach((k) => localStorage.removeItem(k)); } catch { /* nothing stored */ }
  for (const k of Object.keys(localStorage)) if (k.startsWith('companion_data_v1_')) localStorage.removeItem(k);
  set({ data: emptyData() });
}

// ---------- shared UI ----------
let timer: ReturnType<typeof setTimeout>;
export function toast(text: string, undo?: () => void) {
  clearTimeout(timer);
  set({ toast: { id: Date.now(), text, undo } });
  timer = setTimeout(() => set({ toast: null }), undo ? 6000 : 3200);
}
export const hideToast = () => { clearTimeout(timer); set({ toast: null }); };
export const openCapture = (text = '') => set({ capture: text });
export const closeCapture = () => set({ capture: null });

export function removeWithUndo(c: Collection, id: string, text: string) {
  const rec = (state.data[c] as Record<string, Rec>)[id];
  remove(c, id);
  toast(text, () => put(c, rec as never));
}
