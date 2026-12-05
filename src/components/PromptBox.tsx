'use client';

import React, { useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Loader2,
  Paperclip,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { SUPPORTED_MODELS } from '@/lib/catalog';
import type { UploadedFileMeta } from '@/lib/types';
import { useWorkspace } from './WorkspaceProvider';

export function PromptBox({
  onSubmitPrompt,
  placeholder = 'Command CartGeist Supervisor (e.g., "Audit low-stock Shopify SKUs", "Issue $185 refund on #CG-4812", or "What is 2 + 2?")...',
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
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState(false);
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

  const handleSaveCurrent = () => {
    const clean = prompt.trim();
    if (!clean) {
      setSavedDrawerOpen(true);
      return;
    }
    savePromptPreset(clean.slice(0, 38), clean, model);
    setSaveFeedback(true);
    setTimeout(() => setSaveFeedback(false), 1800);
  };

  return (
    <div className="relative">
      <form
        onSubmit={handleSend}
        className="rounded-2xl border border-[#E6E2D8] bg-white shadow-sm focus-within:border-[#059669] transition-colors"
      >
        <div className="p-4 pb-2">
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder={placeholder}
            className="w-full resize-none bg-transparent text-sm text-[#141413] placeholder:text-[#847F75] focus:outline-none leading-relaxed"
          />

          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {attachments.map((file) => (
                <span
                  key={file.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F2EFE8] border border-[#E6E2D8] text-xs font-mono text-[#141413]"
                >
                  <span className="truncate max-w-[180px]">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== file.id))}
                    className="text-[#847F75] hover:text-[#C2410C]"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-[#E6E2D8] bg-[#F8F7F4]/70 rounded-b-2xl flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <select
              aria-label="Execution Model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="rounded-lg border border-[#E6E2D8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#141413] focus:outline-none focus:border-[#059669]"
            >
              {SUPPORTED_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>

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
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E6E2D8] bg-white text-xs font-medium text-[#5C5A54] hover:text-[#141413] hover:border-[#D1CBC0]"
            >
              {uploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Paperclip className="w-3.5 h-3.5" />
              )}
              <span>Attach</span>
            </button>

            <button
              type="button"
              onClick={handleSaveCurrent}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E6E2D8] bg-white text-xs font-medium text-[#5C5A54] hover:text-[#141413] hover:border-[#D1CBC0]"
            >
              {saveFeedback ? (
                <BookmarkCheck className="w-3.5 h-3.5 text-[#059669]" />
              ) : (
                <Bookmark className="w-3.5 h-3.5" />
              )}
              <span>{saveFeedback ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSavedDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E6E2D8] bg-white text-xs font-medium text-[#5C5A54] hover:text-[#141413]"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
              <span>Saved List ({snapshot.savedPrompts.length})</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={!prompt.trim() || busy}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#141413] text-white text-xs font-semibold hover:bg-[#292926] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            {busy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>{busy ? 'Routing...' : 'Run Supervisor'}</span>
          </button>
        </div>
      </form>

      {/* Saved List Drawer Modal */}
      {savedDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-[#141413]/45 backdrop-blur-[2px]"
            onClick={() => setSavedDrawerOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-white border-l border-[#E6E2D8] h-full flex flex-col shadow-2xl">
            <div className="p-4 border-b border-[#E6E2D8] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#141413]">Saved Operator Prompts</h3>
                <p className="text-xs text-[#5C5A54]">Load reusable prompts directly into composer</p>
              </div>
              <button
                type="button"
                onClick={() => setSavedDrawerOpen(false)}
                className="p-1.5 rounded-lg text-[#5C5A54] hover:bg-[#F2EFE8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {snapshot.savedPrompts.length === 0 ? (
                <div className="text-xs text-[#847F75] py-8 text-center">
                  No saved prompts yet. Type a prompt and click Save.
                </div>
              ) : (
                snapshot.savedPrompts.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl border border-[#E6E2D8] bg-[#F8F7F4]/70 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-bold text-[#141413]">{item.title}</div>
                      <button
                        type="button"
                        onClick={() => deleteSavedPrompt(item.id)}
                        className="text-[#847F75] hover:text-[#C2410C]"
                        aria-label={`Delete ${item.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[#5C5A54] leading-relaxed">{item.prompt}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] font-mono text-[#847F75]">{item.model}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setPrompt(item.prompt);
                          setModel(item.model);
                          setSavedDrawerOpen(false);
                        }}
                        className="px-2.5 py-1 rounded-md bg-[#141413] text-white text-[11px] font-semibold"
                      >
                        Load Prompt
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
