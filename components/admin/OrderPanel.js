'use client';
import { useState } from 'react';
import Link from 'next/link';
import { arpc, STATUS_STYLE } from '@/lib/admin';
import { inr, fmtDateTime } from '@/lib/format';
import { statusLabel } from '@/lib/store';
import ProductImage from '@/components/ProductImage';

const FLOW = ['pending', 'confirmed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];

export default function OrderPanel({ order: o, onClose, onChange }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [f, setF] = useState({ status: o.status, courier_name: o.courier_name || '', tracking_no: o.tracking_no || '', payment_status: o.payment_status, payment_mode: o.payment_mode || '', notes: o.notes || '' });

  const run = async (fn) => { setBusy(true); setErr(''); try { onChange(await fn()); } catch (e) { setErr(e.message); } setBusy(false); };
  const book = () => run(() => arpc('admin_confirm_order', { p_id: o.id }));
  const save = () => run(() => arpc('admin_update_order', { p_id: o.id, p: f }));

  const custMsg = `Hi ${o.customer_name}, your LD Boutique order ${o.order_no} status: ${statusLabel(f.status)}.${f.courier_name ? ` Courier: ${f.courier_name}.` : ''}${f.tracking_no ? ` Tracking no: ${f.tracking_no}.` : ''} Track it on our website under My Orders. Thank you!`;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <aside className="absolute right-0 top-0 h-full w-full max-w-xl overflow-y-auto bg-white shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-line bg-white px-5 py-4">
          <div><p className="text-lg font-semibold">Order {o.order_no}</p><p className="text-xs text-muted">{fmtDateTime(o.created_at)} · <span className="capitalize">{o.source === 'offline' ? 'Store' : o.source}</span></p></div>
          <button onClick={onClose} className="text-2xl">×</button>
        </div>
        <div className="space-y-5 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`pill ${STATUS_STYLE[o.status]}`}>{statusLabel(o.status)}</span>
            {o.stock_deducted ? <span className="pill bg-emerald-50 text-emerald-700">Stock deducted</span> : <span className="pill bg-amber-50 text-amber-700">Not booked – stock not deducted</span>}
            {o.invoice_no && <Link href={`/admin/invoice?id=${o.id}`} target="_blank" className="pill bg-cream text-ink">Bill {o.invoice_no} ↗</Link>}
          </div>
          {o.status === 'pending' && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm text-amber-800">Got this order on WhatsApp? Book it to deduct stock and generate the bill.</p>
              <button disabled={busy} onClick={book} className="a-btn mt-3">Book order & deduct stock</button>
            </div>
          )}
          <div className="rounded-lg border border-line p-4 text-sm">
            <p className="font-medium">{o.customer_name}</p>
            <p>{o.phone} {o.email && `· ${o.email}`}</p>
            <p className="mt-1 text-muted">{o.address}</p>
            {o.phone && <a href={`https://wa.me/91${o.phone}?text=${encodeURIComponent(custMsg)}`} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs text-[#128C7E] underline">Send status update on WhatsApp ↗</a>}
          </div>
          <div className="divide-y divide-line rounded-lg border border-line">
            {o.items.map((it, i) => (
              <div key={i} className="flex items-center gap-3 p-3 text-sm">
                <div className="h-14 w-10 shrink-0 overflow-hidden rounded bg-cream"><ProductImage src={it.image} alt={it.name} /></div>
                <span className="flex-1">{it.name}<span className="block text-xs text-muted">Size {it.size} × {it.qty} @ {inr(it.price)}</span></span>
                <span>{inr(it.price * it.qty)}</span>
              </div>
            ))}
            <div className="space-y-1 p-3 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{inr(o.subtotal)}</span></div>
              {Number(o.discount) > 0 && <div className="flex justify-between"><span>Discount</span><span>−{inr(o.discount)}</span></div>}
              {Number(o.shipping) > 0 && <div className="flex justify-between"><span>Shipping</span><span>{inr(o.shipping)}</span></div>}
              <div className="flex justify-between font-semibold"><span>Total</span><span>{inr(o.total)}</span></div>
            </div>
          </div>
          <div className="grid gap-3 rounded-lg border border-line p-4 sm:grid-cols-2">
            <div><label className="label">Order status</label>
              <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} className="input">{FLOW.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</select>
            </div>
            <div><label className="label">Payment</label>
              <select value={f.payment_status} onChange={(e) => setF({ ...f, payment_status: e.target.value })} className="input"><option value="unpaid">Unpaid</option><option value="paid">Paid</option></select>
            </div>
            <div><label className="label">Courier name</label><input value={f.courier_name} onChange={(e) => setF({ ...f, courier_name: e.target.value })} className="input" placeholder="e.g. DTDC, Delhivery" /></div>
            <div><label className="label">Tracking no.</label><input value={f.tracking_no} onChange={(e) => setF({ ...f, tracking_no: e.target.value })} className="input" /></div>
            <div><label className="label">Payment mode</label>
              <select value={f.payment_mode} onChange={(e) => setF({ ...f, payment_mode: e.target.value })} className="input"><option value="">—</option><option>Cash</option><option>UPI</option><option>Card</option><option>Bank transfer</option><option>COD</option></select>
            </div>
            <div className="sm:col-span-2"><label className="label">Notes</label><textarea rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} className="input" /></div>
            {f.status === 'cancelled' && o.status !== 'cancelled' && o.stock_deducted && <p className="text-xs text-amber-700 sm:col-span-2">Cancelling puts the stock back into inventory.</p>}
            {err && <p className="text-sm text-red-700 sm:col-span-2">{err}</p>}
            <button disabled={busy} onClick={save} className="a-btn sm:col-span-2">{busy ? 'Saving…' : 'Save changes'}</button>
          </div>
          {o.status_history?.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">History</p>
              <ol className="space-y-1 text-sm">
                {o.status_history.map((h, i) => <li key={i} className="flex justify-between"><span>{statusLabel(h.status)}{h.note ? ` – ${h.note}` : ''}</span><span className="text-muted">{fmtDateTime(h.at)}</span></li>)}
              </ol>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
