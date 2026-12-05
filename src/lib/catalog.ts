import { createSignedAuditEntry } from './hmac';
import type {
  AgentTool,
  AssetItem,
  AuditEntry,
  ChatThread,
  HitlRequest,
  OperatorProfile,
  Organization,
  SavedPromptItem,
  SecretEntry,
  SecretProviderKey,
  SpecialistAgent,
  TaskItem,
  WorkflowExecution,
  WorkflowItem,
  WorkspaceSnapshot,
} from './types';

export interface SecretFieldDef {
  key: string;
  label: string;
  placeholder: string;
  secret?: boolean;
}

export const SECRET_PROVIDER_SCHEMAS: Record<
  SecretProviderKey,
  { category: string; docsHint: string; fields: SecretFieldDef[] }
> = {
  Shopify: {
    category: 'Storefront',
    docsHint: 'Admin API token & myshopify.com domain',
    fields: [
      { key: 'shopDomain', label: 'Store Domain', placeholder: 'akash-store.myshopify.com' },
      { key: 'adminToken', label: 'Admin API Access Token', placeholder: 'shpat_••••••••••••', secret: true },
      { key: 'apiVersion', label: 'API Version', placeholder: '2026-01' },
    ],
  },
  HubSpot: {
    category: 'CRM',
    docsHint: 'Private App Bearer Token & Portal ID',
    fields: [
      { key: 'portalId', label: 'Portal ID', placeholder: '49281704' },
      { key: 'accessToken', label: 'Private App Token', placeholder: 'pat-na1-••••••••', secret: true },
    ],
  },
  'Meta Ads': {
    category: 'Paid Social',
    docsHint: 'Marketing API System User Token & Ad Account ID',
    fields: [
      { key: 'adAccountId', label: 'Ad Account ID', placeholder: 'act_839201948' },
      { key: 'accessToken', label: 'System User Token', placeholder: 'EAAJ••••••••••••', secret: true },
    ],
  },
  'Google Ads': {
    category: 'Paid Search',
    docsHint: 'Developer Token, Customer ID & OAuth Refresh Token',
    fields: [
      { key: 'customerId', label: 'Customer ID', placeholder: '412-908-3310' },
      { key: 'developerToken', label: 'Developer Token', placeholder: 'gads_dev_••••••••', secret: true },
    ],
  },
  n8n: {
    category: 'Automation',
    docsHint: 'n8n Instance Base URL & Webhook Signing Key',
    fields: [
      { key: 'instanceUrl', label: 'Instance URL', placeholder: 'https://n8n.akashworks.online' },
      { key: 'apiKey', label: 'X-N8N-API-KEY', placeholder: 'n8n_api_••••••••', secret: true },
    ],
  },
  Mailchimp: {
    category: 'Email',
    docsHint: 'Server Prefix & Marketing API Key',
    fields: [
      { key: 'serverPrefix', label: 'Server Prefix', placeholder: 'us14' },
      { key: 'apiKey', label: 'API Key', placeholder: 'mc_key_••••••••', secret: true },
    ],
  },
  Zendesk: {
    category: 'Support',
    docsHint: 'Subdomain, Agent Email & API Token',
    fields: [
      { key: 'subdomain', label: 'Subdomain', placeholder: 'cartgeist-support' },
      { key: 'apiToken', label: 'API Token', placeholder: 'zd_tok_••••••••', secret: true },
    ],
  },
  OpenRouter: {
    category: 'LLM Gateway',
    docsHint: 'Optional BYOK Key for live completions',
    fields: [
      { key: 'apiKey', label: 'OpenRouter API Key', placeholder: 'sk-or-v1-••••••••', secret: true },
      { key: 'defaultModel', label: 'Default Model', placeholder: 'openai/gpt-4o-mini' },
    ],
  },
  Slack: {
    category: 'Ops Alerts',
    docsHint: 'Bot OAuth Token & Escalation Channel',
    fields: [
      { key: 'channel', label: 'Channel', placeholder: '#ops-hitl-approvals' },
      { key: 'botToken', label: 'Bot Token', placeholder: 'xoxb-••••••••', secret: true },
    ],
  },
  'Google Drive': {
    category: 'Knowledge Base',
    docsHint: 'Shared SOP Folder ID & Service Account Key',
    fields: [
      { key: 'folderId', label: 'SOP Folder ID', placeholder: '1A9xK8vN2bQ_sop_vault' },
      { key: 'serviceKey', label: 'Service Account JSON', placeholder: '{"type":"service_account",...}', secret: true },
    ],
  },
};

export const SUPPORTED_MODELS = [
  {
    id: 'cartgeist/supervisor-v2',
    label: 'CartGeist Deterministic v2',
    badge: 'Zero-Key Built-in',
  },
  {
    id: 'openai/gpt-4o-mini',
    label: 'GPT-4o Mini (BYOK)',
    badge: 'OpenRouter / OpenAI',
  },
  {
    id: 'anthropic/claude-3.7-sonnet',
    label: 'Claude 3.7 Sonnet (BYOK)',
    badge: 'OpenRouter',
  },
  {
    id: 'google/gemini-2.5-pro',
    label: 'Gemini 2.5 Pro (BYOK)',
    badge: 'OpenRouter',
  },
];

function tool(
  id: string,
  name: string,
  description: string,
  scope: AgentTool['scope'],
  inputSchema: AgentTool['inputSchema']
): AgentTool {
  return {
    id,
    name,
    description,
    scope,
    requiresApproval: scope === 'guarded',
    inputSchema,
  };
}

export const INITIAL_AGENTS: SpecialistAgent[] = [
  {
    id: 'agent-supervisor',
    name: 'CartGeist Supervisor',
    role: 'Root Orchestrator & Policy Router',
    category: 'orchestrator',
    description:
      'Routes intent across 14 domain specialists, short-circuits direct reasoning/math queries, and enforces Prompt Shield & $100 HITL spend gates.',
    model: 'cartgeist/supervisor-v2',
    systemPrompt:
      'Analyze operator intent first. Answer direct math or general questions concisely without invoking storefront tools. Delegate commerce, CRM, ads, analytics, SEO, or n8n requests to the narrowest specialist.',
    scheduleEnabled: true,
    scheduleCron: '*/15 * * * *',
    status: 'active',
    parentId: null,
    tools: [
      tool('tool-sup-route', 'route_intent', 'Classify intent and select least-privilege specialist agents.', 'read', {
        prompt: { type: 'string', description: 'Raw operator query', required: true },
      }),
      tool('tool-sup-dispatch', 'dispatch_specialist', 'Dispatch scoped execution payload to a child specialist.', 'write', {
        agentId: { type: 'string', description: 'Target specialist identifier', required: true },
        objective: { type: 'string', description: 'Structured task objective', required: true },
      }),
      tool('tool-sup-cap', 'enforce_budget_cap', 'Pause actions exceeding the $100 HITL approval policy.', 'guarded', {
        amountUsd: { type: 'number', description: 'Requested USD commitment', required: true },
        action: { type: 'string', description: 'Guarded action summary', required: true },
      }),
    ],
    metrics: { calls: 1842, avgLatencyMs: 92, successRate: 99.6 },
  },
  {
    id: 'agent-shopify',
    name: 'Shopify Agent',
    role: 'Storefront Inventory, Orders & Refunds',
    category: 'commerce',
    description:
      'Manages Shopify SKUs, fulfillment status, low-stock replenishment alerts, and refund approvals subject to the $100 HITL threshold.',
    model: 'cartgeist/supervisor-v2',
    systemPrompt: 'Operate Shopify catalog and order endpoints strictly within assigned organization scope.',
    scheduleEnabled: true,
    scheduleCron: '0 * * * *',
    status: 'active',
    parentId: 'agent-supervisor',
    tools: [
      tool('tool-shp-products', 'shopify_get_products', 'Fetch live SKU stock levels, unit cost, and gross margin.', 'read', {
        query: { type: 'string', description: 'Optional SKU or collection filter' },
      }),
      tool('tool-shp-orders', 'shopify_get_orders', 'Inspect recent orders, fulfillment state, and AOV.', 'read', {
        status: { type: 'string', description: 'open | fulfilled | any' },
      }),
      tool('tool-shp-inv', 'shopify_update_inventory', 'Adjust warehouse inventory count for a specific SKU.', 'write', {
        sku: { type: 'string', description: 'Target SKU code', required: true },
        delta: { type: 'number', description: 'Quantity delta', required: true },
      }),
      tool('tool-shp-refund', 'shopify_issue_refund', 'Issue a customer order refund (requires HITL if >= $100).', 'guarded', {
        orderId: { type: 'string', description: 'Order number', required: true },
        amountUsd: { type: 'number', description: 'Refund amount in USD', required: true },
        reason: { type: 'string', description: 'Refund justification', required: true },
      }),
    ],
    metrics: { calls: 964, avgLatencyMs: 148, successRate: 99.2 },
  },
  {
    id: 'agent-product-researcher',
    name: 'Product Researcher Agent',
    role: 'Margin Benchmarking & Catalog Sourcing',
    category: 'commerce',
    description:
      'Audits competitor price bands, landed COGS, bundle elasticity, and emerging SKU demand signals.',
    model: 'cartgeist/supervisor-v2',
    systemPrompt: 'Provide data-backed SKU margin recommendations and competitor positioning tables.',
    scheduleEnabled: false,
    scheduleCron: '0 8 * * 1',
    status: 'idle',
    parentId: 'agent-supervisor',
    tools: [
      tool('tool-prd-comp', 'research_competitor_pricing', 'Compare category benchmark pricing across D2C peers.', 'read', {
        category: { type: 'string', description: 'Product category', required: true },
      }),
      tool('tool-prd-margin', 'analyze_margin_unit_economics', 'Compute contribution margin after shipping and ad CAC.', 'read', {
        sku: { type: 'string', description: 'SKU identifier', required: true },
      }),
      tool('tool-prd-brief', 'publish_product_brief', 'Save a structured launch brief to the Asset Vault.', 'write', {
        title: { type: 'string', description: 'Brief title', required: true },
      }),
    ],
    metrics: { calls: 318, avgLatencyMs: 215, successRate: 98.7 },
  },
  {
    id: 'agent-hubspot',
    name: 'HubSpot CRM Agent',
    role: 'Wholesale Deals, Contacts & Lifecycle',
    category: 'crm_analytics',
    description:
      'Queries B2B/VIP deal stages, enriches customer lifetime profiles, and prevents unapproved CRM deletions.',
    model: 'cartgeist/supervisor-v2',
    systemPrompt: 'Keep HubSpot deal stages synchronized with storefront checkout signals.',
    scheduleEnabled: true,
    scheduleCron: '*/30 * * * *',
    status: 'active',
    parentId: 'agent-supervisor',
    tools: [
      tool('tool-hs-deals', 'hubspot_search_deals', 'Search pipeline deals by stage or minimum value.', 'read', {
        stage: { type: 'string', description: 'Pipeline stage filter' },
      }),
      tool('tool-hs-upsert', 'hubspot_upsert_contact', 'Create or update a VIP buyer contact record.', 'write', {
        email: { type: 'string', description: 'Contact email', required: true },
        tier: { type: 'string', description: 'VIP tier label' },
      }),
      tool('tool-hs-delete', 'hubspot_delete_crm_record', 'Permanently delete a CRM contact or deal record.', 'guarded', {
        recordId: { type: 'string', description: 'HubSpot object ID', required: true },
      }),
    ],
    metrics: { calls: 612, avgLatencyMs: 134, successRate: 99.1 },
  },
  {
    id: 'agent-support',
    name: 'Customer Support Agent',
    role: 'Ticket Triage, WISMO & Escalations',
    category: 'commerce',
    description:
      'Resolves shipping inquiries, drafts empathetic replies grounded in SOPs, and escalates policy exceptions.',
    model: 'cartgeist/supervisor-v2',
    systemPrompt: 'Resolve customer tickets quickly while routing high-value courtesy credits through HITL.',
    scheduleEnabled: true,
    scheduleCron: '*/10 * * * *',
    status: 'scheduled',
    parentId: 'agent-supervisor',
    tools: [
      tool('tool-sup-tickets', 'zendesk_get_tickets', 'List open or escalated customer support tickets.', 'read', {
        priority: { type: 'string', description: 'urgent | high | normal' },
      }),
      tool('tool-sup-create', 'zendesk_create_ticket', 'Log a structured support escalation ticket.', 'write', {
        subject: { type: 'string', description: 'Ticket summary', required: true },
        orderId: { type: 'string', description: 'Related order ID' },
      }),
      tool('tool-sup-credit', 'support_issue_courtesy_credit', 'Issue store credit above autonomous cap.', 'guarded', {
        customerEmail: { type: 'string', description: 'Recipient email', required: true },
        amountUsd: { type: 'number', description: 'Credit value USD', required: true },
      }),
    ],
    metrics: { calls: 745, avgLatencyMs: 118, successRate: 99.4 },
  },
  {
    id: 'agent-marketer',
    name: 'Marketer Agent',
    role: 'Launch Campaigns & Merchandising',
    category: 'growth',
    description:
      'Coordinates omnichannel product drops, promotional calendars, and offer positioning across paid and owned channels.',
    model: 'cartgeist/supervisor-v2',
    systemPrompt: 'Align promo messaging with brand voice guidelines and real margin guardrails.',
    scheduleEnabled: false,
    scheduleCron: '0 9 * * *',
    status: 'active',
    parentId: 'agent-supervisor',
    tools: [
      tool('tool-mkt-cal', 'marketing_get_campaign_calendar', 'Inspect active and upcoming seasonal drops.', 'read', {
        quarter: { type: 'string', description: 'Target quarter e.g. Q4' },
      }),
      tool('tool-mkt-draft', 'marketing_draft_launch_brief', 'Generate campaign brief with channel split.', 'write', {
        campaignName: { type: 'string', description: 'Campaign title', required: true },
      }),
      tool('tool-mkt-banner', 'marketing_publish_sitewide_banner', 'Push live sitewide promotional banner.', 'guarded', {
        headline: { type: 'string', description: 'Storefront announcement text', required: true },
      }),
    ],
    metrics: { calls: 410, avgLatencyMs: 162, successRate: 98.9 },
  },
  {
    id: 'agent-seo',
    name: 'SEO Agent',
    role: 'Organic Search, Schema & CWV',
    category: 'growth',
    description:
      'Identifies high-intent keyword gaps, Core Web Vitals bottlenecks, and structured product schema fixes.',
    model: 'cartgeist/supervisor-v2',
    systemPrompt: 'Prioritize high-converting collection pages and technical CWV wins.',
    scheduleEnabled: true,
    scheduleCron: '0 6 * * *',
    status: 'scheduled',
    parentId: 'agent-marketer',
    tools: [
      tool('tool-seo-gap', 'seo_keyword_gap_audit', 'Find non-branded commercial keywords with low SERP difficulty.', 'read', {
        domain: { type: 'string', description: 'Target domain', required: true },
      }),
      tool('tool-seo-cwv', 'seo_inspect_core_web_vitals', 'Measure LCP, INP, and CLS on storefront templates.', 'read', {
        url: { type: 'string', description: 'Page path', required: true },
      }),
      tool('tool-seo-meta', 'seo_push_meta_tags', 'Update canonical meta title and JSON-LD description.', 'write', {
        handle: { type: 'string', description: 'Collection or product handle', required: true },
      }),
    ],
    metrics: { calls: 389, avgLatencyMs: 175, successRate: 99.0 },
  },
  {
    id: 'agent-business-analyst',
    name: 'Business Analyst Agent',
    role: 'Cohort LTV, Payback & Margin Modeling',
    category: 'crm_analytics',
    description:
      'Synthesizes gross-to-net contribution margin, 90-day cohort retention, and CAC payback periods.',
    model: 'cartgeist/supervisor-v2',
    systemPrompt: 'Always present unit economics clearly with exact assumptions and variance notes.',
    scheduleEnabled: true,
    scheduleCron: '0 7 * * 1',
    status: 'active',
    parentId: 'agent-supervisor',
    tools: [
      tool('tool-ba-ltv', 'analyst_cohort_ltv_report', 'Calculate 30/60/90-day customer LTV by acquisition channel.', 'read', {
        windowDays: { type: 'number', description: 'Cohort window in days' },
      }),
      tool('tool-ba-forecast', 'analyst_unit_margin_forecast', 'Project net profit under alternate shipping and promo tiers.', 'read', {
        discountPct: { type: 'number', description: 'Proposed promo discount %' },
      }),
      tool('tool-ba-memo', 'analyst_export_board_memo', 'Generate executive KPI summary into Asset Vault.', 'write', {
        period: { type: 'string', description: 'Reporting period', required: true },
      }),
    ],
    metrics: { calls: 521, avgLatencyMs: 184, successRate: 99.5 },
  },
  {
    id: 'agent-analytics',
    name: 'Analytics Agent',
    role: 'ROAS Telemetry, Funnels & Alerts',
    category: 'crm_analytics',
    description:
      'Monitors blended MER, checkout conversion drop-offs, and anomaly thresholds across storefront & ad channels.',
    model: 'cartgeist/supervisor-v2',
    systemPrompt: 'Surface statistically meaningful attribution changes and trigger alerts when CAC spikes.',
    scheduleEnabled: true,
    scheduleCron: '*/20 * * * *',
    status: 'active',
    parentId: 'agent-supervisor',
    tools: [
      tool('tool-an-roas', 'analytics_query_roas_metrics', 'Fetch blended MER and channel-level ROAS breakdown.', 'read', {
        range: { type: 'string', description: '7d | 30d' },
      }),
      tool('tool-an-funnel', 'analytics_detect_funnel_dropoff', 'Inspect PDP -> Cart -> Checkout conversion leakage.', 'read', {
        segment: { type: 'string', description: 'mobile | desktop | all' },
      }),
      tool('tool-an-alert', 'analytics_trigger_alert_webhook', 'Dispatch anomaly alert to Slack or n8n.', 'write', {
        metric: { type: 'string', description: 'Anomaly metric name', required: true },
      }),
    ],
    metrics: { calls: 882, avgLatencyMs: 110, successRate: 99.7 },
  },
  {
    id: 'agent-meta-ads',
    name: 'Meta Ads Agent',
    role: 'Paid Social ROAS & Creative Fatigue',
    category: 'growth',
    description:
      'Audits Meta Advantage+ campaigns, detects creative CTR fatigue, and gates ad set pauses or spend shifts.',
    model: 'cartgeist/supervisor-v2',
    systemPrompt: 'Optimize Meta CPA while escalating budget increases >= $100 to HITL approval.',
    scheduleEnabled: true,
    scheduleCron: '0 */4 * * *',
    status: 'active',
    parentId: 'agent-marketer',
    tools: [
      tool('tool-meta-insights', 'meta_get_ad_insights', 'Retrieve campaign spend, CPA, frequency, and ROAS.', 'read', {
        range: { type: 'string', description: 'last_7d | last_30d' },
      }),
      tool('tool-meta-creative', 'meta_update_ad_creative', 'Swap primary text or hook variation in draft ad set.', 'write', {
        adSetId: { type: 'string', description: 'Target ad set', required: true },
      }),
      tool('tool-meta-pause', 'meta_pause_ad_set', 'Pause an active spending Meta ad set or reallocate budget.', 'guarded', {
        adSetId: { type: 'string', description: 'Ad set ID', required: true },
        budgetDeltaUsd: { type: 'number', description: 'Daily spend impact USD' },
      }),
    ],
    metrics: { calls: 638, avgLatencyMs: 141, successRate: 98.8 },
  },
  {
    id: 'agent-google-ads',
    name: 'Google Ads Agent',
    role: 'Search, PMax & Negative Keywords',
    category: 'growth',
    description:
      'Analyzes search term waste, PMax asset groups, and enforces spend increase caps via HITL.',
    model: 'cartgeist/supervisor-v2',
    systemPrompt: 'Eliminate non-converting search waste and guard daily budget changes >= $100.',
    scheduleEnabled: false,
    scheduleCron: '0 10 * * *',
    status: 'idle',
    parentId: 'agent-marketer',
    tools: [
      tool('tool-gads-terms', 'gads_get_search_terms', 'Inspect top converting and high-waste search terms.', 'read', {
        campaign: { type: 'string', description: 'Campaign name filter' },
      }),
      tool('tool-gads-neg', 'gads_adjust_negative_keywords', 'Append exact-match negative keywords to cut CPA waste.', 'write', {
        keywords: { type: 'string', description: 'Comma-separated negative keywords', required: true },
      }),
      tool('tool-gads-budget', 'gads_raise_daily_budget', 'Increase daily Google Ads campaign budget.', 'guarded', {
        campaignId: { type: 'string', description: 'Campaign ID', required: true },
        amountUsd: { type: 'number', description: 'Daily budget delta USD', required: true },
      }),
    ],
    metrics: { calls: 472, avgLatencyMs: 156, successRate: 99.1 },
  },
  {
    id: 'agent-email',
    name: 'Email Marketing Agent',
    role: 'Lifecycle Flows & Retention Campaigns',
    category: 'growth',
    description:
      'Designs segmented winback flows, post-purchase sequences, and locks bulk blasts behind operator approval.',
    model: 'cartgeist/supervisor-v2',
    systemPrompt: 'Personalize lifecycle flows; never fire bulk sends without explicit HITL sign-off.',
    scheduleEnabled: false,
    scheduleCron: '0 14 * * 2',
    status: 'idle',
    parentId: 'agent-marketer',
    tools: [
      tool('tool-em-seg', 'mailchimp_list_segments', 'Read subscriber counts, open rates, and revenue per send.', 'read', {
        listId: { type: 'string', description: 'Audience ID' },
      }),
      tool('tool-em-draft', 'mailchimp_draft_flow', 'Compose subject lines and modular HTML email flow.', 'write', {
        flowName: { type: 'string', description: 'Lifecycle flow name', required: true },
      }),
      tool('tool-em-send', 'mailchimp_send_bulk_campaign', 'Trigger live bulk email campaign to subscriber segment.', 'guarded', {
        segmentId: { type: 'string', description: 'Target segment ID', required: true },
        recipientCount: { type: 'number', description: 'Estimated recipients' },
      }),
    ],
    metrics: { calls: 356, avgLatencyMs: 129, successRate: 99.3 },
  },
  {
    id: 'agent-facebook',
    name: 'Facebook Page Agent',
    role: 'Community Posts & Social Proof',
    category: 'growth',
    description:
      'Monitors community comment sentiment, schedules organic page updates, and guards paid post boosts.',
    model: 'cartgeist/supervisor-v2',
    systemPrompt: 'Maintain authentic community response SLAs and escalate paid boosts.',
    scheduleEnabled: false,
    scheduleCron: '0 12 * * *',
    status: 'idle',
    parentId: 'agent-marketer',
    tools: [
      tool('tool-fb-eng', 'fb_get_page_engagement', 'Read post reach, share velocity, and comment sentiment.', 'read', {
        limit: { type: 'number', description: 'Recent posts count' },
      }),
      tool('tool-fb-post', 'fb_schedule_page_post', 'Queue a scheduled organic Facebook Page post.', 'write', {
        copy: { type: 'string', description: 'Post caption copy', required: true },
      }),
      tool('tool-fb-boost', 'fb_boost_page_post', 'Allocate paid boost budget to an organic post.', 'guarded', {
        postId: { type: 'string', description: 'Post ID', required: true },
        amountUsd: { type: 'number', description: 'Boost spend USD', required: true },
      }),
    ],
    metrics: { calls: 198, avgLatencyMs: 132, successRate: 98.9 },
  },
  {
    id: 'agent-instagram',
    name: 'Instagram Agent',
    role: 'Reels Velocity, Carousels & Creators',
    category: 'growth',
    description:
      'Tracks Reels save rates, schedules editorial product carousels, and routes creator payouts to HITL.',
    model: 'cartgeist/supervisor-v2',
    systemPrompt: 'Drive organic discovery through high-save educational carousels and Reels hooks.',
    scheduleEnabled: false,
    scheduleCron: '0 16 * * *',
    status: 'idle',
    parentId: 'agent-marketer',
    tools: [
      tool('tool-ig-reach', 'ig_get_reels_reach', 'Measure Reels plays, save-to-reach ratio, and link taps.', 'read', {
        window: { type: 'string', description: '7d | 30d' },
      }),
      tool('tool-ig-carousel', 'ig_schedule_carousel', 'Stage a multi-slide product carousel post.', 'write', {
        theme: { type: 'string', description: 'Visual editorial theme', required: true },
      }),
      tool('tool-ig-payout', 'ig_approve_creator_payout', 'Release creator affiliate milestone payout.', 'guarded', {
        creatorHandle: { type: 'string', description: 'Instagram handle', required: true },
        amountUsd: { type: 'number', description: 'Payout USD', required: true },
      }),
    ],
    metrics: { calls: 267, avgLatencyMs: 139, successRate: 99.0 },
  },
  {
    id: 'agent-gdrive',
    name: 'Google Drive Agent',
    role: 'SOP Retrieval & Knowledge Vault Sync',
    category: 'commerce',
    description:
      'Indexes internal SOPs, refund policies, and merchandising spreadsheets while guarding external folder shares.',
    model: 'cartgeist/supervisor-v2',
    systemPrompt: 'Ground responses in canonical SOP documents and restrict public link sharing.',
    scheduleEnabled: true,
    scheduleCron: '0 */6 * * *',
    status: 'active',
    parentId: 'agent-supervisor',
    tools: [
      tool('tool-gd-search', 'gdrive_search_sops', 'Search indexed Google Drive SOPs and policy docs.', 'read', {
        query: { type: 'string', description: 'Search keywords', required: true },
      }),
      tool('tool-gd-upload', 'gdrive_upload_brief', 'Write a markdown or CSV artifact to the internal ops folder.', 'write', {
        filename: { type: 'string', description: 'Target document name', required: true },
      }),
      tool('tool-gd-share', 'gdrive_share_external_folder', 'Grant external domain access to an internal folder.', 'guarded', {
        folderId: { type: 'string', description: 'Folder ID', required: true },
        email: { type: 'string', description: 'External recipient email', required: true },
      }),
    ],
    metrics: { calls: 429, avgLatencyMs: 112, successRate: 99.6 },
  },
];

export const AI_SUGGESTIONS = [
  {
    id: 'sug-1',
    title: 'Audit Low-Stock Shopify SKUs & Margin',
    tag: 'Shopify + Analyst',
    prompt:
      'Check our Shopify catalog inventory levels, flag any SKUs below 30 units, and summarize unit margin impact.',
  },
  {
    id: 'sug-2',
    title: 'Compare Meta Ads vs Google Ads ROAS',
    tag: 'Paid Media + BI',
    prompt:
      'Compare 7-day Meta Ads vs Google Ads ROAS, detect ad creative fatigue, and recommend safe budget shifts under $100.',
  },
  {
    id: 'sug-3',
    title: 'Test $185 VIP Refund HITL Policy',
    tag: 'Support + Guardrails',
    prompt:
      'Issue a $185 refund on Shopify order #CG-4812 for damaged ceramic pour-over dripper and log a Zendesk summary.',
  },
  {
    id: 'sug-4',
    title: 'Pipeline Deal Sync & SEO Gap Check',
    tag: 'HubSpot + SEO',
    prompt:
      'Search open HubSpot wholesale deals above $4,000 and run an SEO keyword gap audit for our organic storefront.',
  },
];

export function createInitialSnapshot(): WorkspaceSnapshot {
  const now = new Date('2026-12-05T12:30:00.000Z').toISOString();
  const earlier1 = new Date('2026-12-05T10:15:00.000Z').toISOString();
  const earlier2 = new Date('2026-12-05T08:40:00.000Z').toISOString();
  const dayAgo = new Date('2026-12-04T16:20:00.000Z').toISOString();

  const organizations: Organization[] = [
    {
      id: 'org-akash-commerce',
      name: 'Akash Commerce Ops',
      slug: 'akash-commerce-ops',
      industry: 'Specialty Coffee & Homeware D2C',
      domain: 'store.akashworks.online',
      currency: 'USD',
      timezone: 'America/Los_Angeles',
      plan: 'Enterprise Control Plane',
      brandVoice: 'Crisp, transparent, craft-obsessed, zero hype.',
      targetAudience: 'Specialty home baristas & architectural kitchen buyers (25-48).',
      totalCredits: 50000,
      usedCredits: 14820,
      creditBreakdown: {
        agentRuns: 6420,
        toolCalls: 4980,
        workflows: 2540,
        evals: 880,
      },
      members: [
        {
          id: 'mem-1',
          name: 'Akash Jadon',
          email: 'akash@akashworks.online',
          role: 'Owner',
          status: 'Active',
          joinedAt: '2026-01-14T09:00:00.000Z',
        },
        {
          id: 'mem-2',
          name: 'Maya Lin',
          email: 'maya@akashworks.online',
          role: 'Admin',
          status: 'Active',
          joinedAt: '2026-03-08T11:30:00.000Z',
        },
        {
          id: 'mem-3',
          name: 'Rohan Mehta',
          email: 'rohan@akashworks.online',
          role: 'Operator',
          status: 'Active',
          joinedAt: '2026-06-21T14:10:00.000Z',
        },
      ],
      createdAt: '2026-01-14T09:00:00.000Z',
    },
    {
      id: 'org-verve-botanics',
      name: 'Verve Botanics D2C',
      slug: 'verve-botanics',
      industry: 'Clean Skincare & Refillables',
      domain: 'verve.akashworks.online',
      currency: 'USD',
      timezone: 'America/New_York',
      plan: 'Growth Sandbox',
      brandVoice: 'Clinical clarity meets warm botanical minimalism.',
      targetAudience: 'Subscription skincare customers prioritizing refillable packaging.',
      totalCredits: 25000,
      usedCredits: 6410,
      creditBreakdown: {
        agentRuns: 2910,
        toolCalls: 2140,
        workflows: 960,
        evals: 400,
      },
      members: [
        {
          id: 'mem-4',
          name: 'Akash Jadon',
          email: 'akash@akashworks.online',
          role: 'Owner',
          status: 'Active',
          joinedAt: '2026-04-02T10:00:00.000Z',
        },
        {
          id: 'mem-5',
          name: 'Elena Vance',
          email: 'elena@akashworks.online',
          role: 'Operator',
          status: 'Active',
          joinedAt: '2026-05-19T15:45:00.000Z',
        },
      ],
      createdAt: '2026-04-02T10:00:00.000Z',
    },
  ];

  const profile: OperatorProfile = {
    id: 'op-akash',
    name: 'Akash Jadon',
    email: 'akash@akashworks.online',
    role: 'Principal AI Agent Engineer',
    title: 'Control Plane Architect',
    location: 'Bengaluru / San Francisco',
    timezone: 'Asia/Kolkata (UTC+05:30)',
    orgId: 'org-akash-commerce',
    verified: true,
    active: true,
    joinedAt: '2026-01-14T09:00:00.000Z',
    lastActiveAt: now,
    byokProvider: 'local',
    byokModel: 'cartgeist/supervisor-v2',
    byokKey: '',
  };

  const workflows: WorkflowItem[] = [
    {
      id: 'wf-shopify-hubspot',
      name: 'Shopify Order -> HubSpot Deal & Slack Alert',
      description: 'Captures wholesale & VIP Shopify orders > $250, enriches HubSpot deal stage, and pings Slack.',
      active: true,
      mcpExposed: true,
      triggerType: 'webhook',
      webhookPath: '/webhook/shopify-vip-order',
      category: 'Commerce Sync',
      nodes: [
        { id: 'n1', name: 'Shopify Order Webhook', type: 'n8n-nodes-base.webhook', position: [40, 110] },
        { id: 'n2', name: 'AOV >= $250 Guard', type: 'n8n-nodes-base.if', position: [270, 110] },
        { id: 'n3', name: 'HubSpot Deal Upsert', type: 'n8n-nodes-base.hubspot', position: [500, 70] },
        { id: 'n4', name: 'Slack #ops-vip Alert', type: 'n8n-nodes-base.slack', position: [730, 110] },
      ],
      edges: [
        { from: 'Shopify Order Webhook', to: 'AOV >= $250 Guard' },
        { from: 'AOV >= $250 Guard', to: 'HubSpot Deal Upsert' },
        { from: 'HubSpot Deal Upsert', to: 'Slack #ops-vip Alert' },
      ],
      lastRunAt: earlier1,
      runCount: 48,
      createdAt: dayAgo,
    },
    {
      id: 'wf-roas-guard',
      name: 'Meta ROAS Guard -> Daily Spend Report',
      description: 'Pulls 24h Meta & Google Ads ROAS, flags CPA > $34, and writes executive summary to Google Drive.',
      active: true,
      mcpExposed: true,
      triggerType: 'schedule',
      webhookPath: '/webhook/roas-daily-guard',
      category: 'Paid Media',
      nodes: [
        { id: 'n1', name: '07:00 Cron Trigger', type: 'n8n-nodes-base.cron', position: [40, 110] },
        { id: 'n2', name: 'Meta & Google Pull', type: 'n8n-nodes-base.httpRequest', position: [280, 110] },
        { id: 'n3', name: 'ROAS Anomaly Check', type: 'n8n-nodes-base.function', position: [520, 110] },
        { id: 'n4', name: 'Drive & Slack Digest', type: 'n8n-nodes-base.googleDrive', position: [760, 110] },
      ],
      edges: [
        { from: '07:00 Cron Trigger', to: 'Meta & Google Pull' },
        { from: 'Meta & Google Pull', to: 'ROAS Anomaly Check' },
        { from: 'ROAS Anomaly Check', to: 'Drive & Slack Digest' },
      ],
      lastRunAt: earlier2,
      runCount: 31,
      createdAt: dayAgo,
    },
    {
      id: 'wf-refund-hitl',
      name: 'Zendesk Escalation -> Refund Policy Router',
      description: 'Evaluates damage claims in Zendesk, auto-approves < $100 replacements, and pauses >= $100 in HITL queue.',
      active: true,
      mcpExposed: true,
      triggerType: 'event',
      webhookPath: '/webhook/zendesk-refund-router',
      category: 'Support & HITL',
      nodes: [
        { id: 'n1', name: 'Zendesk Ticket Hook', type: 'n8n-nodes-base.zendeskTrigger', position: [40, 110] },
        { id: 'n2', name: 'Prompt Shield Check', type: 'n8n-nodes-base.function', position: [280, 110] },
        { id: 'n3', name: 'Cap < $100 Gate', type: 'n8n-nodes-base.if', position: [520, 110] },
        { id: 'n4', name: 'HITL Queue / Refund', type: 'n8n-nodes-base.shopify', position: [760, 110] },
      ],
      edges: [
        { from: 'Zendesk Ticket Hook', to: 'Prompt Shield Check' },
        { from: 'Prompt Shield Check', to: 'Cap < $100 Gate' },
        { from: 'Cap < $100 Gate', to: 'HITL Queue / Refund' },
      ],
      lastRunAt: dayAgo,
      runCount: 19,
      createdAt: dayAgo,
    },
    {
      id: 'wf-seo-refresh',
      name: 'SEO Index Drop -> Content Refresh Queue',
      description: 'Detects collection ranking slides > 3 spots and creates briefs for SEO Agent & Marketer Agent.',
      active: false,
      mcpExposed: false,
      triggerType: 'schedule',
      webhookPath: '/webhook/seo-rank-refresh',
      category: 'Organic Growth',
      nodes: [
        { id: 'n1', name: 'Weekly SERP Cron', type: 'n8n-nodes-base.cron', position: [40, 110] },
        { id: 'n2', name: 'SERP Delta Diff', type: 'n8n-nodes-base.function', position: [300, 110] },
        { id: 'n3', name: 'Asset Vault Brief', type: 'n8n-nodes-base.googleDrive', position: [560, 110] },
      ],
      edges: [
        { from: 'Weekly SERP Cron', to: 'SERP Delta Diff' },
        { from: 'SERP Delta Diff', to: 'Asset Vault Brief' },
      ],
      lastRunAt: null,
      runCount: 7,
      createdAt: dayAgo,
    },
  ];

  const auditSeed1 = createSignedAuditEntry({
    id: 'aud-1',
    seq: 1,
    actor: 'Shopify Agent',
    action: 'shopify_get_products',
    scope: 'read',
    target: 'Akash Commerce Ops catalog (8 SKUs)',
    status: 'verified',
    payload: { lowStockCount: 2, topMarginPct: 68.4 },
    prevDigest: 'GENESIS',
    timestamp: earlier2,
  });

  const auditSeed2 = createSignedAuditEntry({
    id: 'aud-2',
    seq: 2,
    actor: 'Meta Ads Agent',
    action: 'meta_get_ad_insights',
    scope: 'read',
    target: 'act_839201948 (7d campaign window)',
    status: 'verified',
    payload: { blendedRoas: 3.84, cpaUsd: 26.4 },
    prevDigest: auditSeed1.hmacDigest,
    timestamp: earlier1,
  });

  const auditSeed3 = createSignedAuditEntry({
    id: 'aud-3',
    seq: 3,
    actor: 'Shopify Agent',
    action: 'shopify_issue_refund',
    scope: 'guarded',
    target: 'Order #CG-4812 ($185.00 USD)',
    status: 'paused',
    payload: { orderId: '#CG-4812', amountUsd: 185, thresholdUsd: 100 },
    prevDigest: auditSeed2.hmacDigest,
    timestamp: now,
  });

  const auditLedger: AuditEntry[] = [auditSeed1, auditSeed2, auditSeed3];

  const executions: WorkflowExecution[] = [
    {
      id: 'exec-1',
      workflowId: 'wf-shopify-hubspot',
      workflowName: 'Shopify Order -> HubSpot Deal & Slack Alert',
      status: 'success',
      durationMs: 284,
      triggerSource: 'Webhook POST /shopify-vip-order',
      payload: { orderId: '#CG-4819', subtotalUsd: 420, buyer: 'atelier-coffee@akashworks.online' },
      output: { hubspotDealId: 'hs_90218', slackPosted: true },
      hmacDigest: auditSeed1.hmacDigest,
      executedAt: earlier1,
    },
    {
      id: 'exec-2',
      workflowId: 'wf-roas-guard',
      workflowName: 'Meta ROAS Guard -> Daily Spend Report',
      status: 'success',
      durationMs: 412,
      triggerSource: 'Schedule 07:00 UTC',
      payload: { window: '24h', targetRoas: 3.2 },
      output: { metaRoas: 3.84, googleRoas: 4.18, alertTriggered: false },
      hmacDigest: auditSeed2.hmacDigest,
      executedAt: earlier2,
    },
    {
      id: 'exec-3',
      workflowId: 'wf-refund-hitl',
      workflowName: 'Zendesk Escalation -> Refund Policy Router',
      status: 'blocked',
      durationMs: 146,
      triggerSource: 'Zendesk Ticket #ZD-771',
      payload: { orderId: '#CG-4812', refundRequestedUsd: 185 },
      output: { pausedForHitl: true, hitlRequestId: 'hitl-seed-1' },
      hmacDigest: auditSeed3.hmacDigest,
      executedAt: now,
    },
  ];

  const secrets: SecretEntry[] = [
    {
      id: 'sec-1',
      name: 'Shopify Admin Production',
      provider: 'Shopify',
      orgId: 'org-akash-commerce',
      orgName: 'Akash Commerce Ops',
      fields: {
        shopDomain: 'akash-atelier.myshopify.com',
        adminToken: 'shpat_live_98a4c7e102f8b41c',
        apiVersion: '2026-01',
      },
      lastUpdated: earlier1,
      status: 'connected',
    },
    {
      id: 'sec-2',
      name: 'HubSpot B2B Pipeline',
      provider: 'HubSpot',
      orgId: 'org-akash-commerce',
      orgName: 'Akash Commerce Ops',
      fields: {
        portalId: '49281704',
        accessToken: 'pat-na1-8f219a03c177e4',
      },
      lastUpdated: earlier2,
      status: 'connected',
    },
    {
      id: 'sec-3',
      name: 'Meta Advantage+ Ad Account',
      provider: 'Meta Ads',
      orgId: 'org-akash-commerce',
      orgName: 'Akash Commerce Ops',
      fields: {
        adAccountId: 'act_839201948',
        accessToken: 'EAAJ_meta_token_319c77f0',
      },
      lastUpdated: dayAgo,
      status: 'connected',
    },
    {
      id: 'sec-4',
      name: 'n8n Self-Hosted Cluster',
      provider: 'n8n',
      orgId: 'org-akash-commerce',
      orgName: 'Akash Commerce Ops',
      fields: {
        instanceUrl: 'https://n8n.akashworks.online',
        apiKey: 'n8n_api_live_71e2b84a90',
      },
      lastUpdated: dayAgo,
      status: 'connected',
    },
    {
      id: 'sec-5',
      name: 'Slack #ops-hitl-approvals',
      provider: 'Slack',
      orgId: 'org-akash-commerce',
      orgName: 'Akash Commerce Ops',
      fields: {
        channel: '#ops-hitl-approvals',
        botToken: 'xoxb-491820-901284-cg',
      },
      lastUpdated: dayAgo,
      status: 'connected',
    },
  ];

  const assets: AssetItem[] = [
    {
      id: 'asset-1',
      name: 'refund-hitl-sop-2026.md',
      kind: 'sop',
      format: 'md',
      sizeBytes: 1420,
      tags: ['hitl', 'support', 'policy'],
      orgId: 'org-akash-commerce',
      updatedAt: earlier1,
      content: `# CartGeist OS — Refund & Credit Policy SOP (2026)

- Autonomous threshold: < $100.00 USD for verified transit damage with photo proof.
- Guarded threshold: >= $100.00 USD MUST pause in HITL Queue for Owner/Admin sign-off.
- All refund executions append a SHA-256 HMAC receipt to the immutable audit ledger.`,
    },
    {
      id: 'asset-2',
      name: 'q4-sku-margin-matrix.csv',
      kind: 'catalog',
      format: 'csv',
      sizeBytes: 860,
      tags: ['shopify', 'margins', 'inventory'],
      orgId: 'org-akash-commerce',
      updatedAt: earlier2,
      content: `sku,title,price_usd,cogs_usd,margin_pct,stock_units
CG-POUR-01,Kyoto Matte Ceramic Pour-Over Set,98.00,31.00,68.4,22
CG-GRIND-02,Precision Burr Grinder MK3,245.00,96.00,60.8,14
CG-KETTLE-03,Gooseneck PID Kettle 900ml,165.00,62.00,62.4,64
CG-SCALE-04,0.1g Espresso Flow Scale,84.00,29.50,64.9,89`,
    },
    {
      id: 'asset-3',
      name: 'supervisor-routing-rubric.json',
      kind: 'prompt',
      format: 'json',
      sizeBytes: 940,
      tags: ['routing', 'mcp', 'evals'],
      orgId: 'org-akash-commerce',
      updatedAt: dayAgo,
      content: JSON.stringify(
        {
          version: '2.1.0',
          shortCircuitMathAndGeneral: true,
          hitlThresholdUsd: 100,
          defaultScope: 'read',
          guardedTools: [
            'shopify_issue_refund',
            'hubspot_delete_crm_record',
            'meta_pause_ad_set',
            'gads_raise_daily_budget',
            'mailchimp_send_bulk_campaign',
          ],
        },
        null,
        2
      ),
    },
    {
      id: 'asset-4',
      name: 'vip-cart-recovery-n8n.json',
      kind: 'dataset',
      format: 'json',
      sizeBytes: 1120,
      tags: ['n8n', 'hubspot', 'mailchimp'],
      orgId: 'org-akash-commerce',
      updatedAt: dayAgo,
      content: JSON.stringify(
        {
          workflow: 'VIP Cart Abandonment Recovery',
          trigger: '/webhook/vip-cart-recovery',
          minCartValueUsd: 150,
          targetCrm: 'HubSpot',
        },
        null,
        2
      ),
    },
  ];

  const tasks: TaskItem[] = [
    {
      id: 'task-1',
      title: 'Restock Precision Burr Grinder MK3 (14 units remaining)',
      status: 'pending',
      priority: 'high',
      agentId: 'agent-shopify',
      dueLabel: 'Today · 17:00',
      createdAt: earlier1,
    },
    {
      id: 'task-2',
      title: 'Approve or reject $185.00 HITL refund for Order #CG-4812',
      status: 'pending',
      priority: 'high',
      agentId: 'agent-support',
      dueLabel: 'Pending Sign-off',
      createdAt: now,
    },
    {
      id: 'task-3',
      title: 'Apply 14 negative keywords to Google Ads PMax Brand campaign',
      status: 'pending',
      priority: 'medium',
      agentId: 'agent-google-ads',
      dueLabel: 'Tomorrow',
      createdAt: earlier2,
    },
    {
      id: 'task-4',
      title: 'Verify HMAC audit chain digest across Q4 tool executions',
      status: 'completed',
      priority: 'low',
      agentId: 'agent-supervisor',
      dueLabel: 'Verified',
      createdAt: dayAgo,
    },
  ];

  const hitlQueue: HitlRequest[] = [
    {
      id: 'hitl-seed-1',
      threadId: 'chat-seed-1',
      agentId: 'agent-shopify',
      agentName: 'Shopify Agent',
      toolName: 'shopify_issue_refund',
      actionSummary: 'Issue $185.00 USD refund on Order #CG-4812 (Precision Burr Grinder transit claim)',
      amountUsd: 185,
      reason: 'Financial commitment ($185.00) meets or exceeds the $100 HITL threshold.',
      input: { orderId: '#CG-4812', amountUsd: 185, reason: 'Damaged carafe & burr housing on arrival' },
      status: 'pending',
      requestedAt: now,
    },
  ];

  const threads: ChatThread[] = [
    {
      id: 'chat-seed-1',
      title: 'Shopify Q4 Margin & Low-Stock Inventory Audit',
      orgId: 'org-akash-commerce',
      model: 'cartgeist/supervisor-v2',
      shareToken: 'cg-share-q4-margin',
      createdAt: earlier2,
      updatedAt: earlier1,
      messages: [
        {
          id: 'm-1',
          role: 'user',
          content: 'Audit our Shopify inventory levels and highlight the highest-margin SKUs at risk of stockout.',
          createdAt: earlier2,
        },
        {
          id: 'm-2',
          role: 'assistant',
          content:
            '### Shopify Inventory & Margin Audit (`Akash Commerce Ops`)\n\n`CartGeist Supervisor` routed to **Shopify Agent** (`shopify_get_products`) and **Business Analyst Agent** (`analyst_unit_margin_forecast`).\n\n- **Precision Burr Grinder MK3 (`CG-GRIND-02`)**: **14 units left** · Price `$245.00` · Margin **60.8%** · ~4 days cover remaining.\n- **Kyoto Matte Ceramic Pour-Over (`CG-POUR-01`)**: **22 units left** · Price `$98.00` · Margin **68.4%** · ~7 days cover remaining.\n- **Recommended Action**: Trigger purchase order PO-2026-19 for 120 units of `CG-GRIND-02` and pause broad top-of-funnel Meta spend on that SKU until inbound stock clears.',
          createdAt: earlier1,
          agentName: 'CartGeist Supervisor -> Shopify Agent',
          model: 'cartgeist/supervisor-v2',
          toolCalls: [
            {
              id: 'tc-seed-1',
              agentId: 'agent-shopify',
              agentName: 'Shopify Agent',
              toolName: 'shopify_get_products',
              scope: 'read',
              status: 'completed',
              input: { query: 'low_stock' },
              output: {
                flaggedSkus: [
                  { sku: 'CG-GRIND-02', stock: 14, marginPct: 60.8 },
                  { sku: 'CG-POUR-01', stock: 22, marginPct: 68.4 },
                ],
                totalCatalogSkus: 8,
              },
              latencyMs: 124,
              timestamp: earlier1,
              hmacDigest: auditSeed1.hmacDigest,
            },
          ],
        },
      ],
    },
    {
      id: 'chat-seed-2',
      title: 'Meta Ads vs Google Ads 7-Day ROAS Rebalance',
      orgId: 'org-akash-commerce',
      model: 'cartgeist/supervisor-v2',
      shareToken: 'cg-share-roas-7d',
      createdAt: earlier1,
      updatedAt: earlier1,
      messages: [
        {
          id: 'm-3',
          role: 'user',
          content: 'Compare 7-day Meta Ads vs Google Ads ROAS and surface any wasted search terms.',
          createdAt: earlier1,
        },
        {
          id: 'm-4',
          role: 'assistant',
          content:
            '### 7-Day Blended Paid Acquisition Readout\n\n- **Google Ads (Search + PMax)**: **4.18x ROAS** · `$4,210` spend · `$17,598` attributed revenue · 14 low-intent search terms flagged (`free grinder manual`, `wholesale parts`).\n- **Meta Ads (Advantage+)**: **3.84x ROAS** · `$5,120` spend · `$19,660` attributed revenue · Creative frequency rose to `3.1x` on Prospecting Reel #4.\n- **Next Step**: Applied negative keyword exclusion list via **Google Ads Agent** (`write` scope, HMAC signed). Any daily budget shift above `$100` remains gated by HITL.',
          createdAt: earlier1,
          agentName: 'CartGeist Supervisor -> Analytics Agent',
          model: 'cartgeist/supervisor-v2',
          toolCalls: [
            {
              id: 'tc-seed-2',
              agentId: 'agent-meta-ads',
              agentName: 'Meta Ads Agent',
              toolName: 'meta_get_ad_insights',
              scope: 'read',
              status: 'completed',
              input: { range: 'last_7d' },
              output: { roas: 3.84, spendUsd: 5120, frequency: 3.1 },
              latencyMs: 138,
              timestamp: earlier1,
              hmacDigest: auditSeed2.hmacDigest,
            },
          ],
        },
      ],
    },
  ];

  const savedPrompts: SavedPromptItem[] = [
    {
      id: 'sp-1',
      title: 'Daily Storefront & ROAS Pulse',
      prompt: 'Summarize Shopify low-stock SKUs, 7-day Meta & Google ROAS, and open Zendesk escalations.',
      model: 'cartgeist/supervisor-v2',
      createdAt: dayAgo,
    },
    {
      id: 'sp-2',
      title: 'HITL Guarded Refund Test ($185)',
      prompt: 'Issue a $185 refund on Shopify order #CG-4812 for damaged grinder housing.',
      model: 'cartgeist/supervisor-v2',
      createdAt: dayAgo,
    },
  ];

  return {
    version: 1,
    activeOrgId: 'org-akash-commerce',
    sessionSignedIn: true,
    profile,
    organizations,
    agents: INITIAL_AGENTS,
    threads,
    tasks,
    workflows,
    executions,
    secrets,
    assets,
    hitlQueue,
    auditLedger,
    savedPrompts,
    lastEvalRun: null,
  };
}
