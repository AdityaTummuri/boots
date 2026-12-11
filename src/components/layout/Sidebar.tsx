'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CalendarDays,
  CheckCircle2,
  FileText,
  LayoutDashboard,
  Lightbulb,
  ListTodo,
  Monitor,
  Moon,
  Settings,
  Smartphone,
  Sun,
  Terminal,
} from 'lucide-react';
import { useStudentData } from '@/lib/storage/data-store';

const NAV_ITEMS = [
  { href: '/', label: 'Today', icon: LayoutDashboard },
  { href: '/ideas', label: 'Idea Vault', icon: Lightbulb },
  { href: '/attendance', label: 'Attendance', icon: CheckCircle2 },
  { href: '/timetable', label: 'Timetable', icon: CalendarDays },
  { href: '/tasks', label: 'Tasks', icon: ListTodo },
  { href: '/widgets', label: 'Android Widgets', icon: Smartphone },
  { href: '/documents', label: 'Knowledge Base', icon: FileText },
  { href: '/companion', label: 'Tool Console', icon: Terminal },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { profile, overallStats, ideas, tasks, theme, setTheme } = useStudentData();

  const activeIdeasCount = ideas.filter((i) => !i.is_archived).length;
  const openTasksCount = tasks.filter((t) => t.status !== 'COMPLETED').length;

  return (
    <aside className="hidden md:flex flex-col w-64 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] h-screen sticky top-0 shrink-0 select-none">
      {/* Brand Header */}
      <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <img src="/icon.svg" alt="Boots" className="w-8 h-8 rounded-lg" />
          <div>
            <span className="font-bold text-sm tracking-tight text-[var(--ink-primary)] block leading-tight">
              Boots
            </span>
            <span className="text-[11px] text-[var(--ink-muted)] block">
              Academic &amp; Idea OS
            </span>
          </div>
        </Link>
      </div>

      {/* Attendance Summary Strip */}
      <div className="mx-3 mt-3 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-[var(--ink-secondary)] font-medium">Attendance</span>
          <span
            className={`font-bold tabular-nums ${
              overallStats.overallPercentage >= profile.default_min_attendance
                ? 'text-teal-600 dark:text-teal-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {overallStats.overallPercentage.toFixed(1)}%
          </span>
        </div>
        <div className="w-full bg-[var(--bg-subtle)] h-1.5 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${
              overallStats.overallPercentage >= profile.default_min_attendance
                ? 'bg-teal-500'
                : 'bg-rose-500'
            }`}
            style={{ width: `${Math.min(100, overallStats.overallPercentage)}%` }}
          />
        </div>
        <div className="flex justify-between items-center mt-1.5 text-[10px] text-[var(--ink-muted)] tabular-nums">
          <span>
            {overallStats.totalAttended}/{overallStats.totalConducted} classes
          </span>
          <span>Target {profile.default_min_attendance}%</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto py-3">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          const count =
            item.href === '/ideas'
              ? activeIdeasCount
              : item.href === '/tasks'
              ? openTasksCount
              : null;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center justify-between px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                isActive
                  ? 'bg-[var(--bg-elevated)] text-[var(--ink-primary)] border border-[var(--border-hairline)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon
                  className={`w-4 h-4 ${
                    isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--ink-muted)]'
                  }`}
                />
                <span>{item.label}</span>
              </div>
              {count !== null && count > 0 && (
                <span className="text-[11px] font-mono tabular-nums px-1.5 py-0.2 rounded bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Theme Toggle & Profile Footer */}
      <div className="p-3 border-t border-[var(--border-hairline)] space-y-2.5">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
          {(
            [
              { mode: 'light', icon: Sun, label: 'Light' },
              { mode: 'dark', icon: Moon, label: 'Dark' },
              { mode: 'system', icon: Monitor, label: 'Auto' },
            ] as const
          ).map((opt) => {
            const Icon = opt.icon;
            const selected = theme === opt.mode;
            return (
              <button
                key={opt.mode}
                type="button"
                onClick={() => setTheme(opt.mode)}
                className={`flex items-center justify-center gap-1 py-1 rounded-md text-[11px] font-medium transition-colors ${
                  selected
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Icon className="w-3 h-3" />
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 px-1.5 py-1">
          <div className="w-7 h-7 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center text-xs font-semibold text-[var(--ink-primary)]">
            {profile.display_name.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-[var(--ink-primary)] truncate">
              {profile.display_name}
            </p>
            <p className="text-[10px] text-[var(--ink-muted)] truncate">{profile.timezone}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function MobileTopBar() {
  const { resolvedTheme, setTheme } = useStudentData();

  return (
    <header className="md:hidden sticky top-0 z-30 bg-[var(--bg-surface)]/95 backdrop-blur border-b border-[var(--border-hairline)] px-4 py-2.5 flex items-center justify-between">
      <Link href="/" className="flex items-center gap-2">
        <img src="/icon.svg" alt="Boots" className="w-7 h-7 rounded-lg" />
        <span className="font-bold text-sm tracking-tight text-[var(--ink-primary)]">
          Boots
        </span>
      </Link>

      <div className="flex items-center gap-1.5">
        <Link
          href="/timetable"
          className="px-2.5 py-1 rounded-md text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-elevated)]"
        >
          Schedule
        </Link>
        <Link
          href="/settings"
          aria-label="Settings"
          className="p-1.5 rounded-md text-[var(--ink-secondary)] hover:bg-[var(--bg-elevated)]"
        >
          <Settings className="w-4 h-4" />
        </Link>
        <button
          type="button"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          aria-label="Toggle theme"
          className="p-1.5 rounded-md text-[var(--ink-secondary)] hover:bg-[var(--bg-elevated)]"
        >
          {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
