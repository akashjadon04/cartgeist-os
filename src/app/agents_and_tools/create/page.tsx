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
      description:
        description.trim() || `Custom specialist agent for ${role.toLowerCase()}.`,
      model,
      systemPrompt,
      parentId,
    });
    router.push(`/agents_and_tools/${created.id}`);
  };

  return (
    <AppShell
      title="Create Specialist Agent"
      subtitle="Register a new child specialist under CartGeist Supervisor with scoped tools."
      actions={
        <Link
          href="/agents_and_tools"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E2D8] bg-white text-xs font-semibold text-[#141413]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Roster</span>
        </Link>
      }
    >
      <div className="max-w-2xl rounded-2xl border border-[#E6E2D8] bg-white p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center">
            <Bot className="w-4 h-4 text-[#059669]" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#141413]">Specialist Configuration</h2>
            <p className="text-xs text-[#5C5A54]">
              Automatically receives a default read inspection tool and appears in the Hierarchy Graph.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Agent Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Logistics & Customs Agent"
                className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:bg-white focus:outline-none focus:border-[#059669]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Domain Role</label>
              <input
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:bg-white focus:outline-none focus:border-[#059669]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Cluster Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SpecialistAgent['category'])}
                className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm"
              >
                <option value="commerce">Commerce</option>
                <option value="growth">Growth</option>
                <option value="crm_analytics">CRM &amp; Analytics</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Supervisor Parent</label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm"
              >
                {snapshot.agents.slice(0, 6).map((ag) => (
                  <option key={ag.id} value={ag.id}>
                    {ag.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Model</label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm"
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
            <label className="block text-xs font-semibold mb-1">Capability Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tracks carrier delays, customs holds, and supplier purchase orders."
              className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:bg-white focus:outline-none focus:border-[#059669]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">System Instructions</label>
            <textarea
              rows={3}
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:bg-white focus:outline-none focus:border-[#059669]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Link
              href="/agents_and_tools"
              className="px-4 py-2 rounded-lg border border-[#E6E2D8] text-xs font-semibold text-[#5C5A54]"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857]"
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
