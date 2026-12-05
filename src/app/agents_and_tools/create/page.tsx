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
  const [role, setRole] = useState('Fulfillment & Carrier Specialist');
  const [category, setCategory] = useState<SpecialistAgent['category']>('commerce');
  const [description, setDescription] = useState('');
  const [model, setModel] = useState('cartgeist/supervisor-v2');
  const [parentId, setParentId] = useState('agent-supervisor');
  const [systemPrompt, setSystemPrompt] = useState(
    'Operate strictly within assigned organization scope. Escalate financial mutations >= $100 to HITL.'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const created = createAgent({
      name,
      role,
      category,
      description: description.trim() || `Custom specialist agent for ${role.toLowerCase()}.`,
      model,
      systemPrompt,
      parentId,
    });
    router.push(`/agents_and_tools/${created.id}`);
  };

  return (
    <AppShell
      title="Create Specialist Agent"
      subtitle="Register a new child specialist under CartGeist Supervisor with scoped MCP tools."
      actions={
        <Link
          href="/agents_and_tools"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] text-xs font-semibold text-[var(--cg-ink)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Roster</span>
        </Link>
      }
    >
      <div className="max-w-2xl rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
            <Bot className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[var(--cg-ink)]">Specialist Configuration</h2>
            <p className="text-xs text-[var(--cg-secondary)]">
              Automatically receives a default read inspection tool and appears in the Hierarchy Graph.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--cg-ink)] mb-1">Agent Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Logistics & Customs Agent"
                className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-sm text-[var(--cg-ink)] focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--cg-ink)] mb-1">Domain Role</label>
              <input
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-sm text-[var(--cg-ink)] focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--cg-ink)] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SpecialistAgent['category'])}
                className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-xs text-[var(--cg-ink)]"
              >
                <option value="commerce">Commerce</option>
                <option value="growth">Growth</option>
                <option value="crm_analytics">CRM &amp; Analytics</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--cg-ink)] mb-1">Parent Node</label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-xs text-[var(--cg-ink)]"
              >
                {snapshot.agents.slice(0, 6).map((ag) => (
                  <option key={ag.id} value={ag.id}>
                    {ag.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--cg-ink)] mb-1">Model</label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-xs text-[var(--cg-ink)]"
              >
                {SUPPORTED_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--cg-ink)] mb-1">
              Capability Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tracks carrier delays, customs holds, and supplier purchase orders."
              className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] p-3 text-xs text-[var(--cg-ink)]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--cg-ink)] mb-1">
              System Instructions
            </label>
            <textarea
              rows={3}
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] p-3 font-mono text-xs text-[var(--cg-ink)]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Link
              href="/agents_and_tools"
              className="px-4 py-2 rounded-lg border border-[var(--cg-border)] text-xs font-semibold text-[var(--cg-secondary)]"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)] text-xs font-semibold cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Create Specialist</span>
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
