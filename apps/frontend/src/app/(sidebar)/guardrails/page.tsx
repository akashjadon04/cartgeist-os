"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  CheckCircle2,
  FileCheck2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  XCircle,
} from "lucide-react";
import { API_V1_BASE_URL } from "@/lib/api";

interface HitlItem {
  id: string;
  created_at: string;
  agent_id: string;
  tool_name: string;
  amount_usd: number;
  summary: string;
  status: "pending" | "approved" | "rejected";
  decided_by?: string;
}

interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  scope: string;
  status: string;
  detail: string;
  hmac_signature: string;
}

interface EvalReport {
  total: number;
  passed: number;
  failed: number;
  passRate: number;
  cases: Array<{ id: string; name: string; passed: boolean; actual: string }>;
  ranAt: string;
}

export default function GuardrailsAndEvalsPage() {
  const [killSwitchPaused, setKillSwitchPaused] = useState(false);
  const [hitlQueue, setHitlQueue] = useState<HitlItem[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [evalReport, setEvalReport] = useState<EvalReport | null>(null);
  const [mcpResult, setMcpResult] = useState<string>("");
  const [mcpScopes, setMcpScopes] = useState("read:shopify_catalog,read:tickets");
  const [loading, setLoading] = useState(true);

  const loadState = useCallback(async () => {
    try {
      const res = await fetch(`${API_V1_BASE_URL}/guardrails`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setKillSwitchPaused(Boolean(json.killSwitchPaused));
        setHitlQueue(json.hitlQueue || []);
        setAuditLog(json.auditLog || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  const toggleKillSwitch = async () => {
    await fetch(`${API_V1_BASE_URL}/guardrails`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "kill_switch", paused: !killSwitchPaused }),
    });
    await loadState();
  };

  const decideHitl = async (id: string, decision: "approve" | "reject") => {
    await fetch(`${API_V1_BASE_URL}/guardrails`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "hitl_decide", id, decision }),
    });
    await loadState();
  };

  const runEvals = async () => {
    const res = await fetch(`${API_V1_BASE_URL}/evals`, { method: "POST" });
    if (res.ok) {
      setEvalReport(await res.json());
      await loadState();
    }
  };

  const testMcpCall = async (method: string, params?: Record<string, unknown>) => {
    const res = await fetch("/api/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-mcp-scopes": mcpScopes },
      body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params }),
    });
    setMcpResult(JSON.stringify(await res.json(), null, 2));
    await loadState();
  };

  return (
    <div className="space-y-6 py-6 font-generalSans">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-lm bg-bg-light-lm p-5 dark:border-border dark:bg-bg-light">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary-lm dark:text-primary">
            <ShieldCheck className="h-4 w-4" />
            PulseOps Governance Control Plane · Akash Jadon
          </div>
          <h1 className="mt-1 text-2xl font-bold text-text-lm dark:text-text">
            HITL Guardrails, Scoped MCP &amp; Reliability Evals
          </h1>
          <p className="mt-1 text-sm text-text-muted-lm dark:text-text-muted">
            Human-in-the-loop approvals before financial refunds, scoped JSON-RPC 2.0 MCP permissions, HMAC audit ledger, and automated agent evals.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void toggleKillSwitch()}
          className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-bold transition ${
            killSwitchPaused
              ? "border-red-500 bg-red-500/15 text-red-500"
              : "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          }`}
        >
          <Lock className="h-4 w-4" />
          {killSwitchPaused ? "Emergency Kill Switch: PAUSED" : "Autonomous Guardrails: ARMED"}
        </button>
      </div>

      {/* HITL Queue */}
      <section className="rounded-xl border border-border-lm bg-bg-light-lm p-5 dark:border-border dark:bg-bg-light space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-text-lm dark:text-text">
            Human-in-the-Loop Financial &amp; Outbound Queue ({hitlQueue.filter((h) => h.status === "pending").length} Pending)
          </h2>
          {loading && <span className="text-xs text-text-muted-lm">Loading...</span>}
        </div>
        <div className="space-y-2.5">
          {hitlQueue.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-lm bg-bg-dark-lm/40 p-3.5 dark:border-border dark:bg-bg-dark/60"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-600 dark:text-amber-300">
                    ${item.amount_usd.toFixed(2)}
                  </span>
                  <span className="font-mono text-text-muted-lm dark:text-text-muted">
                    {item.agent_id}.{item.tool_name}
                  </span>
                  <span className="uppercase text-[11px] font-bold">{item.status}</span>
                </div>
                <p className="text-sm text-text-lm dark:text-text">{item.summary}</p>
              </div>
              {item.status === "pending" && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void decideHitl(item.id, "approve")}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    Approve &amp; Execute
                  </button>
                  <button
                    type="button"
                    onClick={() => void decideHitl(item.id, "reject")}
                    className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-500"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Scoped MCP Tester & Reliability Evals */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-border-lm bg-bg-light-lm p-5 dark:border-border dark:bg-bg-light space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 whitespace-nowrap text-base font-semibold">
              <Terminal className="h-4 w-4 shrink-0 text-sky-500" />
              Scoped MCP Gateway (<code>/api/mcp</code>)
            </h2>
            <select
              value={mcpScopes}
              onChange={(e) => setMcpScopes(e.target.value)}
              className="rounded border border-border-lm bg-bg-dark-lm px-2 py-1 text-xs dark:border-border dark:bg-bg-dark"
            >
              <option value="read:shopify_catalog,read:tickets">Scopes: Read-Only</option>
              <option value="read:shopify_catalog,read:tickets,refund:execute">
                Scopes: With refund:execute
              </option>
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void testMcpCall("tools/list")}
              className="rounded-lg border border-border-lm px-3 py-1.5 text-xs font-semibold hover:opacity-80 dark:border-border"
            >
              List Scoped MCP Tools
            </button>
            <button
              type="button"
              onClick={() =>
                void testMcpCall("tools/call", {
                  name: "shopify_agent.issue_order_refund",
                  arguments: { orderId: "SHP-90244", amountUsd: 640 },
                })
              }
              className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-500"
            >
              Test Scoped Refund RBAC Check
            </button>
          </div>
          <pre className="max-h-60 overflow-auto rounded-lg bg-slate-950 p-3 font-mono text-xs text-emerald-300">
            {mcpResult || "Run any JSON-RPC 2.0 MCP request above to test scoped access."}
          </pre>
        </section>

        <section className="rounded-xl border border-border-lm bg-bg-light-lm p-5 dark:border-border dark:bg-bg-light space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <FileCheck2 className="h-4 w-4 text-emerald-500" />
              Automated Agent Eval Suite
            </h2>
            <button
              type="button"
              onClick={() => void runEvals()}
              className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              Run Eval Suite
            </button>
          </div>
          {evalReport ? (
            <div className="space-y-2">
              <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                Passed {evalReport.passed}/{evalReport.total} ({evalReport.passRate}%)
              </div>
              {evalReport.cases.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-lg border border-border-lm px-3 py-2 text-xs dark:border-border"
                >
                  <span className="flex items-center gap-2">
                    {c.passed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-500" />
                    )}
                    {c.name}
                  </span>
                  <span className="font-mono text-text-muted-lm dark:text-text-muted">{c.actual}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-text-muted-lm dark:text-text-muted">
              Click <strong>Run Eval Suite</strong> to test prompt-injection blocking, scoped Shopify MCP lookup, HITL pause threshold, and n8n workflow integrity live.
            </p>
          )}
        </section>
      </div>

      {/* Audit Ledger + Plain-English Runbook */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-border-lm bg-bg-light-lm p-5 dark:border-border dark:bg-bg-light space-y-3">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Activity className="h-4 w-4 text-cyan-500" />
            Immutable SHA-256 HMAC Audit Log
          </h2>
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {auditLog.map((entry) => (
              <div key={entry.id} className="rounded-lg border border-border-lm p-2.5 text-xs dark:border-border">
                <div className="flex items-center justify-between font-semibold">
                  <span>{entry.action}</span>
                  <span className="font-mono text-[11px] text-sky-500">{entry.scope}</span>
                </div>
                <p className="mt-0.5 text-text-muted-lm dark:text-text-muted">{entry.detail}</p>
                <div className="mt-1 truncate font-mono text-[10px] opacity-60">
                  HMAC: {entry.hmac_signature}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-border-lm bg-bg-light-lm p-5 dark:border-border dark:bg-bg-light space-y-2 text-xs leading-relaxed">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <ShieldAlert className="h-4 w-4 text-amber-500" />
            Plain-English Agent Runbook
          </h2>
          <p>
            <strong>Autonomous Permissions:</strong> Specialist agents read Shopify catalog inventory, search supplier trends, enrich HubSpot deals, and inspect Zendesk tickets safely using read/write scoped MCP calls.
          </p>
          <p>
            <strong>Mandatory Human Approval Gate:</strong> Refunds &ge; $100.00, destructive deletes, and bulk email broadcasts pause inside the HITL Queue until approved by an operator.
          </p>
          <p>
            <strong>Operator Rollback / Kill Switch:</strong> Clicking the header Kill Switch immediately blocks all agent turns and external MCP dispatches while preserving full SHA-256 HMAC audit logs.
          </p>
        </section>
      </div>
    </div>
  );
}
