import { NextResponse } from 'next/server';
import { getSharedThreadByToken, isOfflineTestMode, readOfflineFallbackWorkspace } from '@/lib/server-store';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token) {
    return NextResponse.json({ ok: false, error: 'Missing share token' }, { status: 400 });
  }

  if (isOfflineTestMode()) {
    const snap = await readOfflineFallbackWorkspace();
    const match =
      snap.threads.find((t) => t.shareToken === token || t.id === token) ?? null;
    if (!match) {
      return NextResponse.json({ ok: false, error: 'Shared thread not found' }, { status: 404 });
    }
    return NextResponse.json({
      ok: true,
      thread: match,
      authorName: snap.profile.name,
    });
  }

  const shared = await getSharedThreadByToken(token);
  if (!shared) {
    return NextResponse.json({ ok: false, error: 'Shared thread not found' }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    thread: {
      id: shared.shareToken,
      title: shared.title,
      orgId: shared.orgId,
      model: shared.model,
      shareToken: shared.shareToken,
      createdAt: shared.createdAt.toISOString(),
      updatedAt: shared.updatedAt.toISOString(),
      messages: shared.messages,
    },
    authorName: shared.authorName,
  });
}
