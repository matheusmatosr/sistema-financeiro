import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Page, Transaction, TransactionInput, TransactionType, UpdateCategoryResult } from '../lib/types';

export interface TransactionFilters {
  month: string;
  categoryId?: number;
  uncategorized?: boolean;
  type?: TransactionType;
  search?: string;
  page: number;
  size: number;
}

export function useTransactions(filters: TransactionFilters) {
  return useQuery({
    queryKey: ['transactions', filters],
    queryFn: async () => {
      const params: Record<string, string | number | boolean> = {
        month: filters.month,
        page: filters.page,
        size: filters.size,
      };
      if (filters.categoryId) params.categoryId = filters.categoryId;
      if (filters.uncategorized) params.uncategorized = true;
      if (filters.type) params.type = filters.type;
      if (filters.search) params.search = filters.search;
      return (await api.get<Page<Transaction>>('/transactions', { params })).data;
    },
    placeholderData: keepPreviousData,
  });
}

function useInvalidateFinancialData() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };
}

export function useSaveTransaction() {
  const invalidate = useInvalidateFinancialData();
  return useMutation({
    mutationFn: async ({ id, input }: { id?: number; input: TransactionInput }) =>
      id
        ? (await api.put<Transaction>(`/transactions/${id}`, input)).data
        : (await api.post<Transaction>('/transactions', input)).data,
    onSuccess: invalidate,
  });
}

export function useDeleteTransaction() {
  const invalidate = useInvalidateFinancialData();
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/transactions/${id}`);
    },
    onSuccess: invalidate,
  });
}

export function useUpdateTransactionCategory() {
  const invalidate = useInvalidateFinancialData();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, categoryId, createRule }: { id: number; categoryId: number | null; createRule: boolean }) =>
      (await api.patch<UpdateCategoryResult>(`/transactions/${id}/category`, { categoryId, createRule })).data,
    onSuccess: (result) => {
      invalidate();
      if (result.rulePattern) {
        queryClient.invalidateQueries({ queryKey: ['rules'] });
      }
    },
  });
}
