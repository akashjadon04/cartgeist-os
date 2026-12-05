'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Clock,
  Play,
  Plus,
  Settings2,
  ShieldAlert,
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
  const [toolParamKey, setToolParamKey] = useState('query');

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
    const newTool: Omit<AgentTool, 'id'> = {
      name: cleanName,
      description: toolDesc.trim() || `Scoped ${toolScope} tool on ${agent.name}.`,
      scope: toolScope,
      requiresApproval: toolScope === 'guarded',
      inputSchema: toolParamKey.trim()
        ? {
            [toolParamKey.trim()]: {
              type: 'string',
              description: 'Tool input argument',
              required: true,
            },
          }
        : {},
    };
    addToolToAgent(agent.id, newTool);
    setToolName('');
    setToolDesc('');
    setAddToolOpen(false);
  };

  const handleRunToolTest = (tool: AgentTool) => {
    const t0 = performance.now();
    const sampleInput: Record<string, unknown> = {};
    for (const key of Object.keys(tool.inputSchema)) {
      sampleInput[key] = key.includes('amount') ? 45 : 'sample_check';
    }
    const output = simulateToolOutput(tool.name, sampleInput, snapshot);
    const latencyMs = Math.max(18, Math.round(performance.now() - t0 + 34));
    const ranAt = new Date().toISOString();

    setTestResults((prev) => ({
      ...prev,
      [tool.id]: { output, latencyMs, ranAt },
    }));

    updateAgent(agent.id, {
      metrics: {
        ...agent.metrics,
        calls: agent.metrics.calls + 1,
      },
    });

    recordAuditEvent({
      actor: agent.name,
      action: `${tool.name} (tool_test)`,
      scope: tool.scope,
      target: 'Agent Detail Tool Runner',
      status: 'verified',
      payload: { input: sampleInput, output },
    });
  };

  return (
    <AppShell
      title={agent.name}
      subtitle={`${agent.role} · Model: ${agent.model}`}
      actions={
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/agents_and_tools"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E2D8] bg-white text-xs font-semibold text-[#141413]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Agents</span>
          </Link>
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E2D8] bg-white text-xs font-semibold text-[#141413] hover:border-[#059669]"
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span>Configure Agent</span>
          </button>
          <button
            type="button"
            onClick={() => setAddToolOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141413] text-white text-xs font-semibold hover:bg-[#292926]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Tool</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Top Metadata + Schedule Toggle */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 rounded-2xl border border-[#E6E2D8] bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-[#F2EFE8] text-[11px] font-mono uppercase font-semibold text-[#141413]">
                {agent.category}
              </span>
              <span className="text-xs font-mono text-[#847F75]">
                {agent.metrics.calls.toLocaleString()} executions · {agent.metrics.avgLatencyMs}ms avg ·{' '}
                {agent.metrics.successRate}% success
              </span>
            </div>
            <p className="text-sm text-[#2C2B28] leading-relaxed">{agent.description}</p>
            <div className="p-3 rounded-xl bg-[#F8F7F4] border border-[#E6E2D8]">
              <div className="text-[10px] font-mono uppercase text-[#847F75] mb-1">
                System Prompt Contract
              </div>
              <p className="text-xs font-mono text-[#141413] leading-relaxed">
                {agent.systemPrompt}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E6E2D8] bg-white p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#059669]" />
                  <h2 className="text-sm font-bold text-[#141413]">Autonomous Schedule</h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateAgent(agent.id, {
                      scheduleEnabled: !agent.scheduleEnabled,
                      status: !agent.scheduleEnabled ? 'scheduled' : 'active',
                    })
                  }
                  className={`px-3 py-1 rounded-full text-xs font-mono font-semibold transition-colors ${
                    agent.scheduleEnabled
                      ? 'bg-[#059669] text-white'
                      : 'bg-[#F2EFE8] text-[#5C5A54]'
                  }`}
                >
                  {agent.scheduleEnabled ? 'ENABLED' : 'PAUSED'}
                </button>
              </div>
              <p className="text-xs text-[#5C5A54]">
                Periodic background check runs via Vercel Schedules &amp; MCP bridge.
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-mono uppercase text-[#847F75]">
                Cron Expression
              </label>
              <input
                type="text"
                value={agent.scheduleCron}
                onChange={(e) => updateAgent(agent.id, { scheduleCron: e.target.value })}
                className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 font-mono text-xs text-[#141413]"
              />
              <div className="text-[11px] font-mono text-[#847F75]">
                Last synced: {formatRelativeTime(snapshot.profile.lastActiveAt)}
              </div>
            </div>
          </div>
        </section>

        {/* Scoped Tools List + Per-Tool Test Runner */}
        <section className="rounded-2xl border border-[#E6E2D8] bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#141413]">
              Scoped MCP Tools ({agent.tools.length})
            </h2>
            <button
              type="button"
              onClick={() => setAddToolOpen(true)}
              className="text-xs font-semibold text-[#059669] hover:underline"
            >
              + Add Scoped Tool
            </button>
          </div>

          <div className="space-y-3">
            {agent.tools.map((tool) => {
              const res = testResults[tool.id];
              return (
                <div
                  key={tool.id}
                  className="p-4 rounded-xl border border-[#E6E2D8] bg-[#F8F7F4]/60 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <code className="text-sm font-mono font-bold text-[#141413]">
                          {tool.name}
                        </code>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase ${
                            tool.scope === 'guarded'
                              ? 'bg-[#FEF3C7] text-[#B45309] border border-[#FCD34D]'
                              : tool.scope === 'write'
                                ? 'bg-white text-[#141413] border border-[#D1CBC0]'
                                : 'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]'
                          }`}
                        >
                          {tool.scope}
                        </span>
                        {tool.scope === 'guarded' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#B45309]">
                            <ShieldAlert className="w-3 h-3" />
                            <span>$100 HITL Cap</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#5C5A54]">{tool.description}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRunToolTest(tool)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141413] text-white text-xs font-semibold hover:bg-[#292926]"
                    >
                      <Play className="w-3 h-3" />
                      <span>Test Tool</span>
                    </button>
                  </div>

                  {res && (
                    <div className="rounded-xl border border-[#A7F3D0] bg-white p-3 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-mono text-[#059669]">
                        <span>Executed cleanly · {res.latencyMs}ms</span>
                        <span>{formatRelativeTime(res.ranAt)}</span>
                      </div>
                      <pre className="text-[11px] font-mono text-[#141413] overflow-x-auto">
                        {JSON.stringify(res.output, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Configure Agent Modal */}
      {configOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#141413]/45 backdrop-blur-[2px]"
            onClick={() => setConfigOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white border border-[#E6E2D8] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#141413]">Configure {agent.name}</h3>
              <button
                type="button"
                onClick={() => setConfigOpen(false)}
                className="p-1 rounded-md text-[#5C5A54]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveConfig} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Agent Name</label>
                <input
                  type="text"
                  required
                  value={cfgName}
                  onChange={(e) => setCfgName(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:bg-white focus:outline-none focus:border-[#059669]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Role</label>
                  <input
                    type="text"
                    required
                    value={cfgRole}
                    onChange={(e) => setCfgRole(e.target.value)}
                    className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Status</label>
                  <select
                    value={cfgStatus}
                    onChange={(e) => setCfgStatus(e.target.value as SpecialistAgent['status'])}
                    className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm"
                  >
                    <option value="active">Active</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="idle">Idle</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Model</label>
                <select
                  value={cfgModel}
                  onChange={(e) => setCfgModel(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm"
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
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:bg-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfigOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[#E6E2D8] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#059669] text-white text-xs font-semibold"
                >
                  Save Configuration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Tool Modal */}
      {addToolOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#141413]/45 backdrop-blur-[2px]"
            onClick={() => setAddToolOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white border border-[#E6E2D8] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#141413]">Add Scoped Tool</h3>
              <button
                type="button"
                onClick={() => setAddToolOpen(false)}
                className="p-1 rounded-md text-[#5C5A54]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddTool} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Tool Identifier</label>
                <input
                  type="text"
                  required
                  value={toolName}
                  onChange={(e) => setToolName(e.target.value)}
                  placeholder="shopify_sync_fulfillment_rates"
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 font-mono text-xs focus:bg-white focus:outline-none focus:border-[#059669]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">RBAC Scope</label>
                <select
                  value={toolScope}
                  onChange={(e) => setToolScope(e.target.value as ToolScope)}
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm"
                >
                  <option value="read">read (Auto-Allowed)</option>
                  <option value="write">write (HMAC Audited)</option>
                  <option value="guarded">guarded (Requires HITL &gt;= $100)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Primary Argument Key</label>
                <input
                  type="text"
                  value={toolParamKey}
                  onChange={(e) => setToolParamKey(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 font-mono text-xs focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <input
                  type="text"
                  required
                  value={toolDesc}
                  onChange={(e) => setToolDesc(e.target.value)}
                  placeholder="Inspect carrier shipping rates for a SKU bundle."
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:bg-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddToolOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[#E6E2D8] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#141413] text-white text-xs font-semibold"
                >
                  Register Tool
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
