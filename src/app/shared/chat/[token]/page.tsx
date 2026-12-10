'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { CartGeistLogoMark, OperatorAvatarSvg } from '@/components/AppIcons';
import { ClientTime } from '@/components/ClientTime';
import { RichText } from '@/components/RichText';
import { useWorkspace } from '@/components/WorkspaceProvider';
import type { ChatThread } from '@/lib/types';

export default function SharedChatPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const { snapshot } = useWorkspace();
  const [remoteThread, setRemoteThread] = useState<ChatThread | null>(null);
  const [authorName, setAuthorName] = useState('Operator');
  const [loading, setLoading] = useState(true);

  const localMatch =
    snapshot.sessionSignedIn
      ? snapshot.threads.find((t) => t.shareToken === token) ??
        snapshot.threads.find((t) => t.id === token) ??
        null
      : null;

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await fetch(`/api/shared/${encodeURIComponent(token)}`, { cache: 'no-store' });
        if (res.ok) {
          const data = (await res.json()) as {
            ok: boolean;
            thread?: ChatThread;
            authorName?: string;
          };
          if (active && data.ok && data.thread) {
            setRemoteThread(data.thread);
            if (data.authorName) setAuthorName(data.authorName);
          }
        }
      } catch {
        // Fallback to local context if signed in
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  const thread = localMatch ?? remoteThread;
  const userInitials = authorName
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'OP';

  return (
    <div className="min-h-screen bg-bg-dark-lm dark:bg-bg-dark text-text-lm dark:text-text font-generalSans">
      <header className="h-16 px-4 sm:px-8 border-b border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <CartGeistLogoMark size={28} />
          <div>
            <div className="text-sm font-semibold">CartGeist OS · Shared Transcript</div>
            <div className="text-[11px] font-mono text-text-muted-lm dark:text-text-muted">READ-ONLY AUDIT VIEW</div>
          </div>
        </Link>
        <Link
          href="/chat"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light text-xs font-semibold hover:border-[#0056D2]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Open Operator Chat</span>
        </Link>
      </header>

      <main className="max-w-3xl mx-auto p-4 sm:p-8 space-y-5">
        {loading && !thread ? (
          <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-8 text-center text-xs text-text-muted-lm dark:text-text-muted">
            Loading shared transcript from Neon Postgres...
          </div>
        ) : !thread ? (
          <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-8 text-center space-y-3">
            <h1 className="text-lg font-semibold">Shared Thread Not Found</h1>
            <p className="text-xs text-text-muted-lm dark:text-text-muted">
              No conversation matched token <code className="font-mono">{token}</code> in this workspace.
            </p>
            <Link
              href="/chat"
              className="inline-block px-4 py-2 rounded-lg bg-[#0056D2] text-white text-xs font-semibold"
            >
              Return to Chat Workspace
            </Link>
          </div>
        ) : (
          <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-6 space-y-5">
            <div className="border-b border-border-lm dark:border-border pb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-lg font-semibold">{thread.title}</h1>
                <div className="text-xs font-mono text-text-muted-lm dark:text-text-muted mt-1">
                  Model: {thread.model} · Token: {token}
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 text-[#0056D2] dark:text-primary border border-blue-500/30 text-xs font-mono">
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
                      initials={isUser ? userInitials : 'CG'}
                      variant={isUser ? 'operator' : 'supervisor'}
                      size={32}
                    />
                    <div className="flex-1 min-w-0 rounded-xl border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light p-3.5">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-xs font-semibold">
                          {isUser ? authorName : msg.agentName || 'CartGeist Supervisor'}
                        </span>
                        <span className="text-[10px] font-mono text-text-muted-lm dark:text-text-muted">
                          <ClientTime iso={msg.createdAt} />
                        </span>
                      </div>
                      <RichText content={msg.content} />
                      {msg.toolCalls && msg.toolCalls.length > 0 && (
                        <div className="mt-2.5 pt-2 border-t border-border-lm dark:border-border flex flex-wrap gap-1.5">
                          {msg.toolCalls.map((tc) => (
                            <span
                              key={tc.id}
                              className="px-2 py-0.5 rounded bg-bg-light-lm dark:bg-bg border border-border-lm dark:border-border text-[10px] font-mono text-[#0056D2] dark:text-primary"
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
