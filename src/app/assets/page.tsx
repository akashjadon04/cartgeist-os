'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useWorkspace } from '@/components/WorkspaceProvider';
import type { AssetItem } from '@/lib/types';
import { formatRelativeTime } from '@/lib/workspace-store';

export default function AssetsPage() {
  const { snapshot, activeOrg, addAsset, deleteAsset } = useWorkspace();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | AssetItem['kind']>('all');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [selectedId, setSelectedId] = useState<string | null>(snapshot.assets[0]?.id ?? null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newKind, setNewKind] = useState<AssetItem['kind']>('sop');
  const [newFormat, setNewFormat] = useState<AssetItem['format']>('md');
  const [newTags, setNewTags] = useState('commerce, sop');
  const [newContent, setNewContent] = useState('');

  const visibleAssets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return snapshot.assets.filter((asset) => {
      if (kindFilter !== 'all' && asset.kind !== kindFilter) return false;
      if (!q) return true;
      const tags = Array.isArray(asset.tags) ? asset.tags : [];
      return (
        asset.name.toLowerCase().includes(q) ||
        tags.some((t) => t.toLowerCase().includes(q)) ||
        asset.content.toLowerCase().includes(q)
      );
    });
  }, [snapshot.assets, kindFilter, query]);

  const selectedAsset = useMemo(() => {
    if (!visibleAssets.length) return null;
    return visibleAssets.find((a) => a.id === selectedId) ?? visibleAssets[0];
  }, [visibleAssets, selectedId]);

  const handleUploadLocal = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const ext = file.name.split('.').pop()?.toLowerCase();
      const format: AssetItem['format'] =
        ext === 'csv' ? 'csv' : ext === 'json' ? 'json' : 'md';
      const created = addAsset({
        orgId: activeOrg.id,
        name: file.name,
        kind: format === 'csv' ? 'dataset' : format === 'json' ? 'catalog' : 'sop',
        format,
        tags: ['uploaded', format],
        content: text || `# Uploaded file ${file.name}\n`,
      });
      setSelectedId(created.id);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCreateAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newContent.trim()) return;
    const created = addAsset({
      orgId: activeOrg.id,
      name: newName.trim(),
      kind: newKind,
      format: newFormat,
      tags: newTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      content: newContent,
    });
    setSelectedId(created.id);
    setNewName('');
    setNewContent('');
    setCreateOpen(false);
  };

  const handleDownload = (asset: AssetItem) => {
    const blob = new Blob([asset.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = asset.name.endsWith(`.${asset.format}`) ? asset.name : `${asset.name}.${asset.format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      title="Assets"
      subtitle="Versioned SOP documents, catalog CSVs, prompt specs, and audit datasets synced across agent tools."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg-light p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                viewMode === 'list' ? 'bg-bg-lm dark:bg-bg text-text-lm dark:text-text shadow-xs' : 'text-text-muted-lm'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                viewMode === 'grid' ? 'bg-bg-lm dark:bg-bg text-text-lm dark:text-text shadow-xs' : 'text-text-muted-lm'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Grid</span>
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".md,.txt,.json,.csv"
            onChange={handleUploadLocal}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg text-xs font-semibold hover:border-[#0056D2] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload File</span>
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0056D2] hover:bg-[#0044A8] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Asset</span>
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start pb-8">
        {/* Left Explorer */}
        <div className="lg:col-span-5 rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-4 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[160px]">
              <Search className="w-3.5 h-3.5 text-text-muted-lm dark:text-text-muted absolute left-3 top-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search SOPs, CSVs, tags..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light text-xs focus:outline-none focus:border-[#0056D2]"
              />
            </div>
            <select
              aria-label="Asset Kind Filter"
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value as 'all' | AssetItem['kind'])}
              className="rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-2.5 py-1.5 text-xs font-medium"
            >
              <option value="all">All Types</option>
              <option value="sop">SOPs</option>
              <option value="catalog">Catalogs</option>
              <option value="prompt">Prompts</option>
              <option value="dataset">Datasets</option>
            </select>
          </div>

          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[540px] overflow-y-auto'
                : 'space-y-2 max-h-[540px] overflow-y-auto'
            }
          >
            {visibleAssets.length === 0 ? (
              <div className="py-10 text-center text-xs text-text-muted-lm dark:text-text-muted col-span-2">
                No matching assets found.
              </div>
            ) : (
              visibleAssets.map((asset) => {
                const selected = selectedAsset?.id === asset.id;
                const Icon =
                  asset.format === 'csv'
                    ? FileSpreadsheet
                    : asset.format === 'json'
                      ? FileCode2
                      : FileText;
                return (
                  <div
                    key={asset.id}
                    onClick={() => setSelectedId(asset.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setSelectedId(asset.id);
                    }}
                    className={`p-3 rounded-xl border-2 cursor-pointer transition-colors ${
                      selected
                        ? 'border-[#0056D2] bg-[#0056D2]/10'
                        : 'border-border-lm/70 dark:border-border bg-bg-lm dark:bg-bg-light hover:border-[#0056D2]/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 text-[#0056D2] dark:text-primary shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{asset.name}</div>
                          <div className="text-[10px] font-mono text-text-muted-lm dark:text-text-muted">
                            {asset.kind.toUpperCase()} · {asset.sizeBytes} bytes ·{' '}
                            {formatRelativeTime(asset.updatedAt)}
                          </div>
                        </div>
                      </div>
                      <span className="px-1.5 py-0.5 rounded bg-bg-light-lm dark:bg-bg border border-border-lm dark:border-border text-[10px] font-mono uppercase">
                        .{asset.format}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Preview Pane */}
        <div className="lg:col-span-7 rounded-xl border border-border-lm dark:border-border bg-bg-light-lm dark:bg-bg p-5 space-y-4 shadow-xs">
          {!selectedAsset ? (
            <div className="py-16 text-center text-xs text-text-muted-lm dark:text-text-muted">
              Select an asset from the vault to inspect or download.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-lm dark:border-border pb-3">
                <div>
                  <h2 className="text-base font-semibold">{selectedAsset.name}</h2>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    {(Array.isArray(selectedAsset.tags) ? selectedAsset.tags : []).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-full bg-bg-lm dark:bg-bg-light border border-border-lm dark:border-border text-[10px] font-mono"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownload(selectedAsset)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0056D2] hover:bg-[#0044A8] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download .{selectedAsset.format}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteAsset(selectedAsset.id)}
                    className="p-2 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-500 cursor-pointer"
                    title="Delete Asset"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <pre className="p-4 rounded-xl border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light font-mono text-xs overflow-x-auto max-h-[460px] whitespace-pre-wrap break-words leading-relaxed">
                {selectedAsset.content}
              </pre>
            </>
          )}
        </div>
      </div>

      {/* Create Asset Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
          <div className="relative z-10 w-full max-w-lg rounded-xl bg-bg-light-lm dark:bg-bg border border-border-lm dark:border-border p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Create Vault Asset</h3>
              <button type="button" onClick={() => setCreateOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAsset} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium mb-1">Filename</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="q4-meta-creative-sop.md"
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Kind</label>
                  <select
                    value={newKind}
                    onChange={(e) => setNewKind(e.target.value as AssetItem['kind'])}
                    className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
                  >
                    <option value="sop">SOP Document</option>
                    <option value="catalog">Catalog Data</option>
                    <option value="prompt">Prompt Spec</option>
                    <option value="dataset">Dataset</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Format</label>
                  <select
                    value={newFormat}
                    onChange={(e) => setNewFormat(e.target.value as AssetItem['format'])}
                    className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
                  >
                    <option value="md">.md</option>
                    <option value="json">.json</option>
                    <option value="csv">.csv</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Content</label>
                <textarea
                  rows={6}
                  required
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="# Standard Operating Procedure..."
                  className="w-full rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light p-3 font-mono text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-border-lm dark:border-border text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0056D2] text-white text-xs font-semibold cursor-pointer"
                >
                  Save to Vault
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
