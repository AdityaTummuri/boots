import { beforeAll, describe, expect, it, vi } from 'vitest';
import { emptyData, merge } from '@/lib/model';
import { daysOff, sessionsOn } from '@/lib/schedule';
import { addDaysOff, commit, getState, markMany, MAX_DAYS_OFF, put, removeDaysOff, removeSubject } from '@/lib/store';

// The store saves to localStorage, which Node doesn't have.
beforeAll(() => { vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} }); });

function start() {
  const d = emptyData();
  d.subjects.m = { id: 'm', at: 1, name: 'Maths', code: '', min: null, baseAttended: 0, baseHeld: 0 };
  d.slots.s = { id: 's', at: 1, subjectId: 'm', day: 1, start: '09:00', end: '10:00', room: '', units: 1, from: '2026-11-23', until: null };
  commit(d);
  return d;
}
const runs = () => daysOff(getState().data).map((r) => [r.from, r.to, r.name]);

describe('days off', () => {
  it('adds a named break in one save, and undo puts every day back as it was', () => {
    start();
    put('holidays', { id: '2026-12-25' }); // already a plain day off
    const undo = addDaysOff('2026-12-24', '2026-12-26', '  Winter break ');
    expect(runs()).toEqual([['2026-12-24', '2026-12-26', 'Winter break']]);
    undo();
    expect(runs()).toEqual([['2026-12-25', '2026-12-25', '']]);
  });
  it('removes a break so that the removal wins a sync with a device that still has it', () => {
    start();
    addDaysOff('2026-12-07', '2026-12-08', '');
    const other = getState().data;
    removeDaysOff(['2026-12-07', '2026-12-08']);
    expect(runs()).toEqual([]);
    expect(daysOff(merge(other, getState().data))).toEqual([]);
    expect(sessionsOn(getState().data, '2026-12-07')).toHaveLength(1);
  });
  it('never adds more than the longest allowed break', () => {
    start();
    addDaysOff('2026-01-01', '2027-12-31', '');
    expect(daysOff(getState().data)[0].dates).toHaveLength(MAX_DAYS_OFF);
  });
});

describe('edits', () => {
  it('marks several classes at once, and unmarks them again', () => {
    const d = start(), list = [...sessionsOn(d, '2026-12-07'), ...sessionsOn(d, '2026-12-14')];
    markMany(list, 'present');
    expect(sessionsOn(getState().data, '2026-12-14')[0].status).toBe('present');
    markMany(list, null);
    expect(sessionsOn(getState().data, '2026-12-07')[0].status).toBeNull();
    expect(sessionsOn(getState().data, '2026-12-14')[0].status).toBeNull();
  });
  it('deletes a subject with a stamp newer than its last edit, whatever this device’s clock says', () => {
    const d = start(), ahead = Date.now() + 86_400_000;
    commit({ ...d, subjects: { m: { ...d.subjects.m, at: ahead } }, slots: { s: { ...d.slots.s, at: ahead } } });
    removeSubject('m');
    const now = getState().data;
    expect(now.subjects.m).toMatchObject({ gone: true, at: ahead + 1 });
    expect(now.slots.s).toMatchObject({ gone: true, at: ahead + 1 });
  });
});
