'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Bot,
  ChartNoAxesCombined,
  FolderInput,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircleMore,
  Moon,
  PanelLeft,
  ShieldCheck,
  Sun,
  UserCircle2,
  UserPlus,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { CartGeistLogoMark } from './AppIcons';
import { useWorkspace } from './WorkspaceProvider';

const MAIN_NAV = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/organization', label: 'Organization', icon: Users },
];

const OPS_NAV = [
  { href: '/workflows', label: 'Workflows', icon: Workflow },
  { href: '/chat', label: 'Chat', icon: MessageCircleMore },
  { href: '/assets', label: 'Assets', icon: FolderInput },
  { href: '/secrets', label: 'Secrets & Integrations', icon: KeyRound },
  { href: '/agents_and_tools', label: 'Agents & Tools', icon: Bot },
  { href: '/analytics', label: 'Analytics', icon: ChartNoAxesCombined },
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
  const {
    snapshot,
    activeOrg,
    activeRole,
    syncError,
    clearSyncError,
    setActiveOrgId,
    signOut,
    inviteOrgMember,
    theme,
    toggleTheme,
  } = useWorkspace();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'Operator' | 'Admin' | 'Viewer'>('Operator');

  useEffect(() => {
    if (!inviteOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInviteOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inviteOpen]);

  const pendingHitlCount = snapshot.hitlQueue.filter((h) => h.status === 'pending').length;

  const isItemActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  const handleChatClick = (e: React.MouseEvent) => {
    if (pathname.startsWith('/chat')) return;
    const latest = snapshot.threads[0];
    if (latest) {
      e.preventDefault();
      router.push(`/chat/${latest.id}`);
    }
  };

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

  const renderSidebarLinks = (collapsed: boolean, onNavigate?: () => void) => (
    <div className="flex flex-1 flex-col overflow-y-auto px-2 py-3 font-generalSans font-light">
      {/* Main Nav Group */}
      <nav aria-label="Primary Workspace" className="space-y-1 py-1">
        {MAIN_NAV.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              title={collapsed ? item.label : undefined}
              className={`group flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-[15px] transition-colors ${
                collapsed ? 'justify-center' : ''
              } ${
                active
                  ? 'bg-bg-lm dark:bg-bg font-medium text-text-lm dark:text-text shadow-xs border border-border-lm/70 dark:border-border'
                  : 'text-text-muted-lm dark:text-text-muted hover:bg-bg-lm/80 dark:hover:bg-bg/70 hover:text-text-lm dark:hover:text-text'
              }`}
            >
              <motion.span
                whileHover={{ scale: 1.12, rotate: 4 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center justify-center shrink-0"
              >
                <Icon className="h-4 w-4" />
              </motion.span>
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* OG Horizontal Divider */}
      <div className="border-t border-border-lm dark:border-white/50 mx-2 my-3" />

      {/* Dashboard Operations Nav */}
      <nav aria-label="Operations Modules" className="space-y-1 py-1">
        {OPS_NAV.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={(e) => {
                if (item.href === '/chat') handleChatClick(e);
                if (onNavigate) onNavigate();
              }}
              title={collapsed ? item.label : undefined}
              className={`group flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-[15px] transition-colors ${
                collapsed ? 'justify-center' : ''
              } ${
                active
                  ? 'bg-bg-lm dark:bg-bg font-medium text-text-lm dark:text-text shadow-xs border border-border-lm/70 dark:border-border'
                  : 'text-text-muted-lm dark:text-text-muted hover:bg-bg-lm/80 dark:hover:bg-bg/70 hover:text-text-lm dark:hover:text-text'
              }`}
            >
              <motion.span
                whileHover={{ scale: 1.12, rotate: 6 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center justify-center shrink-0"
              >
                <Icon className="h-4 w-4" />
              </motion.span>
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-bg-dark-lm dark:bg-bg-dark text-text-lm dark:text-text font-generalSans">
      {/* Desktop OG Sidebar (sticky on scroll) */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen shrink-0 border-r border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light transition-[width] duration-200 ${
          isCollapsed ? 'w-[68px]' : 'w-[248px]'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-border-lm dark:border-border">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <CartGeistLogoMark size={24} />
            {!isCollapsed && (
              <span className="font-generalSans font-semibold text-xl tracking-tight text-text-lm dark:text-text truncate">
                CartGeist OS
              </span>
            )}
          </Link>
        </div>
        {renderSidebarLinks(isCollapsed)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[260px] bg-bg-light-lm dark:bg-bg-light border-r border-border-lm dark:border-border flex flex-col">
            <div className="h-16 px-4 flex items-center justify-between border-b border-border-lm dark:border-border">
              <Link href="/" className="flex items-center gap-2.5" onClick={() => setMobileNavOpen(false)}>
                <CartGeistLogoMark size={24} />
                <span className="font-semibold text-lg text-text-lm dark:text-text">CartGeist OS</span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 rounded-md text-text-muted-lm dark:text-text-muted"
                aria-label="Close Menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderSidebarLinks(false, () => setMobileNavOpen(false))}
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      {/* Main Content Area (SidebarInset equivalent) */}
      <div className="flex-1 min-w-0 flex flex-col bg-bg-dark-lm dark:bg-bg-dark">
        {/* OG Top Header Bar */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border-lm dark:border-border bg-bg-dark-lm dark:bg-bg-dark px-4 sm:px-6 lg:px-8 sticky top-0 z-30">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden h-8 w-8 rounded-md bg-info-lm dark:bg-info text-white flex items-center justify-center shrink-0"
              aria-label="Open Menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* OG Cobalt-Slate Square SidebarTrigger */}
            <button
              type="button"
              onClick={() => setIsCollapsed((c) => !c)}
              className="hidden lg:inline-flex h-8 w-8 rounded-md bg-info-lm dark:bg-info text-white items-center justify-center shrink-0 hover:opacity-90 cursor-pointer"
              aria-label="Toggle Sidebar"
              title="Toggle Sidebar"
            >
              <PanelLeft className="h-4 w-4" />
            </button>

            {/* OrgDropdown */}
            <select
              aria-label="Active Organization"
              value={activeOrg.id}
              onChange={(e) => setActiveOrgId(e.target.value)}
              className="h-9 max-w-[230px] rounded-md border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light px-3 text-sm font-medium text-text-lm dark:text-text focus:outline-none focus:ring-2 focus:ring-primary-lm/30"
            >
              {snapshot.organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* ModeToggle (Light / Dark) */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light text-text-lm dark:text-text hover:bg-bg-lm dark:hover:bg-bg cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Compact Guardrails & HITL Shield link */}
            <Link
              href="/guardrails"
              title="HITL Guardrails, Scoped MCP & Evals"
              className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition-colors ${
                pathname === '/guardrails'
                  ? 'border-primary-lm dark:border-primary bg-primary-lm/10 dark:bg-primary/15 text-primary-lm dark:text-primary'
                  : 'border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light text-text-lm dark:text-text hover:bg-bg-lm dark:hover:bg-bg'
              }`}
            >
              <ShieldCheck className="h-4 w-4 text-success-lm dark:text-success" />
              <span className="hidden xl:inline">Guardrails</span>
              {pendingHitlCount > 0 && (
                <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-mono font-bold text-amber-600 dark:text-amber-300">
                  {pendingHitlCount}
                </span>
              )}
            </Link>

            <div className="h-6 w-px bg-border-lm dark:bg-border hidden sm:block" />

            {/* Overlapping Member UserAvatar Group */}
            <div className="hidden sm:flex items-center -space-x-2" title={`${activeOrg.name} members`}>
              {activeOrg.members.slice(0, 3).map((m) => {
                const memInitials = m.name
                  .split(' ')
                  .filter(Boolean)
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();
                return (
                  <span
                    key={m.id}
                    title={`${m.name} (${m.role})`}
                    className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-bg-dark-lm dark:border-bg-dark bg-bg-light-lm dark:bg-bg-light text-[11px] font-semibold text-text-lm dark:text-text shadow-xs"
                  >
                    {memInitials || 'OP'}
                  </span>
                );
              })}
            </div>

            {/* OG Invite Button */}
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light px-3 text-sm font-semibold text-text-lm dark:text-text hover:bg-bg-lm dark:hover:bg-bg cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              <span className="hidden sm:inline">Invite</span>
            </button>

            <div className="h-6 w-px bg-border-lm dark:bg-border hidden sm:block" />

            {/* ProfileIcon + Role + SignOut */}
            <Link
              href="/profile"
              className="inline-flex h-9 items-center gap-2 rounded-md border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light px-2.5 text-xs font-medium text-text-lm dark:text-text hover:bg-bg-lm dark:hover:bg-bg"
              title={`${snapshot.profile.email} (${activeRole})`}
            >
              <UserCircle2 className="h-4 w-4 text-primary-lm dark:text-primary" />
              <span className="hidden md:inline max-w-[100px] truncate">{snapshot.profile.name}</span>
              <span className="hidden lg:inline rounded px-1.5 py-0.5 text-[10px] font-mono bg-[#0056D2]/12 text-[#0056D2] dark:text-primary border border-[#0056D2]/25">
                {activeRole}
              </span>
            </Link>

            <button
              type="button"
              onClick={async () => {
                await signOut();
                router.push('/signin');
              }}
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light text-text-muted-lm dark:text-text-muted hover:text-danger-lm dark:hover:text-danger cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {syncError && (
          <div className="mx-4 sm:mx-6 lg:mx-8 mt-4 flex items-center justify-between gap-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-200">
            <span>{syncError}</span>
            <button
              type="button"
              onClick={clearSyncError}
              className="rounded px-2 py-0.5 font-semibold hover:bg-rose-500/15 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Page Container */}
        <main className="flex flex-1 flex-col px-4 sm:px-6 lg:px-8 py-6">
          {!hideHeaderTitle && (title || actions) && (
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                {title && (
                  <h1 className="text-3xl font-bold tracking-tight text-text-lm dark:text-text sm:text-4xl">
                    {title}
                  </h1>
                )}
                {subtitle && (
                  <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-text-muted-lm dark:text-text-muted">
                    {subtitle}
                  </p>
                )}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
            </div>
          )}

          <div className="flex flex-1 flex-col min-w-0">{children}</div>
        </main>
      </div>

      {/* OG Invite Members Modal */}
      {inviteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Invite Members"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setInviteOpen(false)} />
          <div className="relative z-10 w-full max-w-md rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-text-lm dark:text-text">Invite Members</h3>
                <p className="text-xs text-text-muted-lm dark:text-text-muted">
                  Add a team member to {activeOrg.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="p-1.5 rounded-md text-text-muted-lm dark:text-text-muted hover:bg-bg-lm dark:hover:bg-bg-light"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleInvite} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-text-lm dark:text-text mb-1">
                  Member Name
                </label>
                <input
                  type="text"
                  required
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Priya Sharma"
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm text-text-lm dark:text-text focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-lm dark:text-text mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="priya@akashworks.online"
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm text-text-lm dark:text-text focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-lm dark:text-text mb-1">Role</label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as 'Operator' | 'Admin' | 'Viewer')}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm text-text-lm dark:text-text"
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
                  className="rounded-lg border border-border-lm dark:border-border px-3.5 py-2 text-xs font-medium text-text-muted-lm dark:text-text-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0056D2] hover:bg-[#0044A8] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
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
