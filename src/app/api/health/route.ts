import { sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb, hasDatabaseUrl } from '@/db';
import { INITIAL_AGENTS } from '@/lib/catalog';
import { buildMcpToolCatalog } from '@/lib/mcp';

export const dynamic = 'force-dynamic';

export async function GET() {
  const mcpTools = buildMcpToolCatalog(INITIAL_AGENTS);
  let dbConnected = false;
  if (hasDatabaseUrl()) {
    try {
      await getDb().execute(sql`SELECT 1`);
      dbConnected = true;
    } catch {
      dbConnected = false;
    }
  }

  return NextResponse.json({
    status: 'ok',
    service: 'cartgeist-os',
    version: '2.0.0',
    specialists: INITIAL_AGENTS.length,
    scopedTools: mcpTools.length,
    mcpEndpoint: '/api/mcp',
    storageEngine: 'neon-postgres-sql',
    authEngine: 'better-auth',
    databaseConfigured: hasDatabaseUrl(),
    databaseConnected: dbConnected,
    timestamp: new Date().toISOString(),
  });
}
