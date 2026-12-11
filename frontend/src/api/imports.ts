import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { ConfirmItem, ImportResult, PreviewResponse } from '../lib/types';

export function usePreviewImport() {
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return (await api.post<PreviewResponse>('/imports/preview', form)).data;
    },
  });
}

export function useConfirmImport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { fileName: string; items: ConfirmItem[] }) =>
      (await api.post<ImportResult>('/imports/confirm', payload)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
