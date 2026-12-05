'use client';

import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  Bookmark,
  ChevronUp,
  Loader2,
  Paperclip,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { SUPPORTED_MODELS } from '@/lib/catalog';
import type { UploadedFileMeta } from '@/lib/types';
import { useWorkspace } from './WorkspaceProvider';

export function PromptBox({
  onSubmitPrompt,
  placeholder = 'Command CartGeist Supervisor (e.g., "Check active Shopify products", "Issue $185 refund on #CG-4812", or "2 + 2")...',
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
  const [model, setModel] = useState(
    initialModel || snapshot.profile.byokModel || 'cartgeist/supervisor-v2'
  );
  const [attachments, setAttachments] = useState<UploadedFileMeta[]>([]);
  const [uploading, setUploading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  return (
    <div className="relative">
      <form
        onSubmit={handleSend}
        className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] shadow-lg focus-within:border-[var(--cg-border-strong)] transition-colors"
      >
        <div className="px-4 pt-3.5 pb-1">
          <textarea
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder={placeholder}
            className="w-full resize-none bg-transparent text-sm text-[var(--cg-ink)] placeholder:text-[var(--cg-muted)] focus:outline-none leading-relaxed"
          />

          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {attachments.map((file) => (
                <span
                  key={file.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--cg-elevated)] border border-[var(--cg-border)] text-xs font-mono text-[var(--cg-ink)]"
                >
                  <span className="truncate max-w-[180px]">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== file.id))}
                    className="text-[var(--cg-muted)] hover:text-rose-400"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              aria-label="Prompt Actions & Attachments"
              onClick={() => setMenuOpen((o) => !o)}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[var(--cg-secondary)] hover:text-[var(--cg-ink)] hover:bg-[var(--cg-elevated)] transition-colors cursor-pointer"
            >
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            </button>
            <button
              type="button"
              title="Saved Prompts"
              onClick={() => setMenuOpen((o) => !o)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-[var(--cg-secondary)] hover:text-[var(--cg-ink)] hover:bg-[var(--cg-elevated)] cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Saved ({snapshot.savedPrompts.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex items-center">
              <ChevronUp className="w-3.5 h-3.5 text-[var(--cg-secondary)] pointer-events-none ml-2.5 absolute" />
              <select
                aria-label="Execution Model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="appearance-none rounded-full border border-[var(--cg-border)] bg-[var(--cg-elevated)] pl-7 pr-3.5 py-1.5 text-xs font-medium text-[var(--cg-ink)] focus:outline-none cursor-pointer"
              >
                {SUPPORTED_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              aria-label="Run Supervisor"
              disabled={busy || !prompt.trim()}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)] disabled:opacity-35 hover:opacity-90 transition-opacity cursor-pointer"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUp className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </form>

      {menuOpen && (
        <div className="mt-2 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3 shadow-2xl space-y-2.5 z-30">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] text-xs font-medium text-[var(--cg-ink)] cursor-pointer"
              >
                <Paperclip className="w-3.5 h-3.5" />
                <span>Attach File</span>
              </button>
              {prompt.trim() && (
                <button
                  type="button"
                  onClick={() => savePromptPreset(prompt.trim().slice(0, 38), prompt.trim(), model)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] text-xs font-medium text-emerald-400 cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>Save Current Prompt</span>
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="text-[var(--cg-secondary)] hover:text-[var(--cg-ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-1.5">
            {snapshot.savedPrompts.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 p-2 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setPrompt(item.prompt);
                    setModel(item.model);
                    setMenuOpen(false);
                  }}
                  className="text-left min-w-0 flex-1 cursor-pointer"
                >
                  <div className="text-xs font-semibold text-[var(--cg-ink)] truncate">{item.title}</div>
                  <div className="text-[11px] text-[var(--cg-muted)] truncate">{item.prompt}</div>
                </button>
                <button
                  type="button"
                  onClick={() => deleteSavedPrompt(item.id)}
                  className="p-1 text-[var(--cg-muted)] hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
