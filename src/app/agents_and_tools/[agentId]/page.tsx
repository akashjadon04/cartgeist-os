'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowLeft,
  Bot,
  CalendarClock,
  FileText,
  Play,
  Plus,
  Settings,
  Square,
  Wrench,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { simulateToolOutput } from '@/lib/agent-engine';
import { SUPPORTED_MODELS } from '@/lib/catalog';
import type { AgentTool, SpecialistAgent, ToolScope } from '@/lib/types';
import { formatRelativeTime } from '@/lib/workspace-store';

export default function AgentDetailPage({
  params,
}: {
  params: Promise<{ agentId: string }>;
}) {
  const { agentId } = use(params);
  const { snapshot, updateAgent, addToolToAgent, recordAuditEvent } = useWorkspace();
  const agent = snapshot.agents.find((a) => a.id === agentId) ?? snapshot.agents[0];

  const [activeTab, setActiveTab] = useState<'tools' | 'calls' | 'performance' | 'scheduling'>('tools');
  const [configOpen, setConfigOpen] = useState(false);
  const [cfgName, setCfgName] = useState(agent.name);
  const [cfgRole, setCfgRole] = useState(agent.role);
  const [cfgModel, setCfgModel] = useState(agent.model);
  const [cfgStatus, setCfgStatus] = useState<SpecialistAgent['status']>(agent.status);
  const [cfgPrompt, setCfgPrompt] = useState(agent.systemPrompt);

  const [addToolOpen, setAddToolOpen] = useState(false);
  const [toolName, setToolName] = useState('');
  const [toolDesc, setToolDesc] = useState('');
  const [toolScope, setToolScope] = useState<ToolScope>('read');
  const [testResults, setTestResults] = useState<
    Record<string, { output: Record<string, unknown>; latencyMs: number; ranAt: string }>
  >({});

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    updateAgent(agent.id, {
      name: cfgName.trim() || agent.name,
      role: cfgRole.trim() || agent.role,
      model: cfgModel,
      status: cfgStatus,
      systemPrompt: cfgPrompt.trim() || agent.systemPrompt,
    });
    setConfigOpen(false);
  };

  const handleAddTool = (e: React.FormEvent) => {
    e.preventDefault();
    if (!toolName.trim()) return;
    const cleanName = toolName.trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_');
    addToolToAgent(agent.id, {
      name: cleanName,
      description: toolDesc.trim() || `Scoped ${toolScope} tool on ${agent.name}.`,
      scope: toolScope,
      requiresApproval: toolScope === 'guarded',
      inputSchema: { query: { type: 'string', description: 'Input parameter', required: true } },
    });
    setToolName('');
    setToolDesc('');
    setAddToolOpen(false);
  };

  const handleRunToolTest = (tool: AgentTool) => {
    const t0 = performance.now();
    const output = simulateToolOutput(tool.name, { query: 'live_verification' }, snapshot);
    const latencyMs = Math.max(2, Math.round(performance.now() - t0));
    const ranAt = new Date().toISOString();
    setTestResults((prev) => ({ ...prev, [tool.id]: { output, latencyMs, ranAt } }));
    updateAgent(agent.id, { metrics: { ...agent.metrics, calls: agent.metrics.calls + 1 } });
    recordAuditEvent({
      actor: agent.name,
      action: `${tool.name} (tool_test)`,
      scope: tool.scope,
      target: 'Agent Detail Runner',
      status: 'verified',
      payload: output,
    });
  };

  const recentAudit = snapshot.auditLedger.filter((a) =>
    a.actor.toLowerCase().includes(agent.name.split(' ')[0].toLowerCase())
  );

  return (
    <AppShell hideHeaderTitle>
      <div className="space-y-6">
        {/* Back link */}
        <Link
          href="/agents_and_tools"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--cg-muted)] hover:text-[var(--cg-ink)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Agents &amp; tools</span>
        </Link>

        {/* Hero Header matching step_63_shot_1_shopify_perf.png */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600 to-fuchsia-600 flex items-center justify-center text-white shadow-lg shrink-0">
              <Bot className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--cg-ink)]">
                  {agent.name}
                </h1>
                <span className="px-2 py-0.5 rounded-full border border-[var(--cg-border-strong)] bg-[var(--cg-surface)] text-[11px] font-mono text-[var(--cg-secondary)]">
                  {agent.status}
                </span>
              </div>
              <p className="text-sm text-[var(--cg-secondary)] max-w-2xl">{agent.description}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[11px] font-medium">
                  {agent.category}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30 text-[11px] font-medium">
                  MCP Scoped
                </span>
                <span className="text-xs font-mono text-[var(--cg-muted)]">
                  Last active: {formatRelativeTime(snapshot.profile.lastActiveAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCfgName(agent.name);
                setCfgRole(agent.role);
                setCfgModel(agent.model);
                setCfgStatus(agent.status);
                setCfgPrompt(agent.systemPrompt);
                setConfigOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--cg-ink)] hover:bg-[var(--cg-elevated)] cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Configure</span>
            </button>

            <button
              type="button"
              onClick={() =>
                updateAgent(agent.id, {
                  status: agent.status === 'active' ? 'idle' : 'active',
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-950/30 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-950/50 cursor-pointer"
            >
              <Square className="w-3 h-3" />
              <span>{agent.status === 'active' ? 'Stop' : 'Start'}</span>
            </button>
          </div>
        </div>

        {/* 4 Tabs matching PulseOps Agent Detail Tabs */}
        <div className="inline-flex rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-1 gap-1">
          {[
            { id: 'tools', label: 'Tools', icon: Wrench },
            { id: 'calls', label: 'Recent Calls', icon: FileText },
            { id: 'performance', label: 'Performance', icon: Activity },
            { id: 'scheduling', label: 'Scheduling', icon: CalendarClock },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                  active
                    ? 'bg-[var(--cg-elevated)] text-[var(--cg-ink)]'
                    : 'text-[var(--cg-secondary)] hover:text-[var(--cg-ink)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        {activeTab === 'tools' && (
          <section className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[var(--cg-ink)]">
                Scoped MCP Tools ({agent.tools.length})
              </h2>
              <button
                type="button"
                onClick={() => setAddToolOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Tool</span>
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {agent.tools.map((tool) => {
                const res = testResults[tool.id];
                return (
                  <div
                    key={tool.id}
                    className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-bg)] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[var(--cg-ink)]">
                        {tool.name}
                      </span>
                      <span className="px-2 py-0.5 rounded font-mono text-[10px] uppercase bg-emerald-500/15 text-emerald-400">
                        {tool.scope}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--cg-secondary)]">{tool.description}</p>
                    <button
                      type="button"
                      onClick={() => handleRunToolTest(tool)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)] text-xs font-semibold cursor-pointer"
                    >
                      <Play className="w-3 h-3" />
                      <span>Test Tool</span>
                    </button>
                    {res && (
                      <pre className="p-2.5 rounded-lg bg-black/50 border border-[var(--cg-border)] font-mono text-[10px] text-emerald-300 overflow-x-auto">
                        {JSON.stringify(res.output, null, 2)}
                      </pre>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {activeTab === 'calls' && (
          <section className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 space-y-3">
            <h2 className="text-sm font-bold text-[var(--cg-ink)]">Recent Signed Calls</h2>
            {recentAudit.length === 0 ? (
              <p className="text-xs text-[var(--cg-secondary)]">
                Run any tool in the Tools tab to append a verified HMAC receipt here.
              </p>
            ) : (
              <div className="space-y-2">
                {recentAudit.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-bg)] flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-mono font-semibold text-[var(--cg-ink)]">{entry.action}</div>
                      <div className="font-mono text-[10px] text-[var(--cg-muted)]">
                        HMAC: {entry.hmacDigest.slice(0, 22)}…
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono text-[10px] uppercase">
                      {entry.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'performance' && (
          <section className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-[var(--cg-ink)]">Performance Metrics</h2>
              <p className="text-xs text-[var(--cg-secondary)]">
                Monitor agent performance and resource utilization
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5">
                <div className="text-xs text-[var(--cg-secondary)]">Success Rate</div>
                <div className="mt-2 text-3xl font-bold text-emerald-400">
                  {agent.metrics.successRate}%
                </div>
                <div className="mt-1 text-[11px] font-mono text-[var(--cg-muted)]">
                  Verified policy execution
                </div>
              </div>
              <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5">
                <div className="text-xs text-[var(--cg-secondary)]">Total Runs</div>
                <div className="mt-2 text-3xl font-bold text-[var(--cg-ink)]">
                  {agent.metrics.calls.toLocaleString()}
                </div>
                <div className="mt-1 text-[11px] font-mono text-[var(--cg-muted)]">
                  Scoped MCP invocations
                </div>
              </div>
              <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5">
                <div className="text-xs text-[var(--cg-secondary)]">Avg Duration</div>
                <div className="mt-2 text-3xl font-bold text-[var(--cg-ink)]">
                  {agent.metrics.avgLatencyMs}ms
                </div>
                <div className="mt-1 text-[11px] font-mono text-[var(--cg-muted)]">
                  Deterministic runtime
                </div>
              </div>
              <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5">
                <div className="text-xs text-[var(--cg-secondary)]">Model Runtime</div>
                <div className="mt-2 text-lg font-bold font-mono text-sky-400 truncate">
                  {agent.model}
                </div>
                <div className="mt-1 text-[11px] font-mono text-[var(--cg-muted)]">
                  $100 HITL guardrail enforced
                </div>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'scheduling' && (
          <section className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[var(--cg-ink)]">Autonomous Cron Schedule</h2>
                <p className="text-xs text-[var(--cg-secondary)]">
                  Configure periodic background checks triggered via webhook or schedule.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateAgent(agent.id, {
                    scheduleEnabled: !agent.scheduleEnabled,
                    status: !agent.scheduleEnabled ? 'scheduled' : 'active',
                  })
                }
                className={`px-3 py-1 rounded-full text-xs font-mono font-semibold cursor-pointer ${
                  agent.scheduleEnabled
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'bg-[var(--cg-elevated)] text-[var(--cg-secondary)]'
                }`}
              >
                {agent.scheduleEnabled ? 'ENABLED' : 'PAUSED'}
              </button>
            </div>
            <input
              type="text"
              value={agent.scheduleCron}
              onChange={(e) => updateAgent(agent.id, { scheduleCron: e.target.value })}
              className="w-full max-w-md rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 font-mono text-xs text-[var(--cg-ink)]"
            />
          </section>
        )}
      </div>

      {/* Configure Modal */}
      {configOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
          <div className="w-full max-w-md rounded-2xl bg-[var(--cg-surface)] border border-[var(--cg-border)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--cg-ink)]">Configure {agent.name}</h3>
              <button type="button" onClick={() => setConfigOpen(false)} className="text-[var(--cg-secondary)]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveConfig} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Agent Name</label>
                <input
                  value={cfgName}
                  onChange={(e) => setCfgName(e.target.value)}
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-xs text-[var(--cg-ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Role</label>
                <input
                  value={cfgRole}
                  onChange={(e) => setCfgRole(e.target.value)}
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-xs text-[var(--cg-ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Model</label>
                <select
                  value={cfgModel}
                  onChange={(e) => setCfgModel(e.target.value)}
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-xs text-[var(--cg-ink)]"
                >
                  {SUPPORTED_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">System Prompt</label>
                <textarea
                  rows={3}
                  value={cfgPrompt}
                  onChange={(e) => setCfgPrompt(e.target.value)}
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] p-2.5 font-mono text-xs text-[var(--cg-ink)]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfigOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--cg-border)] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)] text-xs font-semibold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Tool Modal */}
      {addToolOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
          <div className="w-full max-w-md rounded-2xl bg-[var(--cg-surface)] border border-[var(--cg-border)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--cg-ink)]">Add Scoped Tool</h3>
              <button type="button" onClick={() => setAddToolOpen(false)} className="text-[var(--cg-secondary)]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddTool} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Tool Identifier</label>
                <input
                  required
                  value={toolName}
                  onChange={(e) => setToolName(e.target.value)}
                  placeholder="shopify_sync_fulfillment"
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-xs font-mono text-[var(--cg-ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Scope</label>
                <select
                  value={toolScope}
                  onChange={(e) => setToolScope(e.target.value as ToolScope)}
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-xs text-[var(--cg-ink)]"
                >
                  <option value="read">read</option>
                  <option value="write">write</option>
                  <option value="guarded">guarded</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <input
                  value={toolDesc}
                  onChange={(e) => setToolDesc(e.target.value)}
                  placeholder="Synchronize tracking events"
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-xs text-[var(--cg-ink)]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddToolOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--cg-border)] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-bold"
                >
                  Add Tool
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
