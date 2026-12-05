/*
 * PulseOps AI — Universal Serverless /api/v1 Router (Vercel Free Tier + Docker Proxy)
 * Copyright (c) 2026 Akash Jadon (https://akashworks.online)
 * Based on Ignitic (Copyright (c) 2026 Ignitic AI) — Apache 2.0 / Ignitic Open Source License.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  appendAudit,
  executeAgentTurn,
  getPulseOpsState,
  issueOperatorJwt,
  makeObjectId24,
  runPulseOpsEvalSuite,
} from "@/lib/serverless/runtime";

async function proxyIfConfigured(req: NextRequest, segments: string[]) {
  const internalUrl = process.env.API_INTERNAL_URL?.trim();
  if (!internalUrl) return null;
  const url = new URL(`${internalUrl.replace(/\/+$/, "")}/api/v1/${segments.join("/")}`);
  url.search = req.nextUrl.search;
  const init: RequestInit = {
    method: req.method,
    headers: req.headers,
  };
  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.arrayBuffer();
  }
  const upstream = await fetch(url.toString(), init);
  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: upstream.headers,
  });
}

async function readJsonSafe(req: NextRequest): Promise<Record<string, unknown>> {
  try {
    return (await req.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

async function handleRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: rawSegments } = await context.params;
  const segments = rawSegments || [];
  const proxied = await proxyIfConfigured(req, segments);
  if (proxied) return proxied;

  const route = segments.join("/");
  const method = req.method.toUpperCase();
  const state = getPulseOpsState();

  // ── Health ──────────────────────────────────────────────────────────────
  if (route === "health") {
    return NextResponse.json({
      status: "ok",
      runtime: "vercel-serverless",
      brand: "PulseOps AI",
      killSwitchPaused: state.killSwitchPaused,
    });
  }

  // ── Auth (Single-Operator Showcase Sandbox compliant with License 1.a) ──
  if (route === "auth/login" && method === "POST") {
    const body = await readJsonSafe(req);
    const token = issueOperatorJwt(state.user);
    return NextResponse.json({
      token,
      user: {
        ...state.user,
        email: typeof body.email === "string" && body.email.trim() ? body.email.trim() : state.user.email,
      },
    });
  }

  if (route === "auth/register" && method === "POST") {
    return NextResponse.json(
      {
        error:
          "Public multi-tenant SaaS signup is disabled in Single-Operator Showcase mode. Use 1-Click Operator Sandbox Login on /signin.",
      },
      { status: 403 }
    );
  }

  if (route === "auth/profile") {
    if (method === "GET") {
      return NextResponse.json({ user: state.user });
    }
    if (method === "PUT") {
      const body = await readJsonSafe(req);
      state.user = {
        ...state.user,
        first_name: typeof body.first_name === "string" ? body.first_name : state.user.first_name,
        last_name: typeof body.last_name === "string" ? body.last_name : state.user.last_name,
      };
      return NextResponse.json({ user: state.user });
    }
  }

  if (
    route === "auth/onboarding/personal" ||
    route === "auth/change-password" ||
    route === "auth/verify-email" ||
    route === "auth/forgot-password" ||
    route === "auth/reset-password" ||
    route === "auth/logout"
  ) {
    return NextResponse.json({ ok: true, message: "Completed in operator sandbox" });
  }

  // ── Organizations ───────────────────────────────────────────────────────
  if (route === "organizations" && method === "GET") {
    return NextResponse.json({ organizations: state.organizations });
  }
  if (route === "organizations" && method === "POST") {
    const body = await readJsonSafe(req);
    const created = {
      id: `org_${Date.now().toString(36)}`,
      name: String(body.name || "Agency Client Workspace"),
      description: String(body.description || "Commerce operations workspace"),
      employee_count: 1,
      user_role: "owner",
      joined_at: new Date().toISOString(),
      subscription_plan: "enterprise",
      ecommerce_domain: String(body.ecommerce_domain || "store.myshopify.com"),
      industry: String(body.industry || "E-Commerce"),
      company_size: String(body.company_size || "1-25"),
      website: String(body.website || "https://akashworks.online"),
      country: String(body.country || "India"),
      city: String(body.city || "Remote"),
    };
    state.organizations.push(created);
    return NextResponse.json({ organization: created, ...created }, { status: 201 });
  }
  if (segments[0] === "organizations" && segments.length >= 2) {
    const orgId = segments[1];
    const org = state.organizations.find((o) => o.id === orgId) || state.organizations[0];
    if (segments[2] === "business-profile") {
      if (method === "GET") return NextResponse.json({ business_profile: org.business_profile || {} });
      if (method === "PUT") {
        org.business_profile = await readJsonSafe(req);
        return NextResponse.json({ business_profile: org.business_profile });
      }
      if (method === "DELETE") {
        org.business_profile = {};
        return NextResponse.json({ ok: true });
      }
    }
    if (segments[2] === "members") {
      return NextResponse.json({
        members: [
          {
            id: state.user.id,
            first_name: state.user.first_name,
            last_name: state.user.last_name,
            email: state.user.email,
            role: "owner",
            joined_at: org.joined_at,
          },
        ],
      });
    }
    if (segments[2] === "invitations") {
      return NextResponse.json({ invitations: [] });
    }
    if (method === "GET") return NextResponse.json({ organization: org, ...org });
    return NextResponse.json({ ok: true, organization: org });
  }

  // ── Guardrails, HITL Approvals, Evals & MCP Governance (Neon Link Add-on) ─
  if (route === "guardrails") {
    if (method === "GET") {
      return NextResponse.json({
        killSwitchPaused: state.killSwitchPaused,
        hitlQueue: state.hitlQueue,
        auditLog: state.auditLog,
      });
    }
    if (method === "POST") {
      const body = await readJsonSafe(req);
      if (body.action === "kill_switch") {
        state.killSwitchPaused = Boolean(body.paused);
        appendAudit(state, {
          actor: state.user.email,
          action: state.killSwitchPaused ? "kill_switch.enabled" : "kill_switch.disabled",
          scope: "admin:kill_switch",
          status: state.killSwitchPaused ? "paused" : "allowed",
          detail: state.killSwitchPaused ? "Agent executions paused" : "Agent executions resumed",
        });
        return NextResponse.json({ ok: true, killSwitchPaused: state.killSwitchPaused });
      }
      if (body.action === "hitl_decide") {
        const item = state.hitlQueue.find((h) => h.id === body.id);
        if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
        item.status = body.decision === "reject" ? "rejected" : "approved";
        item.decided_by = `${state.user.first_name} ${state.user.last_name}`;
        item.decided_at = new Date().toISOString();
        appendAudit(state, {
          actor: item.decided_by,
          action: `hitl.${item.status}`,
          scope: "refund:execute",
          status: item.status === "approved" ? "allowed" : "blocked",
          detail: `${item.status.toUpperCase()} ${item.tool_name} ($${item.amount_usd})`,
        });
        return NextResponse.json({ ok: true, item });
      }
    }
  }

  if (route === "evals") {
    const report = await runPulseOpsEvalSuite();
    return NextResponse.json(report);
  }

  // ── Agents, Stream & Chat History ───────────────────────────────────────
  if (route === "agents/chat-stream" && method === "POST") {
    const body = await readJsonSafe(req);
    const messageText = String(body.message || "");
    const agents = Array.isArray(body.agents) ? (body.agents as string[]) : [];
    const model = typeof body.model === "string" ? body.model : undefined;
    const chatId = typeof body.chat_id === "string" ? body.chat_id : null;
    const orgId = typeof body.organization_id === "string" ? body.organization_id : null;

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const send = (obj: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
        };
        const result = await executeAgentTurn({
          message: messageText,
          agents,
          model,
          chatId,
          orgId,
        });

        send({ type: "request_submitted", request_id: result.requestId, chat_id: result.chatId });
        send({
          type: "stream_chunk",
          event: "stream_chunk",
          request_id: result.requestId,
          chat_id: result.chatId,
          chunk_type: "tool_call",
          agent_name: result.agentName,
          tool_name: result.toolName,
          tool_args: {},
        });
        send({
          type: "stream_chunk",
          event: "stream_chunk",
          request_id: result.requestId,
          chat_id: result.chatId,
          chunk_type: "tool_result",
          agent_name: result.agentName,
          tool_name: result.toolName,
          tool_output: JSON.stringify(result.toolOutput),
          is_final: false,
        });
        send({
          type: "stream_chunk",
          event: "stream_chunk",
          request_id: result.requestId,
          chat_id: result.chatId,
          chunk_type: "text",
          agent_name: result.agentName,
          content: result.assistantText,
          is_final: true,
        });
        send({ type: "done", event: "done", request_id: result.requestId, chat_id: result.chatId });
        controller.close();
      },
    });

    return new NextResponse(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });
  }

  if (route === "agents" || route === "agents/") {
    if (method === "GET") return NextResponse.json(state.agents);
    if (method === "POST") {
      const body = await readJsonSafe(req);
      const id = String(body.identifier || body.name || `custom_${Date.now().toString(36)}`)
        .toLowerCase()
        .replace(/[^a-z0-9_]+/g, "_");
      const created = {
        identifier: id,
        name: String(body.name || id),
        type: "custom" as const,
        status: "active",
        parent: "super_agent",
        description: String(body.description || "Custom PulseOps MCP agent"),
        system_prompt: String(body.system_prompt || "Execute assigned tools safely."),
        tags: Array.isArray(body.tags) ? (body.tags as string[]) : ["Custom"],
        tools: (Array.isArray(body.tools) ? body.tools : ["shopify_product_scraper"]).map((t: unknown) => ({
          name: typeof t === "string" ? t : String((t as { name?: string })?.name || "custom_tool"),
          description: "Scoped MCP tool",
          status: "connected",
          accessLevel: "read" as const,
        })),
      };
      state.agents.push(created);
      return NextResponse.json(created, { status: 201 });
    }
  }

  if (route === "agents/available-tools") {
    const tools = state.agents.flatMap((a) =>
      a.tools.map((t) => ({ name: t.name, description: t.description, agent: a.identifier }))
    );
    return NextResponse.json(tools);
  }

  if (route === "agents/chats" && method === "GET") {
    return NextResponse.json({
      chats: state.chats.map((c) => ({
        id: c.id,
        name: c.name,
        thread_id: c.thread_id,
        agents: c.agents,
        org_id: c.org_id,
      })),
      has_more: false,
    });
  }

  if (segments[0] === "agents" && segments[1] === "chats" && segments.length >= 3) {
    const chatId = segments[2];
    const chat = state.chats.find((c) => c.id === chatId);
    if (segments[3] === "messages") {
      return NextResponse.json({ messages: chat?.messages || [] });
    }
    if (segments[3] === "share" && method === "POST") {
      if (!chat) return NextResponse.json({ error: "Chat not found" }, { status: 404 });
      chat.share_token = chat.share_token || `shr_${makeObjectId24(chat.id).slice(0, 12)}`;
      return NextResponse.json({
        token: chat.share_token,
        share_url_path: `/shared/chat/${chat.share_token}`,
      });
    }
    if (method === "DELETE") {
      state.chats = state.chats.filter((c) => c.id !== chatId);
      return NextResponse.json({ success: true, message: "Chat deleted" });
    }
    return NextResponse.json(chat || { error: "Not found" }, { status: chat ? 200 : 404 });
  }

  if (segments[0] === "public" && segments[1] === "agents" && segments[2] === "chats" && segments[3] === "shared") {
    const token = segments[4];
    const chat = state.chats.find((c) => c.share_token === token) || state.chats[0];
    return NextResponse.json({ chat, messages: chat?.messages || [] });
  }

  if (segments[0] === "agents" && segments.length >= 2) {
    const agentId = segments[1];
    const agent = state.agents.find((a) => a.identifier === agentId) || state.agents[0];
    if (segments[2] === "get-agent" || segments.length === 2) {
      if (method === "DELETE") {
        state.agents = state.agents.filter((a) => a.identifier !== agentId);
        return NextResponse.json({ success: true });
      }
      return NextResponse.json({ ...agent, last_run_at: state.agentRuns[0]?.created_at });
    }
    if (segments[2] === "update-agent" && method === "PUT") {
      const body = await readJsonSafe(req);
      Object.assign(agent, body);
      return NextResponse.json(agent);
    }
    if (segments[2] === "tools") return NextResponse.json(agent.tools);
    if (segments[2] === "tool-calls") {
      const executions = state.toolExecutions.filter((t) =>
        t.ignitic_identifier.includes(agentId)
      );
      return NextResponse.json({
        executions,
        total: executions.length,
        page: 1,
        page_size: 50,
        total_pages: 1,
      });
    }
  }

  // ── Analytics ───────────────────────────────────────────────────────────
  if (route === "analytics/agent/runs") {
    return NextResponse.json({
      agent_runs: state.agentRuns,
      total: state.agentRuns.length,
      page: 1,
      page_size: 100,
      total_pages: 1,
    });
  }
  if (route === "analytics/tool/executions") {
    const isWf = req.nextUrl.searchParams.get("is_workflow");
    const filtered =
      isWf === "true" ? state.toolExecutions.filter((t) => t.is_workflow) : state.toolExecutions;
    return NextResponse.json({
      executions: filtered,
      total: filtered.length,
      page: 1,
      page_size: 100,
      total_pages: 1,
    });
  }

  // ── Credits ─────────────────────────────────────────────────────────────
  if (route === "credits/overview") {
    return NextResponse.json({
      owner_type: "organization",
      owner_id: state.organizations[0].id,
      plan: "enterprise",
      total_credits: 100000,
      credits_consumed: 1420,
      available_credits: 98580,
      cycle_start: new Date(Date.now() - 86400_000 * 15).toISOString(),
      cycle_end: new Date(Date.now() + 86400_000 * 15).toISOString(),
      status: "active",
    });
  }
  if (route === "credits/entitlements") {
    return NextResponse.json({
      plan: "enterprise",
      rules: {
        features: {
          "agent.chat": true,
          "secrets.read": true,
          "secrets.write": true,
          "secrets.delete": true,
          "Workflow View": true,
          "Workflow Import": true,
          "Workflow Delete": true,
          "analytics.agent_runs": true,
        },
        limits: {
          max_agents_per_chat: 8,
          max_secrets: 100,
          max_workflow_templates: 100,
          allowed_models: [],
          allowed_tools: ["*"],
        },
        costs: { action_costs: {}, model_multipliers: {}, tool_costs: {} },
      },
    });
  }
  if (route === "credits/records") {
    return NextResponse.json({ records: [], total: 0, page: 1, page_size: 20, total_pages: 1 });
  }

  // ── Todos & AI Suggestions ──────────────────────────────────────────────
  if (route === "todos") {
    if (method === "GET") return NextResponse.json({ count: state.todos.length, todos: state.todos });
    if (method === "POST") {
      const body = await readJsonSafe(req);
      const todo = {
        id: `todo_${Date.now().toString(36)}`,
        user_id: state.user.id,
        title: String(body.title || "Untitled task"),
        description: String(body.description || ""),
        priority: (body.priority as string) || "medium",
        status: (body.status as string) || "todo",
        progress: Number(body.progress ?? 0),
        is_agent_task: true,
        created_by: state.user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      state.todos.unshift(todo);
      return NextResponse.json({ todo, ...todo }, { status: 201 });
    }
  }
  if (route === "todos/suggest" && method === "POST") {
    const body = await readJsonSafe(req);
    const goal = String(body.goal || "Automate store operations");
    return NextResponse.json({
      goal,
      count: 2,
      suggestions: [
        {
          title: "Run Shopify SKU margin & refund check",
          description: `Ask Shopify Agent to inspect SKU exposure relevant to: ${goal.slice(0, 70)}`,
          priority: "high",
          icon: "sparkles",
          agent_name: "Shopify Agent",
          reasoning: "Grounds inventory and unit economics before approving outbound offers.",
          suggested_at_utc: new Date().toISOString(),
        },
        {
          title: "Sync HubSpot leads & trigger n8n enrichment",
          description: "Validate open deals and dispatch HubSpot enrichment webhook.",
          priority: "medium",
          icon: "workflow",
          agent_name: "HubSpot CRM Agent",
          reasoning: "Automates CRM follow-ups with scoped audit logging.",
          suggested_at_utc: new Date().toISOString(),
        },
      ],
    });
  }
  if (segments[0] === "todos" && segments[1]) {
    const id = segments[1];
    const todo = state.todos.find((t) => t.id === id);
    if (method === "DELETE") {
      state.todos = state.todos.filter((t) => t.id !== id);
      return NextResponse.json({ ok: true });
    }
    if (segments[2] === "complete" && todo) {
      todo.status = "done";
      todo.progress = 100;
      return NextResponse.json({ todo });
    }
    if (todo && (method === "PUT" || method === "PATCH")) {
      Object.assign(todo, await readJsonSafe(req), { updated_at: new Date().toISOString() });
      return NextResponse.json({ todo });
    }
    return NextResponse.json({ todo });
  }

  // ── Assets ──────────────────────────────────────────────────────────────
  if (route === "assets/categories") {
    return NextResponse.json({
      categories: [
        { id: "sop", name: "sop", label: "SOPs & Policies" },
        { id: "catalog", name: "catalog", label: "Product Catalogs" },
        { id: "creative", name: "creative", label: "Ad Creatives" },
      ],
    });
  }
  if (route === "assets") {
    if (method === "GET") return NextResponse.json({ assets: state.assets });
    if (method === "POST") {
      const created = {
        id: `asset_${Date.now().toString(36)}`,
        organization_id: state.organizations[0].id,
        userId: state.user.id,
        category: "sop",
        title: `uploaded_asset_${Date.now()}.txt`,
        storage_provider: "vercel-sandbox",
        path: "/assets/uploaded",
        url: "/api/v1/assets/uploaded",
        mime_type: "text/plain",
        file_ext: ".txt",
        size_bytes: 2048,
        created_by: state.user.email,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        status: "ready",
      };
      state.assets.unshift(created);
      return NextResponse.json({ asset: created }, { status: 201 });
    }
  }
  if (segments[0] === "assets" && segments[1]) {
    if (method === "DELETE") {
      state.assets = state.assets.filter((a) => a.id !== segments[1]);
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ asset: state.assets.find((a) => a.id === segments[1]) || state.assets[0] });
  }

  // ── Workflows (n8n) ─────────────────────────────────────────────────────
  if (route === "workflow-template/n8n" || route === "workflow-template/n8n/") {
    return NextResponse.json(state.workflows);
  }
  if (route === "workflow-template/n8n/import" && method === "POST") {
    const body = await readJsonSafe(req);
    const created = {
      id: `wf_${Date.now().toString(36)}`,
      ignitic_identifier: String(body.ignitic_identifier || `workflows.n8n.custom.wf_${Date.now()}`),
      name: String(body.name || "Imported n8n Workflow"),
      description: String(body.description || "Custom imported n8n workflow template"),
      summary_line: "Custom n8n Webhook Workflow",
      trigger_hint: "POST /webhook/custom",
      integrations: [{ label: "n8n", domain: "n8n.io", node_type: "n8n-nodes-base.webhook" }],
      integration_count: 1,
      flow_steps: ["Webhook", "Execute Node"],
      inputs: (body.inputs as Record<string, any>) || {},
      outputs: (body.outputs as Record<string, any>) || {},
      u_id: state.user.id,
      org_id: "org_akash_ops_01",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      n8n_json: body.n8n_json || {},
    };
    state.workflows.unshift(created as any);
    return NextResponse.json(created, { status: 201 });
  }
  if (segments[0] === "workflow-template" && segments[1] === "n8n" && segments[2]) {
    const id = segments[2];
    if (method === "DELETE") {
      state.workflows = state.workflows.filter((w) => w.id !== id);
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json(state.workflows.find((w) => w.id === id) || state.workflows[0]);
  }

  // ── Secrets & OAuth Status ──────────────────────────────────────────────
  if (route === "secrets/oauth/shopify/status") {
    return NextResponse.json({
      connected: true,
      shop: "northstar-coffee.myshopify.com",
      organization_id: state.organizations[0].id,
      scope: "read_products,read_orders",
      updated_at: new Date().toISOString(),
    });
  }
  if (route === "secrets/user/all" || route.startsWith("secrets/organization/")) {
    return NextResponse.json({ secrets: state.secrets, credentials: state.secrets });
  }
  if (segments[0] === "secrets" && segments[1]) {
    const app = segments[1];
    const name = segments[2] || "api_key";
    if (method === "PUT") {
      const body = await readJsonSafe(req);
      state.secrets.push({
        id: state.secrets.length + 1,
        app,
        name,
        value: String(body.value || "***"),
        description: String(body.description || "Configured via PulseOps"),
        created_at: new Date().toISOString(),
      });
      return NextResponse.json({ ok: true });
    }
    if (method === "DELETE") {
      state.secrets = state.secrets.filter((s) => !(s.app === app && (!segments[2] || s.name === name)));
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ secrets: state.secrets.filter((s) => s.app === app) });
  }

  return NextResponse.json({ ok: true, route });
}

export const GET = handleRequest;
export const POST = handleRequest;
export const PUT = handleRequest;
export const PATCH = handleRequest;
export const DELETE = handleRequest;
