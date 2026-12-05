'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Plus,
  RefreshCw,
  Trash2,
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

  // Exact PulseOps-style Create New Task modal state
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskItem['priority']>('medium');
  const [refreshMsg, setRefreshMsg] = useState<string | null>(null);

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
    addTask(taskTitle.trim(), taskPriority, 'agent-supervisor', taskDesc.trim() || 'Today');
    setTaskTitle('');
    setTaskDesc('');
    setTaskPriority('medium');
    setTaskModalOpen(false);
  };

  const filteredTasks = snapshot.tasks.filter((t) =>
    taskFilter === 'all' ? true : t.status === taskFilter
  );

  return (
    <AppShell hideHeaderTitle>
      <div className="max-w-5xl mx-auto pt-4 sm:pt-10 pb-10 space-y-10">
        {refreshMsg && (
          <div className="max-w-xs mx-auto rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-center text-xs font-medium text-emerald-400">
            {refreshMsg}
          </div>
        )}

        {/* Centered Hero Prompt Composer matching PulseOps Dashboard */}
        <section className="max-w-3xl mx-auto space-y-5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-center text-[var(--cg-ink)]">
            What would you like to automate?
          </h1>
          <PromptBox onSubmitPrompt={handleRunPrompt} busy={routingBusy} />
        </section>

        {/* Side-by-side AI Suggestions + Task List matching exact PulseOps cards */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: AI Suggestions / Workflows */}
          <div className="lg:col-span-7 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-[var(--cg-muted)]">
                  AI SUGGESTIONS
                </div>
                <h2 className="text-lg font-bold text-[var(--cg-ink)]">Workflows</h2>
              </div>
              <Wand2 className="w-4 h-4 text-sky-400" />
            </div>

            {snapshot.tasks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--cg-border)] p-10 text-center space-y-2">
                <div className="w-9 h-9 mx-auto rounded-lg border border-sky-500/30 bg-sky-500/10 flex items-center justify-center">
                  <Wand2 className="w-4 h-4 text-sky-400" />
                </div>
                <div className="text-sm font-semibold text-[var(--cg-ink)]">
                  Ready to generate smarter next steps?
                </div>
                <p className="text-xs text-[var(--cg-secondary)] max-w-xs mx-auto">
                  Create a To Do Task first and CartGeist Supervisor generates tailored specialist workflows.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--cg-muted)] border-b border-[var(--cg-border)] pb-2">
                  CURRENT GOAL: {snapshot.tasks[0]?.title}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {AI_SUGGESTIONS.map((sug) => (
                    <button
                      key={sug.id}
                      type="button"
                      disabled={routingBusy}
                      onClick={() => void handleSuggestionClick(sug.prompt)}
                      className="text-left rounded-xl border border-[var(--cg-border)] bg-[var(--cg-bg)] hover:border-sky-500/60 p-3.5 transition-all flex flex-col justify-between gap-2.5 group cursor-pointer disabled:opacity-50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono uppercase text-[var(--cg-secondary)]">
                          {sug.tag}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[9.5px] font-mono uppercase border border-amber-500/30 bg-amber-500/10 text-amber-400">
                          HIGH
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[var(--cg-ink)] leading-snug flex items-start justify-between gap-1.5">
                        <span>{sug.title}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[var(--cg-muted)] group-hover:text-sky-400" />
                      </div>
                      <p className="text-[11px] text-[var(--cg-secondary)] line-clamp-2">
                        {sug.prompt}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Task List matching exact layout */}
          <div className="lg:col-span-5 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--cg-ink)]">Task List</h2>
                <p className="text-xs text-[var(--cg-secondary)]">Track your progress</p>
              </div>
              <button
                type="button"
                aria-label="Refresh Tasks"
                onClick={() => {
                  setRefreshMsg('Tasks refreshed');
                  setTimeout(() => setRefreshMsg(null), 1800);
                }}
                className="p-1.5 rounded-lg text-[var(--cg-secondary)] hover:text-[var(--cg-ink)] hover:bg-[var(--cg-elevated)] cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="relative">
                <select
                  aria-label="Filter Tasks"
                  value={taskFilter}
                  onChange={(e) => setTaskFilter(e.target.value as typeof taskFilter)}
                  className="appearance-none rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-1.5 pr-8 text-xs font-medium text-[var(--cg-ink)] cursor-pointer"
                >
                  <option value="all">All Tasks</option>
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--cg-muted)] pointer-events-none absolute right-2.5 top-2" />
              </div>

              <button
                type="button"
                onClick={() => setTaskModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1d2d44] hover:bg-[#243957] text-sky-200 border border-sky-500/25 text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add new task</span>
              </button>
            </div>

            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-0.5">
              {filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-bg)] p-3 flex items-start justify-between gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    className="flex items-start gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        task.status === 'completed'
                          ? 'border-emerald-500 bg-emerald-500 text-zinc-950'
                          : 'border-[var(--cg-border-strong)]'
                      }`}
                    >
                      {task.status === 'completed' && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                    </span>
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-semibold leading-snug ${
                          task.status === 'completed'
                            ? 'line-through text-[var(--cg-muted)]'
                            : 'text-[var(--cg-ink)]'
                        }`}
                      >
                        {task.title}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[10px] font-mono text-[var(--cg-muted)]">
                        <span>{task.dueLabel}</span>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                        task.priority === 'high'
                          ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                          : task.priority === 'medium'
                            ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                            : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {task.priority}
                    </span>
                    <button
                      type="button"
                      aria-label={`Delete task ${task.title}`}
                      onClick={() => deleteTask(task.id)}
                      className="p-1 text-[var(--cg-muted)] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Create New Task Modal (matches PulseOps screenshot) */}
      {taskModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-[var(--cg-ink)]">Create New Task</h3>
                <p className="text-xs text-[var(--cg-secondary)] mt-0.5">
                  Add a new task to your to-do list. Fill in the details below.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTaskModalOpen(false)}
                className="text-[var(--cg-secondary)] hover:text-[var(--cg-ink)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[var(--cg-ink)] mb-1">Title</label>
                <input
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Enter task title..."
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-sm text-[var(--cg-ink)] focus:outline-none focus:border-[var(--cg-border-strong)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--cg-ink)] mb-1">
                  Description <span className="text-[var(--cg-muted)] font-normal">(optional)</span>
                </label>
                <input
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="Enter task description... (optional)"
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-sm text-[var(--cg-ink)] focus:outline-none focus:border-[var(--cg-border-strong)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--cg-ink)] mb-1">
                  Priority
                </label>
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as TaskItem['priority'])}
                  className="rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-sm text-[var(--cg-ink)]"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--cg-border)]">
                <button
                  type="button"
                  onClick={() => setTaskModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--cg-border)] text-xs font-semibold text-[var(--cg-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#2f4562] hover:bg-[#3a5476] text-sky-100 text-xs font-semibold cursor-pointer"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
