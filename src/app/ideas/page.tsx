'use client';

import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowUpRight,
  Check,
  Copy,
  Lightbulb,
  Mic,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useStudentData } from '@/lib/storage/data-store';
import { Idea, IdeaColor, IdeaTag } from '@/lib/types';

const TAG_OPTIONS: { value: IdeaTag | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'RANDOM', label: 'Thought' },
  { value: 'PROJECT', label: 'Project' },
  { value: 'STUDY', label: 'Study' },
  { value: 'BUILD', label: 'Build' },
  { value: 'REMINDER', label: 'Reminder' },
];

const COLOR_STRIPE: Record<IdeaColor, string> = {
  default: 'border-l-[var(--border-strong)]',
  teal: 'border-l-teal-500',
  amber: 'border-l-amber-500',
  rose: 'border-l-rose-500',
  indigo: 'border-l-indigo-500',
};

export default function IdeasPage() {
  const {
    ideas,
    subjects,
    addIdea,
    updateIdea,
    togglePinIdea,
    toggleArchiveIdea,
    deleteIdea,
    convertIdeaToTask,
    openQuickCapture,
    showToast,
  } = useStudentData();

  const [quickText, setQuickText] = useState('');
  const [quickTag, setQuickTag] = useState<IdeaTag>('RANDOM');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTag, setFilterTag] = useState<IdeaTag | 'ALL'>('ALL');
  const [showArchived, setShowArchived] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  const handleInlineAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickText.trim()) return;
    await addIdea({
      content: quickText.trim(),
      tag: quickTag,
      source: 'QUICK_CAPTURE',
    });
    setQuickText('');
  };

  const startEdit = (idea: Idea) => {
    setEditingId(idea.id);
    setEditTitle(idea.title || '');
    setEditContent(idea.content);
  };

  const saveEdit = async (ideaId: string) => {
    if (!editContent.trim()) return;
    await updateIdea(ideaId, {
      title: editTitle.trim() || null,
      content: editContent.trim(),
    });
    setEditingId(null);
    showToast('Idea updated');
  };

  const copyIdea = (idea: Idea) => {
    const text = idea.title ? `${idea.title}\n${idea.content}` : idea.content;
    navigator.clipboard.writeText(text);
    showToast('Copied to clipboard');
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ideas.filter((idea) => {
      if (idea.is_archived !== showArchived) return false;
      if (filterTag !== 'ALL' && idea.tag !== filterTag) return false;
      if (q) {
        const hay = `${idea.title || ''} ${idea.content} ${idea.tag}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [ideas, showArchived, filterTag, searchQuery]);

  const pinnedIdeas = filtered.filter((i) => i.is_pinned);
  const otherIdeas = filtered.filter((i) => !i.is_pinned);

  const renderIdeaCard = (idea: Idea) => {
    const linkedSubject = subjects.find((s) => s.id === idea.subject_id);
    const isEditing = editingId === idea.id;

    return (
      <div
        key={idea.id}
        className={`group rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] border-l-4 ${COLOR_STRIPE[idea.color]} p-4 flex flex-col justify-between gap-3 transition-colors hover:border-[var(--border-strong)]`}
      >
        {isEditing ? (
          <div className="space-y-2">
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="Optional title"
              className="w-full px-2.5 py-1.5 text-sm font-semibold rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none"
            />
            <textarea
              rows={3}
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full px-2.5 py-1.5 text-sm rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-primary)] focus:outline-none resize-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="px-2.5 py-1 text-xs rounded-md text-[var(--ink-secondary)] hover:bg-[var(--bg-elevated)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => saveEdit(idea.id)}
                className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-md bg-[var(--accent-primary)] text-white"
              >
                <Check className="w-3.5 h-3.5" /> Save
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide bg-[var(--bg-elevated)] text-[var(--ink-secondary)] border border-[var(--border-hairline)]">
                    {idea.tag}
                  </span>
                  {linkedSubject && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/20">
                      {linkedSubject.subject_code}
                    </span>
                  )}
                  {idea.source === 'VOICE' && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-rose-500/10 text-rose-600 dark:text-rose-400">
                      <Mic className="w-2.5 h-2.5" /> Voice
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => togglePinIdea(idea.id)}
                  title={idea.is_pinned ? 'Unpin' : 'Pin to top'}
                  className={`p-1 rounded-md transition-colors ${
                    idea.is_pinned
                      ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" />
                </button>
              </div>

              {idea.title && (
                <h3 className="text-sm font-semibold text-[var(--ink-primary)] leading-snug">
                  {idea.title}
                </h3>
              )}
              <p className="text-sm text-[var(--ink-secondary)] leading-relaxed whitespace-pre-wrap">
                {idea.content}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[var(--border-hairline)] text-[11px] text-[var(--ink-muted)]">
              <span className="tabular-nums">
                {new Date(idea.created_at).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                })}{' '}
                ·{' '}
                {new Date(idea.created_at).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>

              <div className="flex items-center gap-1">
                {!idea.converted_task_id ? (
                  <button
                    type="button"
                    onClick={() => convertIdeaToTask(idea.id)}
                    title="Convert to Task"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
                  >
                    To Task <ArrowUpRight className="w-3 h-3" />
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-teal-600 dark:text-teal-400">
                    <Check className="w-3 h-3" /> Tasked
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => startEdit(idea)}
                  title="Edit"
                  className="p-1.5 rounded-md hover:bg-[var(--bg-elevated)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => copyIdea(idea)}
                  title="Copy"
                  className="p-1.5 rounded-md hover:bg-[var(--bg-elevated)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleArchiveIdea(idea.id)}
                  title={idea.is_archived ? 'Restore' : 'Archive'}
                  className="p-1.5 rounded-md hover:bg-[var(--bg-elevated)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  {idea.is_archived ? (
                    <ArchiveRestore className="w-3.5 h-3.5" />
                  ) : (
                    <Archive className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => deleteIdea(idea.id)}
                  title="Delete"
                  className="p-1.5 rounded-md hover:bg-rose-500/10 text-[var(--ink-muted)] hover:text-rose-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--border-hairline)]">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-amber)] uppercase tracking-wider mb-1">
            <Lightbulb className="w-3.5 h-3.5" /> Instant Scratchpad
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
            Idea Vault
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] mt-0.5">
            Capture fleeting thoughts in seconds — press <kbd className="px-1.5 py-0.5 text-[11px] font-mono rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">⌘K</kbd> from anywhere.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openQuickCapture('')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-semibold transition-colors self-start sm:self-auto"
        >
          <Mic className="w-3.5 h-3.5" /> Voice / Full Capture
        </button>
      </div>

      {/* Inline Instant Capture Bar */}
      <form
        onSubmit={handleInlineAdd}
        className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shadow-sm"
      >
        <input
          type="text"
          value={quickText}
          onChange={(e) => setQuickText(e.target.value)}
          placeholder="Got a sudden idea? Type it right here and hit Enter..."
          className="flex-1 bg-transparent px-2 py-1.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
        />
        <div className="flex items-center gap-2 justify-between sm:justify-end">
          <select
            value={quickTag}
            onChange={(e) => setQuickTag(e.target.value as IdeaTag)}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] focus:outline-none"
          >
            <option value="RANDOM">Thought</option>
            <option value="PROJECT">Project</option>
            <option value="STUDY">Study</option>
            <option value="BUILD">Build</option>
            <option value="REMINDER">Reminder</option>
          </select>
          <button
            type="submit"
            disabled={!quickText.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--ink-primary)] text-[var(--bg-surface)] disabled:opacity-40 transition-opacity"
          >
            <Plus className="w-3.5 h-3.5" /> Save
          </button>
        </div>
      </form>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {TAG_OPTIONS.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setFilterTag(t.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0 ${
                filterTag === t.value
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                  : 'bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-56">
            <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ideas..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowArchived(!showArchived)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              showArchived
                ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)] border-transparent'
                : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--ink-secondary)]'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            {showArchived ? 'Archived' : 'Archive'}
          </button>
        </div>
      </div>

      {/* Ideas Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-dashed border-[var(--border-strong)] p-12 text-center space-y-2">
          <Lightbulb className="w-8 h-8 text-[var(--ink-muted)] mx-auto" />
          <p className="text-sm font-medium text-[var(--ink-primary)]">
            {showArchived ? 'No archived ideas' : 'No ideas match your filter'}
          </p>
          <p className="text-xs text-[var(--ink-muted)]">
            Capture a thought above or press ⌘K anytime.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {pinnedIdeas.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)] flex items-center gap-1.5">
                <Pin className="w-3.5 h-3.5 text-[var(--accent-amber)]" /> Pinned
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {pinnedIdeas.map(renderIdeaCard)}
              </div>
            </section>
          )}

          {otherIdeas.length > 0 && (
            <section className="space-y-3">
              {pinnedIdeas.length > 0 && (
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Recent
                </h2>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {otherIdeas.map(renderIdeaCard)}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
