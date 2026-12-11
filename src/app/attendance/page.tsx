'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Sliders,
  History,
  FileSpreadsheet,
  Plus,
  Clock,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useStudentData } from '@/lib/storage/data-store';
import { SubjectHealthCard } from '@/components/attendance/SubjectHealthCard';
import { WhatIfSimulator } from '@/components/attendance/WhatIfSimulator';

export default function AttendancePage() {
  const {
    subjects,
    subjectStats,
    occurrences,
    auditLogs,
    addSubject,
    deleteSubject,
    profile,
    showToast,
  } = useStudentData();

  const [activeTab, setActiveTab] = useState<'cards' | 'simulator' | 'history' | 'audit'>('cards');
  const [selectedSubjectForSim, setSelectedSubjectForSim] = useState<string>(subjects[0]?.id || '');
  const [historySubjectFilter, setHistorySubjectFilter] = useState<string>('ALL');

  const [showAddSubjectModal, setShowAddSubjectModal] = useState(false);
  const [newSubName, setNewSubName] = useState('');
  const [newSubCode, setNewSubCode] = useState('');
  const [newSubSemester, setNewSubSemester] = useState('Semester 3');
  const [newSubMin, setNewSubMin] = useState<number>(profile.default_min_attendance || 80);

  const handleAddSubjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubName || !newSubCode) return;

    await addSubject({
      name: newSubName,
      subject_code: newSubCode,
      semester: newSubSemester,
      minimum_attendance_percentage: newSubMin,
    });

    showToast(`Added ${newSubCode.toUpperCase()}`);
    setNewSubName('');
    setNewSubCode('');
    setShowAddSubjectModal(false);
  };

  const handleSimulateSubject = (subjectId: string) => {
    setSelectedSubjectForSim(subjectId);
    setActiveTab('simulator');
  };

  const filteredHistory = occurrences
    .filter((o) => o.status !== 'PENDING')
    .filter((o) => (historySubjectFilter === 'ALL' ? true : o.subject_id === historySubjectFilter))
    .sort((a, b) => b.scheduled_date.localeCompare(a.scheduled_date));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--border-hairline)]">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] uppercase tracking-wider mb-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Deterministic Engine
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
            Attendance &amp; Margins
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] mt-0.5">
            Exact safe-to-skip counts, what-if projections, and non-destructive audit history.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddSubjectModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-semibold rounded-lg transition-colors self-start md:self-auto"
        >
          <Plus className="w-3.5 h-3.5" /> Add Subject
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 border-b border-[var(--border-hairline)] overflow-x-auto pb-2">
        {(
          [
            { id: 'cards', label: `Subjects (${subjects.length})`, icon: ShieldCheck },
            { id: 'simulator', label: 'What-If Simulator', icon: Sliders },
            { id: 'history', label: `History (${filteredHistory.length})`, icon: History },
            { id: 'audit', label: `Audit Log (${auditLogs.length})`, icon: FileSpreadsheet },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors shrink-0 ${
                active
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)] font-semibold'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* Subject Health Cards */}
      {activeTab === 'cards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((sub) => {
            const stats = subjectStats[sub.id];
            if (!stats) return null;
            return (
              <div key={sub.id} className="relative group">
                <SubjectHealthCard
                  stats={stats}
                  onSimulateClick={handleSimulateSubject}
                />
                {subjects.length > 1 && (
                  <button
                    type="button"
                    onClick={() => deleteSubject(sub.id)}
                    title="Remove subject"
                    className="opacity-0 group-hover:opacity-100 absolute top-3 right-3 p-1.5 rounded-md bg-[var(--bg-elevated)] text-[var(--ink-muted)] hover:text-rose-500 transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* What-If Simulator */}
      {activeTab === 'simulator' && (
        <WhatIfSimulator
          subjects={subjects}
          subjectStats={subjectStats}
          initialSubjectId={selectedSubjectForSim}
        />
      )}

      {/* History */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label htmlFor="history-subject-filter" className="text-xs text-[var(--ink-secondary)] font-medium">
              Filter by subject:
            </label>
            <select
              id="history-subject-filter"
              value={historySubjectFilter}
              onChange={(e) => setHistorySubjectFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
            >
              <option value="ALL">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.subject_code} — {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-[var(--ink-secondary)]">
                <thead className="bg-[var(--bg-elevated)] text-[var(--ink-muted)] uppercase font-semibold border-b border-[var(--border-hairline)]">
                  <tr>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-4">Time</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {filteredHistory.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-[var(--ink-muted)]">
                        No attendance history records match the filter.
                      </td>
                    </tr>
                  ) : (
                    filteredHistory.map((occ) => {
                      const sub = subjects.find((s) => s.id === occ.subject_id);
                      return (
                        <tr key={occ.id} className="hover:bg-[var(--bg-elevated)]/50 transition-colors">
                          <td className="py-3 px-4 font-mono font-medium text-[var(--ink-primary)] tabular-nums">
                            {occ.scheduled_date}
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-mono font-semibold text-[var(--ink-primary)]">
                              {sub?.subject_code}
                            </span>{' '}
                            — {sub?.name}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums">
                            {occ.start_time}–{occ.end_time}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                                occ.status === 'PRESENT'
                                  ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                                  : occ.status === 'ABSENT'
                                  ? 'bg-rose-500/12 text-rose-700 dark:text-rose-400'
                                  : 'bg-[var(--bg-elevated)] text-[var(--ink-muted)]'
                              }`}
                            >
                              {occ.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-[var(--ink-muted)] truncate max-w-xs">
                            {occ.notes || '—'}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Audit Log */}
      {activeTab === 'audit' && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-secondary)] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            <span>
              All modifications, status reversals, and attendance corrections are permanently logged.
            </span>
          </div>

          <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl divide-y divide-[var(--border-hairline)]">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--ink-primary)]">
                      {log.action}
                    </span>
                    <span className="text-[var(--ink-secondary)]">{log.entity_type}</span>
                    <span className="font-mono text-[11px] text-[var(--ink-muted)]">{log.entity_id}</span>
                  </div>
                  {log.new_value && (
                    <p className="font-mono text-[11px] text-[var(--ink-muted)]">
                      {JSON.stringify(log.new_value)}
                    </p>
                  )}
                </div>
                <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums shrink-0">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Subject Modal */}
      {showAddSubjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl max-w-md w-full p-5 shadow-2xl">
            <h3 className="text-sm font-semibold text-[var(--ink-primary)] mb-4">
              Add Subject
            </h3>
            <form onSubmit={handleAddSubjectSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                  Subject Name
                </label>
                <input
                  type="text"
                  required
                  value={newSubName}
                  onChange={(e) => setNewSubName(e.target.value)}
                  placeholder="e.g. Computer Networks"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                    Code
                  </label>
                  <input
                    type="text"
                    required
                    value={newSubCode}
                    onChange={(e) => setNewSubCode(e.target.value)}
                    placeholder="CS304"
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                    Min Attendance %
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={100}
                    value={newSubMin}
                    onChange={(e) => setNewSubMin(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                  Semester
                </label>
                <input
                  type="text"
                  value={newSubSemester}
                  onChange={(e) => setNewSubSemester(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddSubjectModal(false)}
                  className="px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-elevated)] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white rounded-lg"
                >
                  Create Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
