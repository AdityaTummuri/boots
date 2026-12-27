'use client';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { addDays, classesBetween, daysOff, DaysOff, fmtDate } from '@/lib/schedule';
import { addDaysOff, MAX_DAYS_OFF, removeDaysOff, toast, useData, useNow } from '@/lib/store';
import { Field, plural, Sheet } from './ui';

const span = (r: { from: string; to: string }, today: string) =>
  r.from === r.to ? fmtDate(r.from, today) : `${fmtDate(r.from, today)} – ${fmtDate(r.to, today)}`;

/** Holidays and breaks, set ahead of time so their classes never count or wait to be marked. */
export function DaysOffList() {
  const data = useData(), { today } = useNow();
  const [adding, setAdding] = useState(false);
  const runs = daysOff(data), floor = addDays(today, -60);
  const coming = runs.filter((r) => r.to >= today), earlier = runs.filter((r) => r.to < today && r.to >= floor).reverse();
  const row = (r: DaysOff) => {
    const title = r.name || (r.dates.length === 1 ? 'Day off' : 'Days off');
    return (
      <li key={r.from} className="row">
        <span className="grow" style={{ padding: '12px 0' }}>
          <span className="name">{title}</span><br />
          <span className="soft small">{span(r, today)}{r.dates.length > 1 && `, ${r.dates.length} days`}</span>
        </span>
        <button className="icon" aria-label={`Remove ${title}, ${span(r, today)}`} title="Remove"
          onClick={() => { removeDaysOff(r.dates); toast('Removed. Its classes are back.', () => { addDaysOff(r.from, r.to, r.name); }); }}><Trash2 size={19} /></button>
      </li>
    );
  };
  return (
    <div style={{ marginTop: 20, maxWidth: 680 }}>
      <button className="btn main" onClick={() => setAdding(true)}>Add days off</button>
      <p className="soft" style={{ marginTop: 14 }}>Holidays, breaks and exam weeks. Classes on these days don’t count, and won’t wait to be marked.</p>
      {coming.length > 0 && <section><h2>Coming up</h2><ul className="list">{coming.map(row)}</ul></section>}
      {earlier.length > 0 && <section><h2>Earlier</h2><ul className="list">{earlier.map(row)}</ul></section>}
      {adding && <AddDaysOff onClose={() => setAdding(false)} />}
    </div>
  );
}

function AddDaysOff({ onClose }: { onClose: () => void }) {
  const data = useData(), { today } = useNow();
  const [f, set] = useState({ from: today, to: today, name: '' });
  const ordered = !!f.from && !!f.to && f.from <= f.to;
  const long = ordered && f.to > addDays(f.from, MAX_DAYS_OFF - 1);
  const ok = ordered && !long;
  const n = ok ? classesBetween(data, f.from, f.to) : { open: 0, marked: 0 };
  return (
    <Sheet title="Add days off" onClose={onClose}>
      <form className="stack" onSubmit={(e) => {
        e.preventDefault();
        if (!ok) return;
        toast(f.from === f.to ? 'Day off added' : 'Days off added', addDaysOff(f.from, f.to, f.name));
        onClose();
      }}>
        <div className="two">
          <Field label="From"><input className="in" type="date" required value={f.from} onChange={(e) => set({ ...f, from: e.target.value, to: e.target.value > f.to ? e.target.value : f.to })} /></Field>
          <Field label="Until"><input className="in" type="date" required min={f.from} value={f.to} onChange={(e) => set({ ...f, to: e.target.value })} /></Field>
        </div>
        <Field label="What is it?" hint="Optional."><input className="in" maxLength={60} placeholder="Mid-semester break" value={f.name} onChange={(e) => set({ ...f, name: e.target.value })} /></Field>
        {!ordered ? <p className="bad small">The last day must be on or after the first.</p>
          : long ? <p className="bad small">That’s more than {MAX_DAYS_OFF} days. Add it in two parts.</p>
          : <p className="soft">{n.open ? `${plural(n.open, 'class')} won’t count.` : 'No unmarked classes on those days.'}{n.marked > 0 && ` The ${n.marked === 1 ? 'one' : n.marked} you’ve already marked ${n.marked === 1 ? 'stays' : 'stay'} as ${n.marked === 1 ? 'it is' : 'they are'}.`}</p>}
        <button className="btn main" disabled={!ok}>Add</button>
      </form>
    </Sheet>
  );
}
