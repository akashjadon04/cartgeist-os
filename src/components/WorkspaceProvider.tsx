'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createInitialSnapshot } from '@/lib/catalog';
import { createSignedAuditEntry } from '@/lib/hmac';
import type {
  AgentTool,
  AssetItem,
  ChatMessage,
  ChatThread,
  EvalRunSummary,
  HitlRequest,
  OperatorProfile,
  Organization,
  OrganizationMember,
  SavedPromptItem,
  SecretEntry,
  SecretProviderKey,
  SpecialistAgent,
  TaskItem,
  UploadedFileMeta,
  WorkflowExecution,
  WorkflowItem,
  WorkspaceSnapshot,
} from '@/lib/types';

interface SendChatOptions {
  prompt: string;
  model?: string;
  threadId?: string;
  attachments?: UploadedFileMeta[];
}

interface WorkspaceContextValue {
  snapshot: WorkspaceSnapshot;
  hydrated: boolean;
  activeRole: OrganizationMember['role'];
  syncError: string | null;
  clearSyncError: () => void;
  activeOrg: Organization;
  refreshWorkspace: (orgId?: string) => Promise<void>;
  setActiveOrgId: (orgId: string) => void;
  signInSandbox: (email?: string, name?: string) => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUpWithPassword: (name: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<OperatorProfile>) => void;
  createOrganization: (input: {
    name: string;
    industry: string;
    domain: string;
    plan?: string;
    brandVoice?: string;
  }) => Organization;
  updateOrganization: (orgId: string, patch: Partial<Organization>) => void;
  inviteOrgMember: (orgId: string, member: { name: string; email: string; role: OrganizationMember['role'] }) => void;
  updateOrgMemberRole: (orgId: string, memberId: string, role: OrganizationMember['role']) => void;
  removeOrgMember: (orgId: string, memberId: string) => void;
  sendChatTurn: (opts: SendChatOptions) => Promise<{ thread: ChatThread; assistantMessage: ChatMessage }>;
  createEmptyThread: (title?: string, model?: string) => ChatThread;
  ensureShareToken: (threadId: string) => string;
  savePromptPreset: (title: string, prompt: string, model: string) => void;
  deleteSavedPrompt: (id: string) => void;
  addTask: (title: string, priority: TaskItem['priority'], agentId: string, dueLabel?: string) => void;
  toggleTask: (taskId: string) => void;
  deleteTask: (taskId: string) => void;
  createAgent: (input: {
    name: string;
    role: string;
    category: SpecialistAgent['category'];
    description: string;
    model: string;
    systemPrompt: string;
    parentId: string | null;
  }) => SpecialistAgent;
  updateAgent: (agentId: string, patch: Partial<SpecialistAgent>) => void;
  addToolToAgent: (agentId: string, tool: Omit<AgentTool, 'id'>) => void;
  addWorkflow: (wf: Omit<WorkflowItem, 'id' | 'createdAt' | 'lastRunAt' | 'runCount'>) => WorkflowItem;
  toggleWorkflowActive: (workflowId: string) => void;
  toggleWorkflowMcp: (workflowId: string) => void;
  deleteWorkflow: (workflowId: string) => void;
  executeWorkflowTest: (workflowId: string, payload?: Record<string, unknown>) => Promise<WorkflowExecution | null>;
  addSecret: (input: {
    name: string;
    provider: SecretProviderKey;
    orgId: string;
    fields: Record<string, string>;
  }) => SecretEntry;
  deleteSecret: (secretId: string) => void;
  addAsset: (input: Omit<AssetItem, 'id' | 'updatedAt' | 'sizeBytes'>) => AssetItem;
  deleteAsset: (assetId: string) => void;
  resolveHitl: (hitlId: string, decision: 'approved' | 'rejected') => Promise<void>;
  runEvalSuite: () => Promise<EvalRunSummary>;
  recordAuditEvent: (params: {
    actor: string;
    action: string;
    scope: 'read' | 'write' | 'guarded' | 'system' | 'guardrail';
    target: string;
    status: 'verified' | 'blocked' | 'paused' | 'approved' | 'rejected';
    payload: unknown;
  }) => void;
  resetWorkspace: () => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function createPlaceholderSnapshot(): WorkspaceSnapshot {
  const base = createInitialSnapshot();
  return {
    ...base,
    sessionSignedIn: false,
    profile: {
      ...base.profile,
      name: 'Operator',
      email: '',
      title: 'Workspace Session',
    },
    organizations: base.organizations.slice(0, 1).map((o) => ({
      ...o,
      name: 'Loading workspace...',
      members: [],
    })),
    threads: [],
    tasks: [],
    secrets: [],
    hitlQueue: [],
    executions: [],
  };
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot>(() => createPlaceholderSnapshot());
  const [hydrated, setHydrated] = useState(false);
  const [activeRole, setActiveRole] = useState<OrganizationMember['role']>('Owner');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  const snapshotRef = useRef<WorkspaceSnapshot>(snapshot);
  snapshotRef.current = snapshot;
  const syncQueueRef = useRef<Promise<void>>(Promise.resolve());

  const clearSyncError = useCallback(() => setSyncError(null), []);

  const refreshWorkspace = useCallback(async (orgId?: string) => {
    try {
      await syncQueueRef.current;
      const endpoint = orgId
        ? `/api/v1/workspace?orgId=${encodeURIComponent(orgId)}`
        : '/api/v1/workspace';
      const res = await fetch(endpoint, { cache: 'no-store' });
      if (res.status === 401) {
        const blank = { ...createInitialSnapshot(), sessionSignedIn: false };
        snapshotRef.current = blank;
        setSnapshot(blank);
        setActiveRole('Owner');
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok: boolean;
        snapshot?: WorkspaceSnapshot;
        activeRole?: OrganizationMember['role'];
      };
      if (data.ok && data.snapshot) {
        snapshotRef.current = data.snapshot;
        setSnapshot(data.snapshot);
        setActiveRole(data.activeRole ?? 'Owner');
      }
    } catch {
      // Keep current view if transient network glitch
    }
  }, []);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('cartgeist_theme');
      const resolved = savedTheme === 'light' ? 'light' : 'dark';
      setTheme(resolved);
      document.documentElement.classList.remove('dark', 'light');
      document.documentElement.classList.add(resolved);
    } catch {
      document.documentElement.classList.add('dark');
    }

    void (async () => {
      const p = typeof window !== 'undefined' ? window.location.pathname : '/';
      const isPublic =
        p === '/signin' || p.startsWith('/signin/') ||
        p === '/signup' || p.startsWith('/signup/') ||
        p === '/shared' || p.startsWith('/shared/');
      if (!isPublic) {
        await refreshWorkspace();
      }
      setHydrated(true);
    })();
  }, [refreshWorkspace]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('cartgeist_theme', next);
        const root = document.documentElement;
        root.classList.add('theme-switching');
        root.classList.remove('dark', 'light');
        root.classList.add(next);
        void root.offsetHeight;
        requestAnimationFrame(() => root.classList.remove('theme-switching'));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const syncToServer = useCallback((nextSnapshot: WorkspaceSnapshot) => {
    syncQueueRef.current = syncQueueRef.current
      .catch(() => {})
      .then(async () => {
        try {
          const res = await fetch('/api/v1/workspace', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ snapshot: nextSnapshot }),
          });
          if (res.status === 401) return;
          if (!res.ok) {
            const errData = (await res.json().catch(() => ({}))) as { error?: string };
            setSyncError(errData.error || 'Action denied by organization permissions.');
            // Re-sync authoritative state from Neon SQL
            const verifyRes = await fetch('/api/v1/workspace', { cache: 'no-store' });
            if (verifyRes.ok) {
              const verified = (await verifyRes.json()) as {
                ok: boolean;
                snapshot?: WorkspaceSnapshot;
                activeRole?: OrganizationMember['role'];
              };
              if (verified.ok && verified.snapshot) {
                snapshotRef.current = verified.snapshot;
                setSnapshot(verified.snapshot);
                setActiveRole(verified.activeRole ?? 'Owner');
              }
            }
            return;
          }
          const updated = (await res.json()) as {
            ok: boolean;
            snapshot?: WorkspaceSnapshot;
            activeRole?: OrganizationMember['role'];
          };
          if (updated.ok && updated.snapshot) {
            // Reconcile server-resolved org member statuses without wiping newer local mutations
            setSyncError(null);
            setActiveRole(updated.activeRole ?? 'Owner');
          }
        } catch {
          // Non-fatal network error
        }
      });
  }, []);

  const commit = useCallback(
    (updater: (prev: WorkspaceSnapshot) => WorkspaceSnapshot, opts?: { skipServerSync?: boolean }) => {
      const next = updater(snapshotRef.current);
      snapshotRef.current = next;
      setSnapshot(next);
      if (!opts?.skipServerSync && next.sessionSignedIn) {
        syncToServer(next);
      }
    },
    [syncToServer]
  );

  const activeOrg = useMemo(() => {
    return (
      snapshot.organizations.find((o) => o.id === snapshot.activeOrgId) ??
      snapshot.organizations[0]
    );
  }, [snapshot.organizations, snapshot.activeOrgId]);

  const setActiveOrgId = useCallback(
    (orgId: string) => {
      setSyncError(null);
      void refreshWorkspace(orgId);
    },
    [refreshWorkspace]
  );

  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/auth/sign-in/email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            password,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as { message?: string; error?: { message?: string } };
        if (!res.ok) {
          return {
            ok: false,
            error: data.message || data.error?.message || 'Invalid email or password.',
          };
        }
        await refreshWorkspace();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Network error signing in.',
        };
      }
    },
    [refreshWorkspace]
  );

  const signUpWithPassword = useCallback(
    async (name: string, email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/auth/sign-up/email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as { message?: string; error?: { message?: string } };
        if (!res.ok) {
          return {
            ok: false,
            error: data.message || data.error?.message || 'Could not create account.',
          };
        }
        await refreshWorkspace();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Network error provisioning account.',
        };
      }
    },
    [refreshWorkspace]
  );

  const signInSandbox = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/demo', { method: 'POST' });
      if (res.ok) {
        await refreshWorkspace();
        return;
      }
    } catch {
      // Fallback below
    }
    await refreshWorkspace();
  }, [refreshWorkspace]);

  const signOut = useCallback(async () => {
    try {
      await syncQueueRef.current;
      await fetch('/api/auth/session', { method: 'DELETE' });
    } catch {
      // Ignore network failure
    }
    const blank = { ...createInitialSnapshot(), sessionSignedIn: false };
    snapshotRef.current = blank;
    setSnapshot(blank);
    setActiveRole('Owner');
    setSyncError(null);
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<OperatorProfile>) => {
      commit((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          ...patch,
          lastActiveAt: new Date().toISOString(),
        },
      }));
    },
    [commit]
  );

  const createOrganization = useCallback(
    (input: { name: string; industry: string; domain: string; plan?: string; brandVoice?: string }) => {
      const id = `org-${Date.now().toString(36)}`;
      const slug = input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || id;
      const org: Organization = {
        id,
        name: input.name.trim(),
        slug,
        industry: input.industry.trim() || 'D2C Commerce',
        domain: input.domain.trim() || `${slug}.akashworks.online`,
        currency: 'USD',
        timezone: 'America/Los_Angeles',
        plan: input.plan || 'Growth Sandbox',
        brandVoice: input.brandVoice || 'Clear, empirical, high-trust editorial tone.',
        targetAudience: 'Modern online commerce buyers.',
        totalCredits: input.plan?.toLowerCase().includes('enterprise') ? 50000 : 25000,
        usedCredits: 0,
        creditBreakdown: { agentRuns: 0, toolCalls: 0, workflows: 0, evals: 0 },
        members: [
          {
            id: `mem-${Date.now().toString(36)}`,
            name: snapshot.profile.name,
            email: snapshot.profile.email,
            role: 'Owner',
            status: 'Active',
            joinedAt: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        activeOrgId: org.id,
        organizations: [...prev.organizations, org],
      }));
      return org;
    },
    [commit, snapshot.profile.email, snapshot.profile.name]
  );

  const updateOrganization = useCallback(
    (orgId: string, patch: Partial<Organization>) => {
      commit((prev) => ({
        ...prev,
        organizations: prev.organizations.map((org) => (org.id === orgId ? { ...org, ...patch } : org)),
      }));
    },
    [commit]
  );

  const inviteOrgMember = useCallback(
    (orgId: string, member: { name: string; email: string; role: OrganizationMember['role'] }) => {
      const nextMember: OrganizationMember = {
        id: `mem-${Date.now().toString(36)}-${Math.floor(10 + Math.random() * 89)}`,
        name: member.name.trim(),
        email: member.email.trim(),
        role: member.role,
        status: 'Invited',
        joinedAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        organizations: prev.organizations.map((org) =>
          org.id === orgId ? { ...org, members: [...org.members, nextMember] } : org
        ),
      }));
    },
    [commit]
  );

  const updateOrgMemberRole = useCallback(
    (orgId: string, memberId: string, role: OrganizationMember['role']) => {
      commit((prev) => ({
        ...prev,
        organizations: prev.organizations.map((org) =>
          org.id === orgId
            ? {
                ...org,
                members: org.members.map((m) => (m.id === memberId ? { ...m, role } : m)),
              }
            : org
        ),
      }));
    },
    [commit]
  );

  const removeOrgMember = useCallback(
    (orgId: string, memberId: string) => {
      commit((prev) => ({
        ...prev,
        organizations: prev.organizations.map((org) =>
          org.id === orgId
            ? { ...org, members: org.members.filter((m) => m.id !== memberId) }
            : org
        ),
      }));
    },
    [commit]
  );

  const createEmptyThread = useCallback(
    (title = 'New Operator Session', model?: string) => {
      const now = new Date().toISOString();
      const thread: ChatThread = {
        id: `chat-${Date.now().toString(36)}`,
        title,
        orgId: snapshot.activeOrgId,
        model: model || snapshot.profile.byokModel || 'cartgeist/supervisor-v2',
        createdAt: now,
        updatedAt: now,
        messages: [],
      };
      commit((prev) => ({
        ...prev,
        threads: [thread, ...prev.threads],
      }));
      return thread;
    },
    [commit, snapshot.activeOrgId, snapshot.profile.byokModel]
  );

  const sendChatTurn = useCallback(
    async (opts: SendChatOptions) => {
      const now = new Date().toISOString();
      const targetModel = opts.model || snapshot.profile.byokModel || 'cartgeist/supervisor-v2';
      const userMsg: ChatMessage = {
        id: `msg-u-${Date.now().toString(36)}`,
        role: 'user',
        content: opts.prompt.trim(),
        createdAt: now,
        attachments: opts.attachments,
      };

      const threadId = opts.threadId || `chat-${Date.now().toString(36)}`;
      const existingThread = snapshot.threads.find((t) => t.id === threadId);

      // Optimistically store user message immediately so UI shows bubble right away
      const baseThread: ChatThread = existingThread
        ? {
            ...existingThread,
            updatedAt: now,
            model: targetModel,
            messages: [...existingThread.messages, userMsg],
          }
        : {
            id: threadId,
            title: opts.prompt.trim().slice(0, 56) || 'Operator Prompt',
            orgId: snapshot.activeOrgId,
            model: targetModel,
            createdAt: now,
            updatedAt: now,
            messages: [userMsg],
          };

      commit((prev) => ({
        ...prev,
        threads: existingThread
          ? prev.threads.map((t) => (t.id === threadId ? baseThread : t))
          : [baseThread, ...prev.threads],
      }));

      const res = await fetch('/api/v1/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(snapshot.profile.byokKey ? { 'x-byok-key': snapshot.profile.byokKey } : {}),
        },
        body: JSON.stringify({
          prompt: opts.prompt.trim(),
          model: targetModel,
          orgId: snapshot.activeOrgId,
          threadId,
          byokKey: snapshot.profile.byokKey,
          byokProvider: snapshot.profile.byokProvider,
          snapshot,
        }),
      });

      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        result?: {
          content: string;
          agentName: string;
          model: string;
          toolCalls: ChatMessage['toolCalls'];
          newHitlRequests: HitlRequest[];
          newAuditEntries: WorkspaceSnapshot['auditLedger'];
          guardrailFlag?: ChatMessage['guardrailFlag'];
        };
      };

      if (!res.ok || !data.ok) {
        if (data.error) setSyncError(data.error);
      }

      const assistantMsg: ChatMessage = {
        id: `msg-a-${Date.now().toString(36)}`,
        role: 'assistant',
        content:
          data.result?.content ??
          (data.error
            ? `**Access Policy Notice:** ${data.error}`
            : 'Unable to reach execution endpoint.'),
        createdAt: new Date().toISOString(),
        agentName: data.result?.agentName ?? 'CartGeist Supervisor',
        model: data.result?.model ?? targetModel,
        toolCalls: data.result?.toolCalls ?? [],
        hitlRequestId: data.result?.newHitlRequests?.[0]?.id,
        guardrailFlag: data.result?.guardrailFlag,
      };

      const finalThread: ChatThread = {
        ...baseThread,
        updatedAt: assistantMsg.createdAt,
        messages: [...baseThread.messages, assistantMsg],
      };

      commit((prev) => {
        const creditCost = 12 + (assistantMsg.toolCalls?.length ?? 0) * 8;
        const usedAgentIds = new Set((assistantMsg.toolCalls ?? []).map((tc) => tc.agentId));
        return {
          ...prev,
          threads: prev.threads.map((t) => (t.id === threadId ? finalThread : t)),
          hitlQueue: [...(data.result?.newHitlRequests ?? []), ...prev.hitlQueue],
          auditLedger: [...prev.auditLedger, ...(data.result?.newAuditEntries ?? [])],
          agents: prev.agents.map((ag) =>
            usedAgentIds.has(ag.id)
              ? { ...ag, metrics: { ...ag.metrics, calls: ag.metrics.calls + 1 } }
              : ag
          ),
          organizations: prev.organizations.map((org) =>
            org.id === prev.activeOrgId
              ? {
                  ...org,
                  usedCredits: org.usedCredits + creditCost,
                  creditBreakdown: {
                    ...org.creditBreakdown,
                    agentRuns: org.creditBreakdown.agentRuns + 12,
                    toolCalls: org.creditBreakdown.toolCalls + (assistantMsg.toolCalls?.length ?? 0) * 8,
                  },
                }
              : org
          ),
        };
      });

      return { thread: finalThread, assistantMessage: assistantMsg };
    },
    [commit, snapshot]
  );

  const ensureShareToken = useCallback(
    (threadId: string) => {
      const existing = snapshot.threads.find((t) => t.id === threadId)?.shareToken;
      if (existing) return existing;
      const token = `cg-${threadId.replace(/^chat-/, '')}-${Math.random().toString(36).slice(2, 7)}`;
      commit((prev) => ({
        ...prev,
        threads: prev.threads.map((t) => (t.id === threadId ? { ...t, shareToken: token } : t)),
      }));
      return token;
    },
    [commit, snapshot.threads]
  );

  const savePromptPreset = useCallback(
    (title: string, prompt: string, model: string) => {
      const item: SavedPromptItem = {
        id: `sp-${Date.now().toString(36)}`,
        title: title.trim() || prompt.slice(0, 36),
        prompt: prompt.trim(),
        model,
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        savedPrompts: [item, ...prev.savedPrompts],
      }));
    },
    [commit]
  );

  const deleteSavedPrompt = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        savedPrompts: prev.savedPrompts.filter((p) => p.id !== id),
      }));
    },
    [commit]
  );

  const addTask = useCallback(
    (title: string, priority: TaskItem['priority'], agentId: string, dueLabel = 'Today') => {
      const next: TaskItem = {
        id: `task-${Date.now().toString(36)}`,
        title: title.trim(),
        status: 'pending',
        priority,
        agentId,
        dueLabel,
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({ ...prev, tasks: [next, ...prev.tasks] }));
    },
    [commit]
  );

  const toggleTask = useCallback(
    (taskId: string) => {
      commit((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId ? { ...t, status: t.status === 'pending' ? 'completed' : 'pending' } : t
        ),
      }));
    },
    [commit]
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      commit((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
      }));
    },
    [commit]
  );

  const createAgent = useCallback(
    (input: {
      name: string;
      role: string;
      category: SpecialistAgent['category'];
      description: string;
      model: string;
      systemPrompt: string;
      parentId: string | null;
    }) => {
      const agent: SpecialistAgent = {
        id: `agent-${Date.now().toString(36)}`,
        name: input.name.trim(),
        role: input.role.trim() || 'Custom Specialist',
        category: input.category,
        description: input.description.trim(),
        model: input.model || 'cartgeist/supervisor-v2',
        systemPrompt: input.systemPrompt.trim() || 'Operate strictly within assigned org tool scopes.',
        scheduleEnabled: false,
        scheduleCron: '0 * * * *',
        status: 'active',
        parentId: input.parentId || 'agent-supervisor',
        tools: [
          {
            id: `tool-${Date.now().toString(36)}`,
            name: `${input.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_inspect`,
            description: `Default read inspection tool for ${input.name}`,
            scope: 'read',
            inputSchema: { query: { type: 'string', description: 'Lookup query', required: false } },
          },
        ],
        metrics: { calls: 0, avgLatencyMs: 95, successRate: 100 },
      };
      commit((prev) => ({
        ...prev,
        agents: [...prev.agents, agent],
      }));
      return agent;
    },
    [commit]
  );

  const updateAgent = useCallback(
    (agentId: string, patch: Partial<SpecialistAgent>) => {
      commit((prev) => ({
        ...prev,
        agents: prev.agents.map((a) => (a.id === agentId ? { ...a, ...patch } : a)),
      }));
    },
    [commit]
  );

  const addToolToAgent = useCallback(
    (agentId: string, toolDef: Omit<AgentTool, 'id'>) => {
      const newTool: AgentTool = {
        ...toolDef,
        id: `tool-${Date.now().toString(36)}`,
        requiresApproval: toolDef.scope === 'guarded',
      };
      commit((prev) => ({
        ...prev,
        agents: prev.agents.map((a) =>
          a.id === agentId ? { ...a, tools: [...a.tools, newTool] } : a
        ),
      }));
    },
    [commit]
  );

  const addWorkflow = useCallback(
    (wf: Omit<WorkflowItem, 'id' | 'createdAt' | 'lastRunAt' | 'runCount'>) => {
      const created: WorkflowItem = {
        ...wf,
        id: `wf-${Date.now().toString(36)}`,
        createdAt: new Date().toISOString(),
        lastRunAt: null,
        runCount: 0,
      };
      commit((prev) => ({
        ...prev,
        workflows: [created, ...prev.workflows],
      }));
      return created;
    },
    [commit]
  );

  const toggleWorkflowActive = useCallback(
    (workflowId: string) => {
      commit((prev) => ({
        ...prev,
        workflows: prev.workflows.map((w) =>
          w.id === workflowId ? { ...w, active: !w.active } : w
        ),
      }));
    },
    [commit]
  );

  const toggleWorkflowMcp = useCallback(
    (workflowId: string) => {
      commit((prev) => ({
        ...prev,
        workflows: prev.workflows.map((w) =>
          w.id === workflowId ? { ...w, mcpExposed: !w.mcpExposed } : w
        ),
      }));
    },
    [commit]
  );

  const deleteWorkflow = useCallback(
    (workflowId: string) => {
      commit((prev) => ({
        ...prev,
        workflows: prev.workflows.filter((w) => w.id !== workflowId),
      }));
    },
    [commit]
  );

  const executeWorkflowTest = useCallback(
    async (workflowId: string, payload?: Record<string, unknown>) => {
      const res = await fetch('/api/v1/workflows/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workflowId, payload, orgId: snapshotRef.current.activeOrgId, snapshot }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        execution?: WorkflowExecution;
        audit?: WorkspaceSnapshot['auditLedger'][number];
      };
      if (!res.ok || !data.ok || !data.execution) {
        if (data.error) setSyncError(data.error);
        return null;
      }
      const execution = data.execution;
      commit((prev) => ({
        ...prev,
        workflows: prev.workflows.map((w) =>
          w.id === workflowId
            ? { ...w, lastRunAt: execution.executedAt, runCount: w.runCount + 1 }
            : w
        ),
        executions: [execution, ...prev.executions],
        auditLedger: data.audit ? [...prev.auditLedger, data.audit] : prev.auditLedger,
        organizations: prev.organizations.map((org) =>
          org.id === prev.activeOrgId
            ? {
                ...org,
                usedCredits: org.usedCredits + 18,
                creditBreakdown: {
                  ...org.creditBreakdown,
                  workflows: org.creditBreakdown.workflows + 18,
                },
              }
            : org
        ),
      }), { skipServerSync: true });
      return execution;
    },
    [commit, snapshot]
  );

  const addSecret = useCallback(
    (input: { name: string; provider: SecretProviderKey; orgId: string; fields: Record<string, string> }) => {
      const orgName =
        snapshot.organizations.find((o) => o.id === input.orgId)?.name ?? activeOrg.name;
      const entry: SecretEntry = {
        id: `sec-${Date.now().toString(36)}`,
        name: input.name.trim(),
        provider: input.provider,
        orgId: input.orgId,
        orgName,
        fields: input.fields,
        lastUpdated: new Date().toISOString(),
        status: 'connected',
      };
      commit((prev) => ({
        ...prev,
        secrets: [entry, ...prev.secrets],
      }));
      return entry;
    },
    [activeOrg.name, commit, snapshot.organizations]
  );

  const deleteSecret = useCallback(
    (secretId: string) => {
      commit((prev) => ({
        ...prev,
        secrets: prev.secrets.filter((s) => s.id !== secretId),
      }));
    },
    [commit]
  );

  const addAsset = useCallback(
    (input: Omit<AssetItem, 'id' | 'updatedAt' | 'sizeBytes'>) => {
      const asset: AssetItem = {
        ...input,
        id: `asset-${Date.now().toString(36)}`,
        sizeBytes: new Blob([input.content]).size,
        updatedAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        assets: [asset, ...prev.assets],
      }));
      return asset;
    },
    [commit]
  );

  const deleteAsset = useCallback(
    (assetId: string) => {
      commit((prev) => ({
        ...prev,
        assets: prev.assets.filter((a) => a.id !== assetId),
      }));
    },
    [commit]
  );

  const resolveHitl = useCallback(
    async (hitlId: string, decision: 'approved' | 'rejected') => {
      const res = await fetch('/api/v1/guardrails/hitl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hitlId, decision, orgId: snapshotRef.current.activeOrgId, snapshot }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        item?: HitlRequest;
        audit?: WorkspaceSnapshot['auditLedger'][number];
        executionResult?: Record<string, unknown> | null;
      };
      if (!res.ok || !data.ok || !data.item) {
        if (data.error) setSyncError(data.error);
        return;
      }
      const updatedItem = data.item;
      commit((prev) => ({
        ...prev,
        hitlQueue: prev.hitlQueue.map((h) => (h.id === hitlId ? updatedItem : h)),
        auditLedger: data.audit ? [...prev.auditLedger, data.audit] : prev.auditLedger,
        threads: updatedItem.threadId
          ? prev.threads.map((t) =>
              t.id === updatedItem.threadId
                ? {
                    ...t,
                    updatedAt: updatedItem.resolvedAt ?? new Date().toISOString(),
                    messages: [
                      ...t.messages.map((m) =>
                        m.toolCalls?.length
                          ? {
                              ...m,
                              toolCalls: m.toolCalls.map((tc) =>
                                tc.status === 'paused_hitl' &&
                                (tc.toolName === updatedItem.toolName || m.hitlRequestId === hitlId)
                                  ? {
                                      ...tc,
                                      status:
                                        decision === 'approved'
                                          ? ('completed' as const)
                                          : ('blocked_guardrail' as const),
                                      output:
                                        decision === 'approved' && data.executionResult
                                          ? data.executionResult
                                          : { ...tc.output, hitlDecision: decision },
                                    }
                                  : tc
                              ),
                            }
                          : m
                      ),
                      {
                        id: `m-hitl-${Date.now().toString(36)}`,
                        role: 'assistant',
                        agentName: 'CartGeist Guardrails · HITL',
                        content:
                          decision === 'approved'
                            ? `**HITL Approved by ${prev.profile.name}** — Executed \`${updatedItem.toolName}\`: \`${JSON.stringify(data.executionResult)}\``
                            : `**HITL Rejected by ${prev.profile.name}** — Cancelled \`${updatedItem.toolName}\` ($${updatedItem.amountUsd.toFixed(2)}).`,
                        createdAt: updatedItem.resolvedAt ?? new Date().toISOString(),
                      },
                    ],
                  }
                : t
            )
          : prev.threads,
      }), { skipServerSync: true });
    },
    [commit, snapshot]
  );

  const runEvalSuite = useCallback(async () => {
    const res = await fetch('/api/v1/evals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orgId: snapshotRef.current.activeOrgId, snapshot }),
    });
    const data = (await res.json()) as { ok: boolean; summary: EvalRunSummary };
    commit((prev) => ({
      ...prev,
      lastEvalRun: data.summary,
      organizations: prev.organizations.map((org) =>
        org.id === prev.activeOrgId
          ? {
              ...org,
              usedCredits: org.usedCredits + 24,
              creditBreakdown: { ...org.creditBreakdown, evals: org.creditBreakdown.evals + 24 },
            }
          : org
      ),
    }), { skipServerSync: true });
    return data.summary;
  }, [commit, snapshot]);

  const recordAuditEvent = useCallback(
    (params: {
      actor: string;
      action: string;
      scope: 'read' | 'write' | 'guarded' | 'system' | 'guardrail';
      target: string;
      status: 'verified' | 'blocked' | 'paused' | 'approved' | 'rejected';
      payload: unknown;
    }) => {
      commit((prev) => {
        const ordered = [...prev.auditLedger].sort((a, b) => a.seq - b.seq);
        const lastSeq = ordered.length ? ordered[ordered.length - 1].seq : 0;
        const prevDigest = ordered.length ? ordered[ordered.length - 1].hmacDigest : 'GENESIS';
        const entry = createSignedAuditEntry({
          id: `aud-${Date.now().toString(36)}-${lastSeq + 1}`,
          seq: lastSeq + 1,
          actor: params.actor,
          action: params.action,
          scope: params.scope,
          target: params.target,
          status: params.status,
          payload: params.payload,
          prevDigest,
        });
        return {
          ...prev,
          auditLedger: [...prev.auditLedger, entry],
        };
      });
    },
    [commit]
  );

  const resetWorkspace = useCallback(() => {
    const base = createInitialSnapshot();
    const isDemo = snapshotRef.current.activeOrgId === 'org-akash-commerce';
    const fresh: WorkspaceSnapshot = {
      ...base,
      activeOrgId: snapshotRef.current.activeOrgId,
      profile: snapshotRef.current.profile,
      organizations: snapshotRef.current.organizations,
      secrets: isDemo ? base.secrets : [],
      hitlQueue: isDemo ? base.hitlQueue : [],
      threads: isDemo ? base.threads : [],
    };
    snapshotRef.current = fresh;
    setSnapshot(fresh);
    syncToServer(fresh);
  }, [syncToServer]);

  const value: WorkspaceContextValue = {
    snapshot,
    hydrated,
    activeRole,
    syncError,
    clearSyncError,
    activeOrg,
    refreshWorkspace,
    setActiveOrgId,
    signInSandbox,
    signInWithPassword,
    signUpWithPassword,
    signOut,
    updateProfile,
    createOrganization,
    updateOrganization,
    inviteOrgMember,
    updateOrgMemberRole,
    removeOrgMember,
    sendChatTurn,
    createEmptyThread,
    ensureShareToken,
    savePromptPreset,
    deleteSavedPrompt,
    addTask,
    toggleTask,
    deleteTask,
    createAgent,
    updateAgent,
    addToolToAgent,
    addWorkflow,
    toggleWorkflowActive,
    toggleWorkflowMcp,
    deleteWorkflow,
    executeWorkflowTest,
    addSecret,
    deleteSecret,
    addAsset,
    deleteAsset,
    resolveHitl,
    runEvalSuite,
    recordAuditEvent,
    resetWorkspace,
    theme,
    toggleTheme,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider');
  }
  return ctx;
}
