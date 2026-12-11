'use client';

import React, { useRef, useState } from 'react';
import {
  Settings,
  Download,
  Upload,
  Copy,
  Check,
  AlertTriangle,
  RotateCcw,
  Database,
  User,
  Percent,
  Sun,
  Moon,
  Monitor,
} from 'lucide-react';
import { useStudentData } from '@/lib/storage/data-store';
import { ThemeMode } from '@/lib/types';

export default function SettingsPage() {
  const {
    profile,
    updateProfileThreshold,
    exportDataJson,
    importDataJson,
    resetToDefaults,
    isUsingSupabase,
    theme,
    setTheme,
    showToast,
  } = useStudentData();

  const [displayName, setDisplayName] = useState(profile.display_name);
  const [minAttendance, setMinAttendance] = useState(profile.default_min_attendance);
  const [copied, setCopied] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfileThreshold(minAttendance, displayName);
    setSavedSuccess(true);
    showToast('Profile settings saved');
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleDownloadBackup = () => {
    const jsonStr = exportDataJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `boots_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup downloaded');
  };

  const handleCopyBackup = () => {
    const jsonStr = exportDataJson();
    navigator.clipboard.writeText(jsonStr);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importDataJson(text);
    if (!res.ok) {
      setImportError(res.error || 'Import failed');
    } else {
      setImportError(null);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="pb-5 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] uppercase tracking-wider mb-1">
          <Settings className="w-3.5 h-3.5" /> Preferences
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
          Settings
        </h1>
        <p className="text-sm text-[var(--ink-secondary)] mt-0.5">
          Appearance, attendance thresholds, and JSON backup/restore.
        </p>
      </div>

      {/* Appearance */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[var(--ink-primary)]">Appearance</h2>
        <p className="text-xs text-[var(--ink-secondary)]">
          Switch between light paper, dark obsidian, or follow your device setting.
        </p>
        <div className="grid grid-cols-3 gap-2 pt-1">
          {(
            [
              { mode: 'light' as ThemeMode, label: 'Light', icon: Sun },
              { mode: 'dark' as ThemeMode, label: 'Dark', icon: Moon },
              { mode: 'system' as ThemeMode, label: 'System', icon: Monitor },
            ]
          ).map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.mode;
            return (
              <button
                key={opt.mode}
                type="button"
                onClick={() => setTheme(opt.mode)}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)] border-transparent font-semibold'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Storage Status */}
      <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className={`w-2.5 h-2.5 rounded-full ${
              isUsingSupabase ? 'bg-emerald-500' : 'bg-[var(--accent-primary)]'
            }`}
          />
          <div>
            <span className="text-xs font-semibold text-[var(--ink-primary)]">
              {isUsingSupabase ? 'Connected to Supabase PostgreSQL' : 'Local-First Storage'}
            </span>
            <p className="text-[11px] text-[var(--ink-muted)]">
              {isUsingSupabase
                ? 'Synced with your cloud database.'
                : 'Stored locally in your browser with instant offline persistence.'}
            </p>
          </div>
        </div>
        <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--ink-secondary)] uppercase">
          {isUsingSupabase ? 'Cloud' : 'Local'}
        </span>
      </div>

      {/* Profile & Thresholds */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold text-[var(--ink-primary)] flex items-center gap-2">
          <User className="w-4 h-4 text-[var(--accent-primary)]" /> Profile &amp; Thresholds
        </h2>

        <div>
          <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
            Display Name
          </label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
            Timezone
          </label>
          <input
            type="text"
            disabled
            value={profile.timezone}
            className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)]/60 border border-[var(--border-hairline)] text-[var(--ink-muted)] cursor-not-allowed"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-[var(--ink-secondary)] flex items-center gap-1.5">
              <Percent className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Minimum Attendance Target
            </label>
            <span className="text-xs font-mono font-bold text-[var(--accent-primary)] px-2 py-0.5 rounded bg-[var(--bg-elevated)]">
              {minAttendance}%
            </span>
          </div>
          <input
            type="range"
            min={50}
            max={95}
            step={1}
            value={minAttendance}
            onChange={(e) => setMinAttendance(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)] h-1.5 bg-[var(--bg-subtle)] rounded-lg cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-[var(--ink-muted)] font-mono mt-1">
            <span>50%</span>
            <span>75%</span>
            <span>80%</span>
            <span>95%</span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)]">
          {savedSuccess ? (
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Check className="w-4 h-4" /> Saved
            </span>
          ) : (
            <span className="text-[11px] text-[var(--ink-muted)]">
              Applies to all subject health calculations.
            </span>
          )}

          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white rounded-lg transition-colors"
          >
            Save Changes
          </button>
        </div>
      </form>

      {/* Backup & Restore */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[var(--ink-primary)] flex items-center gap-2">
          <Database className="w-4 h-4 text-emerald-500" /> Backup &amp; Restore
        </h2>
        <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
          Export or restore your subjects, timetable, attendance records, tasks, and Idea Vault in JSON format.
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> Download JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-[var(--ink-primary)] text-xs font-medium border border-[var(--border-hairline)] transition-colors"
          >
            <Upload className="w-3.5 h-3.5" /> Restore JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleCopyBackup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-[var(--ink-secondary)] text-xs font-medium border border-[var(--border-hairline)] transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" /> Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" /> Copy JSON
              </>
            )}
          </button>
        </div>

        {importError && (
          <p className="text-xs text-rose-500 font-medium">{importError}</p>
        )}
      </div>

      {/* Reset */}
      <div className="bg-[var(--bg-surface)] border border-rose-500/25 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" /> Reset Data
        </h2>
        <p className="text-xs text-[var(--ink-secondary)]">
          Restore Boots back to its initial sample schedule, tasks, and ideas.
        </p>

        {showResetConfirm ? (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/25 space-y-2.5">
            <p className="text-xs text-rose-700 dark:text-rose-300 font-medium">
              Are you sure? Local changes will be replaced with sample data.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetToDefaults();
                  setShowResetConfirm(false);
                }}
                className="px-3 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white rounded-lg"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)]"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-medium border border-rose-500/20"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset to Defaults
          </button>
        )}
      </div>
    </div>
  );
}
