'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { arpc } from '@/lib/admin';
import { supabase } from '@/lib/supabase';
import { inr, totalStock, discountPct } from '@/lib/format';
import PageHead from '@/components/admin/PageHead';
import ProductImage from '@/components/ProductImage';

export default function Products() {
  const [products, setProducts] = useState(null);
  const [cats, setCats] = useState([]);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  useEffect(() => {
    arpc('admin_list_products').then(setProducts);
    supabase.from('categories').select('*').order('sort').then(({ data }) => setCats(data || []));
  }, []);
  const list = useMemo(() => (products || []).filter((p) => (!cat || String(p.category_id) === cat) && (!q || p.name.toLowerCase().includes(q.toLowerCase()))), [products, q, cat]);
  const del = async (p) => {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    await arpc('admin_delete_product', { p_id: p.id });
    setProducts(products.filter((x) => x.id !== p.id));
  };

  return (
    <div>
      <PageHead title="Products" sub={`${products?.length || 0} products in the catalogue`}>
        <Link href="/admin/products/edit" className="a-btn">+ Add product</Link>
      </PageHead>
      <div className="mb-4 flex flex-wrap gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" className="input w-64 py-2" />
        <select value={cat} onChange={(e) => setCat(e.target.value)} className="input w-auto py-2">
          <option value="">All categories</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="table">
          <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock by size</th><th>Tags</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {list.map((p) => {
              const t = totalStock(p.sizes);
              return (
                <tr key={p.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="h-14 w-10 shrink-0 overflow-hidden rounded bg-cream"><ProductImage src={p.images?.[0]} alt={p.name} /></div>
                      <div><Link href={`/admin/products/edit?id=${p.id}`} className="font-medium hover:text-brand">{p.name}</Link><p className="text-xs text-muted">{p.sku} {p.video_url && '· 🎬 video'}</p></div>
                    </div>
                  </td>
                  <td>{cats.find((c) => c.id === p.category_id)?.name || '—'}</td>
                  <td className="whitespace-nowrap">{inr(p.price)}{discountPct(p.price, p.mrp) > 0 && <p className="text-xs text-muted line-through">{inr(p.mrp)}</p>}</td>
                  <td className="text-xs">
                    <div className="flex flex-wrap gap-1">{Object.entries(p.sizes || {}).map(([s, n]) => <span key={s} className={`rounded px-1.5 py-0.5 ${n > 0 ? 'bg-cream' : 'bg-red-50 text-red-700'}`}>{s}:{n}</span>)}</div>
                    <p className={`mt-1 ${t === 0 ? 'text-red-700' : 'text-muted'}`}>{t === 0 ? 'Out of stock' : `${t} pcs`}</p>
                  </td>
                  <td className="text-xs">{(p.tags || []).join(', ')}</td>
                  <td><span className={`pill ${p.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>{p.is_active ? 'Live' : 'Hidden'}</span></td>
                  <td className="whitespace-nowrap text-right">
                    <Link href={`/admin/products/edit?id=${p.id}`} className="a-btn-ghost py-1">Edit</Link>
                    <button onClick={() => del(p)} className="ml-1 rounded-md px-2 py-1 text-sm text-red-700 hover:bg-red-50">Delete</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!products && <p className="p-5 text-muted">Loading…</p>}
      </div>
    </div>
  );
}
