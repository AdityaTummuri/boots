import { describe, expect, it } from 'vitest';
import { Data, emptyData, merge, parseData } from '@/lib/model';
import { addDays, classesBetween, daysOff, fmtPct, forecast, ifMissed, leftThisTerm, marksByDate, nextClass, project, sessionsOn, statsFor, subjectStats, toDate, unmarkedBefore } from '@/lib/schedule';
import { normalize, parseText, parseTime } from '@/lib/import';
import { applyTimetable, endSlot } from '@/lib/timetable';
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
  it('gives the same classes whether or not the marks were grouped by date first', () => {
    const d = base();
    markIt(d, '2026-12-07', 'present'); markIt(d, '2026-12-14', 'cancelled');
    d.marks['2026-12-09|x1'] = { id: '2026-12-09|x1', at: 2, subjectId: 'm', date: '2026-12-09', start: '16:00', end: '17:00', room: '', units: 1, status: null, extra: true, log: [] };
    d.marks['2026-12-10|x2'] = { ...d.marks['2026-12-09|x1'], id: '2026-12-10|x2', date: '2026-12-10', gone: true };
    d.holidays['2026-11-30'] = { id: '2026-11-30', at: 1 };
    const grouped = marksByDate(d);
    for (let day = '2026-11-20'; day <= '2026-12-22'; day = addDays(day, 1)) expect(sessionsOn(d, day, grouped)).toEqual(sessionsOn(d, day));
    expect(sessionsOn(d, '2026-12-09', grouped).map((s) => s.extra)).toEqual([true]);
    expect(sessionsOn(d, '2026-12-10', grouped)).toHaveLength(0);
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

describe('the rest of the term', () => {
  const ok = (a: number, h: number, min: number) => a * 100 >= min * h - 1e-9;
  it('matches brute force for every small case', () => {
    for (const min of [1, 60, 66.5, 75, 80, 85, 99, 100])
      for (let held = 0; held <= 24; held++)
        for (let a = 0; a <= held; a++)
          for (let left = 0; left <= 16; left++) {
            const f = forecast({ attended: a, held }, left, min);
            if (held + left === 0) { expect(f).toMatchObject({ canMiss: 0, mustAttend: 0, best: null }); continue; }
            // Missing x of the classes left ends at (a + left - x) of (held + left).
            const fine = (x: number) => ok(a + left - x, held + left, min);
            if (!fine(0)) { expect(f.mustAttend).toBe(Infinity); expect(f.canMiss).toBe(0); continue; }
            expect(fine(f.canMiss)).toBe(true);
            if (f.canMiss < left) expect(fine(f.canMiss + 1)).toBe(false);
            expect(f.canMiss + f.mustAttend).toBe(left);
          }
  });
  it('agrees with the class-by-class advice about what is still reachable', () => {
    for (const min of [60, 75, 80, 90])
      for (let held = 1; held <= 30; held++)
        for (let a = 0; a <= held; a++) {
          const s = statsFor({ attended: a, held }, min);
          if (s.state !== 'low') continue;
          for (let left = 0; left <= 40; left++)
            expect(forecast({ attended: a, held }, left, min).mustAttend === Infinity).toBe(left < s.mustAttend);
        }
  });
  it('gives the best possible finish', () => {
    expect(forecast({ attended: 6, held: 10 }, 10, 80).best).toBe(80);
    expect(forecast({ attended: 6, held: 10 }, 10, 80)).toMatchObject({ canMiss: 0, mustAttend: 10 });
    expect(fmtPct(forecast({ attended: 6, held: 10 }, 9, 80).best)).toBe('78.9%');
  });
  it('stops the timetable after the last day of classes', () => {
    const d = base(); d.settings.termEnd = '2026-12-14';
    expect(sessionsOn(d, '2026-12-14')).toHaveLength(1);
    expect(sessionsOn(d, '2026-12-21')).toHaveLength(0);
    expect(nextClass(d, toDate('2026-12-14', '10:00'))).toBeNull();
    expect(unmarkedBefore(d, '2027-01-20').map((s) => s.date)).toEqual(['2026-12-14', '2026-12-07', '2026-11-30', '2026-11-23']);
    markIt(d, '2026-12-21', 'present'); // a class that was recorded anyway still shows, and still counts
    expect(sessionsOn(d, '2026-12-21').map((s) => s.status)).toEqual(['present']);
  });
  it('counts the classes left, skipping marked ones and days off', () => {
    const d = base();
    expect(leftThisTerm(d, '2026-12-07')).toBeNull();
    d.settings.termEnd = '2026-12-28'; // Mondays: 7, 14, 21, 28
    expect(leftThisTerm(d, '2026-12-07')).toEqual({ m: 4 });
    markIt(d, '2026-12-07', 'absent');
    d.holidays['2026-12-21'] = { id: '2026-12-21', at: 1 };
    expect(leftThisTerm(d, '2026-12-07')).toEqual({ m: 2 });
    d.slots.s.units = 2;
    expect(leftThisTerm(d, '2026-12-08')).toEqual({ m: 4 });
    expect(leftThisTerm(d, '2026-12-29')).toEqual({});
  });
  it('knows what missing one class would do', () => {
    const d = base(); d.subjects.m.baseAttended = 8; d.subjects.m.baseHeld = 10;
    const [s] = sessionsOn(d, '2026-12-07');
    expect(ifMissed(d, s)).toMatchObject({ attended: 8, held: 11, state: 'low' });
    d.subjects.m.baseAttended = 9;
    expect(ifMissed(d, s)?.state).toBe('edge');
    d.subjects.m.baseAttended = 0; d.subjects.m.baseHeld = 0;
    expect(ifMissed(d, s)).toBeNull();
  });
});

describe('days off', () => {
  it('groups them into runs that share a name', () => {
    const d = base(), off = (id: string, name?: string) => { d.holidays[id] = { id, at: 1, ...(name ? { name } : {}) }; };
    off('2026-12-24', 'Break'); off('2026-12-25', 'Break'); off('2026-12-26', 'Break');
    off('2026-12-27'); off('2026-12-29'); off('2026-11-02');
    d.holidays['2026-12-28'] = { id: '2026-12-28', at: 1, gone: true };
    expect(daysOff(d).map((r) => [r.from, r.to, r.name, r.dates.length])).toEqual([
      ['2026-11-02', '2026-11-02', '', 1], ['2026-12-24', '2026-12-26', 'Break', 3], ['2026-12-27', '2026-12-27', '', 1], ['2026-12-29', '2026-12-29', '', 1],
    ]);
  });
  it('counts the classes a break would remove, and the marked ones it leaves', () => {
    const d = base(); markIt(d, '2026-12-07', 'present');
    expect(classesBetween(d, '2026-12-07', '2026-12-21')).toEqual({ open: 2, marked: 1 });
    d.holidays['2026-12-14'] = { id: '2026-12-14', at: 1 };
    expect(classesBetween(d, '2026-12-07', '2026-12-21')).toEqual({ open: 1, marked: 1 });
  });
  it('a day off hides unmarked classes but keeps marked ones', () => {
    const d = base(); markIt(d, '2026-12-07', 'present');
    d.holidays['2026-12-07'] = { id: '2026-12-07', at: 1 }; d.holidays['2026-12-14'] = { id: '2026-12-14', at: 1 };
    expect(sessionsOn(d, '2026-12-07').map((s) => s.status)).toEqual(['present']);
    expect(sessionsOn(d, '2026-12-14')).toHaveLength(0);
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
  it('rejects files that aren’t the app’s data', () => {
    expect(parseData({ v: 2 })).toBeNull();
    expect(parseData(null)).toBeNull();
    expect(parseData(JSON.parse(JSON.stringify(base())))).toEqual(base());
  });
  it('reads backups made before term dates and named days off existed', () => {
    const old = JSON.parse(JSON.stringify(base()));
    delete old.settings.termEnd;
    old.holidays['2026-12-25'] = { id: '2026-12-25', at: 1 };
    expect(parseData(old)?.settings.termEnd).toBeNull();
    expect(parseData(old)?.holidays['2026-12-25']).toEqual({ id: '2026-12-25', at: 1 });
    expect(parseData({ ...old, settings: { ...old.settings, termEnd: 'soon' } })?.settings.termEnd).toBeNull();
    expect(parseData({ ...old, settings: { ...old.settings, termEnd: '2027-04-30' } })?.settings.termEnd).toBe('2027-04-30');
    expect(parseData({ ...old, holidays: { nope: { id: 'nope', at: 1 } } })?.holidays).toEqual({});
  });
  it('stamps a timetable edit after the last one, even if this device’s clock is behind', () => {
    const s = { ...base().slots.s, at: 5000 };
    expect(endSlot(s, '2026-12-07', 1000)).toMatchObject({ at: 5001, until: '2026-12-07' });
    expect(endSlot(s, '2026-11-01', 9000)).toMatchObject({ at: 9000, gone: true });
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
