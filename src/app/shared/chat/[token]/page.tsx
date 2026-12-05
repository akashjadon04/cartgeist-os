'use client';

import React, { use } from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { CartGeistLogoMark, OperatorAvatarSvg } from '@/components/AppIcons';
import { RichText } from '@/components/RichText';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { formatRelativeTime } from '@/lib/workspace-store';

export default function SharedChatPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const { snapshot } = useWorkspace();

  const thread =
    snapshot.threads.find((t) => t.shareToken === token) ??
    snapshot.threads.find((t) => t.id === token) ??
    null;

  return (
    <div className="min-h-screen bg-[var(--cg-bg)] text-[var(--cg-ink)]">
      <header className="h-16 px-4 sm:px-8 border-b border-[var(--cg-border)] bg-[var(--cg-surface)] flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <CartGeistLogoMark size={28} />
          <div>
            <div className="text-sm font-semibold">CartGeist OS · Shared Transcript</div>
            <div className="text-[11px] font-mono text-[var(--cg-muted)]">READ-ONLY AUDIT VIEW</div>
          </div>
        </Link>
        <Link
          href="/chat"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] text-xs font-semibold text-[var(--cg-ink)] hover:border-[var(--cg-border-strong)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Open Operator Chat</span>
        </Link>
      </header>

      <main className="max-w-3xl mx-auto p-4 sm:p-8 space-y-5">
        {!thread ? (
          <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-8 text-center space-y-3">
            <h1 className="text-lg font-semibold">Shared Thread Not Found</h1>
            <p className="text-xs text-[var(--cg-secondary)]">
              No conversation matched token <code className="font-mono">{token}</code> in this workspace.
            </p>
            <Link
              href="/chat"
              className="inline-block px-4 py-2 rounded-lg bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)] text-xs font-semibold"
            >
              Return to Chat Workspace
            </Link>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 space-y-5">
            <div className="border-b border-[var(--cg-border)] pb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-lg font-semibold text-[var(--cg-ink)]">{thread.title}</h1>
                <div className="text-xs font-mono text-[var(--cg-muted)] mt-1">
                  Model: {thread.model} · Token: {token}
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-mono">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Read-Only Snapshot</span>
              </span>
            </div>

            <div className="space-y-4">
              {thread.messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div key={msg.id} className="flex items-start gap-3">
                    <OperatorAvatarSvg
                      initials={isUser ? 'AJ' : 'CG'}
                      variant={isUser ? 'operator' : 'supervisor'}
                      size={32}
                    />
                    <div className="flex-1 min-w-0 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-elevated)] p-3.5">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-xs font-semibold text-[var(--cg-ink)]">
                          {isUser ? 'Akash Jadon' : msg.agentName || 'CartGeist Supervisor'}
                        </span>
                        <span className="text-[10px] font-mono text-[var(--cg-muted)]">
                          {formatRelativeTime(msg.createdAt)}
                        </span>
                      </div>
                      <RichText content={msg.content} />
                      {msg.toolCalls && msg.toolCalls.length > 0 && (
                        <div className="mt-2.5 pt-2 border-t border-[var(--cg-border)] flex flex-wrap gap-1.5">
                          {msg.toolCalls.map((tc) => (
                            <span
                              key={tc.id}
                              className="px-2 py-0.5 rounded bg-[var(--cg-surface)] border border-[var(--cg-border)] text-[10px] font-mono text-emerald-400"
                            >
                              {tc.toolName} ({tc.scope})
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
