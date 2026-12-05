import type { WorkflowEdge, WorkflowItem, WorkflowNode } from './types';

interface RawN8nNode {
  id?: string;
  name?: string;
  type?: string;
  position?: unknown;
  parameters?: Record<string, unknown>;
}

interface RawN8nPayload {
  name?: string;
  description?: string;
  nodes?: RawN8nNode[];
  connections?: Record<
    string,
    {
      main?: Array<Array<{ node?: string }>>;
    }
  >;
}

export interface ParsedN8nResult {
  ok: boolean;
  error?: string;
  workflow?: Omit<WorkflowItem, 'id' | 'createdAt' | 'lastRunAt' | 'runCount'>;
}

export function parseN8nWorkflowJson(rawJson: string, fallbackName = 'Imported n8n Flow'): ParsedN8nResult {
  let parsed: RawN8nPayload;
  try {
    parsed = JSON.parse(rawJson) as RawN8nPayload;
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Please paste a valid n8n export JSON.' };
  }

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.nodes) || parsed.nodes.length === 0) {
    return {
      ok: false,
      error: 'Missing n8n "nodes" array. Expected an exported n8n workflow JSON object.',
    };
  }

  const nodes: WorkflowNode[] = parsed.nodes.map((node, index) => {
    const pos = Array.isArray(node.position) && node.position.length >= 2
      ? [Number(node.position[0]) || index * 220, Number(node.position[1]) || 120] as [number, number]
      : [index * 220, 120] as [number, number];

    return {
      id: String(node.id || `node-${index + 1}`),
      name: String(node.name || `Step ${index + 1}`),
      type: String(node.type || 'n8n-nodes-base.function'),
      position: pos,
      parameters: node.parameters && typeof node.parameters === 'object' ? node.parameters : undefined,
    };
  });

  const edges: WorkflowEdge[] = [];
  if (parsed.connections && typeof parsed.connections === 'object') {
    for (const [sourceName, connGroup] of Object.entries(parsed.connections)) {
      const mainBranches = connGroup?.main;
      if (!Array.isArray(mainBranches)) continue;
      for (const branch of mainBranches) {
        if (!Array.isArray(branch)) continue;
        for (const target of branch) {
          if (target?.node) {
            edges.push({ from: sourceName, to: String(target.node) });
          }
        }
      }
    }
  }

  if (edges.length === 0 && nodes.length > 1) {
    for (let i = 0; i < nodes.length - 1; i += 1) {
      edges.push({ from: nodes[i].name, to: nodes[i + 1].name });
    }
  }

  const firstType = nodes[0]?.type.toLowerCase() ?? '';
  const triggerType: WorkflowItem['triggerType'] = firstType.includes('cron') || firstType.includes('schedule')
    ? 'schedule'
    : firstType.includes('webhook')
      ? 'webhook'
      : 'event';

  const name = (parsed.name && parsed.name.trim()) || fallbackName;
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'custom-flow';

  return {
    ok: true,
    workflow: {
      name,
      description:
        parsed.description?.trim() ||
        `Imported ${nodes.length}-node n8n automation (${nodes.map((n) => n.name).join(' -> ')}).`,
      active: true,
      mcpExposed: true,
      triggerType,
      webhookPath: `/webhook/${slug}`,
      category: 'Automation',
      nodes,
      edges,
    },
  };
}

export const SAMPLE_N8N_IMPORT_JSON = JSON.stringify(
  {
    name: 'VIP Cart Abandonment Recovery',
    description: 'Scores abandoned high-AOV Shopify checkouts and routes VIP outreach via HubSpot & Mailchimp.',
    nodes: [
      {
        id: 'n1',
        name: 'Shopify Checkout Webhook',
        type: 'n8n-nodes-base.webhook',
        position: [60, 140],
        parameters: { path: 'vip-cart-recovery', httpMethod: 'POST' },
      },
      {
        id: 'n2',
        name: 'Order Value >= $150 Filter',
        type: 'n8n-nodes-base.if',
        position: [310, 140],
        parameters: { condition: 'subtotal_price >= 150' },
      },
      {
        id: 'n3',
        name: 'HubSpot Deal Enricher',
        type: 'n8n-nodes-base.hubspot',
        position: [560, 80],
        parameters: { resource: 'deal', operation: 'upsert' },
      },
      {
        id: 'n4',
        name: 'Mailchimp Concierge Trigger',
        type: 'n8n-nodes-base.mailchimp',
        position: [810, 140],
        parameters: { list: 'vip-recovery-flow' },
      },
    ],
    connections: {
      'Shopify Checkout Webhook': { main: [[{ node: 'Order Value >= $150 Filter' }]] },
      'Order Value >= $150 Filter': { main: [[{ node: 'HubSpot Deal Enricher' }]] },
      'HubSpot Deal Enricher': { main: [[{ node: 'Mailchimp Concierge Trigger' }]] },
    },
  },
  null,
  2
);
