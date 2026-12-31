'use client';
import { useEffect, useMemo, useState } from 'react';
import { arpc } from '@/lib/admin';
import { SIZES } from '@/lib/store';
import { totalStock, inr } from '@/lib/format';
import PageHead, { Stat } from '@/components/admin/PageHead';
import ProductImage from '@/components/ProductImage';

export default function Inventory() {
  const [products, setProducts] = useState(null);
  const [edits, setEdits] = useState({});
  const [q, setQ] = useState('');
  const [only, setOnly] = useState('');
  const [saved, setSaved] = useState('');
  useEffect(() => { arpc('admin_list_products').then(setProducts); }, []);

  const list = useMemo(() => (products || []).filter((p) => {
    const t = totalStock(p.sizes);
    if (only === 'out' && t > 0) return false;
    if (only === 'low' && (t === 0 || t > 3)) return false;
    return !q || p.name.toLowerCase().includes(q.toLowerCase());
  }), [products, q, only]);

  if (!products) return <p className="text-muted">Loading…</p>;
  const all = products.reduce((a, p) => a + totalStock(p.sizes), 0);
  const value = products.reduce((a, p) => a + totalStock(p.sizes) * Number(p.price), 0);
  const out = products.filter((p) => totalStock(p.sizes) === 0).length;

  const val = (p, s) => (edits[p.id]?.[s] ?? p.sizes?.[s] ?? '');
  const change = (p, s, v) => setEdits({ ...edits, [p.id]: { ...(edits[p.id] || p.sizes), [s]: v } });
  const save = async (p) => {
    const sizes = Object.fromEntries(Object.entries(edits[p.id]).filter(([, v]) => v !== '').map(([k, v]) => [k, Math.max(0, Number(v) || 0)]));
    await arpc('admin_update_stock', { p_id: p.id, p_sizes: sizes });
    setProducts(products.map((x) => (x.id === p.id ? { ...x, sizes } : x)));
    const n = { ...edits }; delete n[p.id]; setEdits(n);
    setSaved(p.name); setTimeout(() => setSaved(''), 2000);
  };

  return (
    <div>
      <PageHead title="Stock / Inventory" sub="Online and offline orders both reduce stock automatically. Update counts here when new stock arrives." />
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Pieces in stock" value={all} />
        <Stat label="Stock value (at selling price)" value={inr(value)} />
        <Stat label="Products" value={products.length} />
        <Stat label="Out of stock" value={out} accent={out > 0} />
      </div>
      <div className="mb-4 flex flex-wrap gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="input w-64 py-2" />
        <select value={only} onChange={(e) => setOnly(e.target.value)} className="input w-auto py-2"><option value="">All products</option><option value="low">Low stock (1–3)</option><option value="out">Out of stock</option></select>
        {saved && <span className="self-center text-sm text-emerald-700">Saved {saved} ✓</span>}
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="table">
          <thead><tr><th>Product</th>{SIZES.map((s) => <th key={s} className="text-center">{s}</th>)}<th className="text-center">Total</th><th></th></tr></thead>
          <tbody>
            {list.map((p) => {
              const sizes = edits[p.id] || p.sizes;
              const t = Object.values(sizes).reduce((a, b) => a + (Number(b) || 0), 0);
              return (
                <tr key={p.id}>
                  <td><div className="flex items-center gap-2"><div className="h-10 w-8 shrink-0 overflow-hidden rounded bg-cream"><ProductImage src={p.images?.[0]} alt={p.name} /></div><span className="line-clamp-2 max-w-[220px]">{p.name}</span></div></td>
                  {SIZES.map((s) => (
                    <td key={s} className="text-center">
                      {s in sizes ? (
                        <input type="number" min={0} value={val(p, s)} onChange={(e) => change(p, s, e.target.value)} className={`w-14 rounded border px-1 py-1 text-center ${Number(val(p, s)) === 0 ? 'border-red-200 bg-red-50' : 'border-line'}`} />
                      ) : <span className="text-line">—</span>}
                    </td>
                  ))}
                  <td className={`text-center font-medium ${t === 0 ? 'text-red-700' : ''}`}>{t}</td>
                  <td>{edits[p.id] && <button onClick={() => save(p)} className="a-btn py-1">Save</button>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted">To add a new size to a product, open it in Products → Edit.</p>
    </div>
  );
}
