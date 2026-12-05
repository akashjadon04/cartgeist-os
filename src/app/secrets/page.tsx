'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  Filter,
  KeyRound,
  MoreHorizontal,
  Plus,
  Search,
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
  if (!val) return '••••••••';
  if (val.length <= 6) return '••••••';
  return `${val.slice(0, 4)}••••••••${val.slice(-3)}`;
}

export default function SecretsPage() {
  const { snapshot, activeOrg, setActiveOrgId, addSecret, deleteSecret } = useWorkspace();

  const [scopeFilter, setScopeFilter] = useState<'active' | 'all'>('active');
  const [providerFilter, setProviderFilter] = useState<'all' | SecretProviderKey>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'name' | 'provider'>('recent');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const pageSize = 8;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [providerSearch, setProviderSearch] = useState('');
  const [selectedProvider, setSelectedProvider] = useState<SecretProviderKey>('Shopify');
  const [secretOrgId, setSecretOrgId] = useState(activeOrg.id);
  const [secretName, setSecretName] = useState('');
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});

  const visibleSecrets = useMemo(() => {
    const base = snapshot.secrets.filter((s) => {
      if (scopeFilter === 'active' && s.orgId !== activeOrg.id && s.orgId !== 'org-personal') {
        return false;
      }
      if (providerFilter !== 'all' && s.provider !== providerFilter) return false;
      return true;
    });
    return [...base].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'provider') return a.provider.localeCompare(b.provider);
      return new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime();
    });
  }, [snapshot.secrets, scopeFilter, activeOrg.id, providerFilter, sortBy]);

  const pageCount = Math.max(1, Math.ceil(visibleSecrets.length / pageSize));
  const pagedSecrets = visibleSecrets.slice(page * pageSize, (page + 1) * pageSize);

  const totalSecretKeys = useMemo(
    () => visibleSecrets.reduce((sum, s) => sum + Object.keys(s.fields).length, 0),
    [visibleSecrets]
  );

  const uniqueProviders = useMemo(() => {
    const seen = new Set<SecretProviderKey>();
    visibleSecrets.forEach((s) => seen.add(s.provider));
    return Array.from(seen);
  }, [visibleSecrets]);

  const activeSchema = SECRET_PROVIDER_SCHEMAS[selectedProvider];
  const filteredProviders = useMemo(() => {
    const q = providerSearch.trim().toLowerCase();
    if (!q) return PROVIDERS;
    return PROVIDERS.filter(
      (p) =>
        p.toLowerCase().includes(q) ||
        SECRET_PROVIDER_SCHEMAS[p].category.toLowerCase().includes(q)
    );
  }, [providerSearch]);

  const handleOpenModal = () => {
    setSecretOrgId(activeOrg.id);
    setProviderSearch('');
    setFieldValues({});
    setSecretName('');
    setDialogOpen(true);
  };

  const handleSaveSecret = (e: React.FormEvent) => {
    e.preventDefault();
    addSecret({
      name: secretName.trim() || `${selectedProvider} (${activeOrg.name})`,
      provider: selectedProvider,
      orgId: secretOrgId,
      fields: fieldValues,
    });
    setSecretName('');
    setFieldValues({});
    setDialogOpen(false);
  };

  const handleCopy = (id: string, val: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(val);
    }
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  return (
    <AppShell
      title="API & Credentials"
      subtitle="Manage your API endpoints and secure credentials with encryption and scoped access controls."
      actions={
        <button
          type="button"
          onClick={handleOpenModal}
          className="inline-flex h-10 items-center gap-1.5 px-4 rounded-lg bg-[#0056D2] hover:bg-[#0044A8] text-white text-xs font-semibold cursor-pointer shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Secret</span>
        </button>
      }
    >
      <div className="space-y-8 pb-8">
        {/* Org Scope Selector Row */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Organization Scope"
            value={scopeFilter === 'all' ? 'all' : activeOrg.id}
            onChange={(e) => {
              if (e.target.value === 'all') {
                setScopeFilter('all');
              } else {
                setScopeFilter('active');
                setActiveOrgId(e.target.value);
              }
              setPage(0);
            }}
            className="rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg px-3 py-2 text-xs font-medium min-w-[200px]"
          >
            {snapshot.organizations.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
            <option value="all">All Workspaces ({snapshot.secrets.length})</option>
          </select>
          <span className="text-xs text-text-muted-lm dark:text-text-muted">
            Scope: {scopeFilter === 'all' ? 'All Organizations' : activeOrg.name}
          </span>
        </div>

        {/* Hero KPI + App Icons */}
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-text-muted-lm dark:text-text-muted">
              ACTIVE CREDENTIALS
            </div>
            <div className="text-5xl font-semibold tracking-tight text-text-lm dark:text-text tabular-nums">
              {visibleSecrets.length}
            </div>
            <div className="text-sm text-text-muted-lm dark:text-text-muted">
              {visibleSecrets.length} connected app{visibleSecrets.length === 1 ? '' : 's'} · {totalSecretKeys} secret key{totalSecretKeys === 1 ? '' : 's'}
            </div>
          </div>

          <div className="flex items-center -space-x-2">
            {(uniqueProviders.length > 0 ? uniqueProviders : (['HubSpot', 'Shopify'] as SecretProviderKey[]))
              .slice(0, 6)
              .map((provider) => (
                <div
                  key={provider}
                  className="w-12 h-12 rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg flex items-center justify-center shadow-xs"
                  title={provider}
                >
                  <ProviderGlyph provider={provider} size={32} />
                </div>
              ))}
          </div>
        </div>

        {/* Credentials Table */}
        <div className="rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-border-lm dark:border-border flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <KeyRound className="w-4 h-4 text-[#0056D2] dark:text-primary" />
              <div>
                <h2 className="text-sm font-semibold">Credentials</h2>
                <p className="text-xs text-text-muted-lm dark:text-text-muted">
                  Expand a row to inspect or reveal individual secret keys
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-2.5 py-1.5 text-xs">
                <Filter className="w-3.5 h-3.5 text-text-muted-lm dark:text-text-muted" />
                <select
                  aria-label="Filter by Provider"
                  value={providerFilter}
                  onChange={(e) => {
                    setProviderFilter(e.target.value as 'all' | SecretProviderKey);
                    setPage(0);
                  }}
                  className="bg-transparent text-xs font-medium focus:outline-none"
                >
                  <option value="all">All Providers</option>
                  {PROVIDERS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-2.5 py-1.5 text-xs">
                <ArrowUpDown className="w-3.5 h-3.5 text-text-muted-lm dark:text-text-muted" />
                <select
                  aria-label="Sort Secrets"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'recent' | 'name' | 'provider')}
                  className="bg-transparent text-xs font-medium focus:outline-none"
                >
                  <option value="recent">Recent</option>
                  <option value="name">Name (A–Z)</option>
                  <option value="provider">Provider</option>
                </select>
              </label>
            </div>
          </div>

          {pagedSecrets.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <KeyRound className="w-7 h-7 text-text-muted-lm dark:text-text-muted mx-auto" />
              <div className="text-sm font-semibold">No secrets in current filter</div>
              <p className="text-xs text-text-muted-lm dark:text-text-muted">
                Click &quot;Add New Secret&quot; to bind a credential schema to {activeOrg.name}.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border-lm dark:border-border text-[11px] font-medium text-text-muted-lm dark:text-text-muted">
                    <th className="py-3 pl-11 pr-4">App</th>
                    <th className="py-3 px-4">Secrets count</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 pl-4 pr-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-lm/60 dark:divide-border">
                  {pagedSecrets.map((sec) => {
                    const isOpen = expandedId === sec.id;
                    const revealed = Boolean(revealedIds[sec.id]);
                    const fieldCount = Object.keys(sec.fields).length;
                    const docsHint = SECRET_PROVIDER_SCHEMAS[sec.provider]?.docsHint ?? sec.orgName;
                    return (
                      <React.Fragment key={sec.id}>
                        <tr
                          onClick={() => setExpandedId(isOpen ? null : sec.id)}
                          className="hover:bg-bg-lm/60 dark:hover:bg-bg-light/50 cursor-pointer transition-colors"
                        >
                          <td className="py-3.5 pl-4 pr-4">
                            <div className="flex items-center gap-3">
                              {isOpen ? (
                                <ChevronDown className="w-4 h-4 text-text-muted-lm dark:text-text-muted shrink-0" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-text-muted-lm dark:text-text-muted shrink-0" />
                              )}
                              <ProviderGlyph provider={sec.provider} size={32} />
                              <div className="min-w-0">
                                <div className="text-sm font-medium truncate">{sec.name}</div>
                                <div className="text-[11px] text-text-muted-lm dark:text-text-muted truncate">
                                  Credential type · {sec.provider.toLowerCase()}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-[11px] font-medium text-amber-600 dark:text-amber-300">
                              {fieldCount} secret{fieldCount === 1 ? '' : 's'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-text-muted-lm dark:text-text-muted max-w-xs truncate">
                            {docsHint}
                          </td>
                          <td className="py-3.5 pl-4 pr-5 text-right">
                            <button
                              type="button"
                              aria-label={`Toggle details for ${sec.name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedId(isOpen ? null : sec.id);
                              }}
                              className="p-1.5 rounded-md text-text-muted-lm dark:text-text-muted hover:bg-bg-lm dark:hover:bg-bg-light"
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>

                        {isOpen && (
                          <tr className="bg-bg-lm/70 dark:bg-bg-dark/60">
                            <td colSpan={4} className="px-6 py-4">
                              <div className="space-y-3">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                  {Object.entries(sec.fields).map(([key, val]) => {
                                    const isSensitive = /token|key|secret|password/i.test(key);
                                    const copyId = `${sec.id}:${key}`;
                                    return (
                                      <div
                                        key={key}
                                        className="p-3 rounded-lg bg-bg-light-lm dark:bg-bg border border-border-lm dark:border-border flex items-start justify-between gap-2"
                                      >
                                        <div className="min-w-0">
                                          <div className="text-[10px] font-mono uppercase text-text-muted-lm dark:text-text-muted">
                                            {key}
                                          </div>
                                          <div className="text-xs font-mono mt-0.5 break-all">
                                            {isSensitive && !revealed ? maskSecretValue(val) : val}
                                          </div>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => handleCopy(copyId, val)}
                                          className="p-1 rounded text-text-muted-lm hover:text-text-lm dark:hover:text-text shrink-0 cursor-pointer"
                                          title="Copy value"
                                        >
                                          {copiedKey === copyId ? (
                                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                                          ) : (
                                            <Copy className="w-3.5 h-3.5" />
                                          )}
                                        </button>
                                      </div>
                                    );
                                  })}
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                  <span className="text-[11px] font-mono text-text-muted-lm dark:text-text-muted">
                                    Scope: {sec.orgName} · Updated {formatRelativeTime(sec.lastUpdated)}
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRevealedIds((prev) => ({ ...prev, [sec.id]: !revealed }))
                                      }
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg text-xs font-medium cursor-pointer"
                                    >
                                      {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                      <span>{revealed ? 'Hide Secret' : 'Reveal Secret'}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => deleteSecret(sec.id)}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs font-medium text-rose-500 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>Delete</span>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Footer Pagination */}
          <div className="px-5 py-3.5 border-t border-border-lm dark:border-border flex items-center justify-between gap-3 text-xs text-text-muted-lm dark:text-text-muted">
            <span>Showing {visibleSecrets.length} connected applications</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-3 py-1 rounded-md border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page + 1 >= pageCount}
                onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                className="px-3 py-1 rounded-md border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Add New Secret / Apps Available Modal */}
      {dialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
          <div className="relative z-10 w-full max-w-2xl rounded-xl bg-bg-light-lm dark:bg-bg border border-border-lm dark:border-border p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ProviderGlyph provider={selectedProvider} size={34} />
                <div>
                  <h3 className="text-base font-semibold">Apps Available · Bind Scoped Credential</h3>
                  <p className="text-xs text-text-muted-lm dark:text-text-muted">{activeSchema.docsHint}</p>
                </div>
              </div>
              <button type="button" onClick={() => setDialogOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-text-muted-lm dark:text-text-muted absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={providerSearch}
                  onChange={(e) => setProviderSearch(e.target.value)}
                  placeholder="Search apps (Shopify, HubSpot, n8n, Meta Ads, OpenRouter...)"
                  className="w-full pl-8 pr-3 py-2 rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light text-xs focus:outline-none focus:border-[#0056D2]"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {filteredProviders.map((p) => {
                  const active = p === selectedProvider;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        setSelectedProvider(p);
                        setFieldValues({});
                      }}
                      className={`p-2 rounded-lg border text-left transition-all cursor-pointer flex items-center gap-2 ${
                        active
                          ? 'border-[#0056D2] bg-[#0056D2]/10 text-text-lm dark:text-text'
                          : 'border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light text-text-muted-lm dark:text-text-muted'
                      }`}
                    >
                      <ProviderGlyph provider={p} size={24} />
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold truncate">{p}</div>
                        <div className="text-[9px] text-text-muted-lm dark:text-text-muted truncate">
                          {SECRET_PROVIDER_SCHEMAS[p].category}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSaveSecret} className="space-y-3.5 border-t border-border-lm dark:border-border pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Credential Label</label>
                  <input
                    type="text"
                    required
                    value={secretName}
                    onChange={(e) => setSecretName(e.target.value)}
                    placeholder={`${selectedProvider} (${activeOrg.name})`}
                    className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Organization Scope</label>
                  <select
                    value={secretOrgId}
                    onChange={(e) => setSecretOrgId(e.target.value)}
                    className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-xs"
                  >
                    {snapshot.organizations.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {activeSchema.fields.map((def) => (
                <div key={def.key}>
                  <label className="block text-xs font-medium mb-1">{def.label}</label>
                  <input
                    type={def.secret ? 'password' : 'text'}
                    required
                    value={fieldValues[def.key] ?? ''}
                    onChange={(e) =>
                      setFieldValues((prev) => ({ ...prev, [def.key]: e.target.value }))
                    }
                    placeholder={def.placeholder}
                    className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 font-mono text-xs"
                  />
                </div>
              ))}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDialogOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-border-lm dark:border-border text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0056D2] text-white text-xs font-semibold cursor-pointer"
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
