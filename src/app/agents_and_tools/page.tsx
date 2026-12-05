'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Bot,
  Clock,
  LayoutGrid,
  Network,
  Plus,
  Search,
  Wrench,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useWorkspace } from '@/components/WorkspaceProvider';
import type { SpecialistAgent } from '@/lib/types';

function AgentHierarchySvg({
  agents,
  onSelectAgent,
}: {
  agents: SpecialistAgent[];
  onSelectAgent: (id: string) => void;
}) {
  const supervisor = agents.find((a) => a.parentId === null) ?? agents[0];
  const tier1 = agents.filter((a) => a.parentId === supervisor?.id);
  const tier2 = agents.filter(
    (a) => a.parentId !== null && a.parentId !== supervisor?.id
  );

  const colCount = Math.max(tier1.length, tier2.length, 4);
  const boxW = 166;
  const gapX = 18;
  const padX = 24;
  const svgW = Math.max(1060, padX * 2 + colCount * (boxW + gapX) - gapX);
  const svgH = tier2.length > 0 ? 450 : 300;

  const supX = svgW / 2 - 115;
  const supY = 24;

  const tier1Positions = tier1.map((ag, idx) => {
    const totalW = tier1.length * boxW + (tier1.length - 1) * gapX;
    const startX = (svgW - totalW) / 2;
    return { agent: ag, x: startX + idx * (boxW + gapX), y: 155 };
  });

  const tier2Positions = tier2.map((ag, idx) => {
    const totalW = tier2.length * boxW + (tier2.length - 1) * gapX;
    const startX = (svgW - totalW) / 2;
    return { agent: ag, x: startX + idx * (boxW + gapX), y: 315 };
  });

  const allPlaced = [
    ...(supervisor ? [{ agent: supervisor, x: supX, y: supY, w: 230 }] : []),
    ...tier1Positions.map((p) => ({ ...p, w: boxW })),
    ...tier2Positions.map((p) => ({ ...p, w: boxW })),
  ];

  const posMap = new Map(allPlaced.map((p) => [p.agent.id, p]));

  return (
    <div className="rounded-2xl border border-[#E6E2D8] bg-white p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#141413]">
            Multi-Agent Orchestration Hierarchy ({agents.length} Agents)
          </h2>
          <p className="text-xs text-[#5C5A54]">
            Click any specialist node to inspect its scoped tools, schedule, and live test runner.
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-mono text-[#5C5A54]">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#141413]" /> Root Supervisor
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#059669]" /> Domain Specialist
          </span>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E6E2D8] bg-[#F8F7F4] p-2">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full min-w-[980px]"
          role="img"
          aria-label="CartGeist Agent Hierarchy Graph"
        >
          {/* Edges */}
          {allPlaced.map((node) => {
            if (!node.agent.parentId) return null;
            const parent = posMap.get(node.agent.parentId);
            if (!parent) return null;
            const x1 = parent.x + parent.w / 2;
            const y1 = parent.y + 72;
            const x2 = node.x + node.w / 2;
            const y2 = node.y;
            const midY = (y1 + y2) / 2;
            return (
              <path
                key={`edge-${node.agent.id}`}
                d={`M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`}
                fill="none"
                stroke="#B4ADA0"
                strokeWidth="1.6"
              />
            );
          })}

          {/* Root Node */}
          {supervisor && (
            <g
              transform={`translate(${supX}, ${supY})`}
              onClick={() => onSelectAgent(supervisor.id)}
              className="cursor-pointer"
            >
              <rect
                width="230"
                height="72"
                rx="12"
                fill="#141413"
                stroke="#059669"
                strokeWidth="2"
              />
              <text
                x="14"
                y="26"
                fill="#6EE7B7"
                fontSize="10"
                fontWeight="700"
                fontFamily="ui-monospace, SFMono-Regular, monospace"
              >
                ROOT SUPERVISOR
              </text>
              <text
                x="14"
                y="46"
                fill="#FFFFFF"
                fontSize="13.5"
                fontWeight="700"
                fontFamily="ui-sans-serif, system-ui, sans-serif"
              >
                {supervisor.name}
              </text>
              <text
                x="14"
                y="62"
                fill="#D1CBC0"
                fontSize="10"
                fontFamily="ui-monospace, SFMono-Regular, monospace"
              >
                {supervisor.tools.length} scoped tools · {supervisor.metrics.calls} calls
              </text>
            </g>
          )}

          {/* Tier 1 + Tier 2 Specialist Nodes */}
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
                  height="72"
                  rx="10"
                  fill="#FFFFFF"
                  stroke={agent.status === 'active' ? '#059669' : '#D1CBC0'}
                  strokeWidth="1.5"
                />
                <text
                  x="11"
                  y="21"
                  fill="#059669"
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="ui-monospace, SFMono-Regular, monospace"
                >
                  {agent.category.toUpperCase()}
                </text>
                <text
                  x="11"
                  y="41"
                  fill="#141413"
                  fontSize="12"
                  fontWeight="700"
                  fontFamily="ui-sans-serif, system-ui, sans-serif"
                >
                  {label.length > 20 ? `${label.slice(0, 18)}…` : label}
                </text>
                <text
                  x="11"
                  y="59"
                  fill="#5C5A54"
                  fontSize="10"
                  fontFamily="ui-monospace, SFMono-Regular, monospace"
                >
                  {agent.tools.length} tools · {agent.status}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export default function AgentsAndToolsPage() {
  const router = useRouter();
  const { snapshot } = useWorkspace();
  const [viewMode, setViewMode] = useState<'grid' | 'graph'>('grid');
  const [category, setCategory] = useState<'all' | SpecialistAgent['category']>('all');
  const [query, setQuery] = useState('');

  const totalTools = useMemo(
    () => snapshot.agents.reduce((acc, a) => acc + a.tools.length, 0),
    [snapshot.agents]
  );

  const filteredAgents = useMemo(() => {
    return snapshot.agents.filter((a) => {
      const catOk = category === 'all' ? true : a.category === category;
      const q = query.trim().toLowerCase();
      const qOk =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q) ||
        a.tools.some((t) => t.name.toLowerCase().includes(q));
      return catOk && qOk;
    });
  }, [category, query, snapshot.agents]);

  return (
    <AppShell
      title="Agents & Scoped Tools"
      subtitle={`${snapshot.agents.length} domain specialists armed with ${totalTools} least-privilege MCP tools (read, write, guarded).`}
      actions={
        <Link
          href="/agents_and_tools/create"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#141413] text-white text-xs font-semibold hover:bg-[#292926]"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create Agent</span>
        </Link>
      }
    >
      <div className="space-y-5">
        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#847F75] absolute left-3 top-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search agents or tools..."
                className="pl-8 pr-3 py-1.5 rounded-lg border border-[#E6E2D8] bg-white text-xs text-[#141413] focus:outline-none focus:border-[#059669]"
              />
            </div>

            <div className="inline-flex flex-wrap rounded-lg border border-[#E6E2D8] bg-white p-0.5 gap-0.5">
              {(['all', 'orchestrator', 'commerce', 'growth', 'crm_analytics'] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold capitalize ${
                      category === cat
                        ? 'bg-[#141413] text-white'
                        : 'text-[#5C5A54] hover:text-[#141413]'
                    }`}
                  >
                    {cat === 'crm_analytics' ? 'CRM & BI' : cat}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="inline-flex rounded-lg border border-[#E6E2D8] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold ${
                viewMode === 'grid' ? 'bg-[#141413] text-white' : 'text-[#5C5A54]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cards Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('graph')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold ${
                viewMode === 'graph' ? 'bg-[#141413] text-white' : 'text-[#5C5A54]'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              <span>Hierarchy Graph</span>
            </button>
          </div>
        </div>

        {viewMode === 'graph' ? (
          <AgentHierarchySvg
            agents={snapshot.agents}
            onSelectAgent={(id) => router.push(`/agents_and_tools/${id}`)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredAgents.map((agent) => (
              <Link
                key={agent.id}
                href={`/agents_and_tools/${agent.id}`}
                className="rounded-2xl border border-[#E6E2D8] bg-white p-5 hover:border-[#059669] transition-all flex flex-col justify-between gap-4 group"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                          agent.category === 'orchestrator'
                            ? 'bg-[#141413] border-[#141413] text-[#6EE7B7]'
                            : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#059669]'
                        }`}
                      >
                        <Bot className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-sm font-bold text-[#141413] truncate">{agent.name}</h2>
                        <div className="text-[11px] text-[#5C5A54] truncate">{agent.role}</div>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase shrink-0 ${
                        agent.status === 'active'
                          ? 'bg-[#ECFDF5] text-[#059669]'
                          : agent.status === 'scheduled'
                            ? 'bg-[#FEF3C7] text-[#B45309]'
                            : 'bg-[#F2EFE8] text-[#5C5A54]'
                      }`}
                    >
                      {agent.status}
                    </span>
                  </div>

                  <p className="text-xs text-[#5C5A54] leading-relaxed line-clamp-2">
                    {agent.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {agent.tools.map((t) => (
                      <span
                        key={t.id}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                          t.scope === 'guarded'
                            ? 'bg-[#FEF3C7]/70 border-[#FCD34D] text-[#B45309]'
                            : t.scope === 'write'
                              ? 'bg-[#F8F7F4] border-[#D1CBC0] text-[#141413]'
                              : 'bg-[#ECFDF5]/60 border-[#A7F3D0] text-[#059669]'
                        }`}
                      >
                        {t.name}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E6E2D8] flex items-center justify-between text-[11px] font-mono text-[#847F75]">
                  <span className="inline-flex items-center gap-1">
                    <Wrench className="w-3 h-3" />
                    {agent.tools.length} tools · {agent.metrics.calls} calls
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#059669] font-semibold group-hover:translate-x-0.5 transition-transform">
                    {agent.scheduleEnabled && <Clock className="w-3 h-3" />}
                    <span>Inspect</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
