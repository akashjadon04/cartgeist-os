'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  Check,
  Edit3,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useWorkspace } from '@/components/WorkspaceProvider';
import type { OrganizationMember } from '@/lib/types';

export default function OrganizationListPage() {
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
    setMemberRole('Operator');
    setInviteOpenForOrg(null);
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: profName.trim() || snapshot.profile.name,
      title: profTitle.trim() || snapshot.profile.title,
      location: profLocation.trim() || snapshot.profile.location,
    });
    setProfileSaved(true);
    setTimeout(() => {
      setProfileSaved(false);
      setProfileModalOpen(false);
    }, 600);
  };

  return (
    <AppShell
      title="Organizations & Tenants"
      subtitle="Manage isolated commerce workspaces, operator permissions, business profiles, and credit allocations."
      actions={
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setProfName(snapshot.profile.name);
              setProfTitle(snapshot.profile.title);
              setProfLocation(snapshot.profile.location);
              setProfileModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E2D8] bg-white text-xs font-semibold text-[#141413] hover:border-[#141413]"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Update Profile</span>
          </button>
          <button
            type="button"
            onClick={() => setInviteOpenForOrg(activeOrg.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E2D8] bg-white text-xs font-semibold text-[#141413] hover:border-[#059669]"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#059669]" />
            <span>Invite Members</span>
          </button>
          <Link
            href="/organization/create"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141413] text-white text-xs font-semibold hover:bg-[#292926]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Organization</span>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {snapshot.organizations.map((org) => {
            const isActive = org.id === activeOrg.id;
            const pct = Math.min(100, Math.round((org.usedCredits / org.totalCredits) * 100));
            return (
              <div
                key={org.id}
                className={`rounded-2xl border bg-white p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isActive ? 'border-[#059669]' : 'border-[#E6E2D8]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#F2EFE8] border border-[#E6E2D8] flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5 text-[#141413]" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-base font-bold text-[#141413] break-words">
                            {org.name}
                          </h2>
                          {isActive && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]">
                              ACTIVE SCOPE
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#5C5A54] break-words">
                          {org.industry} · {org.domain}
                        </div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-[#F8F7F4] border border-[#E6E2D8] text-[10px] font-mono text-[#5C5A54] shrink-0">
                      {org.plan}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-[#F8F7F4] border border-[#E6E2D8]">
                      <div className="text-[10px] font-mono text-[#847F75]">MEMBERS</div>
                      <div className="font-bold text-[#141413] mt-0.5">{org.members.length}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#F8F7F4] border border-[#E6E2D8]">
                      <div className="text-[10px] font-mono text-[#847F75]">CREDITS USED</div>
                      <div className="font-bold text-[#141413] mt-0.5">{pct}%</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#F8F7F4] border border-[#E6E2D8]">
                      <div className="text-[10px] font-mono text-[#847F75]">CURRENCY</div>
                      <div className="font-bold text-[#141413] mt-0.5">{org.currency}</div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E6E2D8]">
                  <div className="flex items-center gap-2 flex-wrap">
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => setActiveOrgId(org.id)}
                        className="px-3 py-1.5 rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] text-xs font-semibold text-[#141413] hover:border-[#059669]"
                      >
                        Switch Scope
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setInviteOpenForOrg(org.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E6E2D8] bg-white text-xs font-semibold text-[#141413] hover:border-[#059669]"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Invite</span>
                    </button>
                  </div>
                  <Link
                    href={`/organization/${org.id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141413] text-white text-xs font-semibold hover:bg-[#292926]"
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
        <section className="rounded-2xl border border-[#E6E2D8] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#059669]" />
              <h2 className="text-sm font-bold text-[#141413]">
                {activeOrg.name} — Team Roster ({activeOrg.members.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setInviteOpenForOrg(activeOrg.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857]"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add Member</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E6E2D8] text-[11px] font-mono uppercase text-[#847F75]">
                  <th className="py-2.5 pr-4">Operator</th>
                  <th className="py-2.5 pr-4">Email</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E2D8]">
                {activeOrg.members.map((member) => (
                  <tr key={member.id}>
                    <td className="py-3 pr-4 font-semibold text-[#141413]">{member.name}</td>
                    <td className="py-3 pr-4 font-mono text-[#5C5A54]">{member.email}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ${
                          member.status === 'Active'
                            ? 'bg-[#ECFDF5] text-[#059669]'
                            : 'bg-[#FEF3C7] text-[#B45309]'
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
                        className="rounded-md border border-[#E6E2D8] bg-[#F8F7F4] px-2 py-1 text-xs font-medium text-[#141413]"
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
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-[#C2410C] hover:bg-[#FEF2F2] disabled:opacity-35"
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
            className="fixed inset-0 bg-[#141413]/45 backdrop-blur-[2px]"
            onClick={() => setInviteOpenForOrg(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white border border-[#E6E2D8] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#141413]">Invite Organization Member</h3>
              <button
                type="button"
                onClick={() => setInviteOpenForOrg(null)}
                className="p-1 rounded-md text-[#5C5A54] hover:bg-[#F2EFE8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleInviteSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Priya Sharma"
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="priya@akashworks.online"
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Scoped Role</label>
                <select
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value as OrganizationMember['role'])}
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:outline-none focus:border-[#059669]"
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
                  className="px-3.5 py-2 rounded-lg border border-[#E6E2D8] text-xs font-semibold text-[#5C5A54]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857]"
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
            className="fixed inset-0 bg-[#141413]/45 backdrop-blur-[2px]"
            onClick={() => setProfileModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white border border-[#E6E2D8] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#141413]">Update Operator Profile</h3>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="p-1 rounded-md text-[#5C5A54] hover:bg-[#F2EFE8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleProfileSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Display Name</label>
                <input
                  type="text"
                  required
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={profTitle}
                  onChange={(e) => setProfTitle(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Location</label>
                <input
                  type="text"
                  required
                  value={profLocation}
                  onChange={(e) => setProfLocation(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[#E6E2D8] text-xs font-semibold text-[#5C5A54]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#141413] text-white text-xs font-semibold"
                >
                  {profileSaved && <Check className="w-3.5 h-3.5 text-[#6EE7B7]" />}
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
