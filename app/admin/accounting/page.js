'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { arpc, rangeDates, isSale } from '@/lib/admin';
import { inr, fmtDate } from '@/lib/format';
import DateFilter from '@/components/admin/DateFilter';
import PageHead, { Stat } from '@/components/admin/PageHead';

export default function Accounting() {
  const [orders, setOrders] = useState(null);
  const [range, setRange] = useState({ key: 'month' });
  const [pay, setPay] = useState('');
  useEffect(() => { arpc('admin_list_orders').then(setOrders); }, []);

  const bills = useMemo(() => {
    if (!orders) return [];
    const [s, e] = rangeDates(range.key, range.from, range.to);
    return orders.filter((o) => o.invoice_no && isSale(o) && (!s || new Date(o.confirmed_at || o.created_at) >= s) && (!e || new Date(o.confirmed_at || o.created_at) < e) && (!pay || o.payment_status === pay));
  }, [orders, range, pay]);

  if (!orders) return <p className="text-muted">Loading…</p>;
  const sum = (arr) => arr.reduce((a, o) => a + Number(o.total), 0);
  const paid = bills.filter((o) => o.payment_status === 'paid');
  const modes = {}; paid.forEach((o) => { const k = o.payment_mode || 'Not set'; modes[k] = (modes[k] || 0) + Number(o.total); });
  const discount = bills.reduce((a, o) => a + Number(o.discount), 0);

  const markPaid = async (o, mode) => {
    const u = await arpc('admin_update_order', { p_id: o.id, p: { payment_status: 'paid', payment_mode: mode || o.payment_mode || 'Cash' } });
    setOrders(orders.map((x) => (x.id === o.id ? u : x)));
  };

  const csv = () => {
    const head = ['Bill no', 'Date', 'Order no', 'Customer', 'Phone', 'Channel', 'Items', 'Subtotal', 'Discount', 'Shipping', 'Total', 'Payment', 'Mode'];
    const rows = bills.map((o) => [o.invoice_no, fmtDate(o.confirmed_at || o.created_at), o.order_no, o.customer_name, o.phone, o.source, o.items.map((i) => `${i.name} ${i.size}x${i.qty}`).join('; '), o.subtotal, o.discount, o.shipping, o.total, o.payment_status, o.payment_mode || '']);
    const text = [head, ...rows].map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
    a.download = `ld-boutique-bills-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  };

  return (
    <div>
      <PageHead title="Accounting & Bills" sub="A bill is generated automatically for every booked order">
        <button onClick={csv} className="a-btn-ghost">Download CSV</button>
      </PageHead>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <DateFilter value={range} onChange={setRange} />
        <select value={pay} onChange={(e) => setPay(e.target.value)} className="input w-auto py-2"><option value="">Paid + unpaid</option><option value="paid">Paid</option><option value="unpaid">Unpaid</option></select>
      </div>
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total billed" value={inr(sum(bills))} sub={`${bills.length} bills`} accent />
        <Stat label="Received" value={inr(sum(paid))} />
        <Stat label="Pending payment" value={inr(sum(bills) - sum(paid))} />
        <Stat label="Discounts given" value={inr(discount)} />
      </div>
      {Object.keys(modes).length > 0 && (
        <div className="card mb-5 flex flex-wrap gap-6 text-sm">
          <span className="font-medium">Received by mode:</span>
          {Object.entries(modes).map(([k, v]) => <span key={k}>{k}: <b>{inr(v)}</b></span>)}
        </div>
      )}
      <div className="card overflow-x-auto p-0">
        <table className="table">
          <thead><tr><th>Bill no</th><th>Date</th><th>Order</th><th>Customer</th><th>Channel</th><th className="text-right">Amount</th><th>Payment</th><th></th></tr></thead>
          <tbody>
            {bills.map((o) => (
              <tr key={o.id}>
                <td className="font-mono text-xs">{o.invoice_no}</td>
                <td className="text-muted">{fmtDate(o.confirmed_at || o.created_at)}</td>
                <td>{o.order_no}</td>
                <td>{o.customer_name}</td>
                <td className="capitalize">{o.source === 'offline' ? 'Store' : o.source}</td>
                <td className="text-right font-medium">{inr(o.total)}</td>
                <td>{o.payment_status === 'paid'
                  ? <span className="pill bg-emerald-50 text-emerald-700">Paid{o.payment_mode ? ` · ${o.payment_mode}` : ''}</span>
                  : <select defaultValue="" onChange={(e) => e.target.value && markPaid(o, e.target.value)} className="rounded border border-amber-200 bg-amber-50 px-1 py-0.5 text-xs text-amber-800"><option value="">Unpaid – mark paid…</option><option>Cash</option><option>UPI</option><option>Card</option><option>Bank transfer</option><option>COD</option></select>}
                </td>
                <td><Link href={`/admin/invoice?id=${o.id}`} target="_blank" className="a-btn-ghost py-1 text-xs">View / print</Link></td>
              </tr>
            ))}
            {bills.length === 0 && <tr><td colSpan={8} className="py-10 text-center text-muted">No bills in this period</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
