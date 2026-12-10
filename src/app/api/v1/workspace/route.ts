import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { verifyAuditChain } from '@/lib/hmac';
import {
  isOfflineTestMode,
  readOfflineFallbackWorkspace,
  readUserWorkspace,
  writeOfflineFallbackWorkspace,
  writeUserWorkspace,
} from '@/lib/server-store';
import type { WorkspaceSnapshot } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (isOfflineTestMode()) {
    const snapshot = await readOfflineFallbackWorkspace();
    const verification = verifyAuditChain(snapshot.auditLedger);
    return NextResponse.json({ ok: true, snapshot, activeRole: 'Owner', auditVerification: verification });
  }

  const sessionUser = await getSessionUser(req);
  if (!sessionUser) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const url = new URL(req.url);
  const requestedOrgId = url.searchParams.get('orgId') || undefined;
  const { snapshot, activeRole } = await readUserWorkspace(sessionUser, requestedOrgId);
  const verification = verifyAuditChain(snapshot.auditLedger);
  return NextResponse.json({ ok: true, snapshot, activeRole, auditVerification: verification });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { snapshot?: Partial<WorkspaceSnapshot> };
    if (!body?.snapshot) {
      return NextResponse.json({ ok: false, error: 'Missing snapshot payload.' }, { status: 400 });
    }

    if (isOfflineTestMode()) {
      const merged = await readOfflineFallbackWorkspace(body.snapshot);
      await writeOfflineFallbackWorkspace(merged);
      const verification = verifyAuditChain(merged.auditLedger);
      return NextResponse.json({ ok: true, snapshot: merged, activeRole: 'Owner', auditVerification: verification });
    }

    const sessionUser = await getSessionUser(req);
    if (!sessionUser) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }

    const result = await writeUserWorkspace(sessionUser, body.snapshot);
    if (!result.ok) {
      return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
    }

    const verification = verifyAuditChain(result.snapshot.auditLedger);
    return NextResponse.json({
      ok: true,
      snapshot: result.snapshot,
      activeRole: result.activeRole,
      auditVerification: verification,
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Invalid workspace payload' },
      { status: 400 }
    );
  }
}
