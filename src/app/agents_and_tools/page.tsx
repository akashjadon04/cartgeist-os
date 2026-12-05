'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  GitBranch,
  LayoutGrid,
  Network,
  Play,
  Plus,
  Search,
  Settings,
  Wrench,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { AgentGlyph, ToolBrandIcon } from '@/components/AppIcons';
import { AgentsGraphView } from '@/components/AgentsGraphView';
import { ProjectWorkflowTree } from '@/components/ui/projec-t-workflow-tree';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { simulateToolOutput } from '@/lib/agent-engine';
import type { AgentTool } from '@/lib/types';

const VERIFIED_IDS = new Set([
  'agent-supervisor',
  'agent-shopify',
  'agent-product-researcher',
  'agent-hubspot',
  'agent-support',
  'agent-marketer',
  'agent-seo',
  'agent-business-analyst',
  'agent-analytics',
  'agent-meta-ads',
  'agent-google-ads',
  'agent-email',
  'agent-facebook',
  'agent-instagram',
  'agent-gdrive',
]);

export default function AgentsAndToolsPage() {
  const router = useRouter();
  const { snapshot, updateAgent, recordAuditEvent } = useWorkspace();

  const [viewMode, setViewMode] = useState<'cards' | 'graph'>('cards');
  const [graphSubMode, setGraphSubMode] = useState<'hierarchy' | 'tree'>('hierarchy');
  const [search, setSearch] = useState('');
  const [agentFilter, setAgentFilter] = useState<'all' | 'verified' | 'custom'>('all');
  const [toolsScope, setToolsScope] = useState<'all' | 'connected'>('all');
  const [slideIndex, setSlideIndex] = useState(0);
  const [selectedAgentId, setSelectedAgentId] = useState(snapshot.agents[0]?.id ?? 'agent-supervisor');
  const [toolsExpanded, setToolsExpanded] = useState(false);

  const [testRunOut, setTestRunOut] = useState<{
    toolName: string;
    latencyMs: number;
    output: Record<string, unknown>;
  } | null>(null);

  const filteredAgents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.agents.filter((ag) => {
      const isVerified = VERIFIED_IDS.has(ag.id);
      if (agentFilter === 'verified' && !isVerified) return false;
      if (agentFilter === 'custom' && isVerified) return false;
      if (!q) return true;
      return (
        ag.name.toLowerCase().includes(q) ||
        ag.role.toLowerCase().includes(q) ||
        ag.tools.some((t) => t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q))
      );
    });
  }, [snapshot.agents, search, agentFilter]);

  const perSlide = 3;
  const slideCount = Math.max(1, Math.ceil(filteredAgents.length / perSlide));
  const safeSlide = Math.min(slideIndex, slideCount - 1);
  const visibleSlots = filteredAgents.slice(safeSlide * perSlide, safeSlide * perSlide + perSlide);

  const selectedAgent =
    filteredAgents.find((a) => a.id === selectedAgentId) ??
    snapshot.agents.find((a) => a.id === selectedAgentId) ??
    filteredAgents[0] ??
    snapshot.agents[0];

  const toolsForTable = useMemo(() => {
    if (!selectedAgent) return [];
    if (toolsScope === 'connected') {
      return selectedAgent.tools.filter((t) => t.scope !== 'guarded');
    }
    return selectedAgent.tools;
  }, [selectedAgent, toolsScope]);

  const shownTools = toolsExpanded ? toolsForTable : toolsForTable.slice(0, 6);
  const totalTools = snapshot.agents.reduce((sum, ag) => sum + ag.tools.length, 0);

  const handleRunToolTest = (tool: AgentTool) => {
    if (!selectedAgent) return;
    const t0 = performance.now();
    const output = simulateToolOutput(tool.name, { query: 'live_tool_check' }, snapshot);
    const latencyMs = Math.max(2, Math.round(performance.now() - t0));
    setTestRunOut({ toolName: tool.name, latencyMs, output });
    updateAgent(selectedAgent.id, {
      metrics: { ...selectedAgent.metrics, calls: selectedAgent.metrics.calls + 1 },
    });
    recordAuditEvent({
      actor: selectedAgent.name,
      action: `${tool.name} (manual_test)`,
      scope: tool.scope,
      target: selectedAgent.id,
      status: 'verified',
      payload: output,
    });
  };

  return (
    <AppShell
      title="Agents & tools"
      subtitle="Browse specialists that power your workspace. Select an agent to review its tools and permissions, or open the graph to see how everything connects."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => router.push('/agents_and_tools/create')}
            className="inline-flex h-10 items-center gap-2 rounded-[4px] border-2 border-border dark:border-highlight-lm bg-[linear-gradient(180deg,var(--color-bg)_0%,var(--color-bg-dark)_100%)] px-4 text-sm font-medium text-text shadow-md hover:opacity-90 dark:bg-[linear-gradient(180deg,var(--color-bg-light-lm)_0%,var(--color-bg-dark-lm)_100%)] dark:text-text-lm cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Create new agent</span>
          </button>

          <div className="flex rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-text-muted-lm dark:text-text-muted hover:text-text-lm dark:hover:text-text'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('graph')}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                viewMode === 'graph'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-text-muted-lm dark:text-text-muted hover:text-text-lm dark:hover:text-text'
              }`}
            >
              <Network className="h-4 w-4" />
              <span>Graph</span>
            </button>
          </div>
        </div>
      }
    >
      {viewMode === 'graph' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-4">
            <div className="text-sm text-text-muted-lm dark:text-text-muted">
              <strong className="text-text-lm dark:text-text">{snapshot.agents.length} agents</strong> ·{' '}
              {totalTools} MCP tools · Click any agent node to inspect configuration &amp; run tests
            </div>
            <div className="inline-flex rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light p-1">
              <button
                type="button"
                onClick={() => setGraphSubMode('hierarchy')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  graphSubMode === 'hierarchy'
                    ? 'bg-[#0056D2] text-white'
                    : 'text-text-muted-lm dark:text-text-muted'
                }`}
              >
                <Network className="h-3.5 w-3.5" />
                <span>Dagre Agent &amp; Tool Graph</span>
              </button>
              <button
                type="button"
                onClick={() => setGraphSubMode('tree')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  graphSubMode === 'tree'
                    ? 'bg-[#0056D2] text-white'
                    : 'text-text-muted-lm dark:text-text-muted'
                }`}
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span>HITL &amp; Planned Tree</span>
              </button>
            </div>
          </div>

          {graphSubMode === 'hierarchy' ? (
            <AgentsGraphView agents={snapshot.agents} />
          ) : (
            <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg overflow-hidden">
              <ProjectWorkflowTree
                theme="auto"
                clientName="Akash Ops"
                onboardedDate={`${snapshot.agents.length} Agents · ${totalTools} Tools`}
                taskTitle="Agent HITL Routing"
                notesTitle="Scoped MCP Policy"
                notesUpdated="Live RBAC"
                notesPreview="Read / Write / Guarded ($100 Cap)"
                subtasksHeading="Orchestration Steps"
                subtaskTitle={selectedAgent?.tools[0]?.name.slice(0, 24) || 'route_intent'}
                rolesPillLabel="Swarm Owners"
                pmRoleTitle={selectedAgent?.name || 'CartGeist Supervisor'}
                pmRoleSubtitle="Primary Orchestrator"
                uxRoleTitle="HITL & Prompt Shield"
                uxRoleSubtitle="Governance & Audit Layer"
              />
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Search + All | Verified | Custom Filter Bar */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
            <div className="relative min-w-0 flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted-lm dark:text-text-muted" />
              <input
                type="search"
                placeholder="Search agents or connected tools…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSlideIndex(0);
                }}
                className="h-10 w-full rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg pl-10 pr-4 text-sm text-text-lm dark:text-text shadow-xs placeholder:text-text-muted-lm dark:placeholder:text-text-muted focus:border-[#0056D2] focus:outline-none focus:ring-2 focus:ring-[#0056D2]/20"
              />
            </div>
            <div className="flex shrink-0 rounded-xl border border-border-lm dark:border-border bg-bg-lm dark:bg-bg p-1">
              {(
                [
                  ['all', 'All'],
                  ['verified', 'Verified'],
                  ['custom', 'Custom'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setAgentFilter(key);
                    setSlideIndex(0);
                  }}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                    agentFilter === key
                      ? 'bg-bg-light-lm dark:bg-bg-light text-text-lm dark:text-text shadow-xs'
                      : 'text-text-muted-lm dark:text-text-muted hover:text-text-lm dark:hover:text-text'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* 3-Card Horizontal Slide Carousel */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-text-muted-lm dark:text-text-muted">
                {filteredAgents.length} {filteredAgents.length === 1 ? 'agent' : 'agents'}
                {slideCount > 1 && ` · slide ${safeSlide + 1} of ${slideCount}`}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safeSlide === 0}
                  onClick={() => setSlideIndex((s) => Math.max(0, s - 1))}
                  aria-label="Previous agent slide"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg text-text-lm dark:text-text disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={safeSlide >= slideCount - 1}
                  onClick={() => setSlideIndex((s) => Math.min(slideCount - 1, s + 1))}
                  aria-label="Next agent slide"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg text-text-lm dark:text-text disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {visibleSlots.map((agent) => {
                const isSelected = selectedAgent?.id === agent.id;
                return (
                  <div
                    key={agent.id}
                    onClick={() => setSelectedAgentId(agent.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setSelectedAgentId(agent.id);
                    }}
                    className={`rounded-2xl border-2 p-5 text-left transition-all cursor-pointer bg-bg-light-lm dark:bg-bg ${
                      isSelected
                        ? 'border-[#0056D2] shadow-md shadow-[#0056D2]/15'
                        : 'border-border-lm dark:border-border hover:border-[#0056D2]/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <AgentGlyph agentName={agent.name} size="md" />
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-mono font-semibold uppercase ${
                          isSelected
                            ? 'bg-[#0056D2] text-white'
                            : 'bg-bg-lm dark:bg-bg-light text-text-muted-lm dark:text-text-muted'
                        }`}
                      >
                        {isSelected ? 'Selected' : agent.category}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-text-lm dark:text-text truncate">
                      {agent.name}
                    </h3>
                    <p className="mt-1 text-xs text-text-muted-lm dark:text-text-muted line-clamp-2 min-h-[2rem]">
                      {agent.description}
                    </p>
                    <div className="mt-4 flex items-center justify-between text-xs font-mono text-text-muted-lm dark:text-text-muted pt-3 border-t border-border-lm/60 dark:border-border">
                      <span>
                        {agent.tools.length} {agent.tools.length === 1 ? 'tool' : 'tools'}
                      </span>
                      <span className="text-success-lm dark:text-success font-semibold">
                        {agent.metrics.successRate}% ok
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Capabilities Table for Selected Agent */}
          {selectedAgent && (
            <div className="rounded-2xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-6 shadow-xs space-y-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-3.5">
                  <AgentGlyph agentName={selectedAgent.name} size="lg" />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-xl font-bold text-text-lm dark:text-text">
                        {selectedAgent.name}
                      </h2>
                      <span className="inline-flex items-center gap-1 rounded-full bg-bg-lm dark:bg-bg-light px-2.5 py-0.5 text-xs font-mono text-text-muted-lm dark:text-text-muted">
                        <Wrench className="h-3 w-3" />
                        {toolsForTable.length} capabilities
                      </span>
                    </div>
                    <p className="text-sm text-text-muted-lm dark:text-text-muted mt-0.5">
                      {selectedAgent.role} · Model: {selectedAgent.model}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setToolsScope('all')}
                      className={`rounded-md px-3 py-1.5 font-medium cursor-pointer ${
                        toolsScope === 'all'
                          ? 'bg-bg-light-lm dark:bg-bg text-text-lm dark:text-text shadow-xs'
                          : 'text-text-muted-lm dark:text-text-muted'
                      }`}
                    >
                      All tools
                    </button>
                    <button
                      type="button"
                      onClick={() => setToolsScope('connected')}
                      className={`rounded-md px-3 py-1.5 font-medium cursor-pointer ${
                        toolsScope === 'connected'
                          ? 'bg-bg-light-lm dark:bg-bg text-text-lm dark:text-text shadow-xs'
                          : 'text-text-muted-lm dark:text-text-muted'
                      }`}
                    >
                      Autonomous
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => router.push(`/agents_and_tools/${selectedAgent.id}`)}
                    className="inline-flex h-10 items-center gap-2 rounded-[4px] border-2 border-border dark:border-highlight-lm bg-[linear-gradient(180deg,var(--color-bg)_0%,var(--color-bg-dark)_100%)] px-4 text-sm font-medium text-text shadow-sm hover:opacity-90 dark:bg-[linear-gradient(180deg,var(--color-bg-light-lm)_0%,var(--color-bg-dark-lm)_100%)] dark:text-text-lm cursor-pointer"
                  >
                    <Settings className="h-4 w-4" />
                    <span>Configure agent</span>
                  </button>
                </div>
              </div>

              {testRunOut && (
                <div className="rounded-xl border border-primary-lm/40 dark:border-primary/40 bg-primary-lm/10 dark:bg-primary/10 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-semibold text-primary-lm dark:text-primary">
                      Live Tool Output · {testRunOut.toolName} ({testRunOut.latencyMs}ms)
                    </span>
                    <button
                      type="button"
                      onClick={() => setTestRunOut(null)}
                      className="text-text-muted-lm dark:text-text-muted hover:underline"
                    >
                      Dismiss
                    </button>
                  </div>
                  <pre className="text-xs font-mono text-text-lm dark:text-text overflow-x-auto max-h-40 whitespace-pre-wrap">
                    {JSON.stringify(testRunOut.output, null, 2)}
                  </pre>
                </div>
              )}

              <div className="overflow-hidden rounded-xl border border-border-lm/70 dark:border-border">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border-lm/70 dark:border-border bg-bg-lm dark:bg-bg-light text-[11px] font-semibold uppercase tracking-wider text-text-muted-lm dark:text-text-muted">
                        <th className="px-4 py-3">Tool name</th>
                        <th className="px-4 py-3">Description</th>
                        <th className="px-4 py-3">Scope</th>
                        <th className="px-4 py-3 text-right">Test</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-lm/50 dark:divide-border">
                      {shownTools.map((tool) => (
                        <tr key={tool.id} className="hover:bg-bg-lm/60 dark:hover:bg-bg-light/50">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <ToolBrandIcon toolName={tool.name} size={28} />
                              <span className="font-semibold text-text-lm dark:text-text font-mono text-xs">
                                {tool.name}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-text-muted-lm dark:text-text-muted max-w-md">
                            {tool.description}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-mono font-semibold uppercase ${
                                tool.scope === 'guarded'
                                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30'
                                  : tool.scope === 'write'
                                    ? 'bg-blue-500/15 text-[#0056D2] dark:text-sky-300 border border-blue-500/30'
                                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                              }`}
                            >
                              {tool.scope}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleRunToolTest(tool)}
                              className="inline-flex items-center gap-1 rounded-md border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-2.5 py-1 text-xs font-medium text-text-lm dark:text-text hover:border-[#0056D2] cursor-pointer"
                            >
                              <Play className="h-3 w-3 text-[#0056D2] dark:text-primary" />
                              <span>Run</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {toolsForTable.length > 6 && (
                <button
                  type="button"
                  onClick={() => setToolsExpanded((v) => !v)}
                  className="text-xs font-semibold text-[#0056D2] dark:text-primary hover:underline cursor-pointer"
                >
                  {toolsExpanded
                    ? 'Show fewer tools'
                    : `Show all ${toolsForTable.length} tools (+${toolsForTable.length - 6} more)`}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
