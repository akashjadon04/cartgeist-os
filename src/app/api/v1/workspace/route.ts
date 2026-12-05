import { NextResponse } from 'next/server';
import { verifyAuditChain } from '@/lib/hmac';
import { readServerWorkspace, writeServerWorkspace } from '@/lib/server-store';
import type { WorkspaceSnapshot } from '@/lib/types';

export async function GET() {
  const snapshot = await readServerWorkspace();
  const auditVerification = verifyAuditChain(snapshot.auditLedger);
  return NextResponse.json({
    ok: true,
    snapshot,
    auditVerification,
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { snapshot?: Partial<WorkspaceSnapshot> };
    const merged = await readServerWorkspace(body.snapshot);
    await writeServerWorkspace(merged);
    return NextResponse.json({
      ok: true,
      snapshot: merged,
      auditVerification: verifyAuditChain(merged.auditLedger),
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Sync failed' },
      { status: 400 }
    );
  }
}
