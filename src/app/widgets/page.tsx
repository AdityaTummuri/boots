'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Lightbulb,
  MapPin,
  Mic,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sun,
  Moon,
  X,
  CheckSquare,
  Square,
  Plus,
} from 'lucide-react';
import { useStudentData } from '@/lib/storage/data-store';

type WidgetTheme = 'dark' | 'light';
type MaterialAccent = 'teal' | 'amber' | 'indigo' | 'mono';

const ACCENTS: Record<
  MaterialAccent,
  { name: string; pill: string; bg: string; text: string; bar: string }
> = {
  teal: {
    name: 'Sage Teal',
    pill: 'bg-teal-600 text-white',
    bg: 'bg-teal-500/15',
    text: 'text-teal-600 dark:text-teal-400',
    bar: 'bg-teal-500',
  },
  amber: {
    name: 'Warm Amber',
    pill: 'bg-amber-600 text-white',
    bg: 'bg-amber-500/15',
    text: 'text-amber-600 dark:text-amber-400',
    bar: 'bg-amber-500',
  },
  indigo: {
    name: 'Slate Indigo',
    pill: 'bg-indigo-600 text-white',
    bg: 'bg-indigo-500/15',
    text: 'text-indigo-600 dark:text-indigo-400',
    bar: 'bg-indigo-500',
  },
  mono: {
    name: 'Monochrome',
    pill: 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900',
    bg: 'bg-zinc-500/15',
    text: 'text-zinc-700 dark:text-zinc-300',
    bar: 'bg-zinc-600 dark:bg-zinc-300',
  },
};

export default function WidgetsPage() {
  const {
    overallStats,
    profile,
    subjects,
    subjectStats,
    todayOccurrences,
    timetableEntries,
    tasks,
    ideas,
    addIdea,
    markAttendance,
    toggleTask,
    openQuickCapture,
    showToast,
  } = useStudentData();

  const [widgetTheme, setWidgetTheme] = useState<WidgetTheme>('dark');
  const [accent, setAccent] = useState<MaterialAccent>('teal');
  const [widgetIdeaInput, setWidgetIdeaInput] = useState('');

  // Interactive Focus Timer state for the 2x2 Focus Widget
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const nextPendingClass =
    todayOccurrences.find((o) => o.status === 'PENDING') || todayOccurrences[0];

  const nextClassInfo = (() => {
    if (nextPendingClass) {
      const matchedSlot = timetableEntries.find(
        (e) => e.id === nextPendingClass.timetable_entry_id
      );
      return {
        what: nextPendingClass.subject?.name || 'Scheduled Class',
        code: nextPendingClass.subject?.subject_code || 'CLASS',
        type: matchedSlot?.class_type || 'LECTURE',
        where: matchedSlot?.room || nextPendingClass.notes || 'Room TBA',
        when: `Today · ${nextPendingClass.start_time} – ${nextPendingClass.end_time}`,
        status: nextPendingClass.status,
        occurrenceId: nextPendingClass.id,
      };
    }

    // Fallback to next upcoming timetable slot across the week
    const todayDay = new Date().getDay();
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    for (let offset = 1; offset <= 7; offset++) {
      const targetDay = (todayDay + offset) % 7;
      const slots = timetableEntries
        .filter((e) => e.day_of_week === targetDay && e.is_active)
        .sort((a, b) => a.start_time.localeCompare(b.start_time));
      if (slots.length > 0) {
        const slot = slots[0];
        const sub = subjects.find((s) => s.id === slot.subject_id);
        return {
          what: sub?.name || 'Scheduled Class',
          code: sub?.subject_code || 'CLASS',
          type: slot.class_type,
          where: slot.room || 'Room TBA',
          when: `${offset === 1 ? 'Tomorrow' : dayNames[targetDay]} · ${slot.start_time} – ${slot.end_time}`,
          status: 'UPCOMING',
          occurrenceId: null,
        };
      }
    }
    return null;
  })();

  const activeTasks = tasks.filter((t) => t.status !== 'COMPLETED').slice(0, 3);
  const pinnedOrLatestIdea = ideas.find((i) => i.is_pinned && !i.is_archived) || ideas[0];

  const atRiskCount = Object.values(subjectStats).filter(
    (s) => s.healthStatus === 'BELOW_THRESHOLD' || s.healthStatus === 'NEAR_THRESHOLD'
  ).length;

  const isDark = widgetTheme === 'dark';
  const surfaceClass = isDark
    ? 'bg-[#17191d] text-[#f4f4f5] border-[#2a2e36]'
    : 'bg-[#fcfbf8] text-[#18181b] border-[#e3e0d7]';
  const innerCardClass = isDark
    ? 'bg-[#21242a] border-[#2f343d]'
    : 'bg-[#f2efe8] border-[#e4e0d5]';
  const mutedClass = isDark ? 'text-zinc-400' : 'text-zinc-500';
  const currentAccent = ACCENTS[accent];

  const handleWidgetIdeaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!widgetIdeaInput.trim()) return;
    await addIdea({
      content: widgetIdeaInput.trim(),
      tag: 'RANDOM',
      source: 'WIDGET',
    });
    setWidgetIdeaInput('');
  };

  const copyGlanceSnippet = () => {
    const snippet = `// Boots Android Glance Widget Snapshot (JSON)
${JSON.stringify(
  {
    app: 'Boots',
    overallAttendance: overallStats.overallPercentage,
    targetAttendance: profile.default_min_attendance,
    nextClass: nextClassInfo
      ? {
          what: `${nextClassInfo.code} — ${nextClassInfo.what}`,
          where: nextClassInfo.where,
          when: nextClassInfo.when,
          status: nextClassInfo.status,
        }
      : null,
    pinnedIdea: pinnedOrLatestIdea?.content || null,
    pendingTasks: activeTasks.length,
  },
  null,
  2
)}`;
    navigator.clipboard.writeText(snippet);
    showToast('Widget snapshot JSON copied');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--border-hairline)]">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-primary)] uppercase tracking-wider mb-1">
            <Smartphone className="w-3.5 h-3.5" /> Material You · Interactive Preview
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
            Android Home Screen Widgets
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] mt-0.5">
            Live interactive widgets powered by your data, plus Android PWA shortcuts &amp; Jetpack Glance templates.
          </p>
        </div>

        {/* Widget Studio Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg p-1 bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => setWidgetTheme('light')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                widgetTheme === 'light'
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" /> Light
            </button>
            <button
              type="button"
              onClick={() => setWidgetTheme('dark')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                widgetTheme === 'dark'
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" /> Dark
            </button>
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
            {(Object.keys(ACCENTS) as MaterialAccent[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setAccent(key)}
                title={ACCENTS[key].name}
                className={`w-4 h-4 rounded-full ${ACCENTS[key].bar} transition-transform ${
                  accent === key ? 'scale-125 ring-2 ring-[var(--ink-primary)] ring-offset-1' : 'opacity-60 hover:opacity-100'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Widgets Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Widget 1: Quick Idea Taker (4x1 / 4x2) */}
        <div className="lg:col-span-7 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] px-1">
            <span className="font-semibold text-[var(--ink-primary)]">1. Instant Idea Taker Widget</span>
            <span className="font-mono">4×1 · Quick Capture</span>
          </div>
          <div className={`rounded-[26px] border p-4 shadow-md transition-colors ${surfaceClass}`}>
            <form onSubmit={handleWidgetIdeaSubmit} className="flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${currentAccent.pill}`}>
                <Lightbulb className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={widgetIdeaInput}
                onChange={(e) => setWidgetIdeaInput(e.target.value)}
                placeholder="Tap to jot an idea before you forget..."
                className={`flex-1 bg-transparent text-sm focus:outline-none ${
                  isDark ? 'placeholder:text-zinc-500' : 'placeholder:text-zinc-400'
                }`}
              />
              <button
                type="button"
                onClick={() => openQuickCapture('')}
                title="Open voice / full capture"
                className={`p-2 rounded-xl ${innerCardClass} border hover:opacity-80 transition-opacity`}
              >
                <Mic className="w-4 h-4" />
              </button>
              <button
                type="submit"
                disabled={!widgetIdeaInput.trim()}
                className={`px-3 py-2 rounded-xl text-xs font-semibold disabled:opacity-40 ${currentAccent.pill}`}
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            {pinnedOrLatestIdea && (
              <div className={`mt-3 pt-3 border-t ${isDark ? 'border-[#282c34]' : 'border-[#e6e2d8]'} flex items-center justify-between gap-3 text-xs`}>
                <span className={`truncate ${mutedClass}`}>
                  <strong className={isDark ? 'text-zinc-200' : 'text-zinc-800'}>Pinned:</strong>{' '}
                  {pinnedOrLatestIdea.title || pinnedOrLatestIdea.content}
                </span>
                <span className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${innerCardClass}`}>
                  {pinnedOrLatestIdea.tag}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Widget 2: Attendance Pulse (2x2) */}
        <div className="lg:col-span-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] px-1">
            <span className="font-semibold text-[var(--ink-primary)]">2. Attendance Pulse Widget</span>
            <span className="font-mono">2×2 · Live Health</span>
          </div>
          <div className={`rounded-[28px] border p-5 shadow-md transition-colors ${surfaceClass}`}>
            <div className="flex items-start justify-between">
              <div>
                <span className={`text-[11px] font-medium uppercase tracking-wider ${mutedClass}`}>
                  Overall
                </span>
                <div className="text-4xl font-bold tracking-tight tabular-nums mt-0.5">
                  {overallStats.overallPercentage.toFixed(1)}%
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                  overallStats.overallPercentage >= profile.default_min_attendance
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : 'bg-rose-500/15 text-rose-500'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {overallStats.overallPercentage >= profile.default_min_attendance ? 'On Track' : 'Deficit'}
              </span>
            </div>

            <div className={`w-full h-2 rounded-full overflow-hidden mt-3 ${isDark ? 'bg-zinc-800' : 'bg-zinc-200'}`}>
              <div
                className={`h-full rounded-full transition-all ${currentAccent.bar}`}
                style={{ width: `${Math.min(100, overallStats.overallPercentage)}%` }}
              />
            </div>

            <div className={`flex items-center justify-between text-xs mt-3 ${mutedClass}`}>
              <span className="tabular-nums">
                {overallStats.totalAttended}/{overallStats.totalConducted} attended
              </span>
              <span>
                {atRiskCount === 0
                  ? `${subjects.length} subjects safe`
                  : `${atRiskCount} near/below ${profile.default_min_attendance}%`}
              </span>
            </div>
          </div>
        </div>

        {/* Widget 3: Next Class — What, Where & When (4x2) */}
        <div className="lg:col-span-6 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] px-1">
            <span className="font-semibold text-[var(--ink-primary)]">3. Next Class (What · Where · When)</span>
            <span className="font-mono">4×2 · Live Schedule</span>
          </div>
          <div className={`rounded-[28px] border p-5 shadow-md transition-colors ${surfaceClass}`}>
            {nextClassInfo ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${currentAccent.bg} ${currentAccent.text}`}>
                        {nextClassInfo.code}
                      </span>
                      <span className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${innerCardClass}`}>
                        {nextClassInfo.type}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold truncate">
                      {nextClassInfo.what}
                    </h3>
                  </div>
                  <span className={`text-[11px] font-medium px-2.5 py-1 rounded-full border shrink-0 ${innerCardClass}`}>
                    {nextClassInfo.status}
                  </span>
                </div>

                {/* Where & When Pills */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${innerCardClass}`}>
                    <MapPin className={`w-3.5 h-3.5 shrink-0 ${currentAccent.text}`} />
                    <div className="min-w-0">
                      <span className={`block text-[10px] uppercase font-mono ${mutedClass}`}>Where</span>
                      <span className="font-medium truncate block">{nextClassInfo.where}</span>
                    </div>
                  </div>
                  <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${innerCardClass}`}>
                    <Clock className={`w-3.5 h-3.5 shrink-0 ${currentAccent.text}`} />
                    <div className="min-w-0">
                      <span className={`block text-[10px] uppercase font-mono ${mutedClass}`}>When</span>
                      <span className="font-medium font-mono tabular-nums truncate block">{nextClassInfo.when}</span>
                    </div>
                  </div>
                </div>

                {nextClassInfo.occurrenceId && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => markAttendance(nextClassInfo.occurrenceId!, 'PRESENT')}
                      className={`flex items-center justify-center gap-1.5 py-2.5 rounded-2xl text-xs font-semibold transition-opacity ${currentAccent.pill}`}
                    >
                      <Check className="w-4 h-4" /> Mark Present
                    </button>
                    <button
                      type="button"
                      onClick={() => markAttendance(nextClassInfo.occurrenceId!, 'ABSENT')}
                      className={`flex items-center justify-center gap-1.5 py-2.5 rounded-2xl text-xs font-semibold border ${innerCardClass} hover:opacity-80`}
                    >
                      <X className="w-4 h-4 text-rose-500" /> Mark Absent
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-4 text-center space-y-1">
                <p className="text-sm font-semibold">No classes scheduled</p>
                <p className={`text-xs ${mutedClass}`}>Add slots in Timetable to see upcoming classes.</p>
              </div>
            )}
          </div>
        </div>

        {/* Widget 4: Agenda & Tasks (4x3) */}
        <div className="lg:col-span-6 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] px-1">
            <span className="font-semibold text-[var(--ink-primary)]">4. Agenda &amp; Tasks Widget</span>
            <span className="font-mono">4×3 · Checklist</span>
          </div>
          <div className={`rounded-[28px] border p-5 shadow-md transition-colors ${surfaceClass}`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider">Priority Tasks</span>
              <span className={`text-xs font-mono ${mutedClass}`}>
                {activeTasks.length} open
              </span>
            </div>

            {activeTasks.length === 0 ? (
              <p className={`text-xs py-4 text-center ${mutedClass}`}>
                All caught up on tasks.
              </p>
            ) : (
              <div className="space-y-2">
                {activeTasks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleTask(t.id)}
                    className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-2xl border text-left transition-colors ${innerCardClass} hover:opacity-90`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {t.status === 'COMPLETED' ? (
                        <CheckSquare className="w-4 h-4 text-teal-500 shrink-0" />
                      ) : (
                        <Square className={`w-4 h-4 shrink-0 ${mutedClass}`} />
                      )}
                      <span className="text-xs font-medium truncate">{t.title}</span>
                    </div>
                    <span className={`text-[10px] font-mono uppercase shrink-0 ${mutedClass}`}>
                      {t.priority}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Widget 5: Focus Timer (2x2) */}
        <div className="lg:col-span-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] px-1">
            <span className="font-semibold text-[var(--ink-primary)]">5. Study Focus Timer</span>
            <span className="font-mono">2×2 · Pomodoro</span>
          </div>
          <div className={`rounded-[28px] border p-5 shadow-md flex items-center justify-between gap-4 ${surfaceClass}`}>
            <div>
              <span className={`text-[11px] font-medium uppercase tracking-wider flex items-center gap-1 ${mutedClass}`}>
                <Clock className="w-3 h-3" /> Focus Sprint
              </span>
              <div className="text-3xl font-bold font-mono tabular-nums mt-1">
                {formatTimer(secondsLeft)}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTimerRunning(!timerRunning)}
                className={`p-3 rounded-2xl ${currentAccent.pill}`}
                aria-label={timerRunning ? 'Pause timer' : 'Start timer'}
              >
                {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setSecondsLeft(25 * 60);
                }}
                className={`p-3 rounded-2xl border ${innerCardClass}`}
                aria-label="Reset timer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Android Setup & Glance Export Card */}
        <div className="lg:col-span-7 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] px-1">
            <span className="font-semibold text-[var(--ink-primary)]">Android Home &amp; Native Setup</span>
            <span className="font-mono">PWA + Jetpack Glance</span>
          </div>
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-4">
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                1. Install on Android right now (Zero build needed)
              </h3>
              <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                Open Boots in Chrome on Android and tap <strong>Add to Home screen</strong>. Long-pressing the app icon gives instant Android shortcuts for <strong>Capture Idea</strong>, <strong>Idea Vault</strong>, and <strong>Attendance</strong>. You can also share text from any Android app directly into Boots&apos;s Idea Taker.
              </p>
            </div>

            <div className="space-y-1.5 pt-3 border-t border-[var(--border-hairline)]">
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                2. Native Android Home Screen Widgets (Jetpack Glance)
              </h3>
              <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                Ready-to-compile Kotlin <code className="font-mono text-[11px]">GlanceAppWidget</code> templates for all widgets above are included in <code className="font-mono text-[11px]">android-widgets/BootsWidgets.kt</code> inside the repository.
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={copyGlanceSnippet}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy Live Widget JSON
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
