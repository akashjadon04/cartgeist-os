import { NextResponse } from 'next/server';
import { getAuth, getSessionUser } from '@/lib/auth';
import { hasDatabaseUrl } from '@/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({
      ok: true,
      signedIn: false,
      user: null,
      databaseConfigured: hasDatabaseUrl(),
    });
  }
  return NextResponse.json({
    ok: true,
    signedIn: true,
    user,
    databaseConfigured: hasDatabaseUrl(),
  });
}

export async function DELETE(req: Request) {
  if (!hasDatabaseUrl()) {
    return NextResponse.json({ ok: true, signedIn: false });
  }
  try {
    const res = await getAuth().api.signOut({
      headers: req.headers,
      asResponse: true,
    });
    return res;
  } catch {
    return NextResponse.json({ ok: true, signedIn: false });
  }
}
