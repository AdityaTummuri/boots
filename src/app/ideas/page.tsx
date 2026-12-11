'use client';
import { ListTodo, Pin, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Sheet } from '@/components/ui';
import { Idea, live } from '@/lib/model';
import { fmtDate, midDate, ymd } from '@/lib/schedule';
import { addTask, openCapture, put, remove, removeWithUndo, toast, useData, useNow } from '@/lib/store';

export default function Ideas() {
  const data = useData(), { today } = useNow();
  const [q, setQ] = useState(''), [edit, setEdit] = useState<Idea | null>(null);
  const all = live(data.ideas).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.created - a.created);
  const list = all.filter((i) => i.text.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <main className="narrow">
      <header className="head"><h1>Ideas</h1></header>
      {!all.length ? <div className="empty"><h2>Catch your first idea</h2><p className="soft">Tap the + on any screen, before you forget it.</p><button className="btn main" onClick={() => openCapture()}>Write an idea</button></div> : (
        <>
          <input className="in" type="search" aria-label="Search ideas" placeholder="Search ideas" value={q} onChange={(e) => setQ(e.target.value)} />
          <ul className="list" style={{ marginTop: 20 }}>
            {list.map((i) => (
              <li key={i.id} className="idea">
                <button className="txt" onClick={() => setEdit(i)}>{i.text}</button>
                <div className="row between">
                  <span className="soft small">{i.pinned ? `Pinned, ${midDate(ymd(new Date(i.created)), today)}` : fmtDate(ymd(new Date(i.created)), today)}</span>
                  <span className="row" style={{ gap: 0 }}>
                    <button className={`icon ${i.pinned ? 'on' : ''}`} aria-pressed={i.pinned} aria-label="Pin" title="Pin" onClick={() => put('ideas', { ...i, pinned: !i.pinned })}><Pin size={19} /></button>
                    <button className="icon" aria-label="Turn into a task" title="Turn into a task" onClick={() => { addTask({ title: i.text, due: null, subjectId: null }); remove('ideas', i.id); toast('Moved to tasks'); }}><ListTodo size={20} /></button>
                    <button className="icon" aria-label="Delete" title="Delete" onClick={() => removeWithUndo('ideas', i.id, 'Idea deleted')}><Trash2 size={19} /></button>
                  </span>
                </div>
              </li>
            ))}
          </ul>
          {!list.length && <p className="soft">No ideas match “{q}”.</p>}
        </>
      )}
      {edit && <Edit i={edit} onClose={() => setEdit(null)} />}
    </main>
  );
}

function Edit({ i, onClose }: { i: Idea; onClose: () => void }) {
  const [text, setText] = useState(i.text);
  return (
    <Sheet title="Edit idea" onClose={onClose}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { put('ideas', { ...i, text: text.trim() }); onClose(); } }}>
        <textarea className="in" rows={7} aria-label="Your idea" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn main" disabled={!text.trim()}>Save</button>
      </form>
    </Sheet>
  );
}
