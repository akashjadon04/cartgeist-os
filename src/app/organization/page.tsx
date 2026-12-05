'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  Check,
  Plus,
  Trash2,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useWorkspace } from '@/components/WorkspaceProvider';
import type { OrganizationMember } from '@/lib/types';

export default function OrganizationPage() {
  const {
    snapshot,
    activeOrg,
    setActiveOrgId,
    inviteOrgMember,
    updateOrgMemberRole,
    removeOrgMember,
    updateProfile,
  } = useWorkspace();

  const [inviteOpenForOrg, setInviteOpenForOrg] = useState<string | null>(null);
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<OrganizationMember['role']>('Operator');

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profName, setProfName] = useState(snapshot.profile.name);
  const [profTitle, setProfTitle] = useState(snapshot.profile.title);
  const [profLocation, setProfLocation] = useState(snapshot.profile.location);
  const [profileSaved, setProfileSaved] = useState(false);

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteOpenForOrg || !memberName.trim() || !memberEmail.trim()) return;
    inviteOrgMember(inviteOpenForOrg, {
      name: memberName,
      email: memberEmail,
      role: memberRole,
    });
    setMemberName('');
    setMemberEmail('');
    setInviteOpenForOrg(null);
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: profName.trim() || 'Akash Jadon',
      title: profTitle.trim() || 'AI Agent & Automation Engineer',
      location: profLocation.trim() || 'India (Remote)',
    });
    setProfileSaved(true);
    setTimeout(() => {
      setProfileSaved(false);
      setProfileModalOpen(false);
    }, 800);
  };

  return (
    <AppShell
      title="Organization"
      subtitle="TENANCY · Multi-tenant brand scopes, operator RBAC permissions, credit allocations, and profile controls."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] text-xs font-semibold text-[var(--cg-ink)] hover:border-[var(--cg-border-strong)] cursor-pointer"
          >
            <UserCog className="w-3.5 h-3.5 text-emerald-400" />
            <span>Update Profile</span>
          </button>
          <Link
            href="/organization/create"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)] text-xs font-semibold hover:opacity-90"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Organization</span>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Organizations Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {snapshot.organizations.map((org) => {
            const isActive = org.id === activeOrg.id;
            const pct = Math.min(100, Math.round((org.usedCredits / org.totalCredits) * 100));
            return (
              <div
                key={org.id}
                className={`rounded-xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isActive
                    ? 'border-emerald-500/60 bg-[var(--cg-surface)]'
                    : 'border-[var(--cg-border)] bg-[var(--cg-surface)]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[var(--cg-elevated)] border border-[var(--cg-border)] flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5 text-[var(--cg-ink)]" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-base font-semibold text-[var(--cg-ink)] break-words">
                            {org.name}
                          </h2>
                          {isActive && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                              ACTIVE SCOPE
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[var(--cg-secondary)] break-words">
                          {org.industry} · {org.domain}
                        </div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-[var(--cg-elevated)] border border-[var(--cg-border)] text-[10px] font-mono text-[var(--cg-secondary)] shrink-0">
                      {org.plan}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-[var(--cg-elevated)] border border-[var(--cg-border)]">
                      <div className="text-[10px] font-mono text-[var(--cg-muted)]">MEMBERS</div>
                      <div className="font-semibold text-[var(--cg-ink)] mt-0.5">{org.members.length}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[var(--cg-elevated)] border border-[var(--cg-border)]">
                      <div className="text-[10px] font-mono text-[var(--cg-muted)]">CREDITS USED</div>
                      <div className="font-semibold text-[var(--cg-ink)] mt-0.5">{pct}%</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[var(--cg-elevated)] border border-[var(--cg-border)]">
                      <div className="text-[10px] font-mono text-[var(--cg-muted)]">CURRENCY</div>
                      <div className="font-semibold text-[var(--cg-ink)] mt-0.5">{org.currency}</div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--cg-border)]">
                  <div className="flex items-center gap-2 flex-wrap">
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => setActiveOrgId(org.id)}
                        className="px-3 py-1.5 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] text-xs font-semibold text-[var(--cg-ink)] hover:border-emerald-500 cursor-pointer"
                      >
                        Switch Scope
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setInviteOpenForOrg(org.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] text-xs font-semibold text-[var(--cg-ink)] hover:border-emerald-500 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Invite</span>
                    </button>
                  </div>
                  <Link
                    href={`/organization/${org.id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)] text-xs font-semibold hover:opacity-90"
                  >
                    <span>Manage Tenant</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Active Organization Members Quick Table */}
        <section className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-[var(--cg-ink)]">
                {activeOrg.name} — Team Roster ({activeOrg.members.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setInviteOpenForOrg(activeOrg.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)] text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add Member</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--cg-border)] text-[11px] font-mono uppercase text-[var(--cg-muted)]">
                  <th className="py-2.5 pr-4">Operator</th>
                  <th className="py-2.5 pr-4">Email</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cg-border)]">
                {activeOrg.members.map((member) => (
                  <tr key={member.id}>
                    <td className="py-3 pr-4 font-semibold text-[var(--cg-ink)]">{member.name}</td>
                    <td className="py-3 pr-4 font-mono text-[var(--cg-secondary)]">{member.email}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ${
                          member.status === 'Active'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                        }`}
                      >
                        {member.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        aria-label={`Role for ${member.name}`}
                        value={member.role}
                        onChange={(e) =>
                          updateOrgMemberRole(
                            activeOrg.id,
                            member.id,
                            e.target.value as OrganizationMember['role']
                          )
                        }
                        className="rounded-md border border-[var(--cg-border)] bg-[var(--cg-elevated)] px-2 py-1 text-xs font-medium text-[var(--cg-ink)]"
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
                        onClick={() => removeOrgMember(activeOrg.id, member.id)}
                        disabled={activeOrg.members.length <= 1}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-rose-400 hover:bg-rose-500/10 disabled:opacity-35 cursor-pointer"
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
        </section>
      </div>

      {/* Invite Members Modal */}
      {inviteOpenForOrg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setInviteOpenForOrg(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-[var(--cg-surface)] border border-[var(--cg-border)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[var(--cg-ink)]">
                Invite Organization Member
              </h3>
              <button
                type="button"
                onClick={() => setInviteOpenForOrg(null)}
                className="p-1 rounded-md text-[var(--cg-secondary)] hover:bg-[var(--cg-elevated)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleInviteSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[var(--cg-secondary)] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Priya Sharma"
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] px-3 py-2 text-sm text-[var(--cg-ink)] focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--cg-secondary)] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="priya@akashworks.online"
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] px-3 py-2 text-sm text-[var(--cg-ink)] focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--cg-secondary)] mb-1">
                  Scoped Role
                </label>
                <select
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value as OrganizationMember['role'])}
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] px-3 py-2 text-sm text-[var(--cg-ink)] focus:outline-none focus:border-emerald-500"
                >
                  <option value="Admin">Admin</option>
                  <option value="Operator">Operator</option>
                  <option value="Viewer">Viewer</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInviteOpenForOrg(null)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] text-xs font-semibold text-[var(--cg-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)] text-xs font-semibold cursor-pointer"
                >
                  Send Invite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Profile Modal */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setProfileModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-[var(--cg-surface)] border border-[var(--cg-border)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[var(--cg-ink)]">
                Update Operator Profile
              </h3>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="p-1 rounded-md text-[var(--cg-secondary)] hover:bg-[var(--cg-elevated)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleProfileSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[var(--cg-secondary)] mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] px-3 py-2 text-sm text-[var(--cg-ink)] focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--cg-secondary)] mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={profTitle}
                  onChange={(e) => setProfTitle(e.target.value)}
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] px-3 py-2 text-sm text-[var(--cg-ink)] focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--cg-secondary)] mb-1">
                  Location
                </label>
                <input
                  type="text"
                  required
                  value={profLocation}
                  onChange={(e) => setProfLocation(e.target.value)}
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] px-3 py-2 text-sm text-[var(--cg-ink)] focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] text-xs font-semibold text-[var(--cg-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)] text-xs font-semibold cursor-pointer"
                >
                  {profileSaved && <Check className="w-3.5 h-3.5 text-emerald-500" />}
                  <span>{profileSaved ? 'Saved' : 'Save Profile'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
