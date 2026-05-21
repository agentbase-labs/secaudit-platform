'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Infinity as InfinityIcon,
  Settings,
  XCircle,
} from 'lucide-react';
import {
  SubscriptionStatus,
  type BillingCycle,
  type MeSubscriptionResponse,
  type PlanCaps,
  type PlanSlug,
} from '@cs-platform/shared';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useMeSubscription } from '@/lib/hooks/use-me-subscription';
import { getPlanBySlug } from '@/lib/plans';
import { ChangePlanModal } from '@/components/plans/change-plan-modal';

// ---------- formatting helpers ----------

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '—';
  }
}

function formatBytes(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '0 B';
  const n = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(n) || n <= 0) return '0 B';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatBillingCycle(cycle: BillingCycle | null): string {
  if (!cycle) return 'N/A';
  if (cycle === 'monthly') return 'Monthly';
  if (cycle === 'annual') return 'Annual';
  return cycle;
}

function endOfPeriod(periodStartIso: string): Date {
  // Caps reset on the 1st of the next UTC month.
  const start = new Date(periodStartIso);
  return new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
}

function daysUntil(date: Date): number {
  const ms = date.getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / (24 * 60 * 60 * 1000)));
}

// ---------- status badge ----------

function StatusBadge({ status }: { status: SubscriptionStatus }) {
  const map: Record<
    SubscriptionStatus,
    { label: string; className: string; Icon: typeof CheckCircle2 }
  > = {
    [SubscriptionStatus.ACTIVE]: {
      label: 'Active',
      className:
        'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
      Icon: CheckCircle2,
    },
    [SubscriptionStatus.PENDING_UPGRADE]: {
      label: 'Pending upgrade',
      className:
        'bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-500/30',
      Icon: Clock,
    },
    [SubscriptionStatus.CANCELLED]: {
      label: 'Cancelled',
      className:
        'bg-muted text-muted-foreground border-border',
      Icon: XCircle,
    },
  };
  const config = map[status] ?? {
    label: status,
    className: 'bg-muted text-muted-foreground border-border',
    Icon: AlertCircle,
  };
  const { Icon } = config;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        config.className,
      )}
    >
      <Icon className="h-3 w-3" />
      {config.label}
    </span>
  );
}

function TierBadge({ slug }: { slug: PlanSlug }) {
  const palette: Record<PlanSlug, string> = {
    free: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-500/20 dark:text-slate-200 dark:border-slate-500/30',
    starter:
      'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-500/20 dark:text-sky-200 dark:border-sky-500/30',
    pro: 'bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-500/20 dark:text-violet-200 dark:border-violet-500/30',
    business:
      'bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-500/30',
    enterprise:
      'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-500/30',
  };
  const meta = getPlanBySlug(slug);
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide',
        palette[slug] ?? palette.free,
      )}
    >
      {meta?.name ?? slug}
    </span>
  );
}

// ---------- usage row ----------

interface UsageRowProps {
  label: string;
  used: number;
  cap: number; // -1 = unlimited, 0 = disabled
  unitSuffix?: string;
}

function UsageRow({ label, used, cap, unitSuffix }: UsageRowProps) {
  const isUnlimited = cap === -1;
  const isDisabled = cap === 0;
  const pct = isUnlimited || isDisabled || cap <= 0 ? 0 : Math.min(100, (used / cap) * 100);
  const tone =
    !isUnlimited && !isDisabled
      ? pct >= 90
        ? 'bg-red-500'
        : pct >= 75
          ? 'bg-amber-500'
          : 'bg-primary'
      : 'bg-muted';

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium tabular-nums">
          {isUnlimited ? (
            <span className="inline-flex items-center gap-1">
              {used}
              {unitSuffix && <span className="text-muted-foreground">{unitSuffix}</span>}
              <span className="text-muted-foreground">/</span>
              <InfinityIcon className="h-3.5 w-3.5 text-muted-foreground" aria-label="Unlimited" />
            </span>
          ) : isDisabled ? (
            <span className="text-muted-foreground">Not included</span>
          ) : (
            <>
              {used}
              {unitSuffix && <span className="text-muted-foreground">{unitSuffix}</span>}
              <span className="text-muted-foreground"> / {cap}</span>
              {unitSuffix && <span className="text-muted-foreground">{unitSuffix}</span>}
            </>
          )}
        </span>
      </div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={isUnlimited || isDisabled ? 0 : cap}
        aria-valuenow={isUnlimited || isDisabled ? 0 : used}
        aria-label={label}
      >
        {!isUnlimited && !isDisabled && (
          <div
            className={cn('h-full transition-all', tone)}
            style={{ width: `${pct}%` }}
          />
        )}
        {isUnlimited && (
          <div className="h-full w-full bg-emerald-500/30" />
        )}
      </div>
    </div>
  );
}

function MobileUsageRow({
  usedBytes,
  capMb,
}: {
  usedBytes: string;
  capMb: number;
}) {
  if (capMb === 0) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span className="text-muted-foreground">Mobile uploads</span>
          <span className="text-muted-foreground font-medium">Not included</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" />
      </div>
    );
  }
  const used = Number(usedBytes) || 0;
  const usedMb = used / (1024 * 1024);
  const isUnlimited = capMb === -1;
  const pct = isUnlimited ? 0 : Math.min(100, (usedMb / capMb) * 100);
  const tone = isUnlimited
    ? 'bg-emerald-500/30'
    : pct >= 90
      ? 'bg-red-500'
      : pct >= 75
        ? 'bg-amber-500'
        : 'bg-primary';

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-muted-foreground">Mobile uploads</span>
        <span className="font-medium tabular-nums">
          {formatBytes(used)}
          {isUnlimited ? (
            <span className="inline-flex items-center">
              <span className="text-muted-foreground">/</span>
              <InfinityIcon className="ml-1 h-3.5 w-3.5 text-muted-foreground" />
            </span>
          ) : (
            <span className="text-muted-foreground"> / {capMb} MB</span>
          )}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn('h-full transition-all', tone)}
          style={{ width: isUnlimited ? '100%' : `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ---------- page ----------

export default function BillingPage() {
  const { data, isLoading, error } = useMeSubscription();
  const [modalOpen, setModalOpen] = useState(false);

  const view = useMemo(() => {
    if (!data) return null;
    return buildView(data);
  }, [data]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="bg-muted h-8 w-48 animate-pulse rounded" />
        <div className="bg-muted h-40 animate-pulse rounded-xl" />
        <div className="bg-muted h-56 animate-pulse rounded-xl" />
      </div>
    );
  }

  if (error || !data || !view) {
    return (
      <div className="space-y-4">
        <PageHeader />
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-destructive font-medium">
              Failed to load billing information
            </p>
            <p className="text-muted-foreground mt-1 text-sm">
              {(error as Error | undefined)?.message ??
                'No active subscription found. Contact support if this is unexpected.'}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { subscription, usage } = data;
  const planSlug = subscription.plan.id;
  const caps = subscription.plan.caps;
  const periodEnd = endOfPeriod(usage.periodStart);
  const resetDays = daysUntil(periodEnd);

  return (
    <div className="space-y-6">
      <PageHeader />

      {/* Pending request banner */}
      {subscription.pendingChangeRequest && (
        <PendingPcrBanner
          targetPlanName={
            getPlanBySlug(subscription.pendingChangeRequest.toPlanId)?.name ??
            subscription.pendingChangeRequest.toPlanId
          }
          cycle={subscription.pendingChangeRequest.billingCycle}
          requestedAt={subscription.pendingChangeRequest.createdAt}
        />
      )}

      {/* Current plan card */}
      <Card>
        <CardContent className="space-y-5 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5">
              <div className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                Current plan
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-semibold tracking-tight">
                  {subscription.plan.name}
                </h2>
                <TierBadge slug={planSlug} />
                <StatusBadge status={subscription.status} />
              </div>
              <p className="text-muted-foreground text-sm">
                {getPlanBySlug(planSlug)?.tagline ?? ''}
              </p>
            </div>
            <Button onClick={() => setModalOpen(true)} className="gap-2">
              <Settings className="h-4 w-4" />
              Change plan
            </Button>
          </div>

          <div className="grid gap-4 border-t pt-4 sm:grid-cols-3">
            <DetailItem
              label="Billing cycle"
              value={formatBillingCycle(subscription.billingCycle)}
            />
            <DetailItem
              label="Started"
              value={formatDate(subscription.startedAt)}
            />
            <DetailItem
              label="Renews"
              value={
                subscription.currentPeriodEnd
                  ? formatDate(subscription.currentPeriodEnd)
                  : 'No expiry'
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Usage card */}
      <Card>
        <CardContent className="space-y-5 p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold">Usage this period</h2>
              <p className="text-muted-foreground text-xs">
                {formatDate(view.periodStartIso)} → {formatDate(periodEnd.toISOString())}
              </p>
            </div>
            <div className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
              <Calendar className="h-3.5 w-3.5" />
              {resetDays === 0
                ? 'Resets today'
                : resetDays === 1
                  ? 'Resets in 1 day'
                  : `Resets in ${resetDays} days`}
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <UsageRow
              label="Submissions this month"
              used={usage.submissionsCount}
              cap={caps.submissionsPerMonth}
            />
            <UsageRow
              label="Source-code reviews this month"
              used={usage.sourceReviewsCount}
              cap={sourceReviewMonthlyCap(caps)}
            />
            <UsageRow
              label="Manual pentests YTD"
              used={usage.manualPentestsCountYtd}
              cap={caps.manualPentestsPerYear}
            />
            <MobileUsageRow
              usedBytes={usage.mobileUploadBytesUsed}
              capMb={caps.mobileUploadMaxMb}
            />
          </div>
        </CardContent>
      </Card>

      {/* Plan limits summary (read-only, helps users understand caps) */}
      <Card>
        <CardContent className="space-y-3 p-6">
          <h2 className="text-base font-semibold">Your plan includes</h2>
          <ul className="grid gap-1.5 text-sm md:grid-cols-2">
            <CapLine
              label="Registered assets"
              value={formatCap(caps.registeredAssetsMax)}
            />
            <CapLine label="Seats" value={formatCap(caps.seatsMax)} />
            <CapLine
              label="Report retention"
              value={`${caps.retentionDays} days`}
            />
            <CapLine
              label="Re-tests per request"
              value={
                caps.retestsPerRequest === null
                  ? 'Unlimited'
                  : caps.retestsPerRequest === 0
                    ? 'Not included'
                    : String(caps.retestsPerRequest)
              }
            />
            <CapLine
              label="Compliance reports"
              value={caps.complianceReportEnabled ? 'Included' : 'Not included'}
            />
            <CapLine label="SSO / SAML" value={caps.ssoEnabled ? 'Included' : 'Not included'} />
            <CapLine
              label="Red-team simulations"
              value={caps.redTeamEnabled ? 'Included' : 'Not included'}
            />
            <CapLine
              label="Audit-log access"
              value={caps.auditLogAccess ? 'Included' : 'Not included'}
            />
          </ul>
        </CardContent>
      </Card>

      <ChangePlanModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        currentPlanId={planSlug}
        currentBillingCycle={subscription.billingCycle}
      />
    </div>
  );
}

function buildView(data: MeSubscriptionResponse) {
  return {
    periodStartIso: data.usage.periodStart,
  };
}

/**
 * Source-review monthly cap is encoded as a per-type submission cap on
 * `perTypeSubmissionsPerMonth['source_code_review']`. If unset, fall back
 * to `submissionsPerMonth` (i.e. shares the global pool).
 */
function sourceReviewMonthlyCap(caps: PlanCaps): number {
  const perType = caps.perTypeSubmissionsPerMonth as
    | Record<string, number | undefined>
    | null;
  const v = perType?.source_code_review;
  if (typeof v === 'number') return v;
  return caps.submissionsPerMonth;
}

function formatCap(n: number): string {
  if (n === -1) return 'Unlimited';
  if (n === 0) return 'Not included';
  return String(n);
}

function PageHeader() {
  return (
    <div className="flex flex-col gap-1">
      <Link
        href="/dashboard"
        className="text-muted-foreground hover:text-foreground inline-flex w-fit items-center gap-1 text-xs"
      >
        <ArrowLeft className="h-3 w-3" />
        Back to dashboard
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Billing &amp; plan</h1>
      <p className="text-muted-foreground text-sm">
        See your current plan, monthly usage, and request an upgrade or downgrade.
      </p>
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-0.5">
      <div className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
        {label}
      </div>
      <div className="text-sm font-medium">{value}</div>
    </div>
  );
}

function CapLine({ label, value }: { label: string; value: string }) {
  return (
    <li className="flex items-center justify-between gap-3 border-b border-dashed py-1.5 last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </li>
  );
}

function PendingPcrBanner({
  targetPlanName,
  cycle,
  requestedAt,
}: {
  targetPlanName: string;
  cycle: BillingCycle;
  requestedAt: string;
}) {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
    >
      <Clock
        className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-700 dark:text-amber-300"
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <p className="font-medium">
          You&apos;ve requested {targetPlanName} ({formatBillingCycle(cycle)}).
        </p>
        <p className="mt-0.5 text-xs text-amber-800/80 dark:text-amber-200/80">
          We&apos;ll review and update your plan shortly · requested {formatDate(requestedAt)}.
        </p>
      </div>
      {/* No public cancel-PCR endpoint exists yet (verified in
          apps/api/src/modules/plans/me-subscription.controller.ts).
          Submitting a new request supersedes the pending one server-side. */}
      <Badge variant="outline" className="hidden sm:inline-flex">
        Pending review
      </Badge>
    </div>
  );
}
