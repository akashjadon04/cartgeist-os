'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Filter,
  KeyRound,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ProviderGlyph } from '@/components/AppIcons';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { SECRET_PROVIDER_SCHEMAS } from '@/lib/catalog';
import type { SecretProviderKey } from '@/lib/types';
import { formatRelativeTime } from '@/lib/workspace-store';

const PROVIDERS = Object.keys(SECRET_PROVIDER_SCHEMAS) as SecretProviderKey[];

function maskSecretValue(val: string): string {
  if (val.length <= 6) return '••••••';
  return `${val.slice(0, 5)}••••••••${val.slice(-3)}`;
}

export default function SecretsPage() {
  const { snapshot, activeOrg, addSecret, deleteSecret } = useWorkspace();

  const [scopeFilter, setScopeFilter] = useState<'active_org' | 'all'>('active_org');
  const [providerFilter, setProviderFilter] = useState<'all' | SecretProviderKey>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'name' | 'provider'>('recent');
  const [expandedId, setExpandedId] = useState<string | null>(snapshot.secrets[0]?.id ?? null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  // Solid Opaque Add New Secret Modal
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<SecretProviderKey>('Shopify');
  const [secretName, setSecretName] = useState('');
  const [secretOrgId, setSecretOrgId] = useState(activeOrg.id);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});

  const visibleSecrets = useMemo(() => {
    const filtered = snapshot.secrets.filter((sec) => {
      const orgOk = scopeFilter === 'all' ? true : sec.orgId === activeOrg.id;
      const provOk = providerFilter === 'all' ? true : sec.provider === providerFilter;
      return orgOk && provOk;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'provider') return a.provider.localeCompare(b.provider);
      return new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime();
    });
  }, [activeOrg.id, providerFilter, scopeFilter, snapshot.secrets, sortBy]);

  const handleOpenAdd = () => {
    setSecretOrgId(activeOrg.id);
    setSelectedProvider('Shopify');
    setSecretName('');
    setFieldValues({});
    setDialogOpen(true);
  };

  const handleSaveSecret = (e: React.FormEvent) => {
    e.preventDefault();
    const schema = SECRET_PROVIDER_SCHEMAS[selectedProvider];
    const cleanFields: Record<string, string> = {};
    for (const def of schema.fields) {
      cleanFields[def.key] = fieldValues[def.key]?.trim() || def.placeholder;
    }
    const created = addSecret({
      name: secretName.trim() || `${selectedProvider} Production Key`,
      provider: selectedProvider,
      orgId: secretOrgId || activeOrg.id,
      fields: cleanFields,
    });
    setExpandedId(created.id);
    setDialogOpen(false);
  };

  const activeSchema = SECRET_PROVIDER_SCHEMAS[selectedProvider];

  return (
    <AppShell
      title="Scoped Secrets Vault"
      subtitle="Organization-isolated connector credentials across 10 storefronts, CRMs, ad accounts, and n8n clusters."
      actions={
        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#141413] text-white text-xs font-semibold hover:bg-[#292926]"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Secret</span>
        </button>
      }
    >
      <div className="space-y-5">
        {/* Filter & Sort Bar */}
        <div className="rounded-2xl border border-[#E6E2D8] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C5A54]">
              <Filter className="w-3.5 h-3.5" />
              <span>Scope:</span>
            </div>
            <select
              aria-label="Organization Scope Filter"
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value as 'active_org' | 'all')}
              className="rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-2.5 py-1.5 text-xs font-semibold text-[#141413]"
            >
              <option value="active_org">{activeOrg.name} (Active)</option>
              <option value="all">All Organizations</option>
            </select>

            <select
              aria-label="Provider Filter"
              value={providerFilter}
              onChange={(e) => setProviderFilter(e.target.value as 'all' | SecretProviderKey)}
              className="rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-2.5 py-1.5 text-xs font-semibold text-[#141413]"
            >
              <option value="all">All Providers ({PROVIDERS.length})</option>
              {PROVIDERS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-[#847F75]">Sort:</span>
            <select
              aria-label="Sort Secrets"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'name' | 'provider')}
              className="rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-2.5 py-1.5 text-xs font-semibold text-[#141413]"
            >
              <option value="recent">Recently Updated</option>
              <option value="name">Name (A–Z)</option>
              <option value="provider">Provider</option>
            </select>
          </div>
        </div>

        {/* Secrets Accordion Table */}
        <div className="rounded-2xl border border-[#E6E2D8] bg-white overflow-hidden">
          {visibleSecrets.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <KeyRound className="w-7 h-7 text-[#847F75] mx-auto" />
              <div className="text-sm font-bold text-[#141413]">No secrets in current filter</div>
              <p className="text-xs text-[#5C5A54]">
                Click &quot;Add New Secret&quot; to bind a credential schema to {activeOrg.name}.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E6E2D8]">
              {visibleSecrets.map((sec) => {
                const isOpen = expandedId === sec.id;
                const revealed = Boolean(revealedIds[sec.id]);
                return (
                  <div key={sec.id} className="bg-white">
                    <div
                      onClick={() => setExpandedId(isOpen ? null : sec.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setExpandedId(isOpen ? null : sec.id);
                      }}
                      className="p-4 flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:bg-[#F8F7F4]/60 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {isOpen ? (
                          <ChevronDown className="w-4 h-4 text-[#5C5A54] shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-[#5C5A54] shrink-0" />
                        )}
                        <ProviderGlyph provider={sec.provider} size={32} />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#141413] truncate">
                            {sec.name}
                          </div>
                          <div className="text-xs text-[#5C5A54] truncate">
                            {sec.provider} · {sec.orgName}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] text-[10px] font-mono font-semibold uppercase">
                          {sec.status}
                        </span>
                        <span className="text-xs font-mono text-[#847F75]">
                          {formatRelativeTime(sec.lastUpdated)}
                        </span>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="px-5 pb-4 pt-1 bg-[#F8F7F4]/70 border-t border-[#E6E2D8] space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                          {Object.entries(sec.fields).map(([key, val]) => {
                            const isSensitive = /token|key|secret|password/i.test(key);
                            return (
                              <div
                                key={key}
                                className="p-2.5 rounded-xl bg-white border border-[#E6E2D8]"
                              >
                                <div className="text-[10px] font-mono uppercase text-[#847F75]">
                                  {key}
                                </div>
                                <div className="text-xs font-mono text-[#141413] mt-0.5 break-all">
                                  {isSensitive && !revealed ? maskSecretValue(val) : val}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <span className="text-[11px] font-mono text-[#847F75]">
                            Updated: {new Date(sec.lastUpdated).toLocaleString()}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedIds((prev) => ({ ...prev, [sec.id]: !revealed }))
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E2D8] bg-white text-xs font-semibold text-[#141413]"
                            >
                              {revealed ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                              <span>{revealed ? 'Hide Secret' : 'Reveal Secret'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteSecret(sec.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#C2410C]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Solid Opaque Add New Secret Modal */}
      {dialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#141413]/55"
            onClick={() => setDialogOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white border border-[#E6E2D8] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ProviderGlyph provider={selectedProvider} size={30} />
                <div>
                  <h3 className="text-base font-bold text-[#141413]">Add New Secret</h3>
                  <p className="text-xs text-[#5C5A54]">{activeSchema.docsHint}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDialogOpen(false)}
                className="p-1.5 rounded-md text-[#5C5A54] hover:bg-[#F2EFE8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSecret} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Connector Provider</label>
                  <select
                    value={selectedProvider}
                    onChange={(e) => {
                      setSelectedProvider(e.target.value as SecretProviderKey);
                      setFieldValues({});
                    }}
                    className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm text-[#141413]"
                  >
                    {PROVIDERS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Organization Scope</label>
                  <select
                    value={secretOrgId}
                    onChange={(e) => setSecretOrgId(e.target.value)}
                    className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm text-[#141413]"
                  >
                    {snapshot.organizations.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Credential Label</label>
                <input
                  type="text"
                  required
                  value={secretName}
                  onChange={(e) => setSecretName(e.target.value)}
                  placeholder={`${selectedProvider} (${activeOrg.name})`}
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:bg-white focus:outline-none focus:border-[#059669]"
                />
              </div>

              {activeSchema.fields.map((def) => (
                <div key={def.key}>
                  <label className="block text-xs font-semibold mb-1">{def.label}</label>
                  <input
                    type={def.secret ? 'password' : 'text'}
                    required
                    value={fieldValues[def.key] ?? ''}
                    onChange={(e) =>
                      setFieldValues((prev) => ({ ...prev, [def.key]: e.target.value }))
                    }
                    placeholder={def.placeholder}
                    className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 font-mono text-xs focus:bg-white focus:outline-none focus:border-[#059669]"
                  />
                </div>
              ))}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDialogOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[#E6E2D8] text-xs font-semibold text-[#5C5A54]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857]"
                >
                  Save Scoped Secret
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
