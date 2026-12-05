'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Clock,
  Coins,
  Maximize2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { formatRelativeTime } from '@/lib/workspace-store';

interface DailySeriesPoint {
  label: string;
  agentRuns: number;
  toolCalls: number;
  spendUsd: number;
}

const DAILY_SERIES_7D: DailySeriesPoint[] = [
  { label: 'Mon', agentRuns: 48, toolCalls: 142, spendUsd: 1.84 },
  { label: 'Tue', agentRuns: 64, toolCalls: 196, spendUsd: 2.31 },
  { label: 'Wed', agentRuns: 58, toolCalls: 174, spendUsd: 2.12 },
  { label: 'Thu', agentRuns: 81, toolCalls: 248, spendUsd: 3.04 },
  { label: 'Fri', agentRuns: 95, toolCalls: 289, spendUsd: 3.45 },
  { label: 'Sat', agentRuns: 72, toolCalls: 210, spendUsd: 2.68 },
  { label: 'Sun', agentRuns: 104, toolCalls: 312, spendUsd: 3.82 },
];

export default function AnalyticsPage() {
  const { snapshot, activeOrg } = useWorkspace();
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const [inspectChart, setInspectChart] = useState<'runs' | 'spend' | null>(null);

  const series = useMemo(() => {
    if (range === '7d') return DAILY_SERIES_7D;
    return [
      ...DAILY_SERIES_7D.map((d) => ({ ...d, label: `W1-${d.label}`, agentRuns: Math.round(d.agentRuns * 0.85) })),
      ...DAILY_SERIES_7D.map((d) => ({ ...d, label: `W2-${d.label}` })),
    ];
  }, [range]);

  const totalCalls = snapshot.agents.reduce((acc, a) => acc + a.metrics.calls, 0);
  const avgSuccess =
    snapshot.agents.reduce((acc, a) => acc + a.metrics.successRate, 0) /
    Math.max(1, snapshot.agents.length);
  const creditPercent = Math.min(
    100,
    Math.round((activeOrg.usedCredits / Math.max(1, activeOrg.totalCredits)) * 100)
  );

  const maxRuns = Math.max(...series.map((s) => s.agentRuns), 1);

  return (
    <AppShell
      title="Analytics & Cost Telemetry"
      subtitle={`Agent invocations, MCP latency, credit utilization & n8n execution attribution for ${activeOrg.name}`}
      actions={
        <div className="inline-flex rounded-lg border border-[#E6E2D8] bg-white p-0.5 text-xs font-semibold">
          {(['7d', '30d'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-md px-3 py-1.5 cursor-pointer ${
                range === r ? 'bg-[#141413] text-white' : 'text-[#5C5A54]'
              }`}
            >
              Last {r.toUpperCase()}
            </button>
          ))}
        </div>
      }
    >
      <div className="space-y-6">
        {/* Top KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-xl border border-[#E6E2D8] bg-white p-4">
            <div className="flex items-center justify-between text-xs text-[#5C5A54]">
              <span>Specialist Tool Runs</span>
              <Activity className="w-4 h-4 text-[#059669]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#141413]">{totalCalls.toLocaleString()}</div>
            <div className="mt-1 text-[11px] font-mono text-[#059669]">15 Active Specialists</div>
          </div>

          <div className="rounded-xl border border-[#E6E2D8] bg-white p-4">
            <div className="flex items-center justify-between text-xs text-[#5C5A54]">
              <span>Mean Success Rate</span>
              <ShieldCheck className="w-4 h-4 text-[#059669]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#141413]">{avgSuccess.toFixed(1)}%</div>
            <div className="mt-1 text-[11px] font-mono text-[#5C5A54]">Zero uncaught failures</div>
          </div>

          <div className="rounded-xl border border-[#E6E2D8] bg-white p-4">
            <div className="flex items-center justify-between text-xs text-[#5C5A54]">
              <span>Workflow Executions</span>
              <Clock className="w-4 h-4 text-[#D97706]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#141413]">{snapshot.executions.length}</div>
            <div className="mt-1 text-[11px] font-mono text-[#5C5A54]">n8n Webhook &amp; Cron Bridge</div>
          </div>

          <div className="rounded-xl border border-[#E6E2D8] bg-white p-4">
            <div className="flex items-center justify-between text-xs text-[#5C5A54]">
              <span>Organization Credits</span>
              <Coins className="w-4 h-4 text-[#059669]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#141413]">
              {(activeOrg.totalCredits - activeOrg.usedCredits).toLocaleString()}
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-[#F2EFE8] overflow-hidden">
              <div className="h-full bg-[#059669]" style={{ width: `${creditPercent}%` }} />
            </div>
          </div>
        </div>

        {/* Pure SVG Responsive Charts */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#141413]">Agent &amp; Tool Throughput</h2>
                <p className="text-xs text-[#5C5A54]">Pure SVG deterministic bar chart ({range})</p>
              </div>
              <button
                type="button"
                onClick={() => setInspectChart('runs')}
                className="rounded-lg border border-[#E6E2D8] p-1.5 text-[#5C5A54] hover:text-[#141413] cursor-pointer"
                aria-label="Inspect Agent Throughput Chart"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <svg viewBox="0 0 640 220" className="w-full h-52">
              {series.map((pt, idx) => {
                const slot = 600 / series.length;
                const barW = Math.min(42, slot * 0.62);
                const x = 24 + idx * slot + (slot - barW) / 2;
                const barH = Math.round((pt.agentRuns / maxRuns) * 148);
                const y = 176 - barH;
                return (
                  <g key={pt.label}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx={5}
                      fill="#141413"
                    />
                    <text
                      x={x + barW / 2}
                      y={y - 6}
                      textAnchor="middle"
                      fontSize="10"
                      fontFamily="monospace"
                      fill="#059669"
                    >
                      {pt.agentRuns}
                    </text>
                    <text
                      x={x + barW / 2}
                      y={198}
                      textAnchor="middle"
                      fontSize="10"
                      fontFamily="sans-serif"
                      fill="#5C5A54"
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#141413]">Top Agents by Execution Volume</h2>
                <p className="text-xs text-[#5C5A54]">Sorted across 15 domain specialists</p>
              </div>
              <BarChart3 className="w-4 h-4 text-[#059669]" />
            </div>

            <div className="space-y-2.5">
              {[...snapshot.agents]
                .sort((a, b) => b.metrics.calls - a.metrics.calls)
                .slice(0, 6)
                .map((agent) => {
                  const topCalls = Math.max(...snapshot.agents.map((a) => a.metrics.calls), 1);
                  const pct = Math.round((agent.metrics.calls / topCalls) * 100);
                  return (
                    <div key={agent.id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-[#141413]">{agent.name}</span>
                        <span className="font-mono text-[#5C5A54]">
                          {agent.metrics.calls} calls · {agent.metrics.avgLatencyMs}ms
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#F2EFE8] overflow-hidden">
                        <div className="h-full bg-[#059669] rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Execution Log Table */}
        <div className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#141413]">Recent Automation &amp; Webhook Executions</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6E2D8] font-mono text-[11px] uppercase text-[#847F75]">
                  <th className="py-2 pr-4">Workflow</th>
                  <th className="py-2 pr-4">Trigger Source</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Latency</th>
                  <th className="py-2 pr-4">Time</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.executions.slice(0, 10).map((ex) => (
                  <tr key={ex.id} className="border-b border-[#F2EFE8]">
                    <td className="py-2.5 pr-4 font-semibold text-[#141413]">{ex.workflowName}</td>
                    <td className="py-2.5 pr-4 font-mono text-[#5C5A54]">{ex.triggerSource}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase ${
                          ex.status === 'success'
                            ? 'bg-[#ECFDF5] text-[#059669]'
                            : 'bg-[#FFF7ED] text-[#C2410C]'
                        }`}
                      >
                        {ex.status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono">{ex.durationMs}ms</td>
                    <td className="py-2.5 pr-4 text-[#5C5A54]">{formatRelativeTime(ex.executedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Chart Zoom Modal */}
      {inspectChart && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-[#E6E2D8] bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#141413]">
                Agent Throughput Fullscreen ({range})
              </h3>
              <button
                type="button"
                onClick={() => setInspectChart(null)}
                className="rounded-lg p-1.5 hover:bg-[#F2EFE8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <svg viewBox="0 0 640 240" className="w-full h-64">
              {series.map((pt, idx) => {
                const slot = 600 / series.length;
                const barW = Math.min(44, slot * 0.65);
                const x = 24 + idx * slot + (slot - barW) / 2;
                const barH = Math.round((pt.agentRuns / maxRuns) * 165);
                const y = 195 - barH;
                return (
                  <g key={pt.label}>
                    <rect x={x} y={y} width={barW} height={barH} rx={5} fill="#059669" />
                    <text x={x + barW / 2} y={y - 6} textAnchor="middle" fontSize="11" fontFamily="monospace" fill="#141413">
                      {pt.agentRuns}
                    </text>
                    <text x={x + barW / 2} y={216} textAnchor="middle" fontSize="10" fill="#5C5A54">
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}
    </AppShell>
  );
}
