'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { arpc, apiPost } from '@/lib/admin';
import { inr } from '@/lib/format';
import { SIZES } from '@/lib/store';

const emptyItem = { product_id: '', size: '', qty: 1, price: '' };

export default function OrderForm({ source = 'offline', initial, products: given }) {
  const [products, setProducts] = useState(given || []);
  const [f, setF] = useState({ name: '', phone: '', email: '', address: '', discount: 0, shipping: 0, payment_status: source === 'offline' ? 'paid' : 'unpaid', payment_mode: source === 'offline' ? 'Cash' : '', notes: '', ...(initial || {}) });
  const [items, setItems] = useState(initial?.items?.length ? initial.items : [{ ...emptyItem }]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(null);
  const [mail, setMail] = useState('');

  useEffect(() => { if (!given) arpc('admin_list_products').then(setProducts); }, [given]);
  useEffect(() => { if (initial) { setF((c) => ({ ...c, ...initial })); if (initial.items?.length) setItems(initial.items); } }, [initial]);

  const prod = (id) => products.find((p) => p.id === id);
  const setItem = (i, patch) => setItems((cur) => cur.map((x, k) => {
    if (k !== i) return x;
    const n = { ...x, ...patch };
    if (patch.product_id) { const p = prod(patch.product_id); n.price = p ? Number(p.price) : ''; n.size = ''; }
    return n;
  }));
  const sub = items.reduce((a, it) => a + (Number(it.price) || 0) * (Number(it.qty) || 0), 0);
  const total = sub - Number(f.discount || 0) + Number(f.shipping || 0);

  const submit = async (e) => {
    e.preventDefault(); setErr('');
    const clean = items.filter((i) => i.product_id && i.size);
    if (!clean.length) { setErr('Add at least one product with a size'); return; }
    setBusy(true);
    try {
      const o = await arpc('admin_create_order', { p: { ...f, source, items: clean.map((i) => ({ product_id: i.product_id, size: i.size, qty: Number(i.qty), price: Number(i.price) })) } });
      setDone(o);
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  const sendCreds = async () => {
    setMail('Sending…');
    try { const r = await apiPost('/api/admin/email', { type: 'order', order_id: done.id, username: done.username, password: done.password }); setMail(r.sent ? 'Email sent ✓' : r.reason || 'Not sent'); }
    catch (e) { setMail(e.message); }
  };

  if (done) {
    const credText = done.password ? `\nYour LD Boutique login to track orders:\nUser ID: ${done.username}\nPassword: ${done.password}` : '';
    return (
      <div className="card max-w-xl">
        <p className="text-lg font-semibold">Order {done.order_no} booked ✓</p>
        <p className="mt-1 text-sm text-muted">Stock has been deducted and bill {done.invoice_no} is ready. Total {inr(done.total)}.</p>
        {done.password && (
          <div className="mt-4 rounded-md bg-cream p-3 text-sm">New customer account created<br />User ID: <b>{done.username}</b> · Password: <b>{done.password}</b></div>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/admin/invoice?id=${done.id}`} target="_blank" className="a-btn">Print bill</Link>
          {done.phone && <a className="a-btn-ghost" target="_blank" rel="noreferrer" href={`https://wa.me/91${done.phone}?text=${encodeURIComponent(`Hi ${done.customer_name}, thank you for shopping at LD Boutique! Your order ${done.order_no} (${inr(done.total)}) is confirmed.${credText}`)}`}>Send on WhatsApp</a>}
          {done.email && <button onClick={sendCreds} className="a-btn-ghost">Email customer</button>}
          <button onClick={() => { setDone(null); setItems([{ ...emptyItem }]); setF((c) => ({ ...c, name: '', phone: '', email: '', address: '', notes: '', discount: 0, shipping: 0 })); }} className="a-btn-ghost">New order</button>
        </div>
        {mail && <p className="mt-2 text-sm text-muted">{mail}</p>}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="space-y-5">
        <div className="card">
          <p className="mb-3 font-medium">Items</p>
          <div className="space-y-3">
            {items.map((it, i) => {
              const p = prod(it.product_id);
              const sizes = p ? SIZES.filter((s) => s in (p.sizes || {})) : [];
              return (
                <div key={i} className="grid grid-cols-12 gap-2 rounded-lg border border-line p-3">
                  <div className="col-span-12 md:col-span-5">
                    <label className="label">Product</label>
                    <select value={it.product_id} onChange={(e) => setItem(i, { product_id: e.target.value })} className="input">
                      <option value="">Select product…</option>
                      {products.map((x) => <option key={x.id} value={x.id}>{x.name} – {inr(x.price)}</option>)}
                    </select>
                    {it.hint && !it.product_id && <p className="mt-1 text-xs text-amber-700">From message: “{it.hint}”</p>}
                  </div>
                  <div className="col-span-4 md:col-span-2">
                    <label className="label">Size</label>
                    <select value={it.size} onChange={(e) => setItem(i, { size: e.target.value })} className="input">
                      <option value="">—</option>
                      {sizes.map((s) => <option key={s} value={s} disabled={!(p.sizes[s] > 0)}>{s} ({p.sizes[s] || 0})</option>)}
                    </select>
                  </div>
                  <div className="col-span-3 md:col-span-2"><label className="label">Qty</label><input type="number" min={1} value={it.qty} onChange={(e) => setItem(i, { qty: e.target.value })} className="input" /></div>
                  <div className="col-span-5 md:col-span-2"><label className="label">Price ₹</label><input type="number" value={it.price} onChange={(e) => setItem(i, { price: e.target.value })} className="input" /></div>
                  <div className="col-span-12 flex items-end md:col-span-1">
                    <button type="button" onClick={() => setItems(items.filter((_, k) => k !== i))} className="w-full rounded-md border border-line py-2.5 text-sm text-red-700 hover:bg-red-50">✕</button>
                  </div>
                </div>
              );
            })}
          </div>
          <button type="button" onClick={() => setItems([...items, { ...emptyItem }])} className="a-btn-ghost mt-3">+ Add item</button>
        </div>
        <div className="card grid gap-3 sm:grid-cols-2">
          <p className="font-medium sm:col-span-2">Customer <span className="text-xs font-normal text-muted">(mobile number creates their login)</span></p>
          <div><label className="label">Name</label><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="input" /></div>
          <div><label className="label">Mobile</label><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className="input" /></div>
          <div><label className="label">Email</label><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className="input" /></div>
          <div><label className="label">Address</label><input value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} className="input" /></div>
        </div>
      </div>
      <div className="card h-fit space-y-3">
        <p className="font-medium">Bill</p>
        <div className="flex justify-between text-sm"><span>Subtotal</span><span>{inr(sub)}</span></div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label">Discount ₹</label><input type="number" value={f.discount} onChange={(e) => setF({ ...f, discount: e.target.value })} className="input" /></div>
          <div><label className="label">Shipping ₹</label><input type="number" value={f.shipping} onChange={(e) => setF({ ...f, shipping: e.target.value })} className="input" /></div>
        </div>
        <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold"><span>Total</span><span>{inr(total)}</span></div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label">Payment</label><select value={f.payment_status} onChange={(e) => setF({ ...f, payment_status: e.target.value })} className="input"><option value="paid">Paid</option><option value="unpaid">Unpaid</option></select></div>
          <div><label className="label">Mode</label><select value={f.payment_mode} onChange={(e) => setF({ ...f, payment_mode: e.target.value })} className="input"><option value="">—</option><option>Cash</option><option>UPI</option><option>Card</option><option>Bank transfer</option><option>COD</option></select></div>
        </div>
        <div><label className="label">Notes</label><textarea rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} className="input" /></div>
        {err && <p className="text-sm text-red-700">{err}</p>}
        <button disabled={busy} className="a-btn w-full py-2.5">{busy ? 'Booking…' : 'Book order & deduct stock'}</button>
      </div>
    </form>
  );
}
