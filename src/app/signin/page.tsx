'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { CartGeistLogoMark } from '@/components/AppIcons';
import { useWorkspace } from '@/components/WorkspaceProvider';

export default function SignInPage() {
  const router = useRouter();
  const { signInSandbox } = useWorkspace();
  const [email, setEmail] = useState('akash@akashworks.online');
  const [password, setPassword] = useState('operator-sandbox-2026');
  const [showPw, setShowPw] = useState(false);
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
    <div className="min-h-screen bg-[#f4f4f5] dark:bg-[#09090b] flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-[920px] rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-2xl grid grid-cols-1 md:grid-cols-2 bg-white">
        {/* Left Clean Light Card matching exact Sign In layout */}
        <div className="p-8 sm:p-10 bg-white text-zinc-900 flex flex-col justify-center space-y-5">
          <Link href="/" className="inline-flex items-center gap-2.5 w-fit">
            <CartGeistLogoMark size={28} />
            <span className="text-lg font-bold tracking-tight text-zinc-950">CartGeist OS</span>
          </Link>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Welcome Back</h1>
            <p className="text-xs text-zinc-500 mt-1">
              Sign in to continue to Akash Jadon&apos;s CartGeist Operator Console
            </p>
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              disabled={busy}
              onClick={handleSandbox}
              className="w-full rounded-lg bg-[#2e8555] hover:bg-[#256f46] px-4 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-60 cursor-pointer"
            >
              Launch Operator Sandbox (Akash Jadon)
            </button>
            <p className="text-center text-[11px] text-zinc-500">
              Single-operator interactive workspace · No API key required
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-zinc-800 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="akash@akashworks.online"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 focus:outline-none focus:border-zinc-900"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-zinc-800">Password</label>
                <button
                  type="button"
                  onClick={() => setPassword('operator-sandbox-2026')}
                  className="text-[11px] text-zinc-500 hover:text-zinc-900 cursor-pointer"
                >
                  Use Sandbox Key
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 pr-10 text-sm text-zinc-900 focus:outline-none focus:border-zinc-900"
                />
                <button
                  type="button"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-2.5 top-2.5 text-zinc-500 hover:text-zinc-900 cursor-pointer"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-zinc-950 hover:bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              Sign In
            </button>
          </form>

          <p className="text-center text-xs text-zinc-500">
            Don&apos;t have an account?{' '}
            <Link href="/signup" className="font-semibold text-zinc-900 hover:underline">
              Sign up
            </Link>
          </p>
        </div>

        {/* Right Deep Obsidian-Emerald Showcase Card */}
        <div className="relative hidden md:flex items-center justify-center p-8 bg-gradient-to-br from-[#07111e] via-[#0a1929] to-[#0a2e22] overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
              backgroundSize: '42px 42px',
            }}
          />
          <div className="relative z-10 w-full max-w-[330px] rounded-2xl border border-white/10 bg-[#0b1623]/85 backdrop-blur-sm p-6 shadow-2xl space-y-5">
            <div>
              <div className="text-xl font-bold text-white tracking-tight">CartGeist OS</div>
              <div className="text-xs text-zinc-400 mt-1">
                Autonomous Commerce &amp; Scoped MCP Agent Platform
              </div>
            </div>

            <svg viewBox="0 0 260 110" className="w-full h-24" fill="none" aria-hidden="true">
              <path
                d="M6 62 H66 L88 18 L122 96 L152 46 H244"
                stroke="#38bdf8"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="244" cy="46" r="7" fill="#34d399" />
            </svg>

            <div className="text-[11px] font-mono text-emerald-400">
              Architected by Akash Jadon · akashworks.online
            </div>
          </div>
        </div>
      </div>

      <footer className="mt-5 text-[11px] font-mono text-zinc-500">
        MIT License · Copyright (c) 2026 Akash Jadon · https://akashworks.online
      </footer>
    </div>
  );
}
