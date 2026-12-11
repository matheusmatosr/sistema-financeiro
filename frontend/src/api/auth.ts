import { useMutation } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { AuthResponse, RegisterResponse } from '../lib/types';

export function useLogin() {
  return useMutation({
    mutationFn: async (input: { email: string; password: string }) =>
      (await api.post<AuthResponse>('/auth/login', input)).data,
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: async (input: { name: string; email: string; password: string }) =>
      (await api.post<RegisterResponse>('/auth/register', input)).data,
  });
}
