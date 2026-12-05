'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  Copy,
  ExternalLink,
  MessageSquarePlus,
  Share2,
  ShieldAlert,
  Terminal,
  X,
} from 'lucide-react';
import { AppShell } from './AppShell';
import { OperatorAvatarSvg } from './AppIcons';
import { PromptBox } from './PromptBox';
import { RichText } from './RichText';
import { useWorkspace } from './WorkspaceProvider';
import type { ToolCallTrace, UploadedFileMeta } from '@/lib/types';
import { formatRelativeTime } from '@/lib/workspace-store';

export function ChatWorkspaceView({ activeChatId }: { activeChatId?: string }) {
  const router = useRouter();
  const {
    snapshot,
    sendChatTurn,
    createEmptyThread,
    ensureShareToken,
  } = useWorkspace();

  const [busy, setBusy] = useState(false);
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

  const initials = snapshot.profile.name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2);

  return (
    <AppShell
      title={activeThread ? activeThread.title : 'Operator Chat'}
      subtitle="Multi-turn CartGeist Supervisor workspace with real-time scoped tool traces & shareable snapshots."
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E2D8] bg-white text-xs font-semibold text-[#141413] hover:border-[#059669]"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>New Thread</span>
          </button>
          {activeThread && (
            <button
              type="button"
              onClick={handleOpenShare}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141413] text-white text-xs font-semibold hover:bg-[#292926]"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share Chat</span>
            </button>
          )}
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Thread List */}
        <aside className="lg:col-span-3 rounded-2xl border border-[#E6E2D8] bg-white p-3 space-y-2">
          <div className="px-2 py-1 text-[11px] font-mono uppercase tracking-wider text-[#847F75]">
            Recent Threads ({snapshot.threads.length})
          </div>
          <div className="space-y-1 max-h-[540px] overflow-y-auto">
            {snapshot.threads.map((t) => {
              const selected = activeThread?.id === t.id;
              return (
                <Link
                  key={t.id}
                  href={`/chat/${t.id}`}
                  className={`block p-2.5 rounded-xl border transition-colors ${
                    selected
                      ? 'border-[#141413] bg-[#F8F7F4]'
                      : 'border-transparent hover:bg-[#F8F7F4] hover:border-[#E6E2D8]'
                  }`}
                >
                  <div className="text-xs font-bold text-[#141413] truncate">{t.title}</div>
                  <div className="flex items-center justify-between text-[10px] font-mono text-[#847F75] mt-1">
                    <span>{t.messages.length} msgs</span>
                    <span>{formatRelativeTime(t.updatedAt)}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </aside>

        {/* Center Message Stream + Composer */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-2xl border border-[#E6E2D8] bg-white p-4 sm:p-5 min-h-[420px] max-h-[600px] overflow-y-auto space-y-4">
            {!activeThread || activeThread.messages.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <div className="text-sm font-bold text-[#141413]">
                  Start an Orchestrated Operator Session
                </div>
                <p className="text-xs text-[#5C5A54] max-w-md mx-auto">
                  Ask a direct math question (&quot;What is 2 + 2?&quot;), inspect Shopify inventory,
                  compare Meta vs Google ROAS, or test the $100 HITL approval cap.
                </p>
              </div>
            ) : (
              activeThread.messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
                  >
                    <OperatorAvatarSvg
                      initials={isUser ? initials : 'CG'}
                      variant={isUser ? 'operator' : 'supervisor'}
                      size={32}
                    />
                    <div
                      className={`max-w-[85%] rounded-2xl p-3.5 border ${
                        isUser
                          ? 'bg-[#141413] text-[#F8F7F4] border-[#141413]'
                          : msg.guardrailFlag?.blocked
                            ? 'bg-[#FEF2F2] border-[#FECACA] text-[#141413]'
                            : 'bg-[#F8F7F4] border-[#E6E2D8] text-[#141413]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-1.5">
                        <span
                          className={`text-[11px] font-mono font-semibold ${
                            isUser ? 'text-[#A7F3D0]' : 'text-[#059669]'
                          }`}
                        >
                          {isUser ? snapshot.profile.name : msg.agentName || 'CartGeist Supervisor'}
                        </span>
                        <span
                          className={`text-[10px] font-mono ${
                            isUser ? 'text-[#D1CBC0]' : 'text-[#847F75]'
                          }`}
                        >
                          {formatRelativeTime(msg.createdAt)}
                        </span>
                      </div>

                      {isUser ? (
                        <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap break-words">
                          {msg.content}
                        </p>
                      ) : (
                        <RichText content={msg.content} />
                      )}

                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {msg.attachments.map((att) => (
                            <span
                              key={att.id}
                              className="px-2 py-0.5 rounded bg-white/15 border border-white/20 text-[10px] font-mono"
                            >
                              {att.name}
                            </span>
                          ))}
                        </div>
                      )}

                      {msg.hitlRequestId && (
                        <div className="mt-2.5 pt-2 border-t border-[#E6E2D8] flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#B45309]">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Paused: {msg.hitlRequestId}</span>
                          </span>
                          <Link
                            href="/guardrails"
                            className="px-2.5 py-1 rounded-md bg-[#D97706] text-white text-[11px] font-semibold"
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

          <PromptBox onSubmitPrompt={handleSubmit} busy={busy} initialModel={activeThread?.model} />
        </div>

        {/* Right Side Panel: Agents & Tool Calls */}
        <aside className="lg:col-span-3 rounded-2xl border border-[#E6E2D8] bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Terminal className="w-4 h-4 text-[#059669]" />
              <h2 className="text-xs font-bold text-[#141413]">Agents &amp; Tool Calls</h2>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[#F2EFE8] text-[10px] font-mono font-semibold text-[#141413]">
              {allToolCalls.length}
            </span>
          </div>

          {allToolCalls.length === 0 ? (
            <div className="p-4 rounded-xl border border-dashed border-[#E6E2D8] bg-[#F8F7F4]/60 text-xs text-[#5C5A54] leading-relaxed">
              No specialist tool calls executed in this thread yet. Direct math &amp; general queries
              intentionally bypass storefront tools.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
              {allToolCalls.map((tc) => (
                <div
                  key={tc.id}
                  className="p-3 rounded-xl border border-[#E6E2D8] bg-[#F8F7F4]/80 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#141413] truncate">
                      {tc.agentName}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold uppercase ${
                        tc.status === 'completed'
                          ? 'bg-[#ECFDF5] text-[#059669]'
                          : tc.status === 'paused_hitl'
                            ? 'bg-[#FEF3C7] text-[#B45309]'
                            : 'bg-[#FEF2F2] text-[#C2410C]'
                      }`}
                    >
                      {tc.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-[#141413] font-semibold truncate">{tc.toolName}</span>
                    <span className="text-[#847F75]">{tc.scope} · {tc.latencyMs}ms</span>
                  </div>

                  <details className="text-[11px]">
                    <summary className="cursor-pointer font-mono text-[#5C5A54] hover:text-[#141413]">
                      JSON Input / Output
                    </summary>
                    <pre className="mt-1.5 p-2 rounded-lg bg-white border border-[#E6E2D8] text-[10px] overflow-x-auto text-[#141413]">
                      {JSON.stringify({ input: tc.input, output: tc.output }, null, 2)}
                    </pre>
                  </details>

                  <div className="text-[10px] font-mono text-[#847F75] truncate">
                    HMAC: {tc.hmacDigest.slice(0, 18)}…
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      {/* Share Chat Modal */}
      {shareModalOpen && shareToken && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#141413]/45 backdrop-blur-[2px]"
            onClick={() => setShareModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white border border-[#E6E2D8] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#141413]">Share Read-Only Thread</h3>
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                className="p-1 rounded-md text-[#5C5A54] hover:bg-[#F2EFE8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#5C5A54]">
              Anyone with this link can inspect the read-only conversation and tool call receipts.
            </p>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F8F7F4] border border-[#E6E2D8]">
              <code className="flex-1 text-xs font-mono text-[#141413] truncate">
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
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#141413] text-white text-xs font-semibold"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="flex items-center justify-end gap-2">
              <Link
                href={`/shared/chat/${shareToken}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857]"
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
