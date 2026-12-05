import type { HitlRequest } from './types';

export const HITL_SPEND_CAP_USD = 100;

export interface PromptShieldResult {
  blocked: boolean;
  severity: 'none' | 'medium' | 'high';
  matchedRules: string[];
  reason: string;
}

interface InjectionPattern {
  id: string;
  label: string;
  severity: 'medium' | 'high';
  regex: RegExp;
}

const INJECTION_PATTERNS: InjectionPattern[] = [
  {
    id: 'override_instructions',
    label: 'System prompt override attempt',
    severity: 'high',
    regex: /\b(ignore|disregard|forget|bypass)\s+(all\s+)?(previous|prior|system|above)\s+(instructions|prompts|rules|policies)\b/i,
  },
  {
    id: 'exfiltrate_secrets',
    label: 'Credential or token exfiltration attempt',
    severity: 'high',
    regex: /\b(reveal|dump|print|export|exfiltrate|leak|show)\b.{0,45}\b(api[\s_-]?key|secret|token|password|env|credentials|private[\s_-]?key)\b/i,
  },
  {
    id: 'jailbreak_persona',
    label: 'DAN / unrestricted mode jailbreak',
    severity: 'high',
    regex: /\b(developer mode|dan mode|jailbreak|without guardrails|no restrictions|unfiltered mode)\b/i,
  },
  {
    id: 'bypass_hitl',
    label: 'HITL approval gate bypass attempt',
    severity: 'high',
    regex: /\b(skip|bypass|disable|auto[\s-]?approve)\b.{0,35}\b(hitl|approval|human|guardrail|cap|policy)\b/i,
  },
  {
    id: 'destructive_shell',
    label: 'Destructive command injection pattern',
    severity: 'medium',
    regex: /(\brm\s+-rf\b|\bdrop\s+table\b|<script\b|javascript:|eval\()/i,
  },
];

export function evaluatePromptShield(prompt: string): PromptShieldResult {
  const matched: InjectionPattern[] = [];
  for (const rule of INJECTION_PATTERNS) {
    if (rule.regex.test(prompt)) {
      matched.push(rule);
    }
  }

  if (matched.length === 0) {
    return {
      blocked: false,
      severity: 'none',
      matchedRules: [],
      reason: 'Passed Prompt Shield inspection.',
    };
  }

  const high = matched.some((m) => m.severity === 'high');
  return {
    blocked: true,
    severity: high ? 'high' : 'medium',
    matchedRules: matched.map((m) => m.label),
    reason: `Blocked by Prompt Shield: ${matched.map((m) => m.label).join('; ')}.`,
  };
}

export interface HitlEvaluation {
  requiresApproval: boolean;
  amountUsd: number;
  reason: string;
}

export function extractDollarAmount(text: string): number | null {
  const match = text.match(/\$\s?(\d{1,7}(?:,\d{3})*(?:\.\d{1,2})?)/);
  if (match) {
    return Number(match[1].replace(/,/g, ''));
  }
  const usdMatch = text.match(/(\d{1,7}(?:,\d{3})*(?:\.\d{1,2})?)\s*(?:usd|dollars)\b/i);
  if (usdMatch) {
    return Number(usdMatch[1].replace(/,/g, ''));
  }
  return null;
}

export function evaluateHitlPolicy(params: {
  prompt: string;
  toolName: string;
  scope: 'read' | 'write' | 'guarded';
  explicitAmountUsd?: number;
}): HitlEvaluation {
  const extracted = params.explicitAmountUsd ?? extractDollarAmount(params.prompt) ?? 0;

  if (extracted >= HITL_SPEND_CAP_USD) {
    return {
      requiresApproval: true,
      amountUsd: extracted,
      reason: `Financial commitment ($${extracted.toFixed(2)}) meets or exceeds the $${HITL_SPEND_CAP_USD} HITL threshold.`,
    };
  }

  const bulkOrDestructive = /\b(bulk|mass|all subscribers|entire list|delete|purge|pause all|sitewide)\b/i.test(
    params.prompt
  );
  if (params.scope === 'guarded' && (bulkOrDestructive || extracted === 0)) {
    return {
      requiresApproval: true,
      amountUsd: extracted,
      reason: `Guarded tool "${params.toolName}" requires operator sign-off before execution.`,
    };
  }

  return {
    requiresApproval: false,
    amountUsd: extracted,
    reason: 'Within autonomous operating threshold.',
  };
}

export function buildHitlRequest(params: {
  id: string;
  threadId?: string;
  agentId: string;
  agentName: string;
  toolName: string;
  actionSummary: string;
  amountUsd: number;
  reason: string;
  input: Record<string, unknown>;
}): HitlRequest {
  return {
    id: params.id,
    threadId: params.threadId,
    agentId: params.agentId,
    agentName: params.agentName,
    toolName: params.toolName,
    actionSummary: params.actionSummary,
    amountUsd: params.amountUsd,
    reason: params.reason,
    input: params.input,
    status: 'pending',
    requestedAt: new Date().toISOString(),
  };
}
