'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CartGeistLogoMark } from '@/components/AppIcons';
import { useWorkspace } from '@/components/WorkspaceProvider';

export default function SignUpPage() {
  const router = useRouter();
  const { signInSandbox, createOrganization } = useWorkspace();
  const [name, setName] = useState('Akash Jadon');
  const [email, setEmail] = useState('akash@akashworks.online');
  const [orgName, setOrgName] = useState('Atelier Roast Co.');
  const [industry, setIndustry] = useState('Specialty Commerce');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await signInSandbox(email, name);
    if (orgName.trim()) {
      createOrganization({
        name: orgName.trim(),
        industry,
        domain: `${orgName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.example`,
      });
    }
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-[#f4f4f5] dark:bg-[#09090b] flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-[920px] rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-2xl grid grid-cols-1 md:grid-cols-2 bg-white">
        <div className="p-8 sm:p-10 bg-white text-zinc-900 flex flex-col justify-center space-y-5">
          <Link href="/" className="inline-flex items-center gap-2.5 w-fit">
            <CartGeistLogoMark size={28} />
            <span className="text-lg font-bold tracking-tight text-zinc-950">CartGeist OS</span>
          </Link>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Create Workspace</h1>
            <p className="text-xs text-zinc-500 mt-1">
              Provision your multi-agent tenant with scoped MCP tools &amp; $100 HITL caps
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-zinc-800 mb-1">Full Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 focus:outline-none focus:border-zinc-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-800 mb-1">Work Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 focus:outline-none focus:border-zinc-900"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-800 mb-1">Organization</label>
                <input
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 focus:outline-none focus:border-zinc-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-800 mb-1">Industry</label>
                <input
                  required
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 focus:outline-none focus:border-zinc-900"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-[#2e8555] hover:bg-[#256f46] px-4 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              Create Workspace &amp; Enter Deck
            </button>
          </form>

          <p className="text-center text-xs text-zinc-500">
            Already registered?{' '}
            <Link href="/signin" className="font-semibold text-zinc-900 hover:underline">
              Sign in
            </Link>
          </p>
        </div>

        <div className="relative hidden md:flex items-center justify-center p-8 bg-gradient-to-br from-[#07111e] via-[#0a1929] to-[#0a2e22] overflow-hidden">
          <div className="relative z-10 w-full max-w-[330px] rounded-2xl border border-white/10 bg-[#0b1623]/85 p-6 shadow-2xl space-y-4">
            <div className="text-xl font-bold text-white">Isolated Tenant Plane</div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              15 specialists, scoped n8n webhooks, encrypted Secrets Vault &amp; immutable SHA-256 HMAC receipts.
            </p>
            <div className="text-[11px] font-mono text-emerald-400">
              MIT © 2026 Akash Jadon · akashworks.online
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
