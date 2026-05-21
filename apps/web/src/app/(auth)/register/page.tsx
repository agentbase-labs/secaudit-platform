'use client';

import { Suspense, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  RegisterSchema,
  type RegisterInput,
  type PlanSlug,
  type BillingCycle,
} from '@cs-platform/shared';
import { registerRequest } from '@/lib/auth';
import { useSession } from '@/lib/session-context';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { en } from '@/i18n/en';
import { PlanPicker } from '@/components/plans/plan-picker';
import { PlanSummaryBanner } from '@/components/plans/plan-summary-banner';
import { getPlanBySlug, PLANS } from '@/lib/plans';

type Step = 1 | 2;

const VALID_SLUGS: PlanSlug[] = ['free', 'starter', 'pro', 'business', 'enterprise'];
const CONTACT_SALES_HREF = '/contact?topic=enterprise';

function parsePlan(raw: string | null): PlanSlug | undefined {
  if (!raw) return undefined;
  return (VALID_SLUGS as string[]).includes(raw) ? (raw as PlanSlug) : undefined;
}

function parseCycle(raw: string | null): BillingCycle {
  return raw === 'annual' ? 'annual' : 'monthly';
}

function parseStep(raw: string | null, hasPlan: boolean): Step {
  if (raw === '2') return 2;
  if (raw === '1') return 1;
  // No explicit step: stay on the picker even if a plan is preselected.
  return hasPlan ? 1 : 1;
}

function buildUrl(
  pathname: string,
  next: { plan?: PlanSlug; cycle: BillingCycle; step: Step },
): string {
  const sp = new URLSearchParams();
  if (next.plan) sp.set('plan', next.plan);
  sp.set('cycle', next.cycle);
  sp.set('step', String(next.step));
  return `${pathname}?${sp.toString()}`;
}

function RegisterFlow() {
  const router = useRouter();
  const pathname = usePathname() || '/register';
  const params = useSearchParams();
  const { setUser } = useSession();

  const planSlug = parsePlan(params.get('plan'));
  const billingCycle = parseCycle(params.get('cycle'));
  const step = parseStep(params.get('step'), Boolean(planSlug));
  const plan = useMemo(() => getPlanBySlug(planSlug), [planSlug]);

  const updateUrl = useCallback(
    (patch: Partial<{ plan: PlanSlug; cycle: BillingCycle; step: Step }>) => {
      const next = {
        plan: patch.plan !== undefined ? patch.plan : planSlug,
        cycle: patch.cycle ?? billingCycle,
        step: patch.step ?? step,
      };
      router.replace(buildUrl(pathname, next), { scroll: false });
    },
    [router, pathname, planSlug, billingCycle, step],
  );

  // ---------- Step 1: plan picker ----------
  const handleSelectPlan = useCallback(
    (slug: PlanSlug) => {
      const target = PLANS.find((p) => p.slug === slug);
      if (target?.ctaKind === 'contact-sales') {
        // Enterprise: peel off to sales contact flow.
        router.push(CONTACT_SALES_HREF);
        return;
      }
      // Anything else: lock the choice + advance to the account form.
      updateUrl({ plan: slug, step: 2 });
    },
    [router, updateUrl],
  );

  const handleCycleChange = useCallback(
    (c: BillingCycle) => updateUrl({ cycle: c }),
    [updateUrl],
  );

  // ---------- Step 2: account form ----------
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(RegisterSchema),
    // Seed planId/billingCycle so they go through validation + payload.
    defaultValues: {
      planId: planSlug,
      billingCycle,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      // Use the URL-driven plan as source of truth (the picker writes
      // here on Continue) — falls back to whatever the form had seeded.
      const effectivePlan: PlanSlug | undefined = planSlug ?? values.planId;
      const effectiveCycle: BillingCycle = billingCycle ?? values.billingCycle ?? 'monthly';

      const res = await registerRequest({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        companyName: values.companyName || undefined,
        planId: effectivePlan,
        billingCycle: effectiveCycle,
      });

      const isPaid = effectivePlan && effectivePlan !== 'free';
      const planName = effectivePlan ? getPlanBySlug(effectivePlan)?.name ?? 'your plan' : null;

      // When email verification is disabled server-side, /auth/register
      // auto-logs the user in. Wire up session + redirect.
      if (res.accessToken && res.user) {
        setUser(res.user);
        if (isPaid && planName) {
          toast.success(`Welcome! Your upgrade to ${planName} is pending review.`);
        } else {
          toast.success(`Welcome, ${res.user.fullName}`);
        }
        const target = res.user.role === 'admin' ? '/admin' : '/dashboard';
        router.replace(target);
        return;
      }

      // Otherwise the backend still requires email verification.
      if (isPaid && planName) {
        toast.success(
          `Check your email to verify your account. Your ${planName} upgrade will be reviewed once you sign in.`,
        );
      } else {
        toast.success('Check your email to verify your account.');
      }
      router.push('/login');
    } catch (e) {
      toast.error((e as Error).message);
    }
  });

  if (step === 1 || !plan) {
    // Picker needs more horizontal room than the auth layout's max-w-md.
    // Break out symmetrically + scope the wider grid to ≥md viewports.
    return (
      <div className="md:-mx-[max(0px,calc((min(72rem,100vw)-28rem)/2))] xl:-mx-[max(0px,calc((min(80rem,100vw)-28rem)/2))]">
        <PlanPicker
          billingCycle={billingCycle}
          onCycleChange={handleCycleChange}
          selectedPlan={planSlug}
          onSelectPlan={handleSelectPlan}
        />
      </div>
    );
  }

  // Step 2: account form, with plan summary at the top.
  return (
    <div className="space-y-4">
      <PlanSummaryBanner
        plan={plan}
        billingCycle={billingCycle}
        onChangePlan={() => updateUrl({ step: 1 })}
      />
      <Card>
        <CardHeader>
          <CardTitle>{en.auth.registerTitle}</CardTitle>
          <CardDescription>Start testing in minutes</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <Label htmlFor="fullName">{en.common.fullName}</Label>
              <Input id="fullName" {...register('fullName')} />
              {errors.fullName && (
                <p className="text-destructive text-sm">{errors.fullName.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="email">{en.common.email}</Label>
              <Input id="email" type="email" {...register('email')} />
              {errors.email && (
                <p className="text-destructive text-sm">{errors.email.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="companyName">
                {en.common.companyName} (optional)
              </Label>
              <Input id="companyName" {...register('companyName')} />
            </div>
            <div>
              <Label htmlFor="password">{en.common.password}</Label>
              <Input id="password" type="password" {...register('password')} />
              {errors.password && (
                <p className="text-destructive text-sm">{errors.password.message}</p>
              )}
              <p className="text-muted-foreground mt-1 text-xs">
                12+ characters, upper + lower + digit + symbol.
              </p>
            </div>
            {/* Hidden inputs aren't strictly needed (we read planId/cycle
                from the URL on submit) but they keep the form payload
                correct if a future caller uses the raw form values. */}
            <input type="hidden" {...register('planId')} value={planSlug ?? ''} readOnly />
            <input
              type="hidden"
              {...register('billingCycle')}
              value={billingCycle}
              readOnly
            />
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Creating…' : 'Create account'}
            </Button>
            <p className="text-center text-sm">
              Already have an account?{' '}
              <Link href="/login" className="underline">
                Sign in
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <Card>
          <CardHeader>
            <CardTitle>{en.auth.registerTitle}</CardTitle>
            <CardDescription>Start testing in minutes</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-sm">Loading…</p>
          </CardContent>
        </Card>
      }
    >
      <RegisterFlow />
    </Suspense>
  );
}
