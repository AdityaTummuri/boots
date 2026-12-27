'use client';
import { ReactNode, useEffect, useState } from 'react';
import { setSettings, useStore } from '@/lib/store';
import { Field } from './ui';

/**
 * The last day of classes. Typing a year on a laptop passes through dates like 0002-03-26,
 * so the field keeps its own text and only saves a date that could be a real term.
 */
export function TermEnd({ hint }: { hint?: ReactNode }) {
  const saved = useStore((s) => s.data.settings.termEnd);
  const [value, setValue] = useState(saved ?? '');
  useEffect(() => setValue(saved ?? ''), [saved]); // follows the other screen, and other devices
  return (
    <Field label="Last day of classes" hint={hint}>
      <input className="in" type="date" value={value} onChange={(e) => {
        const v = e.target.value;
        setValue(v);
        if (!v) setSettings({ termEnd: null });
        else if (v >= '2000-01-01' && v <= '2100-12-31') setSettings({ termEnd: v });
      }} />
    </Field>
  );
}
