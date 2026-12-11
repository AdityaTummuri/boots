'use client';

import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Plus,
  Trash2,
  BookOpen,
} from 'lucide-react';
import { ClassType } from '@/lib/types';
import { useStudentData } from '@/lib/storage/data-store';

const DAYS = [
  { dayIndex: 1, name: 'Monday', short: 'Mon' },
  { dayIndex: 2, name: 'Tuesday', short: 'Tue' },
  { dayIndex: 3, name: 'Wednesday', short: 'Wed' },
  { dayIndex: 4, name: 'Thursday', short: 'Thu' },
  { dayIndex: 5, name: 'Friday', short: 'Fri' },
  { dayIndex: 6, name: 'Saturday', short: 'Sat' },
];

export function WeeklyGrid() {
  const {
    timetableEntries,
    subjects,
    addTimetableEntry,
    deleteTimetableEntry,
    timetableVersion,
    showToast,
  } = useStudentData();

  const [activeDay, setActiveDay] = useState<number>(() => {
    const d = new Date().getDay();
    return d >= 1 && d <= 6 ? d : 1;
  });
  const [showAddModal, setShowAddModal] = useState(false);

  const [newSubjectId, setNewSubjectId] = useState<string>(subjects[0]?.id || '');
  const [newDayOfWeek, setNewDayOfWeek] = useState<number>(1);
  const [newStartTime, setNewStartTime] = useState<string>('09:00');
  const [newEndTime, setNewEndTime] = useState<string>('10:00');
  const [newClassType, setNewClassType] = useState<ClassType>('LECTURE');
  const [newRoom, setNewRoom] = useState<string>('Hall 101');

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectId) return;

    await addTimetableEntry({
      subject_id: newSubjectId,
      day_of_week: newDayOfWeek,
      start_time: newStartTime,
      end_time: newEndTime,
      class_type: newClassType,
      room: newRoom,
      is_active: true,
    });

    showToast('Timetable slot added');
    setShowAddModal(false);
  };

  const getEntriesForDay = (dayIndex: number) => {
    return timetableEntries
      .filter((e) => e.day_of_week === dayIndex && e.is_active)
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
  };

  const getTypeBadge = (type: ClassType) => {
    switch (type) {
      case 'LAB':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-500/12 text-indigo-700 dark:text-indigo-400">
            LAB
          </span>
        );
      case 'TUTORIAL':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/12 text-amber-700 dark:text-amber-400">
            TUTORIAL
          </span>
        );
      case 'EXTRA':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-500/12 text-rose-700 dark:text-rose-400">
            EXTRA
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-teal-500/12 text-teal-700 dark:text-teal-400">
            LECTURE
          </span>
        );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 rounded-xl">
        <div>
          <h2 className="text-sm font-semibold text-[var(--ink-primary)] flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[var(--accent-primary)]" />
            {timetableVersion?.version_name || 'Active Timetable'}
          </h2>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Effective {timetableVersion?.effective_from} to{' '}
            {timetableVersion?.effective_until || 'End of Semester'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setNewDayOfWeek(activeDay);
            setShowAddModal(true);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-semibold transition-colors self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" /> Add Slot
        </button>
      </div>

      {/* Day Selector */}
      <div className="flex items-center gap-1.5 p-1.5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl overflow-x-auto">
        {DAYS.map((day) => {
          const count = getEntriesForDay(day.dayIndex).length;
          const isActive = activeDay === day.dayIndex;

          return (
            <button
              key={day.dayIndex}
              type="button"
              onClick={() => setActiveDay(day.dayIndex)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0 ${
                isActive
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)] font-semibold'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <span>{day.name}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  isActive
                    ? 'bg-white/20 text-[var(--bg-surface)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--ink-muted)]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Slots */}
      <div className="space-y-2.5">
        {getEntriesForDay(activeDay).length === 0 ? (
          <div className="p-8 text-center bg-[var(--bg-surface)] border border-dashed border-[var(--border-strong)] rounded-xl text-[var(--ink-muted)] text-xs">
            No classes scheduled for {DAYS.find((d) => d.dayIndex === activeDay)?.name}.
          </div>
        ) : (
          getEntriesForDay(activeDay).map((entry) => {
            const subject = subjects.find((s) => s.id === entry.subject_id);

            return (
              <div
                key={entry.id}
                className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] p-4 rounded-xl flex items-center justify-between gap-4 transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-center min-w-[96px] shrink-0">
                    <div className="text-xs font-mono font-bold text-[var(--ink-primary)] flex items-center justify-center gap-1 tabular-nums">
                      <Clock className="w-3 h-3 text-[var(--accent-primary)]" />
                      {entry.start_time}
                    </div>
                    <div className="text-[10px] font-mono text-[var(--ink-muted)] tabular-nums">
                      to {entry.end_time}
                    </div>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-[var(--accent-primary)]">
                        {subject?.subject_code || 'CLASS'}
                      </span>
                      {getTypeBadge(entry.class_type)}
                    </div>
                    <h4 className="font-semibold text-sm text-[var(--ink-primary)] mt-1 truncate">
                      {subject?.name || 'Class Session'}
                    </h4>
                    {entry.room && (
                      <p className="text-xs text-[var(--ink-muted)] flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3" />
                        {entry.room}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => deleteTimetableEntry(entry.id)}
                  title="Remove slot"
                  className="p-2 rounded-lg text-[var(--ink-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Add Slot Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl max-w-md w-full p-5 shadow-2xl">
            <h3 className="text-sm font-semibold text-[var(--ink-primary)] mb-4 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[var(--accent-primary)]" /> Add Timetable Slot
            </h3>
            <form onSubmit={handleAddEntry} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                  Subject
                </label>
                <select
                  value={newSubjectId}
                  onChange={(e) => setNewSubjectId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.subject_code} — {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">Day</label>
                  <select
                    value={newDayOfWeek}
                    onChange={(e) => setNewDayOfWeek(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
                  >
                    {DAYS.map((d) => (
                      <option key={d.dayIndex} value={d.dayIndex}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">Type</label>
                  <select
                    value={newClassType}
                    onChange={(e) => setNewClassType(e.target.value as ClassType)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
                  >
                    <option value="LECTURE">Lecture</option>
                    <option value="LAB">Lab</option>
                    <option value="TUTORIAL">Tutorial</option>
                    <option value="EXTRA">Extra</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">Start</label>
                  <input
                    type="time"
                    value={newStartTime}
                    onChange={(e) => setNewStartTime(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">End</label>
                  <input
                    type="time"
                    value={newEndTime}
                    onChange={(e) => setNewEndTime(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">Room</label>
                <input
                  type="text"
                  value={newRoom}
                  onChange={(e) => setNewRoom(e.target.value)}
                  placeholder="Hall 101"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-elevated)] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white rounded-lg"
                >
                  Save Slot
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
