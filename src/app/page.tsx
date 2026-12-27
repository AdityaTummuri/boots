'use client';
import { Settings } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { CatchUp, ClassRow, classesLeft, ExtraClass, MarkButtons } from '@/components/classes';
import { TaskRow } from '@/components/tasks';
import { plural } from '@/components/ui';
import { UpdateBanner } from '@/components/update';
import { APP } from '@/lib/brand';
import { live } from '@/lib/model';
import { hasClasses } from '@/lib/native';
import { addDays, fmtPct, fmtTime, ifMissed, isOff, midDate, nextClass, overall, Session, sessionsOn, subjectStats, termOver, toDate, unmarkedBefore, ymd } from '@/lib/schedule';
import { markMany, put, remove, toast, useData, useNow } from '@/lib/store';

function Next({ s, now, today }: { s: Session; now: Date; today: string }) {
  const mins = Math.ceil((toDate(s.date, s.start).getTime() - now.getTime()) / 60_000);
  const started = mins <= 0;
  const skip = ifMissed(useData(), s);
  const when = started ? 'Happening now' : s.date !== today ? `Next class, ${midDate(s.date, today)}`
    : mins < 60 ? `Next class, in ${mins} min` : `Next class, in ${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ''}`;
  return (
    <div className="label">
      <div className="when">{when}</div>
      <div className="what">{s.subject.name}</div>
      <dl>
        <div><dt>Where</dt><dd>{s.room || 'No room set'}</dd></div>
        <div><dt>When</dt><dd>{fmtTime(s.start)} – {fmtTime(s.end)}</dd></div>
      </dl>
      {started ? <div style={{ marginTop: 18 }}><MarkButtons s={s} /></div>
        : skip && <p className="soft" style={{ marginTop: 16 }}>Missing it would put you at {fmtPct(skip.pct)}{skip.state === 'low' ? `, below your ${skip.min}%` : ''}.</p>}
    </div>
  );
}

export default function Today() {
  const data = useData(), { now, today, time } = useNow();
  const [sheet, setSheet] = useState<'catch' | 'extra' | null>(null);
  const list = sessionsOn(data, today), next = nextClass(data, now);
  const old = unmarkedBefore(data, today);
  const left = list.filter((s) => s.end > time && s.status !== 'cancelled').length;
  const off = isOff(data, today), over = termOver(data, today);
  const open = list.filter((s) => !s.status), begun = open.filter((s) => s.start <= time);
  const soon = addDays(today, 3);
  const due = live(data.tasks).filter((t) => t.due && t.due <= soon && (!t.done || ymd(new Date(t.at)) === today)).sort((a, b) => a.due!.localeCompare(b.due!));
  const o = overall(data);
  const low = live(data.subjects).map((s) => ({ s, st: subjectStats(data, s) })).filter((x) => x.st.state === 'low').sort((a, b) => a.st.pct! - b.st.pct!);
  const any = hasClasses(data);

  return (
    <main>
      <header className="head">
        <div>
          <h1>{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</h1>
          <p className="soft">{off ? 'Day off' : left ? `${classesLeft(left)} left today` : list.length ? 'Classes are done for today' : over && any ? 'The term is over' : 'No classes today'}</p>
        </div>
        <Link className="icon set" href="/settings" aria-label="Settings"><Settings size={23} /></Link>
      </header>
      <UpdateBanner />
      <div className="split">
        <div>
          {!any && !list.length ? (
            <div className="empty"><h2>Add your timetable to get started</h2><p className="soft">Take a photo of it and {APP} will set up your classes.</p><Link className="btn main" href="/plan?add">Add timetable</Link></div>
          ) : next && <Next s={next} now={now} today={today} />}
          {over && any && (
            <Link className="item note" style={{ marginTop: 16, textDecoration: 'none' }} href="/attendance#term">
              <span className="grow">Classes stopped after <b>{midDate(data.settings.termEnd!, today)}</b>, your last day of term</span><span className="link">Change</span>
            </Link>
          )}
          {old.length > 0 && (
            <button className="item note" style={{ marginTop: 16 }} onClick={() => setSheet('catch')}>
              <span className="grow"><b>{classesLeft(old.length)}</b> from earlier {old.length === 1 ? 'isn’t' : 'aren’t'} marked</span><span className="link">Mark</span>
            </button>
          )}
          {(any || list.length > 0) && (
            <section>
              <div className="sec"><h2>Classes</h2>
                <span className="row">
                  {off ? <button className="link small" onClick={() => remove('holidays', today)}>Undo day off</button>
                    : open.length > 0 && <button className="link small" onClick={() => { put('holidays', { id: today }); toast('Marked as a day off', () => remove('holidays', today)); }}>Day off</button>}
                  <button className="link small" onClick={() => setSheet('extra')}>Add one-off</button>
                </span>
              </div>
              {list.length ? <ul className="day">{list.map((s) => <ClassRow key={s.id} s={s} warn={s.id !== next?.id} buttons={!(s.id === next?.id && s.start <= time)} />)}</ul> : <p className="soft">{off ? 'You marked today as a day off.' : over && any ? 'Nothing scheduled: the term has ended.' : 'Nothing scheduled today.'}</p>}
              {begun.length > 1 && (
                <div style={{ marginTop: 18 }}>
                  <button className="btn s" onClick={() => { markMany(begun, 'present'); toast(`${classesLeft(begun.length)} marked present`, () => markMany(begun, null)); }}>Mark {begun.length === open.length ? 'all' : `the first ${begun.length}`} present</button>
                </div>
              )}
            </section>
          )}
        </div>
        <div>
          {o.pct !== null && (
            <section>
              <div className="sec"><h2>Attendance</h2><Link className="link small" href="/attendance">See all</Link></div>
              <p><b>{fmtPct(o.pct)}</b> overall. {low.length ? `${plural(low.length, 'subject')} below the minimum:` : 'Every subject is above the minimum.'}</p>
              <ul>{low.slice(0, 4).map(({ s, st }) => <li key={s.id} className="row between" style={{ marginTop: 10 }}><span className="grow">{s.name}</span><span className="bad name">{st.mustAttend === Infinity ? 'Can’t recover' : `Attend next ${st.mustAttend}`}</span></li>)}</ul>
            </section>
          )}
          <section>
            <div className="sec"><h2>Due soon</h2><Link className="link small" href="/plan?tasks">All tasks</Link></div>
            {due.length ? <ul className="list">{due.map((t) => <TaskRow key={t.id} t={t} />)}</ul> : <p className="soft">Nothing due in the next three days.</p>}
          </section>
        </div>
      </div>
      {sheet === 'catch' && <CatchUp onClose={() => setSheet(null)} />}
      {sheet === 'extra' && <ExtraClass onClose={() => setSheet(null)} />}
    </main>
  );
}
