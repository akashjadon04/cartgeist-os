'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { CartGeistLogoMark, SignInArtworkSvg } from '@/components/AppIcons';
import { useWorkspace } from '@/components/WorkspaceProvider';

export default function SignInPage() {
  const router = useRouter();
  const { signInSandbox, signInWithPassword } = useWorkspace();
  const [email, setEmail] = useState('akash@akashworks.online');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const navigateNext = () => {
    const nextParam =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('next')
        : null;
    const target = nextParam && nextParam.startsWith('/') ? nextParam : '/';
    if (typeof window !== 'undefined') {
      window.location.assign(target);
      return;
    }
    router.replace(target);
  };

  const handleSandbox = async () => {
    setError(null);
    setBusy(true);
    try {
      await signInSandbox();
      navigateNext();
    } catch {
      setError('Unable to start demo operator session.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await signInWithPassword(email, password);
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Invalid email or password.');
      return;
    }
    navigateNext();
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4 py-8 sm:p-6 md:p-4 font-generalSans">
      <div className="w-full max-w-6xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden">
        <div className="flex flex-col md:flex-row min-h-[600px]">
          {/* Left Side - OG SignIn Form */}
          <div className="w-full flex-1 p-6 sm:p-8 lg:p-12 flex flex-col justify-center bg-white text-slate-900">
            <div className="max-w-md mx-auto w-full">
              {/* Brand */}
              <Link href="/" className="mb-8 flex items-center gap-3 w-fit">
                <div className="w-8 h-8 rounded-md flex items-center justify-center shrink-0">
                  <CartGeistLogoMark size={28} />
                </div>
                <div className="font-generalSans font-semibold text-2xl text-slate-900">CartGeist OS</div>
              </Link>

              {/* Heading */}
              <div className="mb-7">
                <h1 className="text-2xl font-semibold font-generalSans text-slate-900 mb-2">
                  Welcome Back
                </h1>
                <p className="text-gray-600 text-sm">
                  Sign in to continue to Akash Jadon&apos;s CartGeist OS Workspace
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {error && (
                  <div className="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {error}
                  </div>
                )}
                <div>
                  <label htmlFor="email" className="text-sm text-slate-900 font-bold mb-2 block">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="akash@akashworks.online"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0056D2]/30"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label htmlFor="password" className="text-sm font-bold text-slate-900">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => void handleSandbox()}
                      className="text-xs text-gray-600 hover:text-gray-900 cursor-pointer"
                    >
                      Use Sandbox Credentials
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPw ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0056D2]/30"
                    />
                    <button
                      type="button"
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full bg-[#111119] hover:bg-blue-800 text-white py-3 rounded-lg font-medium transition-colors cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'Signing in...' : 'Sign In'}
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSandbox}
                  className="w-full rounded-lg border border-[#0056D2]/30 bg-blue-50 hover:bg-blue-100 py-2.5 text-sm font-semibold text-[#0056D2] transition-colors cursor-pointer"
                >
                  Launch Operator Sandbox (Akash Jadon)
                </button>
              </form>

              <div className="mt-6 text-center text-sm">
                <span className="text-gray-600">Don&apos;t have an account? </span>
                <Link href="/signup" className="text-slate-900 font-medium hover:underline">
                  Sign up
                </Link>
              </div>
            </div>
          </div>

          {/* Right Side - Architectural Indigo Vector Showcase */}
          <div className="relative hidden md:block md:flex-1 overflow-hidden">
            <SignInArtworkSvg />
          </div>
        </div>
      </div>
    </div>
  );
}
