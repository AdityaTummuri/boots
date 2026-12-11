'use client';

import React, { useState } from 'react';
import {
  Check,
  X,
  MinusCircle,
  Clock,
  MapPin,
  AlertCircle,
} from 'lucide-react';
import { AttendanceStatus, ClassOccurrence } from '@/lib/types';
import { useStudentData } from '@/lib/storage/data-store';

interface CheckInCardProps {
  occurrence: ClassOccurrence;
}

export function CheckInCard({ occurrence }: CheckInCardProps) {
  const { markAttendance, subjects, showToast } = useStudentData();
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [pendingNewStatus, setPendingNewStatus] = useState<AttendanceStatus | null>(null);
  const [correctionReason, setCorrectionReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const subject =
    occurrence.subject || subjects.find((s) => s.id === occurrence.subject_id);

  const handleStatusClick = async (newStatus: AttendanceStatus) => {
    if (occurrence.status === newStatus) return;

    if (occurrence.status !== 'PENDING') {
      setPendingNewStatus(newStatus);
      setShowCorrectionModal(true);
      return;
    }

    setIsSubmitting(true);
    await markAttendance(occurrence.id, newStatus);
    showToast(`Marked ${subject?.subject_code || 'class'} as ${newStatus.toLowerCase()}`);
    setIsSubmitting(false);
  };

  const confirmCorrection = async () => {
    if (!pendingNewStatus) return;
    setIsSubmitting(true);
    await markAttendance(
      occurrence.id,
      pendingNewStatus,
      correctionReason || 'User correction'
    );
    showToast(`Updated ${subject?.subject_code || 'class'} to ${pendingNewStatus.toLowerCase()}`);
    setIsSubmitting(false);
    setShowCorrectionModal(false);
    setCorrectionReason('');
    setPendingNewStatus(null);
  };

  const getStatusBadge = () => {
    switch (occurrence.status) {
      case 'PRESENT':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-400">
            <Check className="w-3 h-3" /> Present
          </span>
        );
      case 'ABSENT':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/12 text-rose-700 dark:text-rose-400">
            <X className="w-3 h-3" /> Absent
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--bg-elevated)] text-[var(--ink-muted)]">
            <MinusCircle className="w-3 h-3" /> Cancelled
          </span>
        );
      case 'RESCHEDULED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-500/12 text-teal-700 dark:text-teal-400">
            Rescheduled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/12 text-amber-700 dark:text-amber-400">
            <Clock className="w-3 h-3" /> Pending
          </span>
        );
    }
  };

  return (
    <>
      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] rounded-xl p-4 transition-colors">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--accent-primary)] border border-[var(--border-hairline)] shrink-0">
                {subject?.subject_code || 'CLASS'}
              </span>
              <h3 className="font-semibold text-sm text-[var(--ink-primary)] truncate">
                {subject?.name || 'Class Session'}
              </h3>
            </div>
            <div className="flex items-center gap-3 mt-1.5 text-xs text-[var(--ink-muted)]">
              <span className="flex items-center gap-1 font-mono tabular-nums">
                <Clock className="w-3 h-3" />
                {occurrence.start_time}–{occurrence.end_time}
              </span>
              {occurrence.notes && (
                <span className="flex items-center gap-1 truncate max-w-[160px]">
                  <MapPin className="w-3 h-3 shrink-0" />
                  {occurrence.notes}
                </span>
              )}
            </div>
          </div>
          <div className="shrink-0">{getStatusBadge()}</div>
        </div>

        <div className="grid grid-cols-3 gap-1.5 pt-2.5 border-t border-[var(--border-hairline)]">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleStatusClick('PRESENT')}
            className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors ${
              occurrence.status === 'PRESENT'
                ? 'bg-emerald-600 text-white font-semibold'
                : 'bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:text-emerald-600 dark:hover:text-emerald-400'
            }`}
          >
            <Check className="w-3.5 h-3.5" /> Present
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleStatusClick('ABSENT')}
            className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors ${
              occurrence.status === 'ABSENT'
                ? 'bg-rose-600 text-white font-semibold'
                : 'bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:text-rose-600 dark:hover:text-rose-400'
            }`}
          >
            <X className="w-3.5 h-3.5" /> Absent
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleStatusClick('CANCELLED')}
            className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors ${
              occurrence.status === 'CANCELLED'
                ? 'bg-zinc-600 text-white font-semibold'
                : 'bg-[var(--bg-elevated)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <MinusCircle className="w-3.5 h-3.5" /> Cancelled
          </button>
        </div>
      </div>

      {showCorrectionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5 text-[var(--accent-amber)]">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <h4 className="font-semibold text-sm text-[var(--ink-primary)]">
                Attendance Correction
              </h4>
            </div>

            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              Updating <strong className="text-[var(--ink-primary)]">{subject?.name}</strong> from{' '}
              <span className="font-semibold">{occurrence.status}</span> to{' '}
              <span className="font-semibold text-[var(--accent-primary)]">{pendingNewStatus}</span>. This
              change is recorded in the audit log.
            </p>

            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                Reason (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Marked wrongly, duty leave"
                value={correctionReason}
                onChange={(e) => setCorrectionReason(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowCorrectionModal(false);
                  setPendingNewStatus(null);
                }}
                className="px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-elevated)] rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmCorrection}
                disabled={isSubmitting}
                className="px-3.5 py-1.5 text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white rounded-lg"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
