'use client';

import React, { useState, useMemo } from 'react';
import { Subject, SubjectStats } from '@/lib/types';
import { simulateAttendance } from '@/lib/attendance-engine';
import {
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  AlertOctagon,
  RotateCcw,
  Info,
  Sliders,
} from 'lucide-react';

interface WhatIfSimulatorProps {
  subjects: Subject[];
  subjectStats: Record<string, SubjectStats>;
  initialSubjectId?: string;
}

export function WhatIfSimulator({
  subjects,
  subjectStats,
  initialSubjectId,
}: WhatIfSimulatorProps) {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    initialSubjectId || subjects[0]?.id || ''
  );
  const [attendNext, setAttendNext] = useState<number>(0);
  const [missNext, setMissNext] = useState<number>(0);

  const selectedStats = subjectStats[selectedSubjectId];
  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId);

  const simulation = useMemo(() => {
    if (!selectedStats) return null;

    return simulateAttendance({
      attended: selectedStats.totalAttended,
      conducted: selectedStats.totalConducted,
      attendNext,
      missNext,
      minimumRequired: selectedStats.minimumRequired,
      warningMargin: selectedStats.warningMargin,
    });
  }, [selectedStats, attendNext, missNext]);

  const resetSimulation = () => {
    setAttendNext(0);
    setMissNext(0);
  };

  if (!selectedStats || !selectedSubject) {
    return (
      <div className="p-6 text-center text-[var(--ink-muted)] bg-[var(--bg-surface)] rounded-xl border border-[var(--border-hairline)]">
        No subject available to simulate.
      </div>
    );
  }

  const renderStatusBadge = (status: string) => {
    switch (status) {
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
            No Data
          </span>
        );
    }
  };

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 md:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-[var(--bg-elevated)] text-[var(--accent-primary)] border border-[var(--border-hairline)]">
            <Sliders className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
              What-If Simulator
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Deterministic projection of upcoming attendance and skips
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="subject-select" className="text-xs text-[var(--ink-secondary)] font-medium">
            Subject:
          </label>
          <select
            id="subject-select"
            value={selectedSubjectId}
            onChange={(e) => {
              setSelectedSubjectId(e.target.value);
              resetSimulation();
            }}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
          >
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.subject_code} — {sub.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {simulation && (
        <div className="my-5 grid grid-cols-1 md:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
          <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
            <span className="text-xs text-[var(--ink-muted)] block mb-1">Current</span>
            <div className="text-2xl font-bold tabular-nums text-[var(--ink-primary)]">
              {simulation.currentPercentage.toFixed(1)}%
            </div>
            <div className="text-xs text-[var(--ink-muted)] mt-1 tabular-nums">
              {selectedStats.totalAttended}/{selectedStats.totalConducted} classes
            </div>
            <div className="mt-2">{renderStatusBadge(selectedStats.healthStatus)}</div>
          </div>

          <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex flex-col justify-center items-center text-center">
            <span className="text-xs text-[var(--ink-muted)] block mb-1">Projected Shift</span>
            <div className="flex items-center gap-2 tabular-nums">
              <span className="text-sm font-medium text-[var(--ink-muted)]">
                {simulation.currentPercentage.toFixed(1)}%
              </span>
              <ArrowRight className="w-4 h-4 text-[var(--accent-primary)]" />
              <span className="text-xl font-bold text-[var(--ink-primary)]">
                {simulation.projectedPercentage.toFixed(1)}%
              </span>
            </div>
            <div
              className={`text-xs font-semibold mt-1 tabular-nums ${
                simulation.delta > 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : simulation.delta < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-[var(--ink-muted)]'
              }`}
            >
              {simulation.delta > 0 ? `+${simulation.delta.toFixed(1)}%` : `${simulation.delta.toFixed(1)}%`}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
            <span className="text-xs text-[var(--ink-muted)] block mb-1">Projected Outcome</span>
            <div className="text-2xl font-bold tabular-nums text-[var(--ink-primary)]">
              {simulation.projectedPercentage.toFixed(1)}%
            </div>
            <div className="text-xs text-[var(--ink-muted)] mt-1 tabular-nums">
              {simulation.attendedAfter}/{simulation.conductedAfter} classes
            </div>
            <div className="mt-2">{renderStatusBadge(simulation.statusAfterSimulation)}</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-5 border-b border-[var(--border-hairline)]">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[var(--ink-primary)] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Attend Next Classes
            </label>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 tabular-nums">
              +{attendNext}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={30}
            step={1}
            value={attendNext}
            onChange={(e) => setAttendNext(Number(e.target.value))}
            className="w-full accent-emerald-600 h-1.5 bg-[var(--bg-subtle)] rounded-lg cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-[var(--ink-muted)] font-mono">
            <span>0</span>
            <span>10</span>
            <span>20</span>
            <span>30</span>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[var(--ink-primary)] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              Skip Next Classes
            </label>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-rose-500/12 text-rose-700 dark:text-rose-400 tabular-nums">
              +{missNext}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={30}
            step={1}
            value={missNext}
            onChange={(e) => setMissNext(Number(e.target.value))}
            className="w-full accent-rose-600 h-1.5 bg-[var(--bg-subtle)] rounded-lg cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-[var(--ink-muted)] font-mono">
            <span>0</span>
            <span>10</span>
            <span>20</span>
            <span>30</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-[var(--ink-muted)] mr-1">Presets:</span>
          {[
            { label: 'Attend 5', attend: 5, miss: 0 },
            { label: 'Skip 1', attend: 0, miss: 1 },
            { label: 'Skip 3', attend: 0, miss: 3 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setAttendNext(preset.attend);
                setMissNext(preset.miss);
              }}
              className="px-2.5 py-1 text-xs rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-[var(--ink-secondary)] border border-[var(--border-hairline)] transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={resetSimulation}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      {simulation && (
        <div className="mt-4 p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] space-y-2">
          {simulation.statusAfterSimulation === 'BELOW_THRESHOLD' ? (
            <div className="flex items-start gap-2 text-rose-700 dark:text-rose-400 text-xs">
              <AlertOctagon className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong className="font-semibold">Threshold Breach:</strong> Drops to{' '}
                {simulation.projectedPercentage.toFixed(1)}% (below {selectedStats.minimumRequired}%). You
                would need <strong className="underline">{simulation.classesToRecoverIfBelow}</strong>{' '}
                consecutive classes to recover.
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2 text-emerald-700 dark:text-emerald-400 text-xs">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong className="font-semibold">Safe Trajectory:</strong> Projected at{' '}
                {simulation.projectedPercentage.toFixed(1)}%, leaving{' '}
                <strong className="underline">{simulation.maxSkipsAfterSimulation}</strong> consecutive safe skips.
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-[var(--border-hairline)]">
            <span className="text-[11px] font-medium text-[var(--ink-secondary)] flex items-center gap-1">
              <Info className="w-3 h-3" /> Assumptions:
            </span>
            <ul className="list-disc list-inside text-[11px] text-[var(--ink-muted)] mt-1 space-y-0.5">
              {simulation.assumptions.map((assump, idx) => (
                <li key={idx}>{assump}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
