/**
 * User-facing subscription API client.
 *
 * Backend endpoints (see `design/plans/03-plan-engineering.md` §6.3):
 *   GET  /me/subscription                  → MeSubscriptionResponse
 *   POST /me/subscription/change           → creates a PlanChangeRequest (PCR)
 *
 * The change endpoint is rate-limited to 5/hr/user. There is no user-facing
 * "list my PCRs" or "cancel my PCR" endpoint in MVP — the active pending
 * PCR (if any) is embedded in `MeSubscriptionResponse.subscription.pendingChangeRequest`.
 */

import { apiFetch } from '../api-client';
import type {
  BillingCycle,
  MeSubscriptionResponse,
  PlanSlug,
} from '@cs-platform/shared';

export function getMeSubscription(): Promise<MeSubscriptionResponse> {
  return apiFetch<MeSubscriptionResponse>('/me/subscription');
}

export interface ChangePlanInput {
  toPlanId: PlanSlug;
  billingCycle: BillingCycle;
}

export interface ChangePlanResult {
  id: string;
  fromPlanId: PlanSlug;
  toPlanId: PlanSlug;
  billingCycle: BillingCycle;
  status: string;
  createdAt: string;
}

export function requestPlanChange(input: ChangePlanInput): Promise<ChangePlanResult> {
  return apiFetch<ChangePlanResult>('/me/subscription/change', {
    method: 'POST',
    body: input,
  });
}
