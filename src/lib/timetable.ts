import { Data, live, newId, Slot, Subject } from './model';
import { addDays, sessionsOn } from './schedule';
import type { DraftSlot } from './import';

const norm = (s: string) => s.toLowerCase().replace(/&/g, 'and').replace(/[^\p{L}\p{N}]/gu, '');

/** A timetable change starts today, or tomorrow if today's classes are already marked. */
export const changeDate = (data: Data, today: string) =>
  sessionsOn(data, today).some((s) => s.status && !s.extra) ? addDays(today, 1) : today;

/** Ends a weekly class from `from` on, keeping its past. The edit is stamped after the slot's last one, so it wins a sync even if another device's clock runs ahead. */
export function endSlot(s: Slot, from: string, now: number): Slot {
  const at = Math.max(now, s.at + 1);
  return s.from >= from ? { ...s, at, gone: true } : { ...s, at, until: from };
}

/** Replaces the weekly timetable. Past attendance, and classes that didn't change, are left alone. */
export function applyTimetable(data: Data, drafts: DraftSlot[], today: string, countPeriods: boolean): Data {
  const at = Date.now(), from = changeDate(data, today);
  const subjects = { ...data.subjects }, slots = { ...data.slots };
  const find = (d: DraftSlot): Subject => {
    const hit = live(subjects).find((s) => norm(s.name) === norm(d.subject) && norm(s.name)) ??
      live(subjects).find((s) => s.code && d.code && norm(s.code) === norm(d.code) && /lab/i.test(s.name) === /lab/i.test(d.subject));
    if (hit) return hit;
    const s: Subject = { id: newId(), at, name: d.subject, code: d.code, min: null, baseAttended: 0, baseHeld: 0 };
    return (subjects[s.id] = s);
  };
  const keep = new Set<string>();
  const current = live(slots).filter((s) => !s.until || s.until > from);
  for (const d of drafts) {
    const subject = find(d), units = countPeriods ? d.periods : 1;
    const same = current.find((s) => !keep.has(s.id) && !s.until && s.subjectId === subject.id && s.day === d.day &&
      s.start === d.start && s.end === d.end && s.room === d.room && s.units === units);
    if (same) { keep.add(same.id); continue; }
    const id = newId();
    keep.add(id);
    slots[id] = { id, at, subjectId: subject.id, day: d.day, start: d.start, end: d.end, room: d.room, units, from, until: null };
  }
  for (const s of current) if (!keep.has(s.id)) slots[s.id] = endSlot(s, from, at);
  return { ...data, subjects, slots };
}
