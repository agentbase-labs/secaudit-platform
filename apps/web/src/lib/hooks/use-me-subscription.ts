'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getMeSubscription,
  requestPlanChange,
  type ChangePlanInput,
} from '../api/me-subscription';

export const ME_SUBSCRIPTION_KEY = ['me-subscription'] as const;

export function useMeSubscription() {
  return useQuery({
    queryKey: ME_SUBSCRIPTION_KEY,
    queryFn: getMeSubscription,
  });
}

export function useRequestPlanChange() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ChangePlanInput) => requestPlanChange(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ME_SUBSCRIPTION_KEY });
      void qc.invalidateQueries({ queryKey: ['me'] });
    },
  });
}
