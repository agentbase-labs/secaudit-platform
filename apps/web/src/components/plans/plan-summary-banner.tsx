'use client';

import { ArrowLeft, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { priceForCycle, type PublicPlan } from '@/lib/plans';
import type { BillingCycle } from '@cs-platform/shared';

interface Props {
  plan: PublicPlan;
  billingCycle: BillingCycle;
  onChangePlan: () => void;
  className?: string;
}

function formatUsd(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n);
}

/**
 * Step 2 banner: shows the plan + cycle the user picked, with a
 * "Change plan" link that walks them back to step 1. For paid (non-
 * Enterprise) tiers, we surface the manual-review notice up front so
 * there are no surprises at submit.
 */
export function PlanSummaryBanner({
  plan,
  billingCycle,
  onChangePlan,
  className,
}: Props) {
  const { amountUsd, perMonthEquivalentUsd } = priceForCycle(plan, billingCycle);
  const showApprovalNote = plan.ctaKind === 'paid';

  let priceLabel: string;
  if (amountUsd === null) {
    priceLabel = 'Custom pricing';
  } else if (amountUsd === 0) {
    priceLabel = 'Free';
  } else if (billingCycle === 'monthly') {
    priceLabel = `${formatUsd(amountUsd)}/mo`;
  } else {
    priceLabel =
      perMonthEquivalentUsd !== null
        ? `${formatUsd(perMonthEquivalentUsd)}/mo · ${formatUsd(amountUsd)} billed yearly`
        : `${formatUsd(amountUsd)} / yr`;
  }

  return (
    <div
      className={cn(
        'rounded-lg border bg-muted/40 p-4',
        plan.popular && 'border-primary/40',
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-muted-foreground text-xs uppercase tracking-wide">
            Signing up for
          </div>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-base font-semibold">{plan.name}</span>
            <span className="text-muted-foreground text-sm">·</span>
            <span className="text-sm">{priceLabel}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onChangePlan}
          className="text-primary inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Change plan
        </button>
      </div>

      {showApprovalNote && (
        <div className="mt-3 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-snug text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertCircle
            className="mt-0.5 h-3.5 w-3.5 flex-shrink-0"
            aria-hidden="true"
          />
          <span>
            Your upgrade will be reviewed by our team — you&apos;ll start on
            Free until we approve it (usually within 1 business day).
          </span>
        </div>
      )}
    </div>
  );
}
