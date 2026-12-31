'use client';
import { useEffect, useMemo, useState } from 'react';
import { arpc, rangeDates, isSale } from '@/lib/admin';
import { inr, totalStock } from '@/lib/format';
import DateFilter from '@/components/admin/DateFilter';
import PageHead, { Stat } from '@/components/admin/PageHead';
import ProductImage from '@/components/ProductImage';

export default function Analytics() {
  const [orders, setOrders] = useState(null);
  const [products, setProducts] = useState([]);
  const [range, setRange] = useState({ key: '90d' });
  useEffect(() => {
    arpc('admin_list_orders').then(setOrders);
    arpc('admin_list_products').then(setProducts);
  }, []);

  const a = useMemo(() => {
    if (!orders) return null;
    const [s, e] = rangeDates(range.key, range.from, range.to);
    const sales = orders.filter((o) => isSale(o) && (!s || new Date(o.created_at) >= s) && (!e || new Date(o.created_at) < e));
    const m = {}; const sizes = {}; const cats = {};
    sales.forEach((o) => o.items.forEach((i) => {
      if (!i.product_id) return;
      m[i.product_id] = m[i.product_id] || { units: 0, revenue: 0, orders: 0 };
      m[i.product_id].units += i.qty; m[i.product_id].revenue += i.qty * i.price; m[i.product_id].orders += 1;
      sizes[i.size] = (sizes[i.size] || 0) + i.qty;
    }));
    const rows = products.map((p) => ({ ...p, ...(m[p.id] || { units: 0, revenue: 0, orders: 0 }), stock: totalStock(p.sizes) })).sort((x, y) => y.units - x.units);
    rows.forEach((r) => { const c = r.category_id || 0; cats[c] = (cats[c] || 0) + r.revenue; });
    const sold = rows.filter((r) => r.units > 0);
    const cut = sold.length ? sold[Math.floor(sold.length * 0.3)]?.units || 1 : 1;
    return {
      sales, rows, sizes,
      fast: sold.filter((r) => r.units >= Math.max(cut, 2)).slice(0, 10),
      slow: sold.filter((r) => r.units < Math.max(cut, 2)).sort((x, y) => x.units - y.units),
      none: rows.filter((r) => r.units === 0 && r.is_active),
    };
  }, [orders, products, range]);

  if (!a) return <p className="text-muted">Loading…</p>;
  const maxU = Math.max(1, ...a.rows.map((r) => r.units));
  const totalUnits = Object.values(a.sizes).reduce((x, y) => x + y, 0);

  const Row = ({ r }) => (
    <div className="flex items-center gap-3 py-2">
      <div className="h-12 w-9 shrink-0 overflow-hidden rounded bg-cream"><ProductImage src={r.images?.[0]} alt={r.name} /></div>
      <div className="flex-1">
        <p className="line-clamp-1 text-sm">{r.name}</p>
        <div className="mt-1 h-1.5 rounded-full bg-cream"><div className="h-full rounded-full bg-brand" style={{ width: `${(r.units / maxU) * 100}%` }} /></div>
      </div>
      <div className="w-28 text-right text-sm"><b>{r.units}</b> sold<p className="text-xs text-muted">{inr(r.revenue)} · {r.stock} left</p></div>
    </div>
  );

  return (
    <div>
      <PageHead title="Analysis" sub="Which products sell fast, which are slow, and which are not selling">
        <DateFilter value={range} onChange={setRange} />
      </PageHead>
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Pieces sold" value={totalUnits} />
        <Stat label="Products sold" value={a.rows.filter((r) => r.units > 0).length} />
        <Stat label="Not selling" value={a.none.length} accent={a.none.length > 0} />
        <Stat label="Most sold size" value={Object.entries(a.sizes).sort((x, y) => y[1] - x[1])[0]?.[0] || '—'} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card"><p className="mb-2 font-medium text-emerald-700">🔥 Selling the most</p>{a.fast.length ? a.fast.map((r) => <Row key={r.id} r={r} />) : <p className="text-sm text-muted">No sales in this period.</p>}</div>
        <div className="card"><p className="mb-2 font-medium text-amber-700">🐢 Selling slowly</p>{a.slow.length ? a.slow.map((r) => <Row key={r.id} r={r} />) : <p className="text-sm text-muted">—</p>}</div>
        <div className="card">
          <p className="mb-2 font-medium text-red-700">⛔ Not selling (0 sold in this period)</p>
          {a.none.map((r) => (
            <div key={r.id} className="flex items-center justify-between border-b border-line py-2 text-sm last:border-0">
              <span className="line-clamp-1">{r.name}</span><span className="text-muted">{r.stock} in stock · {inr(r.price)}</span>
            </div>
          ))}
          {a.none.length === 0 && <p className="text-sm text-muted">Every product sold at least once 🎉</p>}
        </div>
        <div className="card">
          <p className="mb-3 font-medium">Sizes sold</p>
          {Object.entries(a.sizes).sort((x, y) => y[1] - x[1]).map(([s, n]) => (
            <div key={s} className="mb-2 flex items-center gap-3 text-sm">
              <span className="w-10">{s}</span>
              <div className="h-2 flex-1 rounded-full bg-cream"><div className="h-full rounded-full bg-gold" style={{ width: `${(n / totalUnits) * 100}%` }} /></div>
              <span className="w-10 text-right">{n}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
