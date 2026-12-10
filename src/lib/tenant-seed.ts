import { createInitialSnapshot, INITIAL_AGENTS } from './catalog';
import { createSignedAuditEntry } from './hmac';
import type {
  AssetItem,
  ChatThread,
  Organization,
  OrganizationMember,
  SavedPromptItem,
  SpecialistAgent,
  TaskItem,
  WorkflowItem,
  WorkspaceSnapshot,
} from './types';

export interface SeededOrgBundle {
  org: Organization;
  members: OrganizationMember[];
  workspace: Pick<
    WorkspaceSnapshot,
    | 'agents'
    | 'threads'
    | 'tasks'
    | 'workflows'
    | 'executions'
    | 'secrets'
    | 'assets'
    | 'hitlQueue'
    | 'auditLedger'
    | 'savedPrompts'
    | 'lastEvalRun'
  >;
}

/**
 * Builds the rich Demo Operator bundle (Akash Jadon) from catalog defaults.
 */
export function buildDemoOperatorSeed(): {
  activeOrgId: string;
  bundles: SeededOrgBundle[];
} {
  const initial = createInitialSnapshot();
  const primaryOrg = initial.organizations[0];
  const secondaryOrg = initial.organizations[1];

  const emptySecondaryWorkspace: SeededOrgBundle['workspace'] = {
    agents: INITIAL_AGENTS.map((a) => ({
      ...a,
      tools: a.tools.map((t) => ({ ...t })),
      metrics: { calls: 0, avgLatencyMs: a.metrics.avgLatencyMs, successRate: 100 },
    })),
    threads: [],
    tasks: [],
    workflows: initial.workflows.slice(0, 1).map((w) => ({
      ...w,
      id: `wf-personal-${w.id}`,
      runCount: 0,
      lastRunAt: null,
    })),
    executions: [],
    secrets: initial.secrets.filter((s) => s.orgId === secondaryOrg.id),
    assets: initial.assets.filter((a) => a.orgId === secondaryOrg.id),
    hitlQueue: [],
    auditLedger: [
      createSignedAuditEntry({
        id: 'aud-personal-genesis',
        seq: 1,
        actor: 'Akash Jadon',
        action: 'workspace:initialized',
        scope: 'system',
        target: secondaryOrg.name,
        status: 'verified',
        payload: { orgId: secondaryOrg.id },
        prevDigest: 'GENESIS',
      }),
    ],
    savedPrompts: initial.savedPrompts.map((p) => ({ ...p })),
    lastEvalRun: null,
  };

  return {
    activeOrgId: primaryOrg.id,
    bundles: [
      {
        org: primaryOrg,
        members: primaryOrg.members.map((m, idx) => ({
          ...m,
          id: m.id,
          email: idx === 0 ? 'akash@akashworks.online' : m.email,
        })),
        workspace: {
          agents: initial.agents,
          threads: initial.threads,
          tasks: initial.tasks,
          workflows: initial.workflows,
          executions: initial.executions,
          secrets: initial.secrets,
          assets: initial.assets,
          hitlQueue: initial.hitlQueue,
          auditLedger: initial.auditLedger,
          savedPrompts: initial.savedPrompts,
          lastEvalRun: initial.lastEvalRun,
        },
      },
      {
        org: {
          ...secondaryOrg,
          members: secondaryOrg.members.map((m) => ({
            ...m,
            email: 'akash@akashworks.online',
          })),
        },
        members: secondaryOrg.members.map((m) => ({
          ...m,
          email: 'akash@akashworks.online',
        })),
        workspace: emptySecondaryWorkspace,
      },
    ],
  };
}

/**
 * Builds a clean, isolated Postgres tenant workspace for a newly signed-up user.
 * Zero secrets, zero chats, zero HITL items leak from other tenants.
 */
export function buildIsolatedOrgBundle(input: {
  orgId: string;
  orgName?: string;
  userId: string;
  userName: string;
  userEmail: string;
  industry?: string;
  domain?: string;
}): SeededOrgBundle {
  const now = new Date().toISOString();
  const cleanName = input.userName.trim() || input.userEmail.split('@')[0] || 'Operator';
  const orgTitle = input.orgName?.trim() || `${cleanName.split(' ')[0]} Commerce HQ`;
  const slug =
    orgTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || input.orgId;

  const org: Organization = {
    id: input.orgId,
    name: orgTitle,
    slug,
    industry: input.industry?.trim() || 'D2C Commerce',
    domain: input.domain?.trim() || `${slug}.akashworks.online`,
    currency: 'USD',
    timezone: 'America/Los_Angeles',
    plan: 'Team Workspace',
    brandVoice: 'Clear, empirical, high-trust commerce tone.',
    targetAudience: 'Direct-to-consumer store buyers.',
    totalCredits: 25000,
    usedCredits: 0,
    creditBreakdown: { agentRuns: 0, toolCalls: 0, workflows: 0, evals: 0 },
    members: [
      {
        id: `mem-${input.orgId}-owner`,
        name: cleanName,
        email: input.userEmail.toLowerCase(),
        role: 'Owner',
        status: 'Active',
        joinedAt: now,
      },
    ],
    createdAt: now,
  };

  const agents: SpecialistAgent[] = INITIAL_AGENTS.map((ag) => ({
    ...ag,
    tools: ag.tools.map((t) => ({ ...t })),
    metrics: {
      calls: 0,
      avgLatencyMs: ag.metrics.avgLatencyMs,
      successRate: 100,
    },
  }));

  const starterWorkflow: WorkflowItem = {
    id: `wf-${slug}-pulse`,
    name: 'Storefront Health & Anomaly Guard',
    description: 'Inspect Shopify SKU inventory and flag low-stock margins with HITL refund guardrails.',
    triggerType: 'schedule',
    webhookPath: `/webhooks/${slug}/storefront-pulse`,
    category: 'Inventory & Guardrails',
    active: true,
    mcpExposed: true,
    createdAt: now,
    lastRunAt: null,
    runCount: 0,
    nodes: [
      {
        id: 'n1',
        name: 'Every 4 Hours Trigger',
        type: 'n8n-nodes-base.scheduleTrigger',
        position: [40, 120],
        parameters: { cron: '0 */4 * * *' },
      },
      {
        id: 'n2',
        name: 'Inventory Risk Guard',
        type: 'n8n-nodes-base.function',
        position: [320, 120],
        parameters: { agent: 'agent-shopify', hitlThresholdUsd: 100 },
      },
    ],
    edges: [{ from: 'n1', to: 'n2' }],
  };

  const starterTasks: TaskItem[] = [
    {
      id: `task-${slug}-welcome`,
      title: 'Add first storefront integration secret or run Supervisor check',
      status: 'pending',
      priority: 'high',
      agentId: 'agent-supervisor',
      dueLabel: 'Today',
      createdAt: now,
    },
  ];

  const policyContent = `# ${orgTitle} Operating Guardrails\n\n- Transactions >= $100 pause automatically in HITL Guardrails.\n- Read and write MCP scopes follow operator RBAC role boundaries.\n- All state is persisted permanently in Neon Postgres SQL.`;
  const starterAssets: AssetItem[] = [
    {
      id: `asset-${slug}-playbook`,
      name: 'Workspace Guardrails Policy.md',
      kind: 'sop',
      format: 'md',
      orgId: input.orgId,
      tags: ['guardrails', 'hitl', 'policy'],
      sizeBytes: policyContent.length,
      updatedAt: now,
      content: policyContent,
    },
  ];

  const starterThread: ChatThread = {
    id: `chat-${slug}-welcome`,
    title: `${orgTitle} — Ready to Launch`,
    orgId: input.orgId,
    model: 'cartgeist/supervisor-v2',
    createdAt: now,
    updatedAt: now,
    messages: [],
  };

  const savedPrompts: SavedPromptItem[] = [
    {
      id: `sp-${slug}-1`,
      title: 'Test HITL Refund Guardrail ($185)',
      prompt: 'Issue a $185 refund on Shopify order #ORD-1042 for damaged packaging.',
      model: 'cartgeist/supervisor-v2',
      createdAt: now,
    },
    {
      id: `sp-${slug}-2`,
      title: 'Inspect Multi-Channel Storefront Health',
      prompt: 'Summarize Shopify low-stock SKUs and open customer escalations.',
      model: 'cartgeist/supervisor-v2',
      createdAt: now,
    },
  ];

  const genesisAudit = createSignedAuditEntry({
    id: `aud-${slug}-1`,
    seq: 1,
    actor: cleanName,
    action: 'workspace:provisioned',
    scope: 'system',
    target: `${orgTitle} (Neon SQL)`,
    status: 'verified',
    payload: { orgId: input.orgId, isolation: 'per-tenant', ownerEmail: input.userEmail.toLowerCase() },
    prevDigest: 'GENESIS',
    timestamp: now,
  });

  return {
    org,
    members: org.members,
    workspace: {
      agents,
      threads: [starterThread],
      tasks: starterTasks,
      workflows: [starterWorkflow],
      executions: [],
      secrets: [],
      assets: starterAssets,
      hitlQueue: [],
      auditLedger: [genesisAudit],
      savedPrompts,
      lastEvalRun: null,
    },
  };
}
