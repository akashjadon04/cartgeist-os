'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Bot,
  Building2,
  ChevronDown,
  FolderKanban,
  GitBranch,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  ShieldCheck,
  UserCircle2,
  X,
} from 'lucide-react';
import { CartGeistLogoMark, OperatorAvatarSvg } from './AppIcons';
import { useWorkspace } from './WorkspaceProvider';

const NAV_ITEMS = [
  { href: '/', label: 'Command Deck', icon: LayoutDashboard },
  { href: '/chat', label: 'Operator Chat', icon: MessageSquare },
  { href: '/agents_and_tools', label: 'Agents & Tools', icon: Bot },
  { href: '/workflows', label: 'n8n Workflows', icon: GitBranch },
  { href: '/guardrails', label: 'Guardrails & MCP', icon: ShieldCheck },
  { href: '/secrets', label: 'Secrets Vault', icon: KeyRound },
  { href: '/assets', label: 'Assets & SOPs', icon: FolderKanban },
  { href: '/analytics', label: 'Analytics', icon: Activity },
  { href: '/organization', label: 'Organizations', icon: Building2 },
  { href: '/profile', label: 'Operator Profile', icon: UserCircle2 },
];

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { snapshot, activeOrg, setActiveOrgId, signOut } = useWorkspace();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const pendingHitlCount = snapshot.hitlQueue.filter((h) => h.status === 'pending').length;
  const initials = snapshot.profile.name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2);

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#141413] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#E6E2D8] bg-[#FFFFFF]">
        <div className="h-16 px-5 border-b border-[#E6E2D8] flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <CartGeistLogoMark size={28} />
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight text-[#141413] truncate">
                CartGeist OS
              </div>
              <div className="text-[11px] font-mono text-[#847F75] truncate">
                MCP CONTROL PLANE
              </div>
            </div>
          </Link>
        </div>

        {/* Active Org Selector */}
        <div className="p-3 border-b border-[#E6E2D8] bg-[#F8F7F4]/60">
          <label className="block text-[10px] font-mono uppercase tracking-wider text-[#847F75] mb-1.5 px-1">
            Active Organization
          </label>
          <div className="relative">
            <select
              aria-label="Active Organization"
              value={activeOrg.id}
              onChange={(e) => setActiveOrgId(e.target.value)}
              className="w-full appearance-none rounded-lg border border-[#E6E2D8] bg-white px-3 py-2 pr-8 text-xs font-semibold text-[#141413] focus:outline-none focus:border-[#059669]"
            >
              {snapshot.organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#5C5A54] pointer-events-none absolute right-2.5 top-2.5" />
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const showHitlBadge = item.href === '/guardrails' && pendingHitlCount > 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-[#141413] text-[#F8F7F4]'
                    : 'text-[#5C5A54] hover:bg-[#F2EFE8] hover:text-[#141413]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {showHitlBadge && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#D97706] text-white shrink-0">
                    {pendingHitlCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Operator Footer */}
        <div className="p-3 border-t border-[#E6E2D8] bg-[#F8F7F4]/60">
          <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-[#E6E2D8]">
            <Link href="/profile" className="flex items-center gap-2.5 min-w-0 flex-1">
              <OperatorAvatarSvg initials={initials} size={32} />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#141413] truncate">
                  {snapshot.profile.name}
                </div>
                <div className="text-[11px] text-[#059669] font-mono truncate">
                  {snapshot.sessionSignedIn ? 'Active · Verified' : 'Sandbox Guest'}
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
              className="p-1.5 rounded-md text-[#847F75] hover:text-[#C2410C] hover:bg-[#FEF2F2] transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-2 px-1 flex items-center justify-between text-[10px] font-mono text-[#847F75]">
            <span>MIT © 2026 Akash Jadon</span>
            <Link href="/signin" className="hover:text-[#141413] underline">
              Auth
            </Link>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#141413]/45"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-68 max-w-[85vw] bg-white border-r border-[#E6E2D8] flex flex-col h-full">
            <div className="h-14 px-4 border-b border-[#E6E2D8] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CartGeistLogoMark size={24} />
                <span className="text-sm font-bold">CartGeist OS</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 rounded-md text-[#5C5A54]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === '/'
                    ? pathname === '/'
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${
                      active ? 'bg-[#141413] text-white' : 'text-[#5C5A54]'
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

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="min-h-16 px-4 sm:px-6 lg:px-8 py-3 border-b border-[#E6E2D8] bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open Navigation"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E6E2D8] text-[#141413]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#141413]">
                  {title}
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-mono bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
                  {activeOrg.name}
                </span>
              </div>
              {subtitle && (
                <p className="text-xs text-[#5C5A54] mt-0.5 truncate max-w-2xl">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {actions}
            {pendingHitlCount > 0 && (
              <Link
                href="/guardrails"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#FEF3C7] text-[#B45309] border border-[#FCD34D] hover:bg-[#FDE68A] transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{pendingHitlCount} HITL Pending</span>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
