'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { CartGeistLogoMark } from '@/components/AppIcons';
import { useWorkspace } from '@/components/WorkspaceProvider';

export default function SignInPage() {
  const router = useRouter();
  const { signInSandbox } = useWorkspace();
  const [email, setEmail] = useState('akash@akashworks.online');
  const [password, setPassword] = useState('operator-sandbox-2026');
  const [busy, setBusy] = useState(false);

  const handleSandbox = async () => {
    setBusy(true);
    await signInSandbox('akash@akashworks.online', 'Akash Jadon');
    router.push('/');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await signInSandbox(email, email === 'akash@akashworks.online' ? 'Akash Jadon' : undefined);
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#141413] flex flex-col justify-between p-4 sm:p-8">
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <CartGeistLogoMark size={30} />
          <div>
            <div className="text-sm font-bold tracking-tight">CartGeist OS</div>
            <div className="text-[11px] font-mono text-[#847F75]">AUTONOMOUS COMMERCE CONTROL PLANE</div>
          </div>
        </Link>
        <Link
          href="/signup"
          className="px-3.5 py-2 rounded-lg border border-[#E6E2D8] bg-white text-xs font-semibold hover:border-[#141413] transition-colors"
        >
          Create Operator Workspace
        </Link>
      </header>

      <main className="max-w-6xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Editorial Hero Graphic (Zero overlapping text!) */}
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-mono text-[#059669]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>15 SPECIALISTS · SCOPED MCP · $100 HITL GATE</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#141413] leading-tight">
            Deterministic Multi-Agent Operations for Modern D2C Teams.
          </h1>
          <p className="text-sm sm:text-base text-[#5C5A54] leading-relaxed max-w-xl">
            Orchestrate Shopify, HubSpot, Meta &amp; Google Ads, Zendesk, SEO, and n8n pipelines
            with cryptographic SHA-256 HMAC receipts and human-in-the-loop spend gates.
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

        {/* Right: Clean Geometric Sign-In Card */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-[#E6E2D8] bg-white p-6 sm:p-8 shadow-sm space-y-6">
            <div>
              <h2 className="text-xl font-bold text-[#141413]">Operator Sign In</h2>
              <p className="text-xs text-[#5C5A54] mt-1">
                Launch directly into the pre-seeded Akash Commerce Ops sandbox or sign in with sandbox credentials.
              </p>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleSandbox}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#059669] text-white text-sm font-semibold hover:bg-[#047857] transition-colors disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              <span>Launch Operator Sandbox (Akash Jadon)</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#E6E2D8]" />
              <span className="px-3 text-[11px] font-mono uppercase text-[#847F75]">or credentials</span>
              <div className="flex-grow border-t border-[#E6E2D8]" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Operator Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3.5 py-2.5 text-sm text-[#141413] focus:outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Sandbox Passphrase
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3.5 py-2.5 text-sm text-[#141413] focus:outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#141413] text-white text-sm font-semibold hover:bg-[#292926] transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Sign In to Control Plane</span>
              </button>
            </form>

            <div className="text-xs text-[#5C5A54] text-center">
              Need a fresh tenant?{' '}
              <Link href="/signup" className="font-semibold text-[#059669] hover:underline">
                Register Operator Account
              </Link>
            </div>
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
