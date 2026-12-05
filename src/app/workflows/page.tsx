'use client';

import React, { useMemo, useState } from 'react';
import {
  LayoutGrid,
  List,
  Play,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import WorkflowBlueprint, {
  type WorkflowApp,
  type WorkflowGraph,
} from '@/components/ui/interactive-workflow-blueprint';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { parseN8nWorkflowJson, SAMPLE_N8N_IMPORT_JSON } from '@/lib/n8n';
import type { WorkflowItem } from '@/lib/types';
import { formatRelativeTime } from '@/lib/workspace-store';

const WORKFLOW_STACK_APPS: WorkflowApp[] = [
  {
    id: 'n8n',
    name: 'n8n',
    logo: 'https://cdn.simpleicons.org/n8n/EA4B71',
    actions: [
      { label: 'Webhook Trigger', detail: 'Ingest Shopify or Stripe payloads.', kind: 'trigger', tool: 'n8n' },
      { label: 'node:vm Transform', detail: 'Execute JS transforms in V8 sandbox.', kind: 'integration', tool: 'n8n' },
    ],
  },
  {
    id: 'shopify',
    name: 'Shopify',
    logo: 'https://cdn.simpleicons.org/shopify/7AB55C',
    actions: [
      { label: 'Query SKUs & Stock', detail: 'Read live inventory and unit margins.', kind: 'integration', tool: 'Shopify' },
      { label: 'Refund HITL Check', detail: 'Gate claims >= $100 for operator sign-off.', kind: 'review', tool: 'Shopify' },
    ],
  },
  {
    id: 'hubspot',
    name: 'HubSpot',
    logo: 'https://cdn.simpleicons.org/hubspot/FF7A59',
    actions: [
      { label: 'Upsert B2B Deal', detail: 'Sync wholesale pipeline & contact owner.', kind: 'delivery', tool: 'HubSpot' },
    ],
  },
  {
    id: 'slack',
    name: 'Slack',
    logo: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23E01E5A' d='M6 15a2 2 0 1 1-2-2h2v2zm1 0a2 2 0 1 1 4 0v5a2 2 0 1 1-4 0v-5z'/%3E%3Cpath fill='%2336C5F0' d='M9 6a2 2 0 1 1 2-2v2H9zm0 1a2 2 0 1 1 0 4H4a2 2 0 1 1 0-4h5z'/%3E%3Cpath fill='%232EB67D' d='M18 9a2 2 0 1 1 2 2h-2V9zm-1 0a2 2 0 1 1-4 0V4a2 2 0 1 1 4 0v5z'/%3E%3Cpath fill='%23ECB22E' d='M15 18a2 2 0 1 1-2 2v-2h2zm0-1a2 2 0 1 1 0-4h5a2 2 0 1 1 0 4h-5z'/%3E%3C/svg%3E",
    actions: [
      { label: 'Post #ops-vip Alert', detail: 'Deliver signed notification with SHA-256 hash.', kind: 'delivery', tool: 'Slack' },
    ],
  },
];

function workflowToBlueprintGraph(workflow: WorkflowItem, lastRunOk?: boolean): WorkflowGraph {
  const nodes = workflow.nodes.map((node, index) => {
    const kind =
      index === 0
        ? ('trigger' as const)
        : node.type.includes('if')
          ? ('review' as const)
          : index === workflow.nodes.length - 1
            ? ('delivery' as const)
            : ('integration' as const);

    return {
      id: node.id,
      type: 'blueprint' as const,
      position: { x: 24 + index * 245, y: index % 2 === 0 ? 45 : 135 },
      data: {
        label: node.name,
        detail: `${node.type.replace('n8n-nodes-base.', '')} · Verified SHA-256 node`,
        kind,
        tool: workflow.category,
        logo:
          node.name.toLowerCase().includes('shopify')
            ? 'https://cdn.simpleicons.org/shopify/7AB55C'
            : node.name.toLowerCase().includes('hubspot')
              ? 'https://cdn.simpleicons.org/hubspot/FF7A59'
              : node.name.toLowerCase().includes('slack')
                ? "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23E01E5A' d='M6 15a2 2 0 1 1-2-2h2v2zm1 0a2 2 0 1 1 4 0v5a2 2 0 1 1-4 0v-5z'/%3E%3Cpath fill='%2336C5F0' d='M9 6a2 2 0 1 1 2-2v2H9zm0 1a2 2 0 1 1 0 4H4a2 2 0 1 1 0-4h5z'/%3E%3Cpath fill='%232EB67D' d='M18 9a2 2 0 1 1 2 2h-2V9zm-1 0a2 2 0 1 1-4 0V4a2 2 0 1 1 4 0v5z'/%3E%3Cpath fill='%23ECB22E' d='M15 18a2 2 0 1 1-2 2v-2h2zm0-1a2 2 0 1 1 0-4h5a2 2 0 1 1 0 4h-5z'/%3E%3C/svg%3E"
                : 'https://cdn.simpleicons.org/n8n/EA4B71',
        statusLabel: workflow.active ? (lastRunOk ? 'VERIFIED OK' : 'ACTIVE') : 'PAUSED',
        statusTone: (workflow.active ? 'live' : 'idle') as 'live' | 'idle',
      },
    };
  });

  const edges = workflow.nodes.slice(0, -1).map((node, idx) => ({
    id: `e-${node.id}-${workflow.nodes[idx + 1].id}`,
    source: node.id,
    target: workflow.nodes[idx + 1].id,
    type: 'blueprint' as const,
  }));

  return { nodes, edges };
}

export default function WorkflowsPage() {
  const {
    snapshot,
    addWorkflow,
    toggleWorkflowActive,
    toggleWorkflowMcp,
    deleteWorkflow,
    executeWorkflowTest,
  } = useWorkspace();

  const [selectedId, setSelectedId] = useState<string>(snapshot.workflows[0]?.id ?? '');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [runningId, setRunningId] = useState<string | null>(null);
  const [testAmountUsd, setTestAmountUsd] = useState<string>('85');

  const [importOpen, setImportOpen] = useState(false);
  const [importJson, setImportJson] = useState(SAMPLE_N8N_IMPORT_JSON);
  const [importError, setImportError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newTrigger, setNewTrigger] = useState<WorkflowItem['triggerType']>('webhook');
  const [newSteps, setNewSteps] = useState('Shopify Webhook, Guardrail Filter, Slack Alert');

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(snapshot.workflows.map((w) => w.category)))],
    [snapshot.workflows]
  );

  const visibleWorkflows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return snapshot.workflows.filter((wf) => {
      const catOk = catFilter === 'all' || wf.category === catFilter;
      const qOk =
        !q ||
        wf.name.toLowerCase().includes(q) ||
        wf.description.toLowerCase().includes(q) ||
        wf.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [catFilter, query, snapshot.workflows]);

  const selectedWorkflow = useMemo(
    () => snapshot.workflows.find((w) => w.id === selectedId) ?? snapshot.workflows[0] ?? null,
    [selectedId, snapshot.workflows]
  );

  const handleImport = (e: React.FormEvent) => {
    e.preventDefault();
    const res = parseN8nWorkflowJson(importJson);
    if (!res.ok || !res.workflow) {
      setImportError(res.error || 'Could not parse n8n JSON.');
      return;
    }
    const created = addWorkflow(res.workflow);
    setImportError(null);
    setImportOpen(false);
    setSelectedId(created.id);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const stepNames = newSteps
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const nodes = (stepNames.length ? stepNames : ['Webhook Trigger', 'Supervisor Step']).map(
      (stepName, idx) => ({
        id: `n-${idx + 1}`,
        name: stepName,
        type: idx === 0 ? `n8n-nodes-base.${newTrigger}` : 'n8n-nodes-base.function',
        position: [120 + idx * 240, 200] as [number, number],
      })
    );
    const created = addWorkflow({
      name: newName.trim(),
      description: newDesc.trim() || 'Custom n8n + MCP workflow automation.',
      active: true,
      mcpExposed: true,
      triggerType: newTrigger,
      webhookPath: `/webhook/${newName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      category: 'Custom',
      nodes,
      edges: nodes.slice(0, -1).map((n, i) => ({ from: n.id, to: nodes[i + 1].id })),
    });
    setNewName('');
    setNewDesc('');
    setCreateOpen(false);
    setSelectedId(created.id);
  };

  const handleExecuteTest = async () => {
    if (!selectedWorkflow) return;
    setRunningId(selectedWorkflow.id);
    try {
      const parsedAmount = Number(testAmountUsd) || 0;
      await executeWorkflowTest(selectedWorkflow.id, {
        orderId: '#CG-4830',
        refundUsd: parsedAmount,
        source: 'workflows_console',
      });
    } finally {
      setRunningId(null);
    }
  };

  const lastExecution = useMemo(
    () => snapshot.executions.find((e) => e.workflowId === selectedWorkflow?.id),
    [selectedWorkflow?.id, snapshot.executions]
  );

  return (
    <AppShell hideHeaderTitle>
      <div className="space-y-6">
        {/* Exact PulseOps Workflows Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-[10.5px] font-mono uppercase tracking-widest text-sky-400">
              AUTOMATION
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-[var(--cg-ink)] mt-0.5">
              Workflows
            </h1>
            <p className="text-sm text-[var(--cg-secondary)] mt-1 max-w-2xl">
              Browse templates, edit interactive ReactFlow node graphs, verify server node:vm executions, and review signed HMAC receipts.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2.5">
            <div className="inline-flex rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-[var(--cg-elevated)] text-[var(--cg-ink)]'
                    : 'text-[var(--cg-secondary)]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Table</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[var(--cg-elevated)] text-[var(--cg-ink)]'
                    : 'text-[var(--cg-secondary)]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Grid</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] text-xs font-semibold text-[var(--cg-ink)] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Workflow</span>
              </button>
              <button
                type="button"
                onClick={() => setImportOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)] text-xs font-semibold shadow-sm cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import workflow</span>
              </button>
            </div>
          </div>
        </div>

        {/* Search & Category Filter Bar */}
        <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[var(--cg-muted)] absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, description, integrations..."
              className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] pl-9 pr-3 py-2 text-xs text-[var(--cg-ink)] focus:outline-none focus:border-[var(--cg-border-strong)]"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-xs text-[var(--cg-ink)] cursor-pointer"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === 'all' ? 'All categories' : c}
              </option>
            ))}
          </select>
        </div>

        {/* Workflows Grid or Table */}
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleWorkflows.map((wf) => {
              const selected = wf.id === selectedWorkflow?.id;
              return (
                <button
                  key={wf.id}
                  type="button"
                  onClick={() => setSelectedId(wf.id)}
                  className={`text-left rounded-xl border p-4 transition-all flex flex-col justify-between gap-4 cursor-pointer ${
                    selected
                      ? 'border-emerald-500/60 bg-[var(--cg-elevated)]/70'
                      : 'border-[var(--cg-border)] bg-[var(--cg-surface)] hover:border-[var(--cg-border-strong)]'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-[var(--cg-elevated)] border border-[var(--cg-border)] text-sky-300">
                        {wf.category}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-[var(--cg-bg)] border border-[var(--cg-border)] text-amber-400">
                        <Zap className="w-2.5 h-2.5" />
                        POST {wf.webhookPath}
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-[var(--cg-ink)] line-clamp-1">
                      {wf.name}
                    </h2>
                    <p className="text-xs text-[var(--cg-secondary)] line-clamp-3 leading-relaxed">
                      {wf.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--cg-border)] text-[11px] font-mono text-[var(--cg-muted)]">
                    <span>{wf.nodes.length} nodes · {wf.runCount} runs</span>
                    <span className={wf.active ? 'text-emerald-400' : 'text-[var(--cg-muted)]'}>
                      {wf.active ? 'ACTIVE' : 'PAUSED'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--cg-border)] text-left font-mono text-[11px] text-[var(--cg-muted)]">
                  <th className="py-2.5 px-4">Workflow</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4">Webhook</th>
                  <th className="py-2.5 px-4">Runs</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {visibleWorkflows.map((wf) => (
                  <tr
                    key={wf.id}
                    onClick={() => setSelectedId(wf.id)}
                    className="border-b border-[var(--cg-border)]/60 hover:bg-[var(--cg-elevated)]/40 cursor-pointer"
                  >
                    <td className="py-2.5 px-4 font-semibold text-[var(--cg-ink)]">{wf.name}</td>
                    <td className="py-2.5 px-4 text-[var(--cg-secondary)]">{wf.category}</td>
                    <td className="py-2.5 px-4 font-mono text-amber-400">{wf.webhookPath}</td>
                    <td className="py-2.5 px-4 font-mono">{wf.runCount}</td>
                    <td className="py-2.5 px-4 font-mono text-emerald-400">
                      {wf.active ? 'ACTIVE' : 'PAUSED'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Selected Workflow Inspector: Interactive ReactFlow Blueprint + Real Execution Proof */}
        {selectedWorkflow && (
          <section className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-bold text-[var(--cg-ink)]">{selectedWorkflow.name}</h3>
                  <span className="px-2 py-0.5 rounded bg-[var(--cg-bg)] border border-[var(--cg-border)] text-[11px] font-mono text-sky-400">
                    {selectedWorkflow.webhookPath}
                  </span>
                </div>
                <p className="text-xs text-[var(--cg-secondary)] mt-0.5">{selectedWorkflow.description}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleWorkflowActive(selectedWorkflow.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border cursor-pointer ${
                    selectedWorkflow.active
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                      : 'bg-[var(--cg-bg)] border-[var(--cg-border)] text-[var(--cg-secondary)]'
                  }`}
                >
                  Active: {selectedWorkflow.active ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleWorkflowMcp(selectedWorkflow.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border cursor-pointer ${
                    selectedWorkflow.mcpExposed
                      ? 'bg-[var(--cg-btn-bg)] border-transparent text-[var(--cg-btn-fg)]'
                      : 'bg-[var(--cg-bg)] border-[var(--cg-border)] text-[var(--cg-secondary)]'
                  }`}
                >
                  {selectedWorkflow.mcpExposed ? 'MCP Exposed' : 'Internal Only'}
                </button>
                <div className="flex items-center gap-1 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-2 py-1">
                  <span className="text-[11px] font-mono text-[var(--cg-muted)]">$</span>
                  <input
                    type="number"
                    aria-label="Test Payload USD"
                    value={testAmountUsd}
                    onChange={(e) => setTestAmountUsd(e.target.value)}
                    className="w-14 bg-transparent text-xs font-mono text-[var(--cg-ink)] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={runningId === selectedWorkflow.id}
                  onClick={handleExecuteTest}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-bold hover:bg-emerald-400 disabled:opacity-60 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>
                    {runningId === selectedWorkflow.id ? 'Executing...' : 'Execute Test Webhook'}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="Delete Workflow"
                  onClick={() => deleteWorkflow(selectedWorkflow.id)}
                  className="p-2 rounded-lg border border-[var(--cg-border)] text-[var(--cg-muted)] hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Interactive React Flow Node Blueprint Canvas (@xyflow/react) */}
            <WorkflowBlueprint
              key={`${selectedWorkflow.id}-${selectedWorkflow.active}-${lastExecution?.id ?? 'init'}`}
              title={`${selectedWorkflow.name} — Interactive Node Blueprint`}
              subtitle="Drag nodes, wire new integrations, or inspect live SHA-256 node:vm proofs"
              statusText={
                lastExecution
                  ? `Last Run ${lastExecution.status.toUpperCase()} · ${lastExecution.durationMs}ms · HMAC ${lastExecution.hmacDigest.slice(0, 14)}...`
                  : 'Ready · server node:vm + HMAC proofs enabled'
              }
              initialGraph={workflowToBlueprintGraph(
                selectedWorkflow,
                lastExecution?.status === 'success'
              )}
              apps={WORKFLOW_STACK_APPS}
            />
          </section>
        )}

        {/* Execution History with Signed HMAC Digests */}
        <section className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--cg-ink)]">
              Execution History ({snapshot.executions.length})
            </h3>
            <span className="text-[11px] font-mono text-emerald-400">
              SIGNED HMAC RECEIPTS · VERIFIED NODE TRACES
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--cg-border)] text-left font-mono text-[11px] text-[var(--cg-muted)]">
                  <th className="py-2 pr-4">Workflow</th>
                  <th className="py-2 pr-4">Trigger</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Duration</th>
                  <th className="py-2 pr-4">HMAC Digest</th>
                  <th className="py-2">Executed</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.executions.map((ex) => (
                  <tr key={ex.id} className="border-b border-[var(--cg-border)]/50">
                    <td className="py-2.5 pr-4 font-semibold text-[var(--cg-ink)]">{ex.workflowName}</td>
                    <td className="py-2.5 pr-4 font-mono text-[var(--cg-secondary)]">{ex.triggerSource}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase ${
                          ex.status === 'success'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-amber-500/15 text-amber-400'
                        }`}
                      >
                        {ex.status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono">{ex.durationMs}ms</td>
                    <td className="py-2.5 pr-4 font-mono text-[var(--cg-muted)]">
                      {ex.hmacDigest.slice(0, 16)}…
                    </td>
                    <td className="py-2.5 font-mono text-[var(--cg-muted)]">
                      {formatRelativeTime(ex.executedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Import n8n JSON Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
          <div className="w-full max-w-lg rounded-2xl bg-[var(--cg-surface)] border border-[var(--cg-border)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--cg-ink)]">Import n8n Workflow JSON</h3>
              <button type="button" onClick={() => setImportOpen(false)} className="text-[var(--cg-secondary)]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleImport} className="space-y-3">
              <textarea
                rows={9}
                value={importJson}
                onChange={(e) => setImportJson(e.target.value)}
                className="w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-bg)] p-3 font-mono text-xs text-[var(--cg-ink)]"
              />
              {importError && <p className="text-xs text-rose-400 font-semibold">{importError}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--cg-border)] text-xs font-semibold text-[var(--cg-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-bold"
                >
                  Parse &amp; Import Graph
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Workflow Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
          <div className="w-full max-w-md rounded-2xl bg-[var(--cg-surface)] border border-[var(--cg-border)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--cg-ink)]">Create n8n Workflow</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="text-[var(--cg-secondary)]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--cg-ink)] mb-1">
                  Workflow Name
                </label>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Stripe Chargeback -> HITL Alert"
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-xs text-[var(--cg-ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--cg-ink)] mb-1">
                  Description
                </label>
                <input
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Validates disputes and notifies Slack"
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-xs text-[var(--cg-ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--cg-ink)] mb-1">
                  Trigger Type
                </label>
                <select
                  value={newTrigger}
                  onChange={(e) => setNewTrigger(e.target.value as WorkflowItem['triggerType'])}
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-xs text-[var(--cg-ink)]"
                >
                  <option value="webhook">Webhook</option>
                  <option value="schedule">Schedule</option>
                  <option value="event">Event</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--cg-ink)] mb-1">
                  Comma-Separated Nodes
                </label>
                <input
                  value={newSteps}
                  onChange={(e) => setNewSteps(e.target.value)}
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-xs font-mono text-[var(--cg-ink)]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--cg-border)] text-xs font-semibold text-[var(--cg-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)] text-xs font-semibold"
                >
                  Create Workflow
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
