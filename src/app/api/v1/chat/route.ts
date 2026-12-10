import { NextResponse } from 'next/server';
import { executeAgentTurn } from '@/lib/agent-engine';
import { getSessionUser } from '@/lib/auth';
import {
  canRoleMutateWorkspace,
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
      prompt?: string;
      model?: string;
      orgId?: string;
      threadId?: string;
      byokKey?: string;
      byokProvider?: 'openrouter' | 'openai' | 'local';
      snapshot?: Partial<WorkspaceSnapshot>;
    };

    const prompt = body.prompt?.trim();
    if (!prompt) {
      return NextResponse.json({ ok: false, error: 'Prompt is required.' }, { status: 400 });
    }

    const headerKey = req.headers.get('x-byok-key') || undefined;

    if (isOfflineTestMode()) {
      const snapshot = await readOfflineFallbackWorkspace(body.snapshot);
      const result = await executeAgentTurn({
        prompt,
        model: body.model,
        orgId: body.orgId ?? snapshot.activeOrgId,
        threadId: body.threadId,
        byokKey: body.byokKey || headerKey,
        byokProvider: body.byokProvider,
        snapshot,
      });
      snapshot.hitlQueue = [...result.newHitlRequests, ...snapshot.hitlQueue];
      snapshot.auditLedger = [...snapshot.auditLedger, ...result.newAuditEntries];
      await writeOfflineFallbackWorkspace(snapshot);
      return NextResponse.json({
        ok: true,
        result,
        hitlQueue: snapshot.hitlQueue,
        auditLedger: snapshot.auditLedger,
      });
    }

    const sessionUser = await getSessionUser(req);
    if (!sessionUser) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { snapshot, activeRole } = await readUserWorkspace(sessionUser, body.orgId);

    // Role check: Viewer cannot trigger write/guarded tool execution in org workspace
    if (!canRoleMutateWorkspace(activeRole) && /refund|delete|create|update|launch|pause|budget/i.test(prompt)) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Viewer role is read-only and cannot invoke mutating or guarded commerce tools.',
        },
        { status: 403 }
      );
    }

    const result = await executeAgentTurn({
      prompt,
      model: body.model,
      orgId: snapshot.activeOrgId,
      threadId: body.threadId,
      byokKey: body.byokKey || headerKey || snapshot.profile.byokKey || undefined,
      byokProvider: body.byokProvider || snapshot.profile.byokProvider,
      snapshot,
    });

    snapshot.hitlQueue = [...result.newHitlRequests, ...snapshot.hitlQueue];
    snapshot.auditLedger = [...snapshot.auditLedger, ...result.newAuditEntries];

    const org = snapshot.organizations.find((o) => o.id === snapshot.activeOrgId);
    if (org) {
      const creditCost = 12 + result.toolCalls.length * 8;
      org.usedCredits += creditCost;
      org.creditBreakdown.agentRuns += 12;
      org.creditBreakdown.toolCalls += result.toolCalls.length * 8;
    }

    // Increment tool call counters on invoked agents
    const usedAgentIds = new Set(result.toolCalls.map((tc) => tc.agentId));
    snapshot.agents = snapshot.agents.map((ag) =>
      usedAgentIds.has(ag.id) ? { ...ag, metrics: { ...ag.metrics, calls: ag.metrics.calls + 1 } } : ag
    );

    await writeAuthenticatedSnapshotDirect(sessionUser, snapshot);

    return NextResponse.json({
      ok: true,
      result,
      hitlQueue: snapshot.hitlQueue,
      auditLedger: snapshot.auditLedger,
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Agent execution error' },
      { status: 500 }
    );
  }
}
