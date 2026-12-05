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
  const [brandVoice, setBrandVoice] = useState(
    'Editorial precision, crisp evidence, transparent pricing.'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const created = createOrganization({
      name: name.trim(),
      industry: industry.trim(),
      domain: domain.trim() || `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.akashworks.online`,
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
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light text-xs font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Organizations</span>
        </Link>
      }
    >
      <div className="max-w-2xl rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-6 space-y-5 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#0056D2]/15 flex items-center justify-center">
            <Building2 className="w-4 h-4 text-[#0056D2] dark:text-primary" />
          </div>
          <div>
            <h2 className="text-sm font-semibold">Tenant Specification</h2>
            <p className="text-xs text-text-muted-lm dark:text-text-muted">
              Immediately switches active workspace scope upon creation.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1.5">Organization Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Kanso Roast Studio"
              className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5">Industry Vertical</label>
              <input
                type="text"
                required
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Primary Storefront Domain</label>
              <input
                type="text"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="shop.akashworks.online"
                className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">Control Plane Tier</label>
            <select
              value={plan}
              onChange={(e) => setPlan(e.target.value)}
              className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3.5 py-2.5 text-sm"
            >
              <option value="Enterprise Control Plane">Enterprise Control Plane (50k credits)</option>
              <option value="Growth Sandbox">Growth Sandbox (25k credits)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">Brand Voice &amp; Policy Guideline</label>
            <textarea
              rows={3}
              value={brandVoice}
              onChange={(e) => setBrandVoice(e.target.value)}
              className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Link
              href="/organization"
              className="px-4 py-2 rounded-lg border border-border-lm dark:border-border text-xs font-semibold"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0056D2] hover:bg-[#0044A8] text-white text-xs font-semibold cursor-pointer"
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
