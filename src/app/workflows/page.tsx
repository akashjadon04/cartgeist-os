'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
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
import { ToolBrandIcon } from '@/components/AppIcons';
import WorkflowBlueprint, {
  type WorkflowApp,
  type WorkflowGraph,
} from '@/components/ui/interactive-workflow-blueprint';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { parseN8nWorkflowJson, SAMPLE_N8N_IMPORT_JSON } from '@/lib/n8n';
import type { WorkflowItem } from '@/lib/types';
import { formatRelativeTime } from '@/lib/workspace-store';

const SLACK_SVG_DATA =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23E01E5A' d='M6 15a2 2 0 1 1-2-2h2v2zm1 0a2 2 0 1 1 4 0v5a2 2 0 1 1-4 0v-5z'/%3E%3Cpath fill='%2336C5F0' d='M9 6a2 2 0 1 1 2-2v2H9zm0 1a2 2 0 1 1 0 4H4a2 2 0 1 1 0-4h5z'/%3E%3Cpath fill='%232EB67D' d='M18 9a2 2 0 1 1 2 2h-2V9zm-1 0a2 2 0 1 1-4 0V4a2 2 0 1 1 4 0v5z'/%3E%3Cpath fill='%23ECB22E' d='M15 18a2 2 0 1 1-2 2v-2h2zm0-1a2 2 0 1 1 0-4h5a2 2 0 1 1 0 4h-5z'/%3E%3C/svg%3E";

const N8N_SVG_DATA =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='6' fill='%23EA4B71'/%3E%3Ctext x='12' y='16' text-anchor='middle' fill='white' font-size='10' font-family='monospace' font-weight='bold'%3En8%3C/text%3E%3C/svg%3E";

const SHOPIFY_SVG_DATA =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='6' fill='%2315803D'/%3E%3Ctext x='12' y='16' text-anchor='middle' fill='white' font-size='11' font-family='sans-serif' font-weight='bold'%3ES%3C/text%3E%3C/svg%3E";

const HUBSPOT_SVG_DATA =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='6' fill='%23FF7A59'/%3E%3Ctext x='12' y='16' text-anchor='middle' fill='white' font-size='11' font-family='sans-serif' font-weight='bold'%3EH%3C/text%3E%3C/svg%3E";

const WORKFLOW_STACK_APPS: WorkflowApp[] = [
  {
    id: 'n8n',
    name: 'n8n',
    logo: N8N_SVG_DATA,
    actions: [
      { label: 'Webhook Trigger', detail: 'Ingest Shopify or Stripe payloads.', kind: 'trigger', tool: 'n8n' },
      { label: 'node:vm Transform', detail: 'Execute JS transforms in V8 sandbox.', kind: 'integration', tool: 'n8n' },
    ],
  },
  {
    id: 'shopify',
    name: 'Shopify',
    logo: SHOPIFY_SVG_DATA,
    actions: [
      { label: 'Query SKUs & Stock', detail: 'Read live inventory and unit margins.', kind: 'integration', tool: 'Shopify' },
      { label: 'Refund HITL Check', detail: 'Gate claims >= $100 for operator sign-off.', kind: 'review', tool: 'Shopify' },
    ],
  },
  {
    id: 'hubspot',
    name: 'HubSpot',
    logo: HUBSPOT_SVG_DATA,
    actions: [
      { label: 'Upsert B2B Deal', detail: 'Sync wholesale pipeline & contact owner.', kind: 'delivery', tool: 'HubSpot' },
    ],
  },
  {
    id: 'slack',
    name: 'Slack',
    logo: SLACK_SVG_DATA,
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

    const lower = node.name.toLowerCase();
    const logo = lower.includes('shopify')
      ? SHOPIFY_SVG_DATA
      : lower.includes('hubspot')
        ? HUBSPOT_SVG_DATA
        : lower.includes('slack')
          ? SLACK_SVG_DATA
          : N8N_SVG_DATA;

    return {
      id: node.id,
      type: 'blueprint' as const,
      position: { x: 24 + index * 245, y: index % 2 === 0 ? 45 : 135 },
      data: {
        label: node.name,
        detail: `${node.type.replace('n8n-nodes-base.', '')} · Verified SHA-256 node`,
        kind,
        tool: workflow.category,
        logo,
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
      <div className="space-y-6 pb-8">
        {/* Exact OG Workflows Header */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary-lm dark:text-primary">
              Automation
            </p>
            <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-text-lm dark:text-text sm:text-4xl">
              Workflows
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted-lm dark:text-text-muted">
              Browse templates with clear integration badges, edit interactive ReactFlow node graphs, run verified server node:vm executions, and inspect signed HMAC history.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light p-1 shadow-xs">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-bg-lm dark:bg-bg text-text-lm dark:text-text shadow-xs'
                    : 'text-text-muted-lm dark:text-text-muted'
                }`}
              >
                <List className="h-4 w-4" />
                <span>Table</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-bg-lm dark:bg-bg text-text-lm dark:text-text shadow-xs'
                    : 'text-text-muted-lm dark:text-text-muted'
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
                <span>Grid</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light px-3.5 text-xs font-semibold text-text-lm dark:text-text hover:border-[#0056D2] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Create Workflow</span>
            </button>

            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-[4px] border-2 border-border dark:border-highlight-lm bg-[linear-gradient(180deg,var(--color-bg)_0%,var(--color-bg-dark)_100%)] px-4 text-xs font-medium text-text shadow-md hover:opacity-90 dark:bg-[linear-gradient(180deg,var(--color-bg-light-lm)_0%,var(--color-bg-dark-lm)_100%)] dark:text-text-lm cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              <span>Import Workflow</span>
            </button>
          </div>
        </div>

        {/* Search & Category Filter */}
        <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-3.5 flex flex-wrap items-center gap-3 shadow-xs">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-text-muted-lm dark:text-text-muted absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by workflow name, description, or app integration..."
              className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light pl-9 pr-3 py-2 text-xs text-text-lm dark:text-text focus:outline-none focus:border-[#0056D2]"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs text-text-lm dark:text-text cursor-pointer"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === 'all' ? 'All categories' : c}
              </option>
            ))}
          </select>
        </div>

        {/* OG Grid / Table Template List */}
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleWorkflows.map((wf) => {
              const selected = wf.id === selectedWorkflow?.id;
              return (
                <div
                  key={wf.id}
                  onClick={() => setSelectedId(wf.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setSelectedId(wf.id);
                  }}
                  className={`rounded-xl border-2 p-5 transition-all flex flex-col justify-between gap-4 cursor-pointer bg-bg-light-lm dark:bg-bg ${
                    selected
                      ? 'border-[#0056D2] shadow-md shadow-[#0056D2]/10'
                      : 'border-border-lm/70 dark:border-border hover:border-[#0056D2]/50'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-2 py-0.5 text-[11px] font-semibold text-primary-lm dark:text-primary">
                        {wf.category}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md border border-border-lm dark:border-border px-2 py-0.5 text-[11px] font-mono font-semibold text-text-lm dark:text-text">
                        <Zap className="h-3 w-3 text-amber-500" />
                        {wf.triggerType}
                      </span>
                    </div>

                    <h2 className="text-base font-bold text-text-lm dark:text-text line-clamp-1">
                      {wf.name}
                    </h2>

                    <div className="relative h-16 overflow-hidden text-xs leading-relaxed text-text-muted-lm dark:text-text-muted">
                      <p>{wf.description}</p>
                    </div>

                    {/* OG Integration Icon Chips (Cap 5) */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {wf.nodes.slice(0, 5).map((n) => (
                        <ToolBrandIcon key={n.id} toolName={n.name} size={26} />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-border-lm/60 dark:border-border text-[11px] font-mono text-text-muted-lm dark:text-text-muted">
                    <span>
                      {wf.nodes.length} nodes · {wf.runCount} runs
                    </span>
                    <span
                      className={
                        wf.active
                          ? 'text-success-lm dark:text-success font-semibold'
                          : 'text-text-muted-lm dark:text-text-muted'
                      }
                    >
                      {wf.active ? 'ACTIVE' : 'PAUSED'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light text-left font-mono text-[11px] text-text-muted-lm dark:text-text-muted">
                  <th className="py-3 px-4">Workflow</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Webhook</th>
                  <th className="py-3 px-4">Runs</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-lm/50 dark:divide-border">
                {visibleWorkflows.map((wf) => (
                  <tr
                    key={wf.id}
                    onClick={() => setSelectedId(wf.id)}
                    className="hover:bg-bg-lm/60 dark:hover:bg-bg-light/50 cursor-pointer"
                  >
                    <td className="py-3 px-4 font-semibold text-text-lm dark:text-text">{wf.name}</td>
                    <td className="py-3 px-4 text-text-muted-lm dark:text-text-muted">{wf.category}</td>
                    <td className="py-3 px-4 font-mono text-primary-lm dark:text-primary">{wf.webhookPath}</td>
                    <td className="py-3 px-4 font-mono">{wf.runCount}</td>
                    <td className="py-3 px-4 font-mono font-semibold text-success-lm dark:text-success">
                      {wf.active ? 'ACTIVE' : 'PAUSED'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Interactive Node Blueprint Canvas + Live Webhook Test Runner */}
        {selectedWorkflow && (
          <section className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-bold text-text-lm dark:text-text">
                    {selectedWorkflow.name}
                  </h3>
                  <span className="px-2 py-0.5 rounded bg-bg-lm dark:bg-bg-light border border-border-lm dark:border-border text-[11px] font-mono text-primary-lm dark:text-primary">
                    {selectedWorkflow.webhookPath}
                  </span>
                </div>
                <p className="text-xs text-text-muted-lm dark:text-text-muted mt-0.5">
                  {selectedWorkflow.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleWorkflowActive(selectedWorkflow.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border cursor-pointer ${
                    selectedWorkflow.active
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-bg-lm dark:bg-bg-light border-border-lm dark:border-border text-text-muted-lm dark:text-text-muted'
                  }`}
                >
                  Active: {selectedWorkflow.active ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleWorkflowMcp(selectedWorkflow.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border cursor-pointer ${
                    selectedWorkflow.mcpExposed
                      ? 'bg-[#0056D2] border-transparent text-white'
                      : 'bg-bg-lm dark:bg-bg-light border-border-lm dark:border-border text-text-muted-lm dark:text-text-muted'
                  }`}
                >
                  {selectedWorkflow.mcpExposed ? 'MCP Exposed' : 'Internal Only'}
                </button>
                <div className="flex items-center gap-1 rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-2.5 py-1.5">
                  <span className="text-[11px] font-mono text-text-muted-lm dark:text-text-muted">$</span>
                  <input
                    type="number"
                    aria-label="Test Payload USD"
                    value={testAmountUsd}
                    onChange={(e) => setTestAmountUsd(e.target.value)}
                    className="w-14 bg-transparent text-xs font-mono text-text-lm dark:text-text focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={runningId === selectedWorkflow.id}
                  onClick={handleExecuteTest}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0056D2] hover:bg-[#0044A8] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>
                    {runningId === selectedWorkflow.id ? 'Executing...' : 'Execute Test Webhook'}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="Delete Workflow"
                  onClick={() => deleteWorkflow(selectedWorkflow.id)}
                  className="p-2 rounded-lg border border-border-lm dark:border-border text-text-muted-lm dark:text-text-muted hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <WorkflowBlueprint
              key={`${selectedWorkflow.id}-${selectedWorkflow.active}-${lastExecution?.id ?? 'init'}`}
              title={`${selectedWorkflow.name} — Interactive Node Blueprint`}
              subtitle="Drag nodes, wire integrations, or inspect live SHA-256 node:vm proofs"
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

        {/* Execution History */}
        <section className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary-lm dark:text-primary" />
              <h3 className="text-sm font-bold text-text-lm dark:text-text">
                Execution History ({snapshot.executions.length})
              </h3>
            </div>
            <span className="text-[11px] font-mono text-success-lm dark:text-success">
              SIGNED HMAC RECEIPTS · VERIFIED NODE TRACES
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border-lm dark:border-border text-left font-mono text-[11px] text-text-muted-lm dark:text-text-muted">
                  <th className="py-2 pr-4">Workflow</th>
                  <th className="py-2 pr-4">Trigger</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Duration</th>
                  <th className="py-2 pr-4">HMAC Digest</th>
                  <th className="py-2">Executed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-lm/50 dark:divide-border">
                {snapshot.executions.map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-2.5 pr-4 font-semibold text-text-lm dark:text-text">
                      {ex.workflowName}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-text-muted-lm dark:text-text-muted">
                      {ex.triggerSource}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase ${
                          ex.status === 'success'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {ex.status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono">{ex.durationMs}ms</td>
                    <td className="py-2.5 pr-4 font-mono text-text-muted-lm dark:text-text-muted">
                      {ex.hmacDigest.slice(0, 16)}…
                    </td>
                    <td className="py-2.5 font-mono text-text-muted-lm dark:text-text-muted">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-xl bg-bg-light-lm dark:bg-bg border border-border-lm dark:border-border p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Import n8n Workflow JSON</h3>
              <button type="button" onClick={() => setImportOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleImport} className="space-y-3">
              <textarea
                rows={9}
                value={importJson}
                onChange={(e) => setImportJson(e.target.value)}
                className="w-full rounded-xl border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light p-3 font-mono text-xs"
              />
              {importError && <p className="text-xs text-rose-500 font-semibold">{importError}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-border-lm dark:border-border text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0056D2] text-white text-xs font-semibold cursor-pointer"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl bg-bg-light-lm dark:bg-bg border border-border-lm dark:border-border p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Create Workflow</h3>
              <button type="button" onClick={() => setCreateOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Workflow Name</label>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Stripe Chargeback -> HITL Alert"
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <input
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Validates disputes and notifies Slack"
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Trigger Type</label>
                <select
                  value={newTrigger}
                  onChange={(e) => setNewTrigger(e.target.value as WorkflowItem['triggerType'])}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs"
                >
                  <option value="webhook">Webhook</option>
                  <option value="schedule">Schedule</option>
                  <option value="event">Event</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Comma-Separated Nodes</label>
                <input
                  value={newSteps}
                  onChange={(e) => setNewSteps(e.target.value)}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-border-lm dark:border-border text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0056D2] text-white text-xs font-semibold cursor-pointer"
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
