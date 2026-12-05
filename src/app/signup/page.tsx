'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Building2, Sparkles } from 'lucide-react';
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
    <div className="min-h-screen bg-[#F8F7F4] text-[#141413] flex flex-col justify-between p-4 sm:p-8">
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <CartGeistLogoMark size={30} />
          <div>
            <div className="text-sm font-bold tracking-tight">CartGeist OS</div>
            <div className="text-[11px] font-mono text-[#847F75]">NEW TENANT PROVISIONING</div>
          </div>
        </Link>
        <Link
          href="/signin"
          className="px-3.5 py-2 rounded-lg border border-[#E6E2D8] bg-white text-xs font-semibold hover:border-[#141413]"
        >
          Back to Sign In
        </Link>
      </header>

      <main className="max-w-6xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FEF3C7] border border-[#FCD34D] text-xs font-mono text-[#B45309]">
            <Building2 className="w-3.5 h-3.5" />
            <span>MULTI-TENANT WORKSPACE ISOLATION</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#141413] leading-tight">
            Provision Your Scoped Commerce Agent Workspace in Seconds.
          </h1>
          <p className="text-sm sm:text-base text-[#5C5A54] leading-relaxed max-w-xl">
            Every organization gets isolated Secrets Vault scopes, 15 pre-wired specialists, an MCP
            JSON-RPC 2.0 endpoint, and verifiable SHA-256 HMAC execution receipts.
          </p>
          <div className="rounded-2xl border border-[#E6E2D8] bg-[#111312] p-2 shadow-sm overflow-hidden">
            <Image
              src="/svg/hero.svg"
              alt="CartGeist OS Architecture Diagram"
              width={1120}
              height={410}
              className="w-full h-auto block rounded-xl"
              priority
            />
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-[#E6E2D8] bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <div>
              <h2 className="text-xl font-bold text-[#141413]">Create Operator Workspace</h2>
              <p className="text-xs text-[#5C5A54] mt-1">
                Sets up your operator profile and initial organization scope locally.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Work Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Organization Name</label>
                  <input
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:outline-none focus:border-[#059669] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Industry</label>
                  <input
                    type="text"
                    required
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:outline-none focus:border-[#059669] focus:bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#059669] text-white text-sm font-semibold hover:bg-[#047857] transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                <span>Create Workspace &amp; Enter Deck</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <button
              type="button"
              onClick={async () => {
                setBusy(true);
                await signInSandbox('akash@akashworks.online', 'Akash Jadon');
                router.push('/');
              }}
              className="w-full py-2 rounded-lg border border-[#E6E2D8] text-xs font-semibold text-[#5C5A54] hover:text-[#141413] hover:bg-[#F8F7F4]"
            >
              Skip &amp; Launch Pre-Seeded Sandbox
            </button>
          </div>
        </div>
      </main>

      <footer className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#847F75]">
        <span>MIT License · Copyright (c) 2026 Akash Jadon</span>
        <span>https://akashworks.online</span>
      </footer>
    </div>
  );
}
