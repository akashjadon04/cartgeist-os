'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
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
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | AssetItem['kind']>('all');
  const [selectedId, setSelectedId] = useState<string>(snapshot.assets[0]?.id ?? '');

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newKind, setNewKind] = useState<AssetItem['kind']>('sop');
  const [newFormat, setNewFormat] = useState<AssetItem['format']>('md');
  const [newTags, setNewTags] = useState('commerce, sop');
  const [newContent, setNewContent] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const visibleAssets = useMemo(() => {
    return snapshot.assets.filter((asset) => {
      const kindOk = kindFilter === 'all' ? true : asset.kind === kindFilter;
      const q = query.trim().toLowerCase();
      const qOk =
        !q ||
        asset.name.toLowerCase().includes(q) ||
        asset.tags.some((t) => t.toLowerCase().includes(q));
      return kindOk && qOk;
    });
  }, [kindFilter, query, snapshot.assets]);

  const selectedAsset =
    snapshot.assets.find((a) => a.id === selectedId) ?? visibleAssets[0] ?? null;

  const handleUploadLocal = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ext = file.name.split('.').pop()?.toLowerCase();
    const format: AssetItem['format'] = ext === 'json' ? 'json' : ext === 'csv' ? 'csv' : 'md';
    const created = addAsset({
      name: file.name,
      kind: format === 'csv' ? 'catalog' : format === 'json' ? 'dataset' : 'sop',
      format,
      tags: ['uploaded', format],
      content: text,
      orgId: activeOrg.id,
    });
    setSelectedId(created.id);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleCreateAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newContent.trim()) return;
    const filename = newName.includes('.') ? newName.trim() : `${newName.trim()}.${newFormat}`;
    const created = addAsset({
      name: filename,
      kind: newKind,
      format: newFormat,
      tags: newTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      content: newContent,
      orgId: activeOrg.id,
    });
    setSelectedId(created.id);
    setNewName('');
    setNewContent('');
    setCreateOpen(false);
  };

  const handleDownload = (asset: AssetItem) => {
    const mime =
      asset.format === 'json'
        ? 'application/json'
        : asset.format === 'csv'
          ? 'text/csv'
          : 'text/markdown';
    const blob = new Blob([asset.content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = asset.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      title="Asset & SOP Vault"
      subtitle="Upload, inspect, and export markdown SOPs, SKU margin CSVs, and agent routing JSON schemas."
      actions={
        <div className="flex items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".md,.txt,.json,.csv"
            onChange={handleUploadLocal}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E2D8] bg-white text-xs font-semibold text-[#141413] hover:border-[#059669]"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload File</span>
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141413] text-white text-xs font-semibold hover:bg-[#292926]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Asset</span>
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left List */}
        <div className="lg:col-span-5 rounded-2xl border border-[#E6E2D8] bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[160px]">
              <Search className="w-3.5 h-3.5 text-[#847F75] absolute left-3 top-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search SOPs, CSVs, tags..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] text-xs focus:bg-white focus:outline-none focus:border-[#059669]"
              />
            </div>
            <select
              aria-label="Asset Kind Filter"
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value as 'all' | AssetItem['kind'])}
              className="rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-2.5 py-1.5 text-xs font-semibold"
            >
              <option value="all">All Types</option>
              <option value="sop">SOPs</option>
              <option value="catalog">Catalogs</option>
              <option value="prompt">Prompts</option>
              <option value="dataset">Datasets</option>
            </select>
          </div>

          <div className="space-y-2 max-h-[540px] overflow-y-auto">
            {visibleAssets.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#847F75]">No matching assets found.</div>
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
                    className={`p-3 rounded-xl border cursor-pointer transition-colors ${
                      selected
                        ? 'border-[#059669] bg-[#ECFDF5]/40'
                        : 'border-[#E6E2D8] bg-[#F8F7F4]/50 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 text-[#059669] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#141413] truncate">
                            {asset.name}
                          </div>
                          <div className="text-[10px] font-mono text-[#847F75]">
                            {asset.kind.toUpperCase()} · {asset.sizeBytes} bytes ·{' '}
                            {formatRelativeTime(asset.updatedAt)}
                          </div>
                        </div>
                      </div>
                      <span className="px-1.5 py-0.5 rounded bg-white border border-[#E6E2D8] text-[10px] font-mono uppercase">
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
        <div className="lg:col-span-7 rounded-2xl border border-[#E6E2D8] bg-white p-5 space-y-4">
          {!selectedAsset ? (
            <div className="py-16 text-center text-xs text-[#847F75]">
              Select an asset from the vault to inspect or download.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6E2D8] pb-3">
                <div>
                  <h2 className="text-base font-bold text-[#141413]">{selectedAsset.name}</h2>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    {selectedAsset.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-full bg-[#F2EFE8] text-[10px] font-mono text-[#5C5A54]"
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
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download .{selectedAsset.format}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteAsset(selectedAsset.id)}
                    className="p-2 rounded-lg border border-[#E6E2D8] text-[#C2410C] hover:bg-[#FEF2F2]"
                    title="Delete Asset"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <pre className="p-4 rounded-xl border border-[#E6E2D8] bg-[#F8F7F4] font-mono text-xs text-[#141413] overflow-x-auto max-h-[460px] whitespace-pre-wrap break-words leading-relaxed">
                {selectedAsset.content}
              </pre>
            </>
          )}
        </div>
      </div>

      {/* Create Asset Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#141413]/45 backdrop-blur-[2px]"
            onClick={() => setCreateOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white border border-[#E6E2D8] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#141413]">Create Vault Asset</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 rounded-md text-[#5C5A54]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAsset} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Filename</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="q4-meta-creative-sop.md"
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:bg-white focus:outline-none focus:border-[#059669]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Kind</label>
                  <select
                    value={newKind}
                    onChange={(e) => setNewKind(e.target.value as AssetItem['kind'])}
                    className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm"
                  >
                    <option value="sop">SOP Document</option>
                    <option value="catalog">Catalog Data</option>
                    <option value="prompt">Prompt Spec</option>
                    <option value="dataset">Dataset</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Format</label>
                  <select
                    value={newFormat}
                    onChange={(e) => setNewFormat(e.target.value as AssetItem['format'])}
                    className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm"
                  >
                    <option value="md">.md</option>
                    <option value="json">.json</option>
                    <option value="csv">.csv</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] px-3 py-2 text-sm focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Content</label>
                <textarea
                  rows={6}
                  required
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="# Standard Operating Procedure..."
                  className="w-full rounded-lg border border-[#E6E2D8] bg-[#F8F7F4] p-3 font-mono text-xs focus:bg-white focus:outline-none focus:border-[#059669]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[#E6E2D8] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#059669] text-white text-xs font-semibold"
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
