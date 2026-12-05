'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Bookmark,
  ChevronUp,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { SUPPORTED_MODELS } from '@/lib/catalog';
import type { UploadedFileMeta } from '@/lib/types';
import { useWorkspace } from './WorkspaceProvider';

const TYPING_PROMPTS = [
  'Analyze Shopify catalog products and launch a Q4 competitor report...',
  'Issue $185 refund on Shopify order #CG-4812 and escalate for approval...',
  'Sync VIP checkout leads into HubSpot CRM and notify Slack #ops...',
  'Run SEO meta audit across active storefront pages...',
];

export function PromptBox({
  onSubmitPrompt,
  placeholder,
  busy = false,
  initialModel,
}: {
  onSubmitPrompt: (payload: {
    prompt: string;
    model: string;
    attachments: UploadedFileMeta[];
  }) => Promise<void> | void;
  placeholder?: string;
  busy?: boolean;
  initialModel?: string;
}) {
  const { snapshot, savePromptPreset, deleteSavedPrompt } = useWorkspace();
  const [prompt, setPrompt] = useState('');
  const [focused, setFocused] = useState(false);
  const [model, setModel] = useState(
    initialModel || snapshot.profile.byokModel || 'cartgeist/supervisor-v2'
  );
  const [attachments, setAttachments] = useState<UploadedFileMeta[]>([]);
  const [uploading, setUploading] = useState(false);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [savedMenuOpen, setSavedMenuOpen] = useState(false);
  const [typedText, setTypedText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setModelMenuOpen(false);
        setSavedMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModelMenuOpen(false);
        setSavedMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Subtle OG TypingText effect for unfocused empty prompt box
  useEffect(() => {
    if (placeholder || prompt.trim() || focused) return;
    let phraseIdx = 0;
    let charIdx = 0;
    let deleting = false;
    const timer = setInterval(() => {
      const target = TYPING_PROMPTS[phraseIdx];
      if (!deleting) {
        charIdx += 1;
        setTypedText(target.slice(0, charIdx));
        if (charIdx >= target.length) {
          deleting = true;
        }
      } else {
        charIdx = Math.max(0, charIdx - 2);
        setTypedText(target.slice(0, charIdx));
        if (charIdx === 0) {
          deleting = false;
          phraseIdx = (phraseIdx + 1) % TYPING_PROMPTS.length;
        }
      }
    }, 55);
    return () => clearInterval(timer);
  }, [placeholder, prompt, focused]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const formData = new FormData();
      Array.from(files).forEach((f) => formData.append('file', f));
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = (await res.json()) as { ok: boolean; files?: UploadedFileMeta[] };
      if (data.ok && data.files) {
        setAttachments((prev) => [...prev, ...data.files!]);
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = prompt.trim();
    if (!clean || busy) return;
    const currentAttachments = [...attachments];
    setPrompt('');
    setAttachments([]);
    await onSubmitPrompt({ prompt: clean, model, attachments: currentAttachments });
  };

  const activeModel =
    SUPPORTED_MODELS.find((m) => m.id === model) ?? SUPPORTED_MODELS[0];

  return (
    <div ref={containerRef} className="relative w-full">
      <form
        onSubmit={handleSend}
        className="w-full rounded-2xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg px-4 py-3.5 shadow-sm focus-within:border-[#0056D2] transition-colors"
      >
        <div className="relative min-h-[48px]">
          {!prompt && !focused && (
            <div className="pointer-events-none absolute inset-0 text-base text-text-muted-lm dark:text-text-muted leading-relaxed">
              {placeholder || `${typedText}|`}
            </div>
          )}
          <textarea
            rows={2}
            value={prompt}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder={focused ? placeholder || 'Ask anything or run an automation...' : ''}
            className="w-full resize-none bg-transparent p-0 text-base text-text-lm dark:text-text placeholder:text-text-muted-lm dark:placeholder:text-text-muted focus:outline-none leading-relaxed"
          />
        </div>

        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {attachments.map((file) => (
              <span
                key={file.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-bg-lm dark:bg-bg-light border border-border-lm dark:border-border text-xs font-mono text-text-lm dark:text-text"
              >
                <span className="truncate max-w-[180px]">{file.name}</span>
                <button
                  type="button"
                  onClick={() => setAttachments((p) => p.filter((x) => x.id !== file.id))}
                  className="text-text-muted-lm hover:text-danger-lm"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Bottom Controls Bar matching OG PromptBox */}
        <div className="flex items-center justify-between gap-2 mt-3">
          <div className="flex items-center gap-1.5 relative">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              aria-label="Attach files"
              title="Upload CSV, PDF, Markdown, or JSON attachment"
              className="flex h-8 w-8 items-center justify-center rounded-full text-text-muted-lm dark:text-text-muted hover:bg-black/5 dark:hover:bg-white/10 hover:text-text-lm dark:hover:text-text cursor-pointer"
            >
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setSavedMenuOpen((v) => !v);
                setModelMenuOpen(false);
              }}
              aria-label="Saved Prompt Presets"
              title="Saved Prompt Presets"
              className="flex h-8 w-8 items-center justify-center rounded-full text-text-muted-lm dark:text-text-muted hover:bg-black/5 dark:hover:bg-white/10 hover:text-text-lm dark:hover:text-text cursor-pointer"
            >
              <Bookmark className="w-4 h-4" />
            </button>

            {savedMenuOpen && (
              <div className="absolute left-0 top-full mt-2 w-72 rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-dark p-3 shadow-xl z-40 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase text-text-muted-lm dark:text-text-muted">
                  <span>Saved Presets ({snapshot.savedPrompts.length})</span>
                  {prompt.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        savePromptPreset(prompt.trim().slice(0, 42), prompt.trim(), model);
                        setSavedMenuOpen(false);
                      }}
                      className="text-primary-lm dark:text-primary font-semibold hover:underline"
                    >
                      + Save current
                    </button>
                  )}
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {snapshot.savedPrompts.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-1 rounded-md px-2 py-1.5 text-xs hover:bg-bg-lm dark:hover:bg-bg-light"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setPrompt(item.prompt);
                          setSavedMenuOpen(false);
                        }}
                        className="flex-1 text-left truncate text-text-lm dark:text-text"
                      >
                        {item.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSavedPrompt(item.id)}
                        className="text-text-muted-lm hover:text-danger-lm p-0.5"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 relative">
            {/* OG #191828 Pill Model Selector */}
            <button
              type="button"
              onClick={() => {
                setModelMenuOpen((v) => !v);
                setSavedMenuOpen(false);
              }}
              className="h-8 rounded-full bg-[#191828] hover:bg-[#2a2640] px-4 text-xs font-medium text-white flex items-center gap-2 cursor-pointer transition-colors"
            >
              <ChevronUp className={`h-3 w-3 transition-transform ${modelMenuOpen ? 'rotate-180' : ''}`} />
              <span>{activeModel.label}</span>
            </button>

            {modelMenuOpen && (
              <div className="absolute right-10 top-full mt-2 w-64 rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-dark p-2 shadow-xl z-50">
                {SUPPORTED_MODELS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setModel(m.id);
                      setModelMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                      model === m.id
                        ? 'bg-bg-lm dark:bg-bg-light font-semibold text-primary-lm dark:text-primary'
                        : 'text-text-lm dark:text-text hover:bg-bg-lm dark:hover:bg-bg-light'
                    }`}
                  >
                    <div className="font-medium text-sm">{m.label}</div>
                    <div className="text-[10px] font-mono text-text-muted-lm dark:text-text-muted mt-0.5">
                      {m.badge}
                    </div>
                  </button>
                ))}
              </div>
            )}

            <button
              type="submit"
              disabled={!prompt.trim() || busy}
              aria-label="Send prompt"
              className={`flex h-8 w-8 items-center justify-center rounded-full transition-all ${
                prompt.trim() && !busy
                  ? 'bg-[#0056D2] dark:bg-white text-white dark:text-black hover:opacity-90 shadow-sm cursor-pointer'
                  : 'bg-slate-200 dark:bg-zinc-700 text-slate-400 dark:text-zinc-500 cursor-not-allowed'
              }`}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
