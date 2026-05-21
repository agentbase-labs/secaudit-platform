import type { PlanSlug } from '@cs-platform/shared';

/**
 * Public-facing plan metadata used by the registration plan picker and
 * the marketing pricing page. Numbers and copy are sourced from
 * `design/plans/02-secaudit-plans.md` (locked v1).
 *
 * TODO: Replace with `useQuery(['public-plans'], () => api.get('/public/plans'))`
 * once backend ships endpoint (per design/plans/03-plan-engineering.md).
 */
export interface PublicPlan {
  slug: PlanSlug;
  name: string;
  tagline: string;
  /** USD per month, billed monthly. `null` for Enterprise (contact sales). */
  monthlyPriceUsd: number | null;
  /** USD per year, billed annually (15% off vs. monthly). `null` for Enterprise. */
  annualPriceUsd: number | null;
  /** "Most popular" badge on the picker. */
  popular: boolean;
  /** Final CTA on the picker — Enterprise differs from the rest. */
  ctaKind: 'free' | 'paid' | 'contact-sales';
  /** 4–5 short scannable bullets. */
  highlightFeatures: string[];
}

export const PLANS: PublicPlan[] = [
  {
    slug: 'free',
    name: 'Free',
    tagline: 'Try it, secure 1 thing',
    monthlyPriceUsd: 0,
    annualPriceUsd: 0,
    popular: false,
    ctaKind: 'free',
    highlightFeatures: [
      '1 submission / month',
      '1 registered asset',
      'Vulnerability scan only',
      '30-day report retention',
      'Community support',
    ],
  },
  {
    slug: 'starter',
    name: 'Starter',
    tagline: 'One asset, fully covered',
    monthlyPriceUsd: 49,
    annualPriceUsd: 499,
    popular: false,
    ctaKind: 'paid',
    highlightFeatures: [
      '3 submissions / month',
      '2 registered assets',
      'Vuln scan + API testing',
      '90-day retention, 1 re-test',
      'Email support (72h)',
    ],
  },
  {
    slug: 'pro',
    name: 'Pro',
    tagline: 'Growing security program',
    monthlyPriceUsd: 179,
    annualPriceUsd: 1799,
    popular: true,
    ctaKind: 'paid',
    highlightFeatures: [
      '10 submissions / month',
      '8 assets, all asset types',
      'Adds source-code review',
      'Compliance-ready reports (SOC2 / ISO / HIPAA)',
      '5 seats · email support (24h)',
    ],
  },
  {
    slug: 'business',
    name: 'Business',
    tagline: 'Multi-asset + manual pentest',
    monthlyPriceUsd: 599,
    annualPriceUsd: 5999,
    popular: false,
    ctaKind: 'paid',
    highlightFeatures: [
      '30 submissions / month',
      '25 assets, mobile up to 500 MB',
      '1 manual pentest / yr included',
      'Auditor-grade pentest deliverable',
      '15 seats · priority email + chat',
    ],
  },
  {
    slug: 'enterprise',
    name: 'Enterprise',
    tagline: 'Custom scope, dedicated team',
    monthlyPriceUsd: null,
    annualPriceUsd: null,
    popular: false,
    ctaKind: 'contact-sales',
    highlightFeatures: [
      'Unlimited assets, custom volumes',
      'Adds red-team simulations',
      'SSO / SAML, 7-year retention',
      'Dedicated CSM, 1-business-day SLA',
      'Custom legal terms + multi-team workspaces',
    ],
  },
];

export function getPlanBySlug(slug: PlanSlug | string | null | undefined): PublicPlan | undefined {
  if (!slug) return undefined;
  return PLANS.find((p) => p.slug === slug);
}

/** Per-cycle savings annotation for the toggle (informational only). */
export const ANNUAL_DISCOUNT_PCT = 15;

/**
 * USD price for a plan + cycle. Enterprise returns `null`. Used by the
 * plan card to render either "$X/mo" or "Custom" in one place.
 */
export function priceForCycle(
  plan: PublicPlan,
  cycle: 'monthly' | 'annual',
): { amountUsd: number | null; perMonthEquivalentUsd: number | null } {
  if (plan.monthlyPriceUsd === null || plan.annualPriceUsd === null) {
    return { amountUsd: null, perMonthEquivalentUsd: null };
  }
  if (cycle === 'monthly') {
    return {
      amountUsd: plan.monthlyPriceUsd,
      perMonthEquivalentUsd: plan.monthlyPriceUsd,
    };
  }
  return {
    amountUsd: plan.annualPriceUsd,
    perMonthEquivalentUsd: Math.floor(plan.annualPriceUsd / 12),
  };
}
