'use client';
import { rpc } from './supabase';

export const getToken = () => (typeof window !== 'undefined' ? localStorage.getItem('ld_admin') : null);
export const setToken = (t) => (t ? localStorage.setItem('ld_admin', t) : localStorage.removeItem('ld_admin'));

export async function arpc(fn, args = {}) {
  try {
    return await rpc(fn, { p_token: getToken(), ...args });
  } catch (e) {
    if (/Unauthorized/i.test(e.message)) {
      setToken(null);
      if (typeof window !== 'undefined') window.location.href = '/admin/login';
    }
    throw e;
  }
}

export async function apiPost(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-token': getToken() || '' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// date range helpers for filters
export const RANGES = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
  { key: 'month', label: 'This month' },
  { key: '90d', label: 'Last 90 days' },
  { key: 'all', label: 'All time' },
  { key: 'custom', label: 'Custom' },
];

export function rangeDates(key, from, to) {
  const now = new Date();
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(end.getDate() + 1);
  if (key === 'today') return [start, end];
  if (key === '7d') { const s = new Date(start); s.setDate(s.getDate() - 6); return [s, end]; }
  if (key === '30d') { const s = new Date(start); s.setDate(s.getDate() - 29); return [s, end]; }
  if (key === '90d') { const s = new Date(start); s.setDate(s.getDate() - 89); return [s, end]; }
  if (key === 'month') return [new Date(now.getFullYear(), now.getMonth(), 1), end];
  if (key === 'custom' && from) { const t = to ? new Date(to) : new Date(end); if (to) t.setDate(t.getDate() + 1); return [new Date(from), t]; }
  return [null, null];
}

export const isSale = (o) => o.status !== 'cancelled' && o.stock_deducted;

export const STATUS_STYLE = {
  pending: 'bg-amber-50 text-amber-700',
  confirmed: 'bg-blue-50 text-blue-700',
  shipped: 'bg-indigo-50 text-indigo-700',
  out_for_delivery: 'bg-purple-50 text-purple-700',
  delivered: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-red-50 text-red-700',
};
