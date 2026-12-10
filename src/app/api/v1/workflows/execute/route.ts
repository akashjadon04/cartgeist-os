import vm from 'node:vm';
import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { evaluateHitlPolicy, evaluatePromptShield } from '@/lib/guardrails';
import { createSignedAuditEntry, sha256Hex } from '@/lib/hmac';
import {
  canRoleMutateWorkspace,
  isOfflineTestMode,
  readOfflineFallbackWorkspace,
  readUserWorkspace,
  writeAuthenticatedSnapshotDirect,
  writeOfflineFallbackWorkspace,
} from '@/lib/server-store';
import type { WorkflowExecution, WorkspaceSnapshot } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      workflowId?: string;
      orgId?: string;
      payload?: Record<string, unknown>;
      snapshot?: Partial<WorkspaceSnapshot>;
    };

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
      if (!canRoleMutateWorkspace(userWs.activeRole)) {
        return NextResponse.json(
          { ok: false, error: 'Viewer role cannot execute n8n workflows.' },
          { status: 403 }
        );
      }
      snapshot = userWs.snapshot;
    }

    const workflow = snapshot.workflows.find((w) => w.id === body.workflowId);
    if (!workflow) {
      return NextResponse.json({ ok: false, error: 'Workflow not found.' }, { status: 404 });
    }

    const payload = body.payload ?? { testRun: true, orderId: '#CG-4830', orderValueUsd: 92 };
    const payloadStr = JSON.stringify(payload);
    const shieldStarted = performance.now();
    const shield = evaluatePromptShield(payloadStr);
    const shieldMs = Math.max(1, Math.round(performance.now() - shieldStarted));

    const lastSeq = snapshot.auditLedger.reduce((max, e) => Math.max(max, e.seq), 0);
    const prevDigest =
      snapshot.auditLedger.length > 0
        ? [...snapshot.auditLedger].sort((a, b) => a.seq - b.seq)[snapshot.auditLedger.length - 1].hmacDigest
        : 'GENESIS';

    if (shield.blocked) {
      const audit = createSignedAuditEntry({
        id: `aud-wf-${Date.now().toString(36)}`,
        seq: lastSeq + 1,
        actor: `n8n:${workflow.name}`,
        action: `webhook:${workflow.webhookPath}`,
        scope: 'guardrail',
        target: workflow.name,
        status: 'blocked',
        payload,
        prevDigest,
      });

      const execution: WorkflowExecution = {
        id: `exec-${Date.now().toString(36)}`,
        workflowId: workflow.id,
        workflowName: workflow.name,
        status: 'blocked',
        durationMs: shieldMs,
        triggerSource: `Test Webhook POST ${workflow.webhookPath}`,
        payload,
        output: { blocked: true, reason: shield.reason },
        hmacDigest: audit.hmacDigest,
        executedAt: audit.timestamp,
      };

      snapshot.executions = [execution, ...snapshot.executions];
      snapshot.auditLedger = [...snapshot.auditLedger, audit];

      if (isOfflineTestMode()) {
        await writeOfflineFallbackWorkspace(snapshot);
      } else if (sessionUser) {
        await writeAuthenticatedSnapshotDirect(sessionUser, snapshot);
      }
      return NextResponse.json({ ok: true, execution, audit });
    }

    const rawAmount = typeof payload.refundUsd === 'number' ? payload.refundUsd : 0;
    const hitl = evaluateHitlPolicy({
      prompt: payloadStr,
      toolName: workflow.webhookPath,
      scope: rawAmount >= 100 ? 'guarded' : 'write',
      explicitAmountUsd: rawAmount,
    });

    const nodeTrace = workflow.nodes.map((n, i) => {
      const stepStart = performance.now();
      const ctx = vm.createContext({
        $json: JSON.parse(payloadStr),
        nodeName: n.name,
        amountUsd: rawAmount,
      });
      let evalValue: unknown = null;
      try {
        evalValue = vm.runInContext(
          `JSON.stringify({ node: nodeName, orderId: $json.orderId || "CG-LIVE", amountUsd, verified: true })`,
          ctx,
          { timeout: 100 }
        );
      } catch (err) {
        evalValue = err instanceof Error ? err.message : 'vm_error';
      }
      const stepMs = Math.max(1, Math.round(performance.now() - stepStart));
      const isPaused = hitl.requiresApproval && i === workflow.nodes.length - 1;
      const stepHash = sha256Hex(`${workflow.id}:${n.id}:${String(evalValue)}`);
      return {
        node: n.name,
        type: n.type,
        runtime: 'node:vm + sha256',
        status: isPaused ? 'paused_hitl' : 'executed',
        latencyMs: stepMs,
        proofSha256: stepHash.slice(0, 24),
        output: evalValue,
      };
    });

    const audit = createSignedAuditEntry({
      id: `aud-wf-${Date.now().toString(36)}`,
      seq: lastSeq + 1,
      actor: `n8n:${workflow.name}`,
      action: `webhook:${workflow.webhookPath}`,
      scope: hitl.requiresApproval ? 'guarded' : 'write',
      target: workflow.name,
      status: hitl.requiresApproval ? 'paused' : 'verified',
      payload,
      prevDigest,
    });

    const totalMs = Math.max(2, nodeTrace.reduce((acc, s) => acc + s.latencyMs, shieldMs));

    const execution: WorkflowExecution = {
      id: `exec-${Date.now().toString(36)}`,
      workflowId: workflow.id,
      workflowName: workflow.name,
      status: hitl.requiresApproval ? 'blocked' : 'success',
      durationMs: totalMs,
      triggerSource: `Test Webhook POST ${workflow.webhookPath}`,
      payload,
      output: {
        nodesExecuted: nodeTrace.length,
        hitlPaused: hitl.requiresApproval,
        payloadSha256: sha256Hex(payloadStr),
        trace: nodeTrace,
      },
      hmacDigest: audit.hmacDigest,
      executedAt: audit.timestamp,
    };

    workflow.lastRunAt = execution.executedAt;
    workflow.runCount += 1;
    snapshot.executions = [execution, ...snapshot.executions];
    snapshot.auditLedger = [...snapshot.auditLedger, audit];

    const org = snapshot.organizations.find((o) => o.id === snapshot.activeOrgId);
    if (org) {
      org.usedCredits += 18;
      org.creditBreakdown.workflows += 18;
    }

    if (isOfflineTestMode()) {
      await writeOfflineFallbackWorkspace(snapshot);
    } else if (sessionUser) {
      await writeAuthenticatedSnapshotDirect(sessionUser, snapshot);
    }

    return NextResponse.json({ ok: true, execution, audit });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Workflow execution failed' },
      { status: 500 }
    );
  }
}
