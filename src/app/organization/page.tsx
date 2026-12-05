'use client';

import React, { useEffect, useState } from 'react';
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
    hydrated,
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

  useEffect(() => {
    if (!hydrated) return;
    setProfName(snapshot.profile.name);
    setProfTitle(snapshot.profile.title);
    setProfLocation(snapshot.profile.location);
  }, [hydrated, snapshot.profile.name, snapshot.profile.title, snapshot.profile.location]);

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
      subtitle="Multi-tenant brand scopes, operator RBAC permissions, credit allocations, and team management."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light text-xs font-semibold cursor-pointer"
          >
            <UserCog className="w-3.5 h-3.5 text-[#0056D2] dark:text-primary" />
            <span>Update Profile</span>
          </button>
          <Link
            href="/organization/create"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0056D2] hover:bg-[#0044A8] text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Organization</span>
          </Link>
        </div>
      }
    >
      <div className="space-y-6 pb-8">
        {/* Organizations Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {snapshot.organizations.map((org) => {
            const isActive = org.id === activeOrg.id;
            const pct = Math.min(100, Math.round((org.usedCredits / org.totalCredits) * 100));
            return (
              <div
                key={org.id}
                className={`rounded-xl border-2 p-5 flex flex-col justify-between gap-4 bg-bg-light-lm dark:bg-bg transition-colors ${
                  isActive ? 'border-[#0056D2] shadow-md shadow-[#0056D2]/10' : 'border-border-lm dark:border-border'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-bg-lm dark:bg-bg-light border border-border-lm dark:border-border flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5 text-[#0056D2] dark:text-primary" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-base font-semibold break-words">{org.name}</h2>
                          {isActive && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#0056D2]/15 text-[#0056D2] dark:text-primary border border-[#0056D2]/30">
                              ACTIVE SCOPE
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-text-muted-lm dark:text-text-muted break-words">
                          {org.industry} · {org.domain}
                        </div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-bg-lm dark:bg-bg-light border border-border-lm dark:border-border text-[10px] font-mono shrink-0">
                      {org.plan}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-bg-lm dark:bg-bg-light border border-border-lm/70 dark:border-border">
                      <div className="text-[10px] font-mono text-text-muted-lm dark:text-text-muted">MEMBERS</div>
                      <div className="font-semibold mt-0.5">{org.members.length}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-bg-lm dark:bg-bg-light border border-border-lm/70 dark:border-border">
                      <div className="text-[10px] font-mono text-text-muted-lm dark:text-text-muted">CREDITS USED</div>
                      <div className="font-semibold mt-0.5">{pct}%</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-bg-lm dark:bg-bg-light border border-border-lm/70 dark:border-border">
                      <div className="text-[10px] font-mono text-text-muted-lm dark:text-text-muted">CURRENCY</div>
                      <div className="font-semibold mt-0.5">{org.currency}</div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border-lm/70 dark:border-border">
                  <div className="flex items-center gap-2 flex-wrap">
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => setActiveOrgId(org.id)}
                        className="px-3 py-1.5 rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light text-xs font-semibold hover:border-[#0056D2] cursor-pointer"
                      >
                        Switch Scope
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setInviteOpenForOrg(org.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light text-xs font-semibold hover:border-[#0056D2] cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Invite</span>
                    </button>
                  </div>
                  <Link
                    href={`/organization/${org.id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0056D2] hover:bg-[#0044A8] text-white text-xs font-semibold"
                  >
                    <span>Manage Tenant</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Team Roster */}
        <section className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-5 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0056D2] dark:text-primary" />
              <h2 className="text-sm font-semibold">
                {activeOrg.name} — Team Roster ({activeOrg.members.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setInviteOpenForOrg(activeOrg.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0056D2] text-white text-xs font-semibold cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add Member</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border-lm dark:border-border text-[11px] font-mono uppercase text-text-muted-lm dark:text-text-muted">
                  <th className="py-2.5 pr-4">Operator</th>
                  <th className="py-2.5 pr-4">Email</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-lm/50 dark:divide-border">
                {activeOrg.members.map((member) => (
                  <tr key={member.id}>
                    <td className="py-3 pr-4 font-semibold">{member.name}</td>
                    <td className="py-3 pr-4 font-mono text-text-muted-lm dark:text-text-muted">{member.email}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ${
                          member.status === 'Active'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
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
                        className="rounded-md border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-2 py-1 text-xs font-medium"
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
        </section>
      </div>

      {/* Invite Members Modal */}
      {inviteOpenForOrg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
          <div className="relative z-10 w-full max-w-md rounded-xl bg-bg-light-lm dark:bg-bg border border-border-lm dark:border-border p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Invite Organization Member</h3>
              <button type="button" onClick={() => setInviteOpenForOrg(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleInviteSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Priya Sharma"
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="priya@akashworks.online"
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Scoped Role</label>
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
                  onClick={() => setInviteOpenForOrg(null)}
                  className="px-3.5 py-2 rounded-lg border border-border-lm dark:border-border text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0056D2] text-white text-xs font-semibold cursor-pointer"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
          <div className="relative z-10 w-full max-w-md rounded-xl bg-bg-light-lm dark:bg-bg border border-border-lm dark:border-border p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Update Operator Profile</h3>
              <button type="button" onClick={() => setProfileModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleProfileSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium mb-1">Display Name</label>
                <input
                  type="text"
                  required
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={profTitle}
                  onChange={(e) => setProfTitle(e.target.value)}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Location</label>
                <input
                  type="text"
                  required
                  value={profLocation}
                  onChange={(e) => setProfLocation(e.target.value)}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-border-lm dark:border-border text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0056D2] text-white text-xs font-semibold cursor-pointer"
                >
                  {profileSaved && <Check className="w-3.5 h-3.5" />}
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
