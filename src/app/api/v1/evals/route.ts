import { NextResponse } from 'next/server';
import { runCartGeistEvalSuite } from '@/lib/evals';
import { readServerWorkspace, writeServerWorkspace } from '@/lib/server-store';
import type { WorkspaceSnapshot } from '@/lib/types';

export async function GET() {
  const snapshot = await readServerWorkspace();
  const summary = await runCartGeistEvalSuite(snapshot);
  snapshot.lastEvalRun = summary;
  await writeServerWorkspace(snapshot);
  return NextResponse.json({ ok: true, summary });
}

export async function POST(req: Request) {
  let clientSnapshot: Partial<WorkspaceSnapshot> | undefined;
  try {
    const body = (await req.json()) as { snapshot?: Partial<WorkspaceSnapshot> };
    clientSnapshot = body.snapshot;
  } catch {
    clientSnapshot = undefined;
  }
  const snapshot = await readServerWorkspace(clientSnapshot);
  const summary = await runCartGeistEvalSuite(snapshot);
  snapshot.lastEvalRun = summary;
  await writeServerWorkspace(snapshot);
  return NextResponse.json({ ok: true, summary });
}
