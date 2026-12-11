'use client';
import Link from 'next/link';
import { useState } from 'react';
import { MarkButtons } from '@/components/classes';
import { Field, plural, Sheet } from '@/components/ui';
import { live, Subject } from '@/lib/model';
import { addDays, fmtDate, fmtPct, fmtTime, overall, project, Session, sessionsOn, Stats, subjectStats } from '@/lib/schedule';
import { put, removeSubject, toast, useData, useNow } from '@/lib/store';

const advice = (s: Stats) => s.state === 'none' ? 'No classes marked yet' : s.state === 'low'
  ? s.mustAttend === Infinity ? `Can’t get back to ${s.min}%` : `Attend the next ${s.mustAttend === 1 ? 'class' : plural(s.mustAttend, 'class')}`
  : s.canMiss ? `Can miss ${plural(s.canMiss, 'class')}` : 'Can’t miss the next class';
const tone = (s: Stats) => (s.state === 'low' ? 'bad' : s.state === 'edge' ? 'warn' : s.state === 'safe' ? 'good' : 'soft');

const Bar = ({ st }: { st: Stats }) => <div className="bar" aria-hidden><i className={st.state} style={{ width: `${st.pct ?? 0}%` }} /><b style={{ left: `calc(${st.min}% - 1px)` }} /></div>;

export default function Attendance() {
  const data = useData();
  const [open, setOpen] = useState<string | null>(null);
  const o = overall(data);
  const list = live(data.subjects).map((s) => ({ s, st: subjectStats(data, s) }))
    .sort((a, b) => (a.st.pct === null ? 1 : b.st.pct === null ? -1 : a.st.pct - a.st.min - (b.st.pct - b.st.min)) || a.s.name.localeCompare(b.s.name));
  return (
    <main>
      <header className="head"><h1>Attendance</h1></header>
      {!list.length ? <div className="empty"><h2>No subjects yet</h2><p className="soft">Your subjects come from your timetable.</p><Link className="btn main" href="/plan?add">Add timetable</Link></div> : (
        <div className="split">
          <div>
            <div className={`huge ${o.state === 'low' ? 'bad' : ''}`}>{fmtPct(o.pct)}</div>
            <p className="soft" style={{ marginTop: 10 }}>{o.pct === null ? 'Mark a class to see your attendance.' : `${o.attended} of ${plural(o.held, 'class')} attended, minimum ${o.min}%`}</p>
            <section>
              <h2>Subjects</h2>
              <div className="list">
                {list.map(({ s, st }) => (
                  <button key={s.id} className="item" style={{ display: 'block', padding: '14px 0', borderTop: '1px solid var(--line)' }} onClick={() => setOpen(s.id)}>
                    <span className="row between"><span className="name grow">{s.name}</span><span className="name">{fmtPct(st.pct)}</span></span>
                    <Bar st={st} />
                    <span className="row between small"><span className={`name ${tone(st)}`}>{advice(st)}</span><span className="soft">{st.held > 0 && `${st.attended} of ${st.held}`}</span></span>
                  </button>
                ))}
              </div>
            </section>
          </div>
          <div><Leave /></div>
        </div>
      )}
      {open && data.subjects[open] && !data.subjects[open].gone && <SubjectSheet s={data.subjects[open]} onClose={() => setOpen(null)} />}
    </main>
  );
}

function Leave() {
  const data = useData(), { today } = useNow();
  const [from, setFrom] = useState(() => addDays(today, 1)), [to, setTo] = useState(() => addDays(today, 1));
  const rows = from && to && from <= to ? project(data, from, to, today) : [];
  const bad = rows.filter((r) => r.after.state === 'low').length;
  return (
    <section>
      <h2>Planning to miss some days?</h2>
      <div className="two">
        <Field label="From"><input className="in" type="date" min={today} value={from} onChange={(e) => { setFrom(e.target.value); if (e.target.value > to) setTo(e.target.value); }} /></Field>
        <Field label="Until"><input className="in" type="date" min={from || today} value={to} onChange={(e) => setTo(e.target.value)} /></Field>
      </div>
      {!rows.length ? <p className="soft" style={{ marginTop: 14 }}>{from > to ? 'The last day must be after the first.' : 'No classes on those days, so nothing changes.'}</p> : (
        <>
          <p style={{ margin: '16px 0 6px' }} className={`name ${bad ? 'bad' : 'good'}`}>{bad ? `${plural(bad, 'subject')} would be below the minimum` : 'You’d stay above the minimum'}</p>
          <table>
            <thead><tr><th>Subject</th><th className="n">Missed</th><th className="n">Now</th><th className="n">After</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.subject.id}><td>{r.subject.name}</td><td className="n">{r.missed}</td><td className="n">{fmtPct(r.before.pct)}</td><td className={`n name ${tone(r.after)}`}>{fmtPct(r.after.pct)}</td></tr>)}</tbody>
          </table>
          <p className="soft small" style={{ marginTop: 10 }}>Assumes you attend every class until then.</p>
        </>
      )}
    </section>
  );
}

function SubjectSheet({ s, onClose }: { s: Subject; onClose: () => void }) {
  const data = useData(), { today } = useNow();
  const st = subjectStats(data, s);
  const [f, set] = useState({ name: s.name, min: s.min === null ? '' : String(s.min), a: String(s.baseAttended), h: String(s.baseHeld) });
  const [editing, setEditing] = useState<string | null>(null);
  const marks = live(data.marks).filter((m) => m.subjectId === s.id && m.status).sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
  const label = { present: 'Present', absent: 'Absent', cancelled: 'Cancelled' };
  const a = Number(f.a), h = Number(f.h), min = f.min.trim() === '' ? null : Number(f.min);
  const whole = (n: number) => Number.isInteger(n) && n >= 0;
  const problem = !f.name.trim() ? 'Enter a name.' : !whole(a) || !whole(h) ? 'Use whole numbers.' : a > h ? 'Attended can’t be more than held.' : min !== null && !(min > 0 && min <= 100) ? 'The minimum must be from 1 to 100.' : '';
  return (
    <Sheet title={s.name} onClose={onClose}>
      <div className="row between"><span className="huge" style={{ fontSize: 52 }}>{fmtPct(st.pct)}</span></div>
      <p className={`name ${tone(st)}`} style={{ marginTop: 8 }}>{advice(st)}</p>
      <Bar st={st} />
      {marks.length > 0 && (
        <section>
          <h2>History</h2>
          <div className="sew" aria-hidden style={{ marginBottom: 14 }}>{marks.filter((m) => m.status !== 'cancelled').slice(0, 60).reverse().map((m) => <i key={m.id} className={m.status === 'absent' ? 'no' : ''} />)}</div>
          <div className="list">
            {marks.slice(0, 200).map((m) => {
              const session: Session = { ...m, subject: s };
              return (
                <div key={m.id} style={{ padding: '4px 0' }}>
                  <button className="item" style={{ minHeight: 48 }} aria-expanded={editing === m.id} onClick={() => setEditing(editing === m.id ? null : m.id)}>
                    <span className="grow">{fmtDate(m.date, today)}<span className="soft small">, {fmtTime(m.start)}</span></span>
                    <span className={`name ${m.status === 'absent' ? 'bad' : m.status === 'present' ? 'good' : 'soft'}`}>{label[m.status!]}</span>
                  </button>
                  {editing === m.id && <div style={{ paddingBottom: 12 }}>
                    <MarkButtons s={session} />
                    {m.log.length > 1 && <p className="soft small" style={{ marginTop: 8 }}>Changed: {m.log.map((l) => `${l.status ? label[l.status] : 'Unmarked'} (${new Date(l.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })})`).join(', ')}</p>}
                  </div>}
                </div>
              );
            })}
          </div>
        </section>
      )}
      <section>
        <h2>Details</h2>
        <form className="stack" onSubmit={(e) => { e.preventDefault(); if (!problem) { put('subjects', { ...s, name: f.name.trim(), min, baseAttended: a, baseHeld: h }); toast('Saved'); onClose(); } }}>
          <Field label="Name"><input className="in" value={f.name} onChange={(e) => set({ ...f, name: e.target.value })} /></Field>
          <div className="two">
            <Field label="Attended before Boots"><input className="in" inputMode="numeric" value={f.a} onChange={(e) => set({ ...f, a: e.target.value })} /></Field>
            <Field label="Held before Boots"><input className="in" inputMode="numeric" value={f.h} onChange={(e) => set({ ...f, h: e.target.value })} /></Field>
          </div>
          <Field label="Minimum for this subject (%)"><input className="in" inputMode="decimal" placeholder={`${data.settings.min}`} value={f.min} onChange={(e) => set({ ...f, min: e.target.value })} /></Field>
          {problem && <p className="bad small">{problem}</p>}
          <div className="row">
            <button type="button" className="btn danger" onClick={() => { if (confirm(`Delete ${s.name}, its classes and its attendance?`)) { onClose(); removeSubject(s.id); toast(`${s.name} deleted`); } }}>Delete</button>
            <button className="btn main grow" disabled={!!problem}>Save</button>
          </div>
        </form>
      </section>
    </Sheet>
  );
}
