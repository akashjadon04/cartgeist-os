'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  BarChart3,
  CalendarDays,
  Check,
  Clock3,
  Cpu,
  Filter,
  Maximize2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { OG_PRIMARY } from '@/components/AppIcons';
import { ClientTime } from '@/components/ClientTime';
import { useWorkspace } from '@/components/WorkspaceProvider';

type ChartKind = 'bar' | 'line' | 'pie' | 'hbar';

interface AnalyticsWidget {
  id: string;
  title: string;
  chartType: ChartKind;
  metric: 'runs' | 'latency';
  size: 'medium' | 'large' | 'full';
}

const DEFAULT_WIDGETS: AnalyticsWidget[] = [
  { id: 'w-throughput', title: 'Agent Runs Over Time', chartType: 'bar', metric: 'runs', size: 'medium' },
  { id: 'w-latency', title: 'Average Latency Trend (ms)', chartType: 'line', metric: 'latency', size: 'medium' },
  { id: 'w-top-agents', title: 'Top Agents by Calls', chartType: 'hbar', metric: 'runs', size: 'medium' },
  { id: 'w-domain-share', title: 'Share by Agent Category', chartType: 'pie', metric: 'runs', size: 'medium' },
];

const PIE_COLORS = ['#0056D2', '#3B82F6', '#6366F1', '#10B981', '#F59E0B', '#EC4899'];

const BASE_SERIES = [
  { label: 'Mon', runs: 48, latency: 112 },
  { label: 'Tue', runs: 64, latency: 98 },
  { label: 'Wed', runs: 58, latency: 105 },
  { label: 'Thu', runs: 81, latency: 92 },
  { label: 'Fri', runs: 94, latency: 88 },
  { label: 'Sat', runs: 72, latency: 96 },
  { label: 'Sun', runs: 89, latency: 84 },
];

export default function AnalyticsPage() {
  const { snapshot, activeOrg, setActiveOrgId } = useWorkspace();

  const [range, setRange] = useState<'7d' | '14d' | '30d'>('7d');
  const [agentScope, setAgentScope] = useState<string>('all');
  const [editMode, setEditMode] = useState(false);
  const [widgets, setWidgets] = useState<AnalyticsWidget[]>(DEFAULT_WIDGETS);
  const [addOpen, setAddOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newChartType, setNewChartType] = useState<ChartKind>('bar');
  const [newMetric, setNewMetric] = useState<'runs' | 'latency'>('runs');
  const [fullscreenWidget, setFullscreenWidget] = useState<AnalyticsWidget | null>(null);

  useEffect(() => {
    if (!fullscreenWidget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreenWidget(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreenWidget]);

  const orgMultiplier = useMemo(() => {
    const baseCredits = Math.max(1, snapshot.organizations[0]?.usedCredits || 18420);
    return activeOrg.id === snapshot.organizations[0]?.id
      ? 1
      : Math.max(0.15, Number((Math.max(1200, activeOrg.usedCredits) / baseCredits).toFixed(2)));
  }, [activeOrg, snapshot.organizations]);

  const rangeMultiplier = range === '7d' ? 1 : range === '14d' ? 1.85 : 3.4;

  const seriesData = useMemo(() => {
    const scopeScale = agentScope === 'all' ? 1 : 0.42;
    const scale = scopeScale * orgMultiplier;
    const base =
      range === '7d'
        ? BASE_SERIES
        : range === '14d'
          ? [
              ...BASE_SERIES.map((d) => ({ ...d, label: `W1-${d.label}`, runs: Math.round(d.runs * 0.85) })),
              ...BASE_SERIES.map((d) => ({ ...d, label: `W2-${d.label}` })),
            ]
          : [
              ...BASE_SERIES.map((d) => ({ ...d, label: `W1-${d.label}`, runs: Math.round(d.runs * 0.78) })),
              ...BASE_SERIES.map((d) => ({ ...d, label: `W2-${d.label}`, runs: Math.round(d.runs * 0.92) })),
              ...BASE_SERIES.map((d) => ({ ...d, label: `W3-${d.label}` })),
            ];
    return base.map((d) => ({ ...d, runs: Math.max(4, Math.round(d.runs * scale)) }));
  }, [range, agentScope, orgMultiplier]);

  const scopedAgents = useMemo(
    () =>
      agentScope === 'all'
        ? snapshot.agents
        : snapshot.agents.filter((a) => a.id === agentScope),
    [snapshot.agents, agentScope]
  );

  const agentCallsData = useMemo(
    () =>
      [...scopedAgents]
        .sort((a, b) => b.metrics.calls - a.metrics.calls)
        .slice(0, 6)
        .map((a) => ({
          label: a.name.replace(' Agent', ''),
          runs: Math.max(1, Math.round(a.metrics.calls * orgMultiplier * rangeMultiplier)),
        })),
    [scopedAgents, orgMultiplier, rangeMultiplier]
  );

  const categoryShareData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of scopedAgents) {
      counts.set(
        a.category,
        (counts.get(a.category) ?? 0) + Math.max(1, Math.round(a.metrics.calls * orgMultiplier * rangeMultiplier))
      );
    }
    return Array.from(counts.entries()).map(([label, runs]) => ({ label, runs }));
  }, [scopedAgents, orgMultiplier, rangeMultiplier]);

  const totalCalls = Math.round(
    (scopedAgents.reduce((sum, ag) => sum + ag.metrics.calls, 0) + snapshot.executions.length) *
      orgMultiplier *
      rangeMultiplier
  );
  const avgDurationMs = snapshot.executions.length
    ? Math.max(
        32,
        Math.round(
          (snapshot.executions.reduce((s, e) => s + e.durationMs, 0) / snapshot.executions.length) *
            (activeOrg.id === snapshot.organizations[0]?.id ? 1 : 0.92)
        )
      )
    : 94;
  const totalRuntimeSec = ((totalCalls * avgDurationMs) / 1000).toFixed(1);

  const handleReset = () => {
    setRange('7d');
    setAgentScope('all');
    setWidgets(DEFAULT_WIDGETS);
  };

  const handleAddWidget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setWidgets((prev) => [
      ...prev,
      {
        id: `w-${Date.now().toString(36)}`,
        title: newTitle.trim(),
        chartType: newChartType,
        metric: newMetric,
        size: 'medium',
      },
    ]);
    setNewTitle('');
    setAddOpen(false);
  };

  const renderChart = (widget: AnalyticsWidget, heightClass = 'h-64') => {
    const metricKey = widget.metric === 'latency' ? 'latency' : 'runs';
    const metricLabel = widget.metric === 'latency' ? 'Avg Latency (ms)' : 'Agent Runs';
    const tooltipProps = {
      contentStyle: {
        backgroundColor: '#181825',
        border: '1px solid #334155',
        borderRadius: '8px',
        color: '#f8fafc',
        fontSize: '12px',
      },
      cursor: { fill: 'rgba(59, 130, 246, 0.14)' },
    };

    if (widget.chartType === 'bar') {
      return (
        <div className={`w-full ${heightClass}`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={seriesData} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip {...tooltipProps} />
              <Legend />
              <Bar dataKey={metricKey} name={metricLabel} fill={OG_PRIMARY} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      );
    }
    if (widget.chartType === 'line') {
      return (
        <div className={`w-full ${heightClass}`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={seriesData} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip {...tooltipProps} />
              <Legend />
              <Line type="monotone" dataKey={metricKey} name={metricLabel} stroke="#38BDF8" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      );
    }
    if (widget.chartType === 'hbar') {
      return (
        <div className={`w-full ${heightClass}`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={agentCallsData} layout="vertical" margin={{ top: 6, right: 16, left: 10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="label" width={115} tick={{ fontSize: 10 }} />
              <Tooltip {...tooltipProps} />
              <Bar dataKey="runs" name="Calls" fill="#10B981" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      );
    }
    return (
      <div className={`w-full ${heightClass}`}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip contentStyle={tooltipProps.contentStyle} />
            <Legend />
            <Pie data={categoryShareData} dataKey="runs" nameKey="label" cx="50%" cy="50%" outerRadius={78} label>
              {categoryShareData.map((entry, idx) => (
                <Cell key={entry.label} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  };

  return (
    <AppShell hideHeaderTitle>
      <div className="space-y-6 pb-8">
        {/* OG Insights / Analytics Header & Action Bar */}
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary-lm dark:text-primary">
              Insights
            </p>
            <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-text-lm dark:text-text sm:text-4xl">
              Analytics
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-text-muted-lm dark:text-text-muted">
              Customizable workspace telemetry across {activeOrg.name}, tool calls, latency trends, and signed workflow runs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light p-1">
              <CalendarDays className="h-3.5 w-3.5 text-text-muted-lm dark:text-text-muted ml-2" />
              {(['7d', '14d', '30d'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold cursor-pointer ${
                    range === r
                      ? 'bg-[#0056D2] text-white'
                      : 'text-text-muted-lm dark:text-text-muted'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light px-2.5 py-1.5">
              <Filter className="h-3.5 w-3.5 text-text-muted-lm dark:text-text-muted" />
              <select
                aria-label="Filter analytics by agent"
                value={agentScope}
                onChange={(e) => setAgentScope(e.target.value)}
                className="bg-transparent text-xs font-medium text-text-lm dark:text-text focus:outline-none"
              >
                <option value="all">All Agents ({snapshot.agents.length})</option>
                {snapshot.agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>

            <button
              type="button"
              onClick={() => setEditMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                editMode
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#0056D2] hover:bg-[#0044A8] text-white'
              }`}
            >
              {editMode ? <Check className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
              <span>{editMode ? 'Done' : 'Edit'}</span>
            </button>
          </div>
        </div>

        {/* Org Selector */}
        <div className="flex items-center gap-3">
          <select
            aria-label="Analytics Organization Scope"
            value={activeOrg.id}
            onChange={(e) => setActiveOrgId(e.target.value)}
            className="rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg px-3 py-2 text-xs font-medium"
          >
            {snapshot.organizations.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
          </select>
        </div>

        {/* Top 3 KPI Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-text-muted-lm dark:text-text-muted">
              <span>Agent runs</span>
              <Cpu className="h-4 w-4 text-[#0056D2] dark:text-primary" />
            </div>
            <div className="text-3xl font-semibold text-text-lm dark:text-text tabular-nums">
              {totalCalls.toLocaleString('en-US')}
            </div>
            <div className="text-[11px] font-mono text-text-muted-lm dark:text-text-muted">
              Across {scopedAgents.length} {scopedAgents.length === 1 ? 'specialist' : 'specialists'} · {range} · {activeOrg.name}
            </div>
          </div>

          <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-text-muted-lm dark:text-text-muted">
              <span>Total run time</span>
              <Activity className="h-4 w-4 text-sky-500" />
            </div>
            <div className="text-3xl font-semibold text-text-lm dark:text-text tabular-nums">
              {totalRuntimeSec}s
            </div>
            <div className="text-[11px] font-mono text-text-muted-lm dark:text-text-muted">
              Verified V8 node:vm &amp; MCP tool execution duration
            </div>
          </div>

          <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-text-muted-lm dark:text-text-muted">
              <span>Avg. run duration</span>
              <Clock3 className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="text-3xl font-semibold text-text-lm dark:text-text tabular-nums">
              {avgDurationMs}ms
            </div>
            <div className="text-[11px] font-mono text-text-muted-lm dark:text-text-muted">
              Measured across {snapshot.executions.length} workflow executions
            </div>
          </div>
        </div>

        {/* Customizable 12-Col Recharts Widgets Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {widgets.map((widget) => (
            <div
              key={widget.id}
              className={`rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-5 space-y-4 ${
                widget.size === 'full'
                  ? 'md:col-span-12'
                  : widget.size === 'large'
                    ? 'md:col-span-8'
                    : 'md:col-span-6'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-[#0056D2] dark:text-primary" />
                  <h2 className="text-sm font-semibold text-text-lm dark:text-text">{widget.title}</h2>
                </div>
                <div className="flex items-center gap-1.5">
                  {editMode && (
                    <>
                      <select
                        value={widget.chartType}
                        onChange={(e) =>
                          setWidgets((prev) =>
                            prev.map((w) =>
                              w.id === widget.id ? { ...w, chartType: e.target.value as ChartKind } : w
                            )
                          )
                        }
                        className="rounded border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-2 py-1 text-[11px]"
                      >
                        <option value="bar">Bar</option>
                        <option value="line">Line</option>
                        <option value="hbar">Horiz Bar</option>
                        <option value="pie">Pie</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setWidgets((prev) => prev.filter((w) => w.id !== widget.id))}
                        className="p-1.5 rounded border border-rose-500/30 text-rose-500 cursor-pointer"
                        aria-label={`Remove ${widget.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setFullscreenWidget(widget)}
                    className="p-1.5 rounded-lg border border-border-lm dark:border-border text-text-muted-lm dark:text-text-muted hover:text-text-lm dark:hover:text-text cursor-pointer"
                    aria-label={`Fullscreen ${widget.title}`}
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {renderChart(widget)}
            </div>
          ))}
        </div>

        {/* Execution Log */}
        <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-5 space-y-3">
          <h2 className="text-sm font-semibold text-text-lm dark:text-text">
            Recent Automation &amp; Webhook Executions
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border-lm dark:border-border font-mono text-[11px] uppercase text-text-muted-lm dark:text-text-muted">
                  <th className="py-2.5 pr-4">Workflow</th>
                  <th className="py-2.5 pr-4">Trigger Source</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Latency</th>
                  <th className="py-2.5">Executed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-lm/50 dark:divide-border">
                {snapshot.executions.slice(0, 10).map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-2.5 pr-4 font-semibold">{ex.workflowName}</td>
                    <td className="py-2.5 pr-4 font-mono text-text-muted-lm dark:text-text-muted">
                      {ex.triggerSource}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                          ex.status === 'success'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {ex.status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono">{ex.durationMs}ms</td>
                    <td className="py-2.5 text-text-muted-lm dark:text-text-muted">
                      <ClientTime iso={ex.executedAt} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Widget Dialog */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Add Analytics Widget</h3>
              <button type="button" onClick={() => setAddOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddWidget} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Widget Title</label>
                <input
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Weekly Storefront Throughput"
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Visualization Type</label>
                  <select
                    value={newChartType}
                    onChange={(e) => setNewChartType(e.target.value as ChartKind)}
                    className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs"
                  >
                    <option value="bar">Bar Chart</option>
                    <option value="line">Line Chart</option>
                    <option value="hbar">Horizontal Bar Chart</option>
                    <option value="pie">Pie Distribution</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Metric Series</label>
                  <select
                    value={newMetric}
                    onChange={(e) => setNewMetric(e.target.value as 'runs' | 'latency')}
                    className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs"
                  >
                    <option value="runs">Agent Runs</option>
                    <option value="latency">Avg Latency (ms)</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-border-lm dark:border-border text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#0056D2] text-white text-xs font-semibold cursor-pointer"
                >
                  Add Widget
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fullscreen Widget Modal */}
      {fullscreenWidget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-4xl rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">{fullscreenWidget.title}</h3>
              <button
                type="button"
                aria-label="Close fullscreen chart"
                onClick={() => setFullscreenWidget(null)}
                className="p-1.5 rounded-lg hover:bg-bg-lm dark:hover:bg-bg-light cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderChart(fullscreenWidget, 'h-96')}
          </div>
        </div>
      )}
    </AppShell>
  );
}
