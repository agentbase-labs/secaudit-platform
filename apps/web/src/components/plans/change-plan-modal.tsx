'use client';

import { useEffect, useState } from 'react';
import { X, Check, AlertCircle, Loader2 } from 'lucide-react';
import type { BillingCycle, PlanSlug } from '@cs-platform/shared';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { PLANS, priceForCycle, type PublicPlan } from '@/lib/plans';
import { BillingCycleToggle } from './billing-cycle-toggle';
import { useRequestPlanChange } from '@/lib/hooks/use-me-subscription';

interface Props {
  open: boolean;
  onClose: () => void;
  currentPlanId: PlanSlug;
  currentBillingCycle: BillingCycle | null;
}

type Phase = 'pick' | 'confirm' | 'success';

function formatUsd(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n);
}

interface ApiLikeError {
  status?: number;
  code?: string;
  message?: string;
}

function readApiError(err: unknown): ApiLikeError {
  if (err && typeof err === 'object') {
    const e = err as Record<string, unknown>;
    return {
      status: typeof e.status === 'number' ? e.status : undefined,
      code: typeof e.code === 'string' ? e.code : undefined,
      message: typeof e.message === 'string' ? e.message : undefined,
    };
  }
  return {};
}

/**
 * Compact upgrade/downgrade modal for the billing page. Reuses the same
 * billing-cycle toggle as the registration picker, but renders a vertical
 * scrollable list of plans so it fits inside a dialog on every viewport.
 *
 * The backend `POST /me/subscription/change` DTO does NOT accept a notes
 * field today, so we collect notes in the UI but only forward `toPlanId`
 * + `billingCycle`. If the API gains a `notes` field later, wire it in
 * here without touching the page.
 */
export function ChangePlanModal({
  open,
  onClose,
  currentPlanId,
  currentBillingCycle,
}: Props) {
  const [phase, setPhase] = useState<Phase>('pick');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    currentBillingCycle ?? 'monthly',
  );
  const [selectedSlug, setSelectedSlug] = useState<PlanSlug | null>(null);
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { mutateAsync, isPending } = useRequestPlanChange();

  // Reset state every time the modal is opened.
  useEffect(() => {
    if (open) {
      setPhase('pick');
      setBillingCycle(currentBillingCycle ?? 'monthly');
      setSelectedSlug(null);
      setNotes('');
      setErrorMessage(null);
    }
  }, [open, currentBillingCycle]);

  // Lock background scroll while open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Close on ESC.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const selectedPlan = selectedSlug
    ? PLANS.find((p) => p.slug === selectedSlug)
    : null;

  const isSameAsCurrent =
    selectedSlug === currentPlanId &&
    (selectedPlan?.ctaKind === 'free' || billingCycle === currentBillingCycle);

  async function onSubmit() {
    if (!selectedSlug || !selectedPlan) return;
    setErrorMessage(null);
    try {
      await mutateAsync({
        toPlanId: selectedSlug,
        billingCycle:
          selectedPlan.ctaKind === 'free' ? 'monthly' : billingCycle,
      });
      setPhase('success');
    } catch (err) {
      const e = readApiError(err);
      if (e.status === 429) {
        setErrorMessage(
          "You've submitted too many plan change requests recently. Please try again in an hour.",
        );
      } else if (e.status === 409 || e.code === 'already_on_plan') {
        setErrorMessage(`You're already on the ${selectedPlan.name} plan.`);
      } else if (e.status === 400) {
        setErrorMessage(e.message ?? 'That plan change is not allowed.');
      } else {
        setErrorMessage(
          e.message ??
            'Something went wrong submitting your request. Please try again.',
        );
      }
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-plan-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-xl border bg-background shadow-xl sm:rounded-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b px-6 py-4">
          <div>
            <h2 id="change-plan-title" className="text-lg font-semibold tracking-tight">
              {phase === 'success' ? 'Request submitted' : 'Change your plan'}
            </h2>
            <p className="text-muted-foreground mt-0.5 text-sm">
              {phase === 'success'
                ? 'Our team will review your request shortly.'
                : phase === 'confirm' && selectedPlan
                  ? `Confirm switching to ${selectedPlan.name}`
                  : 'Pick a new plan. Our team reviews requests within 1 business day.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="-m-2 rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {phase === 'pick' && (
            <div className="space-y-4">
              <div className="flex justify-center">
                <BillingCycleToggle
                  value={billingCycle}
                  onChange={setBillingCycle}
                />
              </div>
              <ul className="space-y-2">
                {PLANS.map((plan) => (
                  <PlanRow
                    key={plan.slug}
                    plan={plan}
                    billingCycle={billingCycle}
                    selected={selectedSlug === plan.slug}
                    isCurrent={
                      plan.slug === currentPlanId &&
                      (plan.ctaKind === 'free' ||
                        billingCycle === currentBillingCycle)
                    }
                    onSelect={() => setSelectedSlug(plan.slug)}
                  />
                ))}
              </ul>
            </div>
          )}

          {phase === 'confirm' && selectedPlan && (
            <div className="space-y-5">
              <div className="rounded-lg border bg-muted/40 p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <div className="text-sm text-muted-foreground">New plan</div>
                    <div className="text-lg font-semibold">{selectedPlan.name}</div>
                  </div>
                  <PriceLabel plan={selectedPlan} cycle={billingCycle} />
                </div>
                {selectedPlan.ctaKind === 'paid' && (
                  <div className="mt-3 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-snug text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
                    <span>
                      Reviewed by our team — your current plan stays active until approved.
                    </span>
                  </div>
                )}
                {selectedPlan.ctaKind === 'contact-sales' && (
                  <div className="mt-3 flex items-start gap-2 rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-xs leading-snug text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
                    <span>
                      Enterprise plans are scoped with our sales team. We&apos;ll reach out within 1 business day to discuss requirements.
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="pcr-notes"
                  className="block text-sm font-medium"
                >
                  Anything we should know?{' '}
                  <span className="text-muted-foreground font-normal">
                    (optional)
                  </span>
                </label>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  Context for our team — team size, deadline, scope, etc.
                </p>
                <textarea
                  id="pcr-notes"
                  rows={3}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-2 w-full rounded-md border bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="e.g. We're prepping for SOC2 audit in Q3 and need source-code review."
                />
                <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                  <span>
                    Notes are not yet forwarded automatically — we capture them here for upcoming releases.
                  </span>
                  <span>{notes.length} / 500</span>
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>
          )}

          {phase === 'success' && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                <Check className="h-6 w-6" />
              </div>
              <div>
                <p className="text-base font-medium">Request submitted.</p>
                <p className="text-muted-foreground mt-1 text-sm">
                  We&apos;ll get back to you within 1 business day. Your current plan stays active in the meantime.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t bg-muted/30 px-6 py-3">
          {phase === 'pick' && (
            <>
              <Button variant="outline" onClick={onClose} disabled={isPending}>
                Cancel
              </Button>
              <Button
                disabled={!selectedSlug || isSameAsCurrent}
                onClick={() => {
                  setErrorMessage(null);
                  setPhase('confirm');
                }}
              >
                Continue
              </Button>
            </>
          )}
          {phase === 'confirm' && (
            <>
              <Button
                variant="outline"
                onClick={() => setPhase('pick')}
                disabled={isPending}
              >
                Back
              </Button>
              <Button onClick={onSubmit} disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Submit request
              </Button>
            </>
          )}
          {phase === 'success' && (
            <Button onClick={onClose}>Close</Button>
          )}
        </div>
      </div>
    </div>
  );
}

function PriceLabel({ plan, cycle }: { plan: PublicPlan; cycle: BillingCycle }) {
  const { amountUsd, perMonthEquivalentUsd } = priceForCycle(plan, cycle);
  if (amountUsd === null) {
    return <div className="text-right text-sm font-semibold">Custom</div>;
  }
  if (amountUsd === 0) {
    return <div className="text-right text-sm font-semibold">$0/mo</div>;
  }
  if (cycle === 'monthly') {
    return (
      <div className="text-right">
        <div className="text-base font-semibold">{formatUsd(amountUsd)}/mo</div>
        <div className="text-xs text-muted-foreground">Billed monthly</div>
      </div>
    );
  }
  return (
    <div className="text-right">
      <div className="text-base font-semibold">
        {perMonthEquivalentUsd !== null ? formatUsd(perMonthEquivalentUsd) : '—'}/mo
      </div>
      <div className="text-xs text-muted-foreground">
        {formatUsd(amountUsd)} billed yearly
      </div>
    </div>
  );
}

interface PlanRowProps {
  plan: PublicPlan;
  billingCycle: BillingCycle;
  selected: boolean;
  isCurrent: boolean;
  onSelect: () => void;
}

function PlanRow({ plan, billingCycle, selected, isCurrent, onSelect }: PlanRowProps) {
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        disabled={isCurrent}
        className={cn(
          'flex w-full items-center justify-between gap-4 rounded-lg border bg-background px-4 py-3 text-left transition-colors',
          'hover:border-primary/60 hover:bg-muted/40',
          'disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-border disabled:hover:bg-background',
          selected && 'border-primary ring-2 ring-primary',
          plan.popular && !selected && 'border-primary/40',
        )}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-medium">{plan.name}</span>
            {plan.popular && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                Popular
              </span>
            )}
            {isCurrent && (
              <span className="rounded-full border bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Current
              </span>
            )}
          </div>
          <div className="text-muted-foreground mt-0.5 truncate text-xs">
            {plan.tagline}
          </div>
        </div>
        <PriceLabel plan={plan} cycle={billingCycle} />
      </button>
    </li>
  );
}
