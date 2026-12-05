'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  PanelRight,
  Plus,
  Share2,
  ShieldAlert,
  Terminal,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { PromptBox } from '@/components/PromptBox';
import { RichText } from '@/components/RichText';
import { useWorkspace } from '@/components/WorkspaceProvider';
import type { ToolCallTrace, UploadedFileMeta } from '@/lib/types';
import { formatRelativeTime } from '@/lib/workspace-store';

export function ChatWorkspaceView({ activeChatId }: { activeChatId?: string }) {
  const router = useRouter();
  const { snapshot, sendChatTurn, createEmptyThread, ensureShareToken } = useWorkspace();

  const [busy, setBusy] = useState(false);
  const [showAgentsDrawer, setShowAgentsDrawer] = useState(true);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const activeThread = useMemo(() => {
    if (activeChatId) {
      return snapshot.threads.find((t) => t.id === activeChatId) ?? null;
    }
    return snapshot.threads[0] ?? null;
  }, [activeChatId, snapshot.threads]);

  const allToolCalls = useMemo(() => {
    if (!activeThread) return [] as ToolCallTrace[];
    return activeThread.messages.flatMap((m) => m.toolCalls ?? []);
  }, [activeThread]);

  const handleSubmit = async (payload: {
    prompt: string;
    model: string;
    attachments: UploadedFileMeta[];
  }) => {
    setBusy(true);
    try {
      const { thread } = await sendChatTurn({
        prompt: payload.prompt,
        model: payload.model,
        threadId: activeThread?.id,
        attachments: payload.attachments,
      });
      if (!activeChatId || activeChatId !== thread.id) {
        router.push(`/chat/${thread.id}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleNewChat = () => {
    const created = createEmptyThread('New Operator Session');
    router.push(`/chat/${created.id}`);
  };

  const handleOpenShare = () => {
    if (!activeThread) return;
    const tok = ensureShareToken(activeThread.id);
    setShareToken(tok);
    setShareModalOpen(true);
  };

  return (
    <AppShell hideHeaderTitle>
      <div className="space-y-4">
        {/* Chat Subheader matching exact Back / New Chat / Share Chat / Show Agents bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--cg-border)]">
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] text-xs font-medium text-[var(--cg-ink)] hover:bg-[var(--cg-elevated)]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </Link>
            <h1 className="text-sm sm:text-base font-bold text-[var(--cg-ink)] truncate max-w-md">
              {activeThread?.title || 'Operator Chat'}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {activeThread && (
              <button
                type="button"
                onClick={handleOpenShare}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] text-xs font-medium text-[var(--cg-ink)] hover:bg-[var(--cg-elevated)] cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share Chat</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAgentsDrawer((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] text-xs font-medium text-[var(--cg-ink)] hover:bg-[var(--cg-elevated)] cursor-pointer"
            >
              <PanelRight className="w-3.5 h-3.5" />
              <span>{showAgentsDrawer ? 'Hide Agents' : 'Show Agents'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Thread List */}
          <aside className="lg:col-span-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3 space-y-2.5">
            <button
              type="button"
              onClick={handleNewChat}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--cg-border-strong)] bg-[var(--cg-bg)] px-3 py-2 text-xs font-semibold text-[var(--cg-ink)] hover:bg-[var(--cg-elevated)] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Chat</span>
            </button>

            <div className="space-y-1 max-h-[540px] overflow-y-auto">
              {snapshot.threads.map((t) => {
                const selected = activeThread?.id === t.id;
                return (
                  <Link
                    key={t.id}
                    href={`/chat/${t.id}`}
                    className={`block p-2.5 rounded-xl border transition-colors ${
                      selected
                        ? 'border-[var(--cg-border-strong)] bg-[var(--cg-elevated)]'
                        : 'border-transparent hover:bg-[var(--cg-elevated)]/50'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[var(--cg-ink)] truncate">{t.title}</div>
                    <div className="flex items-center justify-between text-[10px] font-mono text-[var(--cg-muted)] mt-1">
                      <span>{t.messages.length} msgs</span>
                      <span>{formatRelativeTime(t.updatedAt)}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </aside>

          {/* Center Messages + Bottom Prompt Composer */}
          <div className={`${showAgentsDrawer ? 'lg:col-span-6' : 'lg:col-span-9'} space-y-4`}>
            <div className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 sm:p-5 min-h-[420px] max-h-[580px] overflow-y-auto space-y-4">
              {!activeThread || activeThread.messages.length === 0 ? (
                <div className="py-16 text-center space-y-2">
                  <div className="text-sm font-bold text-[var(--cg-ink)]">
                    Start an Orchestrated Session
                  </div>
                  <p className="text-xs text-[var(--cg-secondary)] max-w-md mx-auto">
                    Ask a direct question (&quot;2 + 2&quot;), inspect Shopify SKUs, or test a $185 refund HITL gate.
                  </p>
                </div>
              ) : (
                activeThread.messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-2 mb-1 text-[10px] font-mono uppercase tracking-wider text-[var(--cg-muted)]">
                        <span className={isUser ? 'text-sky-400' : 'text-emerald-400'}>
                          {isUser ? snapshot.profile.name : msg.agentName || 'ASSISTANT'}
                        </span>
                        <span>·</span>
                        <span>{formatRelativeTime(msg.createdAt)}</span>
                      </div>

                      <div
                        className={`max-w-[90%] rounded-2xl p-3.5 border text-sm ${
                          isUser
                            ? 'bg-[var(--cg-elevated)] border-[var(--cg-border-strong)] text-[var(--cg-ink)]'
                            : msg.guardrailFlag?.blocked
                              ? 'bg-rose-950/30 border-rose-500/40 text-rose-100'
                              : 'bg-[var(--cg-bg)] border-[var(--cg-border)] text-[var(--cg-ink)]'
                        }`}
                      >
                        {isUser ? (
                          <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap break-words">
                            {msg.content}
                          </p>
                        ) : (
                          <RichText content={msg.content} />
                        )}

                        {msg.hitlRequestId && (
                          <div className="mt-3 pt-2.5 border-t border-[var(--cg-border)] flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-400">
                              <ShieldAlert className="w-3.5 h-3.5" />
                              <span>Paused: {msg.hitlRequestId}</span>
                            </span>
                            <Link
                              href="/guardrails"
                              className="px-2.5 py-1 rounded-md bg-amber-500 text-zinc-950 text-[11px] font-bold"
                            >
                              Review HITL →
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <PromptBox
              placeholder="Type a message..."
              onSubmitPrompt={handleSubmit}
              busy={busy}
              initialModel={activeThread?.model}
            />
          </div>

          {/* Right Drawer: Agents & Tool Call HMAC Proofs */}
          {showAgentsDrawer && (
            <aside className="lg:col-span-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Terminal className="w-4 h-4 text-emerald-400" />
                  <h2 className="text-xs font-bold text-[var(--cg-ink)]">Agents &amp; Tool Calls</h2>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[var(--cg-elevated)] border border-[var(--cg-border)] text-[10px] font-mono font-semibold text-[var(--cg-ink)]">
                  {allToolCalls.length}
                </span>
              </div>

              {allToolCalls.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-[var(--cg-border)] text-xs text-[var(--cg-secondary)] leading-relaxed">
                  No specialist tools called yet. Math/general queries bypass tools cleanly.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
                  {allToolCalls.map((tc) => (
                    <div
                      key={tc.id}
                      className="p-3 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-bg)] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--cg-ink)] truncate">
                          {tc.agentName}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold uppercase bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                          {tc.status}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-sky-400 truncate">{tc.toolName}</span>
                        <span className="text-[var(--cg-muted)]">
                          {tc.scope} · {tc.latencyMs}ms
                        </span>
                      </div>

                      <details className="text-[11px]">
                        <summary className="cursor-pointer font-mono text-[var(--cg-secondary)] hover:text-[var(--cg-ink)]">
                          JSON Input / Output
                        </summary>
                        <pre className="mt-1.5 p-2 rounded-lg bg-[var(--cg-surface)] border border-[var(--cg-border)] text-[10px] overflow-x-auto text-[var(--cg-ink)]">
                          {JSON.stringify({ input: tc.input, output: tc.output }, null, 2)}
                        </pre>
                      </details>

                      <div className="text-[10px] font-mono text-[var(--cg-muted)] truncate">
                        HMAC: {tc.hmacDigest.slice(0, 18)}…
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </aside>
          )}
        </div>
      </div>

      {/* Share Chat Modal */}
      {shareModalOpen && shareToken && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
          <div className="w-full max-w-md rounded-2xl bg-[var(--cg-surface)] border border-[var(--cg-border)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--cg-ink)]">Share Read-Only Thread</h3>
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                className="p-1 text-[var(--cg-secondary)] hover:text-[var(--cg-ink)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--cg-secondary)]">
              Anyone with this link can inspect the read-only transcript and tool call HMAC receipts.
            </p>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--cg-bg)] border border-[var(--cg-border)]">
              <code className="flex-1 text-xs font-mono text-[var(--cg-ink)] truncate">
                {`/shared/chat/${shareToken}`}
              </code>
              <button
                type="button"
                onClick={() => {
                  const full = `${window.location.origin}/shared/chat/${shareToken}`;
                  void navigator.clipboard?.writeText(full);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)] text-xs font-semibold cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="flex items-center justify-end gap-2">
              <Link
                href={`/shared/chat/${shareToken}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-bold hover:bg-emerald-400"
              >
                <span>Open Shared View</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
