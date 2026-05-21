'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  approvePlanChangeRequest,
  listPlanChangeRequests,
  rejectPlanChangeRequest,
  type ListPlanChangeRequestsParams,
} from '../api/admin-plans';

const ROOT_KEY = ['admin-plan-change-requests'] as const;

export function planChangeRequestsKey(params: ListPlanChangeRequestsParams) {
  return [...ROOT_KEY, params] as const;
}

export function usePlanChangeRequests(params: ListPlanChangeRequestsParams) {
  return useQuery({
    queryKey: planChangeRequestsKey(params),
    queryFn: () => listPlanChangeRequests(params),
  });
}

export function useApprovePlanChangeRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, notes }: { id: string; notes?: string }) =>
      approvePlanChangeRequest(id, notes),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ROOT_KEY });
    },
  });
}

export function useRejectPlanChangeRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, notes }: { id: string; notes: string }) =>
      rejectPlanChangeRequest(id, notes),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ROOT_KEY });
    },
  });
}
