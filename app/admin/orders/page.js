'use client';
import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { arpc, rangeDates, STATUS_STYLE } from '@/lib/admin';
import { inr, fmtDateTime } from '@/lib/format';
import { statusLabel } from '@/lib/store';
import DateFilter from '@/components/admin/DateFilter';
import PageHead from '@/components/admin/PageHead';
import OrderPanel from '@/components/admin/OrderPanel';

function Orders() {
  const sp = useSearchParams();
  const [orders, setOrders] = useState(null);
  const [range, setRange] = useState({ key: 'all' });
  const [status, setStatus] = useState(sp.get('status') || '');
  const [source, setSource] = useState('');
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState(sp.get('open'));
  const load = () => arpc('admin_list_orders').then(setOrders);
  useEffect(() => { load(); }, []);

  const list = useMemo(() => {
    if (!orders) return [];
    const [s, e] = rangeDates(range.key, range.from, range.to);
    return orders.filter((o) =>
      (!s || new Date(o.created_at) >= s) && (!e || new Date(o.created_at) < e) &&
      (!status || o.status === status) && (!source || o.source === source) &&
      (!q || `${o.order_no} ${o.customer_name} ${o.phone} ${o.email}`.toLowerCase().includes(q.toLowerCase())));
  }, [orders, range, status, source, q]);

  const open = orders?.find((o) => o.id === openId);
  const onChange = (o) => setOrders((cur) => cur.map((x) => (x.id === o.id ? o : x)));

  return (
    <div>
      <PageHead title="Orders" sub="Online, WhatsApp and offline orders in one place">
        <Link href="/admin/orders/import" className="a-btn-ghost">✆ Paste WhatsApp order</Link>
        <Link href="/admin/orders/new" className="a-btn">+ Offline order</Link>
      </PageHead>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <DateFilter value={range} onChange={setRange} />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input w-auto py-2">
          <option value="">All statuses</option>
          {['pending', 'confirmed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'].map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
        </select>
        <select value={source} onChange={(e) => setSource(e.target.value)} className="input w-auto py-2">
          <option value="">All channels</option><option value="online">Online</option><option value="whatsapp">WhatsApp</option><option value="offline">Store (offline)</option>
        </select>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order no, name, phone…" className="input w-64 py-2" />
      </div>
      <div className="card overflow-x-auto p-0">
        {!orders ? <p className="p-5 text-muted">Loading…</p> : (
          <table className="table">
            <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Items</th><th>Channel</th><th>Status</th><th>Payment</th><th className="text-right">Total</th></tr></thead>
            <tbody>
              {list.map((o) => (
                <tr key={o.id} onClick={() => setOpenId(o.id)} className="cursor-pointer hover:bg-cream/50">
                  <td className="font-medium text-brand">{o.order_no}</td>
                  <td className="whitespace-nowrap text-muted">{fmtDateTime(o.created_at)}</td>
                  <td>{o.customer_name}<p className="text-xs text-muted">{o.phone}</p></td>
                  <td className="max-w-[220px] text-xs">{o.items.map((i) => `${i.name} (${i.size}×${i.qty})`).join(', ')}</td>
                  <td className="capitalize">{o.source === 'offline' ? 'Store' : o.source}</td>
                  <td><span className={`pill ${STATUS_STYLE[o.status]}`}>{statusLabel(o.status)}</span></td>
                  <td><span className={`pill ${o.payment_status === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>{o.payment_status}</span></td>
                  <td className="text-right font-medium">{inr(o.total)}</td>
                </tr>
              ))}
              {list.length === 0 && <tr><td colSpan={8} className="py-10 text-center text-muted">No orders found</td></tr>}
            </tbody>
          </table>
        )}
      </div>
      {open && <OrderPanel order={open} onClose={() => setOpenId(null)} onChange={onChange} />}
    </div>
  );
}

export default function OrdersPage() {
  return <Suspense><Orders /></Suspense>;
}
