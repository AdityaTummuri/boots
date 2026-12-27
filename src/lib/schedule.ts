import { Data, live, Mark, Slot, Status, Subject } from './model';

// ---------- dates (local calendar days as YYYY-MM-DD) ----------
const p2 = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const hm = (d: Date) => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
export const toDate = (date: string, time = '12:00') => {
  const [y, m, d] = date.split('-').map(Number);
  const [h, min] = time.split(':').map(Number);
  return new Date(y, m - 1, d, h, min);
};
export const addDays = (date: string, n: number) => {
  const d = toDate(date);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
export const dayOf = (date: string) => toDate(date).getDay();
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const fmtTime = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${p2(m)} ${h < 12 ? 'am' : 'pm'}`;
};
export const fmtDate = (date: string, today: string) => {
  if (date === today) return 'Today';
  if (date === addDays(today, 1)) return 'Tomorrow';
  if (date === addDays(today, -1)) return 'Yesterday';
  const sameYear = date.slice(0, 4) === today.slice(0, 4);
  return toDate(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) });
};

/** For the middle of a sentence: “today”, but still “Mon 14 Dec”. */
export const midDate = (date: string, today: string) => fmtDate(date, today).replace(/^(Today|Tomorrow|Yesterday)$/, (x) => x.toLowerCase());

// ---------- classes ----------
export interface Session {
  id: string; subjectId: string; subject: Subject; date: string; start: string; end: string;
  room: string; units: number; status: Status | null; extra: boolean;
}

const activeOn = (s: Slot, date: string) =>
  s.day === dayOf(date) && s.from <= date && (!s.until || date < s.until);

export const isOff = (data: Data, date: string) => !!data.holidays[date] && !data.holidays[date].gone;

/** True once the last day of classes has passed. */
export const termOver = (data: Data, date: string) => !!data.settings.termEnd && date > data.settings.termEnd;

/** Recorded classes grouped by date. Build it once before looking at many days: scanning every mark for each day is what made long ranges slow. */
export type MarksByDate = Map<string, Mark[]>;
export function marksByDate(data: Data): MarksByDate {
  const out: MarksByDate = new Map();
  for (const m of Object.values(data.marks)) {
    const day = out.get(m.date);
    if (day) day.push(m); else out.set(m.date, [m]);
  }
  return out;
}

/** Classes on a date, worked out from the timetable plus whatever has been recorded. Pass `marks` when asking about many days. */
export function sessionsOn(data: Data, date: string, marks?: MarksByDate): Session[] {
  const out = new Map<string, Session>();
  // The timetable is silent on days off and after the term ends. Recorded classes still show.
  const off = isOff(data, date) || termOver(data, date);
  const add = (x: Slot | Mark, id: string, m?: Mark) => {
    const subject = data.subjects[x.subjectId];
    if (!subject || subject.gone) return;
    out.set(id, {
      id, subjectId: x.subjectId, subject, date, start: x.start, end: x.end, room: x.room,
      units: x.units, status: m?.status ?? null, extra: m?.extra ?? false,
    });
  };
  if (!off) for (const s of live(data.slots)) if (activeOn(s, date)) add(s, `${date}|${s.id}`);
  for (const m of marks ? marks.get(date) ?? [] : Object.values(data.marks)) {
    if (m.date !== date || m.gone) continue;
    // An unmarked regular class only exists while its timetable slot does.
    if (m.status || m.extra) add(m, m.id, m);
  }
  return [...out.values()].sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
}

/** Earlier classes that were never marked, newest day first. */
export function unmarkedBefore(data: Data, today: string): Session[] {
  let first = today;
  for (const s of live(data.slots)) if (s.from < first) first = s.from;
  for (const m of live(data.marks)) if (m.extra && !m.status && m.date < first) first = m.date;
  const floor = addDays(today, -200);
  if (first < floor) first = floor;
  const out: Session[] = [], marks = marksByDate(data);
  for (let d = addDays(today, -1); d >= first; d = addDays(d, -1))
    out.push(...sessionsOn(data, d, marks).filter((s) => !s.status));
  return out;
}

/** The class happening now, or the next one within two weeks. */
export function nextClass(data: Data, now: Date): Session | null {
  const today = ymd(now), time = hm(now), marks = marksByDate(data);
  for (let i = 0; i < 14; i++) {
    const d = addDays(today, i);
    const hit = sessionsOn(data, d, marks).find((s) => s.status !== 'cancelled' && (i > 0 || s.end > time));
    if (hit) return hit;
  }
  return null;
}

// ---------- attendance ----------
export interface Tally { attended: number; held: number }
export interface Stats extends Tally {
  pct: number | null; min: number;
  /** Classes in a row that can be missed while staying at or above the minimum. */
  canMiss: number;
  /** Classes in a row needed to reach the minimum. Infinity if it can't be reached. */
  mustAttend: number;
  state: 'none' | 'low' | 'edge' | 'safe';
}

const EPS = 1e-9;

export function statsFor({ attended, held }: Tally, min: number): Stats {
  if (held <= 0) return { attended, held, min, pct: null, canMiss: 0, mustAttend: 0, state: 'none' };
  const pct = (attended / held) * 100;
  if (attended * 100 + EPS >= min * held) {
    const canMiss = Math.max(0, Math.floor((attended * 100) / min - held + EPS));
    return { attended, held, min, pct, canMiss, mustAttend: 0, state: canMiss > 0 ? 'safe' : 'edge' };
  }
  const mustAttend = min >= 100 ? Infinity : Math.ceil((min * held - attended * 100) / (100 - min) - EPS);
  return { attended, held, min, pct, canMiss: 0, mustAttend, state: 'low' };
}

/** Shown percentage. Rounds down, so 79.96% never reads as a passing 80.0%. */
export const fmtPct = (n: number | null) => (n === null ? '–' : `${(Math.floor(n * 10 + EPS) / 10).toFixed(1)}%`);

export function tally(data: Data, subject: Subject): Tally {
  let attended = subject.baseAttended, held = subject.baseHeld;
  for (const m of Object.values(data.marks)) {
    if (m.gone || m.subjectId !== subject.id) continue;
    if (m.status === 'present') { attended += m.units; held += m.units; }
    else if (m.status === 'absent') held += m.units;
  }
  return { attended, held };
}

export const minFor = (data: Data, s: Subject) => s.min ?? data.settings.min;
export const subjectStats = (data: Data, s: Subject) => statsFor(tally(data, s), minFor(data, s));

/** The subject's attendance if this one class is missed. Null before anything has been held. */
export function ifMissed(data: Data, s: Session): Stats | null {
  const t = tally(data, s.subject);
  return t.held > 0 ? statsFor({ attended: t.attended, held: t.held + s.units }, minFor(data, s.subject)) : null;
}

// ---------- the rest of the term ----------
/** Unmarked classes from today to the last day of term, per subject. Null when no last day is set. */
export function leftThisTerm(data: Data, today: string): Record<string, number> | null {
  const end = data.settings.termEnd;
  if (!end) return null;
  const out: Record<string, number> = {}, marks = marksByDate(data);
  const last = end > addDays(today, 366) ? addDays(today, 366) : end;
  for (let d = today; d <= last; d = addDays(d, 1))
    for (const s of sessionsOn(data, d, marks)) if (!s.status) out[s.subjectId] = (out[s.subjectId] ?? 0) + s.units;
  return out;
}

export interface Forecast {
  /** Classes still to come this term. */
  left: number;
  /** How many of them can be missed, in any order, and still finish at or above the minimum. */
  canMiss: number;
  /** How many of them must be attended to finish there. Infinity if all of them isn't enough. */
  mustAttend: number;
  /** The final percentage if every one of them is attended. */
  best: number | null;
}

/** Where a subject can end the term, given how many classes are left. */
export function forecast({ attended, held }: Tally, left: number, min: number): Forecast {
  const total = held + left;
  if (total <= 0) return { left, canMiss: 0, mustAttend: 0, best: null };
  const best = ((attended + left) / total) * 100;
  // Missing x of them is fine while (attended + left - x) * 100 >= min * total.
  const spare = Math.floor(((attended + left) * 100 - min * total) / 100 + EPS);
  if (spare < 0) return { left, canMiss: 0, mustAttend: Infinity, best };
  const canMiss = Math.min(left, spare);
  return { left, canMiss, mustAttend: left - canMiss, best };
}

// ---------- days off ----------
export interface DaysOff { from: string; to: string; name: string; dates: string[] }

/** Days off as unbroken runs that share a name, earliest first. */
export function daysOff(data: Data): DaysOff[] {
  const out: DaysOff[] = [];
  for (const h of live(data.holidays).sort((a, b) => a.id.localeCompare(b.id))) {
    const last = out[out.length - 1], name = h.name ?? '';
    if (last && addDays(last.to, 1) === h.id && last.name === name) { last.to = h.id; last.dates.push(h.id); }
    else out.push({ from: h.id, to: h.id, name, dates: [h.id] });
  }
  return out;
}

/** Classes between two dates: `open` ones a day off would remove, and `marked` ones that stay. */
export function classesBetween(data: Data, from: string, to: string) {
  let open = 0, marked = 0;
  const marks = marksByDate(data);
  for (let d = from, i = 0; d <= to && i < 366; d = addDays(d, 1), i++)
    for (const s of sessionsOn(data, d, marks)) { if (s.status) marked++; else if (!s.extra) open++; }
  return { open, marked };
}

export function overall(data: Data): Stats {
  const t = live(data.subjects).map((s) => tally(data, s))
    .reduce((a, b) => ({ attended: a.attended + b.attended, held: a.held + b.held }), { attended: 0, held: 0 });
  return statsFor(t, data.settings.min);
}

/**
 * Attendance if every class from `from` to `to` is missed, and every unmarked
 * class from today until `from` is attended.
 */
export function project(data: Data, from: string, to: string, today: string) {
  const start = from < today ? today : from;
  const extra: Record<string, Tally & { missed: number }> = {};
  const end = to > addDays(today, 180) ? addDays(today, 180) : to, marks = marksByDate(data);
  for (let d = today; d <= end; d = addDays(d, 1)) {
    for (const s of sessionsOn(data, d, marks)) {
      if (s.status) continue;
      const t = (extra[s.subjectId] ??= { attended: 0, held: 0, missed: 0 });
      t.held += s.units;
      if (d < start) t.attended += s.units;
      else t.missed += s.units;
    }
  }
  return live(data.subjects)
    .filter((s) => extra[s.id]?.missed)
    .map((s) => {
      const t = tally(data, s), x = extra[s.id], min = minFor(data, s);
      return {
        subject: s, missed: x.missed, before: statsFor(t, min),
        after: statsFor({ attended: t.attended + x.attended, held: t.held + x.held }, min),
      };
    })
    .sort((a, b) => (a.after.pct ?? 0) - a.after.min - ((b.after.pct ?? 0) - b.after.min));
}
