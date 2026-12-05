'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
  Eye,
  EyeOff,
  Filter,
  ArrowUpDown,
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

  // Pagination
  const [page, setPage] = useState(0);
  const pageSize = 8;

  // Modal ("Apps Available" + schema form)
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
      subtitle="Manage your API endpoints and secure credentials with encryption and access controls."
      actions={
        <button
          type="button"
          onClick={handleOpenModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Secret</span>
        </button>
      }
    >
      <div className="space-y-8">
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
            className="rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3 py-2 text-xs font-medium text-[var(--cg-ink)] focus:outline-none focus:border-emerald-500 min-w-[200px]"
          >
            {snapshot.organizations.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
            <option value="all">All Workspaces ({snapshot.secrets.length})</option>
          </select>
          <span className="text-xs text-[var(--cg-muted)]">
            Scope: {scopeFilter === 'all' ? 'All Organizations' : activeOrg.name}
          </span>
        </div>

        {/* Hero KPI: ACTIVE CREDENTIALS + Overlapping Integration Icons */}
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[var(--cg-muted)]">
              ACTIVE CREDENTIALS
            </div>
            <div className="text-5xl font-semibold tracking-tight text-[var(--cg-ink)]">
              {visibleSecrets.length}
            </div>
            <div className="text-sm text-[var(--cg-secondary)]">
              Integration hubs · {visibleSecrets.length} stored secret{visibleSecrets.length === 1 ? '' : 's'}
            </div>
          </div>

          <div className="flex items-center -space-x-2">
            {(uniqueProviders.length > 0 ? uniqueProviders : (['HubSpot', 'Shopify'] as SecretProviderKey[]))
              .slice(0, 6)
              .map((provider) => (
                <div
                  key={provider}
                  className="w-12 h-12 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] flex items-center justify-center shadow-sm"
                  title={provider}
                >
                  <ProviderGlyph provider={provider} size={32} />
                </div>
              ))}
          </div>
        </div>

        {/* Dark Credentials Table */}
        <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--cg-border)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <KeyRound className="w-4 h-4 text-[var(--cg-secondary)]" />
              <div>
                <h2 className="text-sm font-semibold text-[var(--cg-ink)]">Credentials</h2>
                <p className="text-xs text-[var(--cg-muted)]">
                  Expand a row to see individual secret keys
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] px-2.5 py-1.5 text-xs text-[var(--cg-secondary)]">
                <Filter className="w-3.5 h-3.5 text-[var(--cg-muted)]" />
                <select
                  aria-label="Filter by Provider"
                  value={providerFilter}
                  onChange={(e) => {
                    setProviderFilter(e.target.value as 'all' | SecretProviderKey);
                    setPage(0);
                  }}
                  className="bg-transparent text-xs font-medium text-[var(--cg-ink)] focus:outline-none"
                >
                  <option value="all">All Providers</option>
                  {PROVIDERS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] px-2.5 py-1.5 text-xs text-[var(--cg-secondary)]">
                <ArrowUpDown className="w-3.5 h-3.5 text-[var(--cg-muted)]" />
                <select
                  aria-label="Sort Secrets"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'recent' | 'name' | 'provider')}
                  className="bg-transparent text-xs font-medium text-[var(--cg-ink)] focus:outline-none"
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
              <KeyRound className="w-7 h-7 text-[var(--cg-muted)] mx-auto" />
              <div className="text-sm font-semibold text-[var(--cg-ink)]">No secrets in current filter</div>
              <p className="text-xs text-[var(--cg-secondary)]">
                Click &quot;Add New Secret&quot; to bind a credential schema to {activeOrg.name}.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--cg-border)] text-[11px] font-medium text-[var(--cg-secondary)]">
                    <th className="py-3 pl-11 pr-4">App</th>
                    <th className="py-3 px-4">Secrets count</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 pl-4 pr-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cg-border)]">
                  {pagedSecrets.map((sec) => {
                    const isOpen = expandedId === sec.id;
                    const revealed = Boolean(revealedIds[sec.id]);
                    const fieldCount = Object.keys(sec.fields).length;
                    const docsHint = SECRET_PROVIDER_SCHEMAS[sec.provider]?.docsHint ?? sec.orgName;
                    return (
                      <React.Fragment key={sec.id}>
                        <tr
                          onClick={() => setExpandedId(isOpen ? null : sec.id)}
                          className="hover:bg-[var(--cg-elevated)]/60 cursor-pointer transition-colors"
                        >
                          <td className="py-3.5 pl-4 pr-4">
                            <div className="flex items-center gap-3">
                              {isOpen ? (
                                <ChevronDown className="w-4 h-4 text-[var(--cg-muted)] shrink-0" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-[var(--cg-muted)] shrink-0" />
                              )}
                              <ProviderGlyph provider={sec.provider} size={32} />
                              <div className="min-w-0">
                                <div className="text-sm font-medium text-[var(--cg-ink)] truncate">
                                  {sec.name}
                                </div>
                                <div className="text-[11px] text-[var(--cg-muted)] truncate">
                                  Credential type · {sec.provider.toLowerCase()}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-[11px] font-medium text-amber-400">
                              {fieldCount} secret{fieldCount === 1 ? '' : 's'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[var(--cg-secondary)] max-w-xs truncate">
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
                              className="p-1.5 rounded-md text-[var(--cg-secondary)] hover:bg-[var(--cg-elevated)] hover:text-[var(--cg-ink)]"
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>

                        {isOpen && (
                          <tr className="bg-[var(--cg-bg)]/60">
                            <td colSpan={4} className="px-6 py-4">
                              <div className="space-y-3">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                  {Object.entries(sec.fields).map(([key, val]) => {
                                    const isSensitive = /token|key|secret|password/i.test(key);
                                    const copyId = `${sec.id}:${key}`;
                                    return (
                                      <div
                                        key={key}
                                        className="p-3 rounded-lg bg-[var(--cg-surface)] border border-[var(--cg-border)] flex items-start justify-between gap-2"
                                      >
                                        <div className="min-w-0">
                                          <div className="text-[10px] font-mono uppercase text-[var(--cg-muted)]">
                                            {key}
                                          </div>
                                          <div className="text-xs font-mono text-[var(--cg-ink)] mt-0.5 break-all">
                                            {isSensitive && !revealed ? maskSecretValue(val) : val}
                                          </div>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => handleCopy(copyId, val)}
                                          className="p-1 rounded text-[var(--cg-muted)] hover:text-[var(--cg-ink)] shrink-0"
                                          title="Copy value"
                                        >
                                          {copiedKey === copyId ? (
                                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                                          ) : (
                                            <Copy className="w-3.5 h-3.5" />
                                          )}
                                        </button>
                                      </div>
                                    );
                                  })}
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                  <span className="text-[11px] font-mono text-[var(--cg-muted)]">
                                    Scope: {sec.orgName} · Updated {formatRelativeTime(sec.lastUpdated)}
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRevealedIds((prev) => ({ ...prev, [sec.id]: !revealed }))
                                      }
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] text-xs font-medium text-[var(--cg-ink)] hover:border-[var(--cg-border-strong)]"
                                    >
                                      {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                      <span>{revealed ? 'Hide Secret' : 'Reveal Secret'}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => deleteSecret(sec.id)}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs font-medium text-rose-400 hover:bg-rose-500/20"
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
          <div className="px-5 py-3.5 border-t border-[var(--cg-border)] flex items-center justify-between gap-3 text-xs text-[var(--cg-secondary)]">
            <span>Showing {visibleSecrets.length} connected applications</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-3 py-1 rounded-md border border-[var(--cg-border)] bg-[var(--cg-elevated)] text-xs font-medium text-[var(--cg-secondary)] disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page + 1 >= pageCount}
                onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                className="px-3 py-1 rounded-md border border-[var(--cg-border)] bg-[var(--cg-elevated)] text-xs font-medium text-[var(--cg-ink)] disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Add New Secret / Apps Available Modal */}
      {dialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setDialogOpen(false)}
          />
          <div className="relative z-10 w-full max-w-2xl rounded-2xl bg-[var(--cg-surface)] border border-[var(--cg-border)] p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ProviderGlyph provider={selectedProvider} size={34} />
                <div>
                  <h3 className="text-base font-semibold text-[var(--cg-ink)]">
                    Apps Available · Bind Scoped Credential
                  </h3>
                  <p className="text-xs text-[var(--cg-secondary)]">{activeSchema.docsHint}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDialogOpen(false)}
                className="p-1.5 rounded-md text-[var(--cg-secondary)] hover:bg-[var(--cg-elevated)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Searchable Provider Selector Grid */}
            <div className="space-y-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--cg-muted)] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={providerSearch}
                  onChange={(e) => setProviderSearch(e.target.value)}
                  placeholder="Search apps (Shopify, HubSpot, n8n, Meta Ads, OpenRouter...)"
                  className="w-full pl-8 pr-3 py-2 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] text-xs text-[var(--cg-ink)] focus:outline-none focus:border-emerald-500"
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
                          ? 'border-emerald-500 bg-emerald-500/10 text-[var(--cg-ink)]'
                          : 'border-[var(--cg-border)] bg-[var(--cg-elevated)] text-[var(--cg-secondary)] hover:border-[var(--cg-border-strong)]'
                      }`}
                    >
                      <ProviderGlyph provider={p} size={24} />
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold truncate">{p}</div>
                        <div className="text-[9px] text-[var(--cg-muted)] truncate">
                          {SECRET_PROVIDER_SCHEMAS[p].category}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSaveSecret} className="space-y-3.5 border-t border-[var(--cg-border)] pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--cg-secondary)] mb-1">
                    Credential Label
                  </label>
                  <input
                    type="text"
                    required
                    value={secretName}
                    onChange={(e) => setSecretName(e.target.value)}
                    placeholder={`${selectedProvider} (${activeOrg.name})`}
                    className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] px-3 py-2 text-xs text-[var(--cg-ink)] focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--cg-secondary)] mb-1">
                    Organization Scope
                  </label>
                  <select
                    value={secretOrgId}
                    onChange={(e) => setSecretOrgId(e.target.value)}
                    className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] px-3 py-2 text-xs text-[var(--cg-ink)] focus:outline-none focus:border-emerald-500"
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
                  <label className="block text-xs font-medium text-[var(--cg-secondary)] mb-1">
                    {def.label}
                  </label>
                  <input
                    type={def.secret ? 'password' : 'text'}
                    required
                    value={fieldValues[def.key] ?? ''}
                    onChange={(e) =>
                      setFieldValues((prev) => ({ ...prev, [def.key]: e.target.value }))
                    }
                    placeholder={def.placeholder}
                    className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] px-3 py-2 font-mono text-xs text-[var(--cg-ink)] focus:outline-none focus:border-emerald-500"
                  />
                </div>
              ))}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDialogOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-elevated)] text-xs font-semibold text-[var(--cg-secondary)] hover:text-[var(--cg-ink)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[var(--cg-btn-bg)] text-[var(--cg-btn-fg)] text-xs font-semibold hover:opacity-90 cursor-pointer"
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
