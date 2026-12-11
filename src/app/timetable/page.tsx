'use client';

import React from 'react';
import { CalendarDays, AlertCircle } from 'lucide-react';
import { WeeklyGrid } from '@/components/timetable/WeeklyGrid';

export default function TimetablePage() {
  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] uppercase tracking-wider mb-1">
          <CalendarDays className="w-3.5 h-3.5" /> Weekly Schedule
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
          Timetable Manager
        </h1>
        <p className="text-sm text-[var(--ink-secondary)] mt-0.5">
          Structured recurring weekly slots and one-off class occurrences.
        </p>
      </div>

      <div className="bg-[var(--bg-surface)] p-3.5 rounded-xl border border-[var(--border-hairline)] text-xs text-[var(--ink-secondary)] flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 shrink-0 text-[var(--accent-primary)] mt-0.5" />
        <div>
          <strong className="font-semibold text-[var(--ink-primary)]">Non-Destructive Principle:</strong>{' '}
          Updating timetable slots defines future occurrences without overwriting historical attendance records.
        </div>
      </div>

      <WeeklyGrid />
    </div>
  );
}
