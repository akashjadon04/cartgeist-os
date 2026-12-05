'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  CreditCard,
  Globe,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useWorkspace } from '@/components/WorkspaceProvider';
import type { OrganizationMember } from '@/lib/types';

export default function OrganizationDetailPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = use(params);
  const {
    snapshot,
    hydrated,
    updateOrganization,
    inviteOrgMember,
    updateOrgMemberRole,
    removeOrgMember,
  } = useWorkspace();

  const org = snapshot.organizations.find((o) => o.id === orgId) ?? snapshot.organizations[0];
  const [tab, setTab] = useState<'members' | 'business' | 'licenses'>('members');

  const [inviteOpen, setInviteOpen] = useState(false);
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<OrganizationMember['role']>('Operator');

  const [industry, setIndustry] = useState(org.industry);
  const [domain, setDomain] = useState(org.domain);
  const [currency, setCurrency] = useState(org.currency);
  const [timezone, setTimezone] = useState(org.timezone);
  const [brandVoice, setBrandVoice] = useState(org.brandVoice);
  const [targetAudience, setTargetAudience] = useState(org.targetAudience);
  const [savedBusiness, setSavedBusiness] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    setIndustry(org.industry);
    setDomain(org.domain);
    setCurrency(org.currency);
    setTimezone(org.timezone);
    setBrandVoice(org.brandVoice);
    setTargetAudience(org.targetAudience);
  }, [hydrated, org.id, org.industry, org.domain, org.currency, org.timezone, org.brandVoice, org.targetAudience]);

  const handleSaveBusiness = (e: React.FormEvent) => {
    e.preventDefault();
    updateOrganization(org.id, {
      industry,
      domain,
      currency,
      timezone,
      brandVoice,
      targetAudience,
    });
    setSavedBusiness(true);
    setTimeout(() => setSavedBusiness(false), 1800);
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim() || !memberEmail.trim()) return;
    inviteOrgMember(org.id, { name: memberName, email: memberEmail, role: memberRole });
    setMemberName('');
    setMemberEmail('');
    setInviteOpen(false);
  };

  const pct = Math.min(100, Math.round((org.usedCredits / org.totalCredits) * 100));
  const breakdownItems = [
    { label: 'Agent Orchestration Runs', value: org.creditBreakdown.agentRuns, color: 'bg-[#0056D2]' },
    { label: 'Scoped MCP Tool Calls', value: org.creditBreakdown.toolCalls, color: 'bg-emerald-500' },
    { label: 'n8n Webhook Executions', value: org.creditBreakdown.workflows, color: 'bg-amber-500' },
    { label: 'Guardrail & Eval Suites', value: org.creditBreakdown.evals, color: 'bg-violet-500' },
  ];

  return (
    <AppShell
      title={org.name}
      subtitle={`${org.industry} · ${org.domain} · ${org.plan}`}
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/organization"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </Link>
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0056D2] hover:bg-[#0044A8] text-white text-xs font-semibold cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Invite Members</span>
          </button>
        </div>
      }
    >
      <div className="space-y-5 pb-8">
        {/* Tabs */}
        <div className="inline-flex flex-wrap rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-1 gap-1">
          <button
            type="button"
            onClick={() => setTab('members')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'members'
                ? 'bg-[#0056D2] text-white'
                : 'text-text-muted-lm dark:text-text-muted hover:text-text-lm dark:hover:text-text'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Members ({org.members.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('business')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'business'
                ? 'bg-[#0056D2] text-white'
                : 'text-text-muted-lm dark:text-text-muted hover:text-text-lm dark:hover:text-text'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Business Profile</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('licenses')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'licenses'
                ? 'bg-[#0056D2] text-white'
                : 'text-text-muted-lm dark:text-text-muted hover:text-text-lm dark:hover:text-text'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Licenses &amp; Quotas</span>
          </button>
        </div>

        {/* Members Tab */}
        {tab === 'members' && (
          <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Scoped Operators</h2>
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light text-xs font-semibold hover:border-[#0056D2] cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 text-[#0056D2] dark:text-primary" />
                <span>Add Operator</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border-lm dark:border-border text-[11px] font-mono uppercase text-text-muted-lm dark:text-text-muted">
                    <th className="py-2.5 pr-4">Name</th>
                    <th className="py-2.5 pr-4">Email</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-lm/50 dark:divide-border">
                  {org.members.map((m) => (
                    <tr key={m.id}>
                      <td className="py-3 pr-4 font-semibold">{m.name}</td>
                      <td className="py-3 pr-4 font-mono text-text-muted-lm dark:text-text-muted">{m.email}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ${
                            m.status === 'Active'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <select
                          value={m.role}
                          onChange={(e) =>
                            updateOrgMemberRole(org.id, m.id, e.target.value as OrganizationMember['role'])
                          }
                          className="rounded-md border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-2 py-1 text-xs"
                        >
                          <option value="Owner">Owner</option>
                          <option value="Admin">Admin</option>
                          <option value="Operator">Operator</option>
                          <option value="Viewer">Viewer</option>
                        </select>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => removeOrgMember(org.id, m.id)}
                          disabled={org.members.length <= 1}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-rose-500 hover:bg-rose-500/10 disabled:opacity-35 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Business Profile Tab */}
        {tab === 'business' && (
          <form
            onSubmit={handleSaveBusiness}
            className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-6 max-w-3xl space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Industry Vertical</label>
                <input
                  type="text"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Storefront Domain</label>
                <input
                  type="text"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Reporting Currency</label>
                <input
                  type="text"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Default Timezone</label>
                <input
                  type="text"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Brand Voice</label>
              <textarea
                rows={2}
                value={brandVoice}
                onChange={(e) => setBrandVoice(e.target.value)}
                className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Target Customer Segment</label>
              <textarea
                rows={2}
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0056D2] hover:bg-[#0044A8] text-white text-xs font-semibold cursor-pointer"
              >
                {savedBusiness && <Check className="w-3.5 h-3.5" />}
                <span>{savedBusiness ? 'Business Profile Updated' : 'Save Business Profile'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Licenses & Quotas Tab */}
        {tab === 'licenses' && (
          <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-6 space-y-5 max-w-3xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold">{org.plan}</h2>
                <p className="text-xs text-text-muted-lm dark:text-text-muted">
                  {org.usedCredits.toLocaleString('en-US')} of {org.totalCredits.toLocaleString('en-US')} credits consumed ({pct}%)
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#0056D2]/15 border border-[#0056D2]/30 text-xs font-mono font-semibold text-[#0056D2] dark:text-primary">
                15+ Specialists Included · MIT Core
              </span>
            </div>

            <div className="h-2.5 rounded-full bg-bg-lm dark:bg-bg-light overflow-hidden">
              <div className="h-full bg-[#0056D2] rounded-full" style={{ width: `${pct}%` }} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {breakdownItems.map((item) => {
                const share = org.usedCredits > 0 ? Math.round((item.value / org.usedCredits) * 100) : 0;
                return (
                  <div
                    key={item.label}
                    className="p-3.5 rounded-xl border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">{item.label}</span>
                      <span className="font-mono text-text-muted-lm dark:text-text-muted">{share}%</span>
                    </div>
                    <div className="text-lg font-semibold">{item.value.toLocaleString('en-US')} credits</div>
                    <div className="h-1.5 rounded-full bg-border-lm/40 dark:bg-border overflow-hidden">
                      <div className={`h-full ${item.color}`} style={{ width: `${share}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Invite Modal */}
      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
          <div className="relative z-10 w-full max-w-md rounded-xl bg-bg-light-lm dark:bg-bg border border-border-lm dark:border-border p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Invite Member to {org.name}</h3>
              <button type="button" onClick={() => setInviteOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleInvite} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Role</label>
                <select
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value as OrganizationMember['role'])}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
                >
                  <option value="Admin">Admin</option>
                  <option value="Operator">Operator</option>
                  <option value="Viewer">Viewer</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-border-lm dark:border-border text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0056D2] text-white text-xs font-semibold cursor-pointer"
                >
                  Add Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
