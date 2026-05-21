'use client';

import { cn } from '@/lib/utils';
import { ANNUAL_DISCOUNT_PCT } from '@/lib/plans';
import type { BillingCycle } from '@cs-platform/shared';

interface Props {
  value: BillingCycle;
  onChange: (cycle: BillingCycle) => void;
  className?: string;
}

/**
 * Pill-style Monthly / Annual toggle with a "Save 15%" chip on the
 * Annual side. Sticky at top of the picker grid on mobile.
 */
export function BillingCycleToggle({ value, onChange, className }: Props) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1 rounded-full border bg-background p-1 text-sm shadow-sm',
        className,
      )}
      role="tablist"
      aria-label="Billing cycle"
    >
      <button
        type="button"
        role="tab"
        aria-selected={value === 'monthly'}
        onClick={() => onChange('monthly')}
        className={cn(
          'rounded-full px-4 py-1.5 font-medium transition-colors',
          value === 'monthly'
            ? 'bg-primary text-primary-foreground shadow'
            : 'text-muted-foreground hover:text-foreground',
        )}
      >
        Monthly
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={value === 'annual'}
        onClick={() => onChange('annual')}
        className={cn(
          'flex items-center gap-2 rounded-full px-4 py-1.5 font-medium transition-colors',
          value === 'annual'
            ? 'bg-primary text-primary-foreground shadow'
            : 'text-muted-foreground hover:text-foreground',
        )}
      >
        Annual
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
            value === 'annual'
              ? 'bg-primary-foreground/20 text-primary-foreground'
              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
          )}
        >
          Save {ANNUAL_DISCOUNT_PCT}%
        </span>
      </button>
    </div>
  );
}
