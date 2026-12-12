import { describe, expect, it } from 'vitest';
import { Data, emptyData, merge, parseData } from '@/lib/model';
import { fmtPct, nextClass, project, sessionsOn, statsFor, subjectStats, toDate, unmarkedBefore } from '@/lib/schedule';
import { normalize, parseText, parseTime } from '@/lib/import';
import { applyTimetable } from '@/lib/timetable';
import { newer } from '@/lib/native';

// 2026-12-07 is a Monday.
function base(): Data {
  const d = emptyData();
  d.subjects.m = { id: 'm', at: 1, name: 'Maths', code: 'MA1', min: null, baseAttended: 0, baseHeld: 0 };
  d.slots.s = { id: 's', at: 1, subjectId: 'm', day: 1, start: '09:00', end: '10:00', room: '204', units: 1, from: '2026-11-23', until: null };
  return d;
}
const markIt = (d: Data, date: string, status: 'present' | 'absent' | 'cancelled', units = 1) => {
  d.marks[`${date}|s`] = { id: `${date}|s`, at: 2, subjectId: 'm', date, start: '09:00', end: '10:00', room: '204', units, status, extra: false, log: [] };
};

describe('attendance math', () => {
  it('matches brute force for every small case', () => {
    for (const min of [1, 60, 66.5, 75, 80, 85, 99, 100])
      for (let held = 1; held <= 40; held++)
        for (let a = 0; a <= held; a++) {
          const s = statsFor({ attended: a, held }, min);
          const ok = (x: number, h: number) => x * 100 >= min * h - 1e-9;
          if (ok(a, held)) {
            expect(ok(a, held + s.canMiss)).toBe(true);
            expect(ok(a, held + s.canMiss + 1)).toBe(false);
          } else if (s.mustAttend === Infinity) expect(min).toBe(100);
          else {
            expect(ok(a + s.mustAttend, held + s.mustAttend)).toBe(true);
            expect(ok(a + s.mustAttend - 1, held + s.mustAttend - 1)).toBe(false);
          }
        }
  });
  it('handles no classes, and never rounds up to a pass', () => {
    expect(statsFor({ attended: 0, held: 0 }, 80).state).toBe('none');
    expect(fmtPct(79.96)).toBe('79.9%');
    expect(fmtPct(80)).toBe('80.0%');
  });
  it('ignores cancelled classes and counts units', () => {
    const d = base();
    markIt(d, '2026-11-23', 'present', 2); markIt(d, '2026-11-30', 'absent'); markIt(d, '2026-12-07', 'cancelled');
    expect(subjectStats(d, d.subjects.m)).toMatchObject({ attended: 2, held: 3 });
  });
});

describe('timetable', () => {
  it('only has classes on their own weekday', () => {
    expect(sessionsOn(base(), '2026-12-07')).toHaveLength(1);
    for (let i = 8; i <= 13; i++) expect(sessionsOn(base(), `2026-12-${String(i).padStart(2, '0')}`)).toHaveLength(0);
  });
  it('marking one day leaves other days alone', () => {
    const d = base(); markIt(d, '2026-12-07', 'absent');
    expect(sessionsOn(d, '2026-11-30')[0].status).toBeNull();
  });
  it('finds missed days, and skips days off', () => {
    const d = base();
    expect(unmarkedBefore(d, '2026-12-11').map((s) => s.date)).toEqual(['2026-12-07', '2026-11-30', '2026-11-23']);
    d.holidays['2026-11-30'] = { id: '2026-11-30', at: 1 };
    expect(unmarkedBefore(d, '2026-12-11')).toHaveLength(2);
  });
  it('finds the next class, including one in progress', () => {
    expect(nextClass(base(), toDate('2026-12-07', '09:30'))?.date).toBe('2026-12-07');
    expect(nextClass(base(), toDate('2026-12-07', '10:00'))?.date).toBe('2026-12-14');
    const d = base(); markIt(d, '2026-12-07', 'cancelled');
    expect(nextClass(d, toDate('2026-12-07', '08:00'))?.date).toBe('2026-12-14');
  });
  it('projects leave: attends until it starts, misses during it', () => {
    const d = base(); d.subjects.m.baseAttended = 8; d.subjects.m.baseHeld = 10;
    const [r] = project(d, '2026-12-14', '2026-12-15', '2026-12-07');
    expect(r).toMatchObject({ missed: 1 });
    expect(r.after).toMatchObject({ attended: 9, held: 12 });
  });
  it('a new timetable keeps history and unchanged classes', () => {
    const d = base(); markIt(d, '2026-12-07', 'present');
    const slot = (subject: string, day: string, start: string, end: string, room: string) => normalize([{ subject, day, start, end, room }])[0];
    const n = applyTimetable(d, [slot('maths', 'Tue', '09:00', '10:00', '1'), slot('Physics', 'Mon', '11:00', '12:00', '2')], '2026-12-07', false);
    expect(n.slots.s.until).toBe('2026-12-08'); // today already marked, so it changes tomorrow
    expect(sessionsOn(n, '2026-12-07').map((s) => s.status)).toEqual(['present']);
    expect(sessionsOn(n, '2026-12-08').map((s) => s.subjectId)).toEqual(['m']);
    expect(sessionsOn(n, '2026-12-14').map((s) => s.subject.name)).toEqual(['Physics']);
    const again = applyTimetable(d, [slot('Maths', 'Mon', '09:00', '10:00', '204')], '2026-12-07', false);
    expect(again.slots).toEqual(d.slots);
  });
});

describe('reading timetables', () => {
  it('understands times', () => {
    expect(['9', '9:15', '09.15', '2 pm', '2:30', '02:30', '12:00', '12 am', '25:00', 'x'].map(parseTime))
      .toEqual(['09:00', '09:15', '09:15', '14:00', '14:30', '14:30', '12:00', '00:00', null, null]);
  });
  it('drops breaks, duplicates and bad rows', () => {
    const r = { subject: 'OS', day: 'Monday', start: '09:00', end: '10:00' };
    expect(normalize([r, r, { ...r, subject: 'Lunch Break' }, { ...r, subject: 'LUNCH' }, { ...r, end: '08:00' }, { ...r, day: 'Xday' }, null, 'x'])).toHaveLength(1);
    expect(normalize({})).toEqual([]);
  });
  it('reads pasted text', () => {
    const { slots, skipped } = parseText('Mon 9:00-10:00 Maths, Room 204\nTuesday:\n2pm - 3pm Operating Systems\nhello there');
    expect(slots).toMatchObject([
      { subject: 'Maths', day: 1, start: '09:00', end: '10:00', room: '204' },
      { subject: 'Operating Systems', day: 2, start: '14:00', end: '15:00' },
    ]);
    expect(skipped).toEqual(['hello there']);
  });
});

describe('sync', () => {
  it('keeps both devices’ edits, newest wins, in either order', () => {
    const a = base(), b = base();
    markIt(a, '2026-12-07', 'present');
    b.subjects.m = { ...b.subjects.m, at: 9, name: 'Maths II' };
    b.slots.s = { ...b.slots.s, at: 9, gone: true };
    const ab = merge(a, b);
    expect(ab).toEqual(merge(b, a));
    expect(ab.subjects.m.name).toBe('Maths II');
    expect(ab.slots.s.gone).toBe(true);
    expect(ab.marks['2026-12-07|s'].status).toBe('present');
  });
  it('rejects files that aren’t Boots data', () => {
    expect(parseData({ v: 2 })).toBeNull();
    expect(parseData(null)).toBeNull();
    expect(parseData(JSON.parse(JSON.stringify(base())))).toEqual(base());
  });
});

describe('updates', () => {
  it('compares versions by number', () => {
    expect(newer('1.10.0', '1.9.2')).toBe(true);
    expect(newer('v1.3.0', '1.2.0')).toBe(true);
    expect(newer('1.2.0', '1.2.0')).toBe(false);
    expect(newer('1.2', '1.2.1')).toBe(false);
  });
});
