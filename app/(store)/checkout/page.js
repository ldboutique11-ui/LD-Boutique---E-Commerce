'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCart } from '@/lib/cart';
import { inr } from '@/lib/format';
import ProductImage from '@/components/ProductImage';
import { WhatsAppIcon } from '@/components/Icons';

export default function Checkout() {
  const { items, subtotal, clear, ready } = useCart();
  const router = useRouter();
  const [f, setF] = useState({ name: '', phone: '', email: '', address: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (!ready) return null;
  if (!items.length) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="font-serif text-3xl">Your bag is empty</p>
        <Link href="/shop" className="btn-primary mt-6">Shop now</Link>
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (f.phone.replace(/\D/g, '').length < 10) { setErr('Please enter a valid 10-digit mobile number'); return; }
    setBusy(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, items: items.map(({ product_id, size, qty }) => ({ product_id, size, qty })) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not place the order');
      sessionStorage.setItem('ld_last_order', JSON.stringify({ ...data, customer: f }));
      clear();
      router.push('/order-success');
    } catch (e) { setErr(e.message); setBusy(false); }
  };

  const field = (k, label, props = {}) => (
    <div><label className="label">{label}</label><input required={k !== 'email'} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="input" {...props} /></div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-serif text-4xl">Checkout</h1>
      <div className="mt-8 grid gap-10 md:grid-cols-[1fr_380px]">
        <form onSubmit={submit} className="space-y-4 rounded-xl border border-line bg-white p-6">
          <p className="text-xs font-medium uppercase tracking-[0.2em]">Delivery details</p>
          {field('name', 'Full name', { autoComplete: 'name' })}
          <div className="grid gap-4 sm:grid-cols-2">
            {field('phone', 'Mobile number (WhatsApp)', { inputMode: 'numeric', autoComplete: 'tel', placeholder: '10-digit number' })}
            {field('email', 'Email (for order confirmation)', { type: 'email', autoComplete: 'email' })}
          </div>
          <div><label className="label">Full address with pincode</label>
            <textarea required rows={3} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} className="input" autoComplete="street-address" />
          </div>
          <div className="rounded-lg bg-cream p-4 text-sm text-muted">
            <p className="flex items-center gap-2 font-medium text-ink"><WhatsAppIcon size={16} /> How ordering works</p>
            <p className="mt-1">After you place the order, your order details open in WhatsApp – just press send. We confirm availability, payment and delivery with you there. You'll also get a login to track your order status.</p>
          </div>
          {err && <p className="text-sm text-brand">{err}</p>}
          <button disabled={busy} className="btn-primary w-full">{busy ? 'Placing order…' : `Place order · ${inr(subtotal)}`}</button>
        </form>
        <div className="h-fit rounded-xl border border-line bg-white p-5">
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.2em]">Order summary</p>
          <div className="space-y-3">
            {items.map((it, i) => (
              <div key={i} className="flex gap-3">
                <div className="h-20 w-14 shrink-0 overflow-hidden rounded bg-cream"><ProductImage src={it.image} alt={it.name} /></div>
                <div className="flex-1 text-sm"><p>{it.name}</p><p className="text-xs text-muted">Size {it.size} × {it.qty}</p></div>
                <p className="text-sm">{inr(it.price * it.qty)}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-between border-t border-line pt-4 font-medium"><span>Total</span><span>{inr(subtotal)}</span></div>
        </div>
      </div>
    </div>
  );
}
