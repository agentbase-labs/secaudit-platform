'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../api-client';
import type {
  AdminAutoScanResponse,
  AutoScanFinding,
  ClientAutoScanSummary,
} from '@cs-platform/shared';

export function useAdminAutoScan(requestId: string | undefined) {
  return useQuery({
    queryKey: ['admin-auto-scan', requestId],
    queryFn: () =>
      apiFetch<AdminAutoScanResponse>(`/admin/requests/${requestId}/auto-scan`),
    enabled: Boolean(requestId),
    refetchInterval: (query) => {
      const data = query.state.data;
      // Poll every 10s while a scan is running
      if (data?.run?.status === 'running' || data?.run?.status === 'pending') return 10_000;
      return false;
    },
  });
}

export function useTriggerAutoScan(requestId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<{ runId: string }>(`/admin/requests/${requestId}/auto-scan`, {
        method: 'POST',
        body: {},
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-auto-scan', requestId] });
    },
  });
}

export function usePromoteFinding(requestId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (findingId: string) =>
      apiFetch<AutoScanFinding>(`/admin/auto-scan/findings/${findingId}/promote`, {
        method: 'PATCH',
        body: {},
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-auto-scan', requestId] });
    },
  });
}

export function useDismissFinding(requestId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { findingId: string; reason: string }) =>
      apiFetch<AutoScanFinding>(`/admin/auto-scan/findings/${input.findingId}/dismiss`, {
        method: 'PATCH',
        body: { reason: input.reason },
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-auto-scan', requestId] });
    },
  });
}

/** Client-facing redacted summary. */
export function useClientAutoScanSummary(requestId: string | undefined) {
  return useQuery({
    queryKey: ['auto-scan-summary', requestId],
    queryFn: () =>
      apiFetch<ClientAutoScanSummary>(`/requests/${requestId}/auto-scan-summary`),
    enabled: Boolean(requestId),
    // Poll while running to surface the "complete" state
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data?.status === 'running' || data?.status === 'pending') return 15_000;
      return false;
    },
  });
}
