'use client';
import { useEffect, useState } from 'react';
import { DaysOffList } from '@/components/days-off';
import { ImportTimetable } from '@/components/import-timetable';
import { SlotSheet } from '@/components/slot-sheet';
import { Tasks } from '@/components/tasks';
import { Seg, Sheet } from '@/components/ui';
import { live, Slot } from '@/lib/model';
import { DAYS, dayOf, fmtTime } from '@/lib/schedule';
import { toast, useData, useNow } from '@/lib/store';

export default function Plan() {
  const data = useData(), { today } = useNow();
  const [tab, setTab] = useState<'timetable' | 'tasks' | 'off'>('timetable');
  const [day, setDay] = useState(() => dayOf(today));
  const [sheet, setSheet] = useState<{ slot: Slot | null; day: number } | null>(null);
  const [importing, setImporting] = useState(false);
  useEffect(() => {
    const q = location.search;
    if (q.includes('tasks')) setTab('tasks');
    if (q.includes('off')) setTab('off');
    if (q.includes('add')) setImporting(true);
    if (q) history.replaceState(null, '', location.pathname);
  }, []);
  const slots = live(data.slots).filter((s) => (!s.until || s.until > today) && data.subjects[s.subjectId] && !data.subjects[s.subjectId].gone).sort((a, b) => a.start.localeCompare(b.start));
  const days = [1, 2, 3, 4, 5, 6, 0].filter((d) => (d > 0 && d < 6) || slots.some((s) => s.day === d));
  const shown = days.includes(day) ? day : 1;
  const name = (s: Slot) => data.subjects[s.subjectId].name;

  return (
    <main>
      <header className="head"><h1>Plan</h1></header>
      <div style={{ maxWidth: 420 }}><Seg label="Show" value={tab} onChange={setTab} options={[['timetable', 'Timetable'], ['tasks', 'Tasks'], ['off', 'Days off']]} /></div>
      {tab === 'tasks' ? <Tasks /> : tab === 'off' ? <DaysOffList /> : !slots.length ? (
        <div className="empty" style={{ marginTop: 20 }}>
          <h2>No timetable yet</h2><p className="soft">Add a photo of your timetable, or enter classes one at a time.</p>
          <div className="row wrap"><button className="btn main" onClick={() => setImporting(true)}>Add from photo</button><button className="btn" onClick={() => setSheet({ slot: null, day: 1 })}>Add a class</button></div>
        </div>
      ) : (
        <>
          <div className="days" role="group" aria-label="Day">{days.map((d) => <button key={d} aria-pressed={d === shown} aria-label={DAYS[d]} onClick={() => setDay(d)}>{DAYS[d].slice(0, 3)}</button>)}</div>
          <div className="one-day list">
            {slots.filter((s) => s.day === shown).map((s) => (
              <button key={s.id} className="item" style={{ borderTop: '1px solid var(--line)' }} onClick={() => setSheet({ slot: s, day: s.day })}>
                <span className="small soft" style={{ width: 74, whiteSpace: 'nowrap' }}>{fmtTime(s.start)}<br />{fmtTime(s.end)}</span>
                <span className="grow"><span className="name">{name(s)}</span>{s.room && <><br /><span className="soft small">{s.room}</span></>}</span>
              </button>
            ))}
            {!slots.some((s) => s.day === shown) && <p className="soft" style={{ border: 0 }}>No classes on {DAYS[shown]}.</p>}
          </div>
          <div className="week">
            {days.map((d) => (
              <div key={d}><h3>{DAYS[d]}</h3>
                {slots.filter((s) => s.day === d).map((s) => (
                  <button key={s.id} className="slot" onClick={() => setSheet({ slot: s, day: d })}><span className="soft small">{fmtTime(s.start)}</span><br /><span className="name">{name(s)}</span>{s.room && <><br /><span className="soft small">{s.room}</span></>}</button>
                ))}
              </div>
            ))}
          </div>
          <div className="row wrap" style={{ marginTop: 24 }}>
            <button className="btn" onClick={() => setSheet({ slot: null, day: shown })}>Add a class</button>
            <button className="btn" onClick={() => setImporting(true)}>Replace timetable</button>
          </div>
        </>
      )}
      {sheet && <SlotSheet {...sheet} onClose={() => setSheet(null)} />}
      {importing && <Sheet title="Add your timetable" onClose={() => setImporting(false)}><ImportTimetable onDone={() => { setImporting(false); toast('Timetable saved'); }} /></Sheet>}
    </main>
  );
}
