import { NextResponse } from 'next/server';
import { buildMcpToolCatalog, handleMcpJsonRpc, type McpJsonRpcRequest } from '@/lib/mcp';
import { readServerWorkspace } from '@/lib/server-store';
import type { ToolScope } from '@/lib/types';

function parseScopes(raw: string | null | undefined, fallback: ToolScope[]): ToolScope[] {
  if (!raw) return fallback;
  const valid: ToolScope[] = [];
  for (const part of raw.split(',')) {
    const clean = part.trim().toLowerCase();
    if (clean === 'read' || clean === 'write' || clean === 'guarded') {
      if (!valid.includes(clean)) valid.push(clean);
    }
  }
  return valid.length > 0 ? valid : fallback;
}

export async function GET() {
  const snapshot = await readServerWorkspace();
  const tools = buildMcpToolCatalog(snapshot.agents, snapshot.workflows);
  return NextResponse.json({
    name: 'CartGeist Scoped MCP Server',
    protocolVersion: '2025-03-26',
    transport: 'HTTP JSON-RPC 2.0',
    toolCount: tools.length,
    scopes: ['read', 'write', 'guarded'],
    tools,
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as McpJsonRpcRequest & {
      allowedScopes?: ToolScope[];
      hitlApproved?: boolean;
    };
    const snapshot = await readServerWorkspace();
    const headerScopes = parseScopes(req.headers.get('x-mcp-scopes'), ['read', 'write']);
    const allowedScopes = Array.isArray(body.allowedScopes) && body.allowedScopes.length > 0
      ? body.allowedScopes
      : headerScopes;

    const response = handleMcpJsonRpc(body, {
      agents: snapshot.agents,
      workflows: snapshot.workflows,
      allowedScopes,
      hitlApproved: Boolean(body.hitlApproved),
    });

    return NextResponse.json(response);
  } catch (error) {
    return NextResponse.json(
      {
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32700,
          message: error instanceof Error ? error.message : 'Parse error',
        },
      },
      { status: 400 }
    );
  }
}
