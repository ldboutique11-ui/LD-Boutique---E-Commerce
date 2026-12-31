'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { buildOrderMessage, waLink } from '@/lib/whatsapp';
import { inr } from '@/lib/format';
import { WhatsAppIcon } from '@/components/Icons';

export default function OrderSuccess() {
  const [o, setO] = useState(null);
  useEffect(() => {
    try { setO(JSON.parse(sessionStorage.getItem('ld_last_order') || 'null')); } catch {}
  }, []);
  useEffect(() => {
    if (!o || sessionStorage.getItem(`ld_wa_${o.order_no}`)) return;
    sessionStorage.setItem(`ld_wa_${o.order_no}`, '1');
    window.open(waLink(buildOrderMessage(o, o.customer)), '_blank');
  }, [o]);

  if (!o) return <div className="mx-auto max-w-xl px-4 py-20 text-center"><Link href="/shop" className="btn-primary">Continue shopping</Link></div>;
  const link = waLink(buildOrderMessage(o, o.customer));

  return (
    <div className="mx-auto max-w-xl px-4 py-14 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-light text-3xl text-brand">✓</div>
      <h1 className="mt-5 font-serif text-4xl">Order placed!</h1>
      <p className="mt-2 text-muted">Order number <b className="text-ink">{o.order_no}</b> · {inr(o.total)}</p>
      <div className="mt-8 rounded-xl border border-line bg-white p-6 text-left">
        <p className="font-medium">Last step: send your order on WhatsApp</p>
        <p className="mt-1 text-sm text-muted">WhatsApp should have opened with your order details. If it didn't, tap the button below and press send.</p>
        <a href={link} target="_blank" rel="noreferrer" className="mt-4 flex items-center justify-center gap-2 rounded-full bg-[#25D366] py-3 font-medium text-white"><WhatsAppIcon size={18} /> Send order on WhatsApp</a>
      </div>
      {o.username && (
        <div className="mt-5 rounded-xl border border-line bg-brand-light/60 p-6 text-left">
          <p className="font-medium">Track your order</p>
          {o.password ? (
            <>
              <p className="mt-1 text-sm text-muted">We created an account for you. Save these details{o.customer?.email ? ' – we have also emailed them to you' : ''}.</p>
              <div className="mt-3 rounded-md bg-white p-3 font-mono text-sm">User ID: <b>{o.username}</b><br />Password: <b>{o.password}</b></div>
            </>
          ) : (
            <p className="mt-1 text-sm text-muted">Login with your existing user ID <b>{o.username}</b> to see this order.</p>
          )}
          <Link href="/account" className="btn-outline mt-4 w-full">Go to My Orders</Link>
        </div>
      )}
      <Link href="/shop" className="mt-6 inline-block text-sm underline">Continue shopping</Link>
    </div>
  );
}
