import axios from 'axios';
import type { IItem, IInvoice, IInvoiceSummary } from '../types';

const AUTH_TOKEN_KEY = 'billora_token';

const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

let unauthorizedHandler: (() => void) | null = null;

export const getAuthToken = (): string | null => sessionStorage.getItem(AUTH_TOKEN_KEY);

export const setAuthToken = (token: string): void => {
  sessionStorage.setItem(AUTH_TOKEN_KEY, token);
};

export const clearAuthToken = (): void => {
  sessionStorage.removeItem(AUTH_TOKEN_KEY);
};

export const setUnauthorizedHandler = (handler: (() => void) | null): void => {
  unauthorizedHandler = handler;
};

const api = axios.create({
  baseURL: `${apiBase}/api`,
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      clearAuthToken();
      unauthorizedHandler?.();
    }
    return Promise.reject(error);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const login = async (password: string): Promise<{ token: string; expiresIn: number }> => {
  const res = await api.post<{ token: string; expiresIn: number }>('/auth/login', { password });
  setAuthToken(res.data.token);
  return res.data;
};

// ─── Items ────────────────────────────────────────────────────────────────────

export const fetchItems = async (): Promise<IItem[]> => {
  const res = await api.get<IItem[]>('/items');
  return res.data;
};

export const createItem = async (data: Partial<IItem>): Promise<IItem> => {
  const res = await api.post<IItem>('/items', data);
  return res.data;
};

export const updateItem = async (id: string, data: Partial<IItem>): Promise<IItem> => {
  const res = await api.put<IItem>(`/items/${id}`, data);
  return res.data;
};

export const deleteItem = async (id: string): Promise<void> => {
  await api.delete(`/items/${id}`);
};

// ─── Invoices ─────────────────────────────────────────────────────────────────

export const fetchInvoices = async (): Promise<IInvoiceSummary[]> => {
  const res = await api.get<IInvoiceSummary[]>('/invoices');
  return res.data;
};

export const fetchInvoiceById = async (id: string): Promise<IInvoice> => {
  const res = await api.get<IInvoice>(`/invoices/${id}`);
  return res.data;
};

export const createInvoice = async (data: object): Promise<IInvoice> => {
  const res = await api.post<IInvoice>('/invoices', data);
  return res.data;
};

export const downloadPDF = async (id: string, invoiceNumber: string): Promise<void> => {
  const token = getAuthToken();
  const response = await fetch(`${apiBase}/api/invoices/${id}/pdf`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });

  if (response.status === 401) {
    clearAuthToken();
    unauthorizedHandler?.();
    throw new Error('Unauthorized');
  }

  if (!response.ok) {
    throw new Error('Failed to download PDF');
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `invoice-${invoiceNumber}.pdf`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};

export const deleteInvoice = async (id: string): Promise<void> => {
  await api.delete(`/invoices/${id}`);
};
