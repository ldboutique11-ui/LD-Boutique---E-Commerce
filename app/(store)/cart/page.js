'use client';
import Link from 'next/link';
import { useCart } from '@/lib/cart';
import { inr } from '@/lib/format';
import ProductImage from '@/components/ProductImage';

export default function CartPage() {
  const { items, update, remove, subtotal, ready } = useCart();
  if (!ready) return null;
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-serif text-4xl">Your Bag</h1>
      {items.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-line py-20 text-center">
          <p className="font-serif text-2xl">Your bag is empty</p>
          <Link href="/shop" className="btn-primary mt-6">Start shopping</Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 md:grid-cols-[1fr_320px]">
          <div className="divide-y divide-line rounded-xl border border-line bg-white">
            {items.map((it, i) => (
              <div key={i} className="flex gap-4 p-4">
                <Link href={`/product/${it.slug}`} className="h-32 w-24 shrink-0 overflow-hidden rounded bg-cream"><ProductImage src={it.image} alt={it.name} /></Link>
                <div className="flex-1">
                  <Link href={`/product/${it.slug}`} className="hover:text-brand">{it.name}</Link>
                  <p className="text-sm text-muted">Size: {it.size}</p>
                  <div className="mt-3 flex items-center gap-4">
                    <div className="flex items-center rounded border border-line">
                      <button className="px-3 py-1" onClick={() => update(i, it.qty - 1)}>−</button>
                      <span className="w-8 text-center">{it.qty}</span>
                      <button className="px-3 py-1" onClick={() => update(i, it.qty + 1)}>+</button>
                    </div>
                    <button onClick={() => remove(i)} className="text-sm text-muted underline">Remove</button>
                  </div>
                </div>
                <p className="font-medium">{inr(it.price * it.qty)}</p>
              </div>
            ))}
          </div>
          <div className="h-fit rounded-xl border border-line bg-white p-5">
            <div className="flex justify-between text-sm"><span>Subtotal</span><span>{inr(subtotal)}</span></div>
            <div className="mt-2 flex justify-between text-sm text-muted"><span>Delivery</span><span>Confirmed on WhatsApp</span></div>
            <div className="mt-4 flex justify-between border-t border-line pt-4 font-medium"><span>Total</span><span>{inr(subtotal)}</span></div>
            <Link href="/checkout" className="btn-primary mt-5 w-full">Proceed to checkout</Link>
          </div>
        </div>
      )}
    </div>
  );
}
