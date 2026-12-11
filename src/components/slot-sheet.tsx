'use client';
import { useState } from 'react';
import { live, newId, Slot, Subject } from '@/lib/model';
import { DAYS } from '@/lib/schedule';
import { commit, getState, toast, useData, useNow } from '@/lib/store';
import { changeDate, endSlot } from '@/lib/timetable';
import { Field, Sheet } from './ui';

/** Adds or edits one weekly class. */
export function SlotSheet({ slot, day, onClose }: { slot: Slot | null; day: number; onClose: () => void }) {
  const data = useData(), { today } = useNow();
  const subjects = live(data.subjects).sort((a, b) => a.name.localeCompare(b.name));
  const [f, set] = useState({
    subjectId: slot?.subjectId ?? subjects[0]?.id ?? 'new', name: '', day: slot?.day ?? day,
    start: slot?.start ?? '09:00', end: slot?.end ?? '10:00', room: slot?.room ?? '', units: slot?.units ?? 1,
  });
  const ok = f.start < f.end && (f.subjectId !== 'new' || f.name.trim());

  function save(gone = false) {
    const d = getState().data, at = Date.now();
    const slots = { ...d.slots }, subs = { ...d.subjects };
    const from = changeDate(d, today);
    if (slot) slots[slot.id] = endSlot(slots[slot.id], from, at);
    if (!gone) {
      let subjectId = f.subjectId;
      if (subjectId === 'new') {
        const s: Subject = { id: newId(), at, name: f.name.trim(), code: '', min: null, baseAttended: 0, baseHeld: 0 };
        subs[s.id] = s; subjectId = s.id;
      }
      const id = newId();
      slots[id] = { id, at, subjectId, day: f.day, start: f.start, end: f.end, room: f.room.trim(), units: f.units, from, until: null };
    }
    commit({ ...d, slots, subjects: subs });
    toast(gone ? 'Class removed from your timetable' : slot ? 'Class updated' : 'Class added');
    onClose();
  }

  return (
    <Sheet title={slot ? 'Edit class' : 'Add a weekly class'} onClose={onClose}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (ok) save(); }}>
        <Field label="Subject">
          <select className="in" value={f.subjectId} onChange={(e) => set({ ...f, subjectId: e.target.value })}>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            <option value="new">New subject</option>
          </select>
        </Field>
        {f.subjectId === 'new' && <Field label="Subject name"><input className="in" value={f.name} onChange={(e) => set({ ...f, name: e.target.value })} /></Field>}
        <div className="two">
          <Field label="Day"><select className="in" value={f.day} onChange={(e) => set({ ...f, day: Number(e.target.value) })}>{DAYS.map((n, i) => <option key={n} value={i}>{n}</option>)}</select></Field>
          <Field label="Room"><input className="in" value={f.room} onChange={(e) => set({ ...f, room: e.target.value })} /></Field>
          <Field label="Starts"><input className="in" type="time" required value={f.start} onChange={(e) => set({ ...f, start: e.target.value })} /></Field>
          <Field label="Ends"><input className="in" type="time" required value={f.end} onChange={(e) => set({ ...f, end: e.target.value })} /></Field>
        </div>
        {f.start >= f.end && <p className="bad small">The end time must be after the start time.</p>}
        <Field label="Counts as" hint="Some colleges count a long lab as more than one class.">
          <select className="in" value={f.units} onChange={(e) => set({ ...f, units: Number(e.target.value) })}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n === 1 ? '1 class' : `${n} classes`}</option>)}</select>
        </Field>
        {slot && <p className="soft small">Changes apply from now on. Attendance you’ve already marked stays.</p>}
        <div className="row">
          {slot && <button type="button" className="btn danger" onClick={() => save(true)}>Remove</button>}
          <button className="btn main grow" disabled={!ok}>{slot ? 'Save' : 'Add class'}</button>
        </div>
      </form>
    </Sheet>
  );
}
