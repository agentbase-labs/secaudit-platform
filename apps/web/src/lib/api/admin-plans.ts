/**
 * Admin API client for plan-change-request operations.
 *
 * Backend endpoints (see `design/plans/03-plan-engineering.md` §3.5–§3.7):
 *   GET  /admin/plan-change-requests?status=&page=&pageSize=
 *   POST /admin/plan-change-requests/:id/approve
 *   POST /admin/plan-change-requests/:id/reject  (body: { notes })
 */

import { apiFetch } from '../api-client';
import type {
  AdminPlanChangeRequest,
  ApprovePlanChangeRequestResponse,
  PaginatedResult,
  PlanChangeRequestStatus,
} from '@cs-platform/shared';

export interface ListPlanChangeRequestsParams {
  /** Defaults to "pending" on the page; pass "all" to drop the filter. */
  status?: PlanChangeRequestStatus | 'all';
  page?: number;
  pageSize?: number;
}

export function listPlanChangeRequests(
  params: ListPlanChangeRequestsParams = {},
): Promise<PaginatedResult<AdminPlanChangeRequest>> {
  const qs = new URLSearchParams();
  if (params.status && params.status !== 'all') qs.set('status', params.status);
  if (params.page) qs.set('page', String(params.page));
  if (params.pageSize) qs.set('pageSize', String(params.pageSize));
  const search = qs.toString();
  return apiFetch<PaginatedResult<AdminPlanChangeRequest>>(
    `/admin/plan-change-requests${search ? `?${search}` : ''}`,
  );
}

export function approvePlanChangeRequest(
  id: string,
  notes?: string,
): Promise<ApprovePlanChangeRequestResponse> {
  const trimmed = notes?.trim();
  const body = trimmed ? { notes: trimmed } : {};
  return apiFetch<ApprovePlanChangeRequestResponse>(
    `/admin/plan-change-requests/${id}/approve`,
    { method: 'POST', body },
  );
}

export function rejectPlanChangeRequest(
  id: string,
  notes: string,
): Promise<AdminPlanChangeRequest> {
  return apiFetch<AdminPlanChangeRequest>(
    `/admin/plan-change-requests/${id}/reject`,
    { method: 'POST', body: { notes } },
  );
}
