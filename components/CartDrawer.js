'use client';
import Link from 'next/link';
import { useCart } from '@/lib/cart';
import { inr } from '@/lib/format';
import ProductImage from './ProductImage';

export default function CartDrawer() {
  const { items, update, remove, subtotal, drawer, setDrawer } = useCart();
  return (
    <div className={`fixed inset-0 z-50 ${drawer ? '' : 'pointer-events-none'}`}>
      <div onClick={() => setDrawer(false)} className={`absolute inset-0 bg-black/40 transition-opacity ${drawer ? 'opacity-100' : 'opacity-0'}`} />
      <aside className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-ivory shadow-2xl transition-transform duration-300 ${drawer ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <p className="font-serif text-2xl">Your Bag</p>
          <button onClick={() => setDrawer(false)} aria-label="Close" className="text-2xl leading-none">×</button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {items.length === 0 && <p className="py-16 text-center text-muted">Your bag is empty.</p>}
          {items.map((it, i) => (
            <div key={i} className="flex gap-3">
              <div className="h-28 w-20 shrink-0 overflow-hidden rounded bg-cream"><ProductImage src={it.image} alt={it.name} /></div>
              <div className="flex-1">
                <p className="text-sm">{it.name}</p>
                <p className="text-xs text-muted">Size {it.size}</p>
                <div className="mt-2 flex items-center gap-3">
                  <div className="flex items-center rounded border border-line">
                    <button className="px-2.5 py-1" onClick={() => update(i, it.qty - 1)}>−</button>
                    <span className="w-6 text-center text-sm">{it.qty}</span>
                    <button className="px-2.5 py-1" onClick={() => update(i, it.qty + 1)}>+</button>
                  </div>
                  <button onClick={() => remove(i)} className="text-xs text-muted underline">Remove</button>
                </div>
              </div>
              <p className="text-sm font-medium">{inr(it.price * it.qty)}</p>
            </div>
          ))}
        </div>
        {items.length > 0 && (
          <div className="border-t border-line p-5">
            <div className="mb-4 flex justify-between"><span>Subtotal</span><span className="font-medium">{inr(subtotal)}</span></div>
            <Link href="/checkout" onClick={() => setDrawer(false)} className="btn-primary w-full">Checkout</Link>
            <Link href="/cart" onClick={() => setDrawer(false)} className="mt-2 block text-center text-sm underline">View bag</Link>
          </div>
        )}
      </aside>
    </div>
  );
}
