'use client';
import { Camera, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DraftSlot, ImportError, parseText, prepareFile, readTimetable } from '@/lib/import';
import { hasClasses } from '@/lib/native';
import { DAYS, fmtTime } from '@/lib/schedule';
import { commit, getState, setPrefs, useStore } from '@/lib/store';
import { applyTimetable } from '@/lib/timetable';
import { ymd } from '@/lib/schedule';
import { Field, plural, Seg } from './ui';

type Step = { at: 'pick' } | { at: 'reading'; preview: string | null } | { at: 'review'; slots: DraftSlot[]; skipped: string[] };

export function ImportTimetable({ onDone }: { onDone: () => void }) {
  const key = useStore((s) => s.prefs.geminiKey);
  const replacing = useStore((s) => hasClasses(s.data));
  const [step, setStep] = useState<Step>({ at: 'pick' });
  const [mode, setMode] = useState<'photo' | 'text'>('photo');
  const [draftKey, setDraftKey] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  async function take(file?: File | null) {
    if (!file) return;
    setError('');
    setStep({ at: 'reading', preview: null });
    const ctl = (abort.current = new AbortController());
    const limit = setTimeout(() => ctl.abort('slow'), 90_000);
    try {
      const f = await prepareFile(file);
      if (ctl.signal.aborted) return;
      setStep({ at: 'reading', preview: f.preview });
      const slots = await readTimetable(f, getState().prefs.geminiKey, ctl.signal);
      setStep({ at: 'review', slots, skipped: [] });
    } catch (e) {
      if (ctl.signal.reason !== 'slow' && ctl.signal.aborted) return;
      setError(e instanceof ImportError ? e.message : 'That took too long. Check your connection and try again.');
      setStep({ at: 'pick' });
    } finally { clearTimeout(limit); }
  }

  if (step.at === 'review')
    return <Review {...step} replacing={replacing} onBack={() => setStep({ at: 'pick' })}
      onSave={(slots, periods) => { commit(applyTimetable(getState().data, slots, ymd(new Date()), periods)); onDone(); }} />;

  if (step.at === 'reading')
    return (
      <div className="stack" role="status">
        {step.preview && <img className="photo" src={step.preview} alt="Your timetable" />}
        <div className="busy" />
        <p className="name">Reading your timetable</p>
        <p className="soft">This can take up to a minute.</p>
        <div><button className="btn s" onClick={() => { abort.current?.abort('cancel'); setStep({ at: 'pick' }); }}>Cancel</button></div>
      </div>
    );

  return (
    <div className="stack">
      <Seg label="How to add it" value={mode} onChange={(m) => { setMode(m); setError(''); }} options={[['photo', 'Photo or PDF'], ['text', 'Paste text']]} />
      {error && <p className="note err" role="alert">{error}</p>}
      {mode === 'text' ? (
        <>
          <Field label="One class per line" hint="Day, time, subject, then the room if you want it.">
            <textarea className="in" rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder={'Mon 9:00-10:00 Maths, Room 204\nMon 10:15-11:15 Physics\nTue 2pm-4pm Physics Lab, Lab 3'} />
          </Field>
          <button className="btn main" disabled={!text.trim()} onClick={() => {
            const r = parseText(text);
            if (r.slots.length) { setError(''); setStep({ at: 'review', ...r }); }
            else setError('No classes found. Start each line with a day and a time, like “Mon 9:00-10:00 Maths”.');
          }}>Read this</button>
        </>
      ) : key ? (
        <>
          <div className={`drop ${over ? 'over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); }}>
            <p>Use a straight, sharp picture that shows the days, times and any subject list.</p>
            <button className="btn main" onClick={() => input.current?.click()}><Camera size={20} />Choose photo or PDF</button>
            <input ref={input} type="file" hidden accept="image/*,application/pdf" onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ''; }} />
          </div>
          <div className="row between wrap small">
            <span className="soft">The picture is sent to Google’s Gemini to be read.</span>
            <button className="link" onClick={() => { setPrefs({ geminiKey: '' }); setDraftKey(''); }}>Change key</button>
          </div>
        </>
      ) : (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); if (draftKey.trim()) { setPrefs({ geminiKey: draftKey.trim() }); setError(''); } }}>
          <p>Reading a photo uses Google’s Gemini, which is free with your own key. You only do this once.</p>
          <a className="btn" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Get a free key from Google</a>
          <Field label="Paste the key here" hint="It stays on this device.">
            <input className="in" type="password" autoComplete="off" value={draftKey} onChange={(e) => setDraftKey(e.target.value)} />
          </Field>
          <button className="btn main" disabled={!draftKey.trim()}>Save key</button>
        </form>
      )}
    </div>
  );
}

function Review({ slots: found, skipped, replacing, onSave, onBack }: {
  slots: DraftSlot[]; skipped: string[]; replacing: boolean; onSave: (s: DraftSlot[], periods: boolean) => void; onBack: () => void;
}) {
  const [slots, setSlots] = useState(found.map((s, i) => ({ ...s, key: i })));
  const [group, setGroup] = useState<string | null>(null);
  const [periods, setPeriods] = useState<'1' | 'n'>('1');
  const [editing, setEditing] = useState<number | null>(null);
  const groups = [...new Set(slots.map((s) => s.group).filter(Boolean))].sort();
  const shown = slots.filter((s) => !s.group || s.group === group);
  const days = [1, 2, 3, 4, 5, 6, 0].filter((d) => shown.some((s) => s.day === d));
  const subjects = new Set(shown.map((s) => s.subject.toLowerCase())).size;
  const longest = Math.max(1, ...shown.map((s) => s.periods));
  const needGroup = groups.length > 0 && !group;
  const bad = shown.some((s) => !s.subject.trim() || s.start >= s.end);
  const edit = (k: number, p: Partial<DraftSlot>) => setSlots(slots.map((s) => (s.key === k ? { ...s, ...p } : s)));
  return (
    <div className="stack">
      <p>Found <b>{plural(shown.length, 'class')}</b> a week in <b>{plural(subjects, 'subject')}</b>. Tap any class to fix it.</p>
      {skipped.length > 0 && <div className="note"><b>Couldn’t read:</b><br />{skipped.join(', ')}</div>}
      {groups.length > 0 && (
        <Field label="Which batch are you in?">
          <select className="in" value={group ?? ''} onChange={(e) => setGroup(e.target.value || null)}>
            <option value="">Choose your batch</option>
            {groups.map((g) => <option key={g}>{g}</option>)}
          </select>
        </Field>
      )}
      {longest > 1 && (
        <div className="field"><span>A long class, like a {longest}-period lab, counts as</span>
          <Seg label="Long classes count as" value={periods} onChange={setPeriods} options={[['1', 'One class'], ['n', `${longest} classes`]]} />
        </div>
      )}
      {days.map((d) => (
        <div key={d}>
          <h3 style={{ margin: '8px 0' }}>{DAYS[d]}</h3>
          <div className="list">
            {shown.filter((s) => s.day === d).map((s) => editing === s.key ? (
              <div key={s.key} className="stack-s" style={{ padding: '14px 0' }}>
                <Field label="Subject"><input className="in" value={s.subject} onChange={(e) => edit(s.key, { subject: e.target.value })} /></Field>
                <div className="two">
                  <Field label="Starts"><input className="in" type="time" value={s.start} onChange={(e) => edit(s.key, { start: e.target.value })} /></Field>
                  <Field label="Ends"><input className="in" type="time" value={s.end} onChange={(e) => edit(s.key, { end: e.target.value })} /></Field>
                  <Field label="Day"><select className="in" value={s.day} onChange={(e) => edit(s.key, { day: Number(e.target.value) })}>{DAYS.map((n, i) => <option key={n} value={i}>{n}</option>)}</select></Field>
                  <Field label="Room"><input className="in" value={s.room} onChange={(e) => edit(s.key, { room: e.target.value })} /></Field>
                </div>
                <div className="row between">
                  <button className="btn s danger" onClick={() => { setSlots(slots.filter((x) => x.key !== s.key)); setEditing(null); }}><Trash2 size={17} />Remove</button>
                  <button className="btn s" onClick={() => setEditing(null)}>Done</button>
                </div>
              </div>
            ) : (
              <button key={s.key} className="item" style={{ borderTop: '1px solid var(--line)' }} onClick={() => setEditing(s.key)}>
                <span className="small soft" style={{ width: 74, whiteSpace: 'nowrap' }}>{fmtTime(s.start)}<br />{fmtTime(s.end)}</span>
                <span className="grow"><span className="name">{s.subject}</span><br /><span className="soft small">{s.room || 'No room'}</span></span>
              </button>
            ))}
          </div>
        </div>
      ))}
      {replacing && <p className="soft small">This replaces your current timetable. Attendance you’ve already marked stays.</p>}
      <div className="sheet-f">
        <button className="btn" onClick={onBack}>Back</button>
        <button className="btn main" disabled={needGroup || bad || !shown.length} onClick={() => onSave(shown, periods === 'n')}>
          {needGroup ? 'Choose your batch first' : bad ? 'Fix the times first' : 'Use this timetable'}
        </button>
      </div>
    </div>
  );
}
