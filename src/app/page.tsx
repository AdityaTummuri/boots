'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle,
  Clock,
  Lightbulb,
  ListTodo,
  Mic,
  Pin,
  Plus,
  Smartphone,
} from 'lucide-react';
import Link from 'next/link';
import { useStudentData } from '@/lib/storage/data-store';
import { CheckInCard } from '@/components/attendance/CheckInCard';
import { SubjectHealthCard } from '@/components/attendance/SubjectHealthCard';
import { ClassType, IdeaTag } from '@/lib/types';

export default function DashboardPage() {
  const {
    profile,
    subjects,
    todayOccurrences,
    subjectStats,
    overallStats,
    tasks,
    ideas,
    addIdea,
    toggleTask,
    addExtraClass,
    openQuickCapture,
    isLoaded,
    todayDate,
    showToast,
  } = useStudentData();

  const [quickIdeaText, setQuickIdeaText] = useState('');
  const [quickIdeaTag, setQuickIdeaTag] = useState<IdeaTag>('RANDOM');

  const [showExtraClassModal, setShowExtraClassModal] = useState(false);
  const [extraSubId, setExtraSubId] = useState(subjects[0]?.id || '');
  const [extraStartTime, setExtraStartTime] = useState('16:00');
  const [extraEndTime, setExtraEndTime] = useState('17:00');
  const [extraClassType, setExtraClassType] = useState<ClassType>('EXTRA');
  const [extraNotes, setExtraNotes] = useState('Makeup lecture');

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-[var(--ink-muted)] text-sm flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin" />
          Loading Boots...
        </div>
      </div>
    );
  }

  const pendingClasses = todayOccurrences.filter((o) => o.status === 'PENDING');
  const activeTasks = tasks.filter((t) => t.status !== 'COMPLETED').slice(0, 4);
  const recentIdeas = ideas
    .filter((i) => !i.is_archived)
    .sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned))
    .slice(0, 3);

  const handleQuickIdea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickIdeaText.trim()) return;
    await addIdea({
      content: quickIdeaText.trim(),
      tag: quickIdeaTag,
      source: 'QUICK_CAPTURE',
    });
    setQuickIdeaText('');
  };

  const handleCreateExtraClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extraSubId) return;

    await addExtraClass({
      subjectId: extraSubId,
      date: todayDate,
      startTime: extraStartTime,
      endTime: extraEndTime,
      classType: extraClassType,
      notes: extraNotes,
    });

    showToast('Extra class added');
    setShowExtraClassModal(false);
  };

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="space-y-8">
      {/* Header & Key Metrics Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[var(--border-hairline)]">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)] uppercase tracking-wider mb-1">
            <Calendar className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> {formattedDate}
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[var(--ink-primary)]">
            Hey, {profile.display_name.split(' ')[0]}
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] mt-1">
            {pendingClasses.length > 0
              ? `${pendingClasses.length} class ${
                  pendingClasses.length === 1 ? 'check-in' : 'check-ins'
                } waiting today.`
              : 'All classes checked in for today.'}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
          <div className="px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
            <span className="text-[11px] text-[var(--ink-muted)] block">Attendance</span>
            <span
              className={`text-lg sm:text-xl font-bold tabular-nums ${
                overallStats.overallPercentage >= profile.default_min_attendance
                  ? 'text-teal-600 dark:text-teal-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {overallStats.overallPercentage.toFixed(1)}%
            </span>
          </div>

          <div className="px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
            <span className="text-[11px] text-[var(--ink-muted)] block">Target</span>
            <span className="text-lg sm:text-xl font-bold tabular-nums text-[var(--ink-primary)]">
              {profile.default_min_attendance}%
            </span>
          </div>

          <Link
            href="/widgets"
            className="px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition-colors flex flex-col justify-between"
          >
            <span className="text-[11px] text-[var(--ink-muted)] flex items-center gap-1">
              <Smartphone className="w-3 h-3 text-[var(--accent-primary)]" /> Android
            </span>
            <span className="text-xs font-semibold text-[var(--ink-primary)] flex items-center gap-1">
              Widgets <ArrowRight className="w-3 h-3" />
            </span>
          </Link>
        </div>
      </div>

      {/* Instant Idea Taker Strip */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-[var(--accent-amber)]" />
            <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
              Instant Idea Taker
            </h2>
          </div>
          <Link
            href="/ideas"
            className="text-xs font-medium text-[var(--accent-primary)] hover:underline flex items-center gap-1"
          >
            Idea Vault ({ideas.filter((i) => !i.is_archived).length}) <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <form
          onSubmit={handleQuickIdea}
          className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
        >
          <input
            type="text"
            value={quickIdeaText}
            onChange={(e) => setQuickIdeaText(e.target.value)}
            placeholder="Got an idea? Capture it right now before you forget..."
            className="flex-1 bg-transparent px-2.5 py-1.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
          />
          <div className="flex items-center gap-1.5 justify-end">
            <select
              value={quickIdeaTag}
              onChange={(e) => setQuickIdeaTag(e.target.value as IdeaTag)}
              className="px-2 py-1.5 rounded-lg text-xs bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] focus:outline-none"
            >
              <option value="RANDOM">Thought</option>
              <option value="PROJECT">Project</option>
              <option value="STUDY">Study</option>
              <option value="BUILD">Build</option>
              <option value="REMINDER">Reminder</option>
            </select>
            <button
              type="button"
              onClick={() => openQuickCapture(quickIdeaText)}
              title="Voice or full capture"
              className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <Mic className="w-3.5 h-3.5" />
            </button>
            <button
              type="submit"
              disabled={!quickIdeaText.trim()}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 text-white transition-colors"
            >
              Save
            </button>
          </div>
        </form>

        {recentIdeas.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {recentIdeas.map((idea) => (
              <Link
                key={idea.id}
                href="/ideas"
                className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-mono font-semibold uppercase px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--ink-secondary)]">
                    {idea.tag}
                  </span>
                  {idea.is_pinned && <Pin className="w-3 h-3 text-[var(--accent-amber)]" />}
                </div>
                {idea.title && (
                  <p className="text-xs font-semibold text-[var(--ink-primary)] truncate">
                    {idea.title}
                  </p>
                )}
                <p className="text-xs text-[var(--ink-secondary)] line-clamp-2 leading-relaxed">
                  {idea.content}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Today's Classes Check-In */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[var(--accent-primary)]" />
            <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
              Today&apos;s Classes
            </h2>
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--ink-secondary)]">
              {todayOccurrences.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setExtraSubId(subjects[0]?.id || '');
              setShowExtraClassModal(true);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-[var(--ink-primary)] border border-[var(--border-hairline)] rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Extra Class
          </button>
        </div>

        {todayOccurrences.length === 0 ? (
          <div className="bg-[var(--bg-surface)] border border-dashed border-[var(--border-strong)] rounded-xl p-8 text-center text-[var(--ink-muted)] text-xs">
            No classes scheduled for today. Use &quot;Extra Class&quot; to log a makeup session.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {todayOccurrences.map((occ) => (
              <CheckInCard key={occ.id} occurrence={occ} />
            ))}
          </div>
        )}
      </section>

      {/* Attendance Health Grid */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-500" />
            <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
              Subject Attendance
            </h2>
          </div>
          <Link
            href="/attendance"
            className="text-xs font-medium text-[var(--accent-primary)] hover:underline flex items-center gap-1"
          >
            Simulator &amp; Audit <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {subjects.map((sub) => {
            const stats = subjectStats[sub.id];
            if (!stats) return null;
            return <SubjectHealthCard key={sub.id} stats={stats} />;
          })}
        </div>
      </section>

      {/* Tasks */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ListTodo className="w-4 h-4 text-[var(--accent-amber)]" />
            <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
              Open Tasks
            </h2>
          </div>
          <Link
            href="/tasks"
            className="text-xs font-medium text-[var(--accent-primary)] hover:underline flex items-center gap-1"
          >
            All Tasks <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl divide-y divide-[var(--border-hairline)]">
          {activeTasks.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--ink-muted)]">
              No pending tasks.
            </div>
          ) : (
            activeTasks.map((task) => {
              const sub = subjects.find((s) => s.id === task.subject_id);
              return (
                <div
                  key={task.id}
                  className="p-3.5 flex items-center justify-between gap-4 hover:bg-[var(--bg-elevated)]/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={task.status === 'COMPLETED'}
                      onChange={() => toggleTask(task.id)}
                      className="w-4 h-4 rounded accent-[var(--accent-primary)] cursor-pointer shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {sub && (
                          <span className="text-[10px] font-mono font-semibold px-1.5 py-0.2 rounded bg-[var(--bg-elevated)] text-[var(--accent-primary)] shrink-0">
                            {sub.subject_code}
                          </span>
                        )}
                        <h4 className="text-xs font-semibold text-[var(--ink-primary)] truncate">
                          {task.title}
                        </h4>
                      </div>
                      {task.description && (
                        <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 truncate">
                          {task.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-mono uppercase font-semibold px-2 py-0.5 rounded shrink-0 ${
                      task.priority === 'CRITICAL'
                        ? 'bg-rose-500/12 text-rose-700 dark:text-rose-400'
                        : task.priority === 'HIGH'
                        ? 'bg-amber-500/12 text-amber-700 dark:text-amber-400'
                        : 'bg-[var(--bg-elevated)] text-[var(--ink-muted)]'
                    }`}
                  >
                    {task.priority}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Extra Class Modal */}
      {showExtraClassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl max-w-md w-full p-5 shadow-2xl">
            <h3 className="text-sm font-semibold text-[var(--ink-primary)] mb-4">
              Log Extra / Makeup Class
            </h3>
            <form onSubmit={handleCreateExtraClass} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                  Subject
                </label>
                <select
                  value={extraSubId}
                  onChange={(e) => setExtraSubId(e.target.value)}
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
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                    Start
                  </label>
                  <input
                    type="time"
                    value={extraStartTime}
                    onChange={(e) => setExtraStartTime(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                    End
                  </label>
                  <input
                    type="time"
                    value={extraEndTime}
                    onChange={(e) => setExtraEndTime(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                    Type
                  </label>
                  <select
                    value={extraClassType}
                    onChange={(e) => setExtraClassType(e.target.value as ClassType)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
                  >
                    <option value="EXTRA">Extra</option>
                    <option value="LECTURE">Lecture</option>
                    <option value="LAB">Lab</option>
                    <option value="TUTORIAL">Tutorial</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                    Notes
                  </label>
                  <input
                    type="text"
                    value={extraNotes}
                    onChange={(e) => setExtraNotes(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowExtraClassModal(false)}
                  className="px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-elevated)] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white rounded-lg"
                >
                  Add Class
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
