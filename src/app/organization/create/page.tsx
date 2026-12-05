'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Building2, Check } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useWorkspace } from '@/components/WorkspaceProvider';

export default function CreateOrganizationPage() {
  const router = useRouter();
  const { createOrganization } = useWorkspace();
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('Specialty Commerce & D2C');
  const [domain, setDomain] = useState('');
  const [plan, setPlan] = useState('Enterprise Control Plane');
  const [brandVoice, setBrandVoice] = useState('Editorial precision, crisp evidence, transparent pricing.');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const created = createOrganization({
      name: name.trim(),
      industry: industry.trim(),
      domain: domain.trim() || `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.example`,
      plan,
      brandVoice,
    });
    router.push(`/organization/${created.id}`);
  };

  return (
    <AppShell
      title="Create Organization"
      subtitle="Provision a new multi-tenant commerce scope with isolated secrets, credits, and agent guardrails."
      actions={
        <Link
          href="/organization"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E2D8] bg-white text-xs font-semibold text-[#141413]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Organizations</span>
        </Link>
      }
    >
      <div className="max-w-2xl rounded-2xl border border-[#E6E2D8] bg-white p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center">
            <Building2 className="w-4 h-4 text-[#059669]" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#141413]">Tenant Specification</h2>
            <p className="text-xs text-[#5C5A54]">Immediately switches active workspace scope upon creation.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Organization Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Kanso Roast Studio"
              className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#059669] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Industry Vertical</label>
              <input
                type="text"
                required
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#059669] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Primary Storefront Domain</label>
              <input
                type="text"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="shop.kansoroast.example"
                className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#059669] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Control Plane Tier</label>
            <select
              value={plan}
              onChange={(e) => setPlan(e.target.value)}
              className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#059669]"
            >
              <option value="Enterprise Control Plane">Enterprise Control Plane (50k credits)</option>
              <option value="Growth Sandbox">Growth Sandbox (25k credits)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Brand Voice &amp; Policy Guideline</label>
            <textarea
              rows={3}
              value={brandVoice}
              onChange={(e) => setBrandVoice(e.target.value)}
              className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#059669] focus:bg-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Link
              href="/organization"
              className="px-4 py-2 rounded-lg border border-[#E6E2D8] text-xs font-semibold text-[#5C5A54]"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857]"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Create &amp; Activate Organization</span>
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
