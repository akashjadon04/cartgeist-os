'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  RotateCcw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ClientTime } from '@/components/ClientTime';
import { OperatorAvatarSvg } from '@/components/AppIcons';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { formatAbsoluteDate } from '@/lib/workspace-store';

export default function ProfilePage() {
  const { snapshot, hydrated, activeOrg, updateProfile, resetWorkspace } = useWorkspace();
  const [name, setName] = useState(snapshot.profile.name);
  const [title, setTitle] = useState(snapshot.profile.title);
  const [location, setLocation] = useState(snapshot.profile.location);
  const [byokProvider, setByokProvider] = useState<'openrouter' | 'openai' | 'local'>(
    snapshot.profile.byokProvider
  );
  const [byokModel, setByokModel] = useState(snapshot.profile.byokModel);
  const [byokKey, setByokKey] = useState(snapshot.profile.byokKey);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    setName(snapshot.profile.name);
    setTitle(snapshot.profile.title);
    setLocation(snapshot.profile.location);
    setByokProvider(snapshot.profile.byokProvider);
    setByokModel(snapshot.profile.byokModel);
    setByokKey(snapshot.profile.byokKey);
  }, [
    hydrated,
    snapshot.profile.name,
    snapshot.profile.title,
    snapshot.profile.location,
    snapshot.profile.byokProvider,
    snapshot.profile.byokModel,
    snapshot.profile.byokKey,
  ]);

  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: name.trim() || 'Akash Jadon',
      title: title.trim() || 'AI Agent & Automation Engineer',
      location: location.trim() || 'India (Remote)',
      byokProvider,
      byokModel,
      byokKey: byokKey.trim(),
      verified: true,
      active: true,
      lastActiveAt: new Date().toISOString(),
    });
    setSavedMsg('Operator profile & BYOK preferences saved cleanly.');
    setTimeout(() => setSavedMsg(null), 3500);
  };

  return (
    <AppShell
      title="Operator Profile & BYOK"
      subtitle="Verified session metadata, organization assignment & optional live LLM provider settings"
    >
      <div className="max-w-3xl space-y-6 pb-8">
        <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-6 flex flex-wrap items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-4">
            <OperatorAvatarSvg initials={initials} size={64} variant="supervisor" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold">{snapshot.profile.name}</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#0056D2]/15 border border-[#0056D2]/30 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0056D2] dark:text-primary">
                  <ShieldCheck className="w-3 h-3" />
                  Verified
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-3 h-3" />
                  Active
                </span>
              </div>
              <p className="text-xs text-text-muted-lm dark:text-text-muted mt-0.5">
                {snapshot.profile.email} · {snapshot.profile.title}
              </p>
              <div className="flex flex-wrap gap-4 mt-2 font-mono text-[11px] text-text-muted-lm dark:text-text-muted">
                <span>Org: {activeOrg.name} ({activeOrg.id})</span>
                <span>Joined: {formatAbsoluteDate(snapshot.profile.joinedAt)}</span>
                <span>Last Active: <ClientTime iso={snapshot.profile.lastActiveAt} /></span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={resetWorkspace}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs font-semibold hover:border-[#0056D2] cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Workspace</span>
          </button>
        </div>

        <form
          onSubmit={handleSave}
          className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-6 space-y-5 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Edit Operator Settings</h3>
            {savedMsg && <span className="text-xs font-semibold text-emerald-500">{savedMsg}</span>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Role / Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1.5">Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="border-t border-border-lm dark:border-border pt-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <KeyRound className="w-4 h-4 text-[#0056D2] dark:text-primary" />
              <span>Optional Live LLM BYOK Settings</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1.5">Provider</label>
                <select
                  value={byokProvider}
                  onChange={(e) => setByokProvider(e.target.value as typeof byokProvider)}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs"
                >
                  <option value="local">Zero-Key Deterministic Engine (Default)</option>
                  <option value="openrouter">OpenRouter API (Live LLM)</option>
                  <option value="openai">OpenAI API (Live LLM)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">Preferred Model</label>
                <input
                  type="text"
                  value={byokModel}
                  onChange={(e) => setByokModel(e.target.value)}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 font-mono text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1.5">
                  API Key (stored locally in browser workspace)
                </label>
                <input
                  type="password"
                  value={byokKey}
                  onChange={(e) => setByokKey(e.target.value)}
                  placeholder="sk-or-v1-... (leave blank for deterministic tool execution)"
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 font-mono text-xs"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0056D2] hover:bg-[#0044A8] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Profile &amp; Preferences</span>
          </button>
        </form>
      </div>
    </AppShell>
  );
}
