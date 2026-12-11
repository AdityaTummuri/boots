'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Lightbulb,
  Mic,
  MicOff,
  Pin,
  X,
  CornerDownLeft,
  Check,
} from 'lucide-react';
import { useStudentData } from '@/lib/storage/data-store';
import { IdeaColor, IdeaTag } from '@/lib/types';

const TAGS: { value: IdeaTag; label: string }[] = [
  { value: 'RANDOM', label: 'Thought' },
  { value: 'PROJECT', label: 'Project' },
  { value: 'STUDY', label: 'Study' },
  { value: 'BUILD', label: 'Build' },
  { value: 'REMINDER', label: 'Reminder' },
];

const COLORS: { value: IdeaColor; dotClass: string; label: string }[] = [
  { value: 'default', dotClass: 'bg-zinc-400', label: 'Neutral' },
  { value: 'teal', dotClass: 'bg-teal-500', label: 'Teal' },
  { value: 'amber', dotClass: 'bg-amber-500', label: 'Amber' },
  { value: 'rose', dotClass: 'bg-rose-500', label: 'Rose' },
  { value: 'indigo', dotClass: 'bg-indigo-500', label: 'Indigo' },
];

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: { transcript: string };
      isFinal: boolean;
    };
    length: number;
  };
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function QuickCaptureModal() {
  const {
    quickCaptureOpen,
    setQuickCaptureOpen,
    quickCapturePrefill,
    openQuickCapture,
    addIdea,
    subjects,
    toastMessage,
  } = useStudentData();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tag, setTag] = useState<IdeaTag>('RANDOM');
  const [color, setColor] = useState<IdeaColor>('default');
  const [isPinned, setIsPinned] = useState(false);
  const [subjectId, setSubjectId] = useState<string>('');
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // Check URL params for Android PWA shortcut (?capture=idea) or share_target
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const captureParam = params.get('capture');
    const sharedText = params.get('text');
    const sharedTitle = params.get('title');
    const sharedUrl = params.get('url');

    if (captureParam === 'idea' || sharedText || sharedUrl) {
      const combined = [sharedTitle, sharedText, sharedUrl].filter(Boolean).join(' — ');
      openQuickCapture(combined);
      // Clean URL without reload
      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, '', cleanUrl);
    }
  }, [openQuickCapture]);

  // Check SpeechRecognition support
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const w = window as unknown as Record<string, unknown>;
    if (w.SpeechRecognition || w.webkitSpeechRecognition) {
      setSpeechSupported(true);
    }
  }, []);

  // Keyboard shortcuts: Cmd/Ctrl+K or Cmd/Ctrl+I
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === 'k' || e.key.toLowerCase() === 'i')) {
        e.preventDefault();
        setQuickCaptureOpen(!quickCaptureOpen);
      } else if (e.key === 'Escape' && quickCaptureOpen) {
        setQuickCaptureOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quickCaptureOpen, setQuickCaptureOpen]);

  // Populate prefill & focus textarea when opened
  useEffect(() => {
    if (quickCaptureOpen) {
      if (quickCapturePrefill) {
        setContent(quickCapturePrefill);
      }
      setTimeout(() => textareaRef.current?.focus(), 40);
    } else if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  }, [quickCaptureOpen, quickCapturePrefill, isListening]);

  const toggleVoiceCapture = () => {
    if (typeof window === 'undefined') return;
    const w = window as unknown as Record<string, new () => SpeechRecognitionLike>;
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) return;

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    let finalTranscript = content ? content + ' ' : '';

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscript += result[0].transcript + ' ';
        } else {
          interim += result[0].transcript;
        }
      }
      setContent((finalTranscript + interim).trimStart());
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!content.trim()) return;

    await addIdea({
      title: title.trim() || null,
      content: content.trim(),
      tag,
      color,
      is_pinned: isPinned,
      subject_id: subjectId || null,
      source: isListening ? 'VOICE' : 'QUICK_CAPTURE',
    });

    setTitle('');
    setContent('');
    setTag('RANDOM');
    setColor('default');
    setIsPinned(false);
    setSubjectId('');
    setQuickCaptureOpen(false);
  };

  return (
    <>
      {/* Global Floating Quick-Capture Button */}
      <button
        type="button"
        onClick={() => openQuickCapture('')}
        aria-label="Capture Idea"
        title="Capture an idea (Cmd+K / Ctrl+K)"
        className="fixed bottom-20 right-4 md:bottom-7 md:right-7 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white font-semibold text-sm shadow-lg shadow-black/20 transition-transform active:scale-95 cursor-pointer"
      >
        <Lightbulb className="w-4 h-4" />
        <span className="hidden sm:inline">Capture Idea</span>
        <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono bg-white/15 rounded">
          ⌘K
        </kbd>
      </button>

      {/* Global Toast */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-[60] flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[var(--ink-primary)] text-[var(--bg-surface)] text-xs font-medium shadow-lg">
          <Check className="w-3.5 h-3.5 text-teal-400 dark:text-teal-600" />
          {toastMessage}
        </div>
      )}

      {/* Quick Capture Modal */}
      {quickCaptureOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-start justify-center pt-16 sm:pt-24 px-4"
          onClick={() => setQuickCaptureOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-2xl overflow-hidden"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-hairline)]">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-[var(--accent-amber)]" />
                <span className="text-xs font-semibold tracking-tight text-[var(--ink-primary)]">
                  Instant Idea Taker
                </span>
                {isListening && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-rose-500/15 text-rose-600 dark:text-rose-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                    Listening
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {speechSupported && (
                  <button
                    type="button"
                    onClick={toggleVoiceCapture}
                    title={isListening ? 'Stop voice capture' : 'Dictate idea'}
                    className={`p-1.5 rounded-lg transition-colors ${
                      isListening
                        ? 'bg-rose-500/15 text-rose-500'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsPinned(!isPinned)}
                  title="Pin idea"
                  className={`p-1.5 rounded-lg transition-colors ${
                    isPinned
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <Pin className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setQuickCaptureOpen(false)}
                  aria-label="Close"
                  className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Inputs */}
            <div className="p-4 space-y-3">
              <input
                type="text"
                placeholder="Optional short title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-transparent text-sm font-semibold text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
              <textarea
                ref={textareaRef}
                rows={4}
                required
                placeholder="Write the idea before it slips away..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleSave();
                  }
                }}
                className="w-full bg-transparent text-sm leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none resize-none"
              />

              {/* Tags + Color + Subject */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
                <div className="flex flex-wrap items-center gap-1.5">
                  {TAGS.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setTag(t.value)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                        tag === t.value
                          ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  {COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setColor(c.value)}
                      title={c.label}
                      className={`w-4 h-4 rounded-full ${c.dotClass} transition-transform ${
                        color === c.value
                          ? 'ring-2 ring-offset-2 ring-[var(--ink-primary)] ring-offset-[var(--bg-surface)] scale-110'
                          : 'opacity-60 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] focus:outline-none"
                >
                  <option value="">No linked subject</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.subject_code} — {s.name}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  disabled={!content.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 text-white transition-colors"
                >
                  Save Idea
                  <CornerDownLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
