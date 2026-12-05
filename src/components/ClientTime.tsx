'use client';

import React, { useEffect, useState } from 'react';
import { formatAbsoluteDate, formatRelativeTime } from '@/lib/workspace-store';

/**
 * Renders deterministic UTC date on SSR/initial hydration pass,
 * then updates to relative time client-side after mount to prevent React #418 mismatches.
 */
export function ClientTime({ iso }: { iso: string | null | undefined }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return <>{mounted ? formatRelativeTime(iso) : formatAbsoluteDate(iso)}</>;
}
