import { simulateToolOutput } from './agent-engine';
import { INITIAL_AGENTS } from './catalog';
import { createSignedAuditEntry } from './hmac';
import type { SpecialistAgent, ToolScope, WorkflowItem } from './types';

export interface McpJsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface McpToolDescriptor {
  name: string;
  description: string;
  agentId: string;
  agentName: string;
  scope: ToolScope;
  requiresApproval: boolean;
  inputSchema: {
    type: 'object';
    properties: Record<string, { type: string; description: string }>;
    required: string[];
  };
}

export interface McpJsonRpcResponse {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: unknown;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

export function buildMcpToolCatalog(
  agents: SpecialistAgent[] = INITIAL_AGENTS,
  workflows: WorkflowItem[] = []
): McpToolDescriptor[] {
  const tools: McpToolDescriptor[] = [];

  for (const agent of agents) {
    for (const tool of agent.tools) {
      const properties: Record<string, { type: string; description: string }> = {};
      const required: string[] = [];
      for (const [paramKey, def] of Object.entries(tool.inputSchema)) {
        properties[paramKey] = {
          type: def.type,
          description: def.description,
        };
        if (def.required) {
          required.push(paramKey);
        }
      }
      tools.push({
        name: tool.name,
        description: `[${agent.name} · ${tool.scope.toUpperCase()}] ${tool.description}`,
        agentId: agent.id,
        agentName: agent.name,
        scope: tool.scope,
        requiresApproval: tool.scope === 'guarded',
        inputSchema: {
          type: 'object',
          properties,
          required,
        },
      });
    }
  }

  for (const wf of workflows) {
    if (!wf.active || !wf.mcpExposed) continue;
    tools.push({
      name: `n8n_${wf.id.replace(/[^a-z0-9_]/gi, '_')}`,
      description: `[n8n Workflow · WRITE] Execute "${wf.name}" (${wf.webhookPath})`,
      agentId: 'agent-supervisor',
      agentName: 'n8n Runtime Bridge',
      scope: 'write',
      requiresApproval: false,
      inputSchema: {
        type: 'object',
        properties: {
          payload: { type: 'object', description: 'JSON payload passed into webhook node' },
        },
        required: [],
      },
    });
  }

  return tools;
}

export function handleMcpJsonRpc(
  request: McpJsonRpcRequest,
  context?: {
    agents?: SpecialistAgent[];
    workflows?: WorkflowItem[];
    allowedScopes?: ToolScope[];
    hitlApproved?: boolean;
  }
): McpJsonRpcResponse {
  const id = request.id ?? null;
  const agents = context?.agents ?? INITIAL_AGENTS;
  const workflows = context?.workflows ?? [];
  const allowedScopes: ToolScope[] = context?.allowedScopes ?? ['read', 'write'];

  if (request.method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2025-03-26',
        capabilities: {
          tools: { listChanged: false },
        },
        serverInfo: {
          name: 'CartGeist Scoped MCP Server',
          version: '1.0.0',
          author: 'Akash Jadon',
        },
        activeScopes: allowedScopes,
      },
    };
  }

  const catalog = buildMcpToolCatalog(agents, workflows);

  if (request.method === 'tools/list') {
    const scopeFilter = request.params?.scope as ToolScope | undefined;
    const filtered = scopeFilter ? catalog.filter((t) => t.scope === scopeFilter) : catalog;
    return {
      jsonrpc: '2.0',
      id,
      result: {
        tools: filtered,
        totalCount: filtered.length,
        activeScopes: allowedScopes,
      },
    };
  }

  if (request.method === 'tools/call') {
    const name = String(request.params?.name ?? '');
    const args =
      request.params?.arguments && typeof request.params.arguments === 'object'
        ? (request.params.arguments as Record<string, unknown>)
        : {};

    const tool = catalog.find((t) => t.name === name);
    if (!tool) {
      return {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32601,
          message: `Unknown MCP tool "${name}". Call tools/list to inspect available scoped tools.`,
        },
      };
    }

    // RBAC scope enforcement
    if (!allowedScopes.includes(tool.scope)) {
      const audit = createSignedAuditEntry({
        id: `aud-mcp-deny-${Date.now().toString(36)}`,
        seq: 1,
        actor: 'MCP RBAC Gate',
        action: tool.name,
        scope: tool.scope,
        target: `Caller scopes [${allowedScopes.join(', ')}]`,
        status: 'blocked',
        payload: { tool: tool.name, requiredScope: tool.scope, allowedScopes },
        prevDigest: 'GENESIS',
      });
      return {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32003,
          message: `RBAC Scope Denied: "${tool.name}" requires "${tool.scope}" scope, but token only grants [${allowedScopes.join(', ')}].`,
          data: {
            tool: tool.name,
            requiredScope: tool.scope,
            allowedScopes,
            hmacDigest: audit.hmacDigest,
          },
        },
      };
    }

    if (tool.scope === 'guarded' && !context?.hitlApproved) {
      const audit = createSignedAuditEntry({
        id: `aud-mcp-hitl-${Date.now().toString(36)}`,
        seq: 1,
        actor: tool.agentName,
        action: tool.name,
        scope: 'guarded',
        target: 'MCP tools/call HITL Gate',
        status: 'paused',
        payload: { tool: tool.name, args },
        prevDigest: 'GENESIS',
      });
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: false,
          status: 'paused_hitl',
          tool: tool.name,
          scope: tool.scope,
          message: `Guarded MCP tool "${tool.name}" paused awaiting Human-in-the-Loop approval.`,
          hmacDigest: audit.hmacDigest,
        },
      };
    }

    const output = simulateToolOutput(tool.name, args);
    const audit = createSignedAuditEntry({
      id: `aud-mcp-ok-${Date.now().toString(36)}`,
      seq: 1,
      actor: tool.agentName,
      action: tool.name,
      scope: tool.scope,
      target: 'MCP tools/call',
      status: 'verified',
      payload: { tool: tool.name, args, output },
      prevDigest: 'GENESIS',
    });

    return {
      jsonrpc: '2.0',
      id,
      result: {
        isError: false,
        status: 'completed',
        tool: tool.name,
        scope: tool.scope,
        agentName: tool.agentName,
        hmacDigest: audit.hmacDigest,
        content: [
          {
            type: 'text',
            text: JSON.stringify(output, null, 2),
          },
        ],
        structuredContent: output,
      },
    };
  }

  return {
    jsonrpc: '2.0',
    id,
    error: {
      code: -32601,
      message: `Unsupported MCP JSON-RPC method "${request.method}".`,
    },
  };
}
