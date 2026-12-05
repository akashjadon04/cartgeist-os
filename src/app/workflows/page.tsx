'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FileJson,
  GitBranch,
  KeyRound,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { parseN8nWorkflowJson, SAMPLE_N8N_IMPORT_JSON } from '@/lib/n8n';
import type { WorkflowItem } from '@/lib/types';
import { formatRelativeTime } from '@/lib/workspace-store';

function WorkflowNodeGraphSvg({ workflow }: { workflow: WorkflowItem }) {
  const nodes = workflow.nodes;
  const nodeWidth = 176;
  const nodeHeight = 58;
  const spacingX = 220;
  const startX = 28;
  const centerY = 70;
  const svgWidth = Math.max(760, startX * 2 + nodes.length * spacingX - 40);

  return (
    <div className="overflow-x-auto rounded-xl border border-[#E6E2D8] bg-[#F8F7F4] p-3">
      <svg
        viewBox={`0 0 ${svgWidth} 190`}
        className="w-full min-w-[660px] h-44"
        role="img"
        aria-label={`${workflow.name} n8n node graph`}
      >
        <defs>
          <pattern id="wfGrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="1" fill="#D1CBC0" />
          </pattern>
        </defs>
        <rect width={svgWidth} height="190" rx="10" fill="url(#wfGrid)" />

        {/* Edges */}
        {nodes.slice(0, -1).map((node, i) => {
          const x1 = startX + i * spacingX + nodeWidth;
          const x2 = startX + (i + 1) * spacingX;
          const y = centerY + nodeHeight / 2;
          return (
            <g key={`${node.id}-edge`}>
              <line
                x1={x1}
                y1={y}
                x2={x2}
                y2={y}
                stroke="#059669"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
              <polygon points={`${x2 - 6},${y - 4} ${x2},${y} ${x2 - 6},${y + 4}`} fill="#059669" />
            </g>
          );
        })}

        {/* Nodes */}
        {nodes.map((node, i) => {
          const x = startX + i * spacingX;
          const isFirst = i === 0;
          return (
            <g key={node.id} transform={`translate(${x}, ${centerY})`}>
              <rect
                width={nodeWidth}
                height={nodeHeight}
                rx="10"
                fill="#FFFFFF"
                stroke={isFirst ? '#059669' : '#141413'}
                strokeWidth={isFirst ? '2' : '1.4'}
              />
              <text
                x="12"
                y="23"
                fontSize="11.5"
                fontWeight="700"
                fill="#141413"
                fontFamily="ui-sans-serif, system-ui, sans-serif"
              >
                {node.name.length > 22 ? `${node.name.slice(0, 20)}…` : node.name}
              </text>
              <text
                x="12"
                y="42"
                fontSize="9.5"
                fill="#5C5A54"
                fontFamily="ui-monospace, SFMono-Regular, monospace"
              >
                {node.type.replace('n8n-nodes-base.', '')}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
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
        position: [40 + idx * 220, 110] as [number, number],
      })
    );
    const edges = nodes.slice(0, -1).map((n, idx) => ({ from: n.name, to: nodes[idx + 1].name }));
    const slug = newName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom';
    const created = addWorkflow({
      name: newName.trim(),
      description: newDesc.trim() || `Custom ${nodes.length}-step n8n automation.`,
      active: true,
      mcpExposed: true,
      triggerType: newTrigger,
      webhookPath: `/webhook/${slug}`,
      category: 'Custom Flow',
      nodes,
      edges,
    });
    setNewName('');
    setNewDesc('');
    setCreateOpen(false);
    setSelectedId(created.id);
  };

  const handleExecuteTest = async (wf: WorkflowItem) => {
    setRunningId(wf.id);
    try {
      const numericAmount = Number(testAmountUsd) || 0;
      await executeWorkflowTest(wf.id, {
        orderId: '#CG-4902',
        refundUsd: numericAmount,
        source: 'CartGeist Workflows Runner',
      });
    } finally {
      setRunningId(null);
    }
  };

  return (
    <AppShell
      title="n8n Workflows & Webhooks"
      subtitle="Import n8n JSON graphs, expose flows as MCP tools, and test webhook executions with HMAC receipts."
      actions={
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/secrets"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E2D8] bg-white text-xs font-semibold text-[#141413] hover:border-[#059669]"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#059669]" />
            <span>Link n8n Account</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setImportError(null);
              setImportOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E2D8] bg-white text-xs font-semibold text-[#141413] hover:border-[#059669]"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Workflow</span>
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141413] text-white text-xs font-semibold hover:bg-[#292926]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Workflow</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Workflow Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {snapshot.workflows.map((wf) => {
            const selected = selectedWorkflow?.id === wf.id;
            return (
              <div
                key={wf.id}
                onClick={() => setSelectedId(wf.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setSelectedId(wf.id);
                }}
                className={`cursor-pointer rounded-2xl border p-4 bg-white transition-all flex flex-col justify-between gap-3 ${
                  selected ? 'border-[#059669] shadow-sm' : 'border-[#E6E2D8] hover:border-[#141413]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-[#F8F7F4] border border-[#E6E2D8] text-[10px] font-mono text-[#5C5A54]">
                      {wf.triggerType.toUpperCase()}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ${
                        wf.active
                          ? 'bg-[#ECFDF5] text-[#059669]'
                          : 'bg-[#F2EFE8] text-[#847F75]'
                      }`}
                    >
                      {wf.active ? 'ACTIVE' : 'PAUSED'}
                    </span>
                  </div>
                  <h2 className="text-sm font-bold text-[#141413] leading-snug">{wf.name}</h2>
                  <p className="text-xs text-[#5C5A54] line-clamp-2">{wf.description}</p>
                </div>

                <div className="pt-2 border-t border-[#E6E2D8] flex items-center justify-between text-[11px] font-mono text-[#847F75]">
                  <span>{wf.nodes.length} nodes · {wf.runCount} runs</span>
                  <span>{formatRelativeTime(wf.lastRunAt)}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Workflow Interactive Node Graph & Controls */}
        {selectedWorkflow && (
          <section className="rounded-2xl border border-[#E6E2D8] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <GitBranch className="w-4 h-4 text-[#059669]" />
                  <h3 className="text-base font-bold text-[#141413]">{selectedWorkflow.name}</h3>
                  <code className="px-2 py-0.5 rounded bg-[#F2EFE8] text-[11px] font-mono text-[#141413]">
                    {selectedWorkflow.webhookPath}
                  </code>
                </div>
                <p className="text-xs text-[#5C5A54] mt-1">{selectedWorkflow.description}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleWorkflowActive(selectedWorkflow.id)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                    selectedWorkflow.active
                      ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]'
                      : 'border-[#E6E2D8] bg-[#F8F7F4] text-[#5C5A54]'
                  }`}
                >
                  {selectedWorkflow.active ? 'Active: ON' : 'Active: OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleWorkflowMcp(selectedWorkflow.id)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                    selectedWorkflow.mcpExposed
                      ? 'border-[#141413] bg-[#141413] text-white'
                      : 'border-[#E6E2D8] bg-white text-[#5C5A54]'
                  }`}
                >
                  {selectedWorkflow.mcpExposed ? 'MCP Exposed' : 'MCP Hidden'}
                </button>
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-2 py-1">
                  <span className="text-[11px] font-mono text-[#5C5A54]">$</span>
                  <input
                    type="number"
                    aria-label="Test Payload USD"
                    value={testAmountUsd}
                    onChange={(e) => setTestAmountUsd(e.target.value)}
                    className="w-16 bg-transparent text-xs font-mono text-[#141413] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={runningId === selectedWorkflow.id}
                  onClick={() => void handleExecuteTest(selectedWorkflow)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>
                    {runningId === selectedWorkflow.id ? 'Executing...' : 'Execute Test Webhook'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const remaining = snapshot.workflows.filter((w) => w.id !== selectedWorkflow.id);
                    deleteWorkflow(selectedWorkflow.id);
                    if (remaining[0]) setSelectedId(remaining[0].id);
                  }}
                  className="p-2 rounded-lg border border-[#E6E2D8] text-[#C2410C] hover:bg-[#FEF2F2]"
                  title="Delete Workflow"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <WorkflowNodeGraphSvg workflow={selectedWorkflow} />
          </section>
        )}

        {/* Live Execution History Table */}
        <section className="rounded-2xl border border-[#E6E2D8] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#141413]">
              Execution History ({snapshot.executions.length})
            </h3>
            <span className="text-[11px] font-mono text-[#847F75]">SIGNED HMAC RECEIPTS</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E6E2D8] text-[11px] font-mono uppercase text-[#847F75]">
                  <th className="py-2.5 pr-4">Workflow</th>
                  <th className="py-2.5 pr-4">Trigger</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Duration</th>
                  <th className="py-2.5 pr-4">HMAC Digest</th>
                  <th className="py-2.5 text-right">Executed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E2D8]">
                {snapshot.executions.map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-3 pr-4 font-semibold text-[#141413]">{ex.workflowName}</td>
                    <td className="py-3 pr-4 font-mono text-[#5C5A54]">{ex.triggerSource}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase ${
                          ex.status === 'success'
                            ? 'bg-[#ECFDF5] text-[#059669]'
                            : ex.status === 'blocked'
                              ? 'bg-[#FEF3C7] text-[#B45309]'
                              : 'bg-[#FEF2F2] text-[#C2410C]'
                        }`}
                      >
                        {ex.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-mono text-[#5C5A54]">{ex.durationMs}ms</td>
                    <td className="py-3 pr-4 font-mono text-[#847F75]">
                      {ex.hmacDigest.slice(0, 16)}…
                    </td>
                    <td className="py-3 text-right font-mono text-[#847F75]">
                      {formatRelativeTime(ex.executedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Import n8n Workflow Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#141413]/45 backdrop-blur-[2px]"
            onClick={() => setImportOpen(false)}
          />
          <div className="relative z-10 w-full max-w-2xl rounded-2xl bg-white border border-[#E6E2D8] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileJson className="w-4 h-4 text-[#059669]" />
                <h3 className="text-base font-bold text-[#141413]">Import n8n Workflow JSON</h3>
              </div>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="p-1 rounded-md text-[#5C5A54]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleImport} className="space-y-3">
              <textarea
                rows={12}
                value={importJson}
                onChange={(e) => setImportJson(e.target.value)}
                className="w-full rounded-xl border border-[#E6E2D8] bg-[#F8F7F4] p-3 font-mono text-xs text-[#141413] focus:bg-white focus:outline-none focus:border-[#059669]"
              />
              {importError && (
                <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#C2410C]">
                  {importError}
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setImportJson(SAMPLE_N8N_IMPORT_JSON)}
                  className="text-xs font-semibold text-[#059669] hover:underline"
                >
                  Load VIP Cart Recovery Preset
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setImportOpen(false)}
                    className="px-3.5 py-2 rounded-lg border border-[#E6E2D8] text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857]"
                  >
                    Parse &amp; Save Workflow
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Workflow Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#141413]/45 backdrop-blur-[2px]"
            onClick={() => setCreateOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white border border-[#E6E2D8] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#141413]">Create Custom n8n Workflow</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 rounded-md text-[#5C5A54]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Workflow Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Low Inventory PO Generator"
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:bg-white focus:outline-none focus:border-[#059669]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Checks Shopify stock levels and drafts supplier purchase orders."
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:bg-white focus:outline-none focus:border-[#059669]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Trigger Mode</label>
                <select
                  value={newTrigger}
                  onChange={(e) => setNewTrigger(e.target.value as WorkflowItem['triggerType'])}
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm"
                >
                  <option value="webhook">Webhook</option>
                  <option value="schedule">Schedule (Cron)</option>
                  <option value="event">Event Bus</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Pipeline Nodes (comma-separated)
                </label>
                <input
                  type="text"
                  value={newSteps}
                  onChange={(e) => setNewSteps(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:bg-white focus:outline-none focus:border-[#059669]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[#E6E2D8] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#141413] text-white text-xs font-semibold"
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
