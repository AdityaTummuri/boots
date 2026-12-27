/** Everything the app stores. Records carry `at` (last edit, ms) so devices can be merged. */
export interface Rec { id: string; at: number; gone?: boolean }

export type Status = 'present' | 'absent' | 'cancelled';

export interface Subject extends Rec {
  name: string;
  code: string;
  /** Overrides the global minimum when set. */
  min: number | null;
  /** Classes counted before the app started tracking. */
  baseAttended: number;
  baseHeld: number;
}

/** A weekly class. `from` is inclusive and `until` exclusive, so edits never rewrite the past. */
export interface Slot extends Rec {
  subjectId: string;
  day: number;
  start: string;
  end: string;
  room: string;
  units: number;
  from: string;
  until: string | null;
}

/** What happened in one class on one date. Also holds one-off extra classes. */
export interface Mark extends Rec {
  subjectId: string;
  date: string;
  start: string;
  end: string;
  room: string;
  units: number;
  status: Status | null;
  extra: boolean;
  log: { at: number; status: Status | null }[];
}

export interface Task extends Rec {
  title: string;
  due: string | null;
  subjectId: string | null;
  done: boolean;
  created: number;
}

export interface Idea extends Rec { text: string; pinned: boolean; created: number }

/** A day off. id is the date. `name` is what the break is called, if it was given one. */
export interface Holiday extends Rec { name?: string }

export interface Settings {
  at: number;
  name: string;
  min: number;
  reminder: boolean;
  reminderTime: string;
  ready: boolean;
  /** Last day of classes this term. Timetable classes stop after it. */
  termEnd: string | null;
}

export interface Data {
  v: 3;
  settings: Settings;
  subjects: Record<string, Subject>;
  slots: Record<string, Slot>;
  marks: Record<string, Mark>;
  tasks: Record<string, Task>;
  ideas: Record<string, Idea>;
  holidays: Record<string, Holiday>;
}

export const COLLECTIONS = ['subjects', 'slots', 'marks', 'tasks', 'ideas', 'holidays'] as const;
export type Collection = (typeof COLLECTIONS)[number];

export const emptyData = (): Data => ({
  v: 3,
  settings: { at: 0, name: '', min: 80, reminder: false, reminderTime: '17:30', ready: false, termEnd: null },
  subjects: {}, slots: {}, marks: {}, tasks: {}, ideas: {}, holidays: {},
});

export const live = <T extends Rec>(col: Record<string, T>): T[] =>
  Object.values(col).filter((r) => !r.gone);

export const newId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** Newest edit of each record wins. Commutative, so devices converge in any sync order. */
export function merge(a: Data, b: Data): Data {
  const out: Data = { ...a, settings: b.settings.at > a.settings.at ? b.settings : a.settings };
  for (const c of COLLECTIONS) {
    const col: Record<string, Rec> = { ...a[c] };
    for (const [id, rec] of Object.entries(b[c]) as [string, Rec][]) {
      const mine = col[id];
      if (!mine || rec.at > mine.at || (rec.at === mine.at && JSON.stringify(rec) > JSON.stringify(mine))) col[id] = rec;
    }
    (out as unknown as Record<string, unknown>)[c] = col;
  }
  return out;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Validates data from a backup file or the cloud. Returns null if it isn't this app's data. */
export function parseData(raw: unknown): Data | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (r.v !== 3 || !r.settings || typeof r.settings !== 'object') return null;
  const out = emptyData();
  out.settings = { ...out.settings, ...(r.settings as Settings) };
  if (!(out.settings.min > 0 && out.settings.min <= 100)) out.settings.min = 80;
  if (typeof out.settings.termEnd !== 'string' || !DATE.test(out.settings.termEnd)) out.settings.termEnd = null;
  const need: Record<Collection, string[]> = {
    subjects: ['name'], slots: ['subjectId', 'start', 'end', 'from'], marks: ['subjectId', 'date', 'start', 'end'],
    tasks: ['title'], ideas: ['text'], holidays: [],
  };
  for (const c of COLLECTIONS) {
    const col = r[c];
    if (!col || typeof col !== 'object') return null;
    for (const [id, rec] of Object.entries(col as Record<string, Record<string, unknown>>)) {
      if (!rec || typeof rec !== 'object' || rec.id !== id || typeof rec.at !== 'number') continue;
      if (need[c].some((k) => typeof rec[k] !== 'string')) continue;
      if (c === 'holidays' && !DATE.test(id)) continue;
      (out[c] as Record<string, unknown>)[id] = rec;
    }
  }
  return out;
}
