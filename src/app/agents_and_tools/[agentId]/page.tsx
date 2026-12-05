'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowLeft,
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
import { AgentGlyph, ToolBrandIcon } from '@/components/AppIcons';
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
  const { snapshot, hydrated, updateAgent, addToolToAgent, recordAuditEvent } = useWorkspace();
  const agent = snapshot.agents.find((a) => a.id === agentId) ?? snapshot.agents[0];

  const [activeTab, setActiveTab] = useState<'tools' | 'calls' | 'performance' | 'scheduling'>('tools');
  const [configOpen, setConfigOpen] = useState(false);
  const [cfgName, setCfgName] = useState(agent.name);
  const [cfgRole, setCfgRole] = useState(agent.role);
  const [cfgModel, setCfgModel] = useState(agent.model);
  const [cfgStatus, setCfgStatus] = useState<SpecialistAgent['status']>(agent.status);
  const [cfgPrompt, setCfgPrompt] = useState(agent.systemPrompt);

  useEffect(() => {
    if (!hydrated) return;
    setCfgName(agent.name);
    setCfgRole(agent.role);
    setCfgModel(agent.model);
    setCfgStatus(agent.status);
    setCfgPrompt(agent.systemPrompt);
  }, [hydrated, agent.id, agent.name, agent.role, agent.model, agent.status, agent.systemPrompt]);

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

  const recentAuditCalls = snapshot.auditLedger
    .filter((a) => a.actor.toLowerCase().includes(agent.name.toLowerCase().split(' ')[0]))
    .slice(-10)
    .reverse();

  return (
    <AppShell
      title={agent.name}
      subtitle={`${agent.role} · Model ${agent.model}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/agents_and_tools"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light px-3 py-1.5 text-xs font-semibold text-text-lm dark:text-text"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </Link>
          <button
            type="button"
            onClick={() => setConfigOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light px-3 py-1.5 text-xs font-semibold text-text-lm dark:text-text cursor-pointer"
          >
            <Settings className="h-3.5 w-3.5 text-[#0056D2] dark:text-primary" />
            <span>Configure</span>
          </button>
          <button
            type="button"
            onClick={() =>
              updateAgent(agent.id, {
                status: agent.status === 'active' ? 'idle' : 'active',
              })
            }
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer ${
              agent.status === 'active'
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            <Square className="h-3 w-3" />
            <span>{agent.status === 'active' ? 'Stop Agent' : 'Start Agent'}</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Agent Overview Header Card */}
        <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <AgentGlyph agentName={agent.name} size="lg" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-text-lm dark:text-text">{agent.name}</h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-mono font-semibold uppercase ${
                    agent.status === 'active'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                  }`}
                >
                  {agent.status}
                </span>
              </div>
              <p className="text-xs text-text-muted-lm dark:text-text-muted mt-1">{agent.description}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-4 py-2">
              <div className="text-lg font-semibold text-text-lm dark:text-text">{agent.metrics.calls}</div>
              <div className="text-[10px] font-mono uppercase text-text-muted-lm dark:text-text-muted">Calls</div>
            </div>
            <div className="rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-4 py-2">
              <div className="text-lg font-semibold text-success-lm dark:text-success">
                {agent.metrics.successRate}%
              </div>
              <div className="text-[10px] font-mono uppercase text-text-muted-lm dark:text-text-muted">Success</div>
            </div>
            <div className="rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-4 py-2">
              <div className="text-lg font-semibold text-text-lm dark:text-text">
                {agent.metrics.avgLatencyMs}ms
              </div>
              <div className="text-[10px] font-mono uppercase text-text-muted-lm dark:text-text-muted">Avg Latency</div>
            </div>
          </div>
        </div>

        {/* 4 Tabs */}
        <div className="inline-flex flex-wrap rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-1 gap-1">
          {(
            [
              ['tools', 'Tools', Wrench],
              ['calls', 'Recent Calls', FileText],
              ['performance', 'Performance', Activity],
              ['scheduling', 'Scheduling', CalendarClock],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === key
                  ? 'bg-[#0056D2] text-white'
                  : 'text-text-muted-lm dark:text-text-muted hover:text-text-lm dark:hover:text-text'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Tools Tab */}
        {activeTab === 'tools' && (
          <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-text-lm dark:text-text">
                Registered Scoped MCP Tools ({agent.tools.length})
              </h3>
              <button
                type="button"
                onClick={() => setAddToolOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0056D2] hover:bg-[#0044A8] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Tool</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {agent.tools.map((tool) => {
                const res = testResults[tool.id];
                return (
                  <div
                    key={tool.id}
                    className="rounded-xl border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <ToolBrandIcon toolName={tool.name} size={28} />
                        <div>
                          <div className="text-sm font-mono font-semibold text-text-lm dark:text-text">
                            {tool.name}
                          </div>
                          <div className="text-xs text-text-muted-lm dark:text-text-muted">
                            {tool.description}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg px-2.5 py-0.5 text-[10px] font-mono uppercase">
                          {tool.scope}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRunToolTest(tool)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0056D2] hover:bg-[#0044A8] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                        >
                          <Play className="h-3 w-3" />
                          <span>Test Tool</span>
                        </button>
                      </div>
                    </div>

                    {res && (
                      <div className="rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-3 text-xs font-mono space-y-1">
                        <div className="text-success-lm dark:text-success font-semibold">
                          Executed in {res.latencyMs}ms · {formatRelativeTime(res.ranAt)}
                        </div>
                        <pre className="overflow-x-auto whitespace-pre-wrap text-[11px] text-text-lm dark:text-text">
                          {JSON.stringify(res.output, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Recent Calls Tab */}
        {activeTab === 'calls' && (
          <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-5 space-y-3">
            <h3 className="text-sm font-semibold text-text-lm dark:text-text">
              Recent HMAC-Verified Calls
            </h3>
            {recentAuditCalls.length === 0 ? (
              <p className="text-xs text-text-muted-lm dark:text-text-muted py-6">
                No recent tool calls recorded yet. Click &quot;Test Tool&quot; in the Tools tab to run a verified invocation.
              </p>
            ) : (
              <div className="space-y-2">
                {recentAuditCalls.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light p-3 flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
                  >
                    <span>{entry.action}</span>
                    <span className="text-success-lm dark:text-success">{entry.hmacDigest.slice(0, 18)}…</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Performance Tab */}
        {activeTab === 'performance' && (
          <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-5 space-y-4">
            <h3 className="text-sm font-semibold text-text-lm dark:text-text">
              System Prompt &amp; Reliability Telemetry
            </h3>
            <div className="rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light p-4 font-mono text-xs text-text-lm dark:text-text">
              {agent.systemPrompt}
            </div>
          </div>
        )}

        {/* Scheduling Tab */}
        {activeTab === 'scheduling' && (
          <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-text-lm dark:text-text">
                  Autonomous Cron Schedule
                </h3>
                <p className="text-xs text-text-muted-lm dark:text-text-muted">
                  Expression: <code className="font-mono">{agent.scheduleCron}</code>
                </p>
              </div>
              <button
                type="button"
                onClick={() => updateAgent(agent.id, { scheduleEnabled: !agent.scheduleEnabled })}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                  agent.scheduleEnabled
                    ? 'bg-emerald-600 text-white'
                    : 'border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light'
                }`}
              >
                {agent.scheduleEnabled ? 'Schedule Active' : 'Enable Cron Schedule'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Configure Agent Modal */}
      {configOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setConfigOpen(false)} />
          <div className="relative z-10 w-full max-w-lg rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Configure {agent.name}</h3>
              <button type="button" onClick={() => setConfigOpen(false)} className="p-1">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveConfig} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Agent Name</label>
                <input
                  type="text"
                  value={cfgName}
                  onChange={(e) => setCfgName(e.target.value)}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Role</label>
                <input
                  type="text"
                  value={cfgRole}
                  onChange={(e) => setCfgRole(e.target.value)}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Model</label>
                  <select
                    value={cfgModel}
                    onChange={(e) => setCfgModel(e.target.value)}
                    className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs"
                  >
                    {SUPPORTED_MODELS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Status</label>
                  <select
                    value={cfgStatus}
                    onChange={(e) => setCfgStatus(e.target.value as SpecialistAgent['status'])}
                    className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs"
                  >
                    <option value="active">Active</option>
                    <option value="idle">Idle</option>
                    <option value="scheduled">Scheduled</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">System Prompt</label>
                <textarea
                  rows={3}
                  value={cfgPrompt}
                  onChange={(e) => setCfgPrompt(e.target.value)}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light p-3 text-xs font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfigOpen(false)}
                  className="rounded-lg border border-border-lm dark:border-border px-3 py-1.5 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0056D2] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setAddToolOpen(false)} />
          <div className="relative z-10 w-full max-w-md rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Attach Scoped MCP Tool</h3>
              <button type="button" onClick={() => setAddToolOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddTool} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Tool Identifier</label>
                <input
                  type="text"
                  required
                  value={toolName}
                  onChange={(e) => setToolName(e.target.value)}
                  placeholder="shopify_sync_prices"
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Description</label>
                <textarea
                  rows={2}
                  value={toolDesc}
                  onChange={(e) => setToolDesc(e.target.value)}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light p-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Access Scope</label>
                <select
                  value={toolScope}
                  onChange={(e) => setToolScope(e.target.value as ToolScope)}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs"
                >
                  <option value="read">read</option>
                  <option value="write">write</option>
                  <option value="guarded">guarded ($100 HITL Cap)</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddToolOpen(false)}
                  className="rounded-lg border border-border-lm dark:border-border px-3 py-1.5 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0056D2] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Attach Tool
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
