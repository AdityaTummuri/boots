'use client';

import React from 'react';
import { FileText, UploadCloud, FolderCheck, HardDrive, CheckCircle2 } from 'lucide-react';

export default function DocumentsPage() {
  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] uppercase tracking-wider mb-1">
          <FileText className="w-3.5 h-3.5" /> Study Files
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
          Knowledge Base
        </h1>
        <p className="text-sm text-[var(--ink-secondary)] mt-0.5">
          Organize syllabus PDFs, lecture notes, and exam schedules alongside your timetable.
        </p>
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-8 text-center max-w-2xl mx-auto space-y-4">
        <div className="w-12 h-12 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--accent-primary)] flex items-center justify-center mx-auto">
          <UploadCloud className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-[var(--ink-primary)]">
          Document Workspace
        </h3>
        <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
          Connect syllabi, lab manuals, and study notes to keep course milestones aligned with your
          weekly schedule and tasks.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 text-left">
          <div className="p-3.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
            <FolderCheck className="w-4 h-4 text-emerald-500 mb-1.5" />
            <h4 className="text-xs font-semibold text-[var(--ink-primary)]">Syllabus Index</h4>
            <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
              Track course units and exam milestones
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
            <HardDrive className="w-4 h-4 text-[var(--accent-primary)] mb-1.5" />
            <h4 className="text-xs font-semibold text-[var(--ink-primary)]">Drive Links</h4>
            <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
              Reference shared folders and handouts
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
            <CheckCircle2 className="w-4 h-4 text-[var(--accent-amber)] mb-1.5" />
            <h4 className="text-xs font-semibold text-[var(--ink-primary)]">Local First</h4>
            <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
              Never blocks timetable or attendance speed
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
