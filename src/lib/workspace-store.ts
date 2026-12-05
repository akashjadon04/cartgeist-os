import { createInitialSnapshot } from './catalog';
import type { WorkspaceSnapshot } from './types';

export const WORKSPACE_STORAGE_KEY = 'cartgeist_workspace_v2';

export function loadWorkspaceSnapshot(): WorkspaceSnapshot {
  const initial = createInitialSnapshot();
  if (typeof window === 'undefined') {
    return initial;
  }
  try {
    const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<WorkspaceSnapshot>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.agents)) {
      return initial;
    }
    return {
      ...initial,
      ...parsed,
      profile: {
        ...initial.profile,
        ...(parsed.profile ?? {}),
      },
      organizations: parsed.organizations?.length ? parsed.organizations : initial.organizations,
      agents: parsed.agents?.length ? parsed.agents : initial.agents,
      threads: Array.isArray(parsed.threads) ? parsed.threads : initial.threads,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : initial.tasks,
      workflows: Array.isArray(parsed.workflows) ? parsed.workflows : initial.workflows,
      executions: Array.isArray(parsed.executions) ? parsed.executions : initial.executions,
      secrets: Array.isArray(parsed.secrets) ? parsed.secrets : initial.secrets,
      assets: Array.isArray(parsed.assets) ? parsed.assets : initial.assets,
      hitlQueue: Array.isArray(parsed.hitlQueue) ? parsed.hitlQueue : initial.hitlQueue,
      auditLedger: Array.isArray(parsed.auditLedger) ? parsed.auditLedger : initial.auditLedger,
      savedPrompts: Array.isArray(parsed.savedPrompts) ? parsed.savedPrompts : initial.savedPrompts,
    };
  } catch {
    return initial;
  }
}

export function saveWorkspaceSnapshot(snapshot: WorkspaceSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota issues in restricted browsers
  }
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return 'Never run';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Just now';
  const diffSec = Math.round((Date.now() - date.getTime()) / 1000);
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatAbsoluteDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
