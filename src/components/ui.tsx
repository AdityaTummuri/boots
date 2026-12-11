'use client';
import { X } from 'lucide-react';
import { ReactNode, useEffect, useRef } from 'react';

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; d.close(); };
  }, []);
  return (
    <dialog ref={ref} aria-label={title}
      onCancel={(e) => { if (e.target === ref.current) { e.preventDefault(); onClose(); } }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="sheet-h">
        <h2>{title}</h2>
        <button type="button" className="icon" onClick={onClose} aria-label="Close"><X size={22} /></button>
      </div>
      <div className="sheet-b">{children}</div>
    </dialog>
  );
}

/** Closes the top sheet, as Android's back button should. Returns false if none is open. */
export function closeTopSheet() {
  const open = document.querySelectorAll('dialog[open]');
  const top = open[open.length - 1];
  top?.dispatchEvent(new Event('cancel', { cancelable: true }));
  return !!top;
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{hint && <span className="hint">{hint}</span>}</label>;
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, text]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>)}
    </div>
  );
}

export const plural = (n: number, one: string, many = one + (one.endsWith('s') ? 'es' : 's')) => `${n} ${n === 1 ? one : many}`;
