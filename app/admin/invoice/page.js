'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { arpc } from '@/lib/admin';
import { inr, fmtDate } from '@/lib/format';
import { STORE } from '@/lib/store';

function Invoice() {
  const id = useSearchParams().get('id');
  const [o, setO] = useState(null);
  const [info, setInfo] = useState({});
  useEffect(() => {
    arpc('admin_get_order', { p_key: id }).then(setO);
    arpc('admin_get_settings').then((s) => setInfo(s?.store_info || {}));
  }, [id]);
  if (!o) return <p className="p-10 text-muted">Loading…</p>;

  return (
    <div className="min-h-screen bg-[#eee] py-8 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-4 flex max-w-[800px] justify-end gap-2 px-4">
        <button onClick={() => window.print()} className="a-btn">Print / Save PDF</button>
      </div>
      <div className="mx-auto max-w-[800px] bg-white p-10 shadow print:shadow-none">
        <div className="flex items-start justify-between border-b-2 border-brand pb-5">
          <div>
            <p className="font-serif text-4xl font-semibold text-brand">LD Boutique</p>
            <p className="mt-2 text-xs leading-relaxed text-muted">{STORE.addressLines.join(', ')}<br />+91 {STORE.phone} · {STORE.email}{info.gstin ? <><br />GSTIN: {info.gstin}</> : null}</p>
          </div>
          <div className="text-right">
            <p className="text-xl font-semibold uppercase tracking-widest">Bill</p>
            <p className="mt-2 text-sm">No: <b>{o.invoice_no || '—'}</b></p>
            <p className="text-sm">Date: {fmtDate(o.confirmed_at || o.created_at)}</p>
            <p className="text-sm">Order: {o.order_no}</p>
          </div>
        </div>
        <div className="mt-5 text-sm">
          <p className="text-xs uppercase tracking-wider text-muted">Bill to</p>
          <p className="font-medium">{o.customer_name}</p>
          {o.phone && <p>{o.phone}</p>}
          {o.address && <p className="text-muted">{o.address}</p>}
        </div>
        <table className="mt-6 w-full text-sm">
          <thead><tr className="border-b border-ink text-left"><th className="py-2">#</th><th>Item</th><th>Size</th><th className="text-right">Qty</th><th className="text-right">Rate</th><th className="text-right">Amount</th></tr></thead>
          <tbody>
            {o.items.map((it, i) => (
              <tr key={i} className="border-b border-line"><td className="py-2">{i + 1}</td><td>{it.name}</td><td>{it.size}</td><td className="text-right">{it.qty}</td><td className="text-right">{inr(it.price)}</td><td className="text-right">{inr(it.price * it.qty)}</td></tr>
            ))}
          </tbody>
        </table>
        <div className="ml-auto mt-4 w-64 space-y-1 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{inr(o.subtotal)}</span></div>
          {Number(o.discount) > 0 && <div className="flex justify-between"><span>Discount</span><span>−{inr(o.discount)}</span></div>}
          {Number(o.shipping) > 0 && <div className="flex justify-between"><span>Shipping</span><span>{inr(o.shipping)}</span></div>}
          <div className="flex justify-between border-t-2 border-ink pt-2 text-base font-semibold"><span>Total</span><span>{inr(o.total)}</span></div>
          <p className="pt-1 text-xs text-muted">Payment: {o.payment_status === 'paid' ? `Paid${o.payment_mode ? ` (${o.payment_mode})` : ''}` : 'Unpaid'}</p>
        </div>
        <p className="mt-12 text-center text-xs text-muted">{info.invoice_note || 'Thank you for shopping with LD Boutique! Follow us on Instagram @' + STORE.instagram}</p>
      </div>
    </div>
  );
}

export default function InvoicePage() {
  return <Suspense><Invoice /></Suspense>;
}
