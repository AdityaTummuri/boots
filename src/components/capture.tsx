'use client';
import { Mic } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { addIdea, addTask, closeCapture, toast } from '@/lib/store';
import { Sheet } from './ui';

interface Recog { lang: string; interimResults: boolean; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: () => void; start(): void; stop(): void }

export function Capture({ prefill }: { prefill: string }) {
  const [text, setText] = useState(prefill);
  const [recog, setRecog] = useState<Recog | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { box.current?.focus(); }, []);
  useEffect(() => () => recog?.stop(), [recog]);
  const w = window as unknown as Record<string, (new () => Recog) | undefined>;
  const Speech = w.SpeechRecognition ?? w.webkitSpeechRecognition;

  function listen() {
    if (recog) return recog.stop();
    const r = new Speech!(), before = text.trim();
    r.lang = navigator.language; r.interimResults = true;
    r.onresult = (e) => setText([before, Array.from(e.results, (x) => x[0].transcript).join('')].filter(Boolean).join(' '));
    r.onend = () => setRecog(null);
    r.onerror = () => { setRecog(null); toast('Couldn’t hear you. Check microphone access.'); };
    r.start(); setRecog(r);
  }
  const save = (task: boolean) => {
    const t = text.trim();
    if (!t) return;
    if (task) addTask({ title: t, due: null, subjectId: null }); else addIdea(t);
    toast(task ? 'Task saved' : 'Idea saved');
    closeCapture();
  };
  return (
    <Sheet title="New idea" onClose={closeCapture}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); save(false); }}>
        <textarea ref={box} className="in" rows={5} aria-label="Your idea" placeholder="What’s on your mind?" value={text} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(false); } }} />
        <div className="row">
          {Speech && <button type="button" className="btn" onClick={listen} aria-pressed={!!recog}><Mic size={19} className={recog ? 'bad' : ''} />{recog ? 'Stop' : 'Speak'}</button>}
          <span className="grow" />
          <button type="button" className="btn" disabled={!text.trim()} onClick={() => save(true)}>Save as task</button>
          <button className="btn main" disabled={!text.trim()}>Save</button>
        </div>
      </form>
    </Sheet>
  );
}
