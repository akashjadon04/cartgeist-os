'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Bot,
  Building2,
  ChevronDown,
  FolderOpen,
  GitBranch,
  KeyRound,
  LayoutGrid,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PanelLeft,
  ShieldCheck,
  Sun,
  UserCircle2,
  UserPlus,
  X,
} from 'lucide-react';
import { CartGeistLogoMark } from './AppIcons';
import { useWorkspace } from './WorkspaceProvider';

const TOP_NAV = [
  { href: '/', label: 'Dashboard', icon: LayoutGrid },
  { href: '/organization', label: 'Organization', icon: Building2 },
];

const OPS_NAV = [
  { href: '/workflows', label: 'Workflows', icon: GitBranch },
  { href: '/chat', label: 'Chat', icon: MessageSquare },
  { href: '/assets', label: 'Assets', icon: FolderOpen },
  { href: '/secrets', label: 'Secrets & Integrations', icon: KeyRound },
  { href: '/agents_and_tools', label: 'Agents & Tools', icon: Bot },
  { href: '/guardrails', label: 'Guardrails & Evals', icon: ShieldCheck },
  { href: '/analytics', label: 'Analytics', icon: Activity },
];

export function AppShell({
  title,
  subtitle,
  actions,
  children,
  hideHeaderTitle = false,
}: {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  hideHeaderTitle?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { snapshot, activeOrg, setActiveOrgId, signOut, inviteOrgMember, theme, toggleTheme } =
    useWorkspace();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'Operator' | 'Admin' | 'Viewer'>('Operator');

  const pendingHitlCount = snapshot.hitlQueue.filter((h) => h.status === 'pending').length;
  const initials = snapshot.profile.name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2);

  const isNavActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim()) return;
    inviteOrgMember(activeOrg.id, {
      name: inviteName.trim(),
      email: inviteEmail.trim(),
      role: inviteRole,
    });
    setInviteName('');
    setInviteEmail('');
    setInviteOpen(false);
  };

  return (
    <div className="min-h-screen bg-[var(--cg-bg)] text-[var(--cg-ink)] flex">
      {/* Desktop Left Sidebar matching exact dark shadcn Console aesthetic */}
      {!sidebarCollapsed && (
        <aside className="hidden lg:flex lg:flex-col lg:w-[238px] lg:shrink-0 border-r border-[var(--cg-border)] bg-[var(--cg-sidebar)]">
          <div className="h-14 px-4 flex items-center gap-2.5 border-b border-[var(--cg-border)]">
            <Link href="/" className="flex items-center gap-2.5 min-w-0">
              <CartGeistLogoMark size={24} />
              <span className="text-[15px] font-bold tracking-tight text-[var(--cg-ink)] truncate">
                CartGeist OS
              </span>
            </Link>
          </div>

          <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
            {TOP_NAV.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13.5px] font-medium transition-colors ${
                    active
                      ? 'bg-[var(--cg-elevated)] text-[var(--cg-ink)]'
                      : 'text-[var(--cg-secondary)] hover:bg-[var(--cg-elevated)]/60 hover:text-[var(--cg-ink)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}

            <div className="my-2.5 border-t border-[var(--cg-border)]" />

            {OPS_NAV.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.href);
              const showBadge = item.href === '/guardrails' && pendingHitlCount > 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13.5px] font-medium transition-colors ${
                    active
                      ? 'bg-[var(--cg-elevated)] text-[var(--cg-ink)]'
                      : 'text-[var(--cg-secondary)] hover:bg-[var(--cg-elevated)]/60 hover:text-[var(--cg-ink)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {showBadge && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-amber-500/20 text-amber-400 border border-amber-500/40 shrink-0">
                      {pendingHitlCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Compact Operator Footer */}
          <div className="p-2.5 border-t border-[var(--cg-border)] space-y-2">
            <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-[var(--cg-surface)] border border-[var(--cg-border)]">
              <Link href="/profile" className="flex items-center gap-2 min-w-0 flex-1">
                <UserCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--cg-ink)] truncate">
                    {snapshot.profile.name}
                  </div>
                  <div className="text-[10px] text-emerald-400 font-mono truncate">
                    {snapshot.sessionSignedIn ? 'Verified Session' : 'Sandbox Guest'}
                  </div>
                </div>
              </Link>
              <button
                type="button"
                title="Sign Out"
                onClick={async () => {
                  await signOut();
                  router.push('/signin');
                }}
                className="p-1 rounded-md text-[var(--cg-muted)] hover:text-rose-400 transition-colors shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="px-1.5 flex items-center justify-between text-[10px] font-mono text-[var(--cg-muted)]">
              <span>MIT © 2026 Akash Jadon</span>
              <Link href="/signin" className="hover:text-[var(--cg-ink)] underline">
                Auth
              </Link>
            </div>
          </div>
        </aside>
      )}

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative z-10 w-64 max-w-[85vw] bg-[var(--cg-sidebar)] border-r border-[var(--cg-border)] flex flex-col h-full">
            <div className="h-14 px-4 border-b border-[var(--cg-border)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CartGeistLogoMark size={22} />
                <span className="text-sm font-bold text-[var(--cg-ink)]">CartGeist OS</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 rounded-md text-[var(--cg-secondary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {[...TOP_NAV, ...OPS_NAV].map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${
                      active
                        ? 'bg-[var(--cg-elevated)] text-[var(--cg-ink)]'
                        : 'text-[var(--cg-secondary)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Bar matching exact PulseOps Header Bar */}
        <header className="h-14 px-4 sm:px-5 border-b border-[var(--cg-border)] bg-[var(--cg-bg)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Open Mobile Navigation"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-secondary)]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Toggle Sidebar"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="hidden lg:inline-flex p-1.5 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-secondary)] hover:text-[var(--cg-ink)] cursor-pointer"
            >
              <PanelLeft className="w-4 h-4" />
            </button>

            <div className="relative">
              <select
                aria-label="Active Organization"
                value={activeOrg.id}
                onChange={(e) => setActiveOrgId(e.target.value)}
                className="appearance-none rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3 py-1.5 pr-8 text-xs font-medium text-[var(--cg-ink)] focus:outline-none focus:border-[var(--cg-border-strong)] cursor-pointer"
              >
                {snapshot.organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--cg-secondary)] pointer-events-none absolute right-2.5 top-2" />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Toggle Theme"
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-secondary)] hover:text-[var(--cg-ink)] cursor-pointer"
            >
              {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <Link
              href="/profile"
              title="Operator Profile"
              className="hidden sm:inline-flex items-center justify-center h-8 w-8 rounded-full border border-[var(--cg-border)] bg-[var(--cg-elevated)] text-[11px] font-bold text-[var(--cg-ink)]"
            >
              {initials}
            </Link>

            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] text-xs font-medium text-[var(--cg-ink)] hover:bg-[var(--cg-elevated)] cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Invite</span>
            </button>

            <Link
              href="/profile"
              aria-label="Operator Account"
              className="inline-flex items-center justify-center h-8 w-8 rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
            >
              <UserCircle2 className="w-4 h-4" />
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {!hideHeaderTitle && title && (
            <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--cg-ink)]">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-sm text-[var(--cg-secondary)] mt-1 max-w-2xl">{subtitle}</p>
                )}
              </div>
              {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Invite Operator Modal */}
      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--cg-ink)]">
                Invite Operator to {activeOrg.name}
              </h3>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="text-[var(--cg-secondary)] hover:text-[var(--cg-ink)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleInvite} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--cg-ink)] mb-1">
                  Operator Name
                </label>
                <input
                  required
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Riya Sharma"
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-sm text-[var(--cg-ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--cg-ink)] mb-1">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="riya@akashworks.online"
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-sm text-[var(--cg-ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--cg-ink)] mb-1">
                  Role
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as 'Operator' | 'Admin' | 'Viewer')}
                  className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-bg)] px-3 py-2 text-sm text-[var(--cg-ink)]"
                >
                  <option value="Operator">Operator</option>
                  <option value="Admin">Admin</option>
                  <option value="Viewer">Viewer</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--cg-border)] text-xs font-semibold text-[var(--cg-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)] text-xs font-semibold"
                >
                  Send Invite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
