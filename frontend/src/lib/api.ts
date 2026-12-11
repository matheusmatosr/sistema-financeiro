import axios, { AxiosError } from 'axios';
import type { ApiErrorBody } from './types';

const TOKEN_KEY = 'cc_token';

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const isAuthEndpoint = (url?: string) => !!url && /\/auth\/(login|register)/.test(url);

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401 && !isAuthEndpoint(error.config?.url)) {
      tokenStorage.clear();
      if (window.location.pathname !== '/login') {
        window.location.assign('/login?expired=1');
      }
    }
    return Promise.reject(error);
  },
);

/** Extrai a mensagem do JSON de erro padronizado da API. */
export function errorMessage(error: unknown, fallback = 'Algo deu errado. Tente novamente.'): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return 'Não foi possível conectar ao servidor.';
    }
    if (error.response.status === 413) {
      return 'O arquivo deve ter no máximo 5 MB.';
    }
    const body = error.response.data as Partial<ApiErrorBody> | undefined;
    if (body?.errors && body.errors.length > 0) {
      return body.errors.map((e) => e.message).join(' ');
    }
    if (body?.message) {
      return body.message;
    }
  }
  return fallback;
}
