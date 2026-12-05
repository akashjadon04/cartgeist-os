import { NextResponse } from 'next/server';
import { INITIAL_AGENTS } from '@/lib/catalog';
import { buildMcpToolCatalog } from '@/lib/mcp';

export async function GET() {
  const mcpTools = buildMcpToolCatalog(INITIAL_AGENTS);
  return NextResponse.json({
    status: 'ok',
    service: 'cartgeist-os',
    version: '1.0.0',
    specialists: INITIAL_AGENTS.length,
    scopedTools: mcpTools.length,
    mcpEndpoint: '/api/mcp',
    redisConfigured: Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN),
    timestamp: new Date().toISOString(),
  });
}
