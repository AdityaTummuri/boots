'use client';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { live, Task } from '@/lib/model';
import { addDays, fmtDate, midDate } from '@/lib/schedule';
import { addTask, put, removeWithUndo, useData, useNow } from '@/lib/store';
import { Field, Sheet } from './ui';

export function TaskRow({ t }: { t: Task }) {
  const data = useData(), { today } = useNow();
  const [open, setOpen] = useState(false);
  const late = !t.done && t.due && t.due < today, subject = t.subjectId ? data.subjects[t.subjectId] : null;
  return (
    <li className="row">
      <input className="check" type="checkbox" checked={t.done} aria-label={`Done: ${t.title}`} onChange={() => put('tasks', { ...t, done: !t.done })} />
      <button className="item grow" onClick={() => setOpen(true)}>
        <span><span style={t.done ? { textDecoration: 'line-through', color: 'var(--soft)' } : { fontWeight: 500 }}>{t.title}</span>
          {(t.due || subject) && <><br /><span className={`small ${late ? 'bad' : 'soft'}`}>{[t.due && (late ? `Was due ${midDate(t.due, today)}` : fmtDate(t.due, today)), subject?.name].filter(Boolean).join(', ')}</span></>}
        </span>
      </button>
      {open && <TaskSheet t={t} onClose={() => setOpen(false)} />}
    </li>
  );
}

function TaskSheet({ t, onClose }: { t: Task | null; onClose: () => void }) {
  const data = useData();
  const [f, set] = useState({ title: t?.title ?? '', due: t?.due ?? '', subjectId: t?.subjectId ?? '' });
  return (
    <Sheet title={t ? 'Edit task' : 'New task'} onClose={onClose}>
      <form className="stack" onSubmit={(e) => {
        e.preventDefault();
        const x = { title: f.title.trim(), due: f.due || null, subjectId: f.subjectId || null };
        if (!x.title) return;
        if (t) put('tasks', { ...t, ...x }); else addTask(x);
        onClose();
      }}>
        <Field label="Task"><input className="in" autoFocus={!t} value={f.title} onChange={(e) => set({ ...f, title: e.target.value })} /></Field>
        <div className="two">
          <Field label="Due"><input className="in" type="date" value={f.due} onChange={(e) => set({ ...f, due: e.target.value })} /></Field>
          <Field label="Subject"><select className="in" value={f.subjectId} onChange={(e) => set({ ...f, subjectId: e.target.value })}><option value="">None</option>{live(data.subjects).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
        </div>
        <div className="row">
          {t && <button type="button" className="btn danger" onClick={() => { onClose(); removeWithUndo('tasks', t.id, 'Task deleted'); }}><Trash2 size={18} />Delete</button>}
          <button className="btn main grow" disabled={!f.title.trim()}>{t ? 'Save' : 'Add task'}</button>
        </div>
      </form>
    </Sheet>
  );
}

export function Tasks() {
  const data = useData(), { today } = useNow();
  const [adding, setAdding] = useState(false), [showDone, setShowDone] = useState(false);
  const all = live(data.tasks).sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9') || b.created - a.created);
  const open = all.filter((t) => !t.done), done = all.filter((t) => t.done).sort((a, b) => b.at - a.at);
  const week = addDays(today, 7);
  const groups: [string, Task[]][] = [
    ['Overdue', open.filter((t) => t.due && t.due < today)], ['Today', open.filter((t) => t.due === today)],
    ['This week', open.filter((t) => t.due && t.due > today && t.due <= week)], ['Later', open.filter((t) => t.due && t.due > week)],
    ['No date', open.filter((t) => !t.due)],
  ];
  return (
    <div style={{ marginTop: 20, maxWidth: 680 }}>
      <button className="btn main" onClick={() => setAdding(true)}>Add task</button>
      {!open.length && <p className="soft" style={{ marginTop: 20 }}>No tasks to do.</p>}
      {groups.map(([name, list]) => list.length > 0 && <section key={name}><h2>{name}</h2><ul className="list">{list.map((t) => <TaskRow key={t.id} t={t} />)}</ul></section>)}
      {done.length > 0 && <section><button className="link" onClick={() => setShowDone(!showDone)}>{showDone ? 'Hide' : 'Show'} done ({done.length})</button>{showDone && <ul className="list">{done.slice(0, 100).map((t) => <TaskRow key={t.id} t={t} />)}</ul>}</section>}
      {adding && <TaskSheet t={null} onClose={() => setAdding(false)} />}
    </div>
  );
}
