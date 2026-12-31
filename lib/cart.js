'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const CartCtx = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [ready, setReady] = useState(false);
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem('ld_cart') || '[]')); } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem('ld_cart', JSON.stringify(items)); }, [items, ready]);

  const add = useCallback((p, size, qty = 1) => {
    setItems((cur) => {
      const i = cur.findIndex((x) => x.product_id === p.id && x.size === size);
      if (i >= 0) { const n = [...cur]; n[i] = { ...n[i], qty: n[i].qty + qty }; return n; }
      return [...cur, { product_id: p.id, slug: p.slug, name: p.name, price: Number(p.price), image: p.images?.[0] || '', size, qty, max: Number(p.sizes?.[size] || 0) }];
    });
    setDrawer(true);
  }, []);
  const update = (idx, qty) => setItems((cur) => cur.map((x, i) => (i === idx ? { ...x, qty: Math.max(1, Math.min(qty, x.max || 99)) } : x)));
  const remove = (idx) => setItems((cur) => cur.filter((_, i) => i !== idx));
  const clear = () => setItems([]);
  const count = items.reduce((a, b) => a + b.qty, 0);
  const subtotal = items.reduce((a, b) => a + b.qty * b.price, 0);

  return (
    <CartCtx.Provider value={{ items, add, update, remove, clear, count, subtotal, ready, drawer, setDrawer }}>
      {children}
    </CartCtx.Provider>
  );
}

export const useCart = () => useContext(CartCtx);
