'use client';

import React from 'react';
import { Cpu, ShieldCheck, Terminal, Check } from 'lucide-react';
import { useStudentData } from '@/lib/storage/data-store';
import { formatAttendanceSummary } from '@/lib/attendance-engine';

export default function CompanionPage() {
  const { subjects, subjectStats } = useStudentData();

  const sampleToolOutput = subjects
    .map((s) => {
      const stats = subjectStats[s.id];
      return stats ? formatAttendanceSummary(stats) : null;
    })
    .filter(Boolean)
    .join('\n');

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] uppercase tracking-wider mb-1">
          <Terminal className="w-3.5 h-3.5" /> Deterministic Tools
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
          Tool Console
        </h1>
        <p className="text-sm text-[var(--ink-secondary)] mt-0.5">
          Live deterministic attendance tool outputs for BYOK AI providers.
        </p>
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[var(--accent-primary)]" />
          <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
            Zero LLM Math Delegation
          </h2>
        </div>
        <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
          All attendance percentages, consecutive skip margins, and recovery counts are computed
          in pure TypeScript rather than estimated by language models.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="p-3.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] font-mono text-xs">
            <span className="text-[var(--accent-primary)] font-semibold block mb-1">
              get_attendance_summary()
            </span>
            <span className="text-[var(--ink-muted)] text-[11px]">
              Returns verified attended, conducted, percentage, and safe skip counts.
            </span>
          </div>

          <div className="p-3.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] font-mono text-xs">
            <span className="text-[var(--accent-primary)] font-semibold block mb-1">
              simulate_absences(x, y)
            </span>
            <span className="text-[var(--ink-muted)] text-[11px]">
              Runs exact projection math matching simulateAttendance().
            </span>
          </div>
        </div>
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--ink-primary)] flex items-center gap-2">
            <Terminal className="w-4 h-4 text-emerald-500" />
            Live Output (<code className="font-mono text-[var(--accent-primary)]">get_attendance_summary</code>)
          </span>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-mono flex items-center gap-1">
            <Check className="w-3 h-3" /> Verified
          </span>
        </div>
        <pre className="p-3.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[11px] font-mono text-[var(--ink-secondary)] whitespace-pre-wrap leading-relaxed overflow-x-auto">
          {sampleToolOutput || 'No subjects loaded.'}
        </pre>
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-5 space-y-2">
        <div className="flex items-center gap-2 text-[var(--accent-primary)]">
          <Cpu className="w-4 h-4" />
          <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
            Offline-First Guarantee
          </h3>
        </div>
        <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
          Even when external AI providers are offline or unconfigured, Boots remains 100%
          functional across attendance, timetable, tasks, Idea Vault, and Android widgets.
        </p>
      </div>
    </div>
  );
}
