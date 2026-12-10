import { and, eq, inArray, sql } from 'drizzle-orm';
import { getDb, hasDatabaseUrl, schema } from '@/db';
import { createInitialSnapshot } from './catalog';
import { buildDemoOperatorSeed, buildIsolatedOrgBundle, type SeededOrgBundle } from './tenant-seed';
import type {
  Organization,
  OrganizationMember,
  ToolScope,
  WorkspaceSnapshot,
} from './types';

export interface StoreUser {
  id: string;
  name: string;
  email: string;
  emailVerified?: boolean;
}

export function getAllowedMcpScopesForRole(role: OrganizationMember['role']): ToolScope[] {
  return role === 'Viewer' ? ['read'] : ['read', 'write'];
}

export function canRoleMutateWorkspace(role: OrganizationMember['role']): boolean {
  return role !== 'Viewer';
}

export function canRoleManageOrg(role: OrganizationMember['role']): boolean {
  return role === 'Owner' || role === 'Admin';
}

export function canRoleApproveHitl(role: OrganizationMember['role']): boolean {
  return role !== 'Viewer';
}

// ---------------------------------------------------------------------------
// Offline fallback (only when DATABASE_URL is absent in offline Vitest tests)
// ---------------------------------------------------------------------------
interface GlobalWithCartGeist {
  __cartgeistMemorySnapshot?: WorkspaceSnapshot;
}

const g = globalThis as unknown as GlobalWithCartGeist;

export function isOfflineTestMode(): boolean {
  return !hasDatabaseUrl() && process.env.VITEST === 'true';
}

export async function readOfflineFallbackWorkspace(
  clientSnapshot?: Partial<WorkspaceSnapshot>
): Promise<WorkspaceSnapshot> {
  const effective = g.__cartgeistMemorySnapshot ?? createInitialSnapshot();
  if (!clientSnapshot) {
    g.__cartgeistMemorySnapshot = effective;
    return effective;
  }
  const merged: WorkspaceSnapshot = {
    ...effective,
    ...clientSnapshot,
    profile: {
      ...effective.profile,
      ...(clientSnapshot.profile ?? {}),
    },
    organizations: clientSnapshot.organizations?.length ? clientSnapshot.organizations : effective.organizations,
    agents: clientSnapshot.agents?.length ? clientSnapshot.agents : effective.agents,
    threads: Array.isArray(clientSnapshot.threads) ? clientSnapshot.threads : effective.threads,
    tasks: Array.isArray(clientSnapshot.tasks) ? clientSnapshot.tasks : effective.tasks,
    workflows: Array.isArray(clientSnapshot.workflows) ? clientSnapshot.workflows : effective.workflows,
    executions: Array.isArray(clientSnapshot.executions) ? clientSnapshot.executions : effective.executions,
    secrets: Array.isArray(clientSnapshot.secrets) ? clientSnapshot.secrets : effective.secrets,
    assets: Array.isArray(clientSnapshot.assets) ? clientSnapshot.assets : effective.assets,
    hitlQueue: Array.isArray(clientSnapshot.hitlQueue) ? clientSnapshot.hitlQueue : effective.hitlQueue,
    auditLedger: Array.isArray(clientSnapshot.auditLedger) ? clientSnapshot.auditLedger : effective.auditLedger,
    savedPrompts: Array.isArray(clientSnapshot.savedPrompts) ? clientSnapshot.savedPrompts : effective.savedPrompts,
  };
  g.__cartgeistMemorySnapshot = merged;
  return merged;
}

export async function writeOfflineFallbackWorkspace(snapshot: WorkspaceSnapshot): Promise<void> {
  g.__cartgeistMemorySnapshot = snapshot;
}

// ---------------------------------------------------------------------------
// Neon Postgres Tenant Provisioning & Workspace Storage
// ---------------------------------------------------------------------------
async function claimPendingInvitesForUser(user: StoreUser): Promise<void> {
  const db = getDb();
  const normalizedEmail = user.email.trim().toLowerCase();
  await db
    .update(schema.orgMemberships)
    .set({
      userId: user.id,
      name: user.name.trim() || normalizedEmail.split('@')[0],
      status: 'Active',
    })
    .where(sql`lower(${schema.orgMemberships.email}) = ${normalizedEmail}`);
}

async function persistOrgBundleIfMissing(bundle: SeededOrgBundle, ownerUserId: string): Promise<void> {
  const db = getDb();
  const existingOrg = await db
    .select({ id: schema.organizations.id })
    .from(schema.organizations)
    .where(eq(schema.organizations.id, bundle.org.id))
    .limit(1);

  if (!existingOrg[0]) {
    await db
      .insert(schema.organizations)
      .values({
        id: bundle.org.id,
        ownerUserId,
        name: bundle.org.name,
        slug: bundle.org.slug,
        industry: bundle.org.industry,
        domain: bundle.org.domain,
        currency: bundle.org.currency,
        timezone: bundle.org.timezone,
        plan: bundle.org.plan,
        brandVoice: bundle.org.brandVoice,
        targetAudience: bundle.org.targetAudience,
        totalCredits: bundle.org.totalCredits,
        usedCredits: bundle.org.usedCredits,
        creditBreakdown: bundle.org.creditBreakdown,
      })
      .onConflictDoNothing();
  }

  for (const m of bundle.members) {
    const emailLower = m.email.toLowerCase();
    const matched = await db
      .select({ id: schema.user.id })
      .from(schema.user)
      .where(sql`lower(${schema.user.email}) = ${emailLower}`)
      .limit(1);

    const existingMember = await db
      .select({ id: schema.orgMemberships.id })
      .from(schema.orgMemberships)
      .where(
        and(
          eq(schema.orgMemberships.orgId, bundle.org.id),
          sql`lower(${schema.orgMemberships.email}) = ${emailLower}`
        )
      )
      .limit(1);

    if (!existingMember[0]) {
      await db
        .insert(schema.orgMemberships)
        .values({
          id: m.id,
          orgId: bundle.org.id,
          userId: matched[0]?.id ?? (m.role === 'Owner' ? ownerUserId : null),
          name: m.name,
          email: emailLower,
          role: m.role,
          status: matched[0] || m.role === 'Owner' ? 'Active' : m.status,
        })
        .onConflictDoNothing();
    }
  }

  await db
    .insert(schema.orgWorkspaces)
    .values({
      orgId: bundle.org.id,
      agents: bundle.workspace.agents,
      threads: bundle.workspace.threads,
      tasks: bundle.workspace.tasks,
      workflows: bundle.workspace.workflows,
      executions: bundle.workspace.executions,
      secrets: bundle.workspace.secrets,
      assets: bundle.workspace.assets,
      hitlQueue: bundle.workspace.hitlQueue,
      auditLedger: bundle.workspace.auditLedger,
      savedPrompts: bundle.workspace.savedPrompts,
      lastEvalRun: bundle.workspace.lastEvalRun,
    })
    .onConflictDoNothing();

  for (const thread of bundle.workspace.threads) {
    if (thread.shareToken) {
      await db
        .insert(schema.sharedThreads)
        .values({
          shareToken: thread.shareToken,
          orgId: bundle.org.id,
          title: thread.title,
          model: thread.model,
          authorName: bundle.members[0]?.name || 'Operator',
          messages: thread.messages,
        })
        .onConflictDoNothing();
    }
  }
}

export async function ensureDemoSeedForUser(user: StoreUser): Promise<void> {
  if (!hasDatabaseUrl()) return;
  const db = getDb();
  const seed = buildDemoOperatorSeed();

  await db
    .insert(schema.userProfiles)
    .values({
      userId: user.id,
      title: 'AI Agent & Automation Engineer',
      location: 'India (Remote)',
      timezone: 'America/Los_Angeles',
      activeOrgId: seed.activeOrgId,
      byokProvider: 'openrouter',
      byokModel: 'cartgeist/supervisor-v2',
      byokKey: '',
    })
    .onConflictDoNothing();

  for (const bundle of seed.bundles) {
    await persistOrgBundleIfMissing(bundle, user.id);
  }
  await claimPendingInvitesForUser(user);
}

export async function ensureUserWorkspaceProvisioned(user: StoreUser): Promise<void> {
  if (!hasDatabaseUrl()) return;
  const db = getDb();

  await claimPendingInvitesForUser(user);

  const existingProfile = await db
    .select()
    .from(schema.userProfiles)
    .where(eq(schema.userProfiles.userId, user.id))
    .limit(1);

  const memberships = await db
    .select()
    .from(schema.orgMemberships)
    .where(eq(schema.orgMemberships.userId, user.id));

  if (memberships.length === 0) {
    const newOrgId = `org-${user.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10).toLowerCase()}`;
    const bundle = buildIsolatedOrgBundle({
      orgId: newOrgId,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
    });
    await persistOrgBundleIfMissing(bundle, user.id);

    if (!existingProfile[0]) {
      await db
        .insert(schema.userProfiles)
        .values({
          userId: user.id,
          title: 'Commerce Operator',
          location: 'Remote',
          timezone: 'America/Los_Angeles',
          activeOrgId: newOrgId,
          byokProvider: 'openrouter',
          byokModel: 'cartgeist/supervisor-v2',
          byokKey: '',
        })
        .onConflictDoNothing();
    } else {
      await db
        .update(schema.userProfiles)
        .set({ activeOrgId: newOrgId, lastActiveAt: new Date() })
        .where(eq(schema.userProfiles.userId, user.id));
    }
    return;
  }

  if (!existingProfile[0]) {
    await db
      .insert(schema.userProfiles)
      .values({
        userId: user.id,
        title: 'Commerce Operator',
        location: 'Remote',
        timezone: 'America/Los_Angeles',
        activeOrgId: memberships[0].orgId,
        byokProvider: 'openrouter',
        byokModel: 'cartgeist/supervisor-v2',
        byokKey: '',
      })
      .onConflictDoNothing();
  }
}

export interface UserWorkspaceResult {
  snapshot: WorkspaceSnapshot;
  activeRole: OrganizationMember['role'];
}

export async function readUserWorkspace(
  user: StoreUser,
  requestedOrgId?: string
): Promise<UserWorkspaceResult> {
  if (user.email.trim().toLowerCase() === 'akash@akashworks.online') {
    await ensureDemoSeedForUser(user);
  } else {
    await ensureUserWorkspaceProvisioned(user);
  }

  const db = getDb();

  const userRows = await db
    .select()
    .from(schema.user)
    .where(eq(schema.user.id, user.id))
    .limit(1);
  const dbUser = userRows[0] ?? {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: true,
    createdAt: new Date(),
  };

  const profileRows = await db
    .select()
    .from(schema.userProfiles)
    .where(eq(schema.userProfiles.userId, user.id))
    .limit(1);
  const profileRow = profileRows[0];

  const myMemberships = await db
    .select()
    .from(schema.orgMemberships)
    .where(eq(schema.orgMemberships.userId, user.id));

  const orgIds = Array.from(new Set(myMemberships.map((m) => m.orgId)));
  const orgRows = orgIds.length
    ? await db
        .select()
        .from(schema.organizations)
        .where(inArray(schema.organizations.id, orgIds))
    : [];

  const allMemberRows = orgIds.length
    ? await db
        .select()
        .from(schema.orgMemberships)
        .where(inArray(schema.orgMemberships.orgId, orgIds))
    : [];

  const organizations: Organization[] = orgRows.map((orgRow) => ({
    id: orgRow.id,
    name: orgRow.name,
    slug: orgRow.slug,
    industry: orgRow.industry,
    domain: orgRow.domain,
    currency: orgRow.currency,
    timezone: orgRow.timezone,
    plan: orgRow.plan,
    brandVoice: orgRow.brandVoice,
    targetAudience: orgRow.targetAudience,
    totalCredits: orgRow.totalCredits,
    usedCredits: orgRow.usedCredits,
    creditBreakdown: orgRow.creditBreakdown,
    createdAt: orgRow.createdAt.toISOString(),
    members: allMemberRows
      .filter((m) => m.orgId === orgRow.id)
      .map((m) => ({
        id: m.id,
        name: m.name,
        email: m.email,
        role: m.role,
        status: m.status,
        joinedAt: m.joinedAt.toISOString(),
      })),
  }));

  const validOrgSet = new Set(organizations.map((o) => o.id));
  const resolvedOrgId =
    requestedOrgId && validOrgSet.has(requestedOrgId)
      ? requestedOrgId
      : profileRow?.activeOrgId && validOrgSet.has(profileRow.activeOrgId)
        ? profileRow.activeOrgId
        : organizations[0]?.id ?? '';

  if (requestedOrgId && validOrgSet.has(requestedOrgId) && profileRow?.activeOrgId !== requestedOrgId) {
    await db
      .update(schema.userProfiles)
      .set({ activeOrgId: requestedOrgId, lastActiveAt: new Date() })
      .where(eq(schema.userProfiles.userId, user.id));
  }

  const activeMembership =
    myMemberships.find((m) => m.orgId === resolvedOrgId) ?? myMemberships[0];
  const activeRole: OrganizationMember['role'] = activeMembership?.role ?? 'Owner';

  let workspaceRow = resolvedOrgId
    ? (
        await db
          .select()
          .from(schema.orgWorkspaces)
          .where(eq(schema.orgWorkspaces.orgId, resolvedOrgId))
          .limit(1)
      )[0]
    : undefined;

  if (!workspaceRow && resolvedOrgId) {
    const fallbackBundle = buildIsolatedOrgBundle({
      orgId: resolvedOrgId,
      userId: user.id,
      userName: dbUser.name,
      userEmail: dbUser.email,
    });
    await db
      .insert(schema.orgWorkspaces)
      .values({
        orgId: resolvedOrgId,
        ...fallbackBundle.workspace,
      })
      .onConflictDoNothing();
    workspaceRow = (
      await db
        .select()
        .from(schema.orgWorkspaces)
        .where(eq(schema.orgWorkspaces.orgId, resolvedOrgId))
        .limit(1)
    )[0];
  }

  const fallbackWorkspace = buildIsolatedOrgBundle({
    orgId: resolvedOrgId || 'org-temp',
    userId: user.id,
    userName: dbUser.name,
    userEmail: dbUser.email,
  }).workspace;

  const effectiveWorkspace = workspaceRow ?? fallbackWorkspace;

  const snapshot: WorkspaceSnapshot = {
    version: 1,
    activeOrgId: resolvedOrgId,
    sessionSignedIn: true,
    profile: {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      role: activeRole,
      title: profileRow?.title ?? 'Commerce Operator',
      location: profileRow?.location ?? 'Remote',
      timezone: profileRow?.timezone ?? 'America/Los_Angeles',
      orgId: resolvedOrgId,
      verified: true,
      active: true,
      joinedAt: (profileRow?.joinedAt ?? dbUser.createdAt).toISOString(),
      lastActiveAt: (profileRow?.lastActiveAt ?? new Date()).toISOString(),
      byokProvider: profileRow?.byokProvider ?? 'openrouter',
      byokModel: profileRow?.byokModel ?? 'cartgeist/supervisor-v2',
      byokKey: profileRow?.byokKey ?? '',
    },
    organizations,
    agents: effectiveWorkspace.agents,
    threads: effectiveWorkspace.threads,
    tasks: effectiveWorkspace.tasks,
    workflows: effectiveWorkspace.workflows,
    executions: effectiveWorkspace.executions,
    secrets: effectiveWorkspace.secrets,
    assets: effectiveWorkspace.assets,
    hitlQueue: effectiveWorkspace.hitlQueue,
    auditLedger: effectiveWorkspace.auditLedger,
    savedPrompts: effectiveWorkspace.savedPrompts,
    lastEvalRun: effectiveWorkspace.lastEvalRun ?? null,
  };

  return { snapshot, activeRole };
}

export async function syncSharedThreads(
  threads: WorkspaceSnapshot['threads'],
  authorName: string
): Promise<void> {
  if (!hasDatabaseUrl()) return;
  const db = getDb();
  for (const thread of threads) {
    if (!thread.shareToken) continue;
    await db
      .insert(schema.sharedThreads)
      .values({
        shareToken: thread.shareToken,
        orgId: thread.orgId,
        title: thread.title,
        model: thread.model,
        authorName,
        messages: thread.messages,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: schema.sharedThreads.shareToken,
        set: {
          title: thread.title,
          model: thread.model,
          messages: thread.messages,
          updatedAt: new Date(),
        },
      });
  }
}

export async function getSharedThreadByToken(token: string) {
  if (!hasDatabaseUrl()) return null;
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.sharedThreads)
    .where(eq(schema.sharedThreads.shareToken, token))
    .limit(1);
  return rows[0] ?? null;
}

export async function writeUserWorkspace(
  user: StoreUser,
  clientSnapshot: Partial<WorkspaceSnapshot>
): Promise<
  | { ok: true; snapshot: WorkspaceSnapshot; activeRole: OrganizationMember['role'] }
  | { ok: false; status: number; error: string }
> {
  const db = getDb();
  const requestedOrgId = clientSnapshot.activeOrgId;

  // Handle brand-new org creation submitted by the client (only if orgId doesn't exist yet)
  if (Array.isArray(clientSnapshot.organizations)) {
    const existingMyMemberships = await db
      .select({ orgId: schema.orgMemberships.orgId })
      .from(schema.orgMemberships)
      .where(eq(schema.orgMemberships.userId, user.id));
    const myOrgIds = new Set(existingMyMemberships.map((m) => m.orgId));

    for (const orgCandidate of clientSnapshot.organizations) {
      if (!orgCandidate?.id || myOrgIds.has(orgCandidate.id)) continue;
      // Ensure this orgId does not already belong to another tenant!
      const conflict = await db
        .select({ id: schema.organizations.id })
        .from(schema.organizations)
        .where(eq(schema.organizations.id, orgCandidate.id))
        .limit(1);
      if (conflict[0]) continue;

      const bundle = buildIsolatedOrgBundle({
        orgId: orgCandidate.id,
        orgName: orgCandidate.name,
        industry: orgCandidate.industry,
        domain: orgCandidate.domain,
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
      });
      bundle.org.plan = orgCandidate.plan || bundle.org.plan;
      bundle.org.brandVoice = orgCandidate.brandVoice || bundle.org.brandVoice;
      bundle.org.totalCredits = orgCandidate.totalCredits || bundle.org.totalCredits;
      await persistOrgBundleIfMissing(bundle, user.id);
    }
  }

  const current = await readUserWorkspace(user, requestedOrgId);
  const targetOrgId = current.snapshot.activeOrgId;
  const role = current.activeRole;

  // Always update personal user profile preferences
  if (clientSnapshot.profile) {
    const nextName = clientSnapshot.profile.name?.trim();
    if (nextName && nextName !== user.name) {
      await db
        .update(schema.user)
        .set({ name: nextName, updatedAt: new Date() })
        .where(eq(schema.user.id, user.id));
    }
    await db
      .update(schema.userProfiles)
      .set({
        title: clientSnapshot.profile.title ?? current.snapshot.profile.title,
        location: clientSnapshot.profile.location ?? current.snapshot.profile.location,
        timezone: clientSnapshot.profile.timezone ?? current.snapshot.profile.timezone,
        activeOrgId: targetOrgId,
        byokProvider: clientSnapshot.profile.byokProvider ?? current.snapshot.profile.byokProvider,
        byokModel: clientSnapshot.profile.byokModel ?? current.snapshot.profile.byokModel,
        byokKey: clientSnapshot.profile.byokKey ?? current.snapshot.profile.byokKey,
        lastActiveAt: new Date(),
      })
      .where(eq(schema.userProfiles.userId, user.id));
  }

  const submittedOrg = clientSnapshot.organizations?.find((o) => o.id === targetOrgId);
  const currentOrg = current.snapshot.organizations.find((o) => o.id === targetOrgId);

  const orgChanged =
    submittedOrg &&
    currentOrg &&
    (submittedOrg.name !== currentOrg.name ||
      submittedOrg.industry !== currentOrg.industry ||
      submittedOrg.domain !== currentOrg.domain ||
      submittedOrg.currency !== currentOrg.currency ||
      submittedOrg.timezone !== currentOrg.timezone ||
      submittedOrg.brandVoice !== currentOrg.brandVoice ||
      submittedOrg.targetAudience !== currentOrg.targetAudience ||
      JSON.stringify(submittedOrg.members) !== JSON.stringify(currentOrg.members));

  const workspaceProtectedChanged =
    (Array.isArray(clientSnapshot.secrets) &&
      JSON.stringify(clientSnapshot.secrets) !== JSON.stringify(current.snapshot.secrets)) ||
    (Array.isArray(clientSnapshot.workflows) &&
      JSON.stringify(clientSnapshot.workflows) !== JSON.stringify(current.snapshot.workflows)) ||
    (Array.isArray(clientSnapshot.agents) &&
      JSON.stringify(clientSnapshot.agents) !== JSON.stringify(current.snapshot.agents)) ||
    (Array.isArray(clientSnapshot.hitlQueue) &&
      JSON.stringify(clientSnapshot.hitlQueue) !== JSON.stringify(current.snapshot.hitlQueue));

  if (role === 'Viewer' && (orgChanged || workspaceProtectedChanged)) {
    return {
      ok: false,
      status: 403,
      error: 'Viewer role is read-only. Ask an Owner or Admin to upgrade your organization role.',
    };
  }

  if (orgChanged && submittedOrg && currentOrg) {
    if (!canRoleManageOrg(role)) {
      return {
        ok: false,
        status: 403,
        error: `Role "${role}" cannot modify organization settings or team invitations. Owner or Admin required.`,
      };
    }

    await db
      .update(schema.organizations)
      .set({
        name: submittedOrg.name,
        industry: submittedOrg.industry,
        domain: submittedOrg.domain,
        currency: submittedOrg.currency,
        timezone: submittedOrg.timezone,
        brandVoice: submittedOrg.brandVoice,
        targetAudience: submittedOrg.targetAudience,
        usedCredits: submittedOrg.usedCredits,
        creditBreakdown: submittedOrg.creditBreakdown,
        updatedAt: new Date(),
      })
      .where(eq(schema.organizations.id, targetOrgId));

    // Reconcile membership rows carefully (never strip all owners)
    if (Array.isArray(submittedOrg.members) && submittedOrg.members.length > 0) {
      const submittedIds = new Set(submittedOrg.members.map((m) => m.id));
      for (const existingMem of currentOrg.members) {
        if (!submittedIds.has(existingMem.id) && existingMem.role !== 'Owner') {
          await db
            .delete(schema.orgMemberships)
            .where(
              and(
                eq(schema.orgMemberships.id, existingMem.id),
                eq(schema.orgMemberships.orgId, targetOrgId)
              )
            );
        }
      }

      for (const m of submittedOrg.members) {
        const emailLower = m.email.trim().toLowerCase();
        const matched = await db
          .select({ id: schema.user.id, name: schema.user.name })
          .from(schema.user)
          .where(sql`lower(${schema.user.email}) = ${emailLower}`)
          .limit(1);

        const resolvedUserId = matched[0]?.id ?? null;
        const resolvedStatus: OrganizationMember['status'] = resolvedUserId ? 'Active' : m.status;
        const existingRow = await db
          .select({ id: schema.orgMemberships.id })
          .from(schema.orgMemberships)
          .where(
            and(
              eq(schema.orgMemberships.id, m.id),
              eq(schema.orgMemberships.orgId, targetOrgId)
            )
          )
          .limit(1);

        if (existingRow[0]) {
          await db
            .update(schema.orgMemberships)
            .set({
              role: m.role,
              name: matched[0]?.name ?? m.name,
              userId: resolvedUserId ?? undefined,
              status: resolvedStatus,
            })
            .where(eq(schema.orgMemberships.id, m.id));
        } else {
          await db.insert(schema.orgMemberships).values({
            id: m.id,
            orgId: targetOrgId,
            userId: resolvedUserId,
            name: matched[0]?.name ?? m.name,
            email: emailLower,
            role: m.role,
            status: resolvedStatus,
          });
        }
      }
    }
  } else if (submittedOrg) {
    // Allow non-admin workspace credit increments from chat/workflow/eval runs
    if (
      submittedOrg.usedCredits !== currentOrg?.usedCredits ||
      JSON.stringify(submittedOrg.creditBreakdown) !== JSON.stringify(currentOrg?.creditBreakdown)
    ) {
      await db
        .update(schema.organizations)
        .set({
          usedCredits: submittedOrg.usedCredits,
          creditBreakdown: submittedOrg.creditBreakdown,
          updatedAt: new Date(),
        })
        .where(eq(schema.organizations.id, targetOrgId));
    }
  }

  // Persist workspace entities if mutable role
  if (canRoleMutateWorkspace(role)) {
    const nextThreads = Array.isArray(clientSnapshot.threads)
      ? clientSnapshot.threads
      : current.snapshot.threads;

    await db
      .update(schema.orgWorkspaces)
      .set({
        agents: clientSnapshot.agents?.length ? clientSnapshot.agents : current.snapshot.agents,
        threads: nextThreads,
        tasks: Array.isArray(clientSnapshot.tasks) ? clientSnapshot.tasks : current.snapshot.tasks,
        workflows: Array.isArray(clientSnapshot.workflows)
          ? clientSnapshot.workflows
          : current.snapshot.workflows,
        executions: Array.isArray(clientSnapshot.executions)
          ? clientSnapshot.executions
          : current.snapshot.executions,
        secrets: Array.isArray(clientSnapshot.secrets)
          ? clientSnapshot.secrets
          : current.snapshot.secrets,
        assets: Array.isArray(clientSnapshot.assets) ? clientSnapshot.assets : current.snapshot.assets,
        hitlQueue: Array.isArray(clientSnapshot.hitlQueue)
          ? clientSnapshot.hitlQueue
          : current.snapshot.hitlQueue,
        auditLedger: Array.isArray(clientSnapshot.auditLedger)
          ? clientSnapshot.auditLedger
          : current.snapshot.auditLedger,
        savedPrompts: Array.isArray(clientSnapshot.savedPrompts)
          ? clientSnapshot.savedPrompts
          : current.snapshot.savedPrompts,
        lastEvalRun:
          clientSnapshot.lastEvalRun !== undefined
            ? clientSnapshot.lastEvalRun
            : current.snapshot.lastEvalRun,
        updatedAt: new Date(),
      })
      .where(eq(schema.orgWorkspaces.orgId, targetOrgId));

    await syncSharedThreads(nextThreads, user.name);
  }

  const refreshed = await readUserWorkspace(user, targetOrgId);
  return { ok: true, ...refreshed };
}

export async function writeAuthenticatedSnapshotDirect(
  user: StoreUser,
  snapshot: WorkspaceSnapshot
): Promise<void> {
  if (!hasDatabaseUrl()) {
    await writeOfflineFallbackWorkspace(snapshot);
    return;
  }
  const db = getDb();
  const targetOrg = snapshot.organizations.find((o) => o.id === snapshot.activeOrgId);
  if (targetOrg) {
    await db
      .update(schema.organizations)
      .set({
        usedCredits: targetOrg.usedCredits,
        creditBreakdown: targetOrg.creditBreakdown,
        updatedAt: new Date(),
      })
      .where(eq(schema.organizations.id, snapshot.activeOrgId));
  }
  await db
    .update(schema.orgWorkspaces)
    .set({
      agents: snapshot.agents,
      threads: snapshot.threads,
      tasks: snapshot.tasks,
      workflows: snapshot.workflows,
      executions: snapshot.executions,
      secrets: snapshot.secrets,
      assets: snapshot.assets,
      hitlQueue: snapshot.hitlQueue,
      auditLedger: snapshot.auditLedger,
      savedPrompts: snapshot.savedPrompts,
      lastEvalRun: snapshot.lastEvalRun,
      updatedAt: new Date(),
    })
    .where(eq(schema.orgWorkspaces.orgId, snapshot.activeOrgId));

  await syncSharedThreads(snapshot.threads, user.name);
}
