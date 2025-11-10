'use client';

import axios, { AxiosHeaders } from 'axios';
import { SessionUser } from '@/store/useSessionStore';

const apiClient = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json'
  }
});

apiClient.interceptors.request.use((config) => {
  if (typeof window === 'undefined') return config;
  const token = window.localStorage.getItem('tms_token');
  if (token) {
    if (config.headers instanceof AxiosHeaders) {
      config.headers.set('Authorization', `Bearer ${token}`);
    } else {
      const headers = AxiosHeaders.from(config.headers ?? {});
      headers.set('Authorization', `Bearer ${token}`);
      config.headers = headers;
    }
  }
  return config;
});

export interface AuthResponse {
  token: string;
  user: SessionUser;
}

export async function login(input: { email: string; password: string }) {
  const { data } = await apiClient.post<AuthResponse>('/auth/login', input);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('tms_token', data.token);
    window.localStorage.setItem('tms_user', JSON.stringify(data.user));
  }
  return data;
}

export function logout() {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem('tms_token');
    window.localStorage.removeItem('tms_user');
  }
}

export async function fetchOrders() {
  const { data } = await apiClient.get('/orders');
  return data.data;
}

export async function fetchShipments() {
  const { data } = await apiClient.get('/shipments');
  return data.data;
}

export async function fetchCarriers() {
  const { data } = await apiClient.get('/carriers');
  return data.data;
}

export async function fetchInventory() {
  const { data } = await apiClient.get('/inventory');
  return data.data;
}

export async function fetchTrackingEvents(shipmentId?: string) {
  const { data } = await apiClient.get('/tracking-events', {
    params: shipmentId ? { shipmentId } : undefined
  });
  return data.data;
}

export async function requestOptimization(payload: {
  shipmentIds: string[];
  strategy: 'COST' | 'CARBON' | 'TIME';
  constraints?: Record<string, unknown>;
}) {
  const { data } = await apiClient.post('/optimization', payload);
  return data.data ?? data;
}
