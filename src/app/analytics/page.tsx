'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Clock3,
  Cpu,
  Maximize2,
  RotateCcw,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { formatRelativeTime } from '@/lib/workspace-store';

interface DailySeriesPoint {
  label: string;
  agentRuns: number;
  avgMs: number;
}

const DAILY_SERIES_7D: DailySeriesPoint[] = [
  { label: 'Mon', agentRuns: 48, avgMs: 112 },
  { label: 'Tue', agentRuns: 64, avgMs: 98 },
  { label: 'Wed', agentRuns: 58, avgMs: 105 },
  { label: 'Thu', agentRuns: 81, avgMs: 92 },
  { label: 'Fri', agentRuns: 94, avgMs: 88 },
  { label: 'Sat', agentRuns: 72, avgMs: 96 },
  { label: 'Sun', agentRuns: 89, avgMs: 84 },
];

export default function AnalyticsPage() {
  const { snapshot, activeOrg, setActiveOrgId } = useWorkspace();
  const [range, setRange] = useState<'7d' | '14d' | '30d'>('7d');
  const [inspectChart, setInspectChart] = useState<'runs' | null>(null);

  const series = useMemo(() => {
    if (range === '7d') return DAILY_SERIES_7D;
    if (range === '14d') {
      return [
        ...DAILY_SERIES_7D.map((d) => ({
          ...d,
          label: `W1-${d.label}`,
          agentRuns: Math.round(d.agentRuns * 0.85),
        })),
        ...DAILY_SERIES_7D.map((d) => ({ ...d, label: `W2-${d.label}` })),
      ];
    }
    return [
      ...DAILY_SERIES_7D.map((d) => ({
        ...d,
        label: `M1-${d.label}`,
        agentRuns: Math.round(d.agentRuns * 0.78),
      })),
      ...DAILY_SERIES_7D.map((d) => ({
        ...d,
        label: `M2-${d.label}`,
        agentRuns: Math.round(d.agentRuns * 0.94),
      })),
      ...DAILY_SERIES_7D.map((d) => ({ ...d, label: `M3-${d.label}` })),
    ];
  }, [range]);

  const maxRuns = Math.max(...series.map((s) => s.agentRuns), 1);

  const totalCalls = useMemo(() => {
    const baseCalls = snapshot.agents.reduce((sum, ag) => sum + ag.metrics.calls, 0);
    const liveRuns = snapshot.executions.length;
    return baseCalls + liveRuns;
  }, [snapshot.agents, snapshot.executions.length]);

  const avgDurationMs = useMemo(() => {
    if (snapshot.executions.length > 0) {
      const sum = snapshot.executions.reduce((acc, ex) => acc + ex.durationMs, 0);
      return Math.round(sum / snapshot.executions.length);
    }
    const avgAgent =
      snapshot.agents.reduce((acc, ag) => acc + ag.metrics.avgLatencyMs, 0) /
      Math.max(snapshot.agents.length, 1);
    return Math.round(avgAgent);
  }, [snapshot.executions, snapshot.agents]);

  const totalRuntimeSec = useMemo(() => {
    const msSum = snapshot.executions.reduce((acc, ex) => acc + ex.durationMs, 0);
    return ((totalCalls * avgDurationMs + msSum) / 1000).toFixed(1);
  }, [snapshot.executions, totalCalls, avgDurationMs]);

  const creditPct = Math.min(
    100,
    Math.round((activeOrg.usedCredits / Math.max(activeOrg.totalCredits, 1)) * 100)
  );

  return (
    <AppShell
      title="Analytics"
      subtitle="INSIGHTS · Monitor agent execution throughput, average runtime, and signed webhook runs."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] p-0.5">
            {(['7d', '14d', '30d'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors cursor-pointer ${
                  range === r
                    ? 'bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)]'
                    : 'text-[var(--cg-secondary)] hover:text-[var(--cg-ink)]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setRange('7d')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] text-xs font-medium text-[var(--cg-secondary)] hover:text-[var(--cg-ink)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Org Scope Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <select
              aria-label="Analytics Scope Organization"
              value={activeOrg.id}
              onChange={(e) => setActiveOrgId(e.target.value)}
              className="rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3 py-2 text-xs font-medium text-[var(--cg-ink)] focus:outline-none focus:border-emerald-500 min-w-[200px]"
            >
              {snapshot.organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
            <span className="text-xs text-[var(--cg-muted)]">
              Quota used: {activeOrg.usedCredits.toLocaleString()} /{' '}
              {activeOrg.totalCredits.toLocaleString()} ({creditPct}%)
            </span>
          </div>
        </div>

        {/* Top 3 PulseOps-Style KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[var(--cg-secondary)]">
              <span>Agent runs</span>
              <Cpu className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-3xl font-semibold tracking-tight text-[var(--cg-ink)]">
              {totalCalls.toLocaleString()}
            </div>
            <div className="text-[11px] font-mono text-[var(--cg-muted)]">
              {snapshot.agents.filter((a) => a.status === 'active').length} active specialists · {range} window
            </div>
          </div>

          <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[var(--cg-secondary)]">
              <span>Total run time</span>
              <Activity className="w-4 h-4 text-sky-400" />
            </div>
            <div className="text-3xl font-semibold tracking-tight text-[var(--cg-ink)]">
              {totalRuntimeSec}s
            </div>
            <div className="text-[11px] font-mono text-[var(--cg-muted)]">
              Cumulative server + V8 sandbox execution time
            </div>
          </div>

          <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[var(--cg-secondary)]">
              <span>Avg. run duration</span>
              <Clock3 className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-3xl font-semibold tracking-tight text-[var(--cg-ink)]">
              {avgDurationMs}ms
            </div>
            <div className="text-[11px] font-mono text-[var(--cg-muted)]">
              Measured via performance.now() across {snapshot.executions.length} runs
            </div>
          </div>
        </div>

        {/* Pure SVG Responsive Charts */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[var(--cg-ink)]">
                  Agent &amp; Tool Throughput
                </h2>
                <p className="text-xs text-[var(--cg-secondary)]">
                  Execution volume trend ({range})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectChart('runs')}
                className="rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] p-1.5 text-[var(--cg-secondary)] hover:text-[var(--cg-ink)] cursor-pointer"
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
                      fill="#10b981"
                      fillOpacity="0.88"
                    />
                    <text
                      x={x + barW / 2}
                      y={y - 6}
                      textAnchor="middle"
                      fontSize="10"
                      fontFamily="monospace"
                      fill="#a1a1aa"
                    >
                      {pt.agentRuns}
                    </text>
                    <text
                      x={x + barW / 2}
                      y={198}
                      textAnchor="middle"
                      fontSize="10"
                      fontFamily="sans-serif"
                      fill="#71717a"
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[var(--cg-ink)]">
                  Top Agents by Execution Volume
                </h2>
                <p className="text-xs text-[var(--cg-secondary)]">
                  Sorted across {snapshot.agents.length} domain specialists
                </p>
              </div>
              <BarChart3 className="w-4 h-4 text-emerald-400" />
            </div>

            <div className="space-y-3">
              {[...snapshot.agents]
                .sort((a, b) => b.metrics.calls - a.metrics.calls)
                .slice(0, 6)
                .map((agent) => {
                  const topCalls = Math.max(...snapshot.agents.map((a) => a.metrics.calls), 1);
                  const pct = Math.round((agent.metrics.calls / topCalls) * 100);
                  return (
                    <div key={agent.id} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[var(--cg-ink)]">{agent.name}</span>
                        <span className="font-mono text-[var(--cg-secondary)]">
                          {agent.metrics.calls} calls · {agent.metrics.avgLatencyMs}ms
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--cg-elevated)] overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Execution Log Table */}
        <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[var(--cg-ink)]">
            Recent Automation &amp; Webhook Executions
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--cg-border)] font-mono text-[11px] uppercase text-[var(--cg-muted)]">
                  <th className="py-2.5 pr-4">Workflow</th>
                  <th className="py-2.5 pr-4">Trigger Source</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Latency</th>
                  <th className="py-2.5 pr-4">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cg-border)]">
                {snapshot.executions.slice(0, 10).map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-3 pr-4 font-medium text-[var(--cg-ink)]">
                      {ex.workflowName}
                    </td>
                    <td className="py-3 pr-4 font-mono text-[var(--cg-secondary)]">
                      {ex.triggerSource}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10.5px] font-semibold uppercase ${
                          ex.status === 'success'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {ex.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-mono text-[var(--cg-ink)]">{ex.durationMs}ms</td>
                    <td className="py-3 pr-4 text-[var(--cg-secondary)]">
                      {formatRelativeTime(ex.executedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Chart Zoom Modal */}
      {inspectChart && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[var(--cg-ink)]">
                Agent Throughput Fullscreen ({range})
              </h3>
              <button
                type="button"
                onClick={() => setInspectChart(null)}
                className="rounded-lg p-1.5 text-[var(--cg-secondary)] hover:bg-[var(--cg-elevated)] cursor-pointer"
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
                    <rect x={x} y={y} width={barW} height={barH} rx={5} fill="#10b981" />
                    <text
                      x={x + barW / 2}
                      y={y - 6}
                      textAnchor="middle"
                      fontSize="11"
                      fontFamily="monospace"
                      fill="#fafafa"
                    >
                      {pt.agentRuns}
                    </text>
                    <text x={x + barW / 2} y={216} textAnchor="middle" fontSize="10" fill="#a1a1aa">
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
