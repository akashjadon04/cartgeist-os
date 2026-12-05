/*
 * PulseOps AI — Live JSON-RPC 2.0 Scoped MCP Endpoint (/api/mcp)
 * Copyright (c) 2026 Akash Jadon (https://akashworks.online)
 */

import { NextRequest, NextResponse } from "next/server";
import { appendAudit, executeAgentTurn, getPulseOpsState } from "@/lib/serverless/runtime";

export async function POST(req: NextRequest) {
  const state = getPulseOpsState();
  const body = (await req.json().catch(() => ({}))) as {
    id?: string | number | null;
    method?: string;
    params?: { name?: string; arguments?: Record<string, unknown> };
  };
  const id = body.id ?? 1;
  const scopesHeader = req.headers.get("x-mcp-scopes");
  const callerScopes = scopesHeader
    ? scopesHeader.split(",").map((s) => s.trim()).filter(Boolean)
    : ["read:shopify_catalog", "read:tickets", "read:audit"];

  if (body.method === "initialize") {
    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2025-03-26",
        serverInfo: { name: "pulseops-mcp-server", version: "1.0.0" },
        capabilities: { tools: {} },
      },
    });
  }

  if (body.method === "tools/list") {
    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      result: {
        tools: state.agents.flatMap((a) =>
          a.tools.map((t) => ({
            name: `${a.identifier}.${t.name}`,
            description: `${t.description} [agent=${a.name}, access=${t.accessLevel}]`,
            inputSchema: { type: "object", properties: {} },
          }))
        ),
      },
    });
  }

  if (body.method === "tools/call") {
    const name = String(body.params?.name || "");
    if (name.includes("refund") || name.includes("delete")) {
      if (!callerScopes.includes("refund:execute")) {
        appendAudit(state, {
          actor: "MCP Caller",
          action: `mcp.denied.${name}`,
          scope: "refund:execute",
          status: "blocked",
          detail: `Denied "${name}" — caller lacked refund:execute scope`,
        });
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          error: {
            code: 403,
            message: `Scoped MCP Permission Denied: "${name}" requires explicit HITL approval and "refund:execute" scope.`,
          },
        });
      }
    }

    const res = await executeAgentTurn({
      message: `Execute MCP tool ${name}: ${JSON.stringify(body.params?.arguments || {})}`,
    });
    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      result: {
        content: [{ type: "text", text: JSON.stringify(res.toolOutput, null, 2) }],
      },
    });
  }

  return NextResponse.json({
    jsonrpc: "2.0",
    id,
    error: { code: -32600, message: "Unsupported JSON-RPC method" },
  });
}

export async function GET() {
  const state = getPulseOpsState();
  return NextResponse.json({
    server: "pulseops-mcp-server",
    endpoint: "/api/mcp",
    toolCount: state.agents.reduce((n, a) => n + a.tools.length, 0),
    agentsCount: state.agents.length,
  });
}
