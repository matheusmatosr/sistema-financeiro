import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Rule } from '../lib/types';

export function useRules() {
  return useQuery({
    queryKey: ['rules'],
    queryFn: async () => (await api.get<Rule[]>('/rules')).data,
  });
}

export function useDeleteRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/rules/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['rules'] }),
  });
}
