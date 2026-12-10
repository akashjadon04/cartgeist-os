import { boolean, integer, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import type {
  AssetItem,
  AuditEntry,
  ChatMessage,
  ChatThread,
  EvalRunSummary,
  HitlRequest,
  Organization,
  OrganizationMember,
  SavedPromptItem,
  SecretEntry,
  SpecialistAgent,
  TaskItem,
  WorkflowExecution,
  WorkflowItem,
} from '@/lib/types';

// ---------------------------------------------------------------------------
// Better Auth core tables (mapped via Drizzle adapter in src/lib/auth.ts)
// ---------------------------------------------------------------------------
export const user = pgTable('auth_user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable('auth_session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
});

export const account = pgTable('auth_account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const verification = pgTable('auth_verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// CartGeist OS Multi-User & Multi-Tenant Postgres Tables
// ---------------------------------------------------------------------------
export const userProfiles = pgTable('cg_user_profiles', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  title: text('title').notNull().default('AI Commerce Operator'),
  location: text('location').notNull().default('Remote'),
  timezone: text('timezone').notNull().default('America/Los_Angeles'),
  activeOrgId: text('active_org_id'),
  byokProvider: text('byok_provider').$type<'openrouter' | 'openai' | 'local'>().notNull().default('openrouter'),
  byokModel: text('byok_model').notNull().default('cartgeist/supervisor-v2'),
  byokKey: text('byok_key').notNull().default(''),
  joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
  lastActiveAt: timestamp('last_active_at', { withTimezone: true }).notNull().defaultNow(),
});

export const organizations = pgTable('cg_organizations', {
  id: text('id').primaryKey(),
  ownerUserId: text('owner_user_id').references(() => user.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  slug: text('slug').notNull(),
  industry: text('industry').notNull().default('D2C Commerce'),
  domain: text('domain').notNull(),
  currency: text('currency').notNull().default('USD'),
  timezone: text('timezone').notNull().default('America/Los_Angeles'),
  plan: text('plan').notNull().default('Growth Sandbox'),
  brandVoice: text('brand_voice').notNull(),
  targetAudience: text('target_audience').notNull(),
  totalCredits: integer('total_credits').notNull().default(25000),
  usedCredits: integer('used_credits').notNull().default(0),
  creditBreakdown: jsonb('credit_breakdown').$type<Organization['creditBreakdown']>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const orgMemberships = pgTable('cg_org_memberships', {
  id: text('id').primaryKey(),
  orgId: text('org_id')
    .notNull()
    .references(() => organizations.id, { onDelete: 'cascade' }),
  userId: text('user_id').references(() => user.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  email: text('email').notNull(),
  role: text('role').$type<OrganizationMember['role']>().notNull().default('Operator'),
  status: text('status').$type<OrganizationMember['status']>().notNull().default('Active'),
  joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
});

export const orgWorkspaces = pgTable('cg_org_workspaces', {
  orgId: text('org_id')
    .primaryKey()
    .references(() => organizations.id, { onDelete: 'cascade' }),
  agents: jsonb('agents').$type<SpecialistAgent[]>().notNull(),
  threads: jsonb('threads').$type<ChatThread[]>().notNull(),
  tasks: jsonb('tasks').$type<TaskItem[]>().notNull(),
  workflows: jsonb('workflows').$type<WorkflowItem[]>().notNull(),
  executions: jsonb('executions').$type<WorkflowExecution[]>().notNull(),
  secrets: jsonb('secrets').$type<SecretEntry[]>().notNull(),
  assets: jsonb('assets').$type<AssetItem[]>().notNull(),
  hitlQueue: jsonb('hitl_queue').$type<HitlRequest[]>().notNull(),
  auditLedger: jsonb('audit_ledger').$type<AuditEntry[]>().notNull(),
  savedPrompts: jsonb('saved_prompts').$type<SavedPromptItem[]>().notNull(),
  lastEvalRun: jsonb('last_eval_run').$type<EvalRunSummary | null>(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const sharedThreads = pgTable('cg_shared_threads', {
  shareToken: text('share_token').primaryKey(),
  orgId: text('org_id').notNull(),
  title: text('title').notNull(),
  model: text('model').notNull(),
  authorName: text('author_name').notNull(),
  messages: jsonb('messages').$type<ChatMessage[]>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
