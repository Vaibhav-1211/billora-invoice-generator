import axios from 'axios';
import type { IItem, IInvoice, IInvoiceSummary } from '../types';

const api = axios.create({
  baseURL: '/api',
});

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
  const res = await api.get(`/invoices/${id}/pdf`, { responseType: 'blob' });
  const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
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
