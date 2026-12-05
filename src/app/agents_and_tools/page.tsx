'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bot,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Network,
  Play,
  Plus,
  Search,
  Settings,
  Wrench,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ProjectWorkflowTree } from '@/components/ui/projec-t-workflow-tree';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { simulateToolOutput } from '@/lib/agent-engine';
import type { AgentTool, SpecialistAgent } from '@/lib/types';

const TILE_GRADIENTS = [
  'from-blue-500 to-cyan-500',
  'from-purple-500 to-fuchsia-600',
  'from-rose-500 to-pink-500',
  'from-amber-500 to-orange-500',
  'from-emerald-500 to-teal-500',
  'from-indigo-500 to-violet-500',
];

function AgentHierarchyCanvas({
  agents,
  orientation,
  onSelectAgent,
}: {
  agents: SpecialistAgent[];
  orientation: 'vertical' | 'horizontal';
  onSelectAgent: (id: string) => void;
}) {
  const supervisor = agents.find((a) => a.parentId === null) ?? agents[0];
  const tier1 = agents.filter((a) => a.parentId === supervisor?.id);
  const tier2 = agents.filter((a) => a.parentId !== null && a.parentId !== supervisor?.id);

  const boxW = 166;
  const gapX = 18;
  const colCount = Math.max(tier1.length, tier2.length, 4);
  const svgW = Math.max(1060, 48 + colCount * (boxW + gapX));
  const svgH = orientation === 'horizontal' ? 420 : 440;

  const supX = svgW / 2 - 110;
  const supY = 24;

  const tier1Positions = tier1.map((ag, idx) => {
    const startX = (svgW - (tier1.length * boxW + (tier1.length - 1) * gapX)) / 2;
    return { agent: ag, x: startX + idx * (boxW + gapX), y: 155 };
  });

  const tier2Positions = tier2.map((ag, idx) => {
    const startX = (svgW - (tier2.length * boxW + (tier2.length - 1) * gapX)) / 2;
    return { agent: ag, x: startX + idx * (boxW + gapX), y: 310 };
  });

  const allPlaced = [
    ...(supervisor ? [{ agent: supervisor, x: supX, y: supY, w: 220 }] : []),
    ...tier1Positions.map((p) => ({ ...p, w: boxW })),
    ...tier2Positions.map((p) => ({ ...p, w: boxW })),
  ];
  const posMap = new Map(allPlaced.map((p) => [p.agent.id, p]));

  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--cg-border)] bg-[var(--cg-bg)] p-3">
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="w-full min-w-[960px]"
        role="img"
        aria-label="CartGeist Agent Hierarchy Graph"
      >
        {allPlaced.map((node) => {
          if (!node.agent.parentId) return null;
          const parent = posMap.get(node.agent.parentId);
          if (!parent) return null;
          const x1 = parent.x + parent.w / 2;
          const y1 = parent.y + 68;
          const x2 = node.x + node.w / 2;
          const y2 = node.y;
          const midY = (y1 + y2) / 2;
          return (
            <path
              key={`edge-${node.agent.id}`}
              d={`M ${x1} ${y1} L ${x1} ${midY} L ${x2} ${midY} L ${x2} ${y2}`}
              fill="none"
              stroke="#10b981"
              strokeOpacity="0.65"
              strokeWidth="1.5"
            />
          );
        })}

        {supervisor && (
          <g
            transform={`translate(${supX}, ${supY})`}
            onClick={() => onSelectAgent(supervisor.id)}
            className="cursor-pointer"
          >
            <rect width="220" height="68" rx="10" fill="#18181b" stroke="#3b82f6" strokeWidth="2" />
            <text x="14" y="25" fill="#60a5fa" fontSize="9.5" fontWeight="700" fontFamily="ui-monospace, monospace">
              SUPERVISOR
            </text>
            <text x="14" y="45" fill="#fafafa" fontSize="13" fontWeight="700" fontFamily="ui-sans-serif, system-ui">
              {supervisor.name}
            </text>
            <text x="14" y="60" fill="#a1a1aa" fontSize="10" fontFamily="ui-monospace, monospace">
              {supervisor.tools.length} tools · {supervisor.metrics.calls} calls
            </text>
          </g>
        )}

        {[...tier1Positions, ...tier2Positions].map(({ agent, x, y }) => {
          const label = agent.name.replace(/ Agent$/i, '');
          return (
            <g
              key={agent.id}
              transform={`translate(${x}, ${y})`}
              onClick={() => onSelectAgent(agent.id)}
              className="cursor-pointer"
            >
              <rect
                width={boxW}
                height="68"
                rx="10"
                fill="#111114"
                stroke={agent.status === 'active' ? '#27272a' : '#3f3f46'}
                strokeWidth="1.5"
              />
              <text x="11" y="21" fill="#34d399" fontSize="9" fontWeight="700" fontFamily="ui-monospace, monospace">
                {agent.category.toUpperCase()}
              </text>
              <text x="11" y="40" fill="#fafafa" fontSize="12" fontWeight="600" fontFamily="ui-sans-serif, system-ui">
                {label.length > 20 ? `${label.slice(0, 18)}…` : label}
              </text>
              <text x="11" y="57" fill="#71717a" fontSize="10" fontFamily="ui-monospace, monospace">
                {agent.tools.length} tools · {agent.status}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function AgentsAndToolsPage() {
  const router = useRouter();
  const { snapshot, updateAgent, recordAuditEvent } = useWorkspace();
  const [viewMode, setViewMode] = useState<'grid' | 'graph'>('grid');
  const [graphSubMode, setGraphSubMode] = useState<'hierarchy' | 'planned_tree'>('hierarchy');
  const [orientation, setOrientation] = useState<'vertical' | 'horizontal'>('vertical');
  const [verifiedTab, setVerifiedTab] = useState<'all' | 'verified' | 'custom'>('all');
  const [toolFilter, setToolFilter] = useState<'all' | 'connected'>('all');
  const [query, setQuery] = useState('');
  const [slide, setSlide] = useState(0);
  const [selectedAgentId, setSelectedAgentId] = useState<string>(snapshot.agents[0]?.id ?? 'agent-supervisor');
  const [toolOutputs, setToolOutputs] = useState<Record<string, { output: Record<string, unknown>; ms: number }>>({});

  const totalTools = useMemo(
    () => snapshot.agents.reduce((acc, a) => acc + a.tools.length, 0),
    [snapshot.agents]
  );

  const filteredAgents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return snapshot.agents.filter((a, idx) => {
      const tabOk =
        verifiedTab === 'all'
          ? true
          : verifiedTab === 'verified'
            ? idx < 15
            : idx >= 15;
      const qOk =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q) ||
        a.tools.some((t) => t.name.toLowerCase().includes(q));
      return tabOk && qOk;
    });
  }, [query, snapshot.agents, verifiedTab]);

  const totalSlides = Math.max(1, Math.ceil(filteredAgents.length / 3));
  const safeSlide = Math.min(slide, totalSlides - 1);
  const visibleSlice = filteredAgents.slice(safeSlide * 3, safeSlide * 3 + 3);

  const selectedAgent =
    snapshot.agents.find((a) => a.id === selectedAgentId) ?? filteredAgents[0] ?? snapshot.agents[0];

  const handleQuickRunTool = (agent: SpecialistAgent, tool: AgentTool) => {
    const started = performance.now();
    const out = simulateToolOutput(tool.name, { query: 'live_tool_check' }, snapshot);
    const ms = Math.max(2, Math.round(performance.now() - started));
    setToolOutputs((prev) => ({ ...prev, [tool.id]: { output: out, ms } }));
    updateAgent(agent.id, {
      metrics: { ...agent.metrics, calls: agent.metrics.calls + 1 },
    });
    recordAuditEvent({
      actor: agent.name,
      action: `${tool.name} (live_run)`,
      scope: tool.scope,
      target: 'Agents & Tools Console',
      status: 'verified',
      payload: out,
    });
  };

  return (
    <AppShell hideHeaderTitle>
      <div className="space-y-6">
        {/* Exact PulseOps Agents & tools header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[var(--cg-ink)]">Agents &amp; tools</h1>
            <p className="text-sm text-[var(--cg-secondary)] mt-1 max-w-xl">
              Browse specialists that power your workspace. Select an agent to review its tools and permissions, or open the graph to see how everything connects.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2.5">
            <Link
              href="/agents_and_tools/create"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)] px-4 py-2 text-xs font-semibold shadow-sm hover:opacity-90"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create new agent</span>
            </Link>

            <div className="inline-flex rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)]'
                    : 'text-[var(--cg-secondary)]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('graph')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  viewMode === 'graph'
                    ? 'bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)]'
                    : 'text-[var(--cg-secondary)]'
                }`}
              >
                <Network className="w-3.5 h-3.5" />
                <span>Graph</span>
              </button>
            </div>
          </div>
        </div>

        {/* Search + All | Verified | Custom row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-[var(--cg-muted)] absolute left-3.5 top-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSlide(0);
              }}
              placeholder="Search agents or connected tools..."
              className="w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] pl-10 pr-4 py-2.5 text-sm text-[var(--cg-ink)] focus:outline-none focus:border-[var(--cg-border-strong)]"
            />
          </div>

          <div className="inline-flex rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-1 gap-1">
            {(['all', 'verified', 'custom'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setVerifiedTab(t);
                  setSlide(0);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                  verifiedTab === t
                    ? 'bg-[var(--cg-elevated)] text-[var(--cg-ink)]'
                    : 'text-[var(--cg-secondary)] hover:text-[var(--cg-ink)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {viewMode === 'graph' ? (
          <div className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--cg-ink)]">
                  Agent &amp; tool graph{' '}
                  <span className="text-xs font-mono font-normal text-[var(--cg-muted)] ml-1">
                    {snapshot.agents.length} agents · {totalTools} tools
                  </span>
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setGraphSubMode('hierarchy')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${
                      graphSubMode === 'hierarchy'
                        ? 'bg-[var(--cg-elevated)] text-[var(--cg-ink)]'
                        : 'text-[var(--cg-secondary)]'
                    }`}
                  >
                    Network Graph
                  </button>
                  <button
                    type="button"
                    onClick={() => setGraphSubMode('planned_tree')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${
                      graphSubMode === 'planned_tree'
                        ? 'bg-[var(--cg-elevated)] text-[var(--cg-ink)]'
                        : 'text-[var(--cg-secondary)]'
                    }`}
                  >
                    Planned &amp; HITL Tree
                  </button>
                </div>

                {graphSubMode === 'hierarchy' && (
                  <div className="inline-flex rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] p-0.5 text-xs">
                    {(['vertical', 'horizontal'] as const).map((o) => (
                      <button
                        key={o}
                        type="button"
                        onClick={() => setOrientation(o)}
                        className={`px-2.5 py-1 rounded-md capitalize cursor-pointer ${
                          orientation === o
                            ? 'bg-[var(--cg-elevated)] text-[var(--cg-ink)]'
                            : 'text-[var(--cg-secondary)]'
                        }`}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {graphSubMode === 'hierarchy' ? (
              <AgentHierarchyCanvas
                agents={snapshot.agents}
                orientation={orientation}
                onSelectAgent={(id) => router.push(`/agents_and_tools/${id}`)}
              />
            ) : (
              <div className="rounded-xl border border-[var(--cg-border)] overflow-hidden">
                <ProjectWorkflowTree
                  theme="auto"
                  clientName="Akash Commerce Ops"
                  onboardedDate={`${snapshot.agents.length} Agents · ${totalTools} Tools`}
                  taskTitle="Multi-Agent Delegation & HITL"
                  notesTitle="HMAC Policy Ledger"
                  notesUpdated="Chain Verified"
                  notesPreview="Supervisor routes read ops automatically and enforces $100 HITL approval gates across all workers."
                  subtasksHeading="Planned Agent Subtasks"
                  subtaskTitle="Execute Scoped Tool + Sign HMAC"
                  rolesPillLabel="Assigned Specialists"
                  pmRoleTitle="CartGeist Supervisor"
                  pmRoleSubtitle="Root Router & Spend Guard"
                  uxRoleTitle="Shopify & HubSpot Agents"
                  uxRoleSubtitle="Scoped Tool Execution"
                />
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Slide counter + Prev/Next */}
            <div className="flex items-center justify-between text-xs text-[var(--cg-muted)] font-mono">
              <span>
                {filteredAgents.length} agents · slide {safeSlide + 1} of {totalSlides}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous slide"
                  disabled={safeSlide === 0}
                  onClick={() => setSlide((s) => Math.max(0, s - 1))}
                  className="w-7 h-7 rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Next slide"
                  disabled={safeSlide >= totalSlides - 1}
                  onClick={() => setSlide((s) => Math.min(totalSlides - 1, s + 1))}
                  className="w-7 h-7 rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 3-Card Carousel Grid matching PulseOps Agent Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {visibleSlice.map((agent, idx) => {
                const isSelected = selectedAgent?.id === agent.id;
                const grad = TILE_GRADIENTS[(safeSlide * 3 + idx) % TILE_GRADIENTS.length];
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => setSelectedAgentId(agent.id)}
                    className={`text-left rounded-2xl border p-5 transition-all flex flex-col justify-between gap-5 cursor-pointer ${
                      isSelected
                        ? 'border-sky-500/60 bg-[var(--cg-elevated)]/60 ring-1 ring-sky-500/20'
                        : 'border-[var(--cg-border)] bg-[var(--cg-surface)] hover:border-[var(--cg-border-strong)]'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-11 h-11 rounded-xl bg-gradient-to-br ${grad} flex items-center justify-center text-white shrink-0 shadow-md`}
                          >
                            <Bot className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <h2 className="text-sm font-bold text-[var(--cg-ink)] truncate">
                              {agent.name}
                            </h2>
                            <div className="text-[11px] font-mono text-[var(--cg-muted)]">
                              {agent.status}
                            </div>
                          </div>
                        </div>
                        {isSelected && (
                          <span className="px-2 py-0.5 rounded border border-[var(--cg-border-strong)] bg-[var(--cg-bg)] text-[10px] font-mono uppercase text-[var(--cg-ink)]">
                            SELECTED
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[var(--cg-secondary)] line-clamp-2 leading-relaxed">
                        {agent.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[var(--cg-border)] flex items-center justify-between">
                      <div className="flex -space-x-1.5">
                        {agent.tools.slice(0, 5).map((t, i) => (
                          <span
                            key={t.id}
                            title={t.name}
                            className={`w-6 h-6 rounded-full border border-[var(--cg-surface)] flex items-center justify-center text-[10px] text-white ${
                              i % 2 === 0 ? 'bg-sky-600' : 'bg-rose-600'
                            }`}
                          >
                            <Wrench className="w-3 h-3" />
                          </span>
                        ))}
                      </div>
                      <span className="text-xs font-mono text-[var(--cg-muted)]">
                        {agent.tools.length} tools
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Bottom Capabilities & API Permissions Panel matching screenshot */}
            {selectedAgent && (
              <section className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-widest text-sky-400">
                      CAPABILITIES &amp; API PERMISSIONS
                    </div>
                    <h3 className="text-xl font-bold text-[var(--cg-ink)] mt-0.5">
                      {selectedAgent.name} tools
                    </h3>
                    <p className="text-xs text-[var(--cg-secondary)] mt-1">
                      Tools exposed to this agent. Configure the agent to edit prompts, credentials, and schedules.
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 flex-wrap">
                    <div className="inline-flex rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] p-0.5 text-xs">
                      {(['all', 'connected'] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setToolFilter(f)}
                          className={`px-3 py-1 rounded-md capitalize cursor-pointer ${
                            toolFilter === f
                              ? 'bg-[var(--cg-elevated)] text-[var(--cg-ink)]'
                              : 'text-[var(--cg-secondary)]'
                          }`}
                        >
                          {f === 'all' ? 'All tools' : 'Connected'}
                        </button>
                      ))}
                    </div>

                    <Link
                      href={`/agents_and_tools/${selectedAgent.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)] px-4 py-2 text-xs font-semibold shadow-sm hover:opacity-90"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>Configure agent</span>
                    </Link>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {selectedAgent.tools.map((tool) => {
                    const runRes = toolOutputs[tool.id];
                    return (
                      <div
                        key={tool.id}
                        className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-bg)] p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="font-mono text-xs font-bold text-[var(--cg-ink)]">
                              {tool.name}
                            </div>
                            <div className="text-[11px] text-[var(--cg-secondary)] mt-0.5">
                              {tool.description}
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase shrink-0 ${
                              tool.scope === 'guarded'
                                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                                : tool.scope === 'write'
                                  ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                                  : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            }`}
                          >
                            {tool.scope}
                          </span>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-[var(--cg-border)]">
                          <Link
                            href={`/agents_and_tools/${selectedAgent.id}`}
                            className="text-[11px] font-mono text-[var(--cg-muted)] hover:text-[var(--cg-ink)]"
                          >
                            Open {selectedAgent.name} →
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleQuickRunTool(selectedAgent, tool)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[11px] font-semibold text-emerald-400 hover:border-emerald-500/50 cursor-pointer"
                          >
                            <Play className="w-3 h-3" />
                            <span>Test Tool</span>
                          </button>
                        </div>

                        {runRes && (
                          <pre className="p-2 rounded-lg bg-black/50 border border-[var(--cg-border)] font-mono text-[10px] text-emerald-300 overflow-x-auto">
                            {JSON.stringify({ ms: runRes.ms, output: runRes.output }, null, 2)}
                          </pre>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
