import { createInitialSnapshot } from './catalog';
import type { WorkspaceSnapshot } from './types';

const REDIS_KEY = 'cartgeist:workspace:v1';

interface GlobalWithCartGeist {
  __cartgeistMemorySnapshot?: WorkspaceSnapshot;
}

const g = globalThis as unknown as GlobalWithCartGeist;

async function getRedisClient() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  try {
    const mod = await import('@upstash/redis');
    return new mod.Redis({ url, token });
  } catch {
    return null;
  }
}

export async function readServerWorkspace(clientSnapshot?: Partial<WorkspaceSnapshot>): Promise<WorkspaceSnapshot> {
  const base = g.__cartgeistMemorySnapshot ?? createInitialSnapshot();

  const redis = await getRedisClient();
  let stored: WorkspaceSnapshot | null = null;
  if (redis) {
    try {
      const data = await redis.get<WorkspaceSnapshot>(REDIS_KEY);
      if (data && typeof data === 'object' && Array.isArray(data.agents)) {
        stored = data;
      }
    } catch {
      stored = null;
    }
  }

  const effective = stored ?? base;
  if (!clientSnapshot) {
    g.__cartgeistMemorySnapshot = effective;
    return effective;
  }

  const merged: WorkspaceSnapshot = {
    ...effective,
    ...clientSnapshot,
    profile: {
      ...effective.profile,
      ...(clientSnapshot.profile ?? {}),
    },
    organizations: clientSnapshot.organizations?.length ? clientSnapshot.organizations : effective.organizations,
    agents: clientSnapshot.agents?.length ? clientSnapshot.agents : effective.agents,
    threads: Array.isArray(clientSnapshot.threads) ? clientSnapshot.threads : effective.threads,
    tasks: Array.isArray(clientSnapshot.tasks) ? clientSnapshot.tasks : effective.tasks,
    workflows: Array.isArray(clientSnapshot.workflows) ? clientSnapshot.workflows : effective.workflows,
    executions: Array.isArray(clientSnapshot.executions) ? clientSnapshot.executions : effective.executions,
    secrets: Array.isArray(clientSnapshot.secrets) ? clientSnapshot.secrets : effective.secrets,
    assets: Array.isArray(clientSnapshot.assets) ? clientSnapshot.assets : effective.assets,
    hitlQueue: Array.isArray(clientSnapshot.hitlQueue) ? clientSnapshot.hitlQueue : effective.hitlQueue,
    auditLedger: Array.isArray(clientSnapshot.auditLedger) ? clientSnapshot.auditLedger : effective.auditLedger,
    savedPrompts: Array.isArray(clientSnapshot.savedPrompts) ? clientSnapshot.savedPrompts : effective.savedPrompts,
  };

  g.__cartgeistMemorySnapshot = merged;
  return merged;
}

export async function writeServerWorkspace(snapshot: WorkspaceSnapshot): Promise<void> {
  g.__cartgeistMemorySnapshot = snapshot;
  const redis = await getRedisClient();
  if (!redis) return;
  try {
    await redis.set(REDIS_KEY, snapshot);
  } catch {
    // Non-fatal fallback to in-memory store
  }
}
