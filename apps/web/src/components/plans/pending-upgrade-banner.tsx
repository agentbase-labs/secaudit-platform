'use client';

import { useEffect, useState } from 'react';
import { Clock, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  /** The plan tier the user is waiting on (e.g. "Pro", "Business"). */
  targetPlan: string;
  /** When the upgrade was requested (rendered relative for transparency). */
  requestedAt?: Date;
  /** User id is appended to the localStorage key so dismissal is per-account. */
  userId?: string;
  className?: string;
}

const STORAGE_KEY_PREFIX = 'cs.pending-upgrade.dismissed';

function formatRequestedAt(d: Date): string {
  // Compact relative-ish label, e.g. "today" / "yesterday" / "Mar 5"
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const oneDayMs = 24 * 60 * 60 * 1000;
  if (diffMs < oneDayMs && now.getDate() === d.getDate()) return 'today';
  if (diffMs < 2 * oneDayMs) return 'yesterday';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/**
 * Persistent dashboard banner for users in `pending_upgrade` state.
 * Dismissable for the session (per-user via localStorage) — re-appears
 * on the next browser session as a reminder until the upgrade is
 * approved or rejected by sales.
 */
export function PendingUpgradeBanner({
  targetPlan,
  requestedAt,
  userId,
  className,
}: Props) {
  const storageKey = `${STORAGE_KEY_PREFIX}:${userId ?? 'anon'}:${targetPlan}`;
  // Start hidden until we read localStorage on the client to avoid SSR
  // hydration flicker / "banner shows then disappears".
  const [hydrated, setHydrated] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      setDismissed(window.sessionStorage.getItem(storageKey) === '1');
    } catch {
      // Private mode / storage unavailable — show by default.
    }
    setHydrated(true);
  }, [storageKey]);

  if (!hydrated || dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(storageKey, '1');
    } catch {
      // Best effort.
    }
  };

  return (
    <div
      role="status"
      className={cn(
        'flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200',
        className,
      )}
    >
      <Clock
        className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-700 dark:text-amber-300"
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <p className="font-medium">
          Your upgrade to {targetPlan} is pending sales review.
        </p>
        <p className="mt-0.5 text-xs text-amber-800/80 dark:text-amber-200/80">
          We&apos;ll email you within 1 business day
          {requestedAt ? ` · requested ${formatRequestedAt(requestedAt)}` : ''}.
        </p>
      </div>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Dismiss notice"
        className="-m-1 rounded-md p-1 text-amber-700/80 transition-colors hover:bg-amber-100/60 hover:text-amber-900 dark:text-amber-200/70 dark:hover:bg-amber-500/15 dark:hover:text-amber-100"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
