import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { INITIAL_AGENTS } from '@/lib/catalog';
import { buildMcpToolCatalog, handleMcpJsonRpc, type McpJsonRpcRequest } from '@/lib/mcp';
import {
  canRoleApproveHitl,
  getAllowedMcpScopesForRole,
  isOfflineTestMode,
  readOfflineFallbackWorkspace,
  readUserWorkspace,
} from '@/lib/server-store';
import type { ToolScope } from '@/lib/types';

export const dynamic = 'force-dynamic';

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

export async function GET(req: Request) {
  if (isOfflineTestMode()) {
    const snapshot = await readOfflineFallbackWorkspace();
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

  const sessionUser = await getSessionUser(req);
  if (!sessionUser) {
    const tools = buildMcpToolCatalog(INITIAL_AGENTS, []);
    return NextResponse.json({
      name: 'CartGeist Scoped MCP Server',
      protocolVersion: '2025-03-26',
      transport: 'HTTP JSON-RPC 2.0',
      toolCount: tools.length,
      scopes: ['read', 'write', 'guarded'],
      tools,
    });
  }

  const { snapshot, activeRole } = await readUserWorkspace(sessionUser);
  const tools = buildMcpToolCatalog(snapshot.agents, snapshot.workflows);
  return NextResponse.json({
    name: 'CartGeist Scoped MCP Server',
    protocolVersion: '2025-03-26',
    transport: 'HTTP JSON-RPC 2.0',
    toolCount: tools.length,
    scopes: getAllowedMcpScopesForRole(activeRole),
    tools,
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as McpJsonRpcRequest & {
      allowedScopes?: ToolScope[];
      hitlApproved?: boolean;
    };

    if (isOfflineTestMode()) {
      const snapshot = await readOfflineFallbackWorkspace();
      const headerScopes = parseScopes(req.headers.get('x-mcp-scopes'), ['read', 'write']);
      const allowedScopes =
        Array.isArray(body.allowedScopes) && body.allowedScopes.length > 0
          ? body.allowedScopes
          : headerScopes;

      const response = handleMcpJsonRpc(body, {
        agents: snapshot.agents,
        workflows: snapshot.workflows,
        allowedScopes,
        hitlApproved: Boolean(body.hitlApproved),
      });
      return NextResponse.json(response);
    }

    const sessionUser = await getSessionUser(req);
    if (!sessionUser) {
      return NextResponse.json(
        {
          jsonrpc: '2.0',
          id: body.id ?? null,
          error: { code: -32001, message: 'Authentication required for CartGeist MCP JSON-RPC.' },
        },
        { status: 401 }
      );
    }

    const { snapshot, activeRole } = await readUserWorkspace(sessionUser);
    const maxAllowedByRole = new Set(getAllowedMcpScopesForRole(activeRole));
    const headerScopes = parseScopes(req.headers.get('x-mcp-scopes'), Array.from(maxAllowedByRole));
    const requestedScopes =
      Array.isArray(body.allowedScopes) && body.allowedScopes.length > 0
        ? body.allowedScopes
        : headerScopes;

    // Enforce RBAC ceiling so Viewer cannot escalate scopes via body or headers
    const effectiveScopes = requestedScopes.filter(
      (s) => maxAllowedByRole.has(s) || (s === 'guarded' && canRoleApproveHitl(activeRole) && body.hitlApproved)
    );

    const response = handleMcpJsonRpc(body, {
      agents: snapshot.agents,
      workflows: snapshot.workflows,
      allowedScopes: effectiveScopes.length > 0 ? effectiveScopes : ['read'],
      hitlApproved: Boolean(body.hitlApproved) && canRoleApproveHitl(activeRole),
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
