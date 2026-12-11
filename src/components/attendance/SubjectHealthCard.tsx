'use client';

import React from 'react';
import { SubjectStats } from '@/lib/types';
import {
  ShieldCheck,
  AlertTriangle,
  AlertOctagon,
  HelpCircle,
  TrendingUp,
} from 'lucide-react';

interface SubjectHealthCardProps {
  stats: SubjectStats;
  onSimulateClick?: (subjectId: string) => void;
}

export function SubjectHealthCard({ stats, onSimulateClick }: SubjectHealthCardProps) {
  const {
    subjectId,
    subjectName,
    subjectCode,
    totalAttended,
    totalConducted,
    percentage,
    minimumRequired,
    healthStatus,
    maxConsecutiveSkips,
    classesNeededToRecover,
  } = stats;

  const renderBadge = () => {
    switch (healthStatus) {
      case 'SAFE':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="w-3 h-3" /> Safe
          </span>
        );
      case 'NEAR_THRESHOLD':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/12 text-amber-700 dark:text-amber-400">
            <AlertTriangle className="w-3 h-3" /> Near Edge
          </span>
        );
      case 'BELOW_THRESHOLD':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/12 text-rose-700 dark:text-rose-400">
            <AlertOctagon className="w-3 h-3" /> Deficit
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--bg-elevated)] text-[var(--ink-muted)]">
            <HelpCircle className="w-3 h-3" /> No Data
          </span>
        );
    }
  };

  const renderAdvice = () => {
    if (healthStatus === 'INSUFFICIENT_DATA') {
      return (
        <p className="text-xs text-[var(--ink-muted)]">
          No classes conducted yet. Target is {minimumRequired}%.
        </p>
      );
    }
    if (healthStatus === 'BELOW_THRESHOLD') {
      return (
        <p className="text-xs text-rose-700 dark:text-rose-400 font-medium">
          Attend next <strong className="font-bold">{classesNeededToRecover}</strong> consecutive{' '}
          {classesNeededToRecover === 1 ? 'class' : 'classes'} to reach {minimumRequired}%.
        </p>
      );
    }
    if (healthStatus === 'NEAR_THRESHOLD') {
      return (
        <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">
          Near edge — {maxConsecutiveSkips}{' '}
          {maxConsecutiveSkips === 1 ? 'skip' : 'skips'} left before dropping below {minimumRequired}%.
        </p>
      );
    }
    return (
      <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
        Can skip <strong className="font-bold">{maxConsecutiveSkips}</strong> upcoming{' '}
        {maxConsecutiveSkips === 1 ? 'class' : 'classes'} safely.
      </p>
    );
  };

  const getProgressColor = () => {
    if (healthStatus === 'SAFE') return 'bg-emerald-500';
    if (healthStatus === 'NEAR_THRESHOLD') return 'bg-amber-500';
    if (healthStatus === 'BELOW_THRESHOLD') return 'bg-rose-500';
    return 'bg-zinc-400';
  };

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] rounded-xl p-4 transition-colors flex flex-col justify-between gap-3">
      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--accent-primary)] border border-[var(--border-hairline)] shrink-0">
              {subjectCode}
            </span>
            <h3 className="font-semibold text-sm text-[var(--ink-primary)] truncate">
              {subjectName}
            </h3>
          </div>
          <div className="shrink-0">{renderBadge()}</div>
        </div>

        <div className="flex items-baseline gap-2.5 my-2.5">
          <div className="text-3xl font-bold tracking-tight tabular-nums text-[var(--ink-primary)]">
            {percentage.toFixed(1)}%
          </div>
          <div className="text-xs text-[var(--ink-muted)] tabular-nums">
            {totalAttended}/{totalConducted} attended
          </div>
        </div>

        <div className="relative w-full bg-[var(--bg-subtle)] h-1.5 rounded-full overflow-hidden mb-3">
          <div
            className={`h-full transition-all duration-500 ${getProgressColor()}`}
            style={{ width: `${Math.min(100, percentage)}%` }}
          />
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-[var(--ink-primary)]/50"
            style={{ left: `${minimumRequired}%` }}
            title={`Target: ${minimumRequired}%`}
          />
        </div>

        <div className="bg-[var(--bg-elevated)] px-3 py-2 rounded-lg border border-[var(--border-hairline)]">
          {renderAdvice()}
        </div>
      </div>

      {onSimulateClick && (
        <button
          type="button"
          onClick={() => onSimulateClick(subjectId)}
          className="flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--ink-primary)] border border-[var(--border-hairline)] transition-colors"
        >
          <TrendingUp className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Simulate What-If
        </button>
      )}
    </div>
  );
}
