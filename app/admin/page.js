'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { arpc, rangeDates, isSale, STATUS_STYLE } from '@/lib/admin';
import { inr, fmtDateTime, totalStock } from '@/lib/format';
import { statusLabel } from '@/lib/store';
import DateFilter from '@/components/admin/DateFilter';
import PageHead, { Stat } from '@/components/admin/PageHead';

export default function Dashboard() {
  const [orders, setOrders] = useState(null);
  const [products, setProducts] = useState([]);
  const [range, setRange] = useState({ key: '30d' });
  useEffect(() => {
    arpc('admin_list_orders').then(setOrders).catch(() => setOrders([]));
    arpc('admin_list_products').then(setProducts).catch(() => {});
  }, []);

  const d = useMemo(() => {
    if (!orders) return null;
    const [s, e] = rangeDates(range.key, range.from, range.to);
    const inR = orders.filter((o) => (!s || new Date(o.created_at) >= s) && (!e || new Date(o.created_at) < e));
    const sales = inR.filter(isSale);
    const revenue = sales.reduce((a, o) => a + Number(o.total), 0);
    const units = sales.reduce((a, o) => a + o.items.reduce((x, i) => x + i.qty, 0), 0);
    // daily series
    const days = {};
    const first = s || (inR.length ? new Date(inR[inR.length - 1].created_at) : new Date());
    const last = e ? new Date(Math.min(e - 1, Date.now())) : new Date();
    for (let t = new Date(first); t <= last; t.setDate(t.getDate() + 1)) days[t.toISOString().slice(0, 10)] = 0;
    sales.forEach((o) => { const k = new Date(o.created_at).toISOString().slice(0, 10); days[k] = (days[k] || 0) + Number(o.total); });
    const series = Object.entries(days).sort().slice(-60);
    const byStatus = {}; inR.forEach((o) => (byStatus[o.status] = (byStatus[o.status] || 0) + 1));
    const bySource = {}; sales.forEach((o) => (bySource[o.source] = (bySource[o.source] || 0) + Number(o.total)));
    return { inR, sales, revenue, units, series, byStatus, bySource, pending: orders.filter((o) => o.status === 'pending') };
  }, [orders, range]);

  const lowStock = products.filter((p) => p.is_active).map((p) => ({ ...p, t: totalStock(p.sizes) })).filter((p) => p.t <= 3).sort((a, b) => a.t - b.t);

  if (!d) return <p className="text-muted">Loading dashboard…</p>;
  const max = Math.max(1, ...d.series.map(([, v]) => v));

  return (
    <div>
      <PageHead title="Dashboard" sub="Sales, orders and stock at a glance">
        <DateFilter value={range} onChange={setRange} />
      </PageHead>

      <Link href="/admin/settings" className="mb-5 flex items-center justify-between rounded-xl border border-line bg-white px-5 py-3 text-sm hover:border-brand">
        <span>⚙ <b>Settings & Integrations</b> – connect Gmail, OpenAI (ChatGPT) and WhatsApp Business, manage categories and password</span><span className="text-brand">Open →</span>
      </Link>

      {d.pending.length > 0 && (
        <Link href="/admin/orders?status=pending" className="mb-5 flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-800">
          <span><b>{d.pending.length}</b> online order{d.pending.length > 1 ? 's' : ''} waiting to be booked</span><span>Review →</span>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Stat label="Revenue" value={inr(d.revenue)} sub="Booked orders" accent />
        <Stat label="Orders" value={d.sales.length} sub={`${d.inR.length} placed in total`} />
        <Stat label="Avg order value" value={inr(d.sales.length ? d.revenue / d.sales.length : 0)} />
        <Stat label="Pieces sold" value={d.units} />
        <Stat label="Cancelled" value={d.byStatus.cancelled || 0} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <p className="mb-4 font-medium">Daily sales</p>
          <div className="flex h-48 items-end gap-[3px]">
            {d.series.map(([day, v]) => (
              <div key={day} className="group relative flex-1">
                <div className="w-full rounded-t bg-brand/80 transition group-hover:bg-brand" style={{ height: `${(v / max) * 180}px`, minHeight: v ? 3 : 1 }} />
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink px-2 py-1 text-[11px] text-white group-hover:block">
                  {new Date(day).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}: {inr(v)}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-muted">
            <span>{d.series[0] && new Date(d.series[0][0]).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span>
            <span>{d.series.length > 0 && new Date(d.series[d.series.length - 1][0]).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span>
          </div>
        </div>
        <div className="card space-y-5">
          <div>
            <p className="mb-3 font-medium">Orders by status</p>
            {Object.entries(d.byStatus).map(([k, v]) => (
              <div key={k} className="mb-1.5 flex items-center justify-between text-sm"><span className={`pill ${STATUS_STYLE[k]}`}>{statusLabel(k)}</span><span>{v}</span></div>
            ))}
          </div>
          <div>
            <p className="mb-3 font-medium">Sales by channel</p>
            {['online', 'whatsapp', 'offline'].map((k) => (
              <div key={k} className="mb-2">
                <div className="flex justify-between text-sm capitalize"><span>{k === 'offline' ? 'Store (offline)' : k}</span><span>{inr(d.bySource[k] || 0)}</span></div>
                <div className="mt-1 h-1.5 rounded-full bg-cream"><div className="h-full rounded-full bg-gold" style={{ width: `${d.revenue ? ((d.bySource[k] || 0) / d.revenue) * 100 : 0}%` }} /></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <div className="card overflow-x-auto lg:col-span-2">
          <div className="mb-3 flex items-center justify-between"><p className="font-medium">Recent orders</p><Link href="/admin/orders" className="text-sm text-brand">All orders →</Link></div>
          <table className="table">
            <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Channel</th><th>Status</th><th className="text-right">Total</th></tr></thead>
            <tbody>
              {d.inR.slice(0, 8).map((o) => (
                <tr key={o.id}>
                  <td><Link href={`/admin/orders?open=${o.id}`} className="font-medium text-brand">{o.order_no}</Link></td>
                  <td>{o.customer_name}</td>
                  <td className="whitespace-nowrap text-muted">{fmtDateTime(o.created_at)}</td>
                  <td className="capitalize">{o.source}</td>
                  <td><span className={`pill ${STATUS_STYLE[o.status]}`}>{statusLabel(o.status)}</span></td>
                  <td className="text-right">{inr(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <div className="mb-3 flex items-center justify-between"><p className="font-medium">Low / out of stock</p><Link href="/admin/inventory" className="text-sm text-brand">Inventory →</Link></div>
          {lowStock.length === 0 && <p className="text-sm text-muted">All products have healthy stock.</p>}
          <div className="space-y-2">
            {lowStock.slice(0, 10).map((p) => (
              <div key={p.id} className="flex items-center justify-between text-sm">
                <span className="line-clamp-1">{p.name}</span>
                <span className={`pill ${p.t === 0 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>{p.t === 0 ? 'Out of stock' : `${p.t} left`}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
