import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { runCartGeistEvalSuite } from '@/lib/evals';
import {
  isOfflineTestMode,
  readOfflineFallbackWorkspace,
  readUserWorkspace,
  writeAuthenticatedSnapshotDirect,
  writeOfflineFallbackWorkspace,
} from '@/lib/server-store';
import type { WorkspaceSnapshot } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (isOfflineTestMode()) {
    const snapshot = await readOfflineFallbackWorkspace();
    const summary = await runCartGeistEvalSuite(snapshot);
    snapshot.lastEvalRun = summary;
    await writeOfflineFallbackWorkspace(snapshot);
    return NextResponse.json({ ok: true, summary });
  }

  const sessionUser = await getSessionUser(req);
  if (!sessionUser) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { snapshot } = await readUserWorkspace(sessionUser);
  const summary = await runCartGeistEvalSuite(snapshot);
  snapshot.lastEvalRun = summary;
  await writeAuthenticatedSnapshotDirect(sessionUser, snapshot);
  return NextResponse.json({ ok: true, summary });
}

export async function POST(req: Request) {
  if (isOfflineTestMode()) {
    let clientSnapshot: Partial<WorkspaceSnapshot> | undefined;
    try {
      const body = (await req.json()) as { snapshot?: Partial<WorkspaceSnapshot> };
      clientSnapshot = body.snapshot;
    } catch {
      clientSnapshot = undefined;
    }
    const snapshot = await readOfflineFallbackWorkspace(clientSnapshot);
    const summary = await runCartGeistEvalSuite(snapshot);
    snapshot.lastEvalRun = summary;
    await writeOfflineFallbackWorkspace(snapshot);
    return NextResponse.json({ ok: true, summary });
  }

  const sessionUser = await getSessionUser(req);
  if (!sessionUser) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  let orgId: string | undefined;
  try {
    const body = (await req.json()) as { orgId?: string; snapshot?: Partial<WorkspaceSnapshot> };
    orgId = body.orgId ?? body.snapshot?.activeOrgId;
  } catch {
    orgId = undefined;
  }

  const { snapshot } = await readUserWorkspace(sessionUser, orgId);
  const summary = await runCartGeistEvalSuite(snapshot);
  snapshot.lastEvalRun = summary;
  const org = snapshot.organizations.find((o) => o.id === snapshot.activeOrgId);
  if (org) {
    org.usedCredits += 24;
    org.creditBreakdown.evals += 24;
  }
  await writeAuthenticatedSnapshotDirect(sessionUser, snapshot);
  return NextResponse.json({ ok: true, summary });
}
