import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { AdminSummary, AdminUser, UserStatus } from '../lib/types';

export type AdminAction = 'approve' | 'reject' | 'revoke';

export function useAdminUsers(status?: UserStatus) {
  return useQuery({
    queryKey: ['admin', 'users', status ?? 'ALL'],
    queryFn: async () => (await api.get<AdminUser[]>('/admin/users', { params: status ? { status } : {} })).data,
  });
}

export function useAdminSummary(enabled = true) {
  return useQuery({
    queryKey: ['admin', 'summary'],
    queryFn: async () => (await api.get<AdminSummary>('/admin/users/summary')).data,
    enabled,
    refetchInterval: 60_000,
  });
}

export function useAdminAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, action }: { id: number; action: AdminAction }) =>
      (await api.post<AdminUser>(`/admin/users/${id}/${action}`)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  });
}
