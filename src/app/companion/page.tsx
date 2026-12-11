'use client';

import React, { useState } from 'react';
import {
  Check,
  Cpu,
  Eye,
  EyeOff,
  Key,
  Send,
  ShieldCheck,
  Terminal,
  Trash2,
} from 'lucide-react';
import { useStudentData } from '@/lib/storage/data-store';
import { formatAttendanceSummary } from '@/lib/attendance-engine';
import { ByokProvider } from '@/lib/types';

const PROVIDER_DEFAULTS: Record<ByokProvider, { label: string; model: string; placeholder: string }> = {
  GEMINI: {
    label: 'Google Gemini',
    model: 'gemini-2.5-flash',
    placeholder: 'AIza...',
  },
  OPENAI: {
    label: 'OpenAI',
    model: 'gpt-4o-mini',
    placeholder: 'sk-...',
  },
  GROQ: {
    label: 'Groq',
    model: 'llama-3.3-70b-versatile',
    placeholder: 'gsk_...',
  },
  ANTHROPIC: {
    label: 'Anthropic',
    model: 'claude-3-5-haiku-latest',
    placeholder: 'sk-ant-...',
  },
  OLLAMA: {
    label: 'Ollama (Local)',
    model: 'llama3.2',
    placeholder: 'No key needed for local Ollama',
  },
};

export default function CompanionPage() {
  const {
    subjects,
    subjectStats,
    overallStats,
    profile,
    todayOccurrences,
    timetableEntries,
    tasks,
    ideas,
    byokConfig,
    saveByokConfig,
    clearByokConfig,
    showToast,
  } = useStudentData();

  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [answerSource, setAnswerSource] = useState<'LOCAL' | 'BYOK'>('LOCAL');
  const [isAsking, setIsAsking] = useState(false);

  // BYOK form state
  const [provider, setProvider] = useState<ByokProvider>(byokConfig.provider);
  const [model, setModel] = useState(byokConfig.model);
  const [apiKey, setApiKey] = useState(byokConfig.apiKey);
  const [baseUrl, setBaseUrl] = useState(byokConfig.baseUrl || '');
  const [enabled, setEnabled] = useState(byokConfig.enabled);
  const [showKey, setShowKey] = useState(false);

  const sampleToolOutput = subjects
    .map((s) => {
      const stats = subjectStats[s.id];
      return stats ? formatAttendanceSummary(stats) : null;
    })
    .filter(Boolean)
    .join('\n');

  const buildLocalDeterministicAnswer = (q: string): string => {
    const lower = q.toLowerCase();

    if (lower.includes('where') || lower.includes('when') || lower.includes('next class')) {
      const nextOcc = todayOccurrences.find((o) => o.status === 'PENDING') || todayOccurrences[0];
      if (nextOcc) {
        const slot = timetableEntries.find((e) => e.id === nextOcc.timetable_entry_id);
        const room = slot?.room || nextOcc.notes || 'Room TBA';
        return `Next class today: ${nextOcc.subject?.subject_code || ''} ${
          nextOcc.subject?.name || ''
        }\nWhere: ${room}\nWhen: Today ${nextOcc.start_time}–${nextOcc.end_time} (${nextOcc.status})`;
      }
      return 'No classes remaining today. Check Timetable for upcoming slots.';
    }

    if (lower.includes('skip') || lower.includes('miss') || lower.includes('recover')) {
      const matched = subjects.find(
        (s) =>
          lower.includes(s.subject_code.toLowerCase()) ||
          lower.includes(s.name.toLowerCase().split(' ')[0])
      );
      if (matched && subjectStats[matched.id]) {
        return formatAttendanceSummary(subjectStats[matched.id]);
      }
      return sampleToolOutput || 'No subjects configured yet.';
    }

    if (lower.includes('task')) {
      const open = tasks.filter((t) => t.status !== 'COMPLETED');
      if (open.length === 0) return 'You have 0 open tasks.';
      return (
        `You have ${open.length} open task(s):\n` +
        open
          .slice(0, 5)
          .map((t) => `• [${t.priority}] ${t.title}`)
          .join('\n')
      );
    }

    if (lower.includes('idea')) {
      const active = ideas.filter((i) => !i.is_archived);
      return `You have ${active.length} saved idea(s) in your Idea Vault.${
        active[0] ? `\nLatest: "${active[0].title || active[0].content}"` : ''
      }`;
    }

    return (
      `Overall attendance: ${overallStats.overallPercentage.toFixed(1)}% (${
        overallStats.totalAttended
      }/${overallStats.totalConducted} classes, target ${profile.default_min_attendance}%).\n\n` +
      sampleToolOutput
    );
  };

  const handleAsk = async (promptText?: string) => {
    const q = (promptText ?? question).trim();
    if (!q) return;
    if (promptText) setQuestion(promptText);

    setIsAsking(true);

    // Always compute deterministic fallback
    const localReply = buildLocalDeterministicAnswer(q);

    const canCallByok =
      byokConfig.enabled && (byokConfig.apiKey.trim().length > 0 || byokConfig.provider === 'OLLAMA');

    if (!canCallByok) {
      setAnswer(localReply);
      setAnswerSource('LOCAL');
      setIsAsking(false);
      return;
    }

    try {
      const systemContext = `You are Boots, an academic assistant. Use ONLY these verified deterministic stats:\n${sampleToolOutput}\nOverall: ${overallStats.overallPercentage.toFixed(
        1
      )}% (target ${profile.default_min_attendance}%). Answer concisely.`;

      if (byokConfig.provider === 'GEMINI') {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            byokConfig.model || 'gemini-2.5-flash'
          )}:generateContent?key=${encodeURIComponent(byokConfig.apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: `${systemContext}\n\nUser: ${q}` }] }],
            }),
          }
        );
        if (res.ok) {
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            setAnswer(text);
            setAnswerSource('BYOK');
            setIsAsking(false);
            return;
          }
        }
      } else if (
        byokConfig.provider === 'OPENAI' ||
        byokConfig.provider === 'GROQ' ||
        byokConfig.provider === 'OLLAMA'
      ) {
        const endpoint =
          byokConfig.baseUrl?.trim() ||
          (byokConfig.provider === 'GROQ'
            ? 'https://api.groq.com/openai/v1/chat/completions'
            : byokConfig.provider === 'OLLAMA'
            ? 'http://localhost:11434/v1/chat/completions'
            : 'https://api.openai.com/v1/chat/completions');

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(byokConfig.apiKey ? { Authorization: `Bearer ${byokConfig.apiKey}` } : {}),
          },
          body: JSON.stringify({
            model: byokConfig.model,
            messages: [
              { role: 'system', content: systemContext },
              { role: 'user', content: q },
            ],
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const text = data?.choices?.[0]?.message?.content;
          if (text) {
            setAnswer(text);
            setAnswerSource('BYOK');
            setIsAsking(false);
            return;
          }
        }
      }
    } catch {
      // Fall back to deterministic local answer
    }

    setAnswer(localReply);
    setAnswerSource('LOCAL');
    setIsAsking(false);
  };

  const handleSaveByok = (e: React.FormEvent) => {
    e.preventDefault();
    saveByokConfig({
      provider,
      model: model.trim() || PROVIDER_DEFAULTS[provider].model,
      apiKey: apiKey.trim(),
      baseUrl: baseUrl.trim(),
      enabled,
    });
    showToast(enabled ? `BYOK saved (${provider})` : 'BYOK saved (disabled)');
  };

  const handleClearByok = () => {
    clearByokConfig();
    setProvider('GEMINI');
    setModel(PROVIDER_DEFAULTS.GEMINI.model);
    setApiKey('');
    setBaseUrl('');
    setEnabled(false);
    showToast('BYOK key cleared — running locally');
  };

  const isByokActive =
    byokConfig.enabled && (byokConfig.apiKey.trim().length > 0 || byokConfig.provider === 'OLLAMA');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-[var(--border-hairline)]">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] uppercase tracking-wider mb-1">
            <Terminal className="w-3.5 h-3.5" /> Deterministic Console &amp; Optional BYOK
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
            Assistant &amp; Tool Console
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] mt-0.5">
            Works 100% locally without an API key, or connect your own key in the BYOK column.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border self-start sm:self-auto ${
            isByokActive
              ? 'bg-teal-500/12 text-teal-700 dark:text-teal-400 border-teal-500/25'
              : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isByokActive ? 'bg-teal-500' : 'bg-[var(--ink-muted)]'
            }`}
          />
          {isByokActive ? `BYOK Active · ${byokConfig.provider}` : 'Offline Mode · No Key Required'}
        </span>
      </div>

      {/* 2-Column Layout: Left = Console & Q&A, Right = Optional BYOK Column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column */}
        <div className="lg:col-span-7 space-y-5">
          {/* Interactive Ask Box */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--ink-primary)] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[var(--accent-primary)]" />
                Ask Boots
              </h2>
              <span className="text-[11px] font-mono text-[var(--ink-muted)]">
                {isByokActive ? 'BYOK + Deterministic' : 'Local Deterministic'}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                'Where and when is my next class?',
                'Can I skip CS301?',
                'Overall attendance summary',
                'What tasks are open?',
              ].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleAsk(chip)}
                  className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                >
                  {chip}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAsk();
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about skips, next class, tasks, or ideas..."
                className="flex-1 px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
              <button
                type="submit"
                disabled={isAsking || !question.trim()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 text-white"
              >
                <Send className="w-3.5 h-3.5" />
                {isAsking ? '...' : 'Ask'}
              </button>
            </form>

            {answer && (
              <div className="p-3.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase text-[var(--ink-muted)]">
                  <span>Response</span>
                  <span>{answerSource === 'BYOK' ? `BYOK (${byokConfig.provider})` : 'Local Engine'}</span>
                </div>
                <pre className="text-xs text-[var(--ink-primary)] whitespace-pre-wrap font-sans leading-relaxed">
                  {answer}
                </pre>
              </div>
            )}
          </div>

          {/* Live Deterministic Tool Output */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--ink-primary)] flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-500" />
                Live Output (<code className="font-mono text-[var(--accent-primary)]">get_attendance_summary</code>)
              </span>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-mono flex items-center gap-1">
                <Check className="w-3 h-3" /> Verified
              </span>
            </div>
            <pre className="p-3.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[11px] font-mono text-[var(--ink-secondary)] whitespace-pre-wrap leading-relaxed overflow-x-auto">
              {sampleToolOutput || 'No subjects loaded.'}
            </pre>
          </div>
        </div>

        {/* Right Column: Optional BYOK Configuration */}
        <aside className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
            <div>
              <h2 className="text-sm font-semibold text-[var(--ink-primary)] flex items-center gap-2">
                <Key className="w-4 h-4 text-[var(--accent-amber)]" />
                BYOK (Bring Your Own Key)
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                Completely optional — Boots works offline without any key.
              </p>
            </div>
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--ink-secondary)]">
              Optional
            </span>
          </div>

          <form onSubmit={handleSaveByok} className="space-y-3.5">
            <div className="flex items-center justify-between">
              <label htmlFor="byok-enabled" className="text-xs font-medium text-[var(--ink-primary)]">
                Enable BYOK AI Responses
              </label>
              <input
                id="byok-enabled"
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="w-4 h-4 accent-[var(--accent-primary)] cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Provider
              </label>
              <select
                value={provider}
                onChange={(e) => {
                  const next = e.target.value as ByokProvider;
                  setProvider(next);
                  setModel(PROVIDER_DEFAULTS[next].model);
                }}
                className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
              >
                {(Object.keys(PROVIDER_DEFAULTS) as ByokProvider[]).map((p) => (
                  <option key={p} value={p}>
                    {PROVIDER_DEFAULTS[p].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Model
              </label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={PROVIDER_DEFAULTS[provider].model}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                API Key (stored locally in browser)
              </label>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={PROVIDER_DEFAULTS[provider].placeholder}
                  className="w-full pl-3 pr-9 py-2 text-xs font-mono rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  aria-label={showKey ? 'Hide key' : 'Show key'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Custom Base URL (Optional)
              </label>
              <input
                type="url"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="e.g. http://localhost:11434/v1/chat/completions"
                className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={handleClearByok}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--ink-muted)] hover:text-rose-500 hover:bg-rose-500/10"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear Key
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white"
              >
                Save BYOK
              </button>
            </div>
          </form>

          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] flex items-start gap-2 text-[11px] text-[var(--ink-secondary)]">
            <Cpu className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
            <span>
              If no key is set or you are offline, <strong>Ask Boots</strong> automatically uses the local deterministic engine.
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
