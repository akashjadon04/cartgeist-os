'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { CartGeistLogoMark, SignInArtworkSvg } from '@/components/AppIcons';
import { useWorkspace } from '@/components/WorkspaceProvider';

export default function SignUpPage() {
  const router = useRouter();
  const { signUpWithPassword } = useWorkspace();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setBusy(true);
    const res = await signUpWithPassword(name, email, password);
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Could not create workspace.');
      return;
    }
    if (typeof window !== 'undefined') {
      window.location.assign('/');
      return;
    }
    router.replace('/');
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4 py-8 sm:p-6 md:p-4 font-generalSans">
      <div className="w-full max-w-6xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden">
        <div className="flex flex-col md:flex-row min-h-[600px]">
          <div className="w-full flex-1 p-6 sm:p-8 lg:p-12 flex flex-col justify-center bg-white text-slate-900">
            <div className="max-w-md mx-auto w-full">
              <Link href="/" className="mb-8 flex items-center gap-3 w-fit">
                <CartGeistLogoMark size={28} />
                <div className="font-generalSans font-semibold text-2xl text-slate-900">CartGeist OS</div>
              </Link>

              <div className="mb-7">
                <h1 className="text-2xl font-semibold text-slate-900 mb-2">Create Account</h1>
                <p className="text-gray-600 text-sm">
                  Provision your MIT autonomous commerce control plane workspace
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {error}
                  </div>
                )}
                <div>
                  <label htmlFor="name" className="text-sm text-slate-900 font-bold mb-1.5 block">
                    Operator Name
                  </label>
                  <input
                    id="name"
                    type="text"
                    required
                    placeholder="Maya Patel"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0056D2]/30"
                  />
                </div>
                <div>
                  <label htmlFor="email" className="text-sm text-slate-900 font-bold mb-1.5 block">
                    Work Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    placeholder="maya@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0056D2]/30"
                  />
                </div>
                <div>
                  <label htmlFor="password" className="text-sm text-slate-900 font-bold mb-1.5 block">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPw ? 'text' : 'password'}
                      required
                      minLength={6}
                      placeholder="Minimum 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0056D2]/30"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 cursor-pointer"
                    >
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full bg-[#111119] hover:bg-blue-800 text-white py-3 rounded-lg font-medium transition-colors cursor-pointer"
                >
                  {busy ? 'Provisioning...' : 'Provision Operator Workspace'}
                </button>
              </form>

              <div className="mt-6 text-center text-sm">
                <span className="text-gray-600">Already have an account? </span>
                <Link href="/signin" className="text-slate-900 font-medium hover:underline">
                  Sign in
                </Link>
              </div>
            </div>
          </div>

          <div className="relative hidden md:block md:flex-1 overflow-hidden">
            <SignInArtworkSvg />
          </div>
        </div>
      </div>
    </div>
  );
}
