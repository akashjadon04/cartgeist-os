import { NextResponse } from 'next/server';
import { readServerWorkspace, writeServerWorkspace } from '@/lib/server-store';

export async function GET() {
  const snapshot = await readServerWorkspace();
  return NextResponse.json({
    authenticated: snapshot.sessionSignedIn,
    profile: {
      name: snapshot.profile.name,
      email: snapshot.profile.email,
      role: snapshot.profile.role,
      orgId: snapshot.activeOrgId,
    },
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      mode?: 'sandbox' | 'credentials';
      email?: string;
      name?: string;
    };
    const snapshot = await readServerWorkspace();
    const nextEmail = body.email?.trim() || 'akash@akashworks.online';
    const nextName =
      body.name?.trim() ||
      (nextEmail === 'akash@akashworks.online' ? 'Akash Jadon' : nextEmail.split('@')[0].replace(/[._-]+/g, ' '));

    snapshot.sessionSignedIn = true;
    snapshot.profile = {
      ...snapshot.profile,
      name: nextName,
      email: nextEmail,
      verified: true,
      active: true,
      lastActiveAt: new Date().toISOString(),
    };
    await writeServerWorkspace(snapshot);

    const res = NextResponse.json({
      ok: true,
      authenticated: true,
      profile: snapshot.profile,
    });
    res.cookies.set('cg_session', nextEmail, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid session payload' }, { status: 400 });
  }
}

export async function DELETE() {
  const snapshot = await readServerWorkspace();
  snapshot.sessionSignedIn = false;
  await writeServerWorkspace(snapshot);

  const res = NextResponse.json({ ok: true, authenticated: false });
  res.cookies.set('cg_session', '', { path: '/', maxAge: 0 });
  return res;
}
