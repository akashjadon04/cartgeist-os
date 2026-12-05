export type ToolScope = 'read' | 'write' | 'guarded';

export interface ToolParamSchema {
  type: 'string' | 'number' | 'boolean' | 'object';
  description: string;
  required?: boolean;
}

export interface AgentTool {
  id: string;
  name: string;
  description: string;
  scope: ToolScope;
  requiresApproval?: boolean;
  inputSchema: Record<string, ToolParamSchema>;
}

export interface SpecialistAgent {
  id: string;
  name: string;
  role: string;
  category: 'orchestrator' | 'commerce' | 'growth' | 'crm_analytics';
  description: string;
  model: string;
  systemPrompt: string;
  scheduleEnabled: boolean;
  scheduleCron: string;
  status: 'active' | 'idle' | 'scheduled';
  parentId: string | null;
  tools: AgentTool[];
  metrics: {
    calls: number;
    avgLatencyMs: number;
    successRate: number;
  };
}

export interface ToolCallTrace {
  id: string;
  agentId: string;
  agentName: string;
  toolName: string;
  scope: ToolScope;
  status: 'completed' | 'paused_hitl' | 'blocked_guardrail' | 'denied_rbac';
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  latencyMs: number;
  timestamp: string;
  hmacDigest: string;
}

export interface UploadedFileMeta {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadedAt: string;
  preview?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
  agentName?: string;
  model?: string;
  toolCalls?: ToolCallTrace[];
  hitlRequestId?: string;
  attachments?: UploadedFileMeta[];
  guardrailFlag?: {
    blocked: boolean;
    reason: string;
    severity: 'high' | 'medium';
  };
}

export interface ChatThread {
  id: string;
  title: string;
  orgId: string;
  model: string;
  createdAt: string;
  updatedAt: string;
  shareToken?: string;
  messages: ChatMessage[];
}

export interface TaskItem {
  id: string;
  title: string;
  status: 'pending' | 'completed';
  priority: 'high' | 'medium' | 'low';
  agentId: string;
  dueLabel: string;
  createdAt: string;
}

export interface OrganizationMember {
  id: string;
  name: string;
  email: string;
  role: 'Owner' | 'Admin' | 'Operator' | 'Viewer';
  status: 'Active' | 'Invited';
  joinedAt: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  industry: string;
  domain: string;
  currency: string;
  timezone: string;
  plan: string;
  brandVoice: string;
  targetAudience: string;
  totalCredits: number;
  usedCredits: number;
  creditBreakdown: {
    agentRuns: number;
    toolCalls: number;
    workflows: number;
    evals: number;
  };
  members: OrganizationMember[];
  createdAt: string;
}

export interface WorkflowNode {
  id: string;
  name: string;
  type: string;
  position: [number, number];
  parameters?: Record<string, unknown>;
}

export interface WorkflowEdge {
  from: string;
  to: string;
}

export interface WorkflowItem {
  id: string;
  name: string;
  description: string;
  active: boolean;
  mcpExposed: boolean;
  triggerType: 'webhook' | 'schedule' | 'event';
  webhookPath: string;
  category: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  lastRunAt: string | null;
  runCount: number;
  createdAt: string;
}

export interface WorkflowExecution {
  id: string;
  workflowId: string;
  workflowName: string;
  status: 'success' | 'blocked' | 'error';
  durationMs: number;
  triggerSource: string;
  payload: Record<string, unknown>;
  output: Record<string, unknown>;
  hmacDigest: string;
  executedAt: string;
}

export type SecretProviderKey =
  | 'Shopify'
  | 'HubSpot'
  | 'Meta Ads'
  | 'Google Ads'
  | 'n8n'
  | 'Mailchimp'
  | 'Zendesk'
  | 'OpenRouter'
  | 'Slack'
  | 'Google Drive';

export interface SecretEntry {
  id: string;
  name: string;
  provider: SecretProviderKey;
  orgId: string;
  orgName: string;
  fields: Record<string, string>;
  lastUpdated: string;
  status: 'connected' | 'expiring';
}

export interface AssetItem {
  id: string;
  name: string;
  kind: 'sop' | 'catalog' | 'prompt' | 'dataset';
  format: 'md' | 'json' | 'csv';
  sizeBytes: number;
  tags: string[];
  content: string;
  orgId: string;
  updatedAt: string;
}

export interface HitlRequest {
  id: string;
  threadId?: string;
  agentId: string;
  agentName: string;
  toolName: string;
  actionSummary: string;
  amountUsd: number;
  reason: string;
  input: Record<string, unknown>;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface AuditEntry {
  id: string;
  seq: number;
  actor: string;
  action: string;
  scope: ToolScope | 'system' | 'guardrail';
  target: string;
  status: 'verified' | 'blocked' | 'paused' | 'approved' | 'rejected';
  payloadHash: string;
  prevDigest: string;
  hmacDigest: string;
  timestamp: string;
}

export interface EvalCaseResult {
  id: string;
  name: string;
  category: 'routing' | 'guardrail' | 'hitl' | 'mcp_rbac' | 'math_bypass' | 'n8n_parse';
  prompt: string;
  expected: string;
  actual: string;
  passed: boolean;
  latencyMs: number;
}

export interface EvalRunSummary {
  id: string;
  ranAt: string;
  total: number;
  passed: number;
  passRate: number;
  cases: EvalCaseResult[];
}

export interface SavedPromptItem {
  id: string;
  title: string;
  prompt: string;
  model: string;
  createdAt: string;
}

export interface OperatorProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  title: string;
  location: string;
  timezone: string;
  orgId: string;
  verified: boolean;
  active: boolean;
  joinedAt: string;
  lastActiveAt: string;
  byokProvider: 'openrouter' | 'openai' | 'local';
  byokModel: string;
  byokKey: string;
}

export interface WorkspaceSnapshot {
  version: number;
  activeOrgId: string;
  sessionSignedIn: boolean;
  profile: OperatorProfile;
  organizations: Organization[];
  agents: SpecialistAgent[];
  threads: ChatThread[];
  tasks: TaskItem[];
  workflows: WorkflowItem[];
  executions: WorkflowExecution[];
  secrets: SecretEntry[];
  assets: AssetItem[];
  hitlQueue: HitlRequest[];
  auditLedger: AuditEntry[];
  savedPrompts: SavedPromptItem[];
  lastEvalRun: EvalRunSummary | null;
}
