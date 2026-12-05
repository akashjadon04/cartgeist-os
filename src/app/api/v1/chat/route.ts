import { NextResponse } from 'next/server';
import { executeAgentTurn } from '@/lib/agent-engine';
import { readServerWorkspace, writeServerWorkspace } from '@/lib/server-store';
import type { WorkspaceSnapshot } from '@/lib/types';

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

    const snapshot = await readServerWorkspace(body.snapshot);
    const headerKey = req.headers.get('x-byok-key') || undefined;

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

    const org = snapshot.organizations.find((o) => o.id === (body.orgId ?? snapshot.activeOrgId));
    if (org) {
      const creditCost = 12 + result.toolCalls.length * 8;
      org.usedCredits += creditCost;
      org.creditBreakdown.agentRuns += 12;
      org.creditBreakdown.toolCalls += result.toolCalls.length * 8;
    }

    await writeServerWorkspace(snapshot);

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
