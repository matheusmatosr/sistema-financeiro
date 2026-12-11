import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Dashboard } from '../lib/types';

export function useDashboard(month: string) {
  return useQuery({
    queryKey: ['dashboard', month],
    queryFn: async () => (await api.get<Dashboard>('/dashboard', { params: { month } })).data,
    placeholderData: keepPreviousData,
  });
}
