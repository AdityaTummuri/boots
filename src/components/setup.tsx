'use client';
import { useRef, useState } from 'react';
import { APP } from '@/lib/brand';
import { live, merge, parseData, Subject } from '@/lib/model';
import { commit, getState, put, setSettings, toast, useData } from '@/lib/store';
import { ImportTimetable } from './import-timetable';
import { Field, plural } from './ui';

export function BaseCounts({ subjects }: { subjects: Subject[] }) {
  const num = (v: string) => Math.min(999, Math.max(0, Math.floor(Number(v) || 0)));
  return (
    <div className="list">
      {subjects.map((s) => (
        <div key={s.id} style={{ padding: '14px 0' }}>
          <div className="name" style={{ marginBottom: 8 }}>{s.name}</div>
          <div className="two">
            <Field label="Attended"><input className="in" inputMode="numeric" aria-label={`Classes attended, ${s.name}`} placeholder="0" value={s.baseAttended || ''} onChange={(e) => put('subjects', { ...s, baseAttended: num(e.target.value) })} /></Field>
            <Field label="Held so far"><input className="in" inputMode="numeric" aria-label={`Classes held so far, ${s.name}`} placeholder="0" value={s.baseHeld || ''} onChange={(e) => put('subjects', { ...s, baseHeld: num(e.target.value) })} /></Field>
          </div>
          {s.baseAttended > s.baseHeld && <p className="bad small" style={{ marginTop: 6 }}>Attended can’t be more than held.</p>}
        </div>
      ))}
    </div>
  );
}

export function Setup() {
  const data = useData();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(data.settings.name);
  const [min, setMin] = useState(String(data.settings.min));
  const file = useRef<HTMLInputElement>(null);
  const subjects = live(data.subjects).sort((a, b) => a.name.localeCompare(b.name));
  const finish = () => { setSettings({ ready: true }); scrollTo(0, 0); };
  const minOk = Number(min) > 0 && Number(min) <= 100;

  return (
    <main className="setup">
      <div className="logo">{APP}</div>
      {step === 0 && (
        <form className="stack" style={{ marginTop: 44 }} onSubmit={(e) => { e.preventDefault(); if (minOk) { setSettings({ name: name.trim(), min: Number(min) }); setStep(1); scrollTo(0, 0); } }}>
          <h1>Know exactly which classes you can miss</h1>
          <p className="soft">Add your timetable once, then tap Present or Absent after each class.</p>
          <Field label="Your name"><input className="in" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Minimum attendance (%)" hint={minOk ? 'What your college requires.' : <span className="bad">Enter a number from 1 to 100.</span>}>
            <input className="in" inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value)} />
          </Field>
          <button className="btn main" disabled={!minOk}>Continue</button>
          <div><button type="button" className="link" onClick={() => file.current?.click()}>Restore a backup</button></div>
          <input ref={file} type="file" hidden accept="application/json,.json" onChange={async (e) => {
            const f = e.target.files?.[0];
            let d = null;
            try { d = f && parseData(JSON.parse(await f.text())); } catch { /* not JSON */ }
            if (d) commit(merge(getState().data, d)); else toast(`That isn’t a ${APP} backup.`);
          }} />
        </form>
      )}
      {step === 1 && (
        <div className="stack" style={{ marginTop: 44 }}>
          <h1>Add your timetable</h1>
          <ImportTimetable onDone={() => { setStep(2); scrollTo(0, 0); }} />
          <div><button className="link" onClick={finish}>I’ll add it later</button></div>
        </div>
      )}
      {step === 2 && (
        <div className="stack" style={{ marginTop: 44 }}>
          <h1>Where are you now?</h1>
          <p className="soft">Found {plural(subjects.length, 'subject')}. Enter your attendance up to yesterday, or leave these blank if the term is just starting.</p>
          <BaseCounts subjects={subjects} />
          <button className="btn main" disabled={subjects.some((s) => s.baseAttended > s.baseHeld)} onClick={finish}>Start using {APP}</button>
        </div>
      )}
    </main>
  );
}
