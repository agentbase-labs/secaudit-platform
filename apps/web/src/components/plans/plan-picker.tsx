'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { BillingCycle, PlanSlug } from '@cs-platform/shared';
import { PLANS } from '@/lib/plans';
import { PlanCard } from './plan-card';
import { BillingCycleToggle } from './billing-cycle-toggle';

interface Props {
  billingCycle: BillingCycle;
  onCycleChange: (cycle: BillingCycle) => void;
  selectedPlan?: PlanSlug;
  onSelectPlan: (slug: PlanSlug) => void;
}

/**
 * Step 1 of the registration flow: pick a plan.
 *
 * Layout: 1 col mobile / 3 col tablet / 5 col desktop. The billing-cycle
 * toggle stays sticky on mobile so users can flip it without scrolling
 * back up.
 */
export function PlanPicker({
  billingCycle,
  onCycleChange,
  selectedPlan,
  onSelectPlan,
}: Props) {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Choose your plan
        </h1>
        <p className="text-muted-foreground mt-2 text-sm sm:text-base">
          Start free or pick a plan that fits your security program. You can
          change this any time.
        </p>
      </div>

      {/* Sticky-on-mobile cycle toggle. md+ uses normal flow. */}
      <div className="sticky top-0 z-20 -mx-4 flex justify-center border-b bg-background/95 px-4 py-3 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:py-0 md:backdrop-blur-none">
        <BillingCycleToggle value={billingCycle} onChange={onCycleChange} />
      </div>

      <div className="grid grid-cols-1 gap-5 pt-3 md:grid-cols-3 md:pt-6 xl:grid-cols-5">
        {PLANS.map((plan) => (
          <PlanCard
            key={plan.slug}
            plan={plan}
            selected={selectedPlan === plan.slug}
            billingCycle={billingCycle}
            onSelect={onSelectPlan}
          />
        ))}
      </div>

      <p className="text-muted-foreground text-center text-sm">
        Not sure?{' '}
        <button
          type="button"
          onClick={() => onSelectPlan('free')}
          className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
        >
          Start with Free, upgrade anytime
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </p>

      <p className="text-muted-foreground text-center text-sm">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
