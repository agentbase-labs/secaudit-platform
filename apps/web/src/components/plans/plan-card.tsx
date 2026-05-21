'use client';

import { Check, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { priceForCycle, type PublicPlan } from '@/lib/plans';
import type { BillingCycle } from '@cs-platform/shared';

interface Props {
  plan: PublicPlan;
  selected?: boolean;
  billingCycle: BillingCycle;
  onSelect: (slug: PublicPlan['slug']) => void;
}

function formatUsd(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n);
}

export function PlanCard({ plan, selected, billingCycle, onSelect }: Props) {
  const { amountUsd, perMonthEquivalentUsd } = priceForCycle(plan, billingCycle);
  const isEnterprise = plan.ctaKind === 'contact-sales';
  const isFree = plan.ctaKind === 'free';
  const cta = isFree
    ? 'Get started free'
    : isEnterprise
      ? 'Contact sales'
      : `Continue with ${plan.name}`;

  const ctaVariant = isEnterprise ? 'outline' : 'default';

  return (
    <div className="relative flex h-full flex-col">
      {plan.popular && (
        <div className="absolute -top-3 left-1/2 z-10 -translate-x-1/2">
          <span className="inline-flex items-center rounded-full bg-primary px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary-foreground shadow">
            Most popular
          </span>
        </div>
      )}
      <Card
        className={cn(
          'flex h-full flex-col transition-all',
          plan.popular && 'border-primary/50 ring-2 ring-primary/30',
          selected && 'border-primary ring-2 ring-primary',
        )}
      >
        <CardContent className="flex flex-1 flex-col gap-5 p-6">
          {/* Header: name + tagline */}
          <div>
            <h3 className="text-lg font-semibold leading-tight">{plan.name}</h3>
            <p className="text-muted-foreground mt-1 text-sm">{plan.tagline}</p>
          </div>

          {/* Price block */}
          <div className="min-h-[64px]">
            {amountUsd === null ? (
              <div>
                <div className="text-3xl font-bold tracking-tight">Custom</div>
                <div className="text-muted-foreground mt-1 text-xs">
                  Tailored to your scope
                </div>
              </div>
            ) : amountUsd === 0 ? (
              <div>
                <div className="text-3xl font-bold tracking-tight">$0</div>
                <div className="text-muted-foreground mt-1 text-xs">Forever free</div>
              </div>
            ) : billingCycle === 'monthly' ? (
              <div>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold tracking-tight">
                    {formatUsd(amountUsd)}
                  </span>
                  <span className="text-muted-foreground text-sm">/mo</span>
                </div>
                <div className="text-muted-foreground mt-1 text-xs">
                  Billed monthly
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold tracking-tight">
                    {perMonthEquivalentUsd !== null
                      ? formatUsd(perMonthEquivalentUsd)
                      : '—'}
                  </span>
                  <span className="text-muted-foreground text-sm">/mo</span>
                </div>
                <div className="text-muted-foreground mt-1 text-xs">
                  {formatUsd(amountUsd)} billed yearly
                </div>
              </div>
            )}
          </div>

          {/* Features */}
          <ul className="flex-1 space-y-2">
            {plan.highlightFeatures.map((feature) => (
              <li
                key={feature}
                className="flex items-start gap-2 text-sm leading-snug"
              >
                <Check
                  className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{feature}</span>
              </li>
            ))}
          </ul>

          {/* Approval warning chip for paid (non-Enterprise) tiers */}
          {plan.ctaKind === 'paid' && (
            <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-snug text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 flex-shrink-0"
                aria-hidden="true"
              />
              <span>
                Reviewed by our team — you start on Free until approved.
              </span>
            </div>
          )}

          {/* CTA */}
          <Button
            type="button"
            variant={ctaVariant}
            className="w-full"
            onClick={() => onSelect(plan.slug)}
          >
            {cta}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
