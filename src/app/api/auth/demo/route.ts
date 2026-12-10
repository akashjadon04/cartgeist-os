import { NextResponse } from 'next/server';
import {
  DEMO_OPERATOR_EMAIL,
  DEMO_OPERATOR_PASSWORD,
  ensureDemoAccountExists,
  getAuth,
} from '@/lib/auth';
import { hasDatabaseUrl } from '@/db';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!hasDatabaseUrl()) {
    return NextResponse.json(
      { ok: false, error: 'Database is not configured.' },
      { status: 503 }
    );
  }
  try {
    await ensureDemoAccountExists();
    const auth = getAuth();
    const res = await auth.api.signInEmail({
      body: {
        email: DEMO_OPERATOR_EMAIL,
        password: DEMO_OPERATOR_PASSWORD,
      },
      headers: req.headers,
      asResponse: true,
    });
    return res;
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Demo login failed' },
      { status: 500 }
    );
  }
}
