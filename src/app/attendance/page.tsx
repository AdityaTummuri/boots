'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { MarkButtons } from '@/components/classes';
import { TermEnd } from '@/components/term-end';
import { Field, plural, Sheet } from '@/components/ui';
import { APP } from '@/lib/brand';
import { live, Subject } from '@/lib/model';
import { addDays, fmtDate, fmtPct, fmtTime, Forecast, forecast, leftThisTerm, midDate, overall, project, Session, Stats, subjectStats } from '@/lib/schedule';
import { put, removeSubject, toast, useData, useNow } from '@/lib/store';

/** What to do right now. With a term end set, it also knows when the minimum is out of reach. */
function advice(s: Stats, f: Forecast | null) {
  if (s.state === 'none') return 'No classes marked yet';
  if (f && !f.left) return s.state === 'low' ? `Short of ${s.min}%, no classes left` : 'Safe, no classes left';
  if (s.state === 'low') return f?.mustAttend === Infinity ? `Can’t reach ${s.min}% this term` : s.mustAttend === Infinity ? `Can’t get back to ${s.min}%`
    : `Attend the next ${s.mustAttend === 1 ? 'class' : plural(s.mustAttend, 'class')}`;
  const n = Math.min(s.canMiss, f?.left ?? Infinity); // never more than are left
  return n ? `Can miss ${plural(n, 'class')}` : 'Can’t miss the next class';
}

/** The rest of the term in a few words, for a subject's row. Empty when the advice above already says it. */
const termLine = (s: Stats, f: Forecast) => !f.left ? (s.state === 'none' ? 'No classes left this term' : '')
  : `${plural(f.left, 'class')} left this term, ${f.mustAttend === Infinity ? `${fmtPct(f.best)} at best`
    : !f.canMiss ? (f.left === 1 ? 'attend it' : 'attend them all')
    : s.state === 'low' ? `attend at least ${f.mustAttend}` : `can miss ${f.canMiss === f.left ? (f.left === 1 ? 'it' : 'them all') : `${f.canMiss} of them`}`}`;

/** The same, as a sentence, for the subject's own sheet. */
const termText = (s: Stats, f: Forecast) => !f.left ? 'No classes left this term.'
  : f.mustAttend === Infinity ? `Even attending ${f.left === 1 ? 'the one class' : `all ${f.left} classes`} left this term gets you to ${fmtPct(f.best)}, short of ${s.min}%.`
  : `${plural(f.left, 'class')} left this term. ${!f.canMiss ? `You need ${f.left === 1 ? 'it' : 'every one of them'} to finish at ${s.min}% or more.`
    : s.state === 'low' ? `Attend at least ${f.mustAttend} of them to finish at ${s.min}% or more.`
    : `You can miss ${f.canMiss === f.left ? (f.left === 1 ? 'it' : 'all of them') : `${f.canMiss} of them`} and still finish at ${s.min}% or more.`}`;
const tone = (s: Stats) => (s.state === 'low' ? 'bad' : s.state === 'edge' ? 'warn' : s.state === 'safe' ? 'good' : 'soft');

const Bar = ({ st }: { st: Stats }) => <div className="bar" aria-hidden><i className={st.state} style={{ width: `${st.pct ?? 0}%` }} /><b style={{ left: `calc(${st.min}% - 1px)` }} /></div>;

export default function Attendance() {
  const data = useData(), { today } = useNow();
  const [open, setOpen] = useState<string | null>(null);
  const o = overall(data);
  const left = useMemo(() => leftThisTerm(data, today), [data, today]);
  const fc = (s: Subject, st: Stats) => (left ? forecast(st, left[s.id] ?? 0, st.min) : null);
  const list = live(data.subjects).map((s) => { const st = subjectStats(data, s); return { s, st, f: fc(s, st) }; })
    .sort((a, b) => (a.st.pct === null ? 1 : b.st.pct === null ? -1 : a.st.pct - a.st.min - (b.st.pct - b.st.min)) || a.s.name.localeCompare(b.s.name));
  return (
    <main>
      <header className="head"><h1>Attendance</h1></header>
      {!list.length ? <div className="empty"><h2>No subjects yet</h2><p className="soft">Your subjects come from your timetable.</p><Link className="btn main" href="/plan?add">Add timetable</Link></div> : (
        <div className="split">
          <div>
            <div className={`huge ${o.state === 'low' ? 'bad' : ''}`}>{fmtPct(o.pct)}</div>
            <p className="soft" style={{ marginTop: 10 }}>{o.pct === null ? 'Mark a class to see your attendance.' : `${o.attended} of ${plural(o.held, 'class')} attended, minimum ${o.min}%`}</p>
            {!left && <p style={{ marginTop: 4 }}><a className="link small" href="#term">Set your last day of classes</a></p>}
            <section>
              <h2>Subjects</h2>
              <div className="list">
                {list.map(({ s, st, f }) => (
                  <button key={s.id} className="item" style={{ display: 'block', padding: '14px 0', borderTop: '1px solid var(--line)' }} onClick={() => setOpen(s.id)}>
                    <span className="row between"><span className="name grow">{s.name}</span><span className="name">{fmtPct(st.pct)}</span></span>
                    <Bar st={st} />
                    <span className="row between small"><span className={`name ${tone(st)}`}>{advice(st, f)}</span><span className="soft">{st.held > 0 && `${st.attended} of ${st.held}`}</span></span>
                    {f && termLine(st, f) && <span className="soft small" style={{ display: 'block', marginTop: 3 }}>{termLine(st, f)}</span>}
                  </button>
                ))}
              </div>
            </section>
          </div>
          <div><Term left={left} /><Leave /></div>
        </div>
      )}
      {open && data.subjects[open] && !data.subjects[open].gone && <SubjectSheet s={data.subjects[open]} term={fc(data.subjects[open], subjectStats(data, data.subjects[open]))} onClose={() => setOpen(null)} />}
    </main>
  );
}

/** The last day of classes, and what the rest of the term adds up to. */
function Term({ left }: { left: Record<string, number> | null }) {
  const data = useData(), { today } = useNow();
  const end = data.settings.termEnd, o = overall(data);
  const total = Object.values(left ?? {}).reduce((a, b) => a + b, 0);
  const best = forecast(o, total, o.min).best;
  return (
    <section id="term">
      <h2>This term</h2>
      <TermEnd hint={!end ? 'Set it to see how many classes you can still miss before the term ends.' : undefined} />
      {end && <p style={{ marginTop: 12 }}>{end < today ? 'The term has ended, so your timetable has stopped. Change the date when classes start again.'
        : total ? `${plural(total, 'class')} left. Attend them all and you finish at ${fmtPct(best)} overall.` : `No classes left before ${midDate(end, today)}.`}</p>}
    </section>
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

function SubjectSheet({ s, term, onClose }: { s: Subject; term: Forecast | null; onClose: () => void }) {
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
      <p className={`name ${tone(st)}`} style={{ marginTop: 8 }}>{advice(st, term)}</p>
      <Bar st={st} />
      {term && <p className="soft" style={{ marginTop: 10 }}>{termText(st, term)}</p>}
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
          <div className="stack-s">
            <div className="two">
              <Field label="Attended earlier"><input className="in" inputMode="numeric" value={f.a} onChange={(e) => set({ ...f, a: e.target.value })} /></Field>
              <Field label="Held earlier"><input className="in" inputMode="numeric" value={f.h} onChange={(e) => set({ ...f, h: e.target.value })} /></Field>
            </div>
            <p className="soft small">Classes from before you started using {APP}.</p>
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
