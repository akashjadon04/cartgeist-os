'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Plus,
  Trash2,
  TrendingUp,
  Wand2,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { PromptBox } from '@/components/PromptBox';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { AI_SUGGESTIONS } from '@/lib/catalog';
import type { TaskItem, UploadedFileMeta } from '@/lib/types';

export default function DashboardPage() {
  const router = useRouter();
  const { snapshot, sendChatTurn, addTask, toggleTask, deleteTask } = useWorkspace();

  const [routingBusy, setRoutingBusy] = useState(false);
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'completed'>('all');

  // OG Create Task Dialog + Optional Collapsible Fields
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskItem['priority']>('medium');
  const [showOptional, setShowOptional] = useState(false);
  const [taskDue, setTaskDue] = useState('');
  const [taskValue, setTaskValue] = useState('');
  const [taskTags, setTaskTags] = useState('');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const handleRunPrompt = async (payload: {
    prompt: string;
    model: string;
    attachments: UploadedFileMeta[];
  }) => {
    setRoutingBusy(true);
    try {
      const { thread } = await sendChatTurn({
        prompt: payload.prompt,
        model: payload.model,
        attachments: payload.attachments,
      });
      router.push(`/chat/${thread.id}`);
    } finally {
      setRoutingBusy(false);
    }
  };

  const handleSuggestionClick = async (prompt: string) => {
    if (routingBusy) return;
    setRoutingBusy(true);
    try {
      const { thread } = await sendChatTurn({
        prompt,
        model: snapshot.profile.byokModel || 'cartgeist/supervisor-v2',
      });
      router.push(`/chat/${thread.id}`);
    } finally {
      setRoutingBusy(false);
    }
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const tagNote = taskTags.trim() ? ` [${taskTags.trim()}]` : '';
    const valNote = taskValue.trim() ? ` ($${taskValue.trim()})` : '';
    const dueLabel = taskDue
      ? `${taskDue.slice(0, 10)}${valNote}${tagNote}`
      : `Today${valNote}${tagNote}`;
    addTask(
      taskTitle.trim() + (taskDesc.trim() ? ` — ${taskDesc.trim()}` : ''),
      taskPriority,
      'agent-supervisor',
      dueLabel
    );
    setTaskTitle('');
    setTaskDesc('');
    setTaskPriority('medium');
    setTaskDue('');
    setTaskValue('');
    setTaskTags('');
    setShowOptional(false);
    setTaskModalOpen(false);
  };

  const filteredTasks = snapshot.tasks.filter((t) =>
    taskFilter === 'all' ? true : t.status === taskFilter
  );

  const activeGoal =
    snapshot.tasks.find((t) => t.status === 'pending')?.title ||
    'Audit Low-Stock Shopify SKUs & Automated Refund HITL Guardrails';

  const activeAgents = useMemo(
    () => snapshot.agents.filter((a) => a.status === 'active'),
    [snapshot.agents]
  );

  const totalToolCalls = useMemo(
    () => snapshot.agents.reduce((acc, ag) => acc + ag.metrics.calls, 0),
    [snapshot.agents]
  );

  const avgSuccessRate = useMemo(() => {
    if (!snapshot.agents.length) return 100;
    const sum = snapshot.agents.reduce((acc, ag) => acc + ag.metrics.successRate, 0);
    return (sum / snapshot.agents.length).toFixed(1);
  }, [snapshot.agents]);

  return (
    <AppShell hideHeaderTitle>
      <div className="flex flex-1 flex-col gap-6 pb-8">
        {/* Top Centered OG PromptBox Section */}
        <div className="w-full max-w-4xl mx-auto mt-6 mb-6 space-y-4">
          <div className="text-center space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-text-lm dark:text-text">
              What would you like to automate?
            </h1>
            <p className="text-xs text-text-muted-lm dark:text-text-muted">
              Dispatch tasks across {snapshot.agents.length} e-commerce specialists, MCP tools, and n8n pipelines
            </p>
          </div>
          <PromptBox onSubmitPrompt={handleRunPrompt} busy={routingBusy} />
        </div>

        {/* Second Section: OG 12-Col Split — AISuggestions (7 cols) & Checklist (5 cols) */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          {/* Left Column (7/12): AI Suggestions with Signature 4-Corner Bracket Cards */}
          <section className="lg:col-span-7 rounded-xl bg-bg-lm dark:bg-bg p-6 shadow-sm border border-border-lm/60 dark:border-border">
            <div className="mb-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-text-muted-lm dark:text-text-muted mb-1.5">
                AI Suggestions
              </p>
              <h2 className="text-2xl font-semibold text-text-lm dark:text-text">
                Workflow recommendations
              </h2>
              <p className="mt-1 text-sm text-text-muted-lm dark:text-text-muted">
                Based on your latest active goal. Clicking a suggestion launches a new chat session prefilled.
              </p>
            </div>

            <div className="mb-5 mt-2 flex flex-wrap items-center gap-2 border-b border-border-lm dark:border-border pb-4">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-text-muted-lm dark:text-text-muted">
                Current Goal:
              </span>
              <p className="text-sm sm:text-base font-semibold text-text-lm dark:text-text line-clamp-1">
                {activeGoal}
              </p>
            </div>

            <div className="flex flex-col gap-4">
              {AI_SUGGESTIONS.map((sug, idx) => {
                const tone =
                  idx === 0
                    ? {
                        corner: 'border-danger-lm dark:border-danger',
                        badge:
                          'border-danger-lm/40 dark:border-danger/40 bg-danger-lm/10 dark:bg-danger/15 text-danger-lm dark:text-danger',
                        priority: 'HIGH',
                      }
                    : idx === 1
                      ? {
                          corner: 'border-primary-lm dark:border-primary',
                          badge:
                            'border-primary-lm/40 dark:border-primary/40 bg-primary-lm/10 dark:bg-primary/15 text-primary-lm dark:text-primary',
                          priority: 'MEDIUM',
                        }
                      : {
                          corner: 'border-success-lm dark:border-success',
                          badge:
                            'border-success-lm/40 dark:border-success/40 bg-success-lm/10 dark:bg-success/15 text-success-lm dark:text-success',
                          priority: 'LOW',
                        };

                return (
                  <button
                    key={sug.id}
                    type="button"
                    disabled={routingBusy}
                    onClick={() => void handleSuggestionClick(sug.prompt)}
                    className="group relative w-full overflow-hidden rounded-[4px] bg-bg-light-lm dark:bg-bg-light p-4 text-left transition-colors hover:bg-white/90 dark:hover:bg-bg-light/80 cursor-pointer"
                  >
                    {/* OG 4-Corner Accent Brackets */}
                    <span className={`pointer-events-none absolute left-0 top-0 h-4 w-4 border-l-[3px] border-t-[3px] ${tone.corner}`} />
                    <span className={`pointer-events-none absolute right-0 top-0 h-4 w-4 border-r-[3px] border-t-[3px] ${tone.corner}`} />
                    <span className={`pointer-events-none absolute bottom-0 left-0 h-4 w-4 border-b-[3px] border-l-[3px] ${tone.corner}`} />
                    <span className={`pointer-events-none absolute bottom-0 right-0 h-4 w-4 border-b-[3px] border-r-[3px] ${tone.corner}`} />

                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-bg-lm dark:bg-bg text-primary-lm dark:text-primary">
                          <Wand2 className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-text-lm dark:text-text">
                              {sug.title}
                            </span>
                            <span className={`rounded border px-1.5 py-0.5 text-[10px] font-mono font-semibold ${tone.badge}`}>
                              {tone.priority}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed text-text-muted-lm dark:text-text-muted line-clamp-2">
                            {sug.prompt}
                          </p>
                          <div className="text-[11px] font-mono text-text-muted-lm dark:text-text-muted">
                            Agent route: {sug.tag}
                          </div>
                        </div>
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-text-muted-lm dark:text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Right Column (5/12): OG To-do List Checklist */}
          <section className="lg:col-span-5 rounded-xl bg-bg-lm dark:bg-bg p-6 shadow-sm border border-border-lm/60 dark:border-border space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-text-muted-lm dark:text-text-muted">
                  Action Queue
                </p>
                <h2 className="text-xl font-semibold text-text-lm dark:text-text">To-do List</h2>
              </div>
              <button
                type="button"
                onClick={() => setTaskModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0056D2] hover:bg-[#0044A8] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Task</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {(['all', 'pending', 'completed'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setTaskFilter(f)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize cursor-pointer ${
                    taskFilter === f
                      ? 'bg-[#0056D2] text-white'
                      : 'bg-bg-light-lm dark:bg-bg-light text-text-muted-lm dark:text-text-muted hover:text-text-lm dark:hover:text-text'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {filteredTasks.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border-lm dark:border-border p-8 text-center text-xs text-text-muted-lm dark:text-text-muted">
                  No tasks in this view. Click Add Task to create one.
                </div>
              ) : (
                filteredTasks.map((task) => {
                  const done = task.status === 'completed';
                  return (
                    <div
                      key={task.id}
                      className="flex items-start justify-between gap-2.5 rounded-lg border border-border-lm/70 dark:border-border bg-bg-light-lm dark:bg-bg-light p-3"
                    >
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        aria-label={`Toggle ${task.title}`}
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border cursor-pointer ${
                          done
                            ? 'border-[#0056D2] bg-[#0056D2] text-white'
                            : 'border-border-lm dark:border-border bg-transparent'
                        }`}
                      >
                        {done && <Check className="h-3 w-3" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-medium leading-snug ${
                            done
                              ? 'line-through text-text-muted-lm dark:text-text-muted'
                              : 'text-text-lm dark:text-text'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <span className="rounded px-1.5 py-0.5 text-[10px] font-mono uppercase bg-bg-lm dark:bg-bg text-text-muted-lm dark:text-text-muted border border-border-lm/60 dark:border-border">
                            {task.priority}
                          </span>
                          <span className="text-[11px] text-text-muted-lm dark:text-text-muted">
                            {task.dueLabel}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeleteTargetId(task.id)}
                        aria-label={`Delete ${task.title}`}
                        className="text-text-muted-lm dark:text-text-muted hover:text-danger-lm dark:hover:text-danger p-1 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Fourth Section (OG DashboardMetrics): Agent Overview + Performance Metrics */}
        <section className="space-y-5">
          <div className="rounded-xl bg-bg-lm dark:bg-bg p-6 shadow-sm border border-border-lm/60 dark:border-border">
            <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-text-muted-lm dark:text-text-muted">
                  Agent Overview
                </p>
                <h2 className="text-2xl md:text-3xl font-semibold text-text-lm dark:text-text">
                  Active Agents
                </h2>
                <p className="text-sm text-text-muted-lm dark:text-text-muted max-w-xl">
                  A focused snapshot of currently available domain specialists and their operational readiness.
                </p>
              </div>

              <div className="flex items-end gap-4">
                <div className="text-6xl font-semibold text-text-lm dark:text-text leading-none tabular-nums">
                  {activeAgents.length}
                </div>
                <div className="flex flex-col items-end gap-1 mb-1">
                  <div className="inline-flex items-center gap-1.5 text-xs text-success-lm dark:text-success border border-success-lm/30 dark:border-success/30 rounded-full px-3 py-1">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span className="font-semibold">+12% vs last month</span>
                  </div>
                  <Link
                    href="/agents_and_tools"
                    className="text-[11px] font-mono text-primary-lm dark:text-primary hover:underline"
                  >
                    Showing {Math.min(6, snapshot.agents.length)} of {snapshot.agents.length} total ({activeAgents.length} active) →
                  </Link>
                </div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {snapshot.agents.slice(0, 6).map((agent) => (
                <Link
                  key={agent.id}
                  href={`/agents_and_tools/${agent.id}`}
                  className="block rounded-xl p-4 transition-colors bg-bg-light-lm dark:bg-bg-light hover:bg-white dark:hover:bg-bg-light/80 border border-border-lm/60 dark:border-border"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text-lm dark:text-text truncate">
                        {agent.name}
                      </p>
                      <p className="text-xs text-text-muted-lm dark:text-text-muted mt-0.5 truncate">
                        {agent.role}
                      </p>
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-success-lm dark:text-success border border-success-lm/30 dark:border-success/30 rounded-full px-2 py-0.5 shrink-0">
                      {agent.status}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-success-lm dark:text-success mt-3">
                    {agent.metrics.successRate}% · {agent.tools.length}{' '}
                    {agent.tools.length === 1 ? 'tool' : 'tools'}
                  </p>
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-bg-lm dark:bg-bg p-6 shadow-sm border border-border-lm/60 dark:border-border">
            <div className="mb-5">
              <h3 className="text-lg font-semibold text-text-lm dark:text-text">Performance Metrics</h3>
              <p className="text-xs text-text-muted-lm dark:text-text-muted mt-1">
                Core utilization and execution counters
              </p>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 rounded-xl bg-primary-lm/10 dark:bg-primary/10">
                <div className="text-3xl font-semibold leading-none tabular-nums text-primary-lm dark:text-primary">
                  {avgSuccessRate}%
                </div>
                <div className="text-xs text-text-muted-lm dark:text-text-muted mt-2 uppercase tracking-wide">
                  Success Rate
                </div>
              </div>
              <div className="p-4 rounded-xl bg-bg-light-lm dark:bg-bg-light">
                <div className="text-3xl font-semibold leading-none tabular-nums text-success-lm dark:text-success">
                  {totalToolCalls.toLocaleString('en-US')}
                </div>
                <div className="text-xs text-text-muted-lm dark:text-text-muted mt-2 uppercase tracking-wide">
                  Tool Executions
                </div>
              </div>
              <div className="p-4 rounded-xl bg-bg-light-lm dark:bg-bg-light">
                <div className="text-3xl font-semibold leading-none tabular-nums text-text-lm dark:text-text">
                  {snapshot.executions.length}
                </div>
                <div className="text-xs text-text-muted-lm dark:text-text-muted mt-2 uppercase tracking-wide">
                  Workflow Runs
                </div>
              </div>
              <div className="p-4 rounded-xl bg-bg-light-lm dark:bg-bg-light">
                <div className="text-3xl font-semibold leading-none tabular-nums text-text-lm dark:text-text">
                  {snapshot.workflows.filter((w) => w.active).length}
                </div>
                <div className="text-xs text-text-muted-lm dark:text-text-muted mt-2 uppercase tracking-wide">
                  Active Flows
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Create New Task Modal (matching OG Checklist.tsx) */}
      {taskModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setTaskModalOpen(false)} />
          <div className="relative z-10 w-full max-w-lg rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-text-lm dark:text-text">Create New Task</h3>
              <button
                type="button"
                onClick={() => setTaskModalOpen(false)}
                className="p-1.5 rounded-md text-text-muted-lm dark:text-text-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-text-lm dark:text-text mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Sync top 20 Shopify orders to HubSpot..."
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm text-text-lm dark:text-text"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-lm dark:text-text mb-1">
                  Goal Description
                </label>
                <textarea
                  rows={2}
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="Optional goal details for AI suggestions..."
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm text-text-lm dark:text-text"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-lm dark:text-text mb-1">
                  Priority
                </label>
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as TaskItem['priority'])}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm text-text-lm dark:text-text"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setShowOptional((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-lm dark:text-primary cursor-pointer"
              >
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showOptional ? 'rotate-180' : ''}`} />
                <span>Optional fields (due date, value, tags)</span>
              </button>

              {showOptional && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-medium mb-1">Due date</label>
                    <input
                      type="date"
                      value={taskDue}
                      onChange={(e) => setTaskDue(e.target.value)}
                      className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium mb-1">Value ($)</label>
                    <input
                      type="number"
                      min="0"
                      value={taskValue}
                      onChange={(e) => setTaskValue(e.target.value)}
                      placeholder="250"
                      className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium mb-1">Tags</label>
                    <input
                      type="text"
                      value={taskTags}
                      onChange={(e) => setTaskTags(e.target.value)}
                      placeholder="urgent, vip"
                      className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-border-lm dark:border-border">
                <button
                  type="button"
                  onClick={() => setTaskModalOpen(false)}
                  className="rounded-lg border border-border-lm dark:border-border px-3.5 py-2 text-xs font-medium text-text-muted-lm dark:text-text-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0056D2] hover:bg-[#0044A8] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OG Delete Task Confirmation Dialog */}
      {deleteTargetId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setDeleteTargetId(null)} />
          <div className="relative z-10 w-full max-w-sm rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-semibold text-text-lm dark:text-text">Delete Task</h3>
            <p className="text-xs text-text-muted-lm dark:text-text-muted">
              Are you sure you want to remove this task from the action queue?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTargetId(null)}
                className="rounded-lg border border-border-lm dark:border-border px-3 py-1.5 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteTask(deleteTargetId);
                  setDeleteTargetId(null);
                }}
                className="rounded-lg bg-rose-600 hover:bg-rose-700 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
