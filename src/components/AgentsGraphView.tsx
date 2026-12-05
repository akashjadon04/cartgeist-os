'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Panel,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import dagre from 'dagre';
import '@xyflow/react/dist/style.css';
import { Crown, Eye, EyeOff } from 'lucide-react';
import { AgentGlyph, OG_PRIMARY, ToolBrandIcon } from './AppIcons';
import type { SpecialistAgent } from '@/lib/types';

function SuperAgentNode({ selected }: NodeProps) {
  return (
    <div
      className={`flex min-w-[220px] items-center gap-3 rounded-2xl border-2 px-5 py-3 shadow-md bg-gradient-to-br from-blue-50 to-indigo-50/90 border-[#0056D2]/30 dark:from-slate-800 dark:to-slate-900 dark:border-[#0056D2]/50 ${
        selected ? 'shadow-lg shadow-[#0056D2]/20' : ''
      }`}
    >
      <Handle type="target" position={Position.Top} className="!h-2 !w-2 !opacity-0" />
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-md ring-2 ring-white/50 dark:ring-slate-900/50"
        style={{ background: `linear-gradient(135deg, ${OG_PRIMARY}, #003d9e)` }}
      >
        <Crown className="h-5 w-5 text-white" strokeWidth={1.75} />
      </div>
      <div>
        <p className="text-base font-bold text-slate-900 dark:text-slate-50">Super Agent</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">Root orchestrator</p>
      </div>
      <Handle type="source" position={Position.Bottom} className="!h-2 !w-2 !border-2 !border-[#0056D2]" />
    </div>
  );
}

function DagreAgentNode({ data, selected }: NodeProps) {
  const router = useRouter();
  const label = String(data.label ?? '');
  const id = String(data.agentId ?? '');
  const toolCount = Number(data.toolCount ?? 0);
  const category = String(data.category ?? '');

  return (
    <div
      onClick={() => id && router.push(`/agents_and_tools/${id}`)}
      className={`flex min-w-[210px] cursor-pointer items-center gap-3 rounded-2xl border-2 bg-white px-4 py-3 shadow-sm transition-all dark:bg-slate-900 ${
        selected
          ? 'border-[#0056D2] shadow-lg shadow-[#0056D2]/15'
          : 'border-slate-200 dark:border-slate-600 hover:border-[#0056D2]/50'
      }`}
    >
      <Handle type="target" position={Position.Top} className="!h-2 !w-2 !border-2 !border-[#0056D2]" />
      <AgentGlyph agentName={label} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-50">{label}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {toolCount} {toolCount === 1 ? 'tool' : 'tools'} · {category}
        </p>
      </div>
      <Handle type="source" position={Position.Bottom} className="!h-2 !w-2 !border-2 !border-[#0056D2]" />
    </div>
  );
}

function DagreToolNode({ data }: NodeProps) {
  const label = String(data.label ?? '');
  return (
    <div className="flex min-w-[172px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/95 px-3 py-2 dark:border-slate-700 dark:bg-slate-800/90">
      <Handle type="target" position={Position.Top} className="!h-2 !w-2 !border-2" />
      <ToolBrandIcon toolName={label} size={26} />
      <p className="truncate text-xs font-medium text-slate-800 dark:text-slate-100">{label}</p>
    </div>
  );
}

const nodeTypes = {
  superAgent: SuperAgentNode,
  agent: DagreAgentNode,
  tool: DagreToolNode,
};

function layoutWithDagre(nodes: Node[], edges: Edge[], direction: 'TB' | 'LR') {
  const g = new dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: direction, ranksep: direction === 'LR' ? 165 : 120, nodesep: 28, marginx: 24, marginy: 24 });

  for (const node of nodes) {
    const isTool = node.type === 'tool';
    g.setNode(node.id, {
      width: isTool ? 186 : 228,
      height: isTool ? 46 : 68,
    });
  }
  for (const edge of edges) {
    g.setEdge(edge.source, edge.target);
  }
  dagre.layout(g);

  return {
    nodes: nodes.map((n) => {
      const pos = g.node(n.id);
      const isTool = n.type === 'tool';
      const w = isTool ? 186 : 228;
      const h = isTool ? 46 : 68;
      return {
        ...n,
        position: { x: pos.x - w / 2, y: pos.y - h / 2 },
        targetPosition: direction === 'LR' ? Position.Left : Position.Top,
        sourcePosition: direction === 'LR' ? Position.Right : Position.Bottom,
      };
    }),
    edges,
  };
}

export function AgentsGraphView({
  agents,
  heightClass = 'h-[580px]',
}: {
  agents: SpecialistAgent[];
  heightClass?: string;
}) {
  const [direction, setDirection] = useState<'TB' | 'LR'>('TB');
  const [showTools, setShowTools] = useState(false);

  const { nodes, edges } = useMemo(() => {
    const supervisor = agents.find((a) => a.parentId === null) ?? agents[0];
    const specialists = agents.filter((a) => a.id !== supervisor?.id);

    const rawNodes: Node[] = [
      {
        id: supervisor?.id ?? 'super-agent',
        type: 'superAgent',
        position: { x: 0, y: 0 },
        data: { label: supervisor?.name ?? 'Super Agent' },
      },
      ...specialists.map((ag) => ({
        id: ag.id,
        type: 'agent',
        position: { x: 0, y: 0 },
        data: {
          agentId: ag.id,
          label: ag.name,
          toolCount: ag.tools.length,
          category: ag.category,
        },
      })),
    ];

    const rawEdges: Edge[] = specialists.map((ag) => ({
      id: `e-${ag.parentId || supervisor?.id || 'super-agent'}-${ag.id}`,
      source: ag.parentId && agents.some((x) => x.id === ag.parentId) ? ag.parentId : supervisor?.id ?? 'super-agent',
      target: ag.id,
      animated: true,
      style: { stroke: OG_PRIMARY, strokeWidth: 1.7 },
      markerEnd: { type: MarkerType.ArrowClosed, color: OG_PRIMARY },
    }));

    if (showTools) {
      for (const ag of specialists) {
        for (const tool of ag.tools.slice(0, 2)) {
          const tid = `tool-${ag.id}-${tool.id}`;
          rawNodes.push({
            id: tid,
            type: 'tool',
            position: { x: 0, y: 0 },
            data: { label: tool.name },
          });
          rawEdges.push({
            id: `et-${ag.id}-${tid}`,
            source: ag.id,
            target: tid,
            style: { stroke: '#64748b', strokeDasharray: '4 3', strokeWidth: 1.3 },
          });
        }
      }
    }

    return layoutWithDagre(rawNodes, rawEdges, direction);
  }, [agents, direction, showTools]);

  return (
    <div className={`${heightClass} w-full rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-dark overflow-hidden relative`}>
      <ReactFlow
        key={`${direction}-${showTools}-${agents.length}`}
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        minZoom={0.15}
        maxZoom={1.5}
        fitView
        fitViewOptions={{ padding: 0.24, maxZoom: 0.9 }}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={20} size={1} />
        <Controls />
        <Panel position="top-left" className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setDirection('TB')}
              className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                direction === 'TB'
                  ? 'bg-[#0056D2] text-white'
                  : 'text-text-muted-lm dark:text-text-muted hover:text-text-lm dark:hover:text-text'
              }`}
            >
              Vertical
            </button>
            <button
              type="button"
              onClick={() => setDirection('LR')}
              className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                direction === 'LR'
                  ? 'bg-[#0056D2] text-white'
                  : 'text-text-muted-lm dark:text-text-muted hover:text-text-lm dark:hover:text-text'
              }`}
            >
              Horizontal
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowTools((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg px-3 py-1.5 text-xs font-semibold text-text-lm dark:text-text shadow-xs cursor-pointer"
          >
            {showTools ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{showTools ? 'Hide Tool Nodes' : 'Expand Tool Nodes'}</span>
          </button>
        </Panel>
      </ReactFlow>
    </div>
  );
}
