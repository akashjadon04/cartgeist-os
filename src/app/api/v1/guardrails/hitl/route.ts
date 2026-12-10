import { NextResponse } from 'next/server';
import { simulateToolOutput } from '@/lib/agent-engine';
import { getSessionUser } from '@/lib/auth';
import { createSignedAuditEntry } from '@/lib/hmac';
import {
  canRoleApproveHitl,
  isOfflineTestMode,
  readOfflineFallbackWorkspace,
  readUserWorkspace,
  writeAuthenticatedSnapshotDirect,
  writeOfflineFallbackWorkspace,
} from '@/lib/server-store';
import type { WorkspaceSnapshot } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      hitlId?: string;
      decision?: 'approved' | 'rejected';
      orgId?: string;
      snapshot?: Partial<WorkspaceSnapshot>;
    };

    if (!body.hitlId || (body.decision !== 'approved' && body.decision !== 'rejected')) {
      return NextResponse.json({ ok: false, error: 'hitlId and valid decision are required.' }, { status: 400 });
    }

    let snapshot: WorkspaceSnapshot;
    let sessionUser = null;

    if (isOfflineTestMode()) {
      snapshot = await readOfflineFallbackWorkspace(body.snapshot);
    } else {
      sessionUser = await getSessionUser(req);
      if (!sessionUser) {
        return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
      }
      const userWs = await readUserWorkspace(sessionUser, body.orgId ?? body.snapshot?.activeOrgId);
      if (!canRoleApproveHitl(userWs.activeRole)) {
        return NextResponse.json(
          {
            ok: false,
            error: `Role "${userWs.activeRole}" is not permitted to approve or reject guarded HITL operations.`,
          },
          { status: 403 }
        );
      }
      snapshot = userWs.snapshot;
    }

    const reqItem = snapshot.hitlQueue.find((h) => h.id === body.hitlId);
    if (!reqItem) {
      return NextResponse.json({ ok: false, error: 'HITL request not found.' }, { status: 404 });
    }

    const now = new Date().toISOString();
    reqItem.status = body.decision;
    reqItem.resolvedAt = now;
    reqItem.resolvedBy = snapshot.profile.name;

    const lastSeq = snapshot.auditLedger.reduce((max, e) => Math.max(max, e.seq), 0);
    const prevDigest =
      snapshot.auditLedger.length > 0
        ? [...snapshot.auditLedger].sort((a, b) => a.seq - b.seq)[snapshot.auditLedger.length - 1].hmacDigest
        : 'GENESIS';

    const executionResult =
      body.decision === 'approved' ? simulateToolOutput(reqItem.toolName, reqItem.input, snapshot) : null;

    const audit = createSignedAuditEntry({
      id: `aud-hitl-${Date.now().toString(36)}`,
      seq: lastSeq + 1,
      actor: `${snapshot.profile.name} (HITL Operator)`,
      action: `${reqItem.toolName}:${body.decision}`,
      scope: 'guarded',
      target: reqItem.actionSummary,
      status: body.decision,
      payload: {
        hitlId: reqItem.id,
        decision: body.decision,
        amountUsd: reqItem.amountUsd,
        executionResult,
      },
      prevDigest,
      timestamp: now,
    });

    snapshot.auditLedger = [...snapshot.auditLedger, audit];

    if (reqItem.threadId) {
      const thread = snapshot.threads.find((t) => t.id === reqItem.threadId);
      if (thread) {
        thread.updatedAt = now;
        thread.messages.push({
          id: `m-hitl-${Date.now().toString(36)}`,
          role: 'assistant',
          agentName: 'CartGeist Guardrails · HITL',
          content:
            body.decision === 'approved'
              ? `**HITL Approved by ${snapshot.profile.name}**\n\nExecuted \`${reqItem.toolName}\`: \`${JSON.stringify(executionResult)}\`\n- Audit receipt: \`${audit.hmacDigest.slice(0, 16)}...\``
              : `**HITL Rejected by ${snapshot.profile.name}**\n\nCancelled \`${reqItem.toolName}\` (\`$${reqItem.amountUsd.toFixed(2)}\`). No external funds or mutations were committed.`,
          createdAt: now,
        });
      }
    }

    if (isOfflineTestMode()) {
      await writeOfflineFallbackWorkspace(snapshot);
    } else if (sessionUser) {
      await writeAuthenticatedSnapshotDirect(sessionUser, snapshot);
    }

    return NextResponse.json({
      ok: true,
      item: reqItem,
      executionResult,
      audit,
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'HITL resolution failed' },
      { status: 500 }
    );
  }
}
