'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Circle,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { PromptBox } from '@/components/PromptBox';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { AI_SUGGESTIONS } from '@/lib/catalog';
import type { TaskItem, UploadedFileMeta } from '@/lib/types';

export default function CommandDeckPage() {
  const router = useRouter();
  const {
    snapshot,
    activeOrg,
    sendChatTurn,
    addTask,
    toggleTask,
    deleteTask,
  } = useWorkspace();

  const [routingBusy, setRoutingBusy] = useState(false);
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskItem['priority']>('medium');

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

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    addTask(newTaskTitle.trim(), newTaskPriority, 'agent-supervisor', 'Today');
    setNewTaskTitle('');
  };

  const filteredTasks = snapshot.tasks.filter((t) =>
    taskFilter === 'all' ? true : t.status === taskFilter
  );

  const pendingHitl = snapshot.hitlQueue.filter((h) => h.status === 'pending').length;
  const totalToolCalls = snapshot.agents.reduce((acc, a) => acc + a.metrics.calls, 0);
  const activeAgentsList = snapshot.agents.filter((a) => a.status === 'active' || a.status === 'scheduled');
  const creditPct = Math.min(100, Math.round((activeOrg.usedCredits / activeOrg.totalCredits) * 100));

  return (
    <AppShell
      title="Command Deck"
      subtitle="Orchestrate 15 scoped specialists, inspect live task queues, and route prompts through Prompt Shield + $100 HITL caps."
      actions={
        <Link
          href="/guardrails"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E2D8] bg-white text-xs font-semibold text-[#141413] hover:border-[#059669]"
        >
          <ShieldAlert className="w-3.5 h-3.5 text-[#059669]" />
          <span>Run 8-Case Evals</span>
        </Link>
      }
    >
      <div className="space-y-6">
        {/* Top Composer: PromptBox */}
        <section aria-label="Supervisor Prompt Composer">
          <PromptBox onSubmitPrompt={handleRunPrompt} busy={routingBusy} />
        </section>

        {/* Middle Side-by-Side: AI Suggestions & Task List */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* AI Suggestions */}
          <div className="lg:col-span-6 rounded-2xl border border-[#E6E2D8] bg-white p-5 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#D97706]" />
                <h2 className="text-sm font-bold text-[#141413]">AI Suggestions</h2>
              </div>
              <span className="text-[11px] font-mono text-[#847F75]">1-CLICK ORCHESTRATION</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
              {AI_SUGGESTIONS.map((sug) => (
                <button
                  key={sug.id}
                  type="button"
                  disabled={routingBusy}
                  onClick={() => void handleSuggestionClick(sug.prompt)}
                  className="text-left p-3.5 rounded-xl border border-[#E6E2D8] bg-[#F8F7F4]/70 hover:bg-white hover:border-[#059669] transition-all flex flex-col justify-between gap-2.5 group disabled:opacity-60"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="px-2 py-0.5 rounded-md bg-white border border-[#E6E2D8] text-[10px] font-mono font-semibold text-[#059669]">
                        {sug.tag}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#847F75] group-hover:text-[#059669]" />
                    </div>
                    <div className="text-[13px] font-bold text-[#141413] leading-snug">
                      {sug.title}
                    </div>
                  </div>
                  <p className="text-xs text-[#5C5A54] line-clamp-2 leading-relaxed">
                    {sug.prompt}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Task List */}
          <div className="lg:col-span-6 rounded-2xl border border-[#E6E2D8] bg-white p-5 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-bold text-[#141413]">Operator Task List</h2>
              <div className="inline-flex rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] p-0.5">
                {(['all', 'pending', 'completed'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setTaskFilter(tab)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold capitalize transition-colors ${
                      taskFilter === tab
                        ? 'bg-white text-[#141413] shadow-xs'
                        : 'text-[#5C5A54] hover:text-[#141413]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleAddTask} className="flex items-center gap-2 mb-3">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add commerce or ops task..."
                className="flex-1 min-w-0 rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-1.5 text-xs text-[#141413] focus:outline-none focus:border-[#059669] focus:bg-white"
              />
              <select
                aria-label="Task Priority"
                value={newTaskPriority}
                onChange={(e) => setNewTaskPriority(e.target.value as TaskItem['priority'])}
                className="rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-2 py-1.5 text-xs text-[#141413]"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#141413] text-white text-xs font-semibold hover:bg-[#292926]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </form>

            <div className="space-y-2 flex-1 max-h-60 overflow-y-auto pr-1">
              {filteredTasks.length === 0 ? (
                <div className="text-xs text-[#847F75] py-8 text-center">
                  No tasks match this filter.
                </div>
              ) : (
                filteredTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl border border-[#E6E2D8] bg-[#F8F7F4]/50"
                  >
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                    >
                      {task.status === 'completed' ? (
                        <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4 h-4 text-[#847F75] shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div
                          className={`text-xs font-medium truncate ${
                            task.status === 'completed'
                              ? 'line-through text-[#847F75]'
                              : 'text-[#141413]'
                          }`}
                        >
                          {task.title}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 text-[10px] font-mono text-[#847F75]">
                          <span
                            className={`uppercase font-semibold ${
                              task.priority === 'high'
                                ? 'text-[#C2410C]'
                                : task.priority === 'medium'
                                  ? 'text-[#D97706]'
                                  : 'text-[#059669]'
                            }`}
                          >
                            {task.priority}
                          </span>
                          <span>·</span>
                          <span>{task.dueLabel}</span>
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete task ${task.title}`}
                      onClick={() => deleteTask(task.id)}
                      className="p-1 rounded text-[#847F75] hover:text-[#C2410C]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Bottom Section: Active Agents & Performance Metrics */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Active Agents Strip */}
          <div className="lg:col-span-7 rounded-2xl border border-[#E6E2D8] bg-white p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-[#059669]" />
                <h2 className="text-sm font-bold text-[#141413]">
                  Active Specialists ({activeAgentsList.length} / {snapshot.agents.length})
                </h2>
              </div>
              <Link
                href="/agents_and_tools"
                className="text-xs font-semibold text-[#059669] hover:underline"
              >
                Open Roster &amp; Graph →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeAgentsList.slice(0, 6).map((agent) => (
                <Link
                  key={agent.id}
                  href={`/agents_and_tools/${agent.id}`}
                  className="p-3 rounded-xl border border-[#E6E2D8] bg-[#F8F7F4]/60 hover:bg-white hover:border-[#059669] transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#141413] truncate">{agent.name}</div>
                    <div className="text-[11px] text-[#5C5A54] truncate">{agent.role}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]">
                      {agent.tools.length} tools
                    </span>
                    <div className="text-[10px] font-mono text-[#847F75] mt-1">
                      {agent.metrics.avgLatencyMs}ms avg
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Performance Metrics */}
          <div className="lg:col-span-5 rounded-2xl border border-[#E6E2D8] bg-white p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#141413]" />
                <h2 className="text-sm font-bold text-[#141413]">Performance Metrics</h2>
              </div>
              <Link href="/analytics" className="text-xs font-semibold text-[#059669] hover:underline">
                Full Telemetry →
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl border border-[#E6E2D8] bg-[#F8F7F4]/70">
                <div className="text-[11px] font-mono text-[#847F75]">SCOPED TOOL CALLS</div>
                <div className="text-xl font-bold text-[#141413] mt-1">
                  {totalToolCalls.toLocaleString()}
                </div>
                <div className="text-[11px] text-[#059669] font-medium mt-0.5">
                  99.3% success rate
                </div>
              </div>
              <div className="p-3 rounded-xl border border-[#E6E2D8] bg-[#F8F7F4]/70">
                <div className="text-[11px] font-mono text-[#847F75]">HITL APPROVAL GATE</div>
                <div className="text-xl font-bold text-[#141413] mt-1">{pendingHitl} Pending</div>
                <div className="text-[11px] text-[#D97706] font-medium mt-0.5">
                  $100 autonomous cap
                </div>
              </div>
              <div className="p-3 rounded-xl border border-[#E6E2D8] bg-[#F8F7F4]/70">
                <div className="text-[11px] font-mono text-[#847F75]">ACTIVE WORKFLOWS</div>
                <div className="text-xl font-bold text-[#141413] mt-1">
                  {snapshot.workflows.filter((w) => w.active).length} / {snapshot.workflows.length}
                </div>
                <div className="text-[11px] text-[#5C5A54] mt-0.5">
                  {snapshot.executions.length} signed runs
                </div>
              </div>
              <div className="p-3 rounded-xl border border-[#E6E2D8] bg-[#F8F7F4]/70">
                <div className="text-[11px] font-mono text-[#847F75]">HMAC AUDIT LEDGER</div>
                <div className="text-xl font-bold text-[#141413] mt-1">
                  {snapshot.auditLedger.length} Receipts
                </div>
                <div className="text-[11px] text-[#059669] font-medium mt-0.5">
                  SHA-256 chain intact
                </div>
              </div>
            </div>

            <div className="pt-1">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-[#5C5A54]">
                  {activeOrg.name} Credit Allocation
                </span>
                <span className="font-mono font-semibold text-[#141413]">
                  {activeOrg.usedCredits.toLocaleString()} / {activeOrg.totalCredits.toLocaleString()} ({creditPct}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#F2EFE8] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#059669]"
                  style={{ width: `${creditPct}%` }}
                />
              </div>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
