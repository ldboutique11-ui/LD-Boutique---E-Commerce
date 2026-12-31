'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/lib/cart';
import { inr, discountPct, totalStock } from '@/lib/format';
import { SIZES, STORE } from '@/lib/store';
import Stars from '@/components/Stars';
import ShareButton from '@/components/ShareButton';
import { WhatsAppIcon } from '@/components/Icons';

export default function BuyBox({ p, rating }) {
  const { add } = useCart();
  const router = useRouter();
  const sizes = SIZES.filter((s) => s in (p.sizes || {})).concat(Object.keys(p.sizes || {}).filter((s) => !SIZES.includes(s)));
  const [size, setSize] = useState('');
  const [err, setErr] = useState('');
  const off = discountPct(p.price, p.mrp);
  const out = totalStock(p.sizes) === 0;
  const left = size ? Number(p.sizes[size] || 0) : 0;

  const go = (buyNow) => {
    if (!size) { setErr('Please select a size'); return; }
    add(p, size, 1);
    if (buyNow) router.push('/checkout');
  };

  return (
    <div>
      <p className="eyebrow">{p.categories?.name}</p>
      <h1 className="mt-2 font-serif text-3xl leading-tight md:text-4xl">{p.name}</h1>
      {rating?.count ? (
        <a href="#reviews" className="mt-2 flex items-center gap-2 text-sm text-muted"><Stars value={rating.avg} /> {rating.avg.toFixed(1)} · {rating.count} reviews</a>
      ) : null}
      <div className="mt-4 flex items-baseline gap-3">
        <span className="text-2xl font-medium">{inr(p.price)}</span>
        {off > 0 && <><span className="text-muted line-through">MRP {inr(p.mrp)}</span><span className="text-sm font-medium text-brand">{off}% OFF</span></>}
      </div>
      <p className="text-xs text-muted">Inclusive of all taxes</p>

      {out ? (
        <div className="mt-6 rounded-lg border border-line bg-cream p-4 text-center">
          <p className="font-medium">Not available in stock</p>
          <p className="mt-1 text-sm text-muted">Ask us on WhatsApp – we may restock soon.</p>
        </div>
      ) : (
        <>
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-[0.18em]">Select size</p>
              {size && left > 0 && left <= 3 && <p className="text-xs font-medium text-brand">Only {left} left!</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {sizes.map((s) => {
                const n = Number(p.sizes[s] || 0);
                return (
                  <button key={s} disabled={n === 0} onClick={() => { setSize(s); setErr(''); }}
                    className={`relative h-11 min-w-[52px] rounded-md border px-3 text-sm transition ${size === s ? 'border-brand bg-brand text-white' : 'border-line bg-white hover:border-ink'} ${n === 0 ? 'cursor-not-allowed text-muted/50 line-through' : ''}`}>
                    {s}
                  </button>
                );
              })}
            </div>
            {err && <p className="mt-2 text-sm text-brand">{err}</p>}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button onClick={() => go(false)} className="btn-outline">Add to bag</button>
            <button onClick={() => go(true)} className="btn-primary">Buy now</button>
          </div>
        </>
      )}
      <div className="mt-3 flex gap-3">
        <button onClick={() => window.open(`https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(`Hi! I'm interested in "${p.name}"${size ? ` (size ${size})` : ''}. ${window.location.href}`)}`, '_blank')} className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-[#25D366] py-2.5 text-sm text-[#128C7E]">
          <WhatsAppIcon size={16} /> Ask on WhatsApp
        </button>
        <ShareButton title={p.name} text={`Look at this ${p.name} from LD Boutique`} path={`/product/${p.slug}`} className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm" />
      </div>
      <ul className="mt-6 grid grid-cols-3 gap-2 text-center text-[11px] text-muted">
        <li className="rounded-md bg-cream p-3">Order confirmed<br />on WhatsApp</li>
        <li className="rounded-md bg-cream p-3">Track order<br />status online</li>
        <li className="rounded-md bg-cream p-3">Visit store<br />in Vadodara</li>
      </ul>
    </div>
  );
}
