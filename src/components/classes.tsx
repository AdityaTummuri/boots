'use client';
import { useState } from 'react';
import { live, Status } from '@/lib/model';
import { fmtDate, fmtPct, fmtTime, ifMissed, isOff, midDate, Session, subjectStats, unmarkedBefore } from '@/lib/schedule';
import { addExtra, mark, markMany, put, toast, useData, useNow } from '@/lib/store';
import { Field, plural, Sheet } from './ui';

export function MarkButtons({ s }: { s: Session }) {
  const b = (status: Status, text: string, cls: string) => (
    <button type="button" className={`mk ${cls}`} aria-pressed={s.status === status} aria-label={`${text}, ${s.subject.name}, ${fmtTime(s.start)}`}
      onClick={() => mark(s, s.status === status ? null : status)}>{text}</button>
  );
  return <div className="marks">{b('present', 'Present', 'yes')}{b('absent', 'Absent', 'no')}{b('cancelled', 'Cancelled', 'off')}</div>;
}

/** Shown only when missing the class would cost something: quiet when there's room to spare. */
function SkipWarning({ s }: { s: Session }) {
  const data = useData(), after = ifMissed(data, s);
  if (after?.state !== 'low') return null;
  return subjectStats(data, s.subject).state === 'low'
    ? <div className="bad small name">Below {after.min}%, so don’t miss this</div>
    : <div className="warn small name">Missing it drops you to {fmtPct(after.pct)}</div>;
}

export function ClassRow({ s, buttons = true, warn = false }: { s: Session; buttons?: boolean; warn?: boolean }) {
  return (
    <li className="cls" data-s={s.status ?? undefined} data-done={s.status ? '' : undefined}>
      <div className="t"><b>{fmtTime(s.start)}</b><br /><span className="soft">{fmtTime(s.end)}</span></div>
      <div className="thread" />
      <div>
        <div className="name">{s.subject.name}</div>
        <div className="soft small">{[s.room, s.extra && 'Extra class', s.units > 1 && `Counts as ${s.units}`].filter(Boolean).join(', ')}</div>
        {warn && !s.status && <SkipWarning s={s} />}
        {buttons && <MarkButtons s={s} />}
      </div>
    </li>
  );
}

export function CatchUp({ onClose }: { onClose: () => void }) {
  const data = useData(), { today } = useNow();
  // Keep the list still while it's being worked through.
  const [ids] = useState(() => unmarkedBefore(data, today));
  const days = [...new Set(ids.map((s) => s.date))];
  const now = (s: Session): Session => ({ ...s, status: data.marks[s.id]?.gone ? null : data.marks[s.id]?.status ?? null });
  return (
    <Sheet title="Unmarked classes" onClose={onClose}>
      {days.map((d) => {
        const list = ids.filter((s) => s.date === d).map(now), left = list.filter((s) => !s.status);
        const off = isOff(data, d);
        return (
          <section key={d} style={{ marginTop: 12, marginBottom: 32 }}>
            <div className="sec wrap">
              <h3>{fmtDate(d, today)}</h3>
              {off ? <span className="soft small">Day off</span> : left.length > 0 && (
                <span className="row">
                  <button className="btn s" onClick={() => markMany(left, 'present')}>All present</button>
                  <button className="btn s" onClick={() => put('holidays', { id: d })}>Day off</button>
                </span>
              )}
            </div>
            {!off && <ul className="day">{list.map((s) => <ClassRow key={s.id} s={s} />)}</ul>}
          </section>
        );
      })}
      <div className="sheet-f"><button className="btn main" onClick={onClose}>Done</button></div>
    </Sheet>
  );
}

export function ExtraClass({ onClose }: { onClose: () => void }) {
  const data = useData(), { today } = useNow();
  const subjects = live(data.subjects).sort((a, b) => a.name.localeCompare(b.name));
  const [f, set] = useState({ subjectId: subjects[0]?.id ?? '', date: today, start: '16:00', end: '17:00', room: '' });
  const ok = f.subjectId && f.date && f.start < f.end;
  return (
    <Sheet title="Add a one-off class" onClose={onClose}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (ok) { addExtra(f); toast(`Class added for ${midDate(f.date, today)}`); onClose(); } }}>
        <p className="soft">For an extra or moved class. If one was moved, mark the original as cancelled.</p>
        <Field label="Subject"><select className="in" value={f.subjectId} onChange={(e) => set({ ...f, subjectId: e.target.value })}>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
        <Field label="Date"><input className="in" type="date" required value={f.date} onChange={(e) => set({ ...f, date: e.target.value })} /></Field>
        <div className="two">
          <Field label="Starts"><input className="in" type="time" required value={f.start} onChange={(e) => set({ ...f, start: e.target.value })} /></Field>
          <Field label="Ends"><input className="in" type="time" required value={f.end} onChange={(e) => set({ ...f, end: e.target.value })} /></Field>
        </div>
        {f.start >= f.end && <p className="bad small">The end time must be after the start time.</p>}
        <Field label="Room"><input className="in" value={f.room} onChange={(e) => set({ ...f, room: e.target.value })} /></Field>
        <button className="btn main" disabled={!ok}>Add class</button>
      </form>
    </Sheet>
  );
}

export const classesLeft = (n: number) => plural(n, 'class');
