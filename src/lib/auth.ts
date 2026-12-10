import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';
import { eq } from 'drizzle-orm';
import { getDb, hasDatabaseUrl, schema } from '@/db';
import { ensureDemoSeedForUser, ensureUserWorkspaceProvisioned } from './server-store';

export const DEMO_OPERATOR_EMAIL = 'akash@akashworks.online';
export const DEMO_OPERATOR_PASSWORD =
  process.env.CARTGEIST_DEMO_PASSWORD || 'CartGeist!Operator2026';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
}

function getTrustedOrigins(): string[] {
  const origins = new Set<string>([
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3005',
    'https://cartgeist-os.vercel.app',
  ]);
  const envCandidates = [
    process.env.BETTER_AUTH_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : undefined,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
  ];
  for (const candidate of envCandidates) {
    if (candidate && candidate.startsWith('http')) {
      origins.add(candidate.replace(/\/$/, ''));
    }
  }
  return Array.from(origins);
}

function createAuthInstance() {
  const db = getDb();
  const secret =
    process.env.BETTER_AUTH_SECRET ||
    process.env.AUTH_SECRET ||
    'cartgeist-os-local-dev-secret-change-in-prod-32';

  return betterAuth({
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    basePath: '/api/auth',
    secret,
    trustedOrigins: getTrustedOrigins(),
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      minPasswordLength: 6,
    },
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 300,
      },
    },
    advanced: {
      cookiePrefix: 'cartgeist',
    },
    plugins: [nextCookies()],
    databaseHooks: {
      user: {
        create: {
          after: async (createdUser) => {
            if (createdUser.email.toLowerCase() === DEMO_OPERATOR_EMAIL) {
              await ensureDemoSeedForUser({
                id: createdUser.id,
                name: createdUser.name,
                email: createdUser.email,
              });
            } else {
              await ensureUserWorkspaceProvisioned({
                id: createdUser.id,
                name: createdUser.name,
                email: createdUser.email,
              });
            }
          },
        },
      },
    },
  });
}

type BetterAuthInstance = ReturnType<typeof createAuthInstance>;

interface GlobalAuthCache {
  __cgBetterAuth?: BetterAuthInstance;
}

const g = globalThis as unknown as GlobalAuthCache;

export function getAuth(): BetterAuthInstance {
  if (!g.__cgBetterAuth) {
    g.__cgBetterAuth = createAuthInstance();
  }
  return g.__cgBetterAuth;
}

export async function getSessionUser(req?: Request): Promise<AuthenticatedUser | null> {
  if (!hasDatabaseUrl()) return null;
  try {
    const auth = getAuth();
    let reqHeaders: Headers;
    if (req) {
      reqHeaders = req.headers;
    } else {
      const { headers } = await import('next/headers');
      reqHeaders = await headers();
    }
    const result = await auth.api.getSession({ headers: reqHeaders });
    if (!result?.user) return null;
    return {
      id: result.user.id,
      name: result.user.name,
      email: result.user.email,
      emailVerified: Boolean(result.user.emailVerified),
    };
  } catch {
    return null;
  }
}

export async function ensureDemoAccountExists(): Promise<AuthenticatedUser> {
  const db = getDb();
  const existing = await db
    .select()
    .from(schema.user)
    .where(eq(schema.user.email, DEMO_OPERATOR_EMAIL))
    .limit(1);

  if (existing[0]) {
    const userObj = {
      id: existing[0].id,
      name: existing[0].name,
      email: existing[0].email,
      emailVerified: Boolean(existing[0].emailVerified),
    };
    await ensureDemoSeedForUser(userObj);
    return userObj;
  }

  const auth = getAuth();
  const res = await auth.api.signUpEmail({
    body: {
      name: 'Akash Jadon',
      email: DEMO_OPERATOR_EMAIL,
      password: DEMO_OPERATOR_PASSWORD,
    },
  });

  const userObj: AuthenticatedUser = {
    id: res.user.id,
    name: res.user.name,
    email: res.user.email,
    emailVerified: Boolean(res.user.emailVerified),
  };
  await ensureDemoSeedForUser(userObj);
  return userObj;
}
