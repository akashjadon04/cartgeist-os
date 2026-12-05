'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Bot, Check } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { SUPPORTED_MODELS } from '@/lib/catalog';
import type { SpecialistAgent } from '@/lib/types';

export default function CreateAgentPage() {
  const router = useRouter();
  const { snapshot, createAgent } = useWorkspace();
  const [name, setName] = useState('');
  const [role, setRole] = useState('Supply Chain Forecaster');
  const [category, setCategory] = useState<SpecialistAgent['category']>('commerce');
  const [description, setDescription] = useState(
    'Monitors SKU reorder points across regional warehouses and proposes purchase orders.'
  );
  const [model, setModel] = useState(SUPPORTED_MODELS[0].id);
  const [systemPrompt, setSystemPrompt] = useState(
    'Operate within scoped workspace limits. Route outbound spend >= $100 to HITL approval.'
  );
  const [parentId, setParentId] = useState('agent-supervisor');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const created = createAgent({
      name,
      role,
      category,
      description,
      model,
      systemPrompt,
      parentId,
    });
    router.push(`/agents_and_tools/${created.id}`);
  };

  return (
    <AppShell
      title="Create new agent"
      subtitle="Register a custom domain specialist with scoped MCP permissions under CartGeist Supervisor."
      actions={
        <Link
          href="/agents_and_tools"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light px-3 py-1.5 text-xs font-semibold"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Agents</span>
        </Link>
      }
    >
      <div className="max-w-2xl rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0056D2]/15 text-[#0056D2] dark:text-primary">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-text-lm dark:text-text">Agent Definition</h2>
            <p className="text-xs text-text-muted-lm dark:text-text-muted">
              Added immediately to the Dagre hierarchy graph and card carousel.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Specialist Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Inventory Replenisher Agent"
                className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Operational Role</label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Domain Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SpecialistAgent['category'])}
                className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs"
              >
                <option value="commerce">Commerce</option>
                <option value="growth">Growth &amp; Ads</option>
                <option value="crm_analytics">CRM &amp; Analytics</option>
                <option value="orchestrator">Orchestrator</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Execution Model</label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs"
              >
                {SUPPORTED_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Supervisor Parent</label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs"
              >
                {snapshot.agents.slice(0, 6).map((ag) => (
                  <option key={ag.id} value={ag.id}>
                    {ag.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Capabilities Summary</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light p-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Governance System Prompt</label>
            <textarea
              rows={3}
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light p-3 text-xs font-mono"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Link
              href="/agents_and_tools"
              className="rounded-lg border border-border-lm dark:border-border px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0056D2] hover:bg-[#0044A8] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Create Specialist</span>
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
